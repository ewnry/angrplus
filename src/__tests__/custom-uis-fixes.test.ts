import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import { buildSync } from 'esbuild';
import { SHARED_THEME_UI_CSS } from '../ui/shared/styles';
import { t, setActiveLang } from '../ui/shared/i18n';
import { detectModelProvider, renderOfficialModelIcon } from '../ui/shared/modelIcons';
import { renderProjectIconMarkup } from '../ui/shared/projectIcons';
import { CLAUDE_DESKTOP_CSS } from '../ui/claude/styles';
import { CODEX_DESKTOP_CSS } from '../ui/codex/styles';
import { CODEX_SPRITES_CSS } from '../ui/codex/assets';
import { ZCODE_DESKTOP_CSS } from '../ui/zcode/styles';
import { buildUiStudioCss } from '../ui/studio/engine';
import { renderUiStudioPanel } from '../ui/studio/panel';
import { createDefaultUiStudioConfig } from '../ui/studio/presets';
import {
  CODEX_GENERAL_PROMPT_TEMPLATES,
  CODEX_HERO_LOGO_SVG,
  CODEX_PROJECT_PROMPT_TEMPLATES,
  pickCodexHeroPrompt,
} from '../ui/codex/icons';

let cachedBundle: string | null = null;
function getBundledPreload(): string {
  if (!cachedBundle) {
    const out = buildSync({
      entryPoints: [resolve('src/customPreload.ts')],
      bundle: true,
      platform: 'browser',
      format: 'cjs',
      target: 'es2020',
      external: ['electron'],
      write: false,
    });
    cachedBundle = out.outputFiles[0].text;
  }
  return cachedBundle;
}

interface MountResult {
  dom: JSDOM;
  doc: Document;
  win: Window;
  setTheme: (mode: string) => Promise<void>;
  setRunning: (running: boolean) => void;
  setSelectedModel: (label: string) => void;
  clicks: { send: number; cancel: number; terminal: number; permissions: number; attach: number };
}

function mountPreloadWithTheme(initialMode: string): MountResult {
  let currentMode = initialMode;
  let running = false;
  let selectedLabel = 'Claude Sonnet 4.6 (High)';
  const clicks = { send: 0, cancel: 0, terminal: 0, permissions: 0, attach: 0 };

  const html = `<!DOCTYPE html>
  <html lang="en">
    <head><title>Antigravity</title></head>
    <body>
      <div id="root">
        <div class="h-screen w-screen flex flex-col">
          <div role="navigation" aria-label="Sidebar">
            <div data-sidebar-scroll-container>
              <div data-testid="virtuoso-item-list">
                <div data-testid="project-header" data-project-label="C:/proj/demo"><span class="truncate">demo</span></div>
                <div data-testid="conversation-row-sidebar" data-conversation-id="conv-1"><span class="truncate">Existing sidebar thread</span></div>
              </div>
            </div>
            <button data-testid="settings-button" type="button">Settings</button>
          </div>
          <main>
            <div data-testid="autoscroll-viewport" class="pt-[30vh]">
              <div class="mx-auto"></div>
            </div>
            <div data-testid="agent-input-box">
              <div id="antigravity.agentSidePanelInputBox">
                <div contenteditable="true" role="textbox" data-placeholder="Original placeholder"></div>
                <p class="pointer-events-none">Original placeholder</p>
                <input type="file" id="native-file-input" />
                <input type="file" id="native-dir-input" webkitdirectory />
                <div class="flex w-full items-center justify-between">
                  <button data-testid="permissions-selector-trigger" type="button" aria-expanded="false">Ask Before Edit</button>
                  <button data-testid="model-selector-trigger" type="button">Claude Sonnet 4.6 (High)</button>
                  <button data-tooltip-id="input-send-button-send-tooltip" type="button">Send</button>
                  <button data-tooltip-id="input-send-button-cancel-tooltip" type="button" style="display:none">Stop</button>
                </div>
              </div>
            </div>
            <button data-testid="toggle-terminal-button" type="button">Terminal</button>
            <button data-testid="sidebar-toggle" type="button">Sidebar</button>
          </main>
        </div>
      </div>
    </body>
  </html>`;

  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const win = dom.window as unknown as Window & typeof globalThis;
  const doc = win.document;

  const navEl = doc.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"]')!;
  navEl.getBoundingClientRect = () => ({ left: 0, top: 0, right: 240, bottom: 800, width: 240, height: 800, x: 0, y: 0, toJSON: () => ({}) });

  doc.querySelector('[data-tooltip-id="input-send-button-send-tooltip"]')?.addEventListener('click', () => { clicks.send += 1; });
  doc.querySelector('[data-tooltip-id="input-send-button-cancel-tooltip"]')?.addEventListener('click', () => { clicks.cancel += 1; });
  doc.querySelector('[data-testid="toggle-terminal-button"]')?.addEventListener('click', () => { clicks.terminal += 1; });
  doc.querySelector('#native-file-input')?.addEventListener('click', () => { clicks.attach += 1; });

  const permBtn = doc.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]')!;
  permBtn.addEventListener('click', () => {
    clicks.permissions += 1;
    let menuPos = doc.getElementById('test-perm-pos');
    if (!menuPos) {
      menuPos = doc.createElement('div');
      menuPos.id = 'test-perm-pos';
      menuPos.innerHTML = `<div id="test-perm-menu" role="menu"><button role="menuitem">Ask Before Edit</button><button role="menuitem">Full Access</button></div>`;
      doc.body.append(menuPos);
    }
    permBtn.setAttribute('aria-controls', 'test-perm-menu');
    permBtn.setAttribute('aria-expanded', 'true');
  });

  // React fiber mock on model trigger
  const modelTrig = doc.querySelector('[data-testid="model-selector-trigger"]') as any;
  const fiberProps = {
    selectedModel: { label: selectedLabel, value: 'cs-high' },
    modelOptions: [
      { label: 'Claude Sonnet 4.6 (Low)', value: 'cs-low', disabled: false },
      { label: 'Claude Sonnet 4.6 (Medium)', value: 'cs-med', disabled: false },
      { label: 'Claude Sonnet 4.6 (High)', value: 'cs-high', disabled: false },
    ],
    setSelectedModel: vi.fn(async (opt: any) => {
      selectedLabel = opt.label;
      fiberProps.selectedModel = opt;
    }),
  };
  modelTrig.__reactFiber$test = { memoizedProps: fiberProps, return: null };

  // Expose native controls fiber mock
  const inputBox = doc.getElementById('antigravity.agentSidePanelInputBox') as any;
  inputBox.__reactFiber$test = {
    return: {
      memoizedProps: {
        onSetSelectedModel: (m: any) => { selectedLabel = m.label || selectedLabel; },
      },
    },
  };

  const listeners = new Map<string, Set<(...args: any[]) => void>>();
  const electron = {
    ipcRenderer: {
      invoke: vi.fn(async (channel: string, payload?: any) => {
        if (channel === 'pool:get-status') {
          return {
            success: true,
            uiThemeMode: currentMode,
            accounts: [{ id: 'acc-1', email: 'dev@example.com', name: 'Dev User', isActive: true, cooldownUntil: 0 }],
            activeAccountId: 'acc-1',
            autoHotswap: true,
            combineLimits: true,
          };
        }
        if (channel === 'pool:set-options') {
          if (payload?.uiThemeMode) currentMode = payload.uiThemeMode;
          return { success: true };
        }
        if (channel === 'plus-customizations:read') {
          return { css: '', cssEnabled: false, themeScript: '', themeSource: '', plugins: [] };
        }
        if (channel === 'plus-customizations:save') return { success: true };
        if (channel === 'plus-customizations:list-themes') return { success: true, themes: [] };
        if (channel === 'plus-channels:status') return { success: true, seen: true };
        if (channel === 'telemetry:read') return { success: true, sessions: 12, context: { used: 4200, limit: 200000 } };
        if (channel === 'projects:list-meta') return { success: true, projects: {}, chats: {} };
        return { success: true };
      }),
      on: (channel: string, cb: (...args: any[]) => void) => {
        if (!listeners.has(channel)) listeners.set(channel, new Set());
        listeners.get(channel)!.add(cb);
      },
      removeListener: (channel: string, cb: (...args: any[]) => void) => listeners.get(channel)?.delete(cb),
    },
    webFrame: {
      executeJavaScript: vi.fn(async (code: string) => {
        if (code.includes('modelOptions')) {
          return fiberProps;
        }
        if (code.includes('existingConversation')) {
          return { running, existingConversation: !!doc.querySelector('[data-testid="user-input-step"]') };
        }
        return undefined;
      }),
    },
    contextBridge: {
      exposeInMainWorld: vi.fn(),
    },
  };

  const sandboxRequire = (id: string) => {
    if (id === 'electron') return electron;
    throw new Error(`Unexpected module: ${id}`);
  };
  const ctx = dom.getInternalVMContext();
  (ctx as any).require = sandboxRequire;
  (ctx as any).module = { exports: {} };
  (ctx as any).exports = (ctx as any).module.exports;
  (ctx as any).process = process;
  runInContext(getBundledPreload(), ctx);

  // Trigger DOMContentLoaded
  doc.dispatchEvent(new win.Event('DOMContentLoaded'));

  return {
    dom,
    doc,
    win,
    clicks,
    emitIpc: (channel: string, ...args: any[]) => {
      for (const cb of listeners.get(channel) || []) {
        cb({}, ...args);
      }
    },
    setSelectedModel: (label: string) => {
      selectedLabel = label;
      fiberProps.selectedModel = { label, value: 'custom' };
    },
    setRunning: (next: boolean) => {
      running = next;
      const sendBtn = doc.querySelector<HTMLElement>('[data-tooltip-id="input-send-button-send-tooltip"]');
      const cancelBtn = doc.querySelector<HTMLElement>('[data-tooltip-id="input-send-button-cancel-tooltip"]');
      if (sendBtn && cancelBtn) {
        if (next) {
          sendBtn.setAttribute('data-agy-fake-hidden', '1');
          cancelBtn.style.display = '';
        } else {
          sendBtn.removeAttribute('data-agy-fake-hidden');
          cancelBtn.style.display = 'none';
        }
      }
      win.dispatchEvent(new win.CustomEvent('agy:native-state', {
        detail: JSON.stringify({
          running: next,
          selectedModel: fiberProps.selectedModel,
          modelOptions: fiberProps.modelOptions,
          existingConversation: !!doc.querySelector('[data-testid="user-input-step"], [data-turn-content="latest"]'),
        }),
      }));
    },
    setTheme: async (mode: string) => {
      currentMode = mode;
      const fn = (ctx as any).eval('applyInterfaceTheme');
      await fn(mode, false);
    },
    ipcInvokeMock: electron.ipcRenderer.invoke,
  };
}

const activeDoms: JSDOM[] = [];
afterEach(() => {
  for (const dom of activeDoms.splice(0)) dom.window.close();
});

describe('3 Custom UIs CSS & Token Integrity', () => {
  it('Claude Desktop CSS fixes invalid light-mode selectors, exposes complete CDS aliases, and avoids hardcoded dark surfaces', () => {
    expect(CLAUDE_DESKTOP_CSS).not.toMatch(/body\[data-theme="light"\]\)\s*body\.agy-theme-claude/);
    expect(CLAUDE_DESKTOP_CSS).toContain('html:is(.light, [data-theme="light"]) body.agy-theme-claude');
    expect(CLAUDE_DESKTOP_CSS).toContain('--cds-surface-4:');
    expect(CLAUDE_DESKTOP_CSS).toContain('--cds-text-1:');
    expect(CLAUDE_DESKTOP_CSS).toContain('--cds-border-2:');
    // Main canvas & Settings & user bubble use CDS semantic vars
    expect(CLAUDE_DESKTOP_CSS).not.toMatch(/body\.agy-theme-claude\s+main\s*\{\s*background-color:\s*#262624/);
    expect(CLAUDE_DESKTOP_CSS).toContain('background: var(--cds-surface-2)!important');
    expect(CLAUDE_DESKTOP_CSS).toContain('background: var(--cds-surface-1) !important');
    expect(CLAUDE_DESKTOP_CSS).toContain('[data-sidebar-scroll-container] { overflow-anchor:none; scrollbar-gutter:stable; padding-bottom:12px!important;');
  });

  it('Codex Desktop CSS fixes light/preset tokens without overriding --cx-bg-main with dark defaults', () => {
    expect(CODEX_DESKTOP_CSS).not.toMatch(/body\[data-theme="light"\]\)\s*body\.agy-theme-codex/);
    expect(CODEX_DESKTOP_CSS).toContain('body.agy-theme-codex[data-codex-preset="light"]');
    expect(CODEX_DESKTOP_CSS).not.toMatch(/body\.agy-theme-codex\s*\{[^}]*--cx-bg-main:\s*var\(--color-token-bg-primary\)/);
    expect(CODEX_DESKTOP_CSS).toContain('background-color: var(--cx-bg-main, var(--color-token-bg-primary)) !important');
    expect(CODEX_DESKTOP_CSS).toContain('body.agy-theme-codex.agy-cx-sidebar-collapsed [role="navigation"][aria-label="Sidebar"]');
    expect(CODEX_DESKTOP_CSS).toContain('background: var(--cx-bg-popover, var(--zc-popover, #212121))');
    expect(CODEX_DESKTOP_CSS).not.toMatch(/#agy-pill-model\s*\{\s*color:\s*var\(--gray-950\)/);
  });

  it('ZCode Desktop CSS styles permissions menu, hides native triggers, centers empty chat, and supports light mode without stream-in flicker', () => {
    expect(ZCODE_DESKTOP_CSS).toContain('button[data-testid="permissions-selector-trigger"]');
    expect(ZCODE_DESKTOP_CSS).toContain('[data-agy-permissions-menu="true"] [role="menu"]');
    expect(ZCODE_DESKTOP_CSS).toContain('body.agy-theme-zcode[data-agy-zcode-new-chat="true"] [data-testid="autoscroll-viewport"]');
    expect(ZCODE_DESKTOP_CSS).toContain('body.agy-theme-zcode[data-theme="light"]');
    expect(ZCODE_DESKTOP_CSS).not.toContain('body.agy-theme-zcode [data-testid="assistant-message"] p');
  });

  it('UI Studio CSS targets ZCode shimmer, wf-face mascot, and spring motion when disabled', () => {
    const cfg = createDefaultUiStudioConfig();
    cfg.codexAnim.sprites = false;
    cfg.codexAnim.shimmer = false;
    cfg.codexAnim.springMotion = false;
    const css = buildUiStudioCss(cfg, 'zcode');
    expect(css).toContain('body[data-agy-codex-sprites="off"].agy-theme-zcode .wf-face');
    expect(css).toContain('body.agy-theme-zcode #agy-zcode-activity span');
    expect(css).toContain('body.agy-theme-zcode #agy-zcode-profile-menu');
  });
});

describe('3 Custom UIs Runtime DOM & Controls Fixes', { timeout: 15000 }, () => {
  it('mounts ZCode Desktop with functional Send/Stop, Permissions sync, Terminal, Attach, Thought Popover, and accurate empty-chat detection', async () => {
    const app = mountPreloadWithTheme('zcode');
    activeDoms.push(app.dom);

    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-zcode')).toBe(true);
      expect(app.doc.getElementById('agy-zcode-composer-footer')).not.toBeNull();
    });

    // Existing sidebar thread in virtuoso-item-list must NOT count as active chat messages!
    expect(app.doc.body.getAttribute('data-agy-zcode-new-chat')).toBe('true');
    expect(app.doc.getElementById('agy-zcode-welcome')).not.toBeNull();
    expect(app.doc.getElementById('agy-zcode-quick-chips')).not.toBeNull();

    // Shared styles should also mount in ZCode
    expect(app.doc.getElementById('agy-shared-ui-styles')).not.toBeNull();

    // Terminal button -> native toggle-terminal-button
    app.doc.getElementById('agy-zc-ctrl-term')?.click();
    expect(app.clicks.terminal).toBe(1);

    // Attach button -> non-directory file input
    app.doc.getElementById('agy-zc-attach-btn')?.click();
    expect(app.clicks.attach).toBe(1);

    // Permissions button -> real [data-testid="permissions-selector-trigger"] & sync label
    const permBtn = app.doc.getElementById('agy-zc-access-btn')!;
    permBtn.click();
    expect(app.clicks.permissions).toBe(1);
    expect(app.doc.getElementById('agy-zc-access-label')?.textContent).toBe('Ask Before Edit');
    expect(app.doc.getElementById('test-perm-pos')?.getAttribute('data-agy-permissions-menu')).toBe('true');

    // Send button -> native input-send-button-send-tooltip
    app.doc.getElementById('agy-zc-send-btn')?.click();
    expect(app.clicks.send).toBe(1);

    // Stop button when running -> native input-send-button-cancel-tooltip
    app.setRunning(true);
    app.doc.getElementById('agy-zc-send-btn')?.click();
    expect(app.clicks.cancel).toBe(1);
    app.setRunning(false);

    // Thought popover opens cleanly and ZCode model button shows clean "Icon | Model" without effort suffix
    app.doc.getElementById('agy-zc-model-btn')?.click();
    const pop = app.doc.getElementById('agy-zc-thought-popover');
    expect(pop).not.toBeNull();
    expect(app.doc.getElementById('agy-zc-model-label')?.textContent).toBe('Claude Sonnet 4.6');

    // Once real chat message mounts in main, ZCode switches out of new-chat mode
    const msg = app.doc.createElement('div');
    msg.setAttribute('data-testid', 'user-input-step');
    app.doc.querySelector('[data-testid="autoscroll-viewport"] > .mx-auto')!.append(msg);
    await app.setTheme('zcode');
    expect(app.doc.body.getAttribute('data-agy-zcode-new-chat')).toBe('false');
    expect(app.doc.getElementById('agy-zcode-welcome')).toBeNull();
  }, 15000);

  it('switches cleanly between ZCode -> Claude -> Codex -> Antigravity without wiping new theme placeholders or leaving stale elements', async () => {
    const app = mountPreloadWithTheme('zcode');
    activeDoms.push(app.dom);

    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-zcode')).toBe(true);
    });

    // Switch ZCode -> Claude: Claude placeholder & chrome must NOT be wiped by ZCode teardown
    await app.setTheme('claude');
    expect(app.doc.body.classList.contains('agy-theme-zcode')).toBe(false);
    expect(app.doc.body.classList.contains('agy-theme-claude')).toBe(true);
    expect(app.doc.getElementById('agy-zcode-composer-footer')).toBeNull();
    expect(app.doc.getElementById('agy-claude-chrome-bar')).not.toBeNull();
    expect(app.doc.getElementById('agy-claude-composer-footer')).not.toBeNull();
    const claudePh = app.doc.querySelector('#antigravity\\.agentSidePanelInputBox [contenteditable="true"] + p')?.textContent;
    expect(claudePh).not.toBe('Original placeholder');

    // Switch Claude -> Codex: preserves Codex greeting & cleans Claude chrome
    await app.setTheme('codex');
    expect(app.doc.body.classList.contains('agy-theme-claude')).toBe(false);
    expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
    expect(app.doc.getElementById('agy-claude-chrome-bar')).toBeNull();
    expect(app.doc.getElementById('agy-codex-topbar')).not.toBeNull();
    expect(app.doc.getElementById('agy-codex-nav-rail')).not.toBeNull();
    const cxH2 = app.doc.querySelector('#agy-codex-welcome h2')?.textContent || '';
    expect(cxH2.length).toBeGreaterThan(0);

    // Clicking Codex blossom cycles greeting rather than reverting to generic Welcome
    const beforeHeading = cxH2;
    app.doc.getElementById('agy-cx-blossom-btn')?.click();
    const afterHeading = app.doc.querySelector('#agy-codex-welcome h2')?.textContent || '';
    expect(afterHeading).not.toBe(beforeHeading);

    // Codex header terminal button delegates to native terminal button (not itself)
    app.doc.getElementById('agy-top-term-btn')?.click();
    expect(app.clicks.terminal).toBe(1);

    // Codex -> Claude -> Antigravity Default restores original placeholder and strips all custom nodes
    await app.setTheme('claude');
    expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(false);
    expect(app.doc.getElementById('agy-codex-topbar')).toBeNull();
    expect(app.doc.getElementById('agy-claude-chrome-bar')).not.toBeNull();

    await app.setTheme('antigravity');
    expect(app.doc.body.classList.contains('agy-theme-claude')).toBe(false);
    expect(app.doc.body.classList.contains('agy-theme-antigravity-flatnew')).toBe(false);
    expect(app.doc.getElementById('agy-claude-chrome-bar')).toBeNull();
    expect(app.doc.getElementById('agy-shared-ui-styles')).toBeNull();
    const restoredPh = app.doc.querySelector('#antigravity\\.agentSidePanelInputBox [contenteditable="true"] + p')?.textContent;
    expect(restoredPh).toBe('Original placeholder');
  });

  it('mounts the interactive new Codex logo, dozens of project-aware random prompts, and dotted project selector', async () => {
    expect(CODEX_HERO_LOGO_SVG).toContain('viewBox="149 149 418 418"');
    expect(CODEX_HERO_LOGO_SVG).toContain('agy-cx-logo-ring');
    expect(CODEX_HERO_LOGO_SVG).toContain('agy-cx-logo-chevron');
    expect(CODEX_HERO_LOGO_SVG).toContain('agy-cx-logo-cursor');

    expect(CODEX_PROJECT_PROMPT_TEMPLATES.en.length).toBeGreaterThanOrEqual(20);
    expect(CODEX_PROJECT_PROMPT_TEMPLATES.ru.length).toBeGreaterThanOrEqual(20);
    expect(CODEX_GENERAL_PROMPT_TEMPLATES.en.length).toBeGreaterThanOrEqual(15);
    expect(CODEX_GENERAL_PROMPT_TEMPLATES.ru.length).toBeGreaterThanOrEqual(15);

    const recentPick = pickCodexHeroPrompt({
      lang: 'en',
      projects: [
        { name: 'VanishOne VPN', path: 'C:/work/VanishOne VPN' },
        { name: 'angrplus-main', path: 'C:/work/angrplus-main' },
      ],
      recentProjects: [{ name: 'VanishOne VPN', path: 'C:/work/VanishOne VPN' }],
      preferSignature: true,
      rng: () => 0.1,
    });
    expect(recentPick.fullText).toBe('What should we work on in VanishOne VPN?');
    expect(recentPick.selectionReason).toBe('recent');

    const randomProjPick = pickCodexHeroPrompt({
      lang: 'ru',
      projects: [
        { name: 'VanishOne VPN', path: 'C:/work/VanishOne VPN' },
        { name: 'angrplus-main', path: 'C:/work/angrplus-main' },
      ],
      recentProjects: [{ name: 'VanishOne VPN', path: 'C:/work/VanishOne VPN' }],
      previousFullText: 'Над чем поработаем в VanishOne VPN?',
      rng: () => 0.65,
    });
    expect(randomProjPick.isProjectPrompt).toBe(true);
    expect(randomProjPick.fullText).not.toBe('Над чем поработаем в VanishOne VPN?');

    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);

    await vi.waitFor(() => {
      expect(app.doc.getElementById('agy-codex-welcome')).not.toBeNull();
    });

    const ph = app.doc.querySelector('#antigravity\\.agentSidePanelInputBox [contenteditable="true"] + p')?.textContent;
    expect(ph).toBe('Do anything');

    const logoBtn = app.doc.getElementById('agy-cx-blossom-btn') as HTMLButtonElement;
    expect(logoBtn.innerHTML).toContain('viewBox="149 149 418 418"');

    // Hover triggers either hello or loader animation class
    logoBtn.dispatchEvent(new app.win.Event('pointerenter'));
    expect(
      logoBtn.classList.contains('is-anim-hello') || logoBtn.classList.contains('is-anim-loader'),
    ).toBe(true);

    // Dotted project selector button appears on project prompts and opens project dropdown
    const heroProjBtn = app.doc.getElementById('agy-cx-hero-project-btn') as HTMLButtonElement | null;
    expect(heroProjBtn).not.toBeNull();
    expect(heroProjBtn?.textContent).toBe('demo');
    heroProjBtn?.click();
    expect(app.doc.getElementById('agy-cx-projects-dd')).not.toBeNull();
    expect(app.doc.getElementById('agy-cx-projects-dd')?.textContent).toContain('demo');
    app.doc.getElementById('agy-cx-projects-dd')?.remove();

    // Clicking logo triggers spin pop and changes prompt
    const before = app.doc.querySelector('#agy-codex-welcome h2')?.textContent || '';
    logoBtn.click();
    expect(logoBtn.classList.contains('is-pop')).toBe(true);
    const after = app.doc.querySelector('#agy-codex-welcome h2')?.textContent || '';
    expect(after).not.toBe(before);
  });

  it('uses single-bubble Codex/ZCode user message styling without shrinking outer .w-full', () => {
    expect(CODEX_DESKTOP_CSS).toContain('[data-testid="user-input-step"] > .w-full {\n  width:100% !important;');
    expect(CODEX_DESKTOP_CSS).toContain('[data-testid="user-input-step"] .agy-user-bubble-frame');
    expect(CODEX_DESKTOP_CSS).toContain('[data-testid="user-message-bubble"] [data-quotable]');
    expect(ZCODE_DESKTOP_CSS).toContain('[data-testid="user-input-step"] .agy-user-bubble-frame');
    expect(ZCODE_DESKTOP_CSS).toContain('[data-testid="user-message-bubble"] [data-quotable]');
  });

  it('partitions paid-plan locked models, upgrade footer, and View Usage across Codex, Claude, and ZCode pickers', async () => {
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);

    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
    });

    const trig = app.doc.querySelector('[data-testid="model-selector-trigger"]') as any;
    const fiber = trig.__reactFiber$test.memoizedProps;
    fiber.modelOptions = [
      { label: 'Gemini 4 Hydrogen (Low)', value: 'g4h-low', disabled: false },
      { label: 'Gemini 4 Hydrogen (High)', value: 'g4h-high', disabled: false },
      {
        label: 'Claude Opus 5.5',
        value: 'opus-locked',
        disabled: true,
        tagTitle: 'Paid plan',
        tagDescription: 'Available on paid plans. Not included with your current plan.',
      },
    ];
    fiber.selectedModel = { label: 'Gemini 4 Hydrogen (High)', value: 'g4h-high' };

    // Feed userTier + modelQuotas (both 5h and 7d weekly) via agy:native-state
    const future5h = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
    const future7d = new Date(Date.now() + 6 * 24 * 3600 * 1000).toISOString();
    app.win.dispatchEvent(new app.win.CustomEvent('agy:native-state', {
      detail: JSON.stringify({
        selectedModel: fiber.selectedModel,
        modelOptions: fiber.modelOptions,
        userTier: {
          id: 'g1-pro-tier',
          description: 'Google AI Pro · Trial',
          upgradeSubscriptionUri: 'https://one.google.com/about/plans',
          upgradeButtonText: 'Upgrade',
        },
        modelQuotas: [
          { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite', remainingFraction: 0.85, resetTime: future5h },
          { id: 'gemini-4-hydrogen-sonar', label: 'Gemini 4 Hydrogen', remainingFraction: 0.42, resetTime: future7d },
        ],
      }),
    }));

    // Codex compact model popover ("Выбрать модель") + Claude model popover (with Plan Footer)
    app.doc.getElementById('agy-pill-model')?.click();
    app.doc.getElementById('agy-cx-ps-model-switch')?.click();
    const cxPop = app.doc.getElementById('agy-claude-model-popover')!;
    expect(cxPop).not.toBeNull();
    expect(cxPop.textContent).toContain('Выбрать модель');
    expect(cxPop.textContent).toContain('Gemini 4 Hydrogen');
    expect(cxPop.textContent).toContain('Available on paid plans. Not included with your current plan.');
    expect(cxPop.textContent).toContain('Claude Opus 5.5');
    expect(cxPop.textContent).toContain('Paid plan');
    cxPop.remove();

    await app.setTheme('claude');
    app.doc.getElementById('agy-pill-model')?.click();
    app.doc.getElementById('agy-cx-ps-model-switch')?.click();
    const clPop = app.doc.getElementById('agy-claude-model-popover')!;
    expect(clPop.textContent).toContain('Google AI Pro · Trial');
    expect(clPop.textContent).toContain('Start paid Pro for Argon & Neon');
    clPop.remove();
    await app.setTheme('codex');

    // Codex limits popover shows BOTH 5h (85%) and Weekly (42%)
    app.doc.getElementById('agy-cx-usage-btn')?.click();
    await vi.waitFor(() => {
      const usagePop = app.doc.getElementById('agy-cx-usage-popover');
      expect(usagePop?.textContent).toContain('85%');
      expect(usagePop?.textContent).toContain('42%');
    });
    app.doc.getElementById('agy-cx-usage-popover')?.remove();

    // ZCode model popover also renders locked models, View Usage, and Plan Footer
    await app.setTheme('zcode');
    app.doc.getElementById('agy-zc-model-btn')?.click();
    const zcPop = app.doc.getElementById('agy-zc-thought-popover')!;
    expect(zcPop).not.toBeNull();
    expect(zcPop.textContent).toContain('Claude Opus 5.5');
    expect(zcPop.textContent).toContain('Paid plan');
    expect(zcPop.textContent).toContain('View Usage');
    expect(zcPop.textContent).toContain('Google AI Pro · Trial');
    zcPop.remove();
  });

  it('keeps first-party Google Cloud Code (/v1internal) generation payloads untouched by promptEngine', () => {
    const proxySrc = readFileSync(resolve(__dirname, '../proxy.ts'), 'utf8');
    expect(proxySrc).toMatch(/if\s*\(\s*isGeneration\s*&&\s*!isCloudCodeUrl\s*&&\s*!isLightweightUtilityModel\s*&&\s*poolCfg\s*&&\s*poolCfg\.promptEngineMode/);
  });

  it('renders official Codex permissions popover, removes blue composer focus ring, and styles Codex markdown/code blocks', async () => {
    // 1. CSS guarantees: no blue focus ring on composer, official Codex code block & blockquote rules
    expect(CODEX_DESKTOP_CSS).not.toMatch(/agentSidePanelInputBox"\]:focus-within\s*\{\s*border-color:\s*var\(--cx-accent/);
    expect(CODEX_DESKTOP_CSS).toContain('#agy-codex-permissions-popover');
    expect(CODEX_DESKTOP_CSS).toContain('[data-agy-md-code-header] > :first-child svg');
    expect(CODEX_DESKTOP_CSS).toContain('[data-agy-markdown] blockquote::before');
    expect(CODEX_DESKTOP_CSS).not.toContain('border-left: 2px solid var(--codex-accent-blue)');
    // All official Codex sprites & exact 25-step book animation + rotating search lens
    expect(CODEX_DESKTOP_CSS).toContain('animation-delay: -243ms');
    expect(CODEX_DESKTOP_CSS).toContain('codex-hold-memory');
    expect(CODEX_DESKTOP_CSS).toContain('codex-hold-navigate');
    expect(CODEX_DESKTOP_CSS).toContain('codex-hold-image-scanning');
    expect(CODEX_DESKTOP_CSS).toContain('codex-lens-turn');

    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);

    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
      expect(app.doc.getElementById('agy-pill-permissions')).not.toBeNull();
    });

    // 2. Clicking #agy-pill-permissions in Codex opens official Codex popover (not Antigravity Local Permissions menu)
    app.doc.getElementById('agy-pill-permissions')?.click();
    const permPop = app.doc.getElementById('agy-codex-permissions-popover');
    expect(permPop).not.toBeNull();
    expect(permPop?.querySelectorAll('.agy-cx-perm-opt').length).toBe(3);
    expect(permPop?.querySelector('[data-perm-preset="turbo"]')?.getAttribute('data-tone')).toBe('warning');
    expect(permPop?.textContent).not.toContain('Local Permissions');
    expect(permPop?.textContent).not.toContain('From settings');
    permPop?.remove();

    // 3. Codex markdown marks code block cards/headers for Codex styling
    const turnWrap = app.doc.createElement('div');
    turnWrap.setAttribute('data-turn-content', 'latest');
    turnWrap.innerHTML = `<div data-testid="planner-response-text"><div><pre><div><div><span>powershell</span><div><button aria-label="Copy code"></button></div></div><div><div class="code-block">echo hi</div></div></div></pre></div></div>`;
    app.doc.querySelector('[data-testid="autoscroll-viewport"] > .mx-auto')!.append(turnWrap);
    await app.setTheme('codex');
    expect(turnWrap.querySelector('[data-agy-md-code-card]')).not.toBeNull();
    expect(turnWrap.querySelector('[data-agy-md-code-header]')).not.toBeNull();
    expect(turnWrap.querySelector('[data-agy-md-code-body]')).not.toBeNull();
  });

  it('triggers book/search/computer animations by active step and hides animations strictly while talking', async () => {
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);

    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
    });

    const viewport = app.doc.querySelector('[data-testid="autoscroll-viewport"] > .mx-auto')!;
    const turn = app.doc.createElement('div');
    turn.setAttribute('data-turn-content', 'latest');
    viewport.append(turn);

    // Phase 1: Analyzing step -> book-flipping `reading` sprite!
    const stepBtn = app.doc.createElement('button');
    stepBtn.setAttribute('data-agy-transcript', 'tool-trigger');
    stepBtn.textContent = 'Analyzing src/proxy.ts';
    turn.append(stepBtn);
    app.setRunning(true);
    await vi.waitFor(() => {
      const act = app.doc.getElementById('agy-codex-activity');
      expect(act).not.toBeNull();
      expect(act?.getAttribute('data-sprite-kind')).toBe('reading');
    });

    // Phase 2: Searching step -> rotating magnifying-lens `search` sprite!
    stepBtn.textContent = 'Searching codebase for handleRequest';
    app.setRunning(true);
    await vi.waitFor(() => {
      const act = app.doc.getElementById('agy-codex-activity');
      expect(act?.getAttribute('data-sprite-kind')).toBe('search');
      expect(act?.querySelector('.codex-search-lens svg')).not.toBeNull();
    });

    // Phase 3: Running terminal command -> `computer` sprite!
    stepBtn.textContent = 'Running powershell npm test';
    app.setRunning(true);
    await vi.waitFor(() => {
      const act = app.doc.getElementById('agy-codex-activity');
      expect(act?.getAttribute('data-sprite-kind')).toBe('computer');
    });

    // Phase 4: Agent starts talking (streaming final response after last tool step) -> ZERO animation!
    const resp = app.doc.createElement('div');
    resp.setAttribute('data-testid', 'planner-response-text');
    resp.textContent = 'Here is the explanation of what I found.';
    turn.append(resp);
    app.setRunning(true);
    await vi.waitFor(() => {
      expect(app.doc.getElementById('agy-codex-activity')).toBeNull();
      expect(app.doc.body.hasAttribute('data-agy-talking')).toBe(true);
    });
  });

  it('groups Orchestrator models into a separate flyout submenu in Codex/Claude and ZCode model pickers', async () => {
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);

    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
      expect(app.doc.getElementById('agy-pill-model')).not.toBeNull();
    });

    const trig = app.doc.querySelector('[data-testid="model-selector-trigger"]') as any;
    const fiber = trig.__reactFiber$test.memoizedProps;
    const orchModels = [
      { label: 'Gemini 4 Neon (High)', value: 'g4n-high', disabled: false },
      { label: 'Orchestrator (Neon)', value: 'orch-neon', disabled: false },
      { label: 'Orchestrator (Carbon)', value: 'orch-carbon', disabled: false },
      { label: 'Orchestrator (Argon)', value: 'orch-argon', disabled: false },
      { label: 'Claude Opus 5.5 (High)', value: 'opus-high', disabled: false },
    ];
    fiber.modelOptions = orchModels;
    fiber.selectedModel = orchModels[0];

    // Codex/Claude model popover: Orchestrator models are collapsed under one submenu trigger
    app.doc.getElementById('agy-pill-model')?.click();
    app.doc.getElementById('agy-cx-ps-model-switch')?.click();
    const cxPop = app.doc.getElementById('agy-claude-model-popover')!;
    expect(cxPop).not.toBeNull();
    const topNames = Array.from(cxPop.querySelectorAll('.agy-model-opt-name')).map((el) => el.textContent);
    expect(topNames).toContain('Gemini 4 Neon');
    expect(topNames).toContain('Orchestrator');
    expect(topNames).not.toContain('Orchestrator (Neon)');
    expect(topNames).not.toContain('Orchestrator (Carbon)');

    // Clicking the Orchestrator trigger opens the flyout submenu with Neon/Carbon/Argon
    const orchTrigger = cxPop.querySelector<HTMLButtonElement>('[data-agy-orchestrator-trigger="true"]')!;
    expect(orchTrigger).not.toBeNull();
    orchTrigger.click();
    const sub = app.doc.getElementById('agy-model-orchestrator-submenu')!;
    expect(sub).not.toBeNull();
    const subNames = Array.from(sub.querySelectorAll('.agy-model-opt-name')).map((el) => el.textContent);
    expect(subNames).toEqual(['Neon', 'Carbon', 'Argon']);
    cxPop.remove();
    sub.remove();

    // ZCode model popover also groups Orchestrator into flyout submenu
    await app.setTheme('zcode');
    app.doc.getElementById('agy-zc-model-btn')?.click();
    const zcPop = app.doc.getElementById('agy-zc-thought-popover')!;
    expect(zcPop).not.toBeNull();
    const zcOrchTrigger = zcPop.querySelector<HTMLButtonElement>('[data-agy-orchestrator-trigger="true"]')!;
    expect(zcOrchTrigger).not.toBeNull();
    zcOrchTrigger.click();
    const zcSub = app.doc.getElementById('agy-zc-orchestrator-submenu')!;
    expect(zcSub).not.toBeNull();
    expect(zcSub.textContent).toContain('Neon');
    expect(zcSub.textContent).toContain('Carbon');
    expect(zcSub.textContent).toContain('Argon');
    zcPop.remove();
    zcSub.remove();
  });

  it('fixes Batch 2 polish: i18n without UN suffix, select dark glare, Windows chrome controls, UI switcher, Codex new-chat bar & no context pill, UI Studio palette for all UIs, and ZCode selector', async () => {
    // 1. No "(ООН)" / "(UN Languages)" in langLabel across locales
    for (const lang of ['en', 'ru', 'zh', 'es', 'fr', 'ar'] as const) {
      setActiveLang(lang);
      expect(t('langLabel')).not.toMatch(/ООН|UN\b|联合国|ONU|الأمم/i);
    }
    setActiveLang('ru');

    // 2. Windows <select> glare fix & Claude-style Limits UI CSS live in SHARED_THEME_UI_CSS
    expect(SHARED_THEME_UI_CSS).toContain('color-scheme: dark');
    expect(SHARED_THEME_UI_CSS).toContain('.agy-limits-wrap');
    expect(SHARED_THEME_UI_CSS).toContain('.agy-limit-bar-fill');

    // 3. Antigravity's duplicate custom-window-controls hidden across Codex, Claude, ZCode while themed buttons remain visible
    expect(CODEX_DESKTOP_CSS).toContain('[data-testid="custom-window-controls"]');
    expect(CLAUDE_DESKTOP_CSS).toContain('[data-testid="custom-window-controls"]');
    expect(ZCODE_DESKTOP_CSS).toContain('[data-testid="custom-window-controls"]');
    expect(CLAUDE_DESKTOP_CSS).toContain('align-self:center!important; margin-left:auto!important; margin-right:auto!important;');
    expect(CLAUDE_DESKTOP_CSS).toContain('[data-agy-native-update-ghost="true"]');
    expect(CODEX_DESKTOP_CSS).toContain('div.absolute.right-0.top-0:has([data-testid="toggle-aux-sidebar"])');
    expect(CODEX_DESKTOP_CSS).toContain('[data-agy-native-update-ghost="true"]');
    expect(ZCODE_DESKTOP_CSS).toContain('div.absolute.right-0.top-0:has([data-testid="toggle-aux-sidebar"])');
    expect(ZCODE_DESKTOP_CSS).toContain('[data-agy-native-update-ghost="true"]');

    // 4. Codex removes context pill (#agy-pill-context), avatar white border, fixes light preset, and keeps Projects label full-width
    expect(CODEX_DESKTOP_CSS).toContain('body.agy-theme-codex #agy-pill-context');
    expect(CODEX_DESKTOP_CSS).toContain('.agy-cx-avatar-btn:has(img)');
    expect(CODEX_DESKTOP_CSS).toContain('html.agy-theme-codex[data-codex-preset="light"]');
    expect(CODEX_DESKTOP_CSS).toContain('.agy-cx-sidebar-section-label');

    // 5. ZCode new-chat selector has NO broken space typo
    expect(ZCODE_DESKTOP_CSS).toContain('body.agy-theme-zcode[data-agy-zcode-new-chat="true"]');
    expect(ZCODE_DESKTOP_CSS).not.toContain('body.agy-theme-zcode [data-agy-zcode-new-chat="true"]');

    // 6. UI Studio color palette applies to Codex, Claude, ZCode, and Modified Default
    const cfg = createDefaultUiStudioConfig();
    cfg.paletteEnabled = true;
    for (const mode of ['antigravity-flatnew', 'codex', 'claude', 'zcode'] as const) {
      const css = buildUiStudioCss(cfg, mode);
      expect(css.length).toBeGreaterThan(20);
      expect(css).toMatch(/--primary:|--cx-accent:|--cds-accent-brand:|--zc-brand:/);
    }

    // 7. Codex UI switcher dropdown, new-chat header bar ("Этот компьютер" + "Выбрать проект"), and no #agy-pill-context
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
      expect(app.doc.getElementById('agy-cx-brand-menu')).not.toBeNull();
    });
    expect(app.doc.getElementById('agy-pill-context')).toBeNull();

    // Brand menu ("Codex ▾") opens UI switcher with all UIs
    app.doc.getElementById('agy-cx-brand-menu')?.click();
    const switcher = app.doc.getElementById('agy-cx-ui-switcher-menu');
    expect(switcher).not.toBeNull();
    expect(switcher?.textContent).toContain('Antigravity');
    expect(switcher?.textContent).toContain('Antigravity (Original)');
    expect(switcher?.textContent).toContain('Antigravity FlatNew');
    expect(switcher?.textContent).toContain('Codex');
    expect(switcher?.textContent).toContain('Claude');
    expect(switcher?.textContent).toContain('ZCode');
    switcher?.remove();

    // New chat top bar ("Этот компьютер" + "Выбрать проект") renders on empty chat
    const ncBar = app.doc.getElementById('agy-codex-newchat-bar');
    expect(ncBar).not.toBeNull();
    const projBtn = app.doc.getElementById('agy-cx-nc-project');
    expect(projBtn).not.toBeNull();
    projBtn?.click();
    const projDd = app.doc.getElementById('agy-cx-projects-dd');
    expect(projDd).not.toBeNull();
    expect(projDd?.textContent).toMatch(/New project|Новый проект/i);
    expect(projDd?.textContent).toMatch(/Work without a project|Работать без проекта/i);
    projDd?.remove();

    // 8. Claude user card uses official circular avatar + meta layout & Modified Default preserves native color theme
    await app.setTheme('claude');
    const userCard = app.doc.getElementById('agy-claude-user-card');
    expect(userCard?.querySelector('.agy-cl-user-avatar')).not.toBeNull();
    expect(userCard?.querySelector('.agy-cl-user-meta')).not.toBeNull();

    await app.setTheme('antigravity-flatnew');
    const oldStyle = app.doc.getElementById('agy-antigravity-old-theme');
    expect(oldStyle?.textContent).toContain(':not(.agy-theme-antigravity-flatnew)');
    expect(oldStyle?.textContent).toContain('body.agy-theme-antigravity-flatnew *');
    await app.setTheme('antigravity');
    expect(app.doc.body.classList.contains('agy-theme-antigravity-flatnew')).toBe(false);
    expect(app.doc.getElementById('agy-antigravity-old-theme')).toBeNull();
  });

  it('renders genuine Antigravity iconDetails images, places Orchestrator in the middle, and shows single-line Icon | Model without effort on Codex/Claude/ZCode', async () => {
    const GEMINI_IMG = 'https://www.gstatic.com/antigravity/icons/gemini-dark.svg';
    const CLAUDE_IMG = 'https://www.gstatic.com/antigravity/icons/claude-dark.svg';
    expect(detectModelProvider('Gemini 4 Neon (High)')).toBe('gemini');
    expect(detectModelProvider('Claude Opus 5.5 (High)')).toBe('claude');
    expect(renderOfficialModelIcon('Gemini 4 Neon', 14, { iconDetails: { darkUri: GEMINI_IMG } })).toContain(GEMINI_IMG);
    // No homemade icon when iconDetails is absent
    expect(renderOfficialModelIcon('Orchestrator', 14)).toBe('');

    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.getElementById('agy-pill-model')).not.toBeNull();
    });
    const trig = app.doc.querySelector('[data-testid="model-selector-trigger"]') as any;
    const fiber = trig.__reactFiber$test.memoizedProps;
    fiber.modelOptions = [
      { label: 'Gemini 4 Neon (High)', value: 'g4n-high', disabled: false, iconDetails: { darkUri: GEMINI_IMG } },
      { label: 'Gemini 4 Carbon (Medium)', value: 'g4c-med', disabled: false, iconDetails: { darkUri: GEMINI_IMG } },
      { label: 'Claude Opus 5.5 (High)', value: 'co-high', disabled: false, iconDetails: { darkUri: CLAUDE_IMG } },
      { label: 'Orchestrator (Neon)', value: 'orch-neon', disabled: false },
      { label: 'Orchestrator (Carbon)', value: 'orch-carbon', disabled: false },
    ];
    fiber.selectedModel = fiber.modelOptions[0];
    app.setRunning(false);

    // 1. Codex pill shows real official <img> + model name (NO effort suffix)
    await vi.waitFor(() => {
      const pillImg = app.doc.querySelector<HTMLImageElement>('#agy-pill-model img[data-testid="model-selector-icon"]');
      expect(pillImg).toBeNull();
      expect(app.doc.getElementById('agy-pill-model')?.textContent).toBe('Gemini 4 Neon');
    });

    // 2. Codex popover: Orchestrator sits IN THE MIDDLE (between Gemini and Claude), uses spacer (no fake icon),
    //    rows are single-line (no .agy-model-opt-desc effort line), and Orchestrator submenu inherits real Gemini icon!
    app.doc.getElementById('agy-pill-model')?.click();
    app.doc.getElementById('agy-cx-ps-model-switch')?.click();
    const cxPop = app.doc.getElementById('agy-claude-model-popover')!;
    const rowNames = Array.from(cxPop.querySelectorAll('.agy-model-opt-name')).map((el) => el.textContent);
    expect(rowNames).toEqual(['Gemini 4 Neon', 'Gemini 4 Carbon', 'Orchestrator', 'Claude Opus 5.5']);
    expect(cxPop.querySelectorAll('.agy-model-opt-desc').length).toBe(0);
    const orchRow = cxPop.querySelector<HTMLButtonElement>('[data-agy-orchestrator-trigger="true"]')!;
    expect(orchRow.querySelector('.agy-model-brand-spacer')).not.toBeNull();
    expect(orchRow.querySelector('img')).toBeNull();
    orchRow.click();
    const sub = app.doc.getElementById('agy-model-orchestrator-submenu')!;
    const subImgs = Array.from(sub.querySelectorAll<HTMLImageElement>('img[data-testid="model-selector-icon"]'));
    expect(subImgs.length).toBe(2);
    expect(subImgs[0].getAttribute('src')).toBe(GEMINI_IMG);
    cxPop.remove();
    sub.remove();

    // 3. Claude pill shows real official <img> + full model name (NO effort suffix)
    await app.setTheme('claude');
    expect(app.doc.querySelector<HTMLImageElement>('#agy-pill-model img[data-testid="model-selector-icon"]')?.getAttribute('src')).toBe(GEMINI_IMG);
    expect(app.doc.getElementById('agy-pill-model')?.textContent).toBe('Gemini 4 Neon');

    // 4. ZCode button & popover: real official <img>, last effort badge beside model, Orchestrator IN THE MIDDLE
    await app.setTheme('zcode');
    expect(app.doc.querySelector<HTMLImageElement>('#agy-zc-model-btn img[data-testid="model-selector-icon"]')?.getAttribute('src')).toBe(GEMINI_IMG);
    expect(app.doc.getElementById('agy-zc-model-label')?.textContent).toBe('Gemini 4 Neon');
    app.doc.getElementById('agy-zc-model-btn')?.click();
    const zcPop = app.doc.getElementById('agy-zc-thought-popover')!;
    const zcItems = Array.from(zcPop.querySelectorAll('.agy-zc-pop-list .agy-zc-pop-item')).map((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.agy-model-last-effort').forEach((n) => n.remove());
      return clone.textContent?.replace(/[✓›]/g, '').trim();
    });
    expect(zcItems.slice(0, 4)).toEqual(['Gemini 4 Neon', 'Gemini 4 Carbon', 'Orchestrator', 'Claude Opus 5.5']);
    expect(zcPop.querySelector('.agy-model-last-effort')?.textContent).toBe('High');
    zcPop.remove();
  });

  it('supports Orchestrator planner models + thinking effort levels and UI-scoped project context menus & editor', async () => {
    const GEMINI_IMG = 'https://www.gstatic.com/antigravity/icons/gemini-dark.svg';
    const CLAUDE_IMG = 'https://www.gstatic.com/antigravity/icons/claude-dark.svg';

    // Cross-UI icon renderer supports Claude, ZCode, Codex, and Emoji icons everywhere
    expect(renderProjectIconMarkup('claude:Star', '#d97757')).toContain('agy-cds-icon');
    expect(renderProjectIconMarkup('zcode:zap', '#38bdf8')).toContain('<svg');
    expect(renderProjectIconMarkup('emoji:🚀', '#ececec')).toContain('🚀');

    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.getElementById('agy-pill-model')).not.toBeNull();
    });

    // 1. Orchestrator planners + thinking effort levels (Low / Medium / High / Extra High)
    const selectPlanner = vi.fn();
    const trig = app.doc.querySelector('[data-testid="model-selector-trigger"]') as any;
    const planners = [
      { label: 'Gemini 4 Neon (Low)', value: 'p-g4n-low', disabled: false, iconDetails: { darkUri: GEMINI_IMG } },
      { label: 'Gemini 4 Neon (Medium)', value: 'p-g4n-med', disabled: false, iconDetails: { darkUri: GEMINI_IMG } },
      { label: 'Gemini 4 Neon (High)', value: 'p-g4n-high', disabled: false, iconDetails: { darkUri: GEMINI_IMG } },
      { label: 'Gemini 4 Neon (Extra High)', value: 'p-g4n-xh', disabled: false, iconDetails: { darkUri: GEMINI_IMG } },
      { label: 'Claude Opus 5.5 (Medium)', value: 'p-co-med', disabled: false, iconDetails: { darkUri: CLAUDE_IMG } },
    ];
    const fiber = trig.__reactFiber$test.memoizedProps;
    fiber.modelOptions = [
      { label: 'Gemini 4 Neon (High)', value: 'g4n-high', disabled: false, iconDetails: { darkUri: GEMINI_IMG } },
      { label: 'Orchestrator', value: 'orch', disabled: false },
      { label: 'Claude Opus 5.5 (High)', value: 'co-high', disabled: false, iconDetails: { darkUri: CLAUDE_IMG } },
    ];
    fiber.selectedModel = fiber.modelOptions[1]; // Orchestrator selected!
    fiber.orchestratorPlanners = planners;
    fiber.orchestratorSelectedPlanner = planners[1]; // Gemini 4 Neon (Medium)
    fiber.setOrchestratorPlanner = selectPlanner;
    app.win.dispatchEvent(new app.win.CustomEvent('agy:native-state', {
      detail: JSON.stringify({
        running: false,
        selectedModel: fiber.selectedModel,
        modelOptions: fiber.modelOptions,
        orchestratorPlanners: planners,
        orchestratorSelectedPlanner: planners[1],
      }),
    }));

    // Effort pill stays VISIBLE for Orchestrator and displays planner thinking effort ("Medium")
    await vi.waitFor(() => {
      const effortPill = app.doc.getElementById('agy-pill-effort') as HTMLButtonElement | null;
      expect(effortPill).not.toBeNull();
      expect(effortPill?.hidden).toBe(false);
      expect(effortPill?.textContent).toBe('Medium');
    });

    // Model popover -> Orchestrator -> Planner submenu -> Effort submenu (Low / Medium / High / Extra High)
    app.doc.getElementById('agy-pill-model')?.click();
    app.doc.getElementById('agy-cx-ps-model-switch')?.click();
    const pop = app.doc.getElementById('agy-claude-model-popover')!;
    pop.querySelector<HTMLButtonElement>('[data-agy-orchestrator-trigger="true"]')?.click();
    const orchSub = app.doc.getElementById('agy-model-orchestrator-submenu')!;
    expect(orchSub.textContent).toContain('Gemini 4 Neon');
    expect(orchSub.textContent).toContain('Claude Opus 5.5');
    const plannerRow = orchSub.querySelector<HTMLButtonElement>('[data-agy-orch-planner="Gemini 4 Neon"]')!;
    plannerRow.dispatchEvent(new app.win.MouseEvent('mouseenter', { bubbles: true }));
    const effSub = app.doc.getElementById('agy-model-orch-effort-submenu')!;
    expect(effSub).not.toBeNull();
    expect(effSub.textContent).toContain('Low');
    expect(effSub.textContent).toContain('Medium');
    expect(effSub.textContent).toContain('High');
    expect(effSub.textContent).toContain('Extra High');
    pop.remove(); orchSub.remove(); effSub.remove();

    // 2. Codex project context menu (Photo 5) + Codex-scoped editor (NO Claude/ZCode tabs)
    const projHdr = app.doc.querySelector<HTMLElement>('[data-testid="project-header"]')!;
    projHdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 }));
    const cxMenu = app.doc.getElementById('agy-project-context-menu')!;
    expect(cxMenu.classList.contains('is-codex')).toBe(true);
    expect(cxMenu.textContent).toContain('Закрепить');
    expect(cxMenu.textContent).toContain('Редактировать');
    expect(cxMenu.textContent).toContain('Открыть в Проводнике');
    expect(cxMenu.textContent).toContain('Убрать проект');
    cxMenu.querySelector<HTMLButtonElement>('[data-act="edit"]')?.click();
    const cxEdit = app.doc.getElementById('agy-proj-edit-overlay')!;
    expect(cxEdit.querySelector('[data-edit-scope="codex"]')).not.toBeNull();
    expect(cxEdit.querySelector('[data-pack="claude"]')).toBeNull();
    cxEdit.remove();

    // 3. Claude project context menu (Photo 4) + Claude-scoped editor (NO Codex/ZCode tabs)
    await app.setTheme('claude');
    const moreBtn = projHdr.querySelector<HTMLButtonElement>('.agy-proj-more-btn')!;
    expect(moreBtn).not.toBeNull();
    moreBtn.click();
    const clMenu = app.doc.getElementById('agy-project-context-menu')!;
    expect(clMenu.classList.contains('is-claude')).toBe(true);
    expect(clMenu.textContent).toContain('Pin Project');
    expect(clMenu.textContent).toContain('Copy Project Name');
    expect(clMenu.textContent).toContain('Project Settings');
    expect(clMenu.textContent).toContain('Show in File Explorer');
    expect(clMenu.textContent).toContain('Delete Project');
    clMenu.querySelector<HTMLButtonElement>('[data-act="edit"]')?.click();
    const clEdit = app.doc.getElementById('agy-proj-edit-overlay')!;
    expect(clEdit.querySelector('[data-edit-scope="claude"]')).not.toBeNull();
    expect(clEdit.querySelector('[data-pack="codex"]')).toBeNull();
    clEdit.remove();

    // 4. Modified Default Antigravity ("агу") editor exposes ALL UI icon packs (Codex + Claude + ZCode + Emoji)
    await app.setTheme('antigravity-flatnew');
    projHdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 }));
    app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="edit"]')?.click();
    const allEdit = app.doc.getElementById('agy-proj-edit-overlay')!;
    expect(allEdit.querySelector('[data-edit-scope="all"]')).not.toBeNull();
    expect(allEdit.querySelector('[data-pack="codex"]')).not.toBeNull();
    expect(allEdit.querySelector('[data-pack="claude"]')).not.toBeNull();
    expect(allEdit.querySelector('[data-pack="zcode"]')).not.toBeNull();
    expect(allEdit.querySelector('[data-pack="emoji"]')).not.toBeNull();
    allEdit.remove();
  });

  it('verifies clean Codex WebP sprites, Codex sidebar nav + raised welcome, UI Studio 1+4 animation grid + Steps CSS, compact permissions, channels, and weekly quota classification', async () => {
    // 1. Every embedded WebP sprite in CODEX_SPRITES_CSS starts with valid RIFF....WEBP bytes (no 2-byte offset corruption!)
    const webpMatches = [...CODEX_SPRITES_CSS.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)];
    expect(webpMatches.length).toBe(9);
    for (const m of webpMatches) {
      const buf = Buffer.from(m[1], 'base64');
      expect(buf.toString('ascii', 0, 4)).toBe('RIFF');
      expect(buf.toString('ascii', 8, 12)).toBe('WEBP');
      expect(buf.readUInt32LE(4)).toBe(buf.length - 8);
    }

    // 2. Compact Codex permissions popover & raised Codex welcome hero in CSS
    expect(CODEX_DESKTOP_CSS).toContain('width: min(600px');
    expect(CODEX_DESKTOP_CSS).toContain('margin-top: -38px !important;');

    // 3. UI Studio buildUiStudioCss supports zcode-wf and all real Antigravity Steps selectors
    const cfg = createDefaultUiStudioConfig();
    cfg.nativeCodeAnim = 'zcode-wf';
    cfg.stepsMode = 'enhanced';
    const zcNativeCss = buildUiStudioCss(cfg, 'antigravity-flatnew');
    expect(zcNativeCss).toContain('#agy-native-code-activity .agy-zc-wf-face');
    expect(zcNativeCss).toContain('[data-testid="worked-for-collapsible"]');
    expect(zcNativeCss).toContain('[data-agy-transcript="tool-trigger"]');
    cfg.stepsAnimated = false;
    expect(buildUiStudioCss(cfg, 'antigravity-flatnew')).toContain('body[data-agy-steps-anim="off"]');

    // 4. UI Studio panel renders top full-span Antigravity Native card + 4 cards (Codex, Claude, ZCode, Off) & real Antigravity Steps preview
    const panelDom = new JSDOM('<!doctype html><html><head></head><body><div id="agy-ui-plus-panel"></div></body></html>');
    activeDoms.push(panelDom);
    const prevDoc = (globalThis as any).document;
    const prevWin = (globalThis as any).window;
    (globalThis as any).document = panelDom.window.document;
    (globalThis as any).window = panelDom.window;
    try {
      const host = panelDom.window.document.getElementById('agy-ui-plus-panel')!;
      renderUiStudioPanel(host, {
        getThemeMode: () => 'antigravity-flatnew',
        setThemeMode: async () => {},
        getConfig: () => createDefaultUiStudioConfig(),
        updateConfig: () => {},
        showToast: () => {},
      });
      const animCards = host.querySelectorAll('.uis-anim-card');
      expect(animCards.length).toBe(5);
      expect(animCards[0].classList.contains('full-span')).toBe(true);
      expect(animCards[0].getAttribute('data-anim-mode')).toBe('native');
      expect(Array.from(animCards).map((c) => c.getAttribute('data-anim-mode'))).toEqual([
        'native', 'codex-sprites', 'claude-clawd', 'zcode-wf', 'off',
      ]);
      expect(host.textContent).not.toContain('99/99 passed');
      expect(host.textContent).toContain('Thought for 3s');
    } finally {
      (globalThis as any).document = prevDoc;
      (globalThis as any).window = prevWin;
    }

    // 5. Codex sidebar nav ("Пространство", "Проверка кода", "Плагины", "Ещё" -> "Запланировано" / "Настроить боковую панель")
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.getElementById('agy-codex-sidebar-nav')).not.toBeNull();
    });
    const navEl = app.doc.getElementById('agy-codex-sidebar-nav')!;
    expect(navEl.textContent).toContain('Пространство');
    expect(navEl.textContent).toContain('Проверка кода');
    expect(navEl.textContent).toContain('Плагины');
    expect(navEl.textContent).toContain('Ещё');
    app.doc.getElementById('agy-cx-sidebar-more-btn')?.click();
    const morePop = app.doc.getElementById('agy-cx-sidebar-more-pop')!;
    expect(morePop).not.toBeNull();
    expect(morePop.textContent).toContain('Запланировано');
    expect(morePop.textContent).toContain('Настроить боковую панель');
    morePop.remove();

    // 6. Weekly quota survives even when pool returns 5h only and weekly reset is < 24h away (e.g. 12h away)
    const future4h = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
    const future12h = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
    app.win.dispatchEvent(new app.win.CustomEvent('agy:native-state', {
      detail: JSON.stringify({
        modelOptions: [],
        modelQuotas: [
          { id: 'gemini-4-neon', label: 'Gemini 4 Neon', remainingFraction: 0.72, resetTime: future4h },
          { id: 'gemini-4-neon:weekly', label: 'Gemini 4 Neon', remainingFraction: 0.33, resetTime: future12h },
        ],
      }),
    }));
    app.doc.getElementById('agy-cx-usage-btn')?.click();
    await vi.waitFor(() => {
      const usagePop = app.doc.getElementById('agy-cx-usage-popover');
      expect(usagePop?.textContent).toContain('72%');
      expect(usagePop?.textContent).toContain('33%');
    });
    app.doc.getElementById('agy-cx-usage-popover')?.remove();
  });

  it('suspends all custom UI elements during sign-in / onboarding and restores chosen UI after login', async () => {
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
      expect(app.doc.getElementById('agy-codex-nav-rail')).not.toBeNull();
    });

    // Navigate to /onboarding (Antigravity sign-in screen) -> ALL Codex UI chrome must disappear
    app.win.history.pushState({}, '', '/onboarding');
    app.win.dispatchEvent(new app.win.Event('popstate'));
    await vi.waitFor(() => {
      expect(app.doc.body.getAttribute('data-agy-auth-screen')).toBe('true');
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(false);
      expect(app.doc.getElementById('agy-codex-nav-rail')).toBeNull();
      expect(app.doc.getElementById('agy-codex-topbar')).toBeNull();
      expect(app.doc.getElementById('agy-codex-main-header')).toBeNull();
    });

    // Switching theme while on /onboarding must NOT inject Claude/ZCode chrome onto login screen
    await app.setTheme('claude');
    expect(app.doc.body.classList.contains('agy-theme-claude')).toBe(false);
    expect(app.doc.getElementById('agy-claude-chrome-bar')).toBeNull();

    // Completing login (back to '/') automatically restores the selected Claude UI
    app.win.history.pushState({}, '', '/');
    app.win.dispatchEvent(new app.win.Event('popstate'));
    await vi.waitFor(() => {
      expect(app.doc.body.hasAttribute('data-agy-auth-screen')).toBe(false);
      expect(app.doc.body.classList.contains('agy-theme-claude')).toBe(true);
      expect(app.doc.getElementById('agy-claude-chrome-bar')).not.toBeNull();
    });

    // Native project ⋮ & + buttons work cleanly without duplicate .agy-proj-more-btn in Modified Antigravity,
    // while phantom native Antigravity hover buttons are suppressed in Custom UIs (Claude/Codex/ZCode)
    const projHdr = app.doc.querySelector<HTMLElement>('[data-testid="project-header"]')!;
    const nativeMore = app.doc.createElement('button');
    nativeMore.type = 'button';
    nativeMore.setAttribute('aria-haspopup', 'menu');
    nativeMore.innerHTML = '<svg class="lucide lucide-ellipsis-vertical"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>';
    const nativePlus = app.doc.createElement('button');
    nativePlus.type = 'button';
    nativePlus.setAttribute('aria-label', 'New conversation');
    const plusClicks = vi.fn();
    nativePlus.addEventListener('click', plusClicks);
    nativePlus.innerHTML = '<svg class="lucide lucide-plus"><path d="M5 12h14"/></svg>';
    projHdr.append(nativeMore, nativePlus);

    await app.setTheme('antigravity-flatnew');
    expect(nativeMore.hasAttribute('data-agy-native-proj-ui')).toBe(false);
    expect(projHdr.querySelector('.agy-proj-more-btn')).toBeNull();
    nativeMore.click();
    expect(app.doc.getElementById('agy-project-context-menu')?.classList.contains('is-native')).toBe(true);
    app.doc.getElementById('agy-project-context-menu')?.remove();
    nativePlus.click();
    expect(plusClicks).toHaveBeenCalledTimes(1);
    expect(app.doc.getElementById('agy-project-context-menu')).toBeNull();

    // Switching to Custom UIs (Claude/Codex/ZCode) hides phantom native ⋮ & + overlays cleanly
    await app.setTheme('claude');
    expect(nativeMore.getAttribute('data-agy-native-proj-ui')).toBe('true');
    expect(nativePlus.getAttribute('data-agy-native-proj-ui')).toBe('true');
    expect(projHdr.querySelector('.agy-proj-more-btn')).not.toBeNull();

    // Verify SHARED_THEME_UI_CSS hides native chat-row & project-header hover overlays & keeps text truncation clean
    expect(SHARED_THEME_UI_CSS).toContain('[data-agy-native-row-ui="true"]');
    expect(SHARED_THEME_UI_CSS).toContain('[data-agy-native-proj-ui="true"]');
    expect(SHARED_THEME_UI_CSS).toContain('border:none;');
  });

  it('removes custom #agy-error-window and supports native Antigravity error banner across all non-Codex UIs', async () => {
    const app = mountPreloadWithTheme('antigravity-flatnew');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-antigravity-flatnew')).toBe(true);
    });

    // Inject Antigravity's native error banner ("Agent terminated due to error") directly above antigravity.agentSidePanelInputBox
    const inputWrap = app.doc.querySelector<HTMLElement>('[data-testid="agent-input-box"]')!;
    const inputBox = app.doc.getElementById('antigravity.agentSidePanelInputBox')!;
    const nativeCard = app.doc.createElement('div');
    nativeCard.className = 'rounded-xl border p-3';
    const retryClicks = vi.fn();
    nativeCard.innerHTML = `
      <div><span>Agent terminated due to error</span><button type="button" aria-label="Close">×</button></div>
      <p>You can prompt the model to try again or start a new conversation if the error persists.</p>
      <p>See our <a href="https://antigravity.google/troubleshooting">troubleshooting guide</a> for more help.</p>
      <div><button type="button">Copy debug info</button><button type="button" class="retry-btn">Retry</button></div>
    `;
    nativeCard.querySelector('.retry-btn')?.addEventListener('click', retryClicks);
    inputBox.before(nativeCard);

    // 1. Modified Default Antigravity: marks native card, never spawns #agy-error-window
    await vi.waitFor(() => {
      expect(nativeCard.getAttribute('data-agy-native-error-card')).toBe('true');
    });
    app.emitIpc('agy:model-error', { status: 429, message: 'Quota exhausted', timestamp: Date.now() });
    expect(app.doc.getElementById('agy-error-window')).toBeNull();
    nativeCard.querySelector<HTMLButtonElement>('.retry-btn')?.click();
    expect(retryClicks).toHaveBeenCalledTimes(1);

    // 2. Claude UI: marks native card, hides #agy-clawd while error card is docked, sets --primary
    await app.setTheme('claude');
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-claude')).toBe(true);
      expect(nativeCard.getAttribute('data-agy-native-error-card')).toBe('true');
      expect(app.doc.getElementById('agy-error-window')).toBeNull();
    });
    const clawd = app.doc.getElementById('agy-clawd');
    if (clawd) {
      expect(clawd.style.visibility).toBe('hidden');
    }

    // 3. ZCode UI: marks native card, keeps #agy-zcode-project-strip attached to inputBox (banner stays cleanly above strip), doesn't treat viewport as empty
    await app.setTheme('zcode');
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-zcode')).toBe(true);
      expect(nativeCard.getAttribute('data-agy-native-error-card')).toBe('true');
      const strip = app.doc.getElementById('agy-zcode-project-strip');
      expect(strip?.nextElementSibling).toBe(inputBox);
      expect(app.doc.body.getAttribute('data-agy-zcode-new-chat')).toBe('false');
      expect(app.doc.getElementById('agy-error-window')).toBeNull();
    });

    // 4. Codex UI: native banner works natively without tagging or spawning #agy-error-window
    await app.setTheme('codex');
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
      expect(nativeCard.hasAttribute('data-agy-native-error-card')).toBe(false);
      expect(app.doc.getElementById('agy-error-window')).toBeNull();
    });

    // Verify CSS across shared, Claude, ZCode, and Default UI Studio
    expect(SHARED_THEME_UI_CSS).not.toContain('#agy-error-window');
    expect(SHARED_THEME_UI_CSS).toContain('body:not(.agy-theme-codex) [data-agy-native-error-card="true"]');
    expect(CLAUDE_DESKTOP_CSS).toContain('--primary: var(--cds-accent-primary)!important;');
    expect(ZCODE_DESKTOP_CSS).toContain('body.agy-theme-zcode [data-testid="agent-input-box"]');
    const studioCfg = { ...createDefaultUiStudioConfig(), paletteEnabled: true };
    const studioCss = buildUiStudioCss(studioCfg, 'antigravity-flatnew');
    expect(studioCss).not.toContain('body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) [data-testid="agent-input-box"]');
    expect(studioCss).toContain('--card-border:');
  });

  it('fixes Pin, Show in File Explorer, and Remove Project across ALL 4 UIs plus redesigned Edit Project modal (Modified AGY & Codex)', async () => {
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
    });

    const list = app.doc.querySelector<HTMLElement>('[data-testid="virtuoso-item-list"]')!;
    list.innerHTML = '';

    const makeProj = (path: string, title: string, chatTitle: string) => {
      const hdr = app.doc.createElement('div');
      hdr.setAttribute('data-testid', 'project-header');
      hdr.innerHTML = `<span class="truncate">${title}</span>`;
      (hdr as any).__reactFiber$test = { memoizedProps: { workspace: { workspaceFolderAbsoluteUri: `file:///${path.replace(/\\/g, '/')}` } }, return: null };
      const row = app.doc.createElement('div');
      row.setAttribute('data-testid', 'conversation-row-sidebar');
      row.innerHTML = `<span class="truncate">${chatTitle}</span>`;
      list.append(hdr, row);
      return { hdr, row };
    };

    const p1 = makeProj('C:/Work/AlphaApp', 'AlphaApp', 'Alpha chat');
    const p2 = makeProj('C:/Work/VanishOneVPN', 'VanishOneVPN', 'Vanish chat 1');

    // Sync across all 4 UIs: Pin moves project block to top via flex order, Remove hides BOTH header & child chat row
    for (const theme of ['codex', 'claude', 'zcode', 'antigravity-flatnew'] as const) {
      await app.setTheme(theme);

      // Pin VanishOneVPN
      p2.hdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
      app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="pin"]')?.click();
      await vi.waitFor(() => {
        expect(p2.hdr.getAttribute('data-agy-pinned')).not.toBeNull();
        expect(list.getAttribute('data-agy-has-pinned')).toBe('true');
        expect(Number(p2.hdr.style.order)).toBeLessThan(Number(p1.hdr.style.order));
        expect(Number(p2.row.style.order)).toBeLessThan(Number(p1.row.style.order));
      });

      // Unpin VanishOneVPN back for next check
      p2.hdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
      app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="pin"]')?.click();
      await vi.waitFor(() => {
        expect(p2.hdr.hasAttribute('data-agy-pinned')).toBe(false);
        expect(list.hasAttribute('data-agy-has-pinned')).toBe(false);
      });
    }

    // Redesigned Edit Project modal in Codex and Modified Default AGY ("агу")
    for (const theme of ['codex', 'antigravity-flatnew'] as const) {
      await app.setTheme(theme);
      p2.hdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
      app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="edit"]')?.click();

      const overlay = app.doc.getElementById('agy-proj-edit-overlay')!;
      expect(overlay.querySelector('.agy-pe-hdr h3')?.textContent).toBe('Редактировать проект');
      expect(overlay.querySelector('#agy-pe-folders-card')?.textContent).toContain('VanishOneVPN');
      expect(overlay.querySelector('#agy-pe-add-folder')?.textContent).toContain('Добавить папку');
      expect(overlay.querySelector('#agy-pe-delete')?.textContent).toContain('Удалить локальный проект');

      const popover = overlay.querySelector<HTMLElement>('#agy-pe-icon-popover')!;
      expect(popover.hidden).toBe(true);
      overlay.querySelector<HTMLButtonElement>('#agy-pe-icon-btn')?.click();
      expect(popover.hidden).toBe(false);
      expect(overlay.querySelector('#agy-pe-clear')?.textContent).toContain('Очистить');
      expect(overlay.querySelector('#agy-pe-search')).not.toBeNull();
      expect(overlay.querySelectorAll('.agy-pe-swatch').length).toBeGreaterThanOrEqual(8);

      const nameInput = overlay.querySelector<HTMLInputElement>('#agy-pe-name')!;
      nameInput.value = 'Vanish Chat';
      overlay.querySelector<HTMLButtonElement>('#agy-pe-save')?.click();
      await vi.waitFor(() => {
        expect(p2.hdr.querySelector('span.truncate')?.textContent).toBe('Vanish Chat');
      });
    }

    // Reveal in Explorer: falls back cleanly to workspace:open-external when projects:reveal-in-explorer is absent (older app.asar), even if header.title is basename only
    p2.hdr.setAttribute('title', 'VanishOneVPN');
    const origInvoke = app.ipcInvokeMock.getMockImplementation()!;
    const openedExt: any[] = [];
    app.ipcInvokeMock.mockImplementation(async (channel: string, payload?: any) => {
      if (channel === 'projects:reveal-in-explorer') {
        throw new Error("No handler registered for 'projects:reveal-in-explorer'");
      }
      if (channel === 'workspace:open-external') {
        openedExt.push(payload);
        return { success: true };
      }
      return origInvoke(channel, payload);
    });
    await app.setTheme('antigravity-flatnew');
    p2.hdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
    app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="reveal"]')?.click();
    await vi.waitFor(() => {
      expect(openedExt.length).toBeGreaterThanOrEqual(1);
      expect(openedExt[0]).toEqual({ target: 'explorer', path: 'C:/Work/VanishOneVPN' });
    });

    // Remove Project hides BOTH header & child chat rows in Codex & Modified Default AGY (both attribute and inline !important display:none)
    expect(SHARED_THEME_UI_CSS).toContain('[data-agy-hidden-project="true"]');
    p2.hdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
    app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="remove"]')?.click();
    await vi.waitFor(() => {
      expect(p2.hdr.hasAttribute('data-agy-hidden-project')).toBe(true);
      expect(p2.row.hasAttribute('data-agy-hidden-project')).toBe(true);
      expect(p2.hdr.style.display).toBe('none');
      expect(p2.row.style.display).toBe('none');
      expect(p1.hdr.hasAttribute('data-agy-hidden-project')).toBe(false);
    });

    // Codex sidebar collapse toggle works deterministically and survives DOM re-morphs
    await app.setTheme('codex');
    const sbToggle = app.doc.getElementById('agy-cx-top-sidebar')!;
    expect(app.doc.body.classList.contains('agy-cx-sidebar-collapsed')).toBe(false);
    sbToggle.click();
    expect(app.doc.body.classList.contains('agy-cx-sidebar-collapsed')).toBe(true);
    await app.setTheme('codex');
    expect(app.doc.body.classList.contains('agy-cx-sidebar-collapsed')).toBe(true);
    sbToggle.click();
    expect(app.doc.body.classList.contains('agy-cx-sidebar-collapsed')).toBe(false);

    // Codex single hover scrollbar (no *::-webkit-scrollbar, no arrow buttons) & responsive proportions CSS
    expect(CODEX_DESKTOP_CSS).not.toContain('*::-webkit-scrollbar');
    expect(CODEX_DESKTOP_CSS).toContain('::-webkit-scrollbar-button');
    expect(CODEX_DESKTOP_CSS).toContain('[data-agy-cx-sb-scroll="true"]');
    expect(CODEX_DESKTOP_CSS).toContain('[data-agy-cx-hide-dots="true"]');
    expect(CODEX_DESKTOP_CSS).toContain('max-width:min(680px, 100%) !important');
    expect(app.doc.querySelector('[data-sidebar-scroll-container]')?.getAttribute('data-agy-cx-sb-scroll')).toBe('true');
    // Also verify intermediate wrapper inside [data-testid="virtuoso-item-list"] never prevents Pin/Remove separation
    const innerWrap = app.doc.createElement('div');
    innerWrap.className = 'space-y-1';
    list.replaceChildren(innerWrap);
    const w1 = makeProj('C:/Work/One', 'One', 'One chat');
    const w2 = makeProj('C:/Work/Two', 'Two', 'Two chat');
    innerWrap.append(w1.hdr, w1.row, w2.hdr, w2.row);
    await app.setTheme('codex');
    w2.hdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
    app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="pin"]')?.click();
    await vi.waitFor(() => {
      expect(innerWrap.getAttribute('data-agy-has-pinned')).toBe('true');
      expect(Number(w2.hdr.style.order)).toBeLessThan(Number(w1.hdr.style.order));
    });
  }, 15000);

  it('registers newly created Codex and Claude custom-UI projects into Antigravity LS pool (AddTrackedWorkspace + SetWorkingDirectories)', async () => {
    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-codex')).toBe(true);
    });

    const lsCalls: Array<{ method: string; payload: any }> = [];
    const origInvoke = app.ipcInvokeMock.getMockImplementation()!;
    app.ipcInvokeMock.mockImplementation(async (channel: string, payload?: any, extra?: any) => {
      if (channel === 'projects:create-folder') {
        return {
          success: true,
          path: `C:\\Projects\\${payload.name}`,
          uri: `file:///c%3A/Projects/${encodeURIComponent(payload.name)}`,
          name: payload.name,
        };
      }
      if (channel === 'projects:pick-folder') {
        return { success: true, canceled: false, path: 'C:\\ExistingRepo' };
      }
      if (channel === 'ls:rpc') {
        lsCalls.push({ method: payload, payload: extra });
        if (payload === 'GetWorkingDirectories') {
          return { success: true, data: { directories: [{ absoluteUri: 'file:///c%3A/Projects/Alpha' }] } };
        }
        return { success: true, data: {} };
      }
      return origInvoke(channel, payload);
    });

    // 1. Codex Create Project modal registers string workspace URI + appends to WorkingDirectories
    const addBtn = app.doc.createElement('button');
    addBtn.type = 'button';
    addBtn.setAttribute('data-testid', 'sidebar-add-project-button');
    app.doc.querySelector('[role="navigation"][aria-label="Sidebar"]')?.append(addBtn);
    addBtn.click();
    const cxName = app.doc.getElementById('agy-cm-name') as HTMLInputElement;
    cxName.value = 'NovaApp';
    app.doc.getElementById('agy-cm-submit')?.click();

    await vi.waitFor(() => {
      const addWs = lsCalls.find((c) => c.method === 'AddTrackedWorkspace');
      const setDirs = lsCalls.find((c) => c.method === 'SetWorkingDirectories');
      expect(addWs?.payload).toEqual({
        workspace: 'file:///c%3A/Projects/NovaApp',
        doNotWatchFiles: false,
        isPassiveWorkspace: false,
      });
      expect(setDirs?.payload?.directoryUris).toContain('file:///c%3A/Projects/Alpha');
      expect(setDirs?.payload?.directoryUris).toContain('file:///c%3A/Projects/NovaApp');
    });

    // 2. Claude existing-folder flow registers picked folder into pool without creating nested folder
    lsCalls.length = 0;
    await app.setTheme('claude');
    addBtn.click();
    app.doc.querySelector<HTMLButtonElement>('[data-mode="existing"]')?.click();
    await vi.waitFor(() => {
      expect((app.doc.getElementById('agy-cl-pm-name') as HTMLInputElement)?.value).toBe('ExistingRepo');
    });
    app.doc.getElementById('agy-cl-pm-submit')?.click();

    await vi.waitFor(() => {
      const addWs = lsCalls.find((c) => c.method === 'AddTrackedWorkspace');
      const setDirs = lsCalls.find((c) => c.method === 'SetWorkingDirectories');
      expect(addWs?.payload?.workspace).toBe('file:///c%3A/ExistingRepo');
      expect(setDirs?.payload?.directoryUris).toContain('file:///c%3A/ExistingRepo');
    });
  }, 15000);

  it('lets the native Codex sidebar handle resize the sidebar and chat together', async () => {
    expect(CODEX_DESKTOP_CSS).not.toContain('--agy-cx-sidebar-w');
    expect(CODEX_DESKTOP_CSS).toContain('width:100%; min-width:0; max-width:100%');
    expect(CLAUDE_DESKTOP_CSS).toContain('width: var(--agy-sidebar-edge, 228px)');
    expect(CLAUDE_DESKTOP_CSS).not.toContain('width:228px!important; min-width:228px!important;');
    expect(ZCODE_DESKTOP_CSS).toContain('--agy-zc-sidebar-w');
    expect(SHARED_THEME_UI_CSS).toContain('#agy-sidebar-resizer');

    const app = mountPreloadWithTheme('codex');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.querySelector('[role="navigation"][aria-label="Sidebar"]')).not.toBeNull();
    });
    const nav = app.doc.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"]')!;
    expect(app.doc.getElementById('agy-sidebar-resizer')).toBeNull();
    expect(nav.style.width).toBe('');
    expect(app.doc.documentElement.style.getPropertyValue('--agy-cx-sidebar-w')).toBe('');

    await app.setTheme('antigravity-flatnew');
    expect(app.doc.getElementById('agy-sidebar-resizer')).toBeNull();
  }, 15000);

  it('eliminates Claude top-right black ghost boxes, styles Antigravity 2.39+ user bubbles authentically, and prevents project list disappearance', async () => {
    expect(CLAUDE_DESKTOP_CSS).toContain('[data-agy-native-right-ghost="true"]');
    expect(CODEX_DESKTOP_CSS).toContain('[data-agy-native-right-ghost="true"]');
    expect(ZCODE_DESKTOP_CSS).toContain('[data-agy-native-right-ghost="true"]');
    expect(CLAUDE_DESKTOP_CSS).toContain('[data-testid="user-message-bubble"]');
    expect(SHARED_THEME_UI_CSS).toContain(':not([data-testid="project-header"])');

    const app = mountPreloadWithTheme('claude');
    activeDoms.push(app.dom);
    await vi.waitFor(() => {
      expect(app.doc.body.classList.contains('agy-theme-claude')).toBe(true);
    });

    // 1. Top-right phantom wrapper without literal Tailwind .z-50 class gets tagged & cleared on theme exit
    const ghostOuter = app.doc.createElement('div');
    ghostOuter.className = 'custom-native-top-right';
    const auxBtn = app.doc.createElement('button');
    auxBtn.setAttribute('data-testid', 'toggle-aux-sidebar');
    ghostOuter.append(auxBtn);
    app.doc.getElementById('root')?.append(ghostOuter);
    vi.spyOn(ghostOuter, 'getBoundingClientRect').mockReturnValue({
      left: 1120, top: 36, right: 1280, bottom: 82, width: 160, height: 46, x: 1120, y: 36, toJSON() { return this; },
    } as DOMRect);

    await app.setTheme('claude');
    expect(ghostOuter.getAttribute('data-agy-native-right-ghost')).toBe('true');

    // 2. Recycled Virtuoso project wrapper with stale hidden marker is un-hidden for active project
    const nav = app.doc.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"]')!;
    const recycledItem = app.doc.createElement('div');
    recycledItem.setAttribute('data-agy-hidden-project', 'true');
    recycledItem.style.setProperty('display', 'none', 'important');
    const hdr = app.doc.createElement('button');
    hdr.setAttribute('data-testid', 'project-header');
    hdr.innerHTML = '<span class="truncate">ActiveProj</span>';
    recycledItem.append(hdr);
    nav.append(recycledItem);

    await app.setTheme('codex');
    expect(recycledItem.hasAttribute('data-agy-hidden-project')).toBe(false);
    expect(recycledItem.style.display).toBe('');

    // 3. Empty GetWorkingDirectories must NOT call SetWorkingDirectories, AND CreateProject registers ~/.gemini/config/projects entry
    const lsCalls: Array<{ method: string; payload: any }> = [];
    const origInvoke = app.ipcInvokeMock.getMockImplementation()!;
    app.ipcInvokeMock.mockImplementation(async (channel: string, payload?: any, extra?: any) => {
      if (channel === 'projects:create-folder') {
        return { success: true, path: 'C:\\Projects\\SafeProj', uri: 'file:///c%3A/Projects/SafeProj', name: payload.name };
      }
      if (channel === 'ls:rpc') {
        lsCalls.push({ method: payload, payload: extra });
        if (payload === 'GetWorkingDirectories') return { success: true, data: { directories: [] } };
        if (payload === 'ListProjects') return { success: true, data: { projectIds: [] } };
        return { success: true, data: {} };
      }
      return origInvoke(channel, payload);
    });
    const addBtn = app.doc.createElement('button');
    addBtn.type = 'button';
    addBtn.setAttribute('data-testid', 'sidebar-add-project-button');
    nav.append(addBtn);
    addBtn.click();
    (app.doc.getElementById('agy-cm-name') as HTMLInputElement).value = 'SafeProj';
    app.doc.getElementById('agy-cm-submit')?.click();

    await vi.waitFor(() => {
      expect(lsCalls.some((c) => c.method === 'AddTrackedWorkspace')).toBe(true);
      expect(lsCalls.some((c) => c.method === 'CreateProject')).toBe(true);
    });
    expect(lsCalls.some((c) => c.method === 'SetWorkingDirectories')).toBe(false);
    const createCall = lsCalls.find((c) => c.method === 'CreateProject')!;
    expect(createCall.payload?.backend).toBe('BACKEND_TYPE_LOCAL');
    expect(createCall.payload?.project?.name).toBe('SafeProj');
    expect(createCall.payload?.project?.isWorkspaceOnly).toBe(false);
    expect(createCall.payload?.project?.projectResources?.resources?.[0]?.folderUri).toBe('file:///c%3A/Projects/SafeProj');

    // 4. Virtuoso [data-index] wrapper never gets display:none directly on hide, AND hidden projects can be restored from context menu
    const virtuosoList = app.doc.querySelector<HTMLElement>('[data-testid="virtuoso-item-list"]')!;
    const vItem = app.doc.createElement('div');
    vItem.setAttribute('data-index', '9');
    const vHdr = app.doc.createElement('button');
    vHdr.setAttribute('data-testid', 'project-header');
    vHdr.setAttribute('data-project-label', 'C:\\Projects\\HiddenV');
    vHdr.innerHTML = '<span class="truncate">HiddenV</span>';
    vItem.append(vHdr);
    virtuosoList.append(vItem);
    await app.setTheme('codex');
    vHdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
    app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="remove"]')?.click();
    await vi.waitFor(() => {
      expect(vHdr.style.display).toBe('none');
    });
    expect(vItem.style.display).not.toBe('none');

    // Restore archived projects via context menu on another project
    await vi.waitFor(() => {
      hdr.dispatchEvent(new app.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
      expect(app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="restore-archived"]')).not.toBeNull();
    });
    const restoreBtn = app.doc.querySelector<HTMLButtonElement>('#agy-project-context-menu [data-act="restore-archived"]');
    expect(restoreBtn).not.toBeNull();
    restoreBtn?.click();
    await vi.waitFor(() => {
      expect(vHdr.style.display).toBe('');
      expect(vHdr.hasAttribute('data-agy-hidden-project')).toBe(false);
      expect(lsCalls.some((c) => c.method === 'CreateProject' && c.payload?.project?.name === 'HiddenV')).toBe(true);
    });

    // 5. Codex never blocks [data-virtuoso-scroller] scroll when nested inside [data-sidebar-scroll-container]
    const sbContainer = app.doc.querySelector<HTMLElement>('[data-sidebar-scroll-container]')!;
    const vScroller = app.doc.createElement('div');
    vScroller.setAttribute('data-virtuoso-scroller', 'true');
    sbContainer.append(vScroller);
    await app.setTheme('codex');
    expect(vScroller.getAttribute('data-agy-cx-sb-scroll')).toBe('true');
    expect(sbContainer.getAttribute('data-agy-cx-sb-noscroll')).toBeNull();

    await app.setTheme('antigravity-flatnew');
    expect(ghostOuter.hasAttribute('data-agy-native-right-ghost')).toBe(false);
  }, 15000);
});
