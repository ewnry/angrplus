/** Custom-model UI, appended to the vendor preload. Sandboxed preloads require Electron only. */
import { ipcRenderer, webFrame } from 'electron';
import { CLAUDE_DESKTOP_CSS } from './ui/claude/styles';
import { CLAUDE_ACTIVITY_SPRITES } from './ui/claude/assets';
import { claudeIconGlyph } from './ui/claude/icons';
import { attachClaudeMosaicWebGL } from './ui/claude/ultracodeSlider';
import { openClaudeCreateProjectModal } from './ui/claude/projectModal';
import { CODEX_DESKTOP_CSS } from './ui/codex/styles';
import {
  CODEX_HERO_LOGO_SVG,
  CODEX_OFFICIAL_ICONS,
  pickCodexHeroPrompt,
  type CodexHeroProjectCandidate,
  type CodexHeroPromptSpec,
} from './ui/codex/icons';
import { renderCodexUsageGaugeMarkup, type CodexUsageSnapshot } from './ui/codex/railWidgets';
import { attachCodexUltraWebGL, mountCodexFastParticles, mountCodexTrackParticles, triggerCodexMaxBurst } from './ui/codex/powerSlider';
import { ZCODE_DESKTOP_CSS } from './ui/zcode/styles';
import { ZCODE_ICONS, ZCODE_WATERMARK_SVG, renderZcodeWfFace } from './ui/zcode/icons';
import { createZcodeThoughtSlider } from './ui/zcode/thoughtSlider';
import { SHARED_THEME_UI_CSS } from './ui/shared/styles';
import { getActiveLang, setActiveLang, t, UN_LANGUAGES, type UnLangCode } from './ui/shared/i18n';
import {
  openCodexCreateProjectModal,
  openProjectEditModal,
  renderProjectIconMarkup,
  type ProjectEditScope,
} from './ui/shared/projectIcons';
import {
  recordOfficialModelIcons,
  renderModelIconSpacer,
  renderOfficialModelIcon,
  type OfficialModelIconDetails,
} from './ui/shared/modelIcons';
import { applyUiStudioConfig, loadUiStudioConfig, saveUiStudioConfig } from './ui/studio/engine';
import { renderUiStudioPanel } from './ui/studio/panel';
import type { UiThemeMode } from './ui/studio/types';

let agyUiStudioConfig = loadUiStudioConfig();
let agyActiveUiThemeMode: UiThemeMode = 'antigravity';
try {
  const plat = `${typeof navigator !== 'undefined' ? (navigator.platform || navigator.userAgent || '') : ''} ${typeof process !== 'undefined' ? (process.platform || '') : ''}`;
  if (typeof document !== 'undefined' && document.documentElement && /win/i.test(plat)) {
    document.documentElement.dataset.agyPlatform = 'win';
  }
} catch { /* ignore */ }

function syncPlusLoginBrand(): void {
  if (!location.pathname.startsWith('/onboarding')) {
    document.getElementById('agy-login-brand')?.remove();
    document.getElementById('agy-login-proxy')?.remove();
    return;
  }
  const heading = Array.from(document.querySelectorAll<HTMLElement>('h1,h2,div,p'))
    .find(element => element.childElementCount === 0 && /^Welcome to Antigravity!?$/i.test(element.textContent?.trim() || ''));
  if (heading) {
    heading.textContent = 'Best patch by Antigravity+';
    document.getElementById('agy-login-brand')?.remove();
  }
  if (document.getElementById('agy-login-proxy')) return;
  const help = Array.from(document.querySelectorAll<HTMLElement>('a,button'))
    .find(element => /Having trouble/i.test(element.textContent || ''));
  if (!help) return;
  const container = document.createElement('div');
  container.id = 'agy-login-proxy';
  container.style.cssText = 'margin:12px auto;text-align:center;font:13px/1.5 system-ui,sans-serif';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Proxy connection');
  select.style.cssText = 'background:#202020;color:#e5e5e5;border:1px solid #555;border-radius:8px;padding:7px 10px;max-width:320px';
  const status = document.createElement('div');
  status.style.cssText = 'color:#aaa;margin-top:5px';
  const update = async () => {
    try {
      const result = await ipcRenderer.invoke('network-route:list');
      if (!result?.success) throw new Error(result?.error || 'Unable to load proxy settings');
      select.replaceChildren(new Option('Proxy off', ''));
      for (const profile of result.profiles || []) select.add(new Option(profile.name, profile.id));
      select.value = result.activeId || '';
      status.textContent = (result.profiles || []).length ? '' : 'Add a proxy in General+ settings';
    } catch (error) { status.textContent = error instanceof Error ? error.message : String(error); }
  };
  select.addEventListener('change', () => {
    select.disabled = true;
    void ipcRenderer.invoke('network-route:activate', select.value || null)
      .then((result: any) => { if (!result?.success) throw new Error(result?.error || 'Unable to change proxy'); return update(); })
      .catch((error: unknown) => { status.textContent = error instanceof Error ? error.message : String(error); })
      .finally(() => { select.disabled = false; });
  });
  container.append(select, status);
  help.insertAdjacentElement('afterend', container);
  void update();
}

window.addEventListener('agy:plugin-request', (event: Event) => {
  if (!['127.0.0.1', 'localhost'].includes(location.hostname)) return;
  let request: any;
  try { const detail = (event as CustomEvent<string>).detail; if (typeof detail !== 'string' || detail.length > 8192) return; request = JSON.parse(detail); } catch { return; }
  if (typeof request?.requestId !== 'string' || request.requestId.length > 256 || typeof request.pluginId !== 'string') return;
  void ipcRenderer.invoke('plus-plugin:call', request).then(value => {
    window.dispatchEvent(new CustomEvent('agy:plugin-response', { detail: JSON.stringify({ requestId: request.requestId, value }) }));
  }).catch((error: unknown) => {
    window.dispatchEvent(new CustomEvent('agy:plugin-response', { detail: JSON.stringify({ requestId: request.requestId, error: error instanceof Error ? error.message : String(error) }) }));
  });
});

window.addEventListener('DOMContentLoaded', () => {
  if (!document.body?.hasAttribute('data-agy-recovery')) return;
  const form = document.querySelector<HTMLFormElement>('[data-recovery-form]')!;
  const error = document.querySelector<HTMLElement>('[data-recovery-error]')!;
  const mode = form.elements.namedItem('mode') as HTMLSelectElement;
  const endpoint = form.elements.namedItem('endpoint') as HTMLInputElement;
  const key = form.querySelector<HTMLElement>('.key')!;
  const showError = (message: string) => { error.textContent = message; };
  const invoke = async (channel: string, ...args: unknown[]) => {
    const result = await ipcRenderer.invoke(channel, ...args);
    if (!result?.success) throw new Error(result?.error || 'Не удалось выполнить действие');
    return result;
  };
  const retry = () => invoke('agy-recovery:retry');
  mode.addEventListener('change', () => {
    key.hidden = mode.value !== 'relay';
    endpoint.placeholder = mode.value === 'relay' ? 'https://server.example' : mode.value === 'http' ? 'http://host:port' : `${mode.value}://host:port`;
  });
  document.addEventListener('click', (event) => {
    const button = (event.target as Element)?.closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.hasAttribute('data-recovery-add')) { form.hidden = false; (form.elements.namedItem('name') as HTMLInputElement).focus(); }
    else if (button.hasAttribute('data-recovery-cancel')) { form.hidden = true; showError(''); }
    else if (button.hasAttribute('data-recovery-retry')) void retry().catch((err) => showError(err.message));
    else if (button.hasAttribute('data-recovery-direct') || button.hasAttribute('data-recovery-profile')) {
      const id = button.hasAttribute('data-recovery-direct') ? null : button.dataset.recoveryProfile;
      void invoke('network-route:activate', id).then(retry).catch((err) => showError(err.message));
    }
  }, true);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = (name: string) => (form.elements.namedItem(name) as HTMLInputElement).value;
    const profile = { name: input('name'), mode: mode.value, endpoint: endpoint.value, secret: mode.value === 'relay' ? input('secret') : '' };
    void invoke('network-route:upsert', profile).then((result) => invoke('network-route:activate', result.id)).then(retry).catch((err) => showError(err.message));
  });
}, { once: true });

function applyOldAntigravityTheme(enabled: boolean, flatNew = false): void {
  document.body.classList.toggle('agy-theme-antigravity-old', enabled);
  document.body.classList.toggle('agy-theme-antigravity-flatnew', enabled && flatNew);
  let style = document.getElementById('agy-antigravity-old-theme');
  if (!enabled) { style?.remove(); return; }
  if (!style) { style = document.createElement('style'); style.id = 'agy-antigravity-old-theme'; document.head.append(style); }
  // FlatNew removes elevation while retaining the selected native palette.
  style.textContent = `
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .surface-composer,
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .surface-composer-card,
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="user-message-bubble"],
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="user-input-step"],
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="agent-input-box"],
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .agy-sidebar-row,
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="user-input-step"] [class*="group-hover/user-input-step"],
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [role="dialog"],
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [role="menu"],
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) button,
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) input,
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) textarea { box-shadow:none!important; text-shadow:none!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .surface-composer,
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .surface-composer-card,
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="user-message-bubble"] { background-image:none!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .surface-composer { border:1px solid var(--border, #393a48)!important; border-radius:12px!important; padding:0!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .surface-composer-card { border:0!important; border-radius:13px!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="user-message-bubble"] { border-radius:12px!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [class*="surface-"] { box-shadow:none!important; text-shadow:none!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="user-input-step"] [class*="shadow"],
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="agent-input-box"] [class*="shadow"] { box-shadow:none!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) [data-testid="home-greeting"] .home-greeting-mark { display:none!important; }
/* 2.28 placed the new-chat composer around 30% down the page. */
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .agy-home > [data-media-drop-scope] { justify-content:flex-start!important; padding-top:30vh!important; padding-bottom:24px!important; box-sizing:border-box!important; overflow-y:auto!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .agy-home [data-media-drop-scope] > .overflow-y-auto { flex:0 0 auto!important; min-height:0!important; padding-top:0!important; padding-bottom:0!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .agy-home [data-testid="home-greeting"] { display:none!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .agy-home div:has(> [data-testid="home-greeting"]) { display:none!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .agy-home [data-media-drop-scope] > .shrink-0 { padding-bottom:0!important; }
body.agy-theme-antigravity-old:not(.agy-theme-antigravity-flatnew) .agy-home #agy-native-history-host { order:2!important; }
body.agy-theme-antigravity-flatnew *,
body.agy-theme-antigravity-flatnew *::before,
body.agy-theme-antigravity-flatnew *::after { box-shadow:none!important; text-shadow:none!important; }
body.agy-theme-antigravity-flatnew :is(.surface-composer,.surface-composer-card,[data-testid="agent-input-box"],[data-testid="user-input-step"],[data-testid="user-message-bubble"],[role="dialog"],[role="menu"],button,input,textarea),
body.agy-theme-antigravity-flatnew [class*="bg-gradient-"] { background-image:none!important; }
body.agy-theme-antigravity-flatnew :is(.surface-composer,.surface-composer-card,[data-testid="agent-input-box"],[data-testid="user-input-step"],[data-testid="user-message-bubble"])::before,
body.agy-theme-antigravity-flatnew :is(.surface-composer,.surface-composer-card,[data-testid="agent-input-box"],[data-testid="user-input-step"],[data-testid="user-message-bubble"])::after { background-image:none!important; filter:none!important; }
`;
}

function createCssEditor(value: string): { root: HTMLElement; input: HTMLTextAreaElement } {
  const root = document.createElement('div'); root.className = 'agy-css-editor';
  const toolbar = document.createElement('div'); toolbar.className = 'agy-css-editor-toolbar'; toolbar.textContent = 'CSS / .plus';
  const frame = document.createElement('div'); frame.className = 'agy-css-editor-frame';
  const pre = document.createElement('pre'); pre.setAttribute('aria-hidden', 'true'); const code = document.createElement('code'); pre.append(code);
  const input = document.createElement('textarea'); input.value = value; input.spellcheck = false; input.setAttribute('aria-label', 'Custom CSS'); input.placeholder = '/* Write your CSS here */'; input.wrap = 'off';
  const draw = () => {
    const source = input.value; code.replaceChildren();
    const token = /\/\*[\s\S]*?(?:\*\/|$)|(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|#[0-9a-fA-F]{3,8}\b|@[\w-]+|--[\w-]+|[a-zA-Z_-][\w-]*(?=\s*:)|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms)?\b/g;
    let last = 0; for (const match of source.matchAll(token)) { const index = match.index || 0; code.append(document.createTextNode(source.slice(last, index))); const span = document.createElement('span'); const text = match[0]; span.className = text.startsWith('/*') ? 'comment' : /^["']/.test(text) ? 'string' : text.startsWith('#') || /^\d/.test(text) ? 'value' : text.startsWith('@') ? 'at' : 'property'; span.textContent = text; code.append(span); last = index + text.length; } code.append(document.createTextNode(source.slice(last) + '\n'));
  };
  input.addEventListener('input', draw); input.addEventListener('scroll', () => { pre.scrollTop = input.scrollTop; pre.scrollLeft = input.scrollLeft; });
  input.addEventListener('keydown', event => { if (event.key !== 'Tab') return; event.preventDefault(); const start = input.selectionStart, end = input.selectionEnd; input.setRangeText('  ', start, end, 'end'); input.dispatchEvent(new Event('input', { bubbles: true })); });
  const styles = document.createElement('style'); styles.textContent = '.agy-css-editor{border:1px solid #424240;border-radius:9px;overflow:hidden;background:#191918}.agy-css-editor:focus-within{border-color:#77746d}.agy-css-editor-toolbar{padding:8px 12px;border-bottom:1px solid #343432;color:#a09e98;font:12px system-ui}.agy-css-editor-frame{position:relative;height:260px}.agy-css-editor pre,.agy-css-editor textarea{box-sizing:border-box;position:absolute;inset:0;width:100%;height:100%;margin:0;padding:12px;border:0;outline:0;white-space:pre;overflow:auto;tab-size:2;font:13px/1.6 Consolas,monospace;letter-spacing:normal}.agy-css-editor pre{pointer-events:none;color:#e3e1d9}.agy-css-editor textarea{resize:none;background:transparent;color:transparent;caret-color:#fff;-webkit-text-fill-color:transparent}.agy-css-editor textarea::selection{background:#4b6380aa}.agy-css-editor .comment{color:#8b9188}.agy-css-editor .string{color:#a5ce83}.agy-css-editor .value{color:#d8a074}.agy-css-editor .at{color:#c397d8}.agy-css-editor .property{color:#83b5dc}';
  frame.append(pre, input); root.append(styles, toolbar, frame); draw(); return { root, input };
}

function compilePlusTheme(source: string): { css: string; script: string } {
  const normalized = source.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('@plus 1\n')) return { css: source, script: '' };
  const split = normalized.indexOf('\n@css\n'); if (split < 0) throw new Error('Missing @css section');
  const header = normalized.slice(8, split); const css = normalized.slice(split + 6); const lines = header.split('\n'); const actions: Array<{selector:string; tag:string; className:string; text:string}> = []; let script = '', inScript = false, layout = '';
  for (const line of lines) {
    if (inScript) { if (line.trim() === '@end') { inScript = false; continue; } script += line + '\n'; continue; }
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (line.trim() === '@script') { inScript = true; continue; }
    if (line.trim() === '@layout claude') { layout = 'claude'; continue; }
    if (line.trim() === '@layout codex') { layout = 'codex'; continue; }
    if (line.trim() === '@layout zcode') { layout = 'zcode'; continue; }
    if (line.trim() === '@layout native') { layout = 'native'; continue; }
    if (line.startsWith('@add ')) { const parts = line.slice(5).split('|').map(x => x.trim()); if (parts.length !== 4 || !parts[0] || !/^[a-z][a-z0-9-]*$/i.test(parts[1]) || !/^[a-z0-9_ -]*$/i.test(parts[2])) throw new Error('Use @add selector | tag | class | text'); actions.push({ selector:parts[0], tag:parts[1], className:parts[2], text:parts[3] }); continue; }
    throw new Error('Unknown .plus directive: ' + line);
  }
  if (inScript) throw new Error('Missing @end after @script');
  const setup = actions.length ? 'const __plusNodes=[]; for(const item of ' + JSON.stringify(actions) + '){const parent=document.querySelector(item.selector);if(parent){const node=document.createElement(item.tag);node.className=item.className;node.textContent=item.text;parent.append(node);__plusNodes.push(node)}}\n' : 'const __plusNodes=[];\n';
  return { css: (layout ? '/* @antigravity-layout: ' + layout + ' */\n' : '') + css, script: setup + 'const __plusCleanup = (() => {\n' + script + '\n})();\nreturn () => { if (typeof __plusCleanup === "function") __plusCleanup(); for (const node of __plusNodes) node.remove(); };' };
}

type PlusPlugin = { id: string; name: string; code: string; enabled: boolean };
type PlusCustomizations = { css: string; cssEnabled: boolean; themeScript?: string; themeSource?: string; plugins: PlusPlugin[] };
let plusCustomizations: PlusCustomizations = { css: '', cssEnabled: false, plugins: [] };
let plusPluginCleanup: Array<() => void> = [];
function createPlusUiApi(): { ui: any; dispose: () => void } {
  const cleanups = new Set<() => void>();
  const find = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector);
  const ui = Object.freeze({
    find,
    click: (selector: string): boolean => {
      const target = find(selector);
      if (!target || (target as HTMLButtonElement).disabled) return false;
      target.click(); return true;
    },
    setValue: (selector: string, value: string): boolean => {
      const target = find(selector);
      if (!target) return false;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        const prototype = target instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(target, value);
      } else if (target.isContentEditable) target.textContent = value;
      else return false;
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    replace: (selector: string, render: (original: HTMLElement) => HTMLElement): (() => void) => {
      if (typeof selector !== 'string' || typeof render !== 'function') throw new Error('ui.replace expects a selector and render function');
      let original: HTMLElement | null = null, replacement: HTMLElement | null = null, stopped = false;
      let oldDisplay = '', oldPriority = '';
      const restore = () => {
        if (original) { if (oldDisplay) original.style.setProperty('display', oldDisplay, oldPriority); else original.style.removeProperty('display'); }
        replacement?.remove(); original = null; replacement = null;
      };
      const attach = () => {
        if (stopped) return;
        if (original?.isConnected && replacement?.isConnected) return;
        restore();
        const target = find(selector);
        if (!target || !target.parentElement) return;
        const node = render(target);
        if (!(node instanceof HTMLElement) || node === target || node.contains(target)) throw new Error('ui.replace render must return a new HTML element');
        original = target; replacement = node;
        oldDisplay = target.style.getPropertyValue('display'); oldPriority = target.style.getPropertyPriority('display');
        target.style.setProperty('display', 'none', 'important');
        node.setAttribute('data-agy-custom-view', ''); target.after(node);
      };
      const observer = new MutationObserver(() => { try { attach(); } catch (error) { console.error('[Antigravity+ UI replace]', error); } });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      try { attach(); } catch (error) { observer.disconnect(); restore(); throw error; }
      const dispose = () => { if (stopped) return; stopped = true; observer.disconnect(); restore(); cleanups.delete(dispose); };
      cleanups.add(dispose); return dispose;
    },
  });
  return { ui, dispose: () => { for (const cleanup of [...cleanups]) cleanup(); } };
}
function createPlusThemeServices() {
  const subscriptions = new Set<() => void>();
  const models = Object.freeze({
    get: () => {
      const props = getModelFiberProps();
      const normalize = (option: any) => ({ label: String(option.label || ''), value: option.value, disabled: !!option.disabled });
      return { ready: !!props, selected: props?.selectedModel ? normalize(props.selectedModel) : null, options: (props?.modelOptions || []).map(normalize) };
    },
    select: async (value: string | number) => { const props = getModelFiberProps(); const option = props?.modelOptions?.find((item: any) => String(item.value) === String(value) && !item.disabled); return !!option && await props.setSelectedModel(option) !== false; },
    effort: () => {
      const props = getModelFiberProps(), label = String(props?.selectedModel?.label || ''), current = modelFamily(label);
      const options = ['Minimal', 'Low', 'Medium', 'High', 'Extra High', 'xhigh', 'Max'].filter(level => props?.modelOptions?.some((item: any) => !item.disabled && modelFamily(String(item.label || '')) === current && new RegExp(`\\b${level.replace(/\s+/g, '\\s+')}\\b`, 'i').test(String(item.label || ''))));
      return { selected: options.find(level => new RegExp(`\\b${level.replace(/\s+/g, '\\s+')}\\b`, 'i').test(label)) || null, options };
    },
    setEffort: async (value: string) => ['Minimal', 'Low', 'Medium', 'High', 'Extra High', 'xhigh', 'Max'].some(v => v.toLowerCase() === value.toLowerCase()) && await setAntigravityEffort(value),
    subscribe: (callback: (state: any) => void) => {
      if (typeof callback !== 'function') throw new Error('Expected a callback');
      let last = '';
      const emit = () => { const state = models.get(), serialized = JSON.stringify(state); if (serialized !== last) { last = serialized; callback(state); } };
      const listener = () => emit();
      window.addEventListener('agy:native-state', listener); emit();
      const dispose = () => { window.removeEventListener('agy:native-state', listener); subscriptions.delete(dispose); };
      subscriptions.add(dispose); return dispose;
    },
  });
  const permissions = Object.freeze({
    get: () => { const trigger = document.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]'); return { available: !!trigger && !trigger.disabled, selected: trigger?.textContent?.trim() || '' }; },
    open: () => { const trigger = document.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]'); if (!trigger || trigger.disabled) return false; trigger.click(); return true; },
    select: async (label: string) => {
      const trigger = document.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]');
      if (!trigger || trigger.disabled || !label.trim()) return false;
      if (trigger.getAttribute('aria-expanded') !== 'true') trigger.click();
      const deadline = Date.now() + 1500;
      while (Date.now() < deadline) {
        const controlled = trigger.getAttribute('aria-controls');
        const menu = controlled ? document.getElementById(controlled) : document.querySelector('[role="menu"][data-state="open"], [role="listbox"][data-state="open"]');
        const items = menu ? Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"], [role="option"], button')) : [];
        const item = items.find(entry => !entry.hasAttribute('disabled') && [entry.getAttribute('aria-label'), entry.textContent, ...Array.from(entry.querySelectorAll('span, strong, div')).map(node => node.textContent)].some(text => (text || '').trim().toLowerCase() === label.trim().toLowerCase()));
        if (item) { item.click(); return true; }
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      if (trigger.getAttribute('aria-expanded') === 'true') trigger.click();
      return false;
    },
  });
  const layout = Object.freeze({
    get: () => agyCurrentMode === 'home' ? 'cowork' : agyCurrentMode === 'chat' ? 'chat' : 'code',
    set: (mode: string) => {
      if (mode !== 'code' && mode !== 'cowork' && mode !== 'chat') return false;
      document.body.classList.add('agy-custom-cowork-enabled');
      setClaudeMode(mode === 'cowork' ? 'home' : mode === 'chat' ? 'chat' : 'code');
      return true;
    },
    identity: async () => {
      const status = await poolAPI.getStatus();
      const account = status?.accounts?.find((entry: any) => entry.id === status.activeAccountId || entry.isActive);
      return { name: String(account?.name || account?.label || account?.email?.split('@')[0] || ''), email: String(account?.email || '') };
    },
    openSettings: () => { openSettingsDialog(); return true; },
    openAccounts: () => { if (openPoolModalFn) { openPoolModalFn(); return true; } const pill = document.querySelector<HTMLElement>('#agy-pool-pill'); if (!pill) return false; pill.click(); return true; },
  });
  return { models, permissions, layout, dispose: () => { for (const dispose of [...subscriptions]) dispose(); } };
}
function applyPlusCustomizations(): void {
  for (const cleanup of plusPluginCleanup.splice(0)) { try { cleanup(); } catch (error) { console.error('[Antigravity+ plugin cleanup]', error); } }
  document.getElementById('agy-user-custom-css')?.remove();
  if (plusCustomizations.cssEnabled && plusCustomizations.css) { const style = document.createElement('style'); style.id = 'agy-user-custom-css'; style.textContent = plusCustomizations.css; document.head.append(style); }
  if (plusCustomizations.cssEnabled && plusCustomizations.themeScript) {
    const extension = createPlusUiApi(); plusPluginCleanup.push(extension.dispose);
    const services = createPlusThemeServices(); plusPluginCleanup.push(services.dispose);
    try { const dispose = new Function('document', 'window', 'api', '"use strict";\n' + plusCustomizations.themeScript)(document, window, Object.freeze({ id: 'theme', ui: extension.ui, ...services, log: (...args: any[]) => console.log('[Antigravity+ theme]', ...args), getModels: () => { const data = services.models.get(); return { selected: data.selected?.label || '', options: data.options.map((x: any) => ({ ...x, value: String(x.value) })) }; }, selectModel: services.models.select, setEffort: services.models.setEffort })); if (typeof dispose === 'function') plusPluginCleanup.push(dispose); } catch (error) { console.error('[Antigravity+ theme]', error); }
  }
  for (const plugin of plusCustomizations.plugins) {
    if (!plugin.enabled) continue;
    try {
      const extension = createPlusUiApi(); plusPluginCleanup.push(extension.dispose);
      const services = createPlusThemeServices(); plusPluginCleanup.push(services.dispose);
      const dispose = new Function('document', 'window', 'api', '"use strict";\n' + plugin.code)(document, window, Object.freeze({ id: plugin.id, ui: extension.ui, ...services, log: (...args: any[]) => console.log('[Antigravity+ ' + plugin.id + ']', ...args) }));
      if (typeof dispose === 'function') plusPluginCleanup.push(dispose);
    } catch (error) { console.error('[Antigravity+ plugin ' + plugin.id + ']', error); }
  }
}
async function loadPlusCustomizations(): Promise<void> {
  try { const data = await ipcRenderer.invoke('plus-customizations:read'); if (data && typeof data.css === 'string' && Array.isArray(data.plugins)) { plusCustomizations = data; applyPlusCustomizations(); } } catch (error) { console.error('[Antigravity+ customizations]', error); }
}
function injectPlusMenuVersion(version: string): void {
  if (!version || document.getElementById('agy-plus-menu-version')) return;
  const item = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="title-menu-bar-option"]')).find(element => /^Version\s+\d/.test(element.textContent?.trim() || ''));
  const wrapper = item?.parentElement;
  if (!item || !wrapper?.parentElement) return;
  const row = document.createElement('div'); row.id = 'agy-plus-menu-version';
  const text = document.createElement('div'); text.className = item.className; text.textContent = `Antigravity+ ${version}`; text.setAttribute('aria-disabled', 'true'); row.append(text);
  wrapper.after(row);
}

async function showChannelWelcome(): Promise<void> {
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) || document.getElementById('agy-channel-welcome')) return;
  const state = await ipcRenderer.invoke('plus-channels:status');
  if (!state?.success || !state.show || document.getElementById('agy-channel-welcome')) return;
  const overlay = document.createElement('div'); overlay.id = 'agy-channel-welcome';
  overlay.innerHTML = `<style>
#agy-channel-welcome{position:fixed;inset:0;z-index:2147483000;background:#0009;display:flex;align-items:center;justify-content:center;padding:20px}
#agy-channel-welcome .agy-welcome-card{max-height:100%;overflow:auto;width:min(440px,100%);box-sizing:border-box;background:var(--card,#222);color:var(--foreground,#eee);border:1px solid var(--border,#454545);border-radius:14px;padding:24px;box-shadow:0 18px 60px #0006;font-family:inherit}
#agy-channel-welcome h3{margin:20px 0 10px;font-size:14px;font-weight:600}#agy-channel-welcome h2{font-size:18px;line-height:1.35;margin:0 0 10px}#agy-channel-welcome p{font-size:13px;line-height:1.5;color:var(--muted-foreground,#aaa);margin:0 0 18px}
#agy-channel-welcome .agy-welcome-links{display:grid;gap:8px}#agy-channel-welcome button{font:inherit;cursor:pointer}#agy-channel-welcome .agy-welcome-link{display:flex;justify-content:space-between;align-items:center;text-align:left;padding:10px 12px;border-radius:8px;border:1px solid var(--border,#444);background:var(--secondary,#333);color:inherit;font-size:13px}#agy-channel-welcome .agy-welcome-link-main{display:inline-flex;align-items:center;gap:8px}#agy-channel-welcome .agy-welcome-link-main svg{flex:none;opacity:.9}
#agy-channel-welcome .agy-welcome-close{display:block;margin:18px 0 0 auto;padding:8px 15px;border:0;border-radius:8px;background:var(--primary,#c4c9e8);color:var(--primary-foreground,#20222e);font-size:13px}#agy-channel-welcome button:focus-visible{outline:2px solid var(--ring,#9da9db);outline-offset:2px}
</style><section class="agy-welcome-card" role="dialog" aria-modal="true" aria-labelledby="agy-channel-title"><h2 id="agy-channel-title">Antigravity+</h2><p>Подписывайтесь на наши Telegram-каналы, чтобы следить за обновлениями проекта.</p><div class="agy-welcome-links"><button type="button" class="agy-welcome-link" data-channel="angrplus"><span class="agy-welcome-link-main"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42Z"/></svg><span>@AnGrPlus</span></span><span></span></button><button type="button" class="agy-welcome-link" data-channel="unixmk"><span class="agy-welcome-link-main"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42Z"/></svg><span>@unixmk</span></span><span></span></button></div><h3>Наши контрибутеры</h3><div class="agy-welcome-links"><button type="button" class="agy-welcome-link" data-channel="bylmen1_Folk"><span class="agy-welcome-link-main"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg><span>@bylmen1_Folk</span></span><span></span></button><button type="button" class="agy-welcome-link" data-channel="ewnry"><span class="agy-welcome-link-main"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42Z"/></svg><span>@ewnry</span></span><span></span></button></div><p class="agy-welcome-error" role="status" hidden></p><button type="button" class="agy-welcome-close">Продолжить</button></section>`;
  const error = overlay.querySelector<HTMLElement>('.agy-welcome-error')!;
  overlay.querySelectorAll<HTMLButtonElement>('[data-channel]').forEach(button => {
    const key = button.dataset.channel!; const mark = button.lastElementChild!; mark.textContent = state.opened?.[key] ? '✓' : '↗';
    button.addEventListener('click', async () => { button.disabled = true; try { const result = await ipcRenderer.invoke('plus-channels:open', key); if (!result?.success) throw new Error(result?.error || 'Не удалось открыть ссылку'); mark.textContent = '✓'; error.hidden = true; } catch (e) { error.textContent = (e as Error).message; error.hidden = false; } finally { button.disabled = false; } });
  });
  const close = overlay.querySelector<HTMLButtonElement>('.agy-welcome-close')!;
  close.addEventListener('click', async () => { close.disabled = true; try { const result = await ipcRenderer.invoke('plus-channels:dismiss'); if (!result?.success) throw new Error(result?.error || 'Не удалось сохранить состояние'); overlay.remove(); } catch (e) { error.textContent = (e as Error).message; error.hidden = false; close.disabled = false; } });
  document.body.append(overlay); close.focus();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { void loadPlusCustomizations(); }, { once: true });
  else void loadPlusCustomizations();
}

// Gemini Web Cowork: sandbox-safe renderer code (Electron is the only preload import).
type CoworkInvoke = (channel: string, ...args: any[]) => Promise<any>;
const coworkChevron = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m5 3 5 5-5 5"/></svg>';
const coworkSendIcon = '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 16V4m-5 5 5-5 5 5"/></svg>';
const coworkRefreshIcon = '<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M16 7a6 6 0 1 0 0 6M16 3v4h-4"/></svg>';

function safeWebContent(html: string, fallback: string, owner = document): DocumentFragment {
  const parsed = new DOMParser().parseFromString(html || '', 'text/html');
  const allowed = new Set(['P','DIV','SPAN','BR','STRONG','B','EM','I','S','DEL','UL','OL','LI','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE','CODE','TABLE','THEAD','TBODY','TR','TH','TD','HR','A','SUP','SUB','KBD']);
  const blocked = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','INPUT','BUTTON','SVG','MATH','IMG','VIDEO','AUDIO']);
  const copy = (source: Node, target: Node) => {
    for (const child of Array.from(source.childNodes)) {
      if (child.nodeType === 3) { target.appendChild(owner.createTextNode(child.textContent || '')); continue; }
      if (child.nodeType !== 1) continue;
      const element = child as Element;
      if (blocked.has(element.tagName)) continue;
      if (!allowed.has(element.tagName)) { copy(child, target); continue; }
      const out = owner.createElement(element.tagName.toLowerCase());
      if (element.tagName === 'A') {
        try { const url = new URL(element.getAttribute('href') || ''); if (['https:','http:'].includes(url.protocol)) { out.setAttribute('href',url.href); out.setAttribute('target','_blank'); out.setAttribute('rel','noopener noreferrer'); } } catch { /* invalid link */ }
      }
      copy(child, out); target.appendChild(out);
    }
  };
  const fragment = owner.createDocumentFragment(); copy(parsed.body, fragment);
  if (!fragment.textContent?.trim()) fragment.append(owner.createTextNode(fallback));
  return fragment;
}

const COWORK_WEB_STYLES = `
body.agy-cowork-active [role="navigation"][aria-label="Sidebar"]>:not(#agy-claude-sidebar-header):not(#agy-claude-user-card):not(#agy-cowork-chats){display:none!important}
#agy-cowork-chats{min-height:0;overflow:auto;flex:1;padding:16px 8px 8px;display:flex;flex-direction:column;gap:2px;font:13px/1.5 inherit;color:inherit}
#agy-cowork-chats header{display:flex;justify-content:space-between;align-items:center;color:var(--muted-foreground,#898781);padding:0 8px 9px}
#agy-cowork-chats button{border:0;background:transparent;color:inherit;text-align:left;cursor:pointer;border-radius:6px;padding:7px 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}
#agy-cowork-chats button:hover,#agy-cowork-chats button[aria-current=true]{background:var(--accent,#30302f)}
#agy-cowork-root{position:fixed;z-index:39;left:var(--agy-sidebar-edge,250px);right:0;top:34px;bottom:0;background:var(--background,#151515);color:var(--foreground,#e8e7e2);display:flex;flex-direction:column;font:14px/1.6 system-ui,sans-serif}
body.agy-theme-claude #agy-cowork-root{background:#151515;color:#f0eee7}
body.agy-theme-claude #agy-cowork-root .agy-cowork-input-shell{background:#222221;border-color:#3e3e3a}
body.agy-theme-claude #agy-cowork-root .agy-cowork-turn[data-role=user]>div{background:#242423}
body.agy-theme-claude #agy-cowork-root .agy-cowork-menu{background:#242423;border-color:#393936}
#agy-cowork-root>header{padding:12px 24px;font-size:13px;display:flex;gap:10px;align-items:center;flex-shrink:0}
#agy-cowork-root[hidden]{display:none!important}
#agy-cowork-root>header span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
#agy-cowork-root button{font:inherit;color:inherit;cursor:pointer;border:0;background:transparent}
#agy-cowork-root button:disabled{opacity:.45;cursor:default}
.agy-cowork-thread{flex:1;min-height:0;overflow:auto;padding:24px max(26px,calc((100% - 800px)/2));scrollbar-width:thin}
.agy-cowork-turn{margin:0 0 26px;overflow-wrap:anywhere}
.agy-cowork-turn[data-role=user]{display:flex;justify-content:flex-end;white-space:pre-wrap}
.agy-cowork-turn[data-role=user]>div{background:var(--secondary,#242423);border-radius:14px;max-width:85%;padding:9px 14px}
.agy-cowork-turn[data-role=assistant]{line-height:1.65}
body.agy-theme-claude .agy-cowork-turn[data-role=assistant]{font-family:Georgia,'Times New Roman',serif;font-size:15px}
.agy-cowork-turn pre{overflow:auto;padding:12px;background:var(--muted,#20201f);border:1px solid var(--border,#30302f);border-radius:9px;white-space:pre}
.agy-cowork-turn code{font:13px/1.6 Consolas,monospace}.agy-cowork-turn p{margin:0 0 12px}.agy-cowork-turn table{border-collapse:collapse;width:100%}.agy-cowork-turn :is(th,td){padding:6px;border-bottom:1px solid #353533}
.agy-cowork-welcome{font:36px/1.3 Georgia,serif;text-align:center;margin:20vh 0 30px;display:flex;justify-content:center;align-items:center;gap:10px}
.agy-cowork-welcome>svg{width:34px;height:34px;color:#d97757;flex-shrink:0}
.agy-cowork-copy{display:flex;align-items:center;opacity:.55;margin-top:9px;padding:2px!important}.agy-cowork-copy:hover{opacity:1}
.agy-cowork-composer{width:min(800px,calc(100% - 48px));margin:0 auto 22px;flex-shrink:0;position:relative}
#agy-cowork-root[data-empty=true]>header{display:none}
#agy-cowork-root[data-empty=true] .agy-cowork-thread{flex:0 0 auto;overflow:visible;min-height:auto;padding-bottom:0}
#agy-cowork-root[data-empty=true] .agy-cowork-welcome{font-size:48px;line-height:1.2;margin:clamp(80px,calc(42vh - 61px),340px) 0 45px}
#agy-cowork-root .agy-cowork-welcome,#agy-cowork-root .agy-cowork-welcome>span{font-family:AnthropicSerif,Georgia,serif!important;font-weight:400!important}
#agy-cowork-root[data-empty=true] .agy-cowork-welcome>svg{width:44px;height:44px}
#agy-cowork-root[data-empty=true] .agy-cowork-composer{margin-bottom:auto}
.agy-cowork-input-shell{border:1px solid var(--border,#3e3e3a);border-radius:16px;background:var(--secondary,#222221);padding:12px 14px}
.agy-cowork-input-shell textarea{display:block;box-sizing:border-box;width:100%;resize:none;min-height:50px;max-height:180px;border:0;outline:0;color:inherit;background:transparent;font:14px/1.5 system-ui;padding:0}
.agy-cowork-input-shell footer{display:flex;gap:10px;justify-content:flex-end;align-items:center;padding-top:6px;font-size:13px}
#agy-cowork-root .agy-cowork-send{background:var(--accent,#363633);border-radius:8px;display:flex;align-items:center;justify-content:center;width:32px;height:32px}
.agy-cowork-model{display:flex;gap:5px;align-items:center}.agy-cowork-model svg{transform:rotate(90deg)}
.agy-cowork-error{color:var(--destructive,#e49b64);font-size:12px;white-space:pre-wrap;padding-top:8px;max-height:95px;overflow:auto}
.agy-cowork-pending{color:var(--muted-foreground,#96948b);font:13px system-ui;margin:15px 0}
.agy-cowork-menu{position:absolute;bottom:90px;right:0;z-index:70;min-width:260px;max-width:340px;max-height:420px;overflow:auto;padding:5px;border:1px solid var(--border,#393936);border-radius:12px;background:var(--popover,#242423);box-shadow:0 8px 28px #0005;font:13px/1.4 system-ui}
.agy-cowork-loading{position:absolute;top:16px;right:60px;color:#aaa89e;pointer-events:none}.agy-cowork-loading svg{display:block;animation:agy-cowork-spin .85s linear infinite}@keyframes agy-cowork-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.agy-cowork-loading svg{animation:none}}
#agy-cowork-chats button{display:flex;align-items:center;gap:7px}#agy-cowork-chats button>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.agy-cowork-media[data-auto-image]{display:flex;align-items:center;justify-content:center;background:#20201f;border-radius:10px;overflow:hidden}.agy-cowork-media[data-auto-image] img{display:block;width:100%;height:auto;max-height:none;cursor:zoom-in}.agy-cowork-media[data-auto-image] button{color:#99978e!important}
body.agy-theme-claude #agy-cowork-root [data-agy-markdown]{font-size:18px!important;line-height:1.65!important}
body.agy-theme-claude #agy-cowork-root [data-agy-markdown] :is(p,li,span,div){font-size:inherit!important}
#agy-cowork-root{font-size:16px}.agy-cowork-input-shell{border-radius:22px;padding:16px 18px}.agy-cowork-input-shell textarea{font-size:16px;min-height:54px}.agy-cowork-input-shell footer{font-size:15px;gap:12px}.agy-cowork-spacer{flex:1}
#agy-cowork-root .agy-cowork-send{width:36px;height:36px;background:#85533e;border-radius:10px}.agy-cowork-plus,.agy-cowork-files{display:flex;align-items:center;padding:4px!important}
.agy-cowork-turn[data-role=user]{flex-direction:column;align-items:flex-end}
#agy-cowork-root .agy-cowork-turn>.agy-cowork-actions{display:flex;gap:10px;background:transparent!important;padding:3px 0!important;margin-top:7px;opacity:0;transition:opacity .1s;border:0;border-radius:0}
.agy-cowork-turn:hover>.agy-cowork-actions,.agy-cowork-turn:focus-within>.agy-cowork-actions,.agy-cowork-actions.editing{opacity:1!important}.agy-cowork-actions button{display:flex;padding:3px!important;color:#93928b!important}
.agy-cowork-edit{min-width:350px;width:100%;min-height:90px;background:transparent;color:inherit;border:0;outline:0;font:16px/1.5 system-ui}.agy-cowork-attachments{display:flex;gap:8px;flex-wrap:wrap}.agy-cowork-attachment{display:flex;align-items:center;gap:7px;border:1px solid #45453f;border-radius:9px;padding:5px 7px;margin-bottom:10px;font-size:12px;max-width:220px}.agy-cowork-attachment img{width:42px;height:42px;object-fit:cover;border-radius:5px}.agy-cowork-attachment span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.agy-cowork-media{margin:12px 0}.agy-cowork-media :is(img,video){max-width:100%;max-height:480px;border-radius:10px}.agy-cowork-media button{border:1px solid #43433d!important;border-radius:8px;padding:9px 12px!important}.agy-cowork-activity{color:#93928b;font:13px/1.5 system-ui;margin:8px 0}.agy-cowork-signin{padding:8px!important;color:#d99b79!important}.agy-cowork-dialog{position:absolute;z-index:100;top:30%;left:50%;transform:translateX(-50%);width:min(430px,90%);padding:20px;background:#242423;border:1px solid #45453f;border-radius:14px;box-shadow:0 12px 50px #0007;white-space:pre-line;font-size:15px}.agy-cowork-dialog button{padding:7px 10px!important;margin:8px 5px 0 0;background:#363632!important;border-radius:7px}
#agy-cowork-root .agy-cowork-menu button{display:flex;text-align:left;align-items:center;justify-content:space-between;width:100%;padding:9px;border-radius:7px;gap:14px}.agy-cowork-menu button:hover{background:var(--accent,#353533)}.agy-cowork-menu small{display:block;color:var(--muted-foreground,#96948b);margin-top:2px}
`;

class CoworkView {
  private root: HTMLElement;
  private sidebar: HTMLElement;
  private invoke: CoworkInvoke;
  private active = false;
  private loading = false;
  private sending = false;
  private navigating = false;
  private effort = '';
  private files = new Map<string, any[]>();
  private mediaCache = new Map<string, string>();
  private editing = false;
  private snapshots = new Map<string, any>();
  private messageNodes = new Map<string, Map<string, HTMLElement>>();
  private sidebarNodes = new Map<string, HTMLButtonElement>();
  private scrollPositions = new Map<string, number>();
  private desiredChat: string | null = null;
  private loadingChat: string | null = null;
  private mediaObserver: IntersectionObserver | null = null;
  private epoch = 0;
  private state: any;
  private timer: ReturnType<typeof setTimeout>;
  private drafts = new Map<string,string>();
  constructor(invoke: CoworkInvoke) { this.invoke = invoke; }
  sync(active: boolean) {
    const nav = document.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"]');
    if (!active) { this.active = false; this.epoch++; clearTimeout(this.timer); this.saveDraft(); const oldThread=this.root?.querySelector<HTMLElement>('.agy-cowork-thread');if(oldThread?.dataset.chatKey)this.scrollPositions.set(oldThread.dataset.chatKey,oldThread.scrollTop);this.mediaObserver?.disconnect();this.mediaObserver=null; this.root?.remove(); this.sidebar?.remove(); document.body.classList.remove('agy-cowork-active'); return; }
    if(!nav){if(this.root?.isConnected){this.root.style.left='0';this.sidebar?.remove();}return;}
    if (this.active && this.root?.isConnected) {
      this.root.style.left='';
      if(!this.sidebar?.isConnected&&this.sidebar)nav.insertBefore(this.sidebar,nav.querySelector('#agy-claude-user-card'));
      const route=(window.location.hash.replace(/^#/,'')||window.location.pathname).split('?')[0];
      this.root.hidden=/^\/(?:customizations|settings|automations|projects|artifacts)(?:\/|$)/.test(route);
      return;
    }
    this.active = true; document.body.classList.add('agy-cowork-active');
    if (!document.getElementById('agy-cowork-style')) { const style = document.createElement('style'); style.id='agy-cowork-style';style.textContent=COWORK_WEB_STYLES;document.head.append(style); }
    this.root=document.createElement('section');this.root.id='agy-cowork-root';this.root.setAttribute('aria-label','Gemini Web Cowork');
    this.root.innerHTML='<header><span></span><button type="button" aria-label="Refresh Gemini chats">'+coworkRefreshIcon+'</button></header><div class="agy-cowork-thread" role="log" aria-live="polite"></div><form class="agy-cowork-composer"><div class="agy-cowork-input-shell"><div class="agy-cowork-attachments"></div><textarea aria-label="Message Gemini Web" placeholder="Write a message…" rows="2"></textarea><footer><button type="button" class="agy-cowork-plus" aria-label="Attachments and Gemini tools"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 3v14M3 10h14"/></svg></button><button type="button" class="agy-cowork-files" aria-label="Attach files"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 5h6l2 2h8v10H2zM11 10v5M8.5 12.5h5"/></svg></button><span class="agy-cowork-spacer"></span><button type="button" class="agy-cowork-model" aria-haspopup="menu"><span>Gemini Web</span>'+coworkChevron+'</button><button type="submit" class="agy-cowork-send" aria-label="Send message">'+coworkSendIcon+'</button></footer></div><div class="agy-cowork-error" role="status"></div><button type="button" class="agy-cowork-signin" hidden>Sign in to Gemini Web</button></form>';
    this.sidebar=document.createElement('section');this.sidebar.id='agy-cowork-chats';this.sidebar.setAttribute('aria-label','Gemini Web chats');
    nav.insertBefore(this.sidebar,nav.querySelector('#agy-claude-user-card'));document.body.append(this.root);
    this.root.querySelector('textarea')!.value=this.drafts.get(this.state?.chatId||'')||'';
    this.root.querySelector('header button')!.addEventListener('click',()=>void this.refresh());
    this.root.querySelector('form')!.addEventListener('submit',e=>{e.preventDefault();void this.send();});
    this.root.querySelector('textarea')!.addEventListener('keydown',(e:KeyboardEvent)=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();void this.send();}});
    this.root.querySelector('.agy-cowork-model')!.addEventListener('click',()=>void this.models());
    this.root.querySelector('.agy-cowork-plus')!.addEventListener('click',()=>void this.toolsMenu());
    this.root.querySelector('.agy-cowork-files')!.addEventListener('click',()=>void this.pickFiles());
    const addDropped=async(files:File[])=>{for(const file of files.slice(0,10)){try{if(file.size>20*1024*1024)throw new Error('For files over 20 MB, use the attachment button.');const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);});const staged=await this.call('gemini-web:stage-file',data,file.name);const id=this.state?.chatId||'';this.files.set(id,[...(this.files.get(id)||[]),staged].slice(0,10));this.paintAttachments();}catch(e:any){this.error(e.message);}}};
    this.root.querySelector('textarea')!.addEventListener('paste',(e:ClipboardEvent)=>{const files=Array.from(e.clipboardData?.files||[]);if(files.length){e.preventDefault();void addDropped(files);}});
    this.root.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});
    this.root.addEventListener('drop',e=>{if(e.dataTransfer?.files.length){e.preventDefault();void addDropped(Array.from(e.dataTransfer.files));}});
    this.root.querySelector('.agy-cowork-signin')!.addEventListener('click',()=>{void this.call('gemini-web:open','signin').then(()=>this.error('Sign in in the opened browser, then close that window. Cowork reconnects automatically.')).catch(e=>this.error(e.message));});
    this.root.querySelector('textarea')!.addEventListener('input',()=>{const t=this.root.querySelector('textarea')!;t.style.height='auto';t.style.height=Math.min(t.scrollHeight,180)+'px';});
    void this.call('gemini-web:open','background').catch(()=>{}).finally(()=>this.refresh());
  }
  private saveDraft() { const input=this.root?.querySelector('textarea');if(input)this.drafts.set(this.state?.chatId||'',input.value); }
  private error(message='') { const e=this.root?.querySelector('.agy-cowork-error');if(e)e.textContent=message.replace('GEMINI_SIGN_IN_REQUIRED: ','');const b=this.root?.querySelector<HTMLButtonElement>('.agy-cowork-signin');if(b)b.hidden=!/sign.in|login|войд|GEMINI_SIGN_IN/i.test(message); }
  private async call(channel:string,...args:any[]) { const result=await this.invoke(channel,...args);if(result?.success===false)throw new Error(result.error||'Gemini Web is unavailable.');return result; }
  private paint() {
    if(!this.active||!this.state)return;
    const state=this.state, conversations=state.conversations||[];
    this.root.dataset.empty=String(!(state.messages||[]).length);
    const input=this.root.querySelector('textarea')!;const placeholder=state.messages?.length?'Write a message…':'How can I help you today?';if(input.placeholder!==placeholder)input.placeholder=placeholder;
    this.root.querySelector('header span')!.textContent=conversations.find((c:any)=>c.id===state.chatId)?.title||'New chat';
    this.root.querySelector('.agy-cowork-model span')!.textContent=(state.model||'Gemini Web')+(this.effort?' · '+this.effort:'');
    const sendButton=this.root.querySelector<HTMLButtonElement>('.agy-cowork-send')!;sendButton.disabled=this.navigating||!state.ready||!!state.dialogs?.length;const running=this.sending||state.busy;sendButton.setAttribute('aria-label',running?'Stop response':'Send message');if(sendButton.dataset.running!==String(running)){sendButton.dataset.running=String(running);sendButton.innerHTML=running?'<svg width=18 height=18 viewBox="0 0 20 20"><rect x=5 y=5 width=10 height=10 rx="1" fill=currentColor /></svg>':coworkSendIcon;}
    const dialogSignature=JSON.stringify(state.dialogs||[]);
    let panel=this.root.querySelector<HTMLElement>('.agy-cowork-dialog');
    if(!state.dialogs?.length)panel?.remove();
    else if(panel?.dataset.signature!==dialogSignature){
      panel?.remove();const d=state.dialogs[0];panel=document.createElement('section');panel.className='agy-cowork-dialog';panel.dataset.signature=dialogSignature;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Gemini Web');
      const text=document.createElement('p');text.textContent=d.text;panel.append(text);
      for(const choice of d.actions||[]){const b=document.createElement('button');b.type='button';b.textContent=choice.name;b.disabled=choice.disabled;b.onclick=()=>{void this.call('gemini-web:dialog-action',choice.name).then(()=>this.refresh()).catch(e=>this.error(e.message));};panel.append(b);}
      this.root.append(panel);
    }
    this.paintAttachments();
    this.paintSidebar(conversations);
    this.paintThread();
    this.paintLoading();
  }
  private paintLoading() {
    this.root.setAttribute('aria-busy',String(this.navigating));
    let spinner=this.root.querySelector<HTMLElement>('.agy-cowork-loading');
    if(this.navigating&&!spinner){spinner=document.createElement('div');spinner.className='agy-cowork-loading';spinner.setAttribute('role','status');spinner.setAttribute('aria-label','Loading conversation');spinner.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="7" opacity=".2"/><path d="M10 3a7 7 0 0 1 7 7"/></svg>';this.root.append(spinner);}
    if(!this.navigating)spinner?.remove();
  }
  private paintSidebar(conversations:any[]) {
    if(!this.sidebar.querySelector('header')){const heading=document.createElement('header');heading.textContent='Chats';this.sidebar.prepend(heading);}
    const desired:HTMLElement[]=[this.sidebar.querySelector('header')!];
    const active=this.desiredChat??this.loadingChat??this.state.chatId;
    for(const chat of conversations){
      let button=this.sidebarNodes.get(chat.id);
      if(!button){button=document.createElement('button');button.type='button';button.dataset.chatId=chat.id;const label=document.createElement('span');button.append(label);button.onclick=event=>{event.stopPropagation();void this.navigate(chat.id);};this.sidebarNodes.set(chat.id,button);}
      const label=button.firstElementChild!;if(label.textContent!==chat.title)label.textContent=chat.title;
      if(button.title!==chat.title)button.title=chat.title;
      const selected=String(chat.id===active);if(button.getAttribute('aria-current')!==selected)button.setAttribute('aria-current',selected);
      button.disabled=this.sending;desired.push(button);
    }
    this.reconcileChildren(this.sidebar,desired);
    const ids=new Set(conversations.map(c=>c.id));for(const id of this.sidebarNodes.keys())if(!ids.has(id))this.sidebarNodes.delete(id);
  }
  private reconcileChildren(parent:HTMLElement,desired:HTMLElement[]) {
    desired.forEach((node,index)=>{if(parent.children[index]!==node)parent.insertBefore(node,parent.children[index]||null);});
    while(parent.children.length>desired.length)parent.lastElementChild!.remove();
  }
  private paintThread() {
    const thread=this.root.querySelector<HTMLElement>('.agy-cowork-thread')!,state=this.state;
    const chat=state.chatId||'__new',changed=thread.dataset.chatKey!==chat;
    const atEnd=thread.scrollHeight-thread.scrollTop-thread.clientHeight<100;
    if(changed&&thread.dataset.chatKey)this.scrollPositions.set(thread.dataset.chatKey,thread.scrollTop);
    let nodes=this.messageNodes.get(chat);if(!nodes)nodes=new Map();this.messageNodes.delete(chat);this.messageNodes.set(chat,nodes);
    const desired:HTMLElement[]=[];
    if(!state.messages?.length){let welcome=nodes.get('__welcome');if(!welcome){welcome=document.createElement('h1');welcome.className='agy-cowork-welcome';welcome.innerHTML=CLAUDE_ICONS.spark;const text=document.createElement('span');text.textContent='You’re here!';welcome.append(text);nodes.set('__welcome',welcome);}desired.push(welcome);}
    for(const message of state.messages||[]){
      const key=String(message.id??desired.length)+'/'+message.role;const clean=document.createElement('div');if(message.role==='assistant')clean.append(safeWebContent(message.html,message.text));const signature=JSON.stringify([message.role,message.text,clean.innerHTML,message.media,message.activities]);
      let node=nodes.get(key);
      if(!node||node.dataset.messageSignature!==signature){
        const replacement=this.renderMessage(message);
        if(node){const mediaNodes=new Map(Array.from(node.querySelectorAll<HTMLElement>('.agy-cowork-media')).map(media=>[media.dataset.mediaKey,media]));for(const media of replacement.querySelectorAll<HTMLElement>('.agy-cowork-media')){const existing=mediaNodes.get(media.dataset.mediaKey);if(existing)media.replaceWith(existing);}}
        node=replacement;node.dataset.messageSignature=signature;nodes.set(key,node);
      }
      desired.push(node);
    }
    if(this.sending||state.busy){let pending=nodes.get('__pending');if(!pending){pending=document.createElement('div');pending.className='agy-cowork-pending';pending.setAttribute('role','status');pending.textContent='Thinking…';nodes.set('__pending',pending);}desired.push(pending);}
    this.reconcileChildren(thread,desired);thread.dataset.chatKey=chat;
    if(changed)thread.scrollTop=this.scrollPositions.get(chat)??thread.scrollHeight;
    else if(atEnd||this.sending)thread.scrollTop=thread.scrollHeight;
    if(typeof IntersectionObserver!=='undefined'){if(!this.mediaObserver)this.mediaObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){this.mediaObserver?.unobserve(entry.target);(entry.target as HTMLButtonElement).click();}},{root:thread,rootMargin:'160px'});thread.querySelectorAll<HTMLButtonElement>('.agy-cowork-media[data-auto-image] button:not([disabled])').forEach(button=>this.mediaObserver!.observe(button));}
    const wanted=new Set(desired);for(const [key,node]of nodes)if(!wanted.has(node))nodes.delete(key);
    while(this.messageNodes.size>6){const oldest=this.messageNodes.keys().next().value;if(oldest===chat)break;this.messageNodes.delete(oldest);}
  }
  private remember(snapshot:any) {
    if(!snapshot.conversations?.length&&this.state?.conversations?.length)snapshot={...snapshot,conversations:this.state.conversations};
    this.snapshots.delete(snapshot.chatId||'');this.snapshots.set(snapshot.chatId||'',snapshot);
    while(this.snapshots.size>20)this.snapshots.delete(this.snapshots.keys().next().value);
    return snapshot;
  }
  async refresh() {
    if(!this.active||this.loading||this.navigating||this.editing)return;this.loading=true;const epoch=this.epoch;
    try {const next=await this.call('gemini-web:snapshot');if(!this.active||epoch!==this.epoch)return;this.saveDraft();const changed=this.state?.chatId!==next.chatId;this.state=this.remember(next);this.paint();if(changed){this.mediaCache.clear();this.root.querySelector('textarea')!.value=this.drafts.get(next.chatId)||'';}if(!next.ready)this.error('Sign in to Gemini Web.');else if(this.root.querySelector('.agy-cowork-signin:not([hidden])'))this.error();}
    catch(e:any){if(this.active)this.error(e.message);}
    finally{this.loading=false;if(this.active){clearTimeout(this.timer);this.timer=setTimeout(()=>void this.refresh(),this.sending?1500:document.hidden?30000:5000);}}
  }
  async navigate(id='') {
    if(!this.active||this.sending||this.editing)return;
    this.desiredChat=id;
    if(this.navigating){const cached=this.snapshots.get(id);if(cached){this.saveDraft();this.state=cached;this.root.querySelector('textarea')!.value=this.drafts.get(id)||'';this.paint();}else this.paintSidebar(this.state?.conversations||[]);return;}
    this.saveDraft();this.error();this.navigating=true;this.epoch++;clearTimeout(this.timer);
    try {
      while(this.active&&this.desiredChat!==null){
        const target=this.desiredChat;this.desiredChat=null;this.loadingChat=target;
        const cached=this.snapshots.get(target);
        if(cached){this.state=cached;this.root.querySelector('textarea')!.value=this.drafts.get(target)||'';}
        this.paint();
        try {
          const next=await this.call('gemini-web:navigate',target);if(!this.active)return;
          const saved=this.remember(next);
          if(this.desiredChat!==null)continue;
          this.state=saved;this.root.querySelector('textarea')!.value=this.drafts.get(target)||'';this.paint();
        }catch(e:any){if(this.desiredChat===null)this.error(e.message);}
      }
    }finally{this.navigating=false;this.loadingChat=null;this.paint();if(this.active)this.timer=setTimeout(()=>void this.refresh(),1000);}
  }
  private async send() {
    if(this.sending||this.state?.busy){await this.call('gemini-web:stop').catch(e=>this.error(e.message));return;}
    const input=this.root.querySelector('textarea')!,prompt=input.value;
    if((!prompt.trim()&&!(this.files.get(this.state?.chatId||'')||[]).length)||this.sending||this.navigating||!this.state?.ready||this.state?.busy)return;this.sending=true;this.error();this.paint();
    const startingChat=this.state?.chatId||'';
    try{const ids=(this.files.get(startingChat)||[]).map(f=>f.id);if(ids.length)await this.call('gemini-web:ask',prompt,startingChat,ids);else await this.call('gemini-web:ask',prompt,startingChat);this.files.delete(startingChat);this.drafts.delete(startingChat);input.value='';}
    catch(e:any){this.error(e.message);}
    finally{this.sending=false;await this.refresh();this.paint();}
  }
  private renderMessage(message:any): HTMLElement {
    const article=document.createElement('article');article.className='agy-cowork-turn';article.dataset.role=message.role;article.setAttribute('aria-label',message.role==='user'?'User message':'Agent response');
    const content=document.createElement('div');
    if(message.role==='assistant'){content.dataset.agyMarkdown='true';content.append(safeWebContent(message.html,message.text));}else content.textContent=message.text;
    article.append(content);
    for(const activity of message.activities||[]){const status=document.createElement('div');status.className='agy-cowork-activity';status.setAttribute('role','status');status.textContent=activity;article.append(status);}
    for(const media of message.media||[]){
      const holder=document.createElement('div');holder.className='agy-cowork-media';if(media.kind==='img'){holder.dataset.autoImage='true';holder.style.aspectRatio=(media.width&&media.height)?media.width+'/'+media.height:'1';}const button=document.createElement('button');button.type='button';button.textContent=media.kind==='img'?'Loading image…':media.label||(media.kind==='video'?'Play video':'Play audio');button.setAttribute('aria-label',media.label||(media.kind==='img'?'View image':'Play media'));holder.append(button);article.append(holder);
      const chatId=this.state.chatId;const key=[chatId,message.id,media.id,media.revision||''].join('/');
      holder.dataset.mediaKey=key;
      const show=(src:string)=>{holder.replaceChildren();holder.style.aspectRatio='';const element=document.createElement(media.kind==='video'?'video':media.kind==='audio'?'audio':'img') as HTMLImageElement|HTMLMediaElement;element.src=src;if('controls' in element){element.controls=true;element.preload='metadata';}else {element.alt=media.label||'';element.addEventListener('click',()=>{if(element.requestFullscreen)void element.requestFullscreen().catch(()=>{});});}holder.append(element);};
      const cached=this.mediaCache.get(key);if(cached)show(cached);
      else button.onclick=async()=>{button.disabled=true;try{const result=await this.call('gemini-web:media',message.id,media.id,chatId);if(this.mediaCache.size>=2)this.mediaCache.clear();this.mediaCache.set(key,result.dataUrl);show(result.dataUrl);}catch(e:any){button.disabled=false;if(media.kind==='img')button.textContent='Retry image';this.error(e.message);}};
    }
    const actions=document.createElement('div');actions.className='agy-cowork-actions';
    const action=document.createElement('button');action.type='button';
    if(message.role==='user'){
      action.setAttribute('aria-label','Edit message');action.title='Edit message';action.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m4 13 9-9 3 3-9 9-4 1zM11 6l3 3"/></svg>';
      action.onclick=()=>{
        if(this.sending||this.editing||this.navigating)return;this.editing=true;
        const editor=document.createElement('textarea');editor.className='agy-cowork-edit';editor.value=message.text;content.replaceChildren(editor);
        const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';const save=document.createElement('button');save.type='button';save.textContent='Save & send';actions.replaceChildren(cancel,save);actions.classList.add('editing');
        cancel.onclick=()=>{this.editing=false;this.messageNodes.get(this.state.chatId||'__new')?.clear();this.paint();void this.refresh();};
        save.onclick=async()=>{if(!editor.value.trim())return;save.disabled=true;try{await this.call('gemini-web:edit',message.id,editor.value,this.state.chatId);this.editing=false;await this.refresh();}catch(e:any){save.disabled=false;this.error(e.message);}};editor.focus();
      };
    }else{
      action.setAttribute('aria-label','Copy response');action.title='Copy response';action.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="7" y="7" width="10" height="11" rx="1"/><path d="M13 4V2H3v12h1"/></svg>';
      action.onclick=()=>navigator.clipboard.writeText(message.text).catch(()=>this.error('Could not copy the response.'));
    }
    if(message.role==='user'||message.text?.trim()){actions.append(action);article.append(actions);}return article;
  }
  private paintAttachments(){
    const holder=this.root.querySelector<HTMLElement>('.agy-cowork-attachments')!;const signature=JSON.stringify([(this.files.get(this.state?.chatId||'')||[]).map(f=>f.id),this.sending]);if(holder.dataset.signature===signature)return;holder.dataset.signature=signature;holder.replaceChildren();
    for(const file of this.files.get(this.state?.chatId||'')||[]){const chip=document.createElement('div');chip.className='agy-cowork-attachment';if(file.preview){const img=document.createElement('img');img.src=file.preview;img.alt='';chip.append(img);}const label=document.createElement('span');label.textContent=file.name;chip.append(label);const remove=document.createElement('button');remove.type='button';remove.setAttribute('aria-label','Remove '+file.name);remove.innerHTML='<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 2 8 8m0-8-8 8"/></svg>';remove.disabled=this.sending;remove.onclick=()=>{void this.call('gemini-web:release-file',file.id).catch(()=>{});this.files.set(this.state.chatId,(this.files.get(this.state.chatId)||[]).filter(f=>f.id!==file.id));this.paintAttachments();};chip.append(remove);holder.append(chip);}
  }
  private async pickFiles(){if(this.sending)return;try{const chosen=await this.call('gemini-web:pick-files');const id=this.state?.chatId||'';this.files.set(id,[...(this.files.get(id)||[]),...chosen].slice(0,10));this.paintAttachments();}catch(e:any){this.error(e.message);}}
  private async toolsMenu(){
    this.root.querySelectorAll('.agy-cowork-menu').forEach(e=>e.remove());const menu=document.createElement('div');menu.className='agy-cowork-menu';menu.style.left='0';menu.style.right='auto';menu.setAttribute('role','menu');
    const upload=document.createElement('button');upload.type='button';upload.textContent='Upload files';upload.onclick=()=>{menu.remove();void this.pickFiles();};menu.append(upload);this.root.querySelector('form')!.append(menu);
    try{const tools=await this.call('gemini-web:tools');for(const tool of tools){const b=document.createElement('button');b.type='button';b.textContent=tool.name;b.disabled=tool.disabled;b.onclick=async()=>{try{const state=await this.call('gemini-web:select-tool',tool.name);if(state.messages){this.state=state;this.paint();}menu.remove();}catch(e:any){this.error(e.message);}};menu.append(b);}}catch(e:any){this.error(e.message);}
    const close=(e:Event)=>{if(menu.contains(e.target as Node))return;menu.remove();document.removeEventListener('pointerdown',close,true);};setTimeout(()=>document.addEventListener('pointerdown',close,true),0);
  }
  private async models(parent='') {
    if(this.sending||this.navigating)return;
    if(parent)this.root.querySelector('.agy-cowork-menu[data-submenu]')?.remove();else this.root.querySelectorAll('.agy-cowork-menu').forEach(e=>e.remove());
    try {
      const options=await this.call('gemini-web:models',parent);if(!this.active)return;
      const menu=document.createElement('div');menu.className='agy-cowork-menu';menu.setAttribute('role','menu');if(parent){menu.dataset.submenu='true';menu.style.right='280px';}
      for(const option of options){const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.disabled=option.disabled;const info=document.createElement('span');info.textContent=option.name;const desc=document.createElement('small');desc.textContent=option.description;info.append(desc);b.append(info);if(option.selected){b.setAttribute('aria-checked','true');const check=document.createElement('span');check.innerHTML='<svg width=14 height=14 viewBox="0 0 16 16" fill=none stroke="#58a6ff" stroke-width=1.5><path d="m3 8 3 3 7-7"/></svg>';b.append(check);}if(option.submenu){const icon=document.createElement('span');icon.innerHTML=coworkChevron;b.append(icon);}b.onclick=async()=>{if(option.submenu){void this.models(option.name);return;}try{this.state=await this.call('gemini-web:select-model',option.name,parent);this.effort=parent?option.name:'';this.root.querySelectorAll('.agy-cowork-menu').forEach(e=>e.remove());this.paint();}catch(e:any){this.error(e.message);}};menu.append(b);}
      this.root.querySelector('form')!.append(menu);
      const dismiss=(e:Event)=>{if((e.target as Element)?.closest?.('.agy-cowork-menu'))return;menu.remove();document.removeEventListener('pointerdown',dismiss,true);};setTimeout(()=>document.addEventListener('pointerdown',dismiss,true),0);
      menu.addEventListener('keydown',(e:KeyboardEvent)=>{if(e.key==='Escape'){menu.remove();document.removeEventListener('pointerdown',dismiss,true);this.root.querySelector<HTMLButtonElement>('.agy-cowork-model')?.focus();}});menu.querySelector<HTMLButtonElement>('button')?.focus();
    }catch(e:any){this.error(e.message);}
  }
}

let coworkView: CoworkView | null = null;
function syncCoworkView(): void {
  if (!coworkView) coworkView = new CoworkView((channel, ...args) => ipcRenderer.invoke(channel, ...args));
  coworkView.sync(agyCurrentMode === 'home' && (document.body.classList.contains('agy-theme-claude') || document.body.classList.contains('agy-theme-codex') || document.body.classList.contains('agy-custom-cowork-enabled')));
}

let openPoolModalFn: (() => void) | null = null;
let showUiToastFn: ((message: string, durationMs?: number) => void) | null = null;
let codexFooterNav: HTMLElement | null = null;
let codexFooterObserver: ResizeObserver | null = null;
let claudeDisplayName = 'Antigravity+';
// CLAUDE_ACTIVITY_SPRITES imported from ./ui/claude/assets
const CLAWD_ORIGINAL_SPRITES = {"LookingAround":{"w":24,"h":16,"fps":12,"cat":"Core","palette":["#141413","#be684d","#d97757"],"base":"....2222222222222222........2222222222222222........2200222222220022........2200222222220022....222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222....2222222222222222........2222222222222222........2222222222222222........2222222222222222........22..22....22..22........22..22....22..22........22..22....22..22........22..22....22..22....","a0":[0,0,24,16],"deltas":["","","","","","41,51,s1,t1,1g1,1h1,1i2,1j2,1k0,1l0,1s2,1t2,1u0,1v0,241,251,262,272,280,290,2g2,2h2,2i0,2j0,2o1,2p1,381,3a.,3b.,3c1,3d1,3w1,3y.,3z.,401,411,4k1,4m.,4n.,4o1,4p1,581,5a.,5b.,5g1,5h1,641,651,6s1,6t1,7g1,7h1,841,851,8s1,8t1,9g1,9h1,a41,a51","42,52,j.,r1,s2,t2,v0,w0,150,160,1f1,1g2,1h2,1j0,1l2,1t0,1v2,231,242,252,282,292,2i2,2j2,2o.,2p.,2q.,2r1,38.,39.,3d2,3y2,412,4m2,4p2,5a2,5c1,5d2,5e2,5f2,5g2,5h2,5w1,5x2,5y2,652,6t2,7h2,852,8t2,9h2,a52","4.,r.,u0,w2,140,162,1f.,1i0,1k2,1s0,1u2,23.,2r.,3c2,3w2,3z2,402,4k2,4n2,4o2,582,5b2,5c2,5w2,5z2,642,6s2,7g2,842,8s2,9g2,a42","t0,v2,130,152,171,1h0,1j2,1r0,1t2,1v1,2j1,371,3c.,3f1,3z1,40.,431,4n1,4o.,4r1,5b1,5c.,5f1,5z1,6j1,771,7v1,8j1,971,9v1,aj1","42,i1,j1,t2,u2,132,142,161,1g0,1i2,1q0,1s2,1u1,240,250,2e0,2f0,2i1,2q2,2r1,372,382,392,3a1,3b1,3d.,3y1,41.,4m1,4p.,5a1,5d.,5e.,5f.,5u1,5v1,5w.,5x.,5y.,5z.,6i1,761,7u1,8i1,961,9u1,ai1","1g2,1h2,1q2,1r2,2s0,2t0,320,330","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,r2,17.,1f2,1v.,212,221,232,242,252,2e2,2f2,2i2,2j2,2k2,2l2,2m1,2p2,2q1,2r2,2s2,2t2,322,332,3b.,3d2,3e1,3f2,3g0,3h0,3q0,3r0,3z.,412,440,450,4e0,4f0,4n.,4q.,4r.,571,58.,59.,5a.,5b.,5u2,6i2,762,7u2,862,872,8a2,8b2,8c2,8d2,8g2,8h2,8i2,8s1,8t1,8w1,8x1,921,931,9u2,ai2","r.,162,172,1f.,1u2,1v2,202,222,2m2,2n2,2o2,2q2,3a2,3b2,3c2,3e2,3g2,3h2,3i0,3j0,3q2,3r2,3s0,3t0,3y2,3z2,402,432,442,452,460,470,4e2,4f2,4g0,4h0,4m2,4n2,572,5v2,6j2,772,7v2,8j2,9v2,aj2","s.,t1,182,1g.,1h1,1w2,20.,211,2l1,2n.,2o.,2p1,391,3b.,3c.,3d1,3i2,3j2,3k0,3l0,3s2,3t2,3u0,3v0,3x1,3z.,40.,411,462,472,480,490,4g2,4h2,4i0,4j0,4k1,4n.,4s1,5g1,641,6s1,7g1,841,9g1,a41","41,51,62,72,82,92,a2,b2,c2,d2,e2,f2,g2,h2,i2,j2,s1,18.,1g1,1w.,21.,22.,23.,241,251,280,290,2i0,2j0,2k.,2l.,2m.,2o1,2w0,2x0,360,370,381,392,3a.,3c1,3k2,3l2,3u2,3v2,3w1,3x2,3y.,401,482,492,4i2,4j2,4m.,4o1,4p1,4q2,4r2,4s2,581,592,5h1,651,6t1,7h1,851,86.,87.,8a.,8b.,8c.,8d.,8g.,8h.,8w2,8x2,922,932,962,972,9h1,a51","1k0,1l0,1u0,1v0,2w2,2x2,362,372","42,52,j.,r1,s2,t2,v0,w0,150,160,1f1,1g2,1h2,1j0,1l2,1t0,1v2,231,242,252,282,292,2i2,2j2,2o.,2p.,2q.,2r1,38.,39.,3d2,3y2,412,4m2,4p2,5a2,5c1,5d2,5e2,5f2,5g2,5h2,5w1,5x2,5y2,652,6t2,7h2,852,8t2,9h2,a52","4.,r.,u0,w2,140,162,1f.,1i0,1k2,1s0,1u2,23.,2r.,3c2,3w2,3z2,402,4k2,4n2,4o2,582,5b2,5c2,5w2,5z2,642,6s2,7g2,842,8s2,9g2,a42","t0,v2,130,152,171,1h0,1j2,1r0,1t2,1v1,2j1,371,3c.,3f1,3z1,40.,431,4n1,4o.,4r1,5b1,5c.,5f1,5z1,6j1,771,7v1,8j1,971,9v1,aj1","42,i1,j1,t2,u2,132,142,161,1g0,1i2,1q0,1s2,1u1,240,250,2e0,2f0,2i1,2q2,2r1,372,382,392,3a1,3b1,3d.,3y1,41.,4m1,4p.,5a1,5d.,5e.,5f.,5u1,5v1,5w.,5x.,5y.,5z.,6i1,761,7u1,8i1,961,9u1,ai1","1g2,1h2,1q2,1r2,2s0,2t0,320,330","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,r2,17.,1f2,1v.,212,221,232,242,252,2e2,2f2,2i2,2j2,2k2,2l2,2m1,2p2,2q1,2r2,2s2,2t2,322,332,3b.,3d2,3e1,3f2,3g0,3h0,3q0,3r0,3z.,412,440,450,4e0,4f0,4n.,4q.,4r.,571,58.,59.,5a.,5b.,5u2,6i2,762,7u2,862,872,8a2,8b2,8c2,8d2,8g2,8h2,8i2,8s1,8t1,8w1,8x1,921,931,9u2,ai2","r.,162,172,1f.,1u2,1v2,202,222,2m2,2n2,2o2,2q2,3a2,3b2,3c2,3e2,3g2,3h2,3i0,3j0,3q2,3r2,3s0,3t0,3y2,3z2,402,432,442,452,460,470,4e2,4f2,4g0,4h0,4m2,4n2,572,5v2,6j2,772,7v2,8j2,9v2,aj2","s.,t1,182,1g.,1h1,1w2,20.,211,2l1,2n.,2o.,2p1,391,3b.,3c.,3d1,3i2,3j2,3k0,3l0,3s2,3t2,3u0,3v0,3x1,3z.,40.,411,462,472,480,490,4g2,4h2,4i0,4j0,4k1,4n.,4s1,5g1,641,6s1,7g1,841,9g1,a41","41,51,62,72,82,92,a2,b2,c2,d2,e2,f2,g2,h2,i2,j2,s1,18.,1g1,1w.,21.,22.,23.,241,251,280,290,2i0,2j0,2k.,2l.,2m.,2o1,2w0,2x0,360,370,381,392,3a.,3c1,3k2,3l2,3u2,3v2,3w1,3x2,3y.,401,482,492,4i2,4j2,4m.,4o1,4p1,4q2,4r2,4s2,581,592,5h1,651,6t1,7h1,851,86.,87.,8a.,8b.,8c.,8d.,8g.,8h.,8w2,8x2,922,932,962,972,9h1,a51","1k0,1l0,1u0,1v0,2w2,2x2,362,372","42,52,s2,t2,1g2,1h2,1i0,1j0,1k2,1l2,1s0,1t0,1u2,1v2,242,252,260,270,282,292,2g0,2h0,2i2,2j2,2o2,2p2,382,3a2,3b2,3c2,3d2,3w2,3y2,3z2,402,412,4k2,4m2,4n2,4o2,4p2,582,5a2,5b2,5g2,5h2,642,652,6s2,6t2,7g2,7h2,842,852,8s2,8t2,9g2,9h2,a42,a52","","",""]},"Thinking":{"w":24,"h":29,"fps":12,"cat":"Reactive","palette":["#141413","#be684d","#d97757","#699acb"],"base":"............................................................................................................................................................................................................................................................................................................................2222222222222222........2222222222222222........2200222222220022........2200222222220022....222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222....2222222222222222........2222222222222222........2222222222222222........2222222222222222........22..22....22..22........22..22....22..22........22..22....22..22........22..22....22..22....","a0":[0,13,24,16],"deltas":["","","","313,323,333,343,353,3o3,3p3,3q3,3r3,3s3,3t3,3u3,4c3,4d3,4e3,4f3,4g3,4h3,4i3,503,513,523,533,543,553,563,5q3,5r3,5s3,6e3,7s2,7t2,7u2,7v2,882,892,8a2,8b2,8c2,8d2,8e2,8f2,8g2,8h2,8i2,8j2,9r0,9s0,9t0,9w2,9x2,a80,ag2,ah2,al2,am2,au2,av2,b42,b52,b92,ba2,bc.,bd.,be.,bf.,bz.,cn.,da.,db.,dw.,dx.,dy.,dz.,e02,e12,e22,e32,gc.,gd.,gg.,gh.","d3,e3,f3,g3,h3,i3,j3,103,113,123,133,143,153,163,173,183,1o3,1p3,1q3,1r3,1s3,1t3,1u3,1v3,1w3,2c3,2d3,2e3,2f3,2g3,2h3,2i3,2j3,2k3,303,363,373,383,3v3,3w3,4c.,4j3,50.,51.,52.,56.,5q.,6e.,6f3","2e0,9w.,9x.,ak2","","9w2,9x2,ak.","","9w.,9x.,ak2","2g0","9w2,9x2,ak.","","9w.,9x.,ak2","","2i0,9w2,9x2,ak.","","9w.,9x.,ak2","","d.,e.,f.,g.,h.,i.,j.,10.,11.,12.,13.,14.,15.,16.,17.,18.,1o.,1p.,1q.,1r.,1s.,1t.,1u.,1v.,1w.,2c.,2d.,2e.,2f.,2g.,2h.,2i.,2j.,2k.,30.,31.,32.,33.,34.,35.,36.,37.,38.,3o.,3p.,3q.,3r.,3s.,3t.,3u.,3v.,3w.,4d.,4e.,4f.,4g.,4h.,4i.,4j.,53.,54.,55.,5r.,5s.,6f.,7s.,7t.,7u.,7v.,871,881,891,8a1,8b1,8c1,8d1,8e1,8f1,8g1,8h1,8i1,8j1,8s1,8t1,8u1,8v1,8w1,8x1,8y1,8z1,901,911,921,931,941,951,961,971,9r2,9s2,9t2,a62,a72,a82,ak.,al.,am.,aq2,ar2,b9.,ba.,be2,bf2,c0.,c50,c60,c70,cf0,cg0,ch0,co.,cr.,ct0,cu0,cv0,d30,d40,d50,da2,dc.,df.,dw2,dx2,dy2,e0.,ek2,el2,em2,ep2,eq2,er2,gc2,gd2,gg2,gh2,gu2,gv2,gy2,gz2,h02,h12,h42,h52,hg1,hh1,hk1,hl1,hq1,hr1,hu1,hv1","433,443,453,463,473,4q3,4r3,4s3,4t3,4u3,4v3,4w3,5e3,5f3,5g3,5h3,5i3,5j3,5k3,623,633,643,653,663,673,683,6s3,6t3,6u3,7i3,87.,88.,89.,8a.,8b.,8c.,8d.,8e.,8f.,8g.,8h.,8i.,8j.,8s.,8t.,8u.,8v.,8w.,8x.,8y.,8z.,90.,91.,92.,93.,94.,95.,96.,97.,9g1,9h1,9i1,9j1,9k1,9l1,9m1,9n1,9o1,9p1,9q1,9r1,9s1,9t1,9u1,9v1,a41,a51,a61,a71,a81,a91,aa1,ab1,ac1,ad1,ae1,af1,ag1,ah1,ai1,aj1,aq.,ar.,be.,bf.,bw.,bx.,by.,c1.,c2.,c3.,c52,c62,c72,cf2,cg2,ch2,ck.,cl.,cm.,cp.,cq.,ct2,cu2,cv2,d32,d42,d52,d8.,d9.,da.,dd.,df2,dw.,dx.,dy.,e3.,e50,e60,e70,ef0,eg0,eh0,er.,f82,f92,fa2,fd2,fe2,ff2,fw2,fx2,fy2,g12,g22,g32,gk2,gl2,gm2","1d3,1e3,1f3,1g3,1h3,1i3,1j3,203,213,223,233,243,253,263,273,283,2o3,2p3,2q3,2r3,2s3,2t3,2u3,2v3,2w3,3c3,3d3,3e3,3f3,3g3,3h3,3i3,3j3,3k3,403,413,423,483,4o3,4p3,5d3,5k.,62.,66.,67.,68.,6u.,7h3,7i.","3i0,de.,df.,e32","","de2,df2,e3.","","de.,df.,e32","3g0","de2,df2,e3.","","de.,df.,e32","","3e0,de2,df2,e3.","","de.,df.,e32","","1d.,1e.,1f.,1g.,1h.,1i.,1j.,20.,21.,22.,23.,24.,25.,26.,27.,28.,2o.,2p.,2q.,2r.,2s.,2t.,2u.,2v.,2w.,3c.,3d.,3e.,3f.,3g.,3h.,3i.,3j.,3k.,40.,41.,42.,43.,44.,45.,46.,47.,48.,4o.,4p.,4q.,4r.,4s.,4t.,4u.,4v.,4w.,5d.,5e.,5f.,5g.,5h.,5i.,5j.,63.,64.,65.,6s.,6t.,7h.,8s2,8t2,8u2,8v2,8w2,8x2,8y2,8z2,902,912,922,932,942,952,962,972,9g2,9h2,9i2,9j2,9k2,9l2,9m2,9n2,9o2,9p2,9q2,9r2,9s2,9t2,9u2,9v2,a42,a52,a60,a70,a82,a92,aa2,ab2,ac2,ad2,ae2,af2,ag0,ah0,ai2,aj2,au0,av0,b40,b50,bc2,bd2,be2,bf2,bw2,bx2,by2,bz2,c02,c12,c22,c32,ck2,cl2,cm2,cn2,co2,cp2,cq2,cr2,d82,d92,da2,db2,dc2,dd2,de2,df2,dw2,dx2,dy2,dz2,e1.,e2.,e3.,e52,e62,e72,ef2,eg2,eh2,ek.,el.,em.,ep.,eq.,f8.,f9.,fa.,fd.,fe.,ff.,fw.,fx.,fy.,g1.,g2.,g3.,gk.,gl.,gm.,gu.,gv.,gy.,gz.,h0.,h1.,h4.,h5.,hg2,hh2,hk2,hl2,hq2,hr2,hu2,hv2"]},"Laptop":{"w":34,"h":23,"fps":12,"cat":"Reactive","palette":["#141413","#d97757","#be684d","#8b8b8b"],"base":"..................................................................................................................................................................................................................................................1111111111111111..................1111111111111111..................1100111111110011..................1100111111110011..............111111111111111111111111..........111111111111111111111111..........111111111111111111111111..........111111111111111111111111..............1111111111111111..................1111111111111111..................1111111111111111..................1111111111111111..................11..11....11..11..................11..11....11..11..................11..11....11..11..................11..11....11..11..............","a0":[0,7,24,16],"deltas":["","","","6q.,6r.,6s.,6t.,6u.,6v.,6w.,6x.,6y.,6z.,70.,71.,72.,73.,74.,75.,8o1,8p1,8y1,8z1,9g1,9h1,9i1,9j1,9m1,9n1,9w1,9x1,ay.,az.,b0.,b1.,bs0,bt0,bw.,bx.,by.,bz.,cg0,ch0,ci0,cq0,cr0,cu.,cv.,cw.,cx.,d8.,d9.,da.,db.,dv.,eq1,er1,es1,fo1,fp1,fq1,gm1,gn1,i41,i51,i81,i91,ia1,ib1,ie1,if1","ds.,dt.,du.,go1,hk1,hl1","ds1,dt1,du1,go.,hk.,hl.","ds.,dt.,du.,go1,hk1,hl1","","4d3,4e3,5b3,5c3,5d3,5e3,6b3,6c3,6d3,6e3,6f3,6q1,6r1,6s1,6t1,6u1,6v1,6w1,6x1,6y1,6z1,701,711,721,731,741,751,7b3,7c3,7d3,853,863,873,883,893,8a3,8b3,8o0,8p0,8y0,8z0,921,931,941,951,9g.,9h.,9i.,9j.,9m0,9n0,9w0,9x0,a01,a11,a21,a31,ae.,af.,ag.,ah.,ay1,az1,b01,b11,bs1,bt1,bw1,bx1,by1,bz1,cg1,ch1,ci1,cq1,cr1,cu1,cv1,cw1,d81,d91,da1,db1,ds1,dt1,e61,e71,e81,e91,eq.,er.,es.,fo.,fp.,fq.,gm.,gn.,go.,hk.,hl.,i4.,i5.,i8.,i9.,ia.,ib.,ie.,if.","q3,1o3,2m3,3k3,4d.,4e.,4i3,5f3,5g3,681,691,6a1,6b1,6c.,6d.,6e.,6f.,761,771,781,791,7b.,7c.,7d.,841,851,861,871,88.,89.,8a.,8b.,a0.,a1.,a2.,a3.,ay.,az.,b0.,b1.,bw.,bx.,by.,bz.,cu.,cv.,cw.,ds.,dt.","","q.,1o.,2m.,3k.,4i.,5b.,5c.,5d.,5e.,5f.,5g.,68.,69.,6a.,6b.,76.,77.,78.,79.,84.,85.,86.,87.,8o1,8p1,8y1,8z1,92.,93.,94.,95.,aa3,ab3,ae1,af1,ag1,ah1,ak0,al0,au0,av0,b73,b83,b93,ba3,bw1,bx1,c43,c53,c63,c73,c83,cu1,cv1,cw1,d23,d33,d43,d53,ds1,dt1,du3,dv3,dw3,dx3,dy3,dz3,e03,e13,e23,e6.,e7.,e8.,e9.,eq1,er1,es3,et3,eu3,ev3,ew3,ex3,ey3,fo1,fp1,fq1,fr1,gm1,gn1,go1,gp1,hk1,hl1,hm1,hn1","aa.,ab.,ae.,af.,ag.,ah.,b7.,b8.,b9.,ba.,bw.,bx.,c4.,c5.,c6.,c7.,c8.,cu.,cv.,cw.,d2.,d3.,d4.,d5.,ds.,dt.,du.,dv.,dw.,dx.,dy.,dz.,e0.,e1.,e2.,e61,e71,e81,e91,eq.,er.,es.,et.,eu.,ev.,ew.,ex.,ey.,gy3,hv3,hw3,ii1,ij1,ik1,il1,is3,it3,jp3,jq3,km3,kn3,lf3,lg3,lh3,li3,lj3,lk3","9g1,9h1,9i1,9j1,ae1,af1,ag1,ah1,ay1,az1,b01,b11,bw1,bx1,by1,bz1,cu1,cv1,cw1,cx1,d8.,d9.,da.,db.,ds1,dt1,du1,dv1,e6.,e7.,e8.,e9.,fo.,fp.,fq.,fr.,gm.,gn.,go.,gp.,gy.,hk.,hl.,hm.,hn.,hv.,hw.,ii.,ij.,ik.,il.,is.,it.,iu3,iv3,jp.,jr3","321,331,341,351,3c1,3d1,3e1,3f1,401,411,421,431,4a1,4b1,4c1,4d1,4x1,4y1,4z1,501,511,581,591,5a1,5b1,5c1,5t2,5u2,5v1,5w1,5x1,5y1,5z1,601,611,621,631,641,651,661,671,681,691,6a1,6q.,6r2,6s2,761,771,781,7o.,7p2,7q2,841,851,861,8m.,8n2,8o2,921,9g.,9h.,9i.,9j.,9k.,9l2,9m2,9n1,9o0,9p0,9w1,9x1,9y0,9z0,a01,ae.,af.,ag.,ah.,ai.,aj2,ak2,al1,am0,an0,au1,av1,aw0,ax0,az.,b0.,b1.,bc.,bd.,be.,bf.,bg.,bh2,bi2,bx.,by.,bz.,ca.,cb.,cc.,cd.,ce.,cf2,cg2,cv.,cw.,cx.,dc.,dd2,de2,dt.,du.,dv.,ea.,eb2,ec2,eq1,f8.,f92,fa2,fo1,g03,g6.,g72,g82,gm1,gx3,gy3,h4.,h52,h62,hk1,hu3,hv3,i2.,i32,i41,i6.,i81,ic.,ie1,ig.,ii1,ir3,is3,iu.,iv.,j0.,j12,j21,j4.,j61,ja.,jc1,je.,jg1,jo3,jp3,jq.,jr.,jy.,jz2,k01,k2.,k41,k8.,ka1,kc.,ke1,kh3,ki3,kj3,kk3,kl3,kn.,kw.,kx2,ky1,l0.,l21,l6.,l81,la.,lc1,lf.,lg.,lh.,li.,lj.,lk.","32.,33.,34.,35.,3c.,3d.,3e.,3f.,40.,41.,42.,43.,4a.,4b.,4c.,4d.,4x.,4y.,4z.,50.,51.,58.,59.,5a.,5b.,5c.,5t.,5u.,5v.,5w.,5x.,5y.,5z.,60.,61.,62.,63.,64.,65.,66.,67.,68.,69.,6a.,6r.,6s.,6t.,6u.,6v.,6w.,6x.,6y.,6z.,70.,71.,72.,73.,74.,75.,76.,77.,78.,7p.,7r2,7s2,7t2,86.,8n.,8p2,8q2,8r2,931,942,9l.,9n2,9o2,9p2,9y1,9z1,a11,a22,a31,a41,aj.,al2,am2,an2,aq0,ar0,aw1,ax1,ay0,az0,b02,b11,b21,b31,bh.,bj2,bk2,bl2,bo0,bp0,bw0,bx0,by2,bz1,c01,c11,cf.,ch2,ci2,cj2,cm0,cn0,cu0,cv0,cw2,cx2,cy1,cz1,dd.,df2,dg2,dh2,dt1,du2,dv2,dw2,dx1,eb.,ed2,ee2,ef2,er1,es2,et2,eu2,ev2,f9.,fb2,fc2,fd2,fp1,g0.,g7.,g92,ga2,gb2,gn1,go1,gp1,gq1,gr1,gx.,h5.,h72,h82,h92,hl1,hm1,hn1,ho1,hp1,hu.,hw3,i3.,i42,i52,i7.,i91,id.,if1,ih.,ij1,ik1,il1,im1,in1,ir.,it3,j1.,j22,j32,j5.,j71,jb.,jd1,jf.,jh1,ji1,jj1,jk1,jl1,jo.,jq3,k02,k12,k51,kb1,kf1,kg1,kh1,ki1,kj1,kk.,kl.,kn3,ky2,lf3,lg3,lh3,li3,lj3,lk3","7q.,7r.,7s.,7t.,7u.,7v.,7w.,7x.,7y.,7z.,80.,81.,82.,83.,84.,85.,94.,a2.,a3.,a4.,aq1,ar1,ay1,az1,b0.,b1.,b2.,b3.,by.,bz.,c0.,c1.,cw.,cx.,cy.,cz.,du.,dv.,dw.,dx.,es1,et1,eu1,ev.,fq1,fr1,fs1,ft2,g03,gr2,gx3,hp2,hu3,hw.,i62,i72,ia1,ib1,ic1,id1,ig1,ih1,ik2,il2,im2,in2,ir3,it.,ji.,jj.,jk.,jl.,jo3,jq.,kg.,kh3,ki3,kj3,kk3,kl3,kn.,lf.,lg.,lh.,li.,lj.,lk.","du1,dv1,dw1,ft.,g0.,gr.,gx.,hm.,hn.,ho.,hp.,hu.,hw3,ir.,it3,ji2,jj2,jk2,jl2,jo.,jq3,kg2,kh2,ki2,kj2,kk.,kl.,kn3,lf3,lg3,lh3,li3,lj3,lk3","du2,dv2,dw2,dx2,es2,et2,eu2,ev2,ft2,gr2,hm1,hn1,ho1,hp2,ik1,il1,im1,in.,ji1,jj1,jk1,jl.,kg.,kh.,ki.,kj.","du.,dv.,dw.,dx.,es1,et1,eu1,ev.,g03,gx3,hu3,hw.,ik2,il2,im2,in2,ir3,it.,ji.,jj.,jk.,jo3,jq.,kh3,ki3,kj3,kk3,kl3,kn.,lf.,lg.,lh.,li.,lj.,lk.","du1,dv1,dw1,ft.,g0.,gr.,gx.,hm.,hn.,ho.,hp.,hu.,hw3,ir.,it3,ji2,jj2,jk2,jl2,jo.,jq3,kg2,kh2,ki2,kj2,kk.,kl.,kn3,lf3,lg3,lh3,li3,lj3,lk3","du2,dv2,dw2,dx2,es2,et2,eu2,ev2,ft2,gr2,hm1,hn1,ho1,hp2,ik1,il1,im1,in.,ji1,jj1,jk1,jl.,kg.,kh.,ki.,kj.","du.,dv.,dw.,dx.,es1,et1,eu1,ev.,g03,gx3,hu3,hw.,ik2,il2,im2,in2,ir3,it.,ji.,jj.,jk.,jo3,jq.,kh3,ki3,kj3,kk3,kl3,kn.,lf.,lg.,lh.,li.,lj.,lk.","du1,dv1,dw1,ft.,g0.,gr.,gx.,hm.,hn.,ho.,hp.,hu.,hw3,ir.,it3,ji2,jj2,jk2,jl2,jo.,jq3,kg2,kh2,ki2,kj2,kk.,kl.,kn3,lf3,lg3,lh3,li3,lj3,lk3","du2,dv2,dw2,dx2,es2,et2,eu2,ev2,ft2,gr2,hm1,hn1,ho1,hp2,ik1,il1,im1,in.,ji1,jj1,jk1,jl.,kg.,kh.,ki.,kj.","du.,dv.,dw.,dx.,es1,et1,eu1,ev.,g03,gx3,hu3,hw.,ik2,il2,im2,in2,ir3,it.,ji.,jj.,jk.,jo3,jq.,kh3,ki3,kj3,kk3,kl3,kn.,lf.,lg.,lh.,li.,lj.,lk.","du1,dv1,dw1,ft.,g0.,gr.,gx.,hm.,hn.,ho.,hp.,hu.,hw3,ir.,it3,ji2,jj2,jk2,jl2,jo.,jq3,kg2,kh2,ki2,kj2,kk.,kl.,kn3,lf3,lg3,lh3,li3,lj3,lk3","du2,dv2,dw2,dx2,es2,et2,eu2,ev2,ft2,gr2,hm1,hn1,ho1,hp2,ik1,il1,im1,in.,ji1,jj1,jk1,jl.,kg.,kh.,ki.,kj.","du.,dv.,dw.,dx.,es1,et1,eu1,ev.,g03,gx3,hu3,hw.,ik2,il2,im2,in2,ir3,it.,ji.,jj.,jk.,jo3,jq.,kh3,ki3,kj3,kk3,kl3,kn.,lf.,lg.,lh.,li.,lj.,lk.","du1,dv1,dw1,ft.,g0.,gr.,gx.,hm.,hn.,ho.,hp.,hu.,hw3,ir.,it3,ji2,jj2,jk2,jl2,jo.,jq3,kg2,kh2,ki2,kj2,kk.,kl.,kn3,lf3,lg3,lh3,li3,lj3,lk3","du2,dv2,dw2,dx2,es2,et2,eu2,ev2,ft2,gr2,hm1,hn1,ho1,hp2,ik1,il1,im1,in.,ji1,jj1,jk1,jl.,kg.,kh.,ki.,kj.","du.,dv.,dw.,dx.,es1,et1,eu1,ev.,g03,gx3,hu3,hw.,ik2,il2,im2,in2,ir3,it.,ji.,jj.,jk.,jo3,jq.,kh3,ki3,kj3,kk3,kl3,kn.,lf.,lg.,lh.,li.,lj.,lk.","du1,dv1,dw1,ft.,g0.,gr.,gx.,hm.,hn.,ho.,hp.,hu.,hw3,ir.,it3,ji2,jj2,jk2,jl2,jo.,jq3,kg2,kh2,ki2,kj2,kk.,kl.,kn3,le1,lf1,lg1,lh1,li3,lj3,lk3","du2,dv2,dw2,dx2,es2,et2,eu2,ev2,ft2,gr2,hm1,hn1,ho1,hp2,ik1,il1,im1,in1,ji1,jj1,jk1,jl1,kg1,kh1,ki1,kj1","7p2,7q2,7r2,7s2,7t1,7u1,7v1,7w1,7x1,7y1,7z1,801,811,821,831,841,8n2,8r1,932,9l2,9p1,a12,a21,a31,aj2,an1,ap0,aq0,ax0,ay0,az2,b01,b11,b21,bh2,bl1,bn0,bp1,bv0,bx2,by1,bz1,c01,cf2,cj1,cl0,cn1,ct0,cv2,cw2,cx1,cy1,d53,dd2,dh1,dt2,dw1,dx.,e23,e33,eb2,ef1,er2,ev.,ez3,f03,f92,fd1,fr.,fs.,ft.,fw3,fx3,g72,gb1,gr.,gt3,gu3,gy.,h52,h91,hp3,hq3,hr3,hv.,hw.,i6.,i7.,ia.,ib.,ic.,id.,ig.,is.,it.,jp.,jq.,km.,kn.,le.,lf.,lg.,lh.,li.,lj.,lk.","6q2,6r2,6s1,6t1,6u1,6v1,6w1,6x1,6y1,6z1,701,711,721,731,741,751,7o2,7q1,7r1,7s1,84.,8m2,8o1,8p1,8q1,92.,93.,9k2,9m1,9n1,9o0,9p0,9y0,9z0,a0.,a1.,a2.,a3.,ai2,am0,an0,ap1,aq1,aw0,ay.,az.,b0.,b1.,b2.,be1,bf1,bg1,bh1,bi1,bk1,bn1,bo1,bv1,bw1,bx1,by3,bz3,c0.,cc1,cd1,ce1,cf1,cg1,ci1,cl1,cm1,ct1,cu1,cv1,cw1,cx3,cy3,d5.,da1,db1,dc1,dd1,de1,dg1,dt1,du1,dv1,dw3,dx3,dy3,e2.,e3.,e81,e91,ea1,eb1,ec1,ee1,er1,es1,et1,eu1,ev1,ew3,ex3,ez.,f0.,f82,fc1,fr1,fs1,ft1,fu3,fv3,fw.,fx.,g62,g81,g91,ga1,gn3,go3,gp3,gq3,gr3,gs3,gu.,h42,h61,h71,h81,hk.,hl.,hm.,hn.,ho.,hp.,hq.,hr.,i22,i32,i4.,i5.,i61,i71,i8.,i9.,ic1,id1,ie.,if.,ig1,ii.,ij.,ik.,il.,im.,in.,j02,j12,j2.,j3.,j41,j51,j6.,j7.,ja1,jb1,jc.,jd.,je1,jf1,jg.,jh.,ji.,jj.,jk.,jl.,jy2,k0.,k1.,k21,k4.,k5.,k81,ka.,kb.,kc1,ke.,kf.,kg.,kh.,ki.,kj.,kw2,ky.,l01,l2.,l61,l8.,la1,lc.","6q.,6r.,6s.,6t.,6u.,6v.,6w.,6x.,6y.,6z.,70.,71.,72.,73.,74.,75.,7o1,7p1,8m1,8n1,9g1,9h1,9i1,9j1,9k1,9l1,9o1,9p1,9y1,9z1,ae1,af1,ag1,ah1,ai1,aj1,ak1,al1,am1,an1,aw1,ax1,bc1,bd1,bi0,bj0,bs0,bt0,bw.,bx.,by.,bz.,ca1,cb1,cg0,ch0,cq0,cr0,cu.,cv.,cw.,cx.,cy.,da.,db.,df1,ds.,dt.,du.,dv.,dw.,dx.,dy.,e8.,e9.,ed1,et.,eu.,ev.,ew.,ex.,f81,f91,fa1,fb1,fr.,fs.,ft.,fu.,fv.,g61,g71,gn1,go1,gp.,gq.,gr.,gs.,gt.,h41,h51,hk1,hl1,i21,i31,i41,i51,i81,i91,ia1,ib1,ie1,if1,j01,j11,jy1,jz1,kw1,kx1","","es.,fq.,go.","6q1,6r1,6s1,6t1,6u1,6v1,6w1,6x1,6y1,6z1,701,711,721,731,741,751,8o0,8p0,8y0,8z0,9g.,9h.,9i.,9j.,9m0,9n0,9w0,9x0,ae.,af.,ag.,ah.,bi1,bj1,bs1,bt1,bw1,bx1,by1,bz1,cg1,ch1,cq1,cr1,cu1,cv1,cw1,cx1,d81,d91,da1,db1,ds1,dt1,du1,dv1,e61,e71,e81,e91,es1,et1,fo.,fp.,gm.,gn.,hk.,hl.,i4.,i5.,i8.,i9.,ia.,ib.,ie.,if.","ae1,af1,ag1,ah1,ay1,az1,b01,b11,e6.,e7.,e8.,e9.,eq.,er.,es.,et.",""]},"Desktop":{"w":36,"h":16,"fps":12,"cat":"Reactive","palette":["#000000","#d87656","#be684d","#0b4539","#378f75","#77c3ab","#efb154"],"base":"....1111111111111111....................1111111111111111....................1100111111110011....................1100111111110011................111111111111111111111111............111111111111111111111111............111111111111111111111111............111111111111111111111111................1111111111111111....................1111111111111111....................1111111111111111....................1111111111111111....................11..11....11..11....................11..11....11..11....................11..11....11..11....................11..11....11..11................","a0":[0,0,24,16],"deltas":["","","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,261,271,2g1,2h1,40.,41.,42.,43.,460,470,4g0,4h0,4k.,4l.,4m.,4n.,5k.,5l.,5m.,5n.,6k.,6l.,6m.,6n.,7n.,801,811,821,831,8k1,8l1,8m1,9k1,9l1,9m1,ak1,al1,am1,c61,c71,ca1,cb1,cc1,cd1,cg1,ch1","7m.,8m.,9m.,am.","","142,242,342,361,380,3g1,3i0,442,461,480,4g1,4i0,502,602,702,7k.,7l.,802,8k2,942,9k2,a42,ak2,b42,bk2,bl1,c42,d42,dk4,e42,ek4,f42,fk4","42,51,61,71,81,91,a1,b1,c1,d1,e1,f1,g1,h1,i1,j1,270,280,2h0,2i0,471,481,4h1,4i1,4k1,5k4,5l4,5m4,5n4,6k4,6l4,6m4,6n4,6o4,7k4,7l4,7m4,7n4,7o4,8k4,8l4,8m4,8n4,8o4,9k4,9l4,9m4,9n4,9o4,ak4,al4,am4,an4,ao4,bk4,bl4,bm4,bn4,c6.,c7.,ca.,cb.,cc.,cd.,cg.,ch.,ck3,cl3,cm3,dl4,dm4,dn4,do4,el4,em4,en4,eo4,fl4,fm4,fn4,fo4","3k1,4k5,4l5,4m5,4n5,4o4,4p4,5k3,5l3,5m3,5n5,5o4,5p4,5q4,6k3,6l3,6m3,6n5,6p4,6q4,6r4,7k3,7l3,7m3,7n5,7p4,7q4,7r4,8k3,8l3,8m5,8p4,8q4,8r4,9k3,9l3,9m5,9p4,9q4,9r4,ak3,al3,am5,ap4,aq4,ar4,bk5,bl5,bo4,bp4,bq4,ck4,cl4,cn3,co3,cp3,dk5,dp4,dq4,dr4,ek5,ep4,eq4,er4,fk5,fp4,fq4,fr4","3k2,4o5,4p5,4q5,4r4,4s4,5k5,5n3,5o3,5p3,5q5,5r4,5s4,5t4,6k5,6n3,6o3,6p3,6q5,6s4,6t4,6u4,7k5,7n3,7o3,7p3,7q5,7s4,7t4,7u4,8m3,8n3,8o3,8p5,8s4,8t4,8u4,9m3,9n3,9o3,9p5,9s4,9t4,9u4,am3,an3,ao3,ap5,as4,at4,au4,bm5,bn5,bo5,br4,bs4,bt4,cm4,cn4,co4,cq3,cr3,cs3,dl5,dm5,dn5,ds4,dt4,du4,en5,es4,et4,eu4,fk4,fn5,fs4,ft4,fu4","3l1,4k2,4r5,4t4,5k2,5l5,5q3,5r5,5u4,6k2,6l5,6q3,6r5,6v4,7k2,7l5,7q3,7r5,7v4,8k5,8p3,8q5,8v4,9k5,9p3,9q5,9v4,ak5,ap3,aq5,av4,bp5,bu4,ck.,cp4,ct3,do5,dv4,ek4,el5,en4,eo5,ev4,fk5,fn4,fo5,fv4","3m1,4l1,4s5,4u4,5l1,5m5,5r3,5s5,5v4,6l1,6m5,6r3,6s5,6w4,7k.,7l.,7m5,7r3,7s5,7w4,8k.,8l5,8q3,8r5,8w4,9k.,9l5,9q3,9r5,9w4,ak.,al5,aq3,ar5,aw4,bk.,bq5,bv4,cl.,cq4,cu3,dp5,dw4,ek5,el4,em5,eo4,ep5,ew4,fk4,fl5,fo4,fp5,fw4","3n1,4m1,4t5,4v4,5m1,5n5,5s3,5t5,5w4,6m1,6n5,6s3,6t5,6x4,7m.,7n5,7s3,7t5,7x4,8l.,8m5,8r3,8s5,8x4,9l.,9m5,9r3,9s5,9x4,al.,am5,ar3,as5,ax4,bl.,br5,bw4,cm.,cr4,cv3,dk.,dq5,dx4,ek.,el5,em4,en5,ep4,eq5,ex4,fk.,fl4,fm5,fp4,fq5,fx4","52,152,252,271,290,2h1,2j0,352,371,390,3h1,3j0,452,512,612,712,812,952,a52,b52,c52,d52,e52,f52","62,162,262,281,2a0,2i1,362,381,3a0,3i1,3k.,3l.,3m.,3n.,402,412,422,431,441,451,4n1,4o.,4u5,4w4,522,5n1,5o5,5t3,5u5,5x4,622,6n1,6o5,6t3,6u5,6y4,722,7k2,7l1,7m1,7n1,7o5,7t3,7u5,7y4,80.,81.,82.,83.,842,852,862,8m.,8n5,8s3,8t5,8y4,962,9m.,9n5,9s3,9t5,9y4,a62,am.,an5,as3,at5,ay4,b62,bm.,bs5,bx4,cn.,cs4,cw3,dl.,dr5,dy4,ek5,el4,em5,en4,eo5,eq4,er5,ey4,fk4,fl5,fm4,fn5,fq4,fr5,fy4","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,14.,172,1k1,24.,272,291,2a1,2j1,2k1,34.,372,391,3b0,3j1,3k0,40.,41.,42.,43.,44.,452,462,472,4a0,4b0,4k0,4l.,4m.,4n.,4p.,4v5,4x4,50.,51.,52.,53.,54.,552,562,572,5k1,5l.,5m.,5n.,5o.,5p5,5u3,5v5,5y4,60.,61.,62.,63.,64.,652,662,672,6h2,6i2,6j2,6l.,6m.,6n.,6o.,6p5,6u3,6v5,6z4,70.,71.,72.,73.,74.,752,762,772,7k1,7n.,7o.,7p5,7u3,7v5,7z4,84.,872,8k1,8l1,8m1,8n.,8o5,8t3,8u5,8z4,94.,972,9k1,9l1,9m1,9n.,9o5,9t3,9u5,9z4,a4.,a72,ak1,al1,am1,an2,ao2,at3,au5,az4,b4.,b72,bh2,bi2,bj2,bk2,bl2,bm2,bn2,bo2,bt5,by4,c4.,c62,c72,ca1,cb1,cc1,cd1,cg1,ch1,ck1,cl2,cm2,cn2,co2,ct4,cx3,d4.,d62,d8.,da1,de.,dg1,di.,dk1,dl2,dm2,dn2,do2,ds5,dz4,e62,ea1,eg1,ek1,el5,em4,en5,eo4,ep5,er4,es5,ez4,fk5,fl4,fm5,fn4,fo5,fr4,fs5,fz4","6h1,6i1,6j1,6k1,7l.,7m.,8l2,8m2,8n2,9i2,9j2,9k2,9l2,9m2,9n2,ao5,bh1,bi1,bj1,bk1,bl1,bm1,bo5,cl1,cm1,cn.,co.,dh1,di1,dl1,dm1,dn5,do5,ei2,ej2,ek2","","6l2,6m2,6n2,6r6,7l2,7m2,7n2,an.,bn.,di2,ei1,el1,em1","","6l.,6m.,6n.,6s6,7i2,7j2,7k2,7l.,7m.,7n.,8l1,8m1,8n.,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","6t6,7i1,7j1,7k1,8l2,8m2,8n2,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","5r6,5s6,5t6,6l2,6m2,6n2,6r3,6s3,6t3,7l2,7m2,7n2,7r6,an.,bn.,di2,ei1,el1,em1","","6l.,6m.,6n.,7i2,7j2,7k2,7l.,7m.,7n.,7s6,8l1,8m1,8n.,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","5r3,5s3,5t3,6r6,6s6,7i1,7j1,7k1,7r3,7s3,8l2,8m2,8n2,8q6,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","6l2,6m2,6n2,7l2,7m2,7n2,8r6,an.,bn.,di2,ei1,el1,em1","","6l.,6m.,6n.,7i2,7j2,7k2,7l.,7m.,7n.,8l1,8m1,8n.,8s6,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","5r6,5s6,6r3,6s3,7i1,7j1,7k1,7r6,7s6,7t6,8l2,8m2,8n2,8q3,8r3,8s3,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","5r3,5s3,6l2,6m2,6n2,6r6,6s6,6t6,7l2,7m2,7n2,7r3,7s3,7t3,8q6,an.,bn.,di2,ei1,el1,em1","","5r6,5s6,5t6,6l.,6m.,6n.,6r3,6s3,6t3,7i2,7j2,7k2,7l.,7m.,7n.,7r6,7s6,8l1,8m1,8n.,8q3,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","5r3,5s3,5t3,6r6,6s6,7i1,7j1,7k1,7r3,7s3,8l2,8m2,8n2,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","6l2,6m2,6n2,6t6,7l2,7m2,7n2,an.,bn.,di2,ei1,el1,em1","","5r6,5s6,5t6,6l.,6m.,6n.,6r3,6s3,6t3,7i2,7j2,7k2,7l.,7m.,7n.,7r6,8l1,8m1,8n.,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","7i1,7j1,7k1,7s6,8l2,8m2,8n2,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","5r3,5s3,5t3,6l2,6m2,6n2,6r6,6s6,7l2,7m2,7n2,7r3,7s3,8q6,an.,bn.,di2,ei1,el1,em1","","6l.,6m.,6n.,7i2,7j2,7k2,7l.,7m.,7n.,8l1,8m1,8n.,8r6,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","7i1,7j1,7k1,8l2,8m2,8n2,8s6,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","5r6,5s6,6l2,6m2,6n2,6r3,6s3,7l2,7m2,7n2,7r6,7s6,7t6,8q3,8r3,8s3,an.,bn.,di2,ei1,el1,em1","","5r3,5s3,6l.,6m.,6n.,6r6,6s6,6t6,7i2,7j2,7k2,7l.,7m.,7n.,7r3,7s3,7t3,8l1,8m1,8n.,8q6,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","5r6,5s6,5t6,6r3,6s3,6t3,7i1,7j1,7k1,7r6,7s6,8l2,8m2,8n2,8q3,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","5r3,5s3,5t3,6l2,6m2,6n2,6r6,6s6,7l2,7m2,7n2,7r3,7s3,an.,bn.,di2,ei1,el1,em1","","6l.,6m.,6n.,6t6,7i2,7j2,7k2,7l.,7m.,7n.,8l1,8m1,8n.,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","5r6,5s6,5t6,6r3,6s3,6t3,7i1,7j1,7k1,7r6,8l2,8m2,8n2,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","6l2,6m2,6n2,7l2,7m2,7n2,7s6,an.,bn.,di2,ei1,el1,em1","","5r3,5s3,5t3,6l.,6m.,6n.,6r6,6s6,7i2,7j2,7k2,7l.,7m.,7n.,7r3,7s3,8l1,8m1,8n.,8q6,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","7i1,7j1,7k1,8l2,8m2,8n2,8r6,9i2,9j2,9k2,9l2,9m2,9n2,ci1,cj1,ck1,cl1,cm1,cn.,di1,dl1,dm1,dn5,ei2,ej2,ek2,em4,en5","","6l2,6m2,6n2,7l2,7m2,7n2,8s6,an.,bn.,di2,ei1,el1,em1","","5r6,5s6,6l.,6m.,6n.,6r3,6s3,7i2,7j2,7k2,7l.,7m.,7n.,7r6,7s6,7t6,8l1,8m1,8n.,8q3,8r3,8s3,9i1,9j1,9k1,9l1,9m1,9n.,an2,bn2,ci2,cj2,ck2,cl2,cm2,cn2,di.,dl2,dm2,dn2,ej1,ek1,el5,em2,en2","","42,52,62,71,81,91,a1,b1,c1,d1,e1,f1,g1,h1,i1,j1,142,171,1k.,242,271,290,2a0,2j0,2k.,342,371,390,3b1,3j0,3k.,402,412,422,431,441,451,461,471,4a1,4b1,4k.,4p5,4v4,4x.,502,512,522,531,541,551,561,571,5k.,5o5,5p3,5r3,5s3,5u5,5v4,5y.,602,612,622,631,641,651,661,671,6k2,6l1,6m1,6n1,6o5,6p3,6u5,6v4,6z.,702,712,722,731,741,751,761,771,7i1,7j1,7l1,7m1,7n1,7o5,7p3,7r3,7s3,7t3,7u5,7v4,7z.,842,871,8k2,8n5,8o3,8t5,8u4,8z.,942,971,9k2,9n5,9o3,9t5,9u4,9z.,a42,a71,ak.,al.,am.,an5,ao3,at5,au4,az.,b42,b71,bk.,bl.,bm.,bn5,bt4,by.,c42,c6.,c7.,ca.,cb.,cc.,cd.,cg.,ch.,ci1,cj1,ck.,cl.,cm.,cn.,co4,ct3,cx.,d42,d6.,d81,da.,de1,dg.,dh.,di1,dk.,dl.,dm5,dn5,ds4,dz.,e6.,ea.,eg.,ek5,el4,em5,en4,eo5,ep4,er5,es4,ez.,fk4,fl5,fm4,fn5,fo4,fr5,fs4,fz.","","51,61,151,161,251,261,270,280,291,2a1,2h0,2i0,2j1,351,361,370,380,391,3a1,3h0,3i0,3j1,3k2,3l1,3m1,3n1,40.,41.,42.,43.,442,4k2,4l1,4m1,4n5,4o5,4u4,4w.,511,521,5k2,5l1,5m1,5n5,5o3,5t5,5u4,5x.,611,621,6n5,6o3,6t5,6u4,6y.,711,721,7k.,7l.,7m.,7n5,7o3,7t5,7u4,7y.,802,811,821,831,841,851,861,8k.,8l.,8m5,8n3,8s5,8t4,8y.,951,961,9k.,9l.,9m5,9n3,9s5,9t4,9y.,a51,a61,am5,an3,as5,at4,ay.,b51,b61,bm5,bs4,bx.,c51,cn4,cs3,cw.,d51,dl5,dr4,dy.,e51,ek.,el5,em4,en5,eo4,eq5,er4,ey.,f51,fk.,fl4,fm5,fn4,fq5,fr4,fy.","3n.,4m5,4t4,4v.,5m5,5n3,5s5,5t4,5w.,6m5,6n3,6s5,6t4,6x.,7m5,7n3,7s5,7t4,7x.,8l5,8m3,8r5,8s4,8x.,9l5,9m3,9r5,9s4,9x.,al5,am3,ar5,as4,ax.,bl5,br4,bw.,cm4,cr3,cv.,dk5,dq4,dx.,ek5,el4,em5,en4,ep5,eq4,ex.,fk4,fl5,fm4,fp5,fq4,fx.","3m.,4l5,4s4,4u.,5l5,5m3,5r5,5s4,5v.,6l5,6m3,6r5,6s4,6w.,7k2,7l5,7m3,7r5,7s4,7w.,8k5,8l3,8q5,8r4,8w.,9k5,9l3,9q5,9r4,9w.,ak5,al3,aq5,ar4,aw.,bk5,bq4,bv.,cl4,cq3,cu.,dp4,dw.,ek4,el5,em4,eo5,ep4,ew.,fk5,fl4,fo5,fp4,fw.","3l.,4k5,4r4,4t.,5k5,5l3,5q5,5r4,5u.,6k5,6l3,6q5,6r4,6v.,7k5,7l3,7q5,7r4,7v.,8k3,8p5,8q4,8v.,9k3,9p5,9q4,9v.,ak3,ap5,aq4,av.,bp4,bu.,ck4,cp3,ct.,do4,dv.,ek5,el4,en5,eo4,ev.,fk4,fn5,fo4,fv.","3k1,4o4,4p4,4q.,4r.,4s.,5k3,5n5,5o4,5p4,5q4,5r.,5s.,5t.,6k3,6n5,6o4,6p4,6q4,6s.,6t.,6u.,7k3,7n5,7o4,7p4,7q4,7s.,7t.,7u.,8m5,8n4,8o4,8p4,8s.,8t.,8u.,9m5,9n4,9o4,9p4,9s.,9t.,9u.,am5,an4,ao4,ap4,as.,at.,au.,bm4,bn4,bo4,br.,bs.,bt.,cm3,cn3,co3,cq.,cr.,cs.,dl4,dm4,dn4,ds.,dt.,du.,en4,es.,et.,eu.,fk5,fn4,fs.,ft.,fu.","3k.,4k1,4l.,4m.,4n.,4o.,4p.,5k4,5l4,5m4,5n4,5o.,5p.,5q.,6k4,6l4,6m4,6n4,6p.,6q.,6r.,7k4,7l4,7m4,7n4,7p.,7q.,7r.,8k4,8l4,8m4,8p.,8q.,8r.,9k4,9l4,9m4,9p.,9q.,9r.,ak4,al4,am4,ap.,aq.,ar.,bk4,bl4,bo.,bp.,bq.,ck3,cl3,cn.,co.,cp.,dk4,dp.,dq.,dr.,ek4,ep.,eq.,er.,fk4,fp.,fq.,fr.","260,281,2g0,2i1,360,381,3g0,3i1,4k.,5k2,5l1,5m1,5n.,6k2,6l1,6m1,6n.,6o.,7k2,7l1,7m1,7n.,7o.,8k2,8l1,8m1,8n.,8o.,9k.,9l.,9m.,9n.,9o.,ak.,al.,am.,an.,ao.,bk.,bl.,bm.,bn.,ck.,cl.,cm.,dl.,dm.,dn.,do.,el.,em.,en.,eo.,fl.,fm.,fn.,fo.","41,141,241,341,401,411,421,431,441,4k1,4l1,4m1,4n1,501,5k1,5n1,601,6k1,6n1,701,7k1,7n1,80.,81.,82.,83.,8k.,8l.,8m.,941,a41,b41,c41,d41,dk.,e41,ek.,f41,fk.","",""]},"Waving":{"w":24,"h":21,"fps":12,"cat":"Core","palette":["#141413","#be684d","#d97757"],"base":"............................................................................................................................2222222222222222........2222222222222222........2200222222220022........2200222222220022....222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222....2222222222222222........2222222222222222........2222222222222222........2222222222222222........22..22....22..22........22..22....22..22........22..22....22..22........22..22....22..22....","a0":[0,5,24,16],"deltas":["","","","3g.,3h.,3i.,3j.,3k.,3l.,3m.,3n.,3o.,3p.,3q.,3r.,3s.,3t.,3u.,3v.,44.,45.,46.,47.,48.,49.,4a.,4b.,4c.,4d.,4e.,4f.,4g.,4h.,4i.,4j.,4u2,4v2,542,552,5i2,5j2,5s2,5t2,60.,61.,62.,63.,6k.,6l.,6m.,6n.,6o.,6p.,6q.,6r.,78.,79.,7a.,7b.,7c.,7d.,7e.,7f.,7w.,7x.,7y.,7z.,80.,81.,82.,83.,860,870,8g0,8h0,8k.,8l.,8m.,8n.,8o2,8p2,8q2,8r2,8u0,8v0,940,950,982,992,9a2,9b2,9c2,9d2,9e2,9f2,9w2,9x2,9y2,9z2,a02,a12,a22,a32,ak2,al2,am2,an2,ao2,ap2,aq2,ar2,b82,b92,ba2,bb2,bi2,bj2,bm2,bn2,bo2,bp2,bs2,bt2,c62,c72,ca2,cb2,cc2,cd2,cg2,ch2,cs1,ct1,cw1,cx1,d21,d31,d61,d71","i2,j2,k2,l2,162,172,182,192,1a2,1u1,1v1,1w1,1x2,1y2,2c2,2d2,2e2,2f2,2g2,2h2,2i2,2j2,2k1,2l2,2m2,2u2,2v2,2w2,2x2,2y2,2z2,302,312,322,332,342,352,362,372,381,392,3a2,3b2,3g2,3h2,3i2,3j2,3k2,3l2,3m2,3n2,3o2,3p2,3q2,3r2,3s0,3t0,3u2,3v2,3w1,3x2,3y2,3z2,442,452,460,470,482,492,4a2,4b2,4c2,4d2,4e2,4f2,4g0,4h0,4i2,4j2,4k1,4l2,4m2,4n2,4u0,4v0,581,592,5a2,5b2,6o2,6p2,6q2,6r2,7c2,7d2,7e2,7f2,802,812,822,832,862,872,8g2,8h2,8u2,8v2,942,952,98.,99.,9a.,9b.,9c.,9d.,9e.,9f.,9w.,9x.,9y.,9z.,a0.,a1.,a2.,a3.,ag.,ah.,ak.,al.,am.,an.,ao.,ap.,aq.,ar.,au.,av.,b0.,b1.,b4.,b5.,b8.,b9.,ba.,bb.,bi.,bj.,bm.,bn.,bo.,bp.,bs.,bt.,c6.,c7.,ca.,cb.,cc.,cd.,cg.,ch.,cs2,ct2,cw2,cx2,d22,d32,d62,d72","i.,j.,k.,l.,142,152,18.,19.,1a.,1s2,1t2,1u2,1v2,1w.,1x.,1y.,2c.,2d.,2e.,2f.,2g1,2h1,2i1,2j1,2k.,2l.,2m.,2u.,2v.,2w.,2x.,2y.,2z.,38.,39.,3a.,3b.,3s2,3t2,3w.,3x.,3y.,3z.,462,472,4k.,4l.,4m.,4n.,540,550,58.,59.,5a.,5b.,5i0,5j0,602,612,622,632,8o.,8p.,8q.,8r.,ag2,ah2,au2,av2,b02,b12,b42,b52","132,17.,1r2,1v.,2f1,2j.,60.,61.,62.,63.,8o2,8p2,8q2,8r2","13.,172,1r.,1v2,2f.,2j1","132,17.,1r2,1v.,2f1,2j.","13.,172,1r.,1v2,2f.,2j1","132,17.,1r2,1v.,2f1,2j.","13.,172,1r.,1v2,2f.,2j1","132,17.,1r2,1v.,2f1,2j.","13.,172,1r.,1v2,2f.,2j1","132,17.,1r2,1v.,2f1,2j.","13.,14.,15.,172,182,192,1r.,1s.,1t.,1v2,1w2,1x2,1y2,2f.,2g.,2h.,2j1,2k1,2l2,2m2,381,392,3a2,3w1,3x2,3y2,3z2,4k1,4l2,4m2,4n2,581,592,5a2,5b2,5w1,5x2,5y2,5z2,6o.,6p.,6q.,6r.,9c2,9d2,9e2,9f2"]},"JumpingHappy":{"w":24,"h":30,"fps":12,"cat":"Core","palette":["#141413","#d97757","#be684d"],"base":"....................................................................................................................................................................................................................................................................................................................................................1111111111111111........1111111111111111........1100111111110011........1100111111110011....111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111....1111111111111111........1111111111111111........1111111111111111........1111111111111111........11..11....11..11........11..11....11..11........11..11....11..11........11..11....11..11....","a0":[0,14,24,16],"deltas":["","","","9g.,9h.,9i.,9j.,9k.,9l.,9m.,9n.,9o.,9p.,9q.,9r.,9s.,9t.,9u.,9v.,a4.,a5.,a6.,a7.,a8.,a9.,aa.,ab.,ac.,ad.,ae.,af.,ag.,ah.,ai.,aj.,au1,av1,b41,b51,bi1,bj1,bs1,bt1,c0.,c1.,c2.,c3.,ck.,cl.,cm.,cn.,co.,cp.,cq.,cr.,d8.,d9.,da.,db.,dc.,dd.,de.,df.,dw.,dx.,dy.,dz.,e0.,e1.,e2.,e3.,e60,e70,eg0,eh0,ek.,el.,em.,en.,eo1,ep1,eq1,er1,eu0,ev0,f40,f50,f81,f91,fa1,fb1,fc1,fd1,fe1,ff1,fw1,fx1,fy1,fz1,g01,g11,g21,g31,gk1,gl1,gm1,gn1,go1,gp1,gq1,gr1,h81,h91,ha1,hb1,hi1,hj1,hm1,hn1,ho1,hp1,hs1,ht1,i61,i71,ia1,ib1,ic1,id1,ig1,ih1,is2,it2,iw2,ix2,j22,j32,j62,j72","421,431,441,451,4i1,4j1,4k1,4l1,4q1,4r1,4s1,4t1,561,571,581,591,5e1,5f1,5g1,5h1,5i1,5j1,5k1,5l1,5m1,5n1,5o1,5p1,5q1,5r1,5s1,5t1,5u1,5v1,5w1,5x1,621,631,641,651,661,671,681,691,6a1,6b1,6c1,6d1,6e1,6f1,6g1,6h1,6i1,6j1,6k1,6l1,6s1,6t1,6u0,6v0,6w1,6x1,6y1,6z1,701,711,721,731,740,750,761,771,7g1,7h1,7i0,7j0,7k1,7l1,7m1,7n1,7o1,7p1,7q1,7r1,7s0,7t0,7u1,7v1,841,851,860,870,881,891,8a1,8b1,8c1,8d1,8e1,8f1,8g0,8h0,8i1,8j1,8s1,8t1,8u0,8v0,8w1,8x1,8y1,8z1,901,911,921,931,940,950,961,971,9g1,9h1,9i1,9j1,9k1,9l1,9m1,9n1,9o1,9p1,9q1,9r1,9s1,9t1,9u1,9v1,a41,a51,a61,a71,a81,a91,aa1,ab1,ac1,ad1,ae1,af1,ag1,ah1,ai1,aj1,e61,e71,eg1,eh1,eo.,ep.,eq.,er.,eu.,ev.,ey.,ez.,f0.,f1.,f4.,f5.,f8.,f9.,fa.,fb.,fc.,fd.,fe.,ff.,fi.,fj.,fm.,fn.,fo.,fp.,fs.,ft.,fw.,fx.,fy.,fz.,g0.,g1.,g2.,g3.,g6.,g7.,ga.,gb.,gc.,gd.,gg.,gh.,gk.,gl.,gm.,gn.,go.,gp.,gq.,gr.,gu.,gv.,gy.,gz.,h0.,h1.,h4.,h5.,h8.,h9.,ha.,hb.,hi.,hj.,hm.,hn.,ho.,hp.,hs.,ht.,i4.,i5.,i6.,i7.,i8.,i9.,ia.,ib.,ic.,id.,ie.,if.,ig.,ih.,ii.,ij.,is.,it.,iw.,ix.,j2.,j3.,j6.,j7.,jg.,jh.,jk.,jl.,jq.,jr.,ju.,jv.","t1,u1,v1,w1,131,141,151,161,1h1,1i1,1j1,1k1,1r1,1s1,1t1,1u1,251,261,271,281,2f1,2g1,2h1,2i1,2t1,2u1,2v1,2w1,331,341,351,361,3g1,3h1,3i1,3j1,3k1,3l1,3m1,3n1,3o1,3p1,3q1,3r1,3s1,3t1,3u1,3v1,42.,43.,461,471,481,491,4a1,4b1,4c1,4d1,4e1,4f1,4g1,4h1,4k.,4l.,4q.,4r.,4u0,4v0,4w1,4x1,4y1,4z1,501,511,521,531,540,550,58.,59.,5e.,5f.,5i0,5j0,5s0,5t0,5w.,5x.,62.,63.,6k.,6l.,6u1,6v1,741,751,7i1,7j1,7s1,7t1,861,871,8g1,8h1,8u1,8v1,941,951,bi.,bj.,bm.,bn.,bo.,bp.,bs.,bt.,c6.,c7.,ca.,cb.,cc.,cd.,cg.,ch.,cu.,cv.,cy.,cz.,d0.,d1.,d4.,d5.,di.,dj.,dm.,dn.,do.,dp.,ds.,dt.,e4.,e5.,e6.,e7.,e8.,e9.,ea.,eb.,ec.,ed.,ee.,ef.,eg.,eh.,ei.,ej.,es.,et.,ew.,ex.,f2.,f3.,f6.,f7.,fg.,fh.,fk.,fl.,fq.,fr.,fu.,fv.,g4.,g5.,g8.,g9.,ge.,gf.,gi.,gj.,gs.,gt.,gw.,gx.,h2.,h3.,h6.,h7.,hg.,hh.,hk.,hl.,hq.,hr.,hu.,hv.","61,71,81,91,e1,f1,g1,h1,t.,x1,121,16.,1h.,1l1,1q1,1u.,25.,291,2e1,2i.,2s1,2x1,2y1,2z1,301,311,321,371,470,480,4f0,4g0,4v1,4x0,520,541,5i1,5j1,5s1,5t1,au.,av.,ay.,az.,b0.,b1.,b4.,b5.,dg.,dh.,dk.,dl.,dq.,dr.,du.,dv.","51,9.,e.,i1,t1,x.,12.,161,1h1,1l.,1q.,1u1,251,29.,2e.,2i1","5.,91,e1,i.,t.,x1,121,16.,1h.,1l1,1q1,1u.,25.,291,2e1,2i.","6.,7.,8.,9.,e.,f.,g.,h.,t1,x.,12.,161,1h1,1l.,1q.,1u1,251,29.,2e.,2i1,2s.,2x.,2y.,2z.,30.,31.,32.,37.,471,481,4f1,4g1,4u1,4v0,4w0,4x1,521,530,540,551,5i0,5l0,5q0,5t0,au1,av1,ay1,az1,b01,b11,b41,b51,dg1,dh1,dk1,dl1,dq1,dr1,du1,dv1","4u0,4w1,531,550,5j0,5l1,5q1,5s0","t.,u.,v.,w.,13.,14.,15.,16.,1h.,1i.,1j.,1k.,1r.,1s.,1t.,1u.,25.,26.,27.,28.,2f.,2g.,2h.,2i.,2t.,2u.,2v.,2w.,33.,34.,35.,36.,3f1,3j.,3k.,3l.,3m.,3n.,3o.,3p.,3q.,3r.,3s.,3w1,431,47.,48.,49.,4a.,4b.,4c.,4d.,4e.,4f.,4g.,4k1,4r1,4u1,4v.,4w.,4x.,4y.,4z.,50.,51.,52.,53.,54.,551,581,5f1,5i1,5j1,5s1,5t1,5w1,6u0,6v0,740,750,7i0,7j0,7s0,7t0,bi1,bj1,bm1,bn1,bo1,bp1,bs1,bt1,c61,c71,ca1,cb1,cc1,cd1,cg1,ch1,cu1,cv1,cy1,cz1,d01,d11,d41,d51,e41,e51,e81,e91,ee1,ef1,ei1,ej1,es1,et1,ew1,ex1,f21,f31,f61,f71,fg1,fh1,fk1,fl1,fq1,fr1,fu1,fv1","3f.,3g.,3h.,3i.,3t.,3u.,3v.,3w.,43.,44.,45.,46.,4h.,4i.,4j.,4k.,4r.,4s.,4t.,4u.,55.,56.,57.,58.,5f.,5g.,5h.,5i.,5j.,5k.,5l.,5m.,5n.,5o.,5p.,5q.,5r.,5s.,5t.,5u.,5v.,5w.,64.,65.,66.,67.,68.,69.,6a.,6b.,6c.,6d.,6e.,6f.,6g.,6h.,6i.,6j.,6s.,6t.,6u.,6v.,6w.,6x.,6y.,6z.,70.,71.,72.,73.,74.,75.,76.,77.,7i1,7j1,7s1,7t1,7v.,8u0,8v0,940,950,9i0,9j0,9s0,9t0,a60,a70,ag0,ah0,ao1,ap1,aq1,ar1,au0,av0,b40,b50,b81,b91,ba1,bb1,bc1,bd1,be1,bf1,bi0,bj0,bs0,bt0,bw1,bx1,by1,bz1,c01,c11,c21,c31,ck1,cl1,cm1,cn1,co1,cp1,cq1,cr1,d81,d91,da1,db1,dc1,dd1,de1,df1,di1,dj1,dm1,dn1,do1,dp1,ds1,dt1,dw1,dx1,dy1,dz1,e11,e21,e31,e61,e71,ea1,eb1,ec1,ed1,eg1,eh1,ek1,el1,em1,eq1,er1,eu1,ev1,ey1,ez1,f01,f11,f41,f51,f81,f91,fi1,fj1,fm1,fn1,fo1,fp1,fs1,ft1,g41,g51,g61,g71,g81,g91,ga1,gb1,gc1,gd1,ge1,gf1,gg1,gh1,gi1,gj1,gs1,gt1,gu1,gv1,gw1,gx1,gy1,gz1,h01,h11,h21,h31,h41,h51,h61,h71,hf1,hg1,hh1,hj1,hk1,hl1,hm1,hq1,hr1,hs1,hu1,hv1,hw1,i31,i41,i71,i81,if1,ig1,ij1,ik1,ir1,is1,it1,iv1,iw1,ix1,j21,j31,j41,j61,j71,j81,jg1,jh1,jk1,jl1,jq1,jr1,ju1,jv1","7g.,7h.,7i.,7j.,7k.,7l.,7m.,7n.,7o.,7p.,7q.,7r.,7s.,7t.,7u.,84.,85.,86.,87.,88.,89.,8a.,8b.,8c.,8d.,8e.,8f.,8g.,8h.,8i.,8j.,8s.,8t.,8u.,8v.,8w.,8x.,8y.,8z.,90.,91.,92.,93.,94.,95.,96.,97.,9g.,9h.,9i.,9j.,9k.,9l.,9m.,9n.,9o.,9p.,9q.,9r.,9s.,9t.,9u.,9v.,a61,a71,ag1,ah1,ao.,ap.,aq.,ar.,au1,av1,b41,b51,b8.,b9.,ba.,bb.,bc.,bd.,be.,bf.,bw.,bx.,by.,bz.,c0.,c1.,c2.,c3.,c60,c70,cg0,ch0,ck.,cl.,cm.,cn.,co.,cp.,cq.,cr.,cu0,cv0,d40,d50,d8.,d9.,da.,db.,dc.,dd.,de.,df.,dw.,dx.,dy.,dz.,e01,en1,eo1,ep1,fa1,fb1,fc1,fd1,fe1,ff1,fw1,fx1,fy1,fz1,g01,g11,g21,g31,gk1,gl1,gm1,gn1,hi1,hn1,ho1,hp1,ht1,i91,ia1,ib1,ic1,id1,ie1","8s1,8t1,8u1,8v1,8w1,8x1,8y1,8z1,901,911,921,931,941,951,961,971,9g1,9h1,9i1,9j1,9k1,9l1,9m1,9n1,9o1,9p1,9q1,9r1,9s1,9t1,9u1,9v1,a60,a70,ag0,ah0,au0,av0,b40,b50,bi1,bj1,bs1,bt1,c61,c71,cg1,ch1,cu1,cv1,d41,d51,gu.,gv.,gy.,gz.,h0.,h1.,h4.,h5.,hf.,hi.,hj.,hm.,hn.,ho.,hp.,hs.,ht.,hw.,i3.,i51,i7.,ia.,ib.,ic.,id.,ig.,ii1,ik.,ir.,iv.,j4.,j8.","8s.,8t.,8u.,8v.,8w.,8x.,8y.,8z.,90.,91.,92.,93.,94.,95.,96.,97.,a61,a71,ag1,ah1,bi0,bj0,bs0,bt0,c01,c11,c21,c31,ck1,cl1,cm1,cn1,co1,cp1,cq1,cr1,d81,d91,da1,db1,dc1,dd1,de1,df1,dw1,dx1,dy1,dz1,eo.,ep.,eq.,er.,f8.,f9.,fa.,fb.,fc.,fd.,fe.,ff.,fw.,fx.,fy.,fz.,g0.,g1.,g2.,g3.,gk.,gl.,gm.,gn.,gu1,gv1,gy1,gz1,h01,h11,h41,h51","","","",""]},"DancingHappy":{"w":24,"h":17,"fps":12,"cat":"Core","palette":["#141413","#be684d","#d97757"],"base":"............................2222222222222222........2222222222222222........2200222222220022........2200222222220022....222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222....2222222222222222........2222222222222222........2222222222222222........2222222222222222........22..22....22..22........22..22....22..22........22..22....22..22........22..22....22..22....","a0":[0,1,24,16],"deltas":["","","","","","","s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,262,272,2g2,2h2,2u2,2v2,342,352,3c.,3d.,3e.,3f.,3i0,3j0,3k0,3r0,3s0,3t0,3w.,3x.,3y.,3z.,602,612,622,632,6k2,6l2,6m2,6n2,8u2,8v2,8y2,8z2,902,912,942,952","41,51,61,72,82,92,a2,b2,c2,d2,e2,f2,g2,h2,i2,j2,s1,t1,u1,v2,w2,x2,y2,z2,102,112,122,132,142,152,162,172,1g1,1h1,1i1,1l0,1m0,1t0,1u0,241,251,261,290,2a0,2h0,2i0,2o1,2p1,2q1,2r2,382,392,3a2,3c1,3d1,3e1,3f2,3i2,3j2,3k2,3r2,3s2,3t2,3w2,3x2,3y2,401,411,421,4n.,4o1,4p1,4q1,5b.,5c.,5d.,5e.,5f.,5g1,5h1,5i1,5w.,5x.,5y.,5z.,60.,61.,62.,63.,641,651,661,6k.,6l.,6m.,6n.,6s1,6t1,6u1,7g1,7h1,7i1,841,851,861,8s1,8t1,8u.,8v.,8w.,8z.,90.,93.,94.,95.,9g1,9h1,9i1,9k.,9m2,9p2,9r.,9t2,a4.,a51,a61,a8.,aa2,ad2,af.,ah2,aj.,as.,at.,aw.,ay2,b12,b3.,b6.,b7.","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,1l2,1m2,1t2,1u2,2o.,2p.,2q.,2r.,2s1,2t1,2u1,2x0,2y0,350,360,38.,39.,3a.,5c1,5d1,5e1,5f2,5g2,5h2,5i2,5w2,5x2,5y2,8s.,8u1,952,97.,9g.,9v.,at1,au1,b52,b62","s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,292,2a2,2h2,2i2,3c.,3d.,3e.,3f.,3g1,3h1,3i1,3l0,3m0,3t0,3u0,3w.,3x.,3y.,601,611,621,632,642,652,662,6k2,6l2,6m2,8s1,8v2,8w2,8z2,902,932,942,972,9g1,9i.,9k2,9m.,9p.,9r2,9t.,9v2,a41,a82,af2,aj2","","c2,d2,e2,f2,g2,h2,i2,j2,s1,t1,u1,v2,w2,x2,y2,z2,102,112,122,132,142,152,162,172,1t0,1u0,290,2a0,2h0,2i0,2k2,2l2,2m2,352,362,382,392,3a2,3l2,3m2,3t2,3u2,3w2,3x2,3y2,40.,41.,42.,43.,441,451,461,58.,59.,5a.,5w.,5x.,5y.,6k.,6l.,6m.,6o1,6p1,6q1,6r2,6s2,6t2,6u2,8s.,8v.,8w.,8z.,90.,93.,94.,95.,982,9g.,9i1,9k.,9m2,9p2,9r.,9u.,9w2,a4.,a8.,af.,ah.,ai.,ak2,b5.,b6.","","c.,d.,e.,f.,g.,h.,i.,j.,s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,1t2,1u2,292,2a2,2h2,2i2,2k.,2l.,2m.,350,360,38.,39.,3a.,3l0,3m0,3t0,3u0,3w.,3x.,3y.,401,411,421,432,442,452,462,582,592,5a2,5w2,5x2,5y2,6k2,6l2,6m2,6o.,6p.,6q.,6r.,6s1,6t1,6u1,8s1,8v2,8w2,8z2,902,932,942,952,98.,9g1,9i.,9k2,9m.,9p.,9r2,9u2,9w.,a41,a82,af2,ah2,ai2,ak.,b52,b62","","41,51,61,72,82,92,a2,b2,c2,d2,e2,s1,t1,u1,v2,w2,x2,y2,z2,102,112,122,132,142,152,162,172,1l0,1m0,201,211,221,232,242,252,262,290,2a0,2h0,2i0,2o1,2p1,2q1,2r2,2s2,2t2,2u2,2x2,2y2,3c1,3d1,3e1,3f2,3g2,3h2,3i2,3l2,3m2,3t2,3u2,4k.,4l.,4m.,4o.,4p.,4q.,4r.,4s1,4t1,5c.,5d.,5e.,5f.,5g1,5h1,60.,61.,62.,63.,641,651,6u2,782,792,7a2,7f1,7h2,7i2,831,852,862,8q1,8r1,8t.,8u.,8v.,8w.,8z.,90.,93.,94.,97.,9e1,9f1,9g.,9h.,9k.,9m2,9p2,9r.,9t2,9v.,a21,a31,a4.,a5.,a6.,a8.,af.,aj.,at.,au.","","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,1l2,1m2,20.,21.,22.,23.,241,251,261,292,2a2,2h2,2i2,2o.,2p.,2q.,2r.,2s1,2t1,2u1,2x0,2y0,3c.,3d.,3e.,3f.,3g1,3h1,3i1,3l0,3m0,3t0,3u0,4k2,4l2,4m2,4o1,4p1,4q1,4r2,4s2,4t2,5c1,5d1,5e1,5f2,5g2,5h2,601,611,621,632,642,652,6u1,78.,79.,7a.,7f.,7h1,7i1,83.,851,861,8q.,8r.,8t1,8u1,8v2,8w2,8z2,902,932,942,972,9e.,9f.,9g1,9h1,9k2,9m.,9p.,9r2,9t.,9v2,a2.,a3.,a41,a51,a61,a82,af2,aj2,at1,au1","","41,51,61,72,82,92,a2,b2,c2,d2,e2,f2,g2,h2,i2,j2,s1,t1,u1,v2,w2,x2,y2,z2,102,112,122,132,142,152,162,172,1l0,1m0,1t0,1u0,290,2a0,2h0,2i0,2o1,2p1,2q1,2r2,2s2,2t2,2u2,2x2,2y2,352,362,382,392,3a2,3c1,3d1,3e1,3f2,3g2,3h2,3i2,3l2,3m2,3t2,3u2,3w2,3x2,3y2,5c.,5d.,5e.,5f.,5g1,5h1,5i1,5w.,5x.,5y.,60.,61.,62.,63.,641,651,661,6k.,6l.,6m.,8u.,8v.,8w.,8z.,90.,93.,94.,95.,9i1,9k.,9m2,9p2,9r.,9t2,a4.,a8.,af.,aj.,at.,au.,b5.,b6.","","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,1g2,1h2,1i2,1l2,1m2,1t2,1u2,242,252,262,292,2a2,2h2,2i2,2o.,2p.,2q.,2r.,2u0,2v0,340,350,38.,39.,3a.,3c.,3d.,3e.,3f.,3i0,3j0,3s0,3t0,3w.,3x.,3y.,402,412,422,4n2,4o2,4p2,4q2,5b2,5c2,5d2,5e2,5f2,5g2,5h2,5i2,5w2,5x2,5y2,5z2,602,612,622,632,642,652,662,6k2,6l2,6m2,6n2,6s2,6t2,6u2,7g2,7h2,7i2,842,852,862,8r2,8s2,8t2,8u2,8v2,8w2,8z2,902,932,942,952,982,9f2,9g2,9h.,9i.,9j2,9k2,9l.,9m.,9p.,9q.,9r2,9s2,9t.,9u.,9w2,a32,a42,a5.,a6.,a72,a82,aa.,ad.,af2,ag2,ah.,ai.,aj2,ak2,ar2,as2,aw2,ay.,b1.,b32,b72,b82","","42,52,62,72,82,92,a2,b2,c2,d2,e2,f2,g2,h1,i1,j1,s2,t2,u2,v2,w2,x2,y2,z2,102,112,122,132,142,151,161,171,1h0,1i0,1p0,1q0,1t1,1u1,1v1,250,260,2d0,2e0,2h1,2i1,2j1,2p2,2q2,2r2,2u2,2v2,342,352,382,391,3a1,3b1,3d2,3e2,3f2,3i2,3j2,3s2,3t2,3w2,3x1,3y1,3z1,40.,4l1,4m1,4n1,4o.,591,5a1,5b1,5c.,5d.,5e.,5f.,5t1,5u1,5v1,5w.,5x.,5y.,5z.,60.,61.,62.,63.,6h1,6i1,6j1,6k.,6l.,6m.,6n.,751,761,771,7t1,7u1,7v1,8h1,8i1,8j1,8r.,8u.,8v.,8w.,8z.,90.,93.,94.,95.,961,971,98.,9f.,9h2,9i2,9j.,9k.,9l2,9m2,9p2,9q2,9r.,9s.,9t1,9u1,9v1,9w.,a3.,a4.,a52,a62,a7.,a8.,aa2,ad2,af.,ag.,ah1,ai1,aj.,ak.,ar.,as.,aw.,ay2,b12,b3.,b7.,b8.","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,1h2,1i2,1p2,1q2,2p.,2q.,2r.,2t0,2u0,310,320,351,361,371,38.,39.,3a.,3b.,5d2,5e2,5f2,5t2,5u2,5v2,5w2,5x1,5y1,5z1,8s.,8u2,951,97.,9g.,9v.,at2,au2,b51,b61","s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,252,262,2d2,2e2,3d.,3e.,3f.,3h0,3i0,3p0,3q0,3t1,3u1,3v1,3w.,3x.,3y.,3z.,612,622,632,6h2,6i2,6j2,6k2,6l1,6m1,6n1,8s2,8v2,8w2,8z2,902,932,942,971,9g2,9i.,9k2,9m.,9p.,9r2,9t.,9v1,a42,a82,af2,aj1","","42,52,62,72,82,92,a2,b2,s2,t2,u2,v2,w2,x2,y2,z2,102,112,122,132,142,151,161,171,1h0,1i0,212,222,232,250,260,2d0,2e0,2p2,2q2,2r2,2t2,2u2,3d2,3e2,3f2,3h2,3i2,3p2,3q2,4h1,4i1,4j1,4k.,4l.,4m.,4n.,4p.,4q.,4r.,5d.,5e.,5f.,61.,62.,63.,752,762,772,782,791,7a1,7b1,8r2,8u.,8v.,8w.,8z.,90.,93.,94.,97.,9f2,9h.,9k.,9m2,9p2,9r.,9t1,9v.,a32,a5.,a6.,a8.,af.,aj.,at.,au.","","4.,5.,6.,7.,8.,9.,a.,b.,s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,1h2,1i2,21.,22.,23.,252,262,2d2,2e2,2p.,2q.,2r.,2t0,2u0,3d.,3e.,3f.,3h0,3i0,3p0,3q0,4h2,4i2,4j2,4k2,4l1,4m1,4n1,4p2,4q2,4r2,5d2,5e2,5f2,612,622,632,751,761,771,78.,79.,7a.,7b.,8r.,8u2,8v2,8w2,8z2,902,932,942,971,9f.,9h2,9k2,9m.,9p.,9r2,9t.,9v1,a3.,a52,a62,a82,af2,aj1,at2,au2","","92,a2,b2,c2,d2,e2,f2,g2,h1,i1,j1,s2,t2,u2,v2,w2,x2,y2,z2,102,112,122,132,142,151,161,171,1p0,1q0,250,260,2d0,2e0,2h2,2i2,2j2,2k2,2l1,2m1,2n1,312,322,352,362,372,382,391,3a1,3b1,3h2,3i2,3p2,3q2,3t2,3u2,3v2,3w2,3x1,3y1,3z1,41.,42.,43.,561,571,58.,59.,5a.,5b.,5u1,5v1,5w.,5x.,5y.,5z.,6i1,6j1,6k.,6l.,6m.,6n.,6p2,6q2,6r2,752,7t2,7u2,7w1,8h2,8i2,8k1,8s.,8v.,8w.,8z.,90.,93.,94.,95.,96.,981,991,9g.,9i2,9k.,9m2,9p2,9r.,9u.,9v.,9w1,9x1,a4.,a8.,af.,ah.,ai.,aj.,ak1,al1,b5.,b6.","","9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,1p2,1q2,252,262,2d2,2e2,2h1,2i1,2j1,2k.,2l.,2m.,2n.,310,320,351,361,371,38.,39.,3a.,3b.,3h0,3i0,3p0,3q0,3t1,3u1,3v1,3w.,3x.,3y.,3z.,412,422,432,562,572,582,591,5a1,5b1,5u2,5v2,5w2,5x1,5y1,5z1,6i2,6j2,6k2,6l1,6m1,6n1,6p.,6q.,6r.,751,7t1,7u1,7w.,8h1,8i1,8k.,8s2,8v2,8w2,8z2,902,932,942,951,961,98.,99.,9g2,9i.,9k2,9m.,9p.,9r2,9u1,9v1,9w.,9x.,a42,a82,af2,ah1,ai1,aj1,ak.,al.,b51,b61","","42,52,62,72,82,92,a2,b2,c2,d2,e2,f2,g2,h1,i1,j1,s2,t2,u2,v2,w2,x2,y2,z2,102,112,122,132,142,151,161,171,1h0,1i0,1p0,1q0,250,260,2d0,2e0,2p2,2q2,2r2,2t2,2u2,312,322,352,362,372,382,391,3a1,3b1,3d2,3e2,3f2,3h2,3i2,3p2,3q2,3t2,3u2,3v2,3w2,3x1,3y1,3z1,5d.,5e.,5f.,5t1,5u1,5v1,5w.,5x.,5y.,5z.,61.,62.,63.,6h1,6i1,6j1,6k.,6l.,6m.,6n.,8u.,8v.,8w.,8z.,90.,93.,94.,95.,9i2,9k.,9m2,9p2,9r.,9t1,a4.,a8.,af.,aj.,at.,au.,b5.,b6.","","4.,5.,6.,7.,8.,9.,a.,b.,c.,d.,e.,f.,g.,h.,i.,j.,s.,t.,u.,v.,w.,x.,y.,z.,10.,11.,12.,13.,14.,15.,16.,17.,1h2,1i2,1p2,1q2,1t2,1u2,1v2,252,262,2d2,2e2,2h2,2i2,2j2,2p.,2q.,2r.,2u0,2v0,340,350,38.,39.,3a.,3b.,3d.,3e.,3f.,3i0,3j0,3s0,3t0,3w.,3x.,3y.,3z.,402,4l2,4m2,4n2,4o2,592,5a2,5b2,5c2,5d2,5e2,5f2,5t2,5u2,5v2,5w2,5x2,5y2,5z2,602,612,622,632,6h2,6i2,6j2,6k2,6l2,6m2,6n2,752,762,772,7t2,7u2,7v2,8h2,8i2,8j2,8r2,8u2,8v2,8w2,8z2,902,932,942,952,962,972,982,9f2,9h.,9i.,9j2,9k2,9l.,9m.,9p.,9q.,9r2,9s2,9t.,9u.,9v2,9w2,a32,a42,a5.,a6.,a72,a82,aa.,ad.,af2,ag2,ah.,ai.,aj2,ak2,ar2,as2,aw2,ay.,b1.,b32,b72,b82",""]},"BreakDancing":{"w":34,"h":32,"fps":12,"cat":"Core","palette":["#d97757","#bf694d","#000000"],"base":"........................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................0000000000000000..................0000000000000000..................0022000000002200..................0022000000002200..................1111000000001111.................000010000000010000................000010000000010000................000010000000010000................000010000000010000.................1111000000001111..................0000000000000000..................0000000000000000..................00..00....00..00..................00..00....00..00..................00..00....00..00..................00..00....00..00..........","a0":[7,16,18,16],"deltas":["","fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,h30,h40,h50,h60,h70,ha0,hc2,hk0,hl0,i10,i20,i30,i40,i50,i80,ia2,ii0,ik2,im1,in0,io0,iz0,j00,j10,j20,j30,j40,j50,j60,j70,jg0,jh2,ji2,jj0,jk1,jl0,jm0,jn0,jx0,jy0,jz0,k00,k50,ke0,ki1,kj0,kk0,kl0,kz.,l30,lc0,lg1,lh0,li0,lj0,lx.,m10,ma0,me.,mf0,mg0,mh0,mv.,mz0,n80,nc.,nu0,nv0,nw0,nx0,o60,o70,o80,o90,qn0,qw0,qx0,r00,r10,r40,rk0,rl0,rn.,rp0,ry0,s20,sh0,si0,sj0,sk.,sl.,sn0,sp.,su.,sw0,sy.,t00,tf0,tg0,ti.,tj.,tl0,tn.,ts.,tu0,tw.,ty0","","fc.,fk0,ga.,gq0,h3.,hb0,hd2,ho0,hp1,hq0,hr0,i1.,i90,ib2,ij0,il2,im0,in1,ip0,iq0,iz.,jh0,jj2,jk0,jl1,jo0,jx.,ki0,kj1,km0,l0.,lg0,lh.,lk0,ly.,me0,mf.,mg.,mh.,mw.,nc0,nu.,oa0,os.,p80,pq.,q60,qn.,qq0,qs.,qu0,qw.,r2.,r50,rk.,rn0,rp.,rs0,rw.,rz0,s0.,s30,sk0,sp0","fc0,fl0,fm0,fn0,fo0,fp0,fq0,fr0,ga0,gq.,h4.,h5.,h6.,h7.,ha2,hb2,hc0,hd0,hk2,hl2,ho.,hp.,hq.,hr.,i2.,i3.,i4.,i5.,i82,i92,ia0,ib0,ii2,ij2,ik0,il0,im.,in.,io.,ip.,iq.,j0.,j1.,j2.,j3.,ji0,jj0,jk.,jl.,jm.,jn.,jo.,jy.,jz.,k0.,k1.,k21,k31,k41,kf1,kg1,kh1,ki.,kj.,kk.,kl.,km.,kx0,ky0,kz0,l00,l21,ld1,lh0,lj.,lk.,lv0,lw0,lx0,ly0,m01,mb1,mf0,mg0,mt0,mu0,mv0,mw0,my1,n91,nd0,ne0,nr0,ns0,nt0,nu0,nw1,o71,ob0,oc0,os1,ot1,ou1,p51,p61,p71,p8.,pq0,q6.,qn0,qq.,qs0,qu.,qx.,r0.,r1.,r20,r4.,r5.,rk0,rp0,rs.,rw0,rz.,s00,s3.,sh.,sk.,su0,tf.,th0","ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,gc2,gd2,gm2,gn2,i61,i71,i81,i91,ia1,ih1,ii1,ij1,ik1,il1,j30,j81,jf1,jk0,k10,k20,k30,k40,k61,kd1,kf0,kg0,kh0,ki0,kx.,ky.,l20,l41,lb1,ld0,lh.,li.,lv.,lw.,m00,m21,m91,mb0,mf.,mg.,mt.,mu.,mv.,mw1,mx1,mz1,n01,n71,n81,na1,nb1,nc.,nd.,ne.,nr.,ns.,nt.,nw0,o70,oa.,ob.,oc.,os0,ot0,ou0,p50,p60,p70,ps.,pt.,pw.,px.,py.,pz.,q2.,q3.,qn.,qq0,r10,rk.,rl.,rm.,ro0,rp.,rs0,rv0,ry.,rz0,s1.,s2.,si.,sj.,sl0,sm0,sn.,so.,sq0,st0,sv.,sw.,sx0,sy0,sz.,t0.,tg.,th.,tj0,tk0,tl.,tm.,tn0,to0,tr0,ts0,tt.,tu.,tv0,tw0,tx.,ty.","","ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fr.,g90,gc0,gd0,gm0,gn0,gp.,h70,ha0,hb0,hi2,hj2,hk0,hl0,ho0,hp0,hq0,hr0,i20,i30,i41,i50,i62,i72,i80,i90,ia0,ig2,ih2,ii0,ij0,ik0,il0,im0,in0,io0,ip0,iz0,j00,j10,j21,j42,j52,j80,jf0,jl0,jm0,jn0,jx0,jy0,jz0,k01,k60,kd0,kj0,kk0,kl0,kv0,kw0,kx0,ky1,l40,lb0,lf.,lg.,lt0,lu0,lv0,m20,m90,md.,me.,mv0,mw0,mx0,my0,mz0,n00,n70,n80,n90,na0,nb.,nt0,o9.,or0,p7.,pp0,ps0,pt0,pw0,px0,py0,pz0,q20,q30,q5.,qm0,qn0,qr0,qu0,qx0,qz.,rk0,rl0,rm0,rn.,rp0,rr.,rs.,rz.,s10,s20,si0,sj0,sl.,sn0,sp.,sq.,st.,sv0,sx.,sy.,sz0,t00,t10,tg0,th0,tj.,tl0,tn.,to.,tr.,tt0,tv.,tw.,ty0,tz0","","fi0,fq.,g80,go.,h30,h40,h51,h60,hh2,hj0,hr.,i00,i10,i31,i40,i52,i70,if2,ih0,ip.,iy0,j11,j20,j32,j50,jn.,jw0,jz1,k00,kl.,ku0,kx.,ky0,le.,lt.,lu.,lv.,lw0,mc.,mu0,na.,ns0,o8.,oq0,p6.,po0,q4.,ql0,qo.,qu.,qw0,qy.,r00,r3.,rj0,rm.,rn0,rq.,ru0,rx.,rz0,s2.,st0,sy0","fb0,fc0,fd0,fe0,ff0,fg0,fh0,fq0,g8.,go0,h3.,h4.,h5.,h6.,h92,ha2,hh0,hi0,hj2,hk2,hn.,ho.,hp.,hq.,i0.,i1.,i2.,i3.,i4.,i50,i60,i72,i82,if0,ig0,ih2,ii2,il.,im.,in.,io.,iy.,iz.,j0.,j1.,j2.,j30,j40,jj.,jk.,jl.,jm.,jw.,jx.,jy.,jz.,k0.,k11,k21,k31,ke1,kf1,kg1,kh.,ki.,kj.,kk.,ku.,kv.,kx0,l11,lc1,le0,lf0,lg0,lh0,lu0,lv0,lz1,ma1,mc0,md0,me0,mf0,ms0,mt0,mx1,n81,na0,nb0,nc0,nd0,nq0,nr0,nv1,o61,o80,o90,oa0,ob0,oq.,or1,os1,ot1,p41,p51,p61,po.,q40,ql.,qm.,qo0,qp.,qq.,qt.,qw.,qy0,r0.,r30,rj.,rm0,rn.,rq0,ru.,rx0,s20,so0,sy.,t1.,tx0,tz.","ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,fb.,fr0,g9.,gc2,gd2,gm2,gn2,gp0,h7.,h90,hb2,hj0,hl2,hn0,i5.,i61,i71,i81,i91,ia1,ih1,ii1,ij1,ik1,il1,j81,jf1,jj0,jk0,k10,k20,k30,k61,kd1,ke0,kf0,kg0,kh0,ki0,kw.,kx.,ky.,l10,l41,lb1,lc0,lh.,lu.,lv.,lw.,lz0,m21,m91,ma0,mf.,ms.,mt.,mu.,mv.,mw1,my1,mz1,n01,n71,n91,na1,nb1,nc.,nd.,nq.,nr.,ns.,nt.,nv0,o60,oa.,ob.,or.,os0,ot0,p40,p50,p60,p70,pp.,ps.,pt.,pw.,px.,py.,pz.,q2.,q3.,q50,qn.,qp0,qq0,qr.,qt0,qx.,qz0,rk.,rl.,rm.,rn0,rp.,rr0,rs0,s1.,s2.,si.,sj.,sl0,sn.,so.,sp0,sq0,sv.,sx0,sy0,sz.,t0.,tg.,th.,tj0,tl.,tn0,to0,tr0,tt.,tv0,tw0,tx.,ty.","","ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,gc0,gd0,gm0,gn0,h30,h40,h50,h60,h70,ha0,hc2,hk0,hl0,i10,i20,i30,i40,i50,i60,i70,i80,i92,ia2,ih0,ii0,ij2,ik2,il0,im1,in0,io0,iz0,j00,j10,j20,j80,jf0,jh2,ji2,jk1,jl0,jm0,jn0,jx0,jy0,jz0,k00,k60,kd0,ki1,kj0,kk0,kl0,kz.,l40,lb0,lg1,lh0,li0,lj0,lx.,m20,m90,me.,mf0,mg0,mh0,mw0,mx0,my0,mz0,n00,n70,n80,n90,na0,nb0,ps0,pt0,pw0,px0,py0,pz0,q20,q30,qn0,qq.,qw0,qx0,r00,r40,rk0,rl0,rm0,rn.,ro.,rp0,rs.,rv.,ry0,rz.,s10,s20,sh0,si0,sj0,sl.,sm.,sn0,so0,sp.,sq.,st.,su.,sv0,sw0,sx.,sy.,sz0,t00,tf0,tg0,tj.,tk.,tl0,tm0,tn.,to.,tr.,ts.,tt0,tu0,tv.,tw.,tx0,ty0","","fc.,fk0,ga.,gq0,h3.,hb0,hd2,ho0,hp1,hq0,hr0,i1.,i90,ib2,ij0,il2,im0,in1,ip0,iq0,iz.,jh0,jj2,jk0,jl1,jo0,jx.,ki0,kj1,km0,l0.,lg0,lh.,lk0,ly.,me0,mf.,mg.,mh.,mw.,nc0,nu.,oa0,os.,p80,pq.,q60,qn.,qq0,qs.,qu0,qw.,r2.,r50,rk.,rn0,rp.,rs0,rw.,rz0,s0.,s30,sk0,sp0","fc0,fl0,fm0,fn0,fo0,fp0,fq0,fr0,ga0,gq.,h4.,h5.,h6.,h7.,ha2,hb2,hc0,hd0,hk2,hl2,ho.,hp.,hq.,hr.,i2.,i3.,i4.,i5.,i82,i92,ia0,ib0,ii2,ij2,ik0,il0,im.,in.,io.,ip.,iq.,j0.,j1.,j2.,j3.,ji0,jj0,jk.,jl.,jm.,jn.,jo.,jy.,jz.,k0.,k1.,k21,k31,k41,kf1,kg1,kh1,ki.,kj.,kk.,kl.,km.,kx0,ky0,kz0,l00,l21,ld1,lh0,lj.,lk.,lv0,lw0,lx0,ly0,m01,mb1,mf0,mg0,mt0,mu0,mv0,mw0,my1,n91,nd0,ne0,nr0,ns0,nt0,nu0,nw1,o71,ob0,oc0,os1,ot1,ou1,p51,p61,p71,p8.,pq0,q6.,qn0,qq.,qs0,qu.,qx.,r0.,r1.,r20,r4.,r5.,rk0,rp0,rs.,rw0,rz.,s00,s3.,sh.,sk.,su0,tf.,th0","ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,gc2,gd2,gm2,gn2,i61,i71,i81,i91,ia1,ih1,ii1,ij1,ik1,il1,j30,j81,jf1,jk0,k10,k20,k30,k40,k61,kd1,kf0,kg0,kh0,ki0,kx.,ky.,l20,l41,lb1,ld0,lh.,li.,lv.,lw.,m00,m21,m91,mb0,mf.,mg.,mt.,mu.,mv.,mw1,mx1,mz1,n01,n71,n81,na1,nb1,nc.,nd.,ne.,nr.,ns.,nt.,nw0,o70,oa.,ob.,oc.,os0,ot0,ou0,p50,p60,p70,ps.,pt.,pw.,px.,py.,pz.,q2.,q3.,qn.,qq0,r10,rk.,rl.,rm.,ro0,rp.,rs0,rv0,ry.,rz0,s1.,s2.,si.,sj.,sl0,sm0,sn.,so.,sq0,st0,sv.,sw.,sx0,sy0,sz.,t0.,tg.,th.,tj0,tk0,tl.,tm.,tn0,to0,tr0,ts0,tt.,tu.,tv0,tw0,tx.,ty.","","ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fr.,g90,gc0,gd0,gm0,gn0,gp.,h70,ha0,hb0,hi2,hj2,hk0,hl0,ho0,hp0,hq0,hr0,i20,i30,i41,i50,i62,i72,i80,i90,ia0,ig2,ih2,ii0,ij0,ik0,il0,im0,in0,io0,ip0,iz0,j00,j10,j21,j42,j52,j80,jf0,jl0,jm0,jn0,jx0,jy0,jz0,k01,k60,kd0,kj0,kk0,kl0,kv0,kw0,kx0,ky1,l40,lb0,lf.,lg.,lt0,lu0,lv0,m20,m90,md.,me.,mv0,mw0,mx0,my0,mz0,n00,n70,n80,n90,na0,nb.,nt0,o9.,or0,p7.,pp0,ps0,pt0,pw0,px0,py0,pz0,q20,q30,q5.,qm0,qn0,qr0,qu0,qx0,qz.,rk0,rl0,rm0,rn.,rp0,rr.,rs.,rz.,s10,s20,si0,sj0,sl.,sn0,sp.,sq.,st.,sv0,sx.,sy.,sz0,t00,t10,tg0,th0,tj.,tl0,tn.,to.,tr.,tt0,tv.,tw.,ty0,tz0","","fi0,fq.,g80,go.,h30,h40,h51,h60,hh2,hj0,hr.,i00,i10,i31,i40,i52,i70,if2,ih0,ip.,iy0,j11,j20,j32,j50,jn.,jw0,jz1,k00,kl.,ku0,kx.,ky0,le.,lt.,lu.,lv.,lw0,mc.,mu0,na.,ns0,o8.,oq0,p6.,po0,q4.,ql0,qo.,qu.,qw0,qy.,r00,r3.,rj0,rm.,rn0,rq.,ru0,rx.,rz0,s2.,st0,sy0","fb0,fc0,fd0,fe0,ff0,fg0,fh0,fq0,g8.,go0,h3.,h4.,h5.,h6.,h92,ha2,hh0,hi0,hj2,hk2,hn.,ho.,hp.,hq.,i0.,i1.,i2.,i3.,i4.,i50,i60,i72,i82,if0,ig0,ih2,ii2,il.,im.,in.,io.,iy.,iz.,j0.,j1.,j2.,j30,j40,jj.,jk.,jl.,jm.,jw.,jx.,jy.,jz.,k0.,k11,k21,k31,ke1,kf1,kg1,kh.,ki.,kj.,kk.,ku.,kv.,kx0,l11,lc1,le0,lf0,lg0,lh0,lu0,lv0,lz1,ma1,mc0,md0,me0,mf0,ms0,mt0,mx1,n81,na0,nb0,nc0,nd0,nq0,nr0,nv1,o61,o80,o90,oa0,ob0,oq.,or1,os1,ot1,p41,p51,p61,po.,q40,ql.,qm.,qo0,qp.,qq.,qt.,qw.,qy0,r0.,r30,rj.,rm0,rn.,rq0,ru.,rx0,s20,so0,sy.,t1.,tx0,tz.","ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,fb.,fr0,g9.,gc2,gd2,gm2,gn2,gp0,h7.,h90,hb2,hj0,hl2,hn0,i5.,i61,i71,i81,i91,ia1,ih1,ii1,ij1,ik1,il1,j81,jf1,jj0,jk0,k10,k20,k30,k61,kd1,ke0,kf0,kg0,kh0,ki0,kw.,kx.,ky.,l10,l41,lb1,lc0,lh.,lu.,lv.,lw.,lz0,m21,m91,ma0,mf.,ms.,mt.,mu.,mv.,mw1,my1,mz1,n01,n71,n91,na1,nb1,nc.,nd.,nq.,nr.,ns.,nt.,nv0,o60,oa.,ob.,or.,os0,ot0,p40,p50,p60,p70,pp.,ps.,pt.,pw.,px.,py.,pz.,q2.,q3.,q50,qn.,qp0,qq0,qr.,qt0,qx.,qz0,rk.,rl.,rm.,rn0,rp.,rr0,rs0,s1.,s2.,si.,sj.,sl0,sn.,so.,sp0,sq0,sv.,sx0,sy0,sz.,t0.,tg.,th.,tj0,tl.,tn0,to0,tr0,tt.,tv0,tw0,tx.,ty.","","ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,gc0,gd0,gm0,gn0,i60,i70,i82,i92,ia0,ih0,ii2,ij2,ik0,il0,j00,j10,j20,j80,jf0,jl0,jm0,jn0,jy0,jz0,k00,k60,kd0,kj0,kk0,kl0,kw0,kx0,ky0,l40,lb0,lh0,li0,lj0,lu0,lv0,lw0,m20,m90,mf0,mg0,mh0,mw0,mx0,my0,mz0,n00,n70,n80,n90,na0,nb0,ps0,pt0,pw0,px0,py0,pz0,q20,q30,qq.,r1.,rm0,ro.,rs.,rv.,rz.,s10,sk0,sm.,so0,sq.,st.,sv0,sx.,sz0,ti0,tk.,tm0,to.,tr.,tt0,tv.,tx0","fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,ga.,gb.,gc.,gd.,ge.,gf.,gg.,gh.,gi.,gj.,gk.,gl.,gm.,gn.,go.,gp.,ha0,hb0,hk0,hl0,i80,i90,ii0,ij0,j0.,j1.,j2.,j3.,jk.,jl.,jm.,jn.,jy.,jz.,k0.,k1.,ki.,kj.,kk.,kl.,kw.,kx.,ky.,kz.,lg.,lh.,li.,lj.,lu.,lv.,lw.,lx.,m02,m12,ma2,mb2,me.,mf.,mg.,mh.,ms0,mt0,mu0,mv0,my2,mz2,n82,n92,nc0,nd0,ne0,nf0,nq0,nr0,ns0,nt0,oa0,ob0,oc0,od0,oo0,op0,oq0,or0,p80,p90,pa0,pb0,pm0,pn0,po0,pp0,q60,q70,q80,q90,qq0,qr0,qu0,qv0,qw0,qx0,r00,r10,ro0,rp0,rs0,rt0,ru0,rv0,ry0,rz0,sk1,sl1,so1,sp1,su1,sv1,sy1,sz1","b10,b20,b30,by0,bz0,c00,c10,c20,cw1,cx1,cy1,cz0,d00,do0,dp0,dq0,dr0,ds0,dt0,du0,dv0,dw1,dx0,dy0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,eu1,ev0,ew0,ex0,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo2,fp2,fq0,fr0,fs1,ft0,fu0,fv0,ga0,gb0,gc2,gd2,ge0,gf0,gg0,gh0,gi0,gj0,gk0,gl0,gm2,gn2,go0,gp0,gq1,gr0,gs0,gt0,ha2,hb2,ho1,hp0,hq0,hr0,jy0,jz0,k00,k10,kw0,kx0,ky0,kz0,lu0,lv0,lw0,lx0,m00,m10,ma0,mb0,my0,mz0,n80,n90,nc.,nd.,ne.,nf.,nq.,nr.,ns.,nt.,oa1,ob.,oc.,od.,oo.,op.,oq.,or.,p4.,p5.,p9.,pa.,pb.,pm.,pn.,po.,pp.,ps.,pt.,py.,pz.,q3.,q4.,q7.,q8.,q9.,qq.,qr.,qu.,qv.,qw.,qx.,qy.,r1.,r2.,r40,ro.,rp.,rs.,rt.,ru.,rv.,rw.,rz.,s0.,s20,sk0,sl0,so0,sp0,su.,sv0,sw0,sy.,sz.,ts.,tt.,tw.,tx.","840,850,860,870,920,930,940,950,a00,a10,a20,a30,ay1,az1,b01,b11,b2.,b3.,bt0,bu0,bv0,bw0,bx0,bz1,c0.,c1.,c2.,cn0,co0,cp0,cq0,cr0,cs0,ct0,cu0,cv0,cw0,cx.,cy.,cz.,d0.,di0,dj0,dk0,dl0,dm0,dn0,dr2,ds2,dv.,dw.,dx.,dy.,ed0,ee0,ef0,ep2,eq2,et.,eu.,ev.,ew.,ex.,fb0,fo0,fp0,fr.,fs.,ft.,fu.,fv.,g90,gb2,gd0,gm0,gn0,gp.,gq.,gr.,gs.,gt.,h70,h92,hb0,hn.,ho.,hp.,hq.,hr.,i50,il.,j30,jj.,jy.,jz.,k0.,kh.,kv0,lf.,lt0,mr0,n7.,n8.,n9.,nc0,np0,nq0,nr0,ns0,nt0,o1.,o2.,o6.,o7.,o8.,oa0,ob0,or0,ot.,ou.,ov.,oy.,oz.,p0.,p1.,p40,p6.,p7.,p90,pp0,pw.,px.,q0.,q5.,q6.,qn0,r3.,r4.,rx.,ry.,s1.,s2.,sv.,sw.,tm.,tn.","","84.,85.,86.,87.,92.,93.,94.,95.,a0.,a1.,a2.,a3.,ay.,az.,b0.,b10,b20,b30,bt.,bu.,bv.,bw.,bx.,bz0,c00,c10,c20,cn.,co.,cp.,cq.,cr.,cs.,ct.,cu.,cv.,cw1,cx1,cy1,cz0,d00,di.,dj.,dk.,dl.,dm.,dn.,dr0,ds0,dv0,dw1,dx0,dy0,ed.,ee.,ef.,ep0,eq0,et0,eu1,ev0,ew0,ex0,fb.,fo2,fp2,fr0,fs1,ft0,fu0,fv0,g9.,gb0,gd2,gm2,gn2,gp0,gq1,gr0,gs0,gt0,h7.,h90,hb2,hn0,ho1,hp0,hq0,hr0,i5.,il0,j3.,jj0,jy0,jz0,k00,kh0,kv.,lf0,lt.,mr.,n70,n80,n90,nc.,np.,nq.,nr.,ns.,nt.,o10,o20,o60,o70,o80,oa1,ob.,or.,ot0,ou0,ov0,oy0,oz0,p00,p10,p4.,p60,p70,p9.,pp.,pw0,px0,q00,q50,q60,qn.,r30,r40,rx0,ry0,s10,s20,sv0,sw0,tm0,tn0","b1.,b2.,b3.,by.,bz.,c0.,c1.,c2.,cw.,cx.,cy.,cz.,d0.,do.,dp.,dq.,dr.,ds.,dt.,du.,dv.,dw.,dx.,dy.,ee0,ef0,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,eu.,ev.,ew.,ex.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,fs.,ft.,fu.,fv.,gc0,gd0,gm0,gn.,go.,gp.,gq.,gr.,gs.,gt.,h40,h50,h60,h70,ha0,hb0,ho.,hp.,hq.,hr.,i20,i30,i40,i50,j00,j10,j20,j30,k42,k52,kw.,kx.,ky.,kz.,l22,l32,lu.,lv.,lw.,lx.,ma2,mb2,ms.,mt.,mu.,mv.,n82,n92,oa.,p40,p50,p8.,ps0,pt0,py0,pz0,q30,q40,q6.,qu0,qv0,qw0,qx0,qy0,r10,r20,r50,r60,r70,rq1,rr1,ru0,rv0,rw0,rz0,s00,s30,s40,s50,su1,sv1,sw.,sy1,sz1,t00,t10,t20,t30,ts0,tt0,tw0,tx0,ty0,tz0,u00,u10","910,920,930,940,950,960,9z0,a00,a10,a20,a30,a40,aw0,ax0,ay0,az0,b00,b10,b20,bu0,bv0,bw0,bx0,by0,bz0,c00,cn0,co0,cp0,cq0,cr0,cs0,ct0,cu0,cv0,cw0,cx0,cy0,cz0,d00,d10,d20,d30,dj0,dk0,dl0,dm0,dn0,do0,dp0,dq0,dr0,ds0,dt0,du0,dv0,dw0,dx0,dy0,dz0,e00,e10,ee.,ef.,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es2,et2,eu0,ev0,ew0,ex0,ey0,ez0,fc.,fd.,fh.,fi.,fj.,fk0,fl0,fm0,fn0,fo0,fp0,fq2,fr2,fs0,ft0,fu0,fv0,fw0,fx0,ga.,gb.,ge.,gf.,gg.,gh.,gn0,go0,gp0,gq0,gr0,gs0,gt0,gu0,h4.,h5.,h6.,h7.,h8.,h9.,hc.,ho0,hp0,hq0,hr0,hs0,i2.,i3.,i4.,i5.,i6.,i7.,i8.,i9.,im0,in0,io0,ip0,iq0,j0.,j1.,j2.,j3.,j4.,j5.,j6.,jk0,jl0,jm0,jn0,jo0,jy.,jz.,k0.,k1.,k2.,k3.,k4.,k50,ki0,kj0,kk0,kl0,l0.,l1.,l2.,l30,l6.,l7.,lg0,lh0,li0,lj0,ly.,lz.,m0.,m3.,m4.,m5.,ma0,mb0,me0,mf0,mg0,mh0,mw.,mx.,my.,mz.,n0.,n1.,n2.,n3.,n80,n90,nc0,nd0,ne0,nf0,nu.,nv.,nw.,nx.,ny.,nz.,o0.,o62,o72,oa0,ob0,oc0,od0,os.,ot.,ou.,ov.,ow.,ox.,p42,p52,p80,p90,pa0,pq.,pr.,ps.,pt.,pu.,q60,q70,q80,qo.,qp.,qv.,qw.,r7.,rm.,rn.,rq0,rr0,ru.,rv.,rw.,rx.,s0.,s1.,sk.,sl.,so.,sp.,su.,sv.,sw0,sx0,sy0,sz.,ti.,tj.,tm.,tn.,ts.,tt.,tv0,tx.","870,880,890,8a0,8b0,91.,92.,93.,94.,970,980,990,9q0,9r0,9z.,a0.,a1.,a2.,a50,a60,a70,ao0,ap0,aq0,aw.,ax.,ay.,az.,b0.,b30,b40,b50,bn0,bo0,bp0,bq0,br0,bs0,bt0,c10,c20,c30,c40,cm0,d40,d50,dj.,dk.,dl.,dm.,dx2,dy2,e20,e30,ej.,ek.,es0,et0,ev2,ew2,f00,f10,fh0,fi0,fj0,fq0,fr0,fy0,gc.,gd.,gf0,gg0,gh0,gv0,gw0,ha.,hb.,hd.,he.,ht0,hu0,ia.,ib.,ic.,ir0,is0,j7.,j8.,j9.,ja.,jp0,k40,km0,kn0,l20,l60,l70,lk0,ll0,m1.,m2.,m50,mi0,mj0,n30,na2,nb2,ng0,nh0,nz0,o00,o60,o70,o82,o92,oe0,ov0,ow0,ox0,p40,p50,pb0,pc0,ps0,pt0,pu0,pw.,px.,py.,pz.,q0.,q90,qa0,qq0,qr0,qs.,qt.,qu.,qx.,qy.,qz.,r0.,r1.,r2.,r3.,r70,rq.,rr.,ry.,rz.,sw.,sx.,sy.,tv.,tw.","620,630,700,710,720,7z0,800,87.,88.,8c0,8x0,8y0,8z0,95.,96.,9a0,9q.,9s0,9w0,9x0,a3.,a4.,a80,ao.,ar0,as0,au0,av0,aw0,b1.,b2.,b60,bn.,c50,cm.,cn.,dx0,dz2,eg.,eh.,ei.,el.,ev0,ex2,fe.,ff.,fg.,fh.,fi.,fj.,fz0,gf.,gg.,gh.,ha0,hb0,hf.,i80,i90,ia0,ib0,id.,j70,j80,j90,ja0,jq0,k4.,k5.,l2.,l3.,l6.,l7.,m20,m30,m5.,n00,n10,n20,na0,nc2,ny0,o80,oa2,of0,ov.,ow.,ox.,oy.,oz.,p0.,p1.,p2.,ps.,pt.,pu.,pv.,q1.,q2.,qq.,qr.","","62.,63.,640,650,70.,71.,730,740,7z.,80.,810,820,89.,8a.,8d0,8e0,8v0,8x.,8y.,900,910,97.,98.,9b0,9c0,9r.,9s.,9t0,9u0,9w.,9x.,9y0,9z0,a5.,a6.,a90,aa0,ap.,aq.,at0,au.,av.,ax0,ay0,b3.,b4.,b70,b80,bo.,bp.,c60,co.,d60,dn.,dy0,e02,e40,em.,ew0,ey2,f20,fk.,g00,gd0,ge0,gi.,gx0,ha.,hc0,hd0,hg.,hv0,i8.,i9.,ic0,id0,ie.,it0,j7.,j8.,jr0,k6.,k9.,ko0,l4.,l60,l8.,lm0,m2.,m40,m50,m6.,mk0,n0.,n1.,nb0,nd2,ni0,ny.,nz.,o0.,o90,ob2,og0,p3.,pd0,q3.,qb0","","","","","620,630,64.,65.,700,710,73.,74.,7z0,800,81.,82.,890,8a0,8d.,8e.,8v.,8x0,8y0,90.,91.,970,980,9b.,9c.,9r0,9s0,9t.,9u.,9w0,9x0,9y.,9z.,a50,a60,a9.,aa.,ap0,aq0,at.,au0,av0,ax.,ay.,b30,b40,b7.,b8.,bo0,bp0,c6.,co0,d6.,dn0,dy2,e00,e4.,em0,ew2,ey0,f2.,fk0,g0.,gd.,ge.,gi0,gx.,ha0,hc.,hd.,hg0,hv.,i80,i90,ic.,id.,ie0,it.,j70,j80,jr.,k60,k90,ko.,l40,l6.,l80,lm.,m20,m4.,m5.,m60,mk.,n00,n10,nb2,nd0,ni.,ny0,nz0,o00,o92,ob0,og.,p30,pd.,q30,qb.","","62.,63.,70.,71.,72.,7z.,80.,89.,8a.,8b.,8c.,8x.,8y.,8z.,910,920,930,940,950,960,97.,98.,99.,9a.,9r.,9s.,9w.,9x.,9z0,a00,a10,a20,a30,a40,a5.,a6.,a7.,a8.,an0,ao0,ap.,aq.,ar.,as.,au.,av.,ax0,ay0,az0,b00,b10,b20,b3.,b4.,b5.,b6.,bl0,bm0,bn0,bs.,bt.,c1.,c2.,c3.,c4.,c5.,cj0,ck0,cl0,cm0,cn0,d4.,d5.,dj0,dk0,dl0,dm0,dy0,dz0,e2.,e3.,el0,es2,et2,ew0,ex0,f0.,f1.,fq2,fr2,fy.,fz.,gv.,gw.,h90,hc0,hd0,he0,hf0,ht.,hu.,i70,ic0,id0,ir.,is.,j50,j60,jp.,jq.,k6.,k7.,k8.,km.,kn.,l4.,l5.,lk.,ll.,m2.,m3.,mi.,mj.,n0.,n1.,n2.,n3.,nb0,nc0,ng.,nh.,ny.,nz.,o0.,o62,o72,o90,oa0,oe.,of.,oy0,oz0,p00,p10,p20,p42,p52,pb.,pc.,pv0,pw0,px0,py0,pz0,q00,q10,q20,q9.,qa.,qs0,qt0,qu0,qx0,qy0,qz0,r00,r10,r20,r30,r7.,rq0,rr0,ry0,rz0,sw0,sx0,sy0,tv0,tw0","","91.,92.,93.,94.,95.,96.,9z.,a0.,a1.,a2.,a3.,a4.,an.,ao.,aw.,ax.,ay.,az.,b0.,b1.,b2.,bl.,bm.,bn.,bo.,bp.,bq.,br.,bu.,bv.,bw.,bx.,by.,bz.,c0.,cj.,ck.,cl.,cm.,cn.,co.,cp.,cq.,cr.,cs.,ct.,cu.,cv.,cw.,cx.,cy.,cz.,d0.,d1.,d2.,d3.,dj.,dk.,dl.,dm.,dn.,do.,dp.,dq.,dr.,ds.,dt.,du.,dv.,dw.,dx.,dy.,dz.,e0.,e1.,ee0,ef0,eg0,eh0,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,eu.,ev.,ew.,ex.,ey.,ez.,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,fs.,ft.,fu.,fv.,fw.,fx.,g40,ga0,gb0,gc0,gd0,ge0,gf0,gg0,gh0,gn.,go.,gp.,gq.,gr.,gs.,gt.,gu.,h40,h50,h60,h71,h80,ho.,hp.,hq.,hr.,hs.,hy0,i00,i20,i30,i40,i51,i60,im.,in.,io.,ip.,iq.,iw0,iy0,j00,j10,j20,j31,j40,jk.,jl.,jm.,jn.,jo.,ju0,jy0,jz0,k00,k11,k20,k30,k42,k52,k60,k70,k80,ki.,kj.,kk.,kl.,ks0,l00,l10,l22,l32,l40,l50,l60,l70,lg.,lh.,li.,lj.,lq0,ly0,lz0,m00,m10,m20,m30,m40,m50,ma2,mb2,me.,mf.,mg.,mh.,mp0,mw0,mx0,my0,mz0,n00,n10,n20,n30,n82,n92,nc.,nd.,ne.,nf.,nn0,nu0,nv0,nw0,nx0,ny0,nz0,o00,o60,o70,oa1,oe0,om0,on0,os0,ot0,ou0,ov0,ow0,ox0,p11,p40,p50,p81,pb0,pc0,pd0,pp0,pq0,pr0,ps0,pt0,pu0,pz1,q51,q61,q90,qa0,qb0,qc0,ql0,qm0,qn0,qo0,qp0,qr0,qv0,qw0,qx1,r31,r5.,r6.,rh0,ri0,rj0,rk0,rl0,ro0,rp0,ru0,rv1,rw0,rx0,s00,s11,s3.,s4.,s5.,sf0,sg0,sh0,si0,sm0,sn0,so0,sp0,su0,sv0,sz1,t1.,t2.,t3.,td0,te0,tf0,tl0,tm0,ts0,tt0,tu0,ty.,tz.,u0.,u1.","","ee.,ef.,eg.,eh.,el0,em0,fa1,fb1,fc1,fd.,fe.,ff.,fg.,fh.,fk0,fl0,g4.,g61,g71,g81,g91,ga1,gb1,gc.,gd.,ge.,gf.,gh1,gi1,gj1,gk1,gl.,gm.,h41,h51,h61,h81,h91,ha.,hb.,hc.,hd.,he.,hf1,hg1,hh1,hi1,hr0,hy.,i0.,i2.,i31,i41,i61,i71,i81,i9.,ia1,ib1,ic1,id1,ie1,if1,ig1,in0,io0,ip0,iq0,iw.,iy.,j0.,j11,j21,j41,j51,j61,j71,j81,j91,ja1,jb1,jc1,jd1,je1,jk1,jl0,jm0,jn0,jo0,ju.,jy.,jz.,k01,k21,k31,k41,k51,k61,k71,k81,k91,ka1,kb1,kc1,kf2,kg2,ki1,kj0,kk0,kl0,ko0,ks.,ky1,kz1,l01,l11,l21,l31,l41,l51,l61,l71,l81,l91,la1,ld2,le2,lg1,lh1,li0,ln0,lq.,lx1,ly1,lz1,m01,m11,m21,m31,m41,m51,m61,m71,m81,ma0,mb0,me1,mf1,ml0,mp.,mw1,mx1,my1,mz1,n01,n11,n21,n31,n41,n51,n61,n71,n80,n90,nj0,nl0,nn.,nu1,nv1,nw1,nx1,ny1,nz1,o01,o11,o21,o31,o41,o51,oa.,ob.,oc.,od.,oe.,oh0,oj0,om.,on.,oo0,os1,ot1,ou1,ov1,ow1,ox1,oy1,oz1,p01,p21,p31,p8.,p9.,pa.,pb.,pc.,pd.,ph0,pm0,pp.,pq1,pr1,ps1,pt1,pu1,pv1,pw1,px1,py1,q01,q11,q21,q50,q71,q81,qc.,qf0,qm.,qn.,qo.,qp1,qq1,qr1,qs1,qt1,qu1,qv1,qw1,qy1,qz1,r01,r30,r41,r51,r60,r70,r80,r90,rc0,rh.,ri.,rj.,rl.,ro1,rp1,rq1,rr1,rs1,rt1,ru1,rw1,rx1,ry1,s10,s90,sf.,sg.,sh.,si.,sm.,sn.,so.,sp.,st1,su1,sv1,sw1,sx1,sy.,sz.,t0.,td.,te.,tf.,tl.,tm.,tr0,tw.","","di0,dj0,dk0,dl0,ee0,ef0,el.,em.,en0,eo0,fa.,fb.,fc.,fi.,fj.,fm0,fn0,ft1,fu1,fv1,g6.,g7.,g8.,g9.,ga.,gb.,gg.,gh.,gl1,gq1,gr1,gs1,gt1,gu1,gv1,h4.,h5.,h60,h7.,h8.,h9.,ha0,hb0,hc0,hd0,he0,hj.,hk.,hl.,hm.,hn.,ho1,hp1,hq1,hr1,hs1,ht1,i30,i40,i50,i60,i7.,i80,i90,ia0,ib0,ic0,id0,ih1,ii1,ij1,ik.,il1,im1,in1,io1,ip1,iq1,j10,j20,j30,j60,j70,j80,j90,ja0,jb0,jf1,jg1,jh1,ji1,jj1,jl1,jm1,jn1,jo1,jq0,k00,k10,k42,k52,k60,k70,k80,k90,ka0,kd1,ke1,kf1,kg1,kh1,kj1,kk1,kl1,ko.,kp0,ky.,kz0,l22,l32,l40,l50,l60,l70,l80,lb1,lc1,ld1,le1,lf1,li1,lj1,lx.,m00,m10,m20,m30,m40,m50,m60,m91,ma1,mb1,mc1,md1,mg1,ml.,mw.,mx.,my0,mz0,n00,n10,n20,n30,n40,n81,n91,na1,nb1,nc1,nd1,nj.,nl.,nu.,nv.,nw0,nx0,ny0,nz0,o00,o10,o20,o61,o71,o81,o91,oa1,ob1,oh.,oj.,oo.,os.,ot.,ou0,ov0,ow0,ox0,oy0,oz0,p00,p41,p51,p61,p71,p81,p91,ph.,pn0,po0,pp0,ps0,pu0,pv0,pw0,px0,py0,q31,q41,q51,q8.,q9.,qa.,qb.,qf.,qk0,qm0,qn0,qo1,qq0,qs0,qt0,qu0,qv0,qw0,r11,r21,r31,r5.,r6.,r7.,r8.,r9.,rc.,rk.,rn1,ro0,rq0,rr0,rs0,rt0,ru0,rz1,s01,s11,s2.,s9.,so0,sp0,sq0,sr0,ss0,st.,su.,sv.,sw.,sx.,tm0,tn0,to0,tp0,tq0,tr.,ts.,tt.,tu.,tv.","","di.,dj.,dk.,dl.,ee.,ef.,en.,eo.,fe0,ff0,fh0,fi0,fk1,fl1,fm.,fn1,fo1,ft.,fu.,fv.,gc0,gd0,gf0,gg0,gk.,gm1,gq.,gr.,gs.,gt.,gu.,gv.,h6.,hc.,hf.,hi.,hj1,hk1,hn0,ho0,hp0,hq.,hr.,hs.,ht.,i3.,i70,id1,ij.,il.,im.,in.,io0,ip0,iq.,j1.,j40,j50,jb1,jg.,jh.,ji.,jj.,jk.,jl.,jm.,jn.,jo0,jq.,k20,k30,k40,k50,kb0,kc0,kd2,ke2,kf0,kg0,kh.,ki.,kj.,kk.,kl.,km0,kp.,ky0,l00,l10,l20,l30,l90,la0,lb2,lc2,ld0,le0,lf.,lg.,lh.,li.,lj.,lk0,ln.,lw0,lx0,ly0,lz0,m70,m80,m90,ma0,mb0,mc0,md.,me.,mf.,mg0,mh0,mu0,mv0,mw0,mx0,n50,n60,n70,n80,n90,na0,nb.,nc.,nd.,nu1,nv1,nw1,nx1,ny1,nz1,o01,o11,o30,o40,o50,o60,o70,o80,o9.,oa.,ob.,os0,ot0,p10,p20,p30,p40,p50,p60,p7.,p8.,p9.,pm.,pn.,po.,pp.,pq0,pr0,pt0,pz0,q00,q10,q20,q30,q40,q5.,q6.,q7.,qk.,ql.,qm.,qn.,qo0,qp0,qr0,qx0,qy0,qz0,r00,r10,r20,r3.,r4.,rm0,rn0,rp0,rv0,rw0,rx0,ry0,rz0,s00,s1.,sk0,sl0,sm0,sn0,st0,su0,sv0,sw0,sx0,sy0,tj0,tk0,tl0,tr0,ts1,tt0,tu0,tv1","","fd1,fe1,ff.,fg1,fh1,fi.,fj1,fl.,fm1,fo.,g91,ga1,gb1,gc1,gd.,ge1,gf1,gg.,gh1,gj.,gk1,gn1,go1,gp1,h71,h81,h91,ha1,hb.,hc1,hd1,he.,hf1,hh.,hi1,hl1,hm1,hn1,ho.,hp.,i10,i20,i51,i61,i71,i82,i92,id0,ie0,if0,ig0,ih2,ii2,ij0,ik0,il1,im0,io.,ip.,ix0,iy0,j31,jb0,jc0,jd0,je0,jf0,jg0,jh0,ji0,jj1,jk0,jo.,ju0,k11,kd0,ke0,kh1,ki0,km.,ks0,kz1,lb0,lc0,lf1,lg0,lk.,lr0,lw.,lx.,mg.,mh.,mu.,mv.,nu0,nv0,nw0,nx0,ny0,nz0,o00,o10","","fc1,fe.,ff1,fh.,fi0,fj0,fk.,fl0,fm0,fn.,g9.,gc.,gd1,gf.,gg0,gh0,gi.,gj0,gk0,gl.,gm.,gn.,go.,gp.,h7.,ha.,hb1,hd.,he0,hf0,hg.,hh0,hi0,hj.,hk.,hl.,hm.,hn.,i1.,i2.,i4.,i5.,i81,i91,ia1,ib1,ih0,ii0,il.,im.,ix.,iy.,j2.,j3.,j4.,j51,j61,j71,j81,j91,jj.,jk.,ju.,k10,k22,k32,kh.,ki.,kk0,ks.,kz0,l02,l12,lf.,lg.,lj0,lr.,lw0,lx0,mh0,mu0,mv0,nf0,ns0,nt0,nz1,o01,o11,o21,o31,o41,o51,o61,o7.,o8.,od0,oq0,or0,p5.,p6.,p90,pa0,po0,pp0,q3.,q4.,q50,q60,qm0,qn0,r1.,r2.,rk0,rl0,rz.,s0.,si0,sj0,sx.,sy.,th1,ti0,tk1,ts0,tu.,tv.","","dg0,dh0,di0,dj0,dk0,dl0,dm0,dn0,do0,dp0,ec0,ed0,fc.,fd.,fi1,fj1,fl1,fm1,fo1,fp1,g91,gc1,gg1,gh1,gj1,gk1,gm1,gn1,go1,gp1,gr0,gs0,h20,h30,h71,ha1,he1,hf1,hh1,hi1,hk1,hl1,hm1,hn1,i00,i40,i51,i60,i70,i82,i92,ia0,ib0,ih2,ii2,ij1,ik1,il1,im0,j20,j31,j40,j50,j60,j70,j80,j90,jj1,jk0,k11,k20,k30,kh1,ki0,kk.,kz1,l00,l10,lf1,lg0,lj.,lw.,lx.,mh.,mu.,mv.,nf.,ns.,nt.,nz0,o00,o10,o20,o30,o40,o50,o60,o70,o80,od.,oq.,or.,p50,p60,p9.,pa.,po.,pp.,q30,q40,q5.,q6.,qm.,qn.,r10,r20,rk.,rl.,rz0,s00,si.,sj.,sx0,sy0,th.,ti.,tj1,tk0,tm1,tu0,tv0","","dg.,dh.,di.,dj.,dk.,dl.,dm.,dn.,do.,dp.,ec.,ed.,fe0,ff0,fg.,fh0,fi0,fj.,fk1,fm.,fn1,fp.,g9.,ga.,gb.,gc0,gd0,ge.,gf0,gg0,gh.,gi1,gk.,gl1,gn.,go.,gp.,gr.,gs.,h2.,h3.,h7.,h8.,h9.,ha0,hb0,hc.,hd0,he0,hf.,hg1,hi.,hj1,hl.,hm.,hn0,ho0,hp0,i0.,i50,i80,i90,id1,ie1,if1,ig1,ih1,ii1,ij.,ik.,il.,im.,io0,ip0,j30,jb1,jc1,jd1,je1,jf1,jg.,jh.,ji.,jj.,jk.,jo0,k10,kd2,ke2,kh.,ki.,km0,kz0,lb2,lc2,lf.,lg.,lk0,lw0,lx0,mg0,mh0,mu0,mv0,nu1,nv1,nw1,nx1,ny1,nz1,o01,o11,tj0,tm0,ts1,tv1","","fd1,fe1,ff.,fg1,fh1,fi.,fj1,fl.,fm1,fo.,g91,ga1,gb1,gc1,gd.,ge1,gf1,gg.,gh1,gj.,gk1,gn1,go1,gp1,h71,h81,h91,ha1,hb.,hc1,hd1,he.,hf1,hh.,hi1,hl1,hm1,hn1,ho.,hp.,i10,i20,i51,i61,i71,i82,i92,id0,ie0,if0,ig0,ih2,ii2,ij0,ik0,il1,im0,io.,ip.,ix0,iy0,j31,jb0,jc0,jd0,je0,jf0,jg0,jh0,ji0,jj1,jk0,jo.,ju0,k11,kd0,ke0,kh1,ki0,km.,ks0,kz1,lb0,lc0,lf1,lg0,lk.,lr0,lw.,lx.,mg.,mh.,mu.,mv.,nu0,nv0,nw0,nx0,ny0,nz0,o00,o10","","fc1,fe.,ff1,fh.,fi0,fj0,fk.,fl0,fm0,fn.,g9.,gc.,gd1,gf.,gg0,gh0,gi.,gj0,gk0,gl.,gm.,gn.,go.,gp.,h7.,ha.,hb1,hd.,he0,hf0,hg.,hh0,hi0,hj.,hk.,hl.,hm.,hn.,i1.,i2.,i4.,i5.,i81,i91,ia1,ib1,ih0,ii0,il.,im.,ix.,iy.,j2.,j3.,j4.,j51,j61,j71,j81,j91,jj.,jk.,ju.,k10,k22,k32,kh.,ki.,kk0,ks.,kz0,l02,l12,lf.,lg.,lj0,lr.,lw0,lx0,mh0,mu0,mv0,nf0,ns0,nt0,nz1,o01,o11,o21,o31,o41,o51,o61,o7.,o8.,od0,oq0,or0,p5.,p6.,p90,pa0,po0,pp0,q3.,q4.,q50,q60,qm0,qn0,r1.,r2.,rk0,rl0,rz.,s0.,si0,sj0,sx.,sy.,th1,ti0,tk1,ts0,tu.,tv.","","dg0,dh0,di0,dj0,dk0,dl0,dm0,dn0,do0,dp0,ec0,ed0,fc.,fd.,fi1,fj1,fl1,fm1,fo1,fp1,g91,gc1,gg1,gh1,gj1,gk1,gm1,gn1,go1,gp1,gr0,gs0,h20,h30,h71,ha1,he1,hf1,hh1,hi1,hk1,hl1,hm1,hn1,i00,i40,i51,i60,i70,i82,i92,ia0,ib0,ih2,ii2,ij1,ik1,il1,im0,j20,j31,j40,j50,j60,j70,j80,j90,jj1,jk0,k11,k20,k30,kh1,ki0,kk.,kz1,l00,l10,lf1,lg0,lj.,lw.,lx.,mh.,mu.,mv.,nf.,ns.,nt.,nz0,o00,o10,o20,o30,o40,o50,o60,o70,o80,od.,oq.,or.,p50,p60,p9.,pa.,po.,pp.,q30,q40,q5.,q6.,qm.,qn.,r10,r20,rk.,rl.,rz0,s00,si.,sj.,sx0,sy0,th.,ti.,tj1,tk0,tm1,tu0,tv0","","dg.,dh.,di.,dj.,dk.,dl.,dm.,dn.,do.,dp.,ec.,ed.,ff.,fg.,fi.,fj.,fl.,fm.,fo.,fp.,g9.,ga.,gb.,gc.,gd.,ge.,gg.,gh.,gj.,gk.,gm.,gn.,go.,gp.,gr.,gs.,h2.,h3.,h7.,h8.,h9.,ha0,hb0,hc0,hd0,he0,hf0,hg0,hh0,hi0,hk.,hl.,hm.,hn.,i0.,i4.,i5.,i6.,i7.,i80,i90,ih0,ii0,ij0,ik.,il.,im.,j2.,j3.,j4.,j5.,jk1,jl1,jm1,jn1,jo1,k0.,k1.,k2.,k3.,ki1,kj1,kk1,kl1,km1,kn1,ky.,kz.,l0.,l1.,lf0,lg1,lh1,li1,lj1,lk1,ll1,ly.,lz.,md0,me1,mf1,mg1,mh1,mi1,mj1,mw.,mx.,my2,mz2,n62,n72,nb0,nc1,nu.,nv.,nw2,nx2,o42,o52,o90,oa1,os.,ot1,p71,p81,p91,pa1,pb1,pc1,pr1,pw1,q11,q51,q61,q71,q81,q91,qa1,qn0,qp1,qu1,qz1,r31,r41,r51,r61,r71,r81,rk0,rl0,rn1,rs1,rx1,s10,si0,sj0,sl.,sq.,sr.,ss.,st.,su.,sv.,sz0,tj.,tm0,to.,tp.,tq.,tr.,ts.,tt.,tw0","","h80,h90,hj0,hk0,hl0,hm0,hn0,i61,i70,ik0,il0,j40,j50,jj0,jk.,jl.,jm.,jn.,jo.,k20,k30,kh0,ki.,kj.,kk.,kl.,km.,kn.,l00,l10,lg.,lh.,li.,lj.,lk.,ll.,ly0,lz0,m02,m12,ma2,mb2,me.,mf.,mg.,mh.,mi.,mj.,ms0,mt0,mu0,mv0,mw0,mx0,n60,n70,n82,n92,nc0,nd0,ne0,nf0,nq0,nr0,ns0,nt0,nu0,nv0,nw0,nx0,o40,o50,oa0,ob0,oc0,od0,oo0,op0,oq0,or0,os0,ot0,p70,p80,p90,pa0,pb0,pc.,pm0,pn0,po0,pp0,pr0,pw0,q10,q50,q60,q70,q80,q90,qa.,qn.,qp0,qu0,qz0,r30,r4.,r5.,r6.,r7.,r8.,rk.,rl.,rn0,rs0,rx0,si.,sj.,sk1,sl1,sm.,sn.,so1,sp1,su1,sv1,sw.,sx.,sy1,sz1,ti0,tj0,tk.,tl.,ts0,tt0,tu.,tv.,tx0","7q0,7r0,7s0,7t0,860,870,880,890,8o0,8p0,8q0,8r0,940,950,960,970,9m0,9n0,9o0,9p0,9q0,9r0,9s0,9t0,9u0,9v0,9w0,9x0,9y0,9z0,a00,a10,a20,a30,a40,a50,ak0,al0,am0,an0,ao0,ap0,aq0,ar0,as0,at0,au0,av0,aw0,ax0,ay0,az0,b00,b10,b20,b30,bk0,bl0,bm2,bn2,bo0,bp0,bq0,br0,bs0,bt0,bu0,bv0,bw2,bx2,by0,bz0,ci0,cj0,ck2,cl2,cm0,cn0,co0,cp0,cq0,cr0,cs0,ct0,cu2,cv2,cw0,cx0,dg0,dh0,di2,dj2,dk0,dl0,dm0,dn0,do0,dp0,dq0,dr0,ds2,dt2,du0,dv0,ee0,ef0,eg2,eh2,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq2,er2,es0,et0,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo0,fp0,fq0,fr0,ga0,gb0,gc0,gd0,ge0,gf0,gg0,gh0,gi0,gj0,gk0,gl0,gm0,gn0,go0,gp0,i60,m00,m10,ma0,mb0,ms.,mt.,mu.,mv.,my.,mz.,n2.,n3.,n4.,n5.,n8.,n9.,nc.,nd.,ne.,nf.,nq.,nr.,ns.,nt.,nw.,nx.,o0.,o1.,o2.,o3.,o6.,o7.,oa.,ob.,oc.,od.,oo.,op.,oq.,or.,ou.,ov.,oy.,oz.,p0.,p1.,p4.,p5.,p8.,p9.,pa.,pb.,pm.,pn.,po.,pp.,ps.,pt.,pw.,px.,py.,pz.,q2.,q3.,q6.,q7.,q8.,q9.,qq.,qr.,qu.,qv.,qw.,qx.,r0.,r1.,rm.,rn.,ro.,rp.,rq.,rr.,rs.,rt.,ru.,rv.,rw.,rx.,ry.,rz.,s0.,s1.,sk.,sl.,so.,sp.,su.,sv.,sy.,sz.,ti.,tj.,tm.,tn.,ts.,tt.,tw.,tx.","5x0,5y0,5z0,600,670,680,690,6a0,6v0,6w0,6x0,6y0,750,760,770,780,7q.,7r.,7s.,7u0,7v0,7w0,830,840,850,87.,88.,89.,8o.,8p.,8q.,8s0,8t0,8u0,910,920,930,95.,96.,97.,9m.,9n.,a4.,a5.,ak.,al.,b2.,b3.,di0,dj0,ds0,dt0,eg0,eh0,eq0,er0,l2.,l3.,l6.,l7.,l8.,l9.,lc.,ld.,m0.,m1.,m4.,m5.,m6.,m7.,ma.,mb.,os.,ot.,ow.,ox.,p2.,p3.,p6.,p7.,pq.,pr.,pu.,pv.,q0.,q1.,q4.,q5.,qo.,qp.,qs.,qt.,qy.,qz.,r2.,r3.","290,2c0,2f0,380,3a0,3c0,520,530,540,550,560,570,580,590,5x.,5y.,5z.,610,620,630,640,650,660,68.,69.,6a.,6v.,6w.,6x.,6z0,700,710,720,730,740,76.,77.,78.,7t.,7u.,7v.,7x0,7y0,7z0,800,810,820,84.,85.,86.,8q0,8v0,8w0,8x0,8y0,8z0,900,950,ao2,ap2,ay2,az2,ck0,cl0,cu0,cv0,k4.,k5.,k8.,k9.,ka.,kb.,ke.,kf.,nu.,nv.,ny.,nz.,o4.,o5.,o8.,o9.","b0,g0,k0,1a0,1h0,29.,2c.,2f.,38.,3a.,3c.,4z0,500,510,53.,54.,55.,56.,57.,58.,5a0,5b0,5c0,5x0,5y0,5z0,61.,62.,63.,64.,65.,66.,680,690,6a0,6v0,6w0,6x0,6z.,70.,71.,72.,73.,74.,760,770,780,7t0,7u0,7v0,7x.,7y.,7z.,80.,81.,82.,840,850,860","b.,g.,k.,1a.,1h.,4z.,50.,51.,52.,59.,5a.,5b.,5c.,5x.,5y.,5z.,60.,67.,68.,69.,6a.,6t0,6u0,6x.,6y.,75.,76.,790,7a0,7r0,7s0,7v.,7w.,83.,84.,870,880,8p0,8t.,8u.,8v.,8w.,8x.,8y.,8z.,90.,91.,92.,960,9n0,a40,ao0,ap0,ay0,az0,ck2,cl2,cu2,cv2,k40,k50,k80,k90,ka0,kb0,ke0,kf0,nu0,nv0,ny0,nz0,o40,o50,o80,o90","6t.,6u.,6v.,6w.,77.,78.,79.,7a.,7r.,7s.,7t.,7u.,85.,86.,87.,88.,8p.,8q.,8r.,8s.,93.,94.,95.,96.,9n.,9o.,9p.,9q.,9r.,9s.,9t.,9u.,9v.,9w.,9x.,9y.,9z.,a0.,a1.,a2.,a3.,a4.,am.,an.,ao.,ap.,aq.,ar.,as.,at.,au.,av.,aw.,ax.,ay.,az.,b0.,b1.,bk.,bl.,bm.,bn.,bo.,bp.,bq.,br.,bs.,bt.,bu.,bv.,bw.,bx.,by.,bz.,ck0,cl0,cu0,cv0,cx.,eg2,eh2,eq2,er2,fe2,ff2,fo2,fp2,gc2,gd2,gm2,gn2,h40,h50,h60,h70,ha2,hb2,hk2,hl2,ho0,hp0,hq0,hr0,i20,i30,i40,i50,i82,i92,ii2,ij2,im0,in0,io0,ip0,j00,j10,j20,j30,jk0,jl0,jm0,jn0,jy0,jz0,k00,k10,ki0,kj0,kk0,kl0,kw0,kx0,ky0,kz0,l20,l30,l60,l70,l80,l90,lc0,ld0,lg0,lh0,li0,lj0,lv0,lw0,lx0,m00,m10,m40,m50,m60,m70,ma0,mb0,me0,mf0,mg0,mu0,mv0,my0,mz0,n20,n30,n40,n50,n80,n90,nc0,nd0,nw0,nx0,o00,o10,o20,o30,o60,o70,os0,ot0,ou0,ov0,ow0,ox0,oy0,oz0,p00,p10,p20,p30,p40,p50,p60,p70,pq0,pr0,ps0,pt0,pu0,pv0,pw0,px0,py0,pz0,q00,q10,q20,q30,q40,q50,qn0,qo0,qp0,qr0,qs0,qt0,qu0,qy0,qz0,r00,r20,r30,r40,rl0,rm0,rp0,rq0,rx0,ry0,s10,s20,sj0,sk0,sl0,sn0,so0,sp0,su0,sv0,sw0,sy0,sz0,t00,ti0,tj0,tm0,tn0,ts0,tt0,tw0,tx0","ci.,cj.,ck.,cl.,cm.,cn.,co.,cp.,cq.,cr.,cs.,ct.,cu.,cv.,cw.,dg.,dh.,di.,dj.,dk.,dl.,dm.,dn.,do.,dp.,dq.,dr.,ds.,dt.,du.,dv.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,gc0,gd0,gm0,gn0,h4.,h5.,h6.,h7.,ha0,hb0,hk0,hl0,ho.,hp.,hq.,hr.,i2.,i3.,i4.,i5.,im.,in.,io.,ip.,j0.,j1.,j2.,j3.,j62,j72,jg2,jh2,jk.,jl.,jm.,jn.,jy.,jz.,k0.,k1.,k42,k52,ke2,kf2,ki.,kj.,kk.,kl.,kw.,kx.,ky.,kz.,lg.,lh.,li.,lj.,lu0,mh0,ms0,mt0,ne0,nf0,nq0,nr0,ns0,nt0,oa0,ob0,oc0,od0,oo0,op0,oq0,or0,p80,p90,pa0,pb0,qq0,qv0,qw0,qx0,r10,rr0,rs0,rt0,ru0,rv0,rw0","i80,i90,ii0,ij0,j82,jf2,jy0,jz0,k00,k10,k40,k50,ke0,kf0,ki0,kj0,kk0,kl0,kw0,kx0,ky0,kz0,lg0,lh0,li0,lj0,nq.,nr.,ns.,nt.,oa.,ob.,oc.,od.,oo.,op.,oq.,or.,p8.,p9.,pa.,pb.,qn.,r4.,rl.,rn0,rp.,rs.,rt.,ru.,rv.,ry.,s00,s2.,sj.,sn.,sw.,t0.","ee1,ef1,eg1,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,fc1,fd1,fe1,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo0,fp0,fq0,fr0,ga1,gb1,gc1,gf2,gg2,gn2,go2,h81,h91,ha1,hd2,he2,hl2,hm2,i21,i31,i41,i50,im0,in0,io0,j01,j11,j21,j30,j60,j70,j80,jf0,jg0,jh0,jk0,jl0,jm0,jy1,jz1,k01,kl.,kw1,kx1,ky1,lj.,lu.,lv.,lw.,lx.,ly1,lz1,m01,me.,mf.,mg.,mh.,ms.,mt.,mu.,mv.,mw1,mx1,my1,nc.,nd.,ne.,nf.,nu1,nv1,nw1,os1,ot1,ou1,pq1,pr1,ps1,qo1,qp1,qq.,qr.,qs.,qv.,qw.,qz.,r0.,r1.,rm1,rn1,ro1,rq.,rs0,rv0,rx.,rz0,sk.,sl1,sm1,so.,sq0,st0,sv.,sx0,sz.,ti.,tj.,tm.,to0,tr0,tt.,tw.,tx.","ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,gf0,gg0,gn0,go0,i2.,i3.,i4.,i5.,i61,i71,i81,ib2,ic2,ij2,ik2,im.,in.,io.,lu1,lv1,lw1,lx0,ly0,lz0,m00,me0,mf0,mg0,qo.,qq1,r10,r3.,rm.,s1.,tj1,tk1,tv0,tw0","fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,hd0,he0,hl0,hm0,j0.,j1.,j2.,j3.,j41,j51,j61,j92,ja2,jh2,ji2,jk.,jl.,jm.,ms1,mt1,mu1,mv0,mw0,mx0,my0,nc0,nd0,ne0,qo1,qr0,qs0,qv0,qw0,qz0,r00,r30,rm1,ro.,rq0,rs.,rv.,rx0,rz.,s10,sk1,so0,sv0,sz0","","em0,en0,eo0,ep0,eq0,er0,es0,et0,fc1,fd1,fe1,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo0,fp0,fq0,fr0,gn2,go2,hd2,he2,hl2,hm2,ho0,hp0,hq0,ij0,ik0,im0,in0,io0,j90,ja0,jh0,ji0,jk0,jl0,jm0,jy.,jz.,k0.,k1.,k21,k31,k41,lg.,lh.,li.,me.,mf.,mg.,nc.,nd.,ne.,nq1,nr1,ns1,nt0,nu0,nv0,nw0,qo.,qr.,qs.,qv.,qw.,qz.,r0.,r1.,r40,rm.,ro1,rq.,rs0,rv0,rx.,s0.,s20,sk.,so.,sv.,sx.,sy.,t00,tv.,tw.","","em.,en.,eo.,ep.,eq.,er.,es.,et.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,gn0,go0,hd0,he0,hl0,hm0,ho.,hp.,hq.,ij2,ik2,im.,in.,io.,j92,ja2,jh2,ji2,jk.,jl.,jm.,jy1,jz1,k01,k10,k20,k30,k40,lg0,lh0,li0,me0,mf0,mg0,nc0,nd0,ne0,nq.,nr.,ns.,nt.,nu1,nv1,nw1,qo1,qr0,qs0,qv0,qw0,qz0,r00,r10,r4.,rm1,ro.,rq0,rs.,rv.,rx0,s00,s2.,sk1,so0,sv0,sx0,sy0,t0.,tv0,tw0","","ee1,ef1,eg1,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,fc1,fd1,fe1,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo0,fp0,fq0,fr0,gf2,gg2,h41,h51,h61,h70,h80,h90,ha0,hd2,he2,hl2,hm2,i21,i31,i41,i50,i60,i70,i80,ib0,ic0,j01,j11,j21,j30,j40,j50,j60,j90,ja0,jh0,ji0,ki.,kj.,kk.,kw.,kx.,ky.,kz.,l01,l11,lu.,lv.,lw.,lx.,ly1,lz1,ms.,mt.,mu.,mv.,mw1,mx1,nw0,oa0,ob0,oc0,or1,ot0,ou0,pp1,pr0,ps0,qm1,qn1,qp.,qq.,qr.,qs.,qv.,qw.,qz.,r0.,r3.,rk1,rl1,rm.,rn.,rq.,rs0,rv0,rx.,rz0,s1.,si1,sj1,sk.,sl.,sm.,so.,sv.,sz.,tj.,tk.","","ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,gf0,gg0,h4.,h5.,h6.,h7.,h81,h91,ha1,hd0,he0,hl0,hm0,i2.,i3.,i4.,i5.,i61,i71,i81,ib2,ic2,j0.,j1.,j2.,j3.,j41,j51,j61,j92,ja2,jh2,ji2,ki0,kj0,kk0,kw1,kx1,ky1,kz0,l00,l10,lu1,lv1,lw1,lx0,ly0,lz0,ms1,mt1,mu1,mv0,mw0,mx0,nw1,oa.,ob.,oc.,or.,ot1,ou1,pp.,pr1,ps1,qm.,qn.,qp1,qq1,qr0,qs0,qv0,qw0,qz0,r00,r30,rk.,rl.,rm1,rn1,rq0,rs.,rv.,rx0,rz.,s10,si.,sj.,sk1,sl1,sm1,so0,sv0,sz0,tj1,tk1","","ee1,ef1,eg1,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,fc1,fd1,fe1,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo0,fp0,fq0,fr0,gf2,gg2,gn2,go2,hd2,he2,hl2,hm2,i21,i31,i41,i50,i60,i70,i80,ib0,ic0,ij0,ik0,im0,in0,io0,j01,j11,j21,j30,j40,j50,j60,j90,ja0,jh0,ji0,jk0,jl0,jm0,lu.,lv.,lw.,lx.,ly1,lz1,m01,me.,mf.,mg.,ms.,mt.,mu.,mv.,mw1,mx1,my1,nc.,nd.,ne.,qq.,qr.,qs.,qv.,qw.,qz.,r0.,r1.,ro1,rq.,rs0,rv0,rx.,rz0,sk.,so.,sv.,sz.,tj.,tk.,tv.,tw.","","ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,fr.,ga0,gb0,gc0,gf0,gg0,gn0,go0,h80,h90,ha0,hd0,he0,hl0,hm0,i2.,i3.,i4.,i5.,i82,i92,ii2,ij2,im.,in.,io.,j0.,j1.,j2.,j3.,j62,j72,jg2,jh2,jk.,jl.,jm.,jy0,jz0,k00,kl0,kw0,kx0,ky0,lj0,lu0,lv0,lw0,lx0,ly0,lz0,m00,me0,mf0,mg0,mh0,ms0,mt0,mu0,mv0,mw0,mx0,my0,nc0,nd0,ne0,nf0,nu0,nv0,nw0,os0,ot0,ou0,pq0,pr0,ps0,qn0,qo0,qp0,qq0,qr0,qs0,qv0,qw0,qz0,r00,r10,r40,rl0,rm0,rn.,ro.,rp0,rq0,rr.,rs.,rv.,rw.,rx0,ry0,rz.,s0.,s20,sj0,sk0,sl.,sm.,sn0,so0,sq.,st.,sv0,sw0,sx.,sy.,sz0,t00,th0,ti0,tm0,to.,tr.,tt0,tx0,ty0","","ed0,ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq1,er1,es1,fb0,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo1,fp1,fq1,g90,ga2,gb2,gi2,gj2,gm1,gn1,go1,gp.,h70,h82,h92,hg2,hh2,hk1,hl1,hm1,hn.,i20,i30,i40,i50,i80,i90,ii0,ij0,im1,in1,io1,j00,j10,j20,j30,j60,j70,jg0,jh0,jk1,jl1,jm1,ki1,kj1,kk1,kl.,lg1,lh1,li1,lj.,lu.,lv.,lw.,ma1,mb1,mc1,md.,me.,mf.,mg.,mh.,ms.,mt.,mu.,n81,n91,na1,nb.,nc.,nd.,ne.,nf.,nt0,o61,o71,o81,o9.,or0,p41,p51,p61,p7.,pp0,q21,q31,q41,q5.,qp.,qq.,qr.,qu.,qv.,qy.,qz.,r0.,r11,r21,r3.,r4.,rn0,rp.,rr0,ru0,rv0,rx.,ry1,rz1,s01,s1.,s2.,sj.,sl0,sn.,ss0,st0,su.,sv.,sw1,sx1,sz.,t0.,th.,ti.,tq0,tr0,ts.,tt.,tx.,ty.","ed.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,ga0,gb0,gi0,gj0,i2.,i3.,i4.,i62,i72,ie2,if2,ii1,ij1,ik1,il.,im.,in.,io.,lu0,lv0,lw0,ma0,mb0,mc0,md0,me1,mf1,mg1,qn.,qp0,r01,r2.,rl.,s0.,ti0,tj0,tu1,tv1","fb.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,h80,h90,hg0,hh0,j0.,j1.,j2.,j42,j52,jc2,jd2,jg1,jh1,ji1,jj.,jk.,jl.,jm.,ms0,mt0,mu0,n80,n90,na0,nb0,nc1,nd1,ne1,qn0,qq0,qr0,qu0,qv0,qy0,qz0,r21,rl0,rn.,rp0,rr.,ru.,rw0,ry.,s01,sj0,sn0,su0,sy1","","ed0,ee0,ef0,eg0,eh0,ei0,ej0,ek0,fb0,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo1,fp1,fq1,ga2,gb2,h40,h50,h60,h82,h92,hg2,hh2,i20,i30,i40,i60,i70,j00,j10,j20,j40,j50,jc0,jd0,ke1,kf1,kg1,kh.,ki.,kj.,kk.,kw.,kx.,ky.,lu.,lv.,lw.,ms.,mt.,mu.,o60,o70,o80,o90,oa1,ob1,oc1,qm0,qp.,qq.,qr.,qu.,qv.,qy.,qz.,r2.,rk0,rm.,rp.,rr0,ru0,rw.,ry1,s0.,si0,sk.,sl.,sn.,su.,sy.,ti.,tj.","","ed.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,fb.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,ga0,gb0,h4.,h5.,h6.,h80,h90,hg0,hh0,i2.,i3.,i4.,i62,i72,j0.,j1.,j2.,j42,j52,jc2,jd2,ke0,kf0,kg0,kh0,ki1,kj1,kk1,kw0,kx0,ky0,lu0,lv0,lw0,ms0,mt0,mu0,o61,o71,o81,o9.,oa.,ob.,oc.,qm.,qp0,qq0,qr0,qu0,qv0,qy0,qz0,r21,rk.,rm0,rp0,rr.,ru.,rw0,ry.,s01,si.,sk0,sl0,sn0,su0,sy1,ti0,tj0","","ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq1,er1,es1,fb0,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo1,fp1,fq1,gi2,gj2,h82,h92,hg2,hh2,hk0,hl0,hm0,hn0,ho1,hp1,hq1,ie0,if0,ii0,ij0,ik0,il0,im1,in1,io1,j40,j50,jc0,jd0,jg0,jh0,ji0,jj0,jk1,jl1,jm1,jy.,jz.,k0.,ld1,le1,lf.,lg.,lh.,li.,mb1,mc1,md.,me.,mf.,mg.,n91,na1,nb.,nc.,nd.,ne.,nq0,nr0,ns0,o60,p40,p50,p71,q20,q30,q51,qn.,qq.,qr.,qu.,qv.,qy.,qz.,r0.,r1.,r31,r41,rl.,rn0,rp.,rr0,ru0,rw.,rz.,s0.,s11,s21,sj.,sn.,su.,sw.,sx.,sy.,sz1,t01,tu.,tv.","","ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,fb.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,gi0,gj0,h80,h90,hg0,hh0,hk1,hl1,hm1,hn.,ho.,hp.,hq.,ie2,if2,ii1,ij1,ik1,il.,im.,in.,io.,j42,j52,jc2,jd2,jg1,jh1,ji1,jj.,jk.,jl.,jm.,jy0,jz0,k00,ld0,le0,lf0,lg1,lh1,li1,mb0,mc0,md0,me1,mf1,mg1,n90,na0,nb0,nc1,nd1,ne1,nq.,nr.,ns.,o61,p41,p51,p7.,q21,q31,q5.,qn0,qq0,qr0,qu0,qv0,qy0,qz0,r01,r11,r3.,r4.,rl0,rn.,rp0,rr.,ru.,rw0,rz1,s01,s1.,s2.,sj0,sn0,su0,sw1,sx1,sy1,sz.,t0.,tu1,tv1","","ed0,ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq1,er1,es1,fb0,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm0,fn0,fo1,fp1,fq1,ga2,gb2,gi2,gj2,h82,h92,hg2,hh2,i20,i30,i40,i60,i70,ie0,if0,ii0,ij0,ik0,il0,im1,in1,io1,j00,j10,j20,j40,j50,jc0,jd0,jg0,jh0,ji0,jj0,jk1,jl1,jm1,lu.,lv.,lw.,ma1,mb1,mc1,md.,me.,mf.,mg.,ms.,mt.,mu.,n81,n91,na1,nb.,nc.,nd.,ne.,qp.,qq.,qr.,qu.,qv.,qy.,qz.,r0.,rn0,rp.,rr0,ru0,rw.,ry1,sj.,sn.,su.,sy.,ti.,tj.,tu.,tv.","","ed.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,fb.,fc.,fd.,fe.,ff.,fg.,fh.,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fp.,fq.,ga0,gb0,gi0,gj0,gm0,gn0,go0,h80,h90,hg0,hh0,hk0,hl0,hm0,i2.,i3.,i4.,i72,i82,ih2,ii2,il.,im.,in.,io.,j0.,j1.,j2.,j52,j62,jf2,jg2,jj.,jk.,jl.,jm.,jx0,ki0,kj0,kk0,kv0,lg0,lh0,li0,lt0,lu0,lv0,lw0,ma0,mb0,mc0,md0,me0,mf0,mg0,mr0,ms0,mt0,mu0,n80,n90,na0,nb0,nc0,nd0,ne0,o60,o70,o80,p40,p50,p60,q20,q30,q40,qm0,qp0,qq0,qr0,qu0,qv0,qy0,qz0,r00,r10,r20,r30,rk0,rm.,rn.,ro0,rp0,rq.,rr.,ru.,rv.,rw0,rx0,ry.,rz.,s00,s10,si0,sj0,sk.,sl.,sm0,sn0,sp.,ss.,su0,sv0,sw.,sx.,sy0,sz0,tg0,th0,tl0,tn.,tq.,ts0,tw0,tx0","","dm0,dn0,do0,dp0,dq0,dr0,ds0,dt0,du0,ed0,ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,fb0,fc0,fd0,fe0,ff0,fg0,fh0,fi0,fj0,fk0,fl0,fm2,fn0,fo0,fp2,fq0,ga2,gd2,gl2,gm2,h92,ha2,i70,i80,ih0,ii0,il0,im0,in0,io0,ip0,j50,j60,jf0,jg0,jj0,jk0,jl0,jm0,jn0,jx.,jy.,jz.,k0.,kl0,kv.,lj0,lt.,md.,me.,mf.,mg.,mr.,nb.,nc.,nd.,ne.,nq0,nr0,ns0,o90,or.,p70,p80,pp.,q2.,q3.,q4.,q50,q60,qm.,qn.,qq.,qr.,qu.,qv.,qw.,qx.,r0.,r1.,r2.,r40,rk.,rl.,rm0,rn0,ro.,rp.,rq0,rr0,s0.,s20,si.,sj.,sk0,sl0,sm.,sn.,sp0,st.,sy.,t00,tg.,th.,ti0,tj0,tl.,tn0,tr.,tt0,tw.,tx.","dl0,du.,ec0,es.,fa0,fl2,fm0,fo2,fp0,fq.,g80,g92,ga0,gc2,gd0,gk2,gm0,go.,h60,h82,ha0,hm.,i40,ip.,j20,jn.,k00,kl.,kw.,kx.,lj.,oa0,oo0,op0,oq0,or0,q20,qy.,r00,rw.,ry0,su.,sw0,sz.,t0.,ts.,tt.","","dl.,du0,ec.,es0,fa.,fl0,fm2,fo0,fp2,fq0,g8.,g90,ga2,gc0,gd2,gk0,gm2,go0,h6.,h80,ha2,hm0,i4.,ip0,j2.,jn0,k0.,kl0,kw0,kx0,lj0,oa.,oo.,op.,oq.,or.,q2.,qy0,r0.,rw0,ry.,su0,sw.,sz0,t00,ts0,tt0","dm.,dn.,do.,dp.,dq.,dr.,ds.,dt.,du.,ed.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,fb.,fm0,fp0,fr0,g9.,ga0,gd0,gl0,gm0,gp0,h7.,ha0,hc2,hj2,hm2,hn0,i5.,i82,i92,ii2,ij2,im.,in.,io.,ip.,j3.,jk.,jl.,jm.,jn.,jy0,jz0,k00,md0,me0,mf0,mg0,mh0,nb0,nc0,nd0,ne0,nf0,nq.,nr.,ns.,nt.,p8.,q20,q30,q40,q6.,r20,r4.,s00,s2.,sy0,t0.,tw0,tx0","ed0,ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,fb0,fr.,g90,ga2,gd2,gp.,h70,ha2,hc0,hi2,hj0,hl2,hm0,hn.,i20,i30,i40,i50,i80,i90,ih2,ij0,il.,j00,j10,j20,j30,jj.,kh.,ki.,kj.,kk.,kl.,lu.,lv.,lw.,ms.,mt.,mu.,nt0,oa0,ob0,oc0,od0,or0,p7.,pp0,q5.,qn0,qp.,qr0,qt.,qx0,qz.,r10,r3.,rl0,rp0,rv0,rx.,rz0","","ed.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,ga0,gd0,h82,h90,ha0,hb2,i2.,i3.,i4.,i72,i82,j0.,j1.,j2.,kh0,ki0,kj0,kk0,kl0,lu0,lv0,lw0,ms0,mt0,mu0,o9.,oa.,ob.,oc.,od.,p70,pp.,q50,qn.,qp0,qr.,qt0,qx.,qz0,r1.,r30,rl.,rp.,rv.,rx0,rz.","","fb.,fr0,g9.,gp0,h7.,h80,h92,hb0,hc2,hi0,hj2,hl0,hm2,hn0,i5.,i70,i92,ih0,ij2,il0,im0,in0,io0,ip0,j3.,jj0,jk0,jl0,jm0,jn0,jy.,jz.,k0.,k1.,me.,mf.,mg.,mh.,nc.,nd.,ne.,nf.,nq0,nr0,ns0,o90,or.,os.,p80,pq.,q60,qo.,qq0,qs.,qu0,qy.,r00,r2.,r40,ro0,rq.,rs0,ry0,s20","","fc.,fs0,ga.,gq0,h8.,h90,ha2,hc0,hd2,hj0,hk2,hm0,hn2,ho0,i6.,i80,ia2,ii0,ik2,in.,io.,ip.,j4.,jl.,jm.,jn.,jy0,jz0,k00,k10,me0,mf0,mg0,mh0,nc0,nd0,ne0,nf0,nq.,nr.,ns.,nt.,nu.,oa0,os0,pq0,q6.,qo0,qq.,qs0,qu.,qy0,r0.,r20,r4.,ro.,rq0,rs.,ry.,s2.","","fc0,fs.,ga0,gq.,h80,h92,ha0,hc2,hd0,hj2,hk0,hm2,hn0,ho.,i60,i82,ia0,ii2,ik0,im.,j00,j10,j20,j30,j40,jk.,ki.,kj.,kk.,kl.,ms.,mt.,mu.,mv.,nu0,ob0,oc0,od0,p8.","","dh0,di0,dj0,dk0,dl0,dm0,dn0,do0,dp0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,eu0,fc.,fe2,fh2,fs0,ga.,gd2,ge2,gm2,gp2,gq0,h8.,h90,hc0,hj0,hl2,ho0,i20,i30,i40,i50,i80,i90,ii0,ij0,im0,jk0,ki0,lu.,lv.,lw.,lx.,ly.,mw.,or0,pp0,pr.,ps.,pt.,qn0,qp.,rl0,rn.,sj0,sl.,ti.,tj.","dh.,dq0,ef.,ev0,fd.,fe0,ff2,fh0,fi2,ft0,gb.,gd0,gf2,gm0,gn2,gp0,gq2,gr0,h9.,hl0,hn2,hp0,i2.,in0,j0.,jl0,jy.,kj0,kw.,li.,lj.,nt0,p80,p90,pa0,pb0,pt0,qr0,qt.,rp0,rr.,sj.,sk.,sn0,sp.,tm.,tn.","","dh0,dq.,ef0,ev.,fd0,fe2,ff0,fh2,fi0,ft.,gb0,gd2,gf0,gm2,gn0,gp2,gq0,gr.,h90,hl2,hn0,hp.,i20,in.,j00,jl.,jy0,kj.,kw0,li0,lj0,nt.,p8.,p9.,pa.,pb.,pt.,qr.,qt0,rp.,rr0,sj0,sk0,sn.,sp0,tm0,tn0","dh.,di.,dj.,dk.,dl.,dm.,dn.,do.,dp.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,eu.,fc0,fe0,fh0,fs.,ga0,gd0,ge0,gm0,gp0,gq.,h80,h92,hc2,hj2,hl0,ho.,i2.,i3.,i4.,i5.,i82,i92,ii2,ij2,im.,j0.,j1.,j2.,j3.,jk.,kj0,kk0,kl0,lu0,lv0,lw0,lx0,ly0,ms0,mt0,mu0,mv0,mw0,oa.,ob.,oc.,od.,or.,pp.,pr0,ps0,pt0,qn.,qp0,rl.,rn0,sj.,sl0,ti0,tj0","el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,eu0,fc.,fs0,ga.,gm2,gp2,gq0,h8.,h90,ha2,hc0,hd2,hj0,hl2,ho0,i6.,i80,ia2,ii0,ij0,im0,in0,io0,ip0,j4.,jk0,jl0,jm0,jn0,jy.,jz.,k0.,k1.,k2.,mf.,mg.,mh.,nd.,ne.,nf.,nq0,nr0,ns0,nt0,oa0,os.,ot.,p80,pq.,q60,qo.,qq0,qs.,qu0,qy.,r00,r2.,r40,ro0,rq.,rs0,ry0,s20","","el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,eu.,gm0,gp0,ha0,hb2,hc2,hd0,ij2,ik2,in.,io.,ip.,jl.,jm.,jn.,jy0,jz0,k00,k10,k20,mf0,mg0,mh0,nd0,ne0,nf0,nq.,nr.,ns.,nt.,nu.,ot0,pq0,q6.,qo0,qq.,qs0,qu.,qy0,r0.,r20,r4.,ro.,rq0,rs.,ry.,s2.","","fc0,fs.,ga0,gq.,h80,ha2,hc0,hk2,hm0,ho.,i20,i30,i40,i50,i60,i82,ia0,ii2,ik0,im.,j00,j10,j20,j30,j40,jk.,ki.,kj.,kk.,kl.,lu.,lv.,lw.,lx.,ms.,mt.,mu.,mv.,nu0,ob0,oc0,od0,or0,os0,p7.,p8.,pp0,q5.,qn0,qp.,qr0,qt.,qx0,qz.,r10,r3.,rl0,rp0,rv0,rx.,rz0","","fb0,fr.,g90,gp.,h70,h92,hb0,hj2,hl0,hn.,i2.,i3.,i4.,i72,i90,ih2,ij0,il.,j0.,j1.,j2.,jj.,ki0,kj0,kk0,kl0,lu0,lv0,lw0,lx0,ms0,mt0,mu0,mv0,nt0,o9.,oa.,ob.,oc.,od.,p70,pp.,q50,qn.,qp0,qr.,qt0,qx.,qz0,r1.,r30,rl.,rp.,rv.,rx0,rz.","f90,fa0,fr0,fs0,ft0,fu0,g70,g80,gp0,gq0,gr0,gs0,h50,h60,h90,ha0,hj0,hk0,hn0,ho0,hp0,hq0,i30,i40,i70,i92,ih0,ij2,il0,im0,in0,io0,j3.,j62,j72,jg2,jh2,jj0,jy.,jz.,k0.,k1.,ki.,kj.,kk.,kl.,kw.,kx.,ky.,kz.,lg.,lh.,li.,lj.,lu.,lv.,lw.,lx.,me.,mf.,mg.,mh.,ms.,mt.,mu.,mv.,nc.,nd.,ne.,nf.,nt.,o90,or.,q60,qq0,qu0,r00,r40,rm.,ro0,rq.,rs0,rw.,ry0,s0.,s20,sk.,sm0,so.,sq0,su.,sw0,sy.,t00,ti.,tk0,tm.,to0,ts.,tu0,tw.,ty0","dv0,dw0,dx0,dy0,eb0,ec0,ed0,ee0,ef0,et0,eu0,ev0,ew0,fe.,ff.,fg.,fh.,fi.,fj.,ho.,hp.,hq.,i3.,i4.,i5.,i80,i90,im.,in.,io.,k42,k52,qr0,qv0,rm0,ro.,rq0,rs.,s30,sk0,so0,sv.,sx0,sz.,t10,t20,tt.,tv0,tx.,ty.,tz0","","cf0,cg0,ch0,ci0,cj0,cx0,cy0,cz0,d00,dd0,de0,df0,dg0,dh0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,fe0,ff0,fg0,fh0,fi0,fj0,g7.,g8.,g9.,gq.,gr.,gs.,h5.,h6.,h7.,ha2,hb2,hk2,hl2,i82,i92,j60,j70,jg0,jh0,k40,k50,ps.,pt.,pw.,px.,py.,pz.,q2.,q3.,qq.,qr.,qu.,qv.,r2.,rz0,sm.,sq.,t2.,ti0,tk.,tm0,to.,tu.,tv.,tz.","cf.,cg.,ch.,ci.,cj.,cx.,cy.,cz.,d0.,dd.,de.,df.,dg.,dh.,dv.,dw.,dx.,dy.,eb.,ec.,ed.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,eu.,ev.,ew.,fv0,g70,g80,g90,gq0,gr0,gs0,gt0,h50,h60,h70,ha0,hc2,hk0,hm2,ho0,hp0,hq0,hr0,i30,i40,i50,i80,ia2,ii0,ik2,im0,in0,io0,ip0,j4.,jk0,k2.,ki0,l0.,lg0,ly.,me0,mw.,nc0,nu.,oa0,p80,ps0,pt0,pw0,px0,py0,pz0,q20,q30,q6.,r0.,r20,r4.,rw0,ry.,rz.,s00,s2.,s3.,su0,sv0,sw.,sx.,sy0,sz0,t0.,t1.,ts0,tt0,tw0,tx0","f80,fv.,g60,gt.,h40,hb0,hc0,hl0,hm0,hr.,i20,i82,ia0,ii2,ik0,ip.,j40,j62,j72,jg2,jh2,jk.,k20,ki.,l00,lg.,ly0,me.,mw0,nc.,nu0,oa.,p8.,pp0,qn0,qr0,rl0,rn.,rp0,rr.,sj0,sl.,sn0,sp.,st0,sx0,th0,tj.,tl0,tn.,tr0,tt.,tv0,tx.","dc0,dd0,de0,df0,ea0,eb0,ec0,ed0,fi.,fj.,fk.,fl.,fm.,fn.,fo.,fu.,gs.,h4.,h5.,h6.,hq.,i2.,i3.,i4.,i72,i90,ii0,ij0,io.,j30,j52,j70,jf2,jh0,jj.,k10,kd2,ke2,kh.,kz0,lf.,lx0,md.,mv0,nb.,nt0,o9.,or0,p7.,po0,q5.,qm0,qp.,qq0,qt.,qu0,qv0,qw0,qx0,r00,r10,r3.,rj0,rk0,rm.,ro0,rq.,rv0,rx.,rz0,s1.,sg0,sh0,si0,sj.,sk.,sl0,sm0,sn.,so.,ss0,sv.,sw0,sz.,tf0,th.,ti.,tj0,tk0,tl.,tm.,tq0,ts.,tu0,tw.","","cf0,cg0,ch0,ci0,cw0,cx0,cy0,cz0,d00,dc.,dg0,du0,dv0,dw0,dx0,dy0,ea.,ee0,ef0,eg0,eh0,ei0,ej0,ek0,el0,em0,en0,eo0,ep0,eq0,er0,es0,et0,eu0,ev0,ew0,f8.,fi0,fj0,fk0,fl0,fm0,fn0,fo0,fu0,g6.,g7.,g8.,g9.,gq.,gr.,h7.,ha2,hb2,hk2,hl2,ho.,hp.,i5.,i70,i92,ii2,ij2,im.,in.,j3.,j50,j60,jf0,jg0,jj0,k1.,kd0,ke0,kh0,kz.,lf0,lx.,md0,mv.,nb0,nt.,o90,or.,p70,po.,ps.,pt.,pw.,px.,py.,pz.,q2.,q3.,q50,qm.,qq.,qt0,qu.,qv.,qw.,qx.,r0.,r1.,r30,rj.,rm0,rq0,rv.,rx0,rz.,s10,sg.,sh.,sj0,sl.,sn0,ss.,st.,sv0,sw.,sx.,sz0,tf.,tj.,tk.,tq.,tr.,ts0,tt0,tu.,tv.,tw0,tx0","","cf.,cg.,ch.,ci.,cw.,cx.,cy.,cz.,d0.,dd.,de.,df.,dg.,du.,dv.,dw.,dx.,dy.,eb.,ec.,ed.,ee.,ef.,eg.,eh.,ei.,ej.,ek.,el.,em.,en.,eo.,ep.,eq.,er.,es.,et.,eu.,ev.,ew.,f9.,fa.,fb.,fs.,ft.,fu.,i30,i40,i50,im0,in0,io0,j10,j20,j30,jk0,jl0,jm0,jz0,k00,k10,ki0,kj0,kk0,kx0,ky0,kz0,lg0,lh0,li0,pp.,ps0,pt0,pw0,px0,py0,pz0,q20,q30,qn.,qp0,qr.,rk.,rl.,rn0,ro.,rp.,rr0,si.,sj.,sk0,sl0,sm.,sn.,so0,sp0,ti0,tj0,tm0,tn0"]}};
const CLAUDE_THINKING_WORDS: string[] = ["Thinking","Sifting","Fathoming","Honing","Weighing","Pondering","Contemplating","Cogitating","Picturing","Musing","Figuring","Reckoning","Mulling","Triangulating","Crystallizing","Sleuthing","Untangling"];


const CLAUDE_ICONS = {
  cowork: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><line x1="9.5" y1="15.5" x2="16.5" y2="15.5"/><line x1="9.5" y1="10" x2="16.5" y2="10"/><line x1="9.5" y1="4.5" x2="16.5" y2="4.5"/><path d="M3.032 4.5L4.282 5.75L7 3.032"/><rect x="3.5" y="8.5" width="3" height="3" rx="0.5"/><rect x="3.5" y="14" width="3" height="3" rx="0.5"/></g></svg>',
  code: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M13.75 13.5L17.25 10L13.75 6.5"/><line x1="9" y1="16" x2="11" y2="4"/><path d="M6.25 13.5L2.75 10L6.25 6.5"/></g></svg>',
  spark: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="16" height="16" fill="#d97757"><path d="m19.6 66.5 19.7-11 .3-1-.3-.5h-1l-3.3-.2-11.2-.3L14 53l-9.5-.5-2.4-.5L0 49l.2-1.5 2-1.3 2.9.2 6.3.5 9.5.6 6.9.4L38 49.1h1.6l.2-.7-.5-.4-.4-.4L29 41l-10.6-7-5.6-4.1-3-2-1.5-2-.6-4.2 2.7-3 3.7.3.9.2 3.7 2.9 8 6.1L37 36l1.5 1.2.6-.4.1-.3-.7-1.1L33 25l-6-10.4-2.7-4.3-.7-2.6c-.3-1-.4-2-.4-3l3-4.2L28 0l4.2.6L33.8 2l2.6 6 4.1 9.3L47 29.9l2 3.8 1 3.4.3 1h.7v-.5l.5-7.2 1-8.7 1-11.2.3-3.2 1.6-3.8 3-2L61 2.6l2 2.9-.3 1.8-1.1 7.7L59 27.1l-1.5 8.2h.9l1-1.1 4.1-5.4 6.9-8.6 3-3.5L77 13l2.3-1.8h4.3l3.1 4.7-1.4 4.9-4.4 5.6-3.7 4.7-5.3 7.1-3.2 5.7.3.4h.7l12-2.6 6.4-1.1 7.6-1.3 3.5 1.6.4 1.6-1.4 3.4-8.2 2-9.6 2-14.3 3.3-.2.1.2.3 6.4.6 2.8.2h6.8l12.6 1 3.3 2 1.9 2.7-.3 2-5.1 2.6-6.8-1.6-16-3.8-5.4-1.3h-.8v.4l4.6 4.5 8.3 7.5L89 80.1l.5 2.4-1.3 2-1.4-.2-9.2-7-3.6-3-8-6.8h-.5v.7l1.8 2.7 9.8 14.7.5 4.5-.7 1.4-2.6 1-2.7-.6-5.8-8-6-9-4.7-8.2-.5.4-2.9 30.2-1.3 1.5-3 1.2-2.5-2-1.4-3 1.4-6.2 1.6-8 1.3-6.4 1.2-7.9.7-2.6v-.2H49L43 72l-9 12.3-7.2 7.6-1.7.7-3-1.5.3-2.8L24 86l10-12.8 6-7.9 4-4.6-.1-.5h-.3L17.2 77.4l-4.7.6-2-2 .2-3 1-1 8-5.5Z"/></svg>',
  menu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="18" x2="20" y2="18"></line></svg>',
  sidebarToggle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>',
  splitView: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="14" height="14" rx="3"/><line x1="10" y1="3" x2="10" y2="17"/></svg>',
  back: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>',
  forward: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
  plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
  projects: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
  artifacts: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>',
  scheduled: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
  customize: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>',
  search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
  terminal: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>',
  enter: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12.5 3.5V8.5C12.5 9.60457 11.6046 10.5 10.5 10.5H3.5M3.5 10.5L6.5 7.5M3.5 10.5L6.5 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  stop: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="7.5" stroke="#ffffff" stroke-width="1.5" fill="none"/><rect x="7" y="7" width="6" height="6" rx="1.2" fill="#ffffff"/></svg>',
  gear: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
  globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10z"></path></svg>',
  info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#58a6ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
  chevronDown: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>',
  chevronRight: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
  folder: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
  folderPlus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line></svg>',
  laptop: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="2" y1="20" x2="22" y2="20"></line></svg>',
  paperclip: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l7.88-7.88"/></svg>',
  slash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="17" x2="15" y2="7"/></svg>',
  connectors: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  plugin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>',
  help: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
  chat: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.2A2.2 2.2 0 0 1 5.7 3h8.6a2.2 2.2 0 0 1 2.2 2.2v6.1a2.2 2.2 0 0 1-2.2 2.2H8.4l-3.6 3v-3H5.7a2.2 2.2 0 0 1-2.2-2.2V5.2z"/></svg>',
  worktree: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="6" r="3"></circle><circle cx="19" cy="6" r="3"></circle><circle cx="12" cy="18" r="3"></circle><path d="M5 9v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"></path><line x1="12" y1="14" x2="12" y2="15"></line></svg>',
  pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"></path><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path></svg>',
  editPencil: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>',
  fork: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><circle cx="18" cy="6" r="3"></circle><path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9"></path><path d="M12 12v3"></path></svg>',
  diff: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v14"></path><path d="M5 10h14"></path><path d="M5 21h14"></path></svg>',
  codex: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"></rect><polyline points="8 9 11.5 12 8 15"></polyline><line x1="13" y1="15" x2="16.5" y2="15"></line></svg>',
  exportDoc: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>',
  copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  cxHomeFill: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M9.99957 2.49219C10.2762 2.49219 10.5529 2.52845 10.8223 2.60099C11.4643 2.77388 12.0243 3.22178 12.8506 3.85978L15.9336 6.23966C16.4744 6.65718 16.8499 6.93963 17.1231 7.30704C17.3536 7.61713 17.5254 7.96732 17.6299 8.33927C17.7434 8.74335 17.7481 9.17165 17.7481 9.76662L17.7481 13.9994C17.7481 14.4544 17.7481 14.8359 17.7227 15.1469C17.6966 15.4659 17.6397 15.7695 17.4932 16.057C17.2697 16.4955 16.9132 16.8521 16.4746 17.0756C16.1871 17.2221 15.8835 17.279 15.5645 17.3051C15.2566 17.3302 14.8796 17.3305 14.4304 17.3305H12.708C12.341 17.3304 12.0433 17.0324 12.043 16.6654V14.1654C12.043 13.0369 11.1276 12.1215 9.99906 12.1215C8.87075 12.1217 7.95609 13.0371 7.95609 14.1654V16.6654C7.95582 17.0325 7.65815 17.3305 7.29105 17.3305H5.56672C5.1182 17.3305 4.74117 17.3302 4.43363 17.3051C4.11474 17.279 3.81196 17.2221 3.52445 17.0756C3.08576 16.8521 2.72847 16.4957 2.50492 16.057C2.35843 15.7695 2.30248 15.4658 2.27641 15.1469C2.25103 14.836 2.25102 14.4546 2.25102 13.9996L2.25098 9.7663C2.25098 9.17148 2.2557 8.74329 2.36918 8.33927C2.47373 7.96728 2.6455 7.61715 2.87602 7.30704C3.14917 6.93965 3.52474 6.65713 4.06547 6.23966L7.14848 3.85978C7.97487 3.22175 8.53479 2.77387 9.1768 2.60099C9.44625 2.52846 9.72291 2.49219 9.99957 2.49219Z" fill="currentColor"/></svg>',
  cxAutomations: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M13.3333 1.83496C13.7005 1.83496 13.9983 2.13273 13.9983 2.5V3.08203H14.675C16.3678 3.08203 17.7405 4.45471 17.7405 6.14746V14.6807C17.7401 16.3731 16.3676 17.7451 14.675 17.7451H5.32544C3.63294 17.7451 2.26041 16.3731 2.26001 14.6807V6.14746C2.26001 4.45471 3.63269 3.08203 5.32544 3.08203H6.0022V2.5C6.0022 2.13273 6.29997 1.83496 6.66724 1.83496C7.03428 1.83522 7.33228 2.13289 7.33228 2.5V3.08203H12.6682V2.5C12.6682 2.13273 12.966 1.83496 13.3333 1.83496ZM3.59009 9.41016V14.6807C3.59049 15.6385 4.36747 16.415 5.32544 16.415H14.675C15.633 16.415 16.41 15.6385 16.4104 14.6807V9.41016H3.59009ZM5.32544 4.41211C4.36722 4.41211 3.59009 5.18925 3.59009 6.14746V8.08008H16.4104V6.14746C16.4104 5.18925 15.6333 4.41211 14.675 4.41211H13.9983V5.41406C13.9983 5.78131 13.7005 6.0791 13.3333 6.0791C12.966 6.0791 12.6682 5.78131 12.6682 5.41406V4.41211H7.33228V5.41406C7.33225 5.78115 7.03427 6.07884 6.66724 6.0791C6.29998 6.0791 6.00222 5.78131 6.0022 5.41406V4.41211H5.32544Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxBooks16: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11.3057 1.90637C12.2438 1.74094 13.1392 2.36765 13.3047 3.30578L14.7402 11.4474C14.9053 12.3854 14.2779 13.28 13.3398 13.4454L12.2246 13.6417C11.2866 13.8071 10.3912 13.1812 10.2256 12.2433L9.8252 9.9718V12.1329C9.82512 13.0856 9.05226 13.8575 8.09961 13.8575H6.9668C6.49994 13.8575 6.07729 13.6715 5.7666 13.3702C5.45589 13.6715 5.03328 13.8575 4.56641 13.8575H3.43359C2.48095 13.8575 1.70808 13.0856 1.70801 12.1329V3.86633C1.70826 2.91385 2.48106 2.14074 3.43359 2.14074H4.56641C5.03295 2.14074 5.45595 2.327 5.7666 2.62805C6.07723 2.32699 6.50027 2.14077 6.9668 2.14074H8.09961C8.54696 2.14074 8.95311 2.31347 9.25977 2.59289C9.50289 2.34516 9.8227 2.1675 10.1904 2.10266L11.3057 1.90637ZM3.43359 3.19152C3.06096 3.19152 2.75904 3.49375 2.75879 3.86633V12.1329C2.75886 12.5057 3.06084 12.8077 3.43359 12.8077H4.56641C4.93735 12.8077 5.23823 12.509 5.24121 12.1388V3.85949C5.23728 3.49007 4.93676 3.19152 4.56641 3.19152H3.43359ZM6.9668 3.19152C6.59422 3.19159 6.29224 3.49379 6.29199 3.86633V12.1329C6.29206 12.5056 6.5941 12.8077 6.9668 12.8077H8.09961C8.47236 12.8077 8.77532 12.5057 8.77539 12.1329V3.98156C8.76756 3.90735 8.76296 3.83381 8.76465 3.76086C8.71353 3.43862 8.43622 3.19152 8.09961 3.19152H6.9668ZM11.4883 2.94055L10.373 3.13781C10.0629 3.19251 9.842 3.45087 9.81934 3.75109C9.82187 3.78923 9.82518 3.82756 9.8252 3.86633V3.91906L11.2607 12.0607C11.3256 12.4275 11.6751 12.672 12.042 12.6075L13.1582 12.4113C13.5252 12.3464 13.7707 11.996 13.7061 11.629L12.2705 3.4884C12.2058 3.12134 11.8553 2.87594 11.4883 2.94055Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxPlugins: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M10.5218 1.88086C15.7232 1.88086 18.3088 5.71869 18.3089 9.1875C18.3089 10.6634 17.6938 12.1653 16.6029 13.0332C16.0209 13.4961 15.3282 13.7559 14.5819 13.7559C13.9206 13.7559 13.2365 13.553 12.5521 13.1387C11.879 13.6753 11.0657 14.0422 10.1936 14.0422C9.36737 14.0422 8.56932 13.7115 7.91245 13.0293L7.87339 12.9893L6.60679 11.6572L6.54819 11.5889C6.42529 11.4313 6.36421 11.2419 6.36421 11.0528C6.36421 10.8234 6.45398 10.5944 6.63218 10.4229L6.84409 10.2178L5.85581 9.19824C5.73078 9.06911 5.66856 8.90218 5.66856 8.73543C5.66856 8.36769 5.96581 8.07053 6.33331 8.07053C6.50701 8.07053 6.68051 8.13805 6.81089 8.27246L7.8021 9.2959L9.59507 7.56934L8.60776 6.55078C8.48269 6.4216 8.42042 6.25464 8.42042 6.08787C8.42042 5.72058 8.71725 5.42345 9.0844 5.42345C9.25839 5.42345 9.43225 5.49124 9.56284 5.62598L10.5531 6.64746C10.8197 6.39135 10.9913 6.18925 11.3823 6.18925C11.6131 6.18925 11.8434 6.27986 12.015 6.45996L13.3177 7.83008C13.9543 8.48549 14.2614 9.24704 14.2614 10.0283C14.2614 10.8053 13.9597 11.5254 13.5062 12.1455C13.9094 12.346 14.2694 12.4258 14.5825 12.4258C15.0271 12.4258 15.4289 12.2672 15.7748 11.9922C16.4904 11.4229 16.9789 10.3387 16.9789 9.1875C16.9787 6.36405 14.9025 3.21094 10.5218 3.21094C6.86241 3.21118 3.70023 6.00766 3.45444 9.52734C3.44195 9.7063 3.43579 9.88399 3.43579 10.0602C3.43579 13.7609 6.15845 16.7888 10.2074 16.7891C11.8191 16.7891 13.4116 16.3859 14.5169 15.5303C14.6379 15.4366 14.7811 15.3913 14.9233 15.3913C15.2917 15.3913 15.5894 15.6889 15.5894 16.0556C15.5894 16.2543 15.5007 16.451 15.3314 16.582C13.9179 17.6762 12.0023 18.1191 10.2074 18.1191C5.37591 18.1188 2.1055 14.4487 2.1055 10.0574C2.1055 9.8513 2.11271 9.64358 2.1273 9.43457C2.42566 5.16205 6.22134 1.8811 10.5218 1.88086ZM7.8812 11.0664L8.83921 12.0742L8.87437 12.1104C9.28632 12.5364 9.7391 12.7114 10.193 12.7114C10.2434 12.7114 10.2937 12.7093 10.3441 12.7051C10.8694 12.6611 11.4527 12.3857 11.9955 11.8633C12.4856 11.3915 12.931 10.7341 12.931 10.0287C12.931 9.60548 12.7687 9.17155 12.3607 8.75293L12.3548 8.74707L11.3675 7.71094L7.8812 11.0664Z" fill="currentColor"/></svg>',
  cxPlugins16: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.41679 1.51074C12.5733 1.51096 14.6394 4.57801 14.6394 7.34961C14.6394 8.52839 14.1476 9.72713 13.2771 10.4199C12.813 10.7892 12.26 10.9971 11.6646 10.9971C11.1354 10.9971 10.5873 10.8339 10.0389 10.501C9.50074 10.9313 8.85071 11.2265 8.15242 11.2265C7.49323 11.2265 6.8561 10.9625 6.33183 10.418L6.32694 10.4131C6.32694 10.4131 6.32425 10.4086 6.32206 10.4062C6.31748 10.4014 6.31004 10.3947 6.30155 10.3857C6.28393 10.3671 6.25835 10.3394 6.22636 10.3057C6.1621 10.2379 6.07186 10.143 5.96854 10.0342C5.76137 9.81597 5.50175 9.54145 5.28886 9.31934C5.16019 9.18497 5.09614 9.01227 5.09614 8.8399C5.09614 8.51928 5.266 8.3828 5.48222 8.17383L4.63749 7.30371C4.53878 7.2019 4.48971 7.07008 4.48971 6.93835C4.48971 6.64772 4.72399 6.41267 5.01463 6.41267C5.15202 6.41267 5.28931 6.46608 5.39237 6.57227L6.23905 7.44531L7.68241 6.05566L6.83769 5.18555C6.73906 5.08366 6.68999 4.95175 6.68999 4.81997C6.68999 4.52929 6.92426 4.2946 7.21486 4.2946C7.35225 4.2946 7.48953 4.34797 7.59257 4.4541L8.43925 5.32715L8.62284 5.15137C8.75695 5.02229 8.92987 4.95821 9.10257 4.95821C9.28554 4.95821 9.46825 5.03013 9.60429 5.17285L10.6463 6.26855C11.1544 6.79165 11.3993 7.39924 11.3993 8.02241C11.3993 8.64501 11.1569 9.22184 10.7918 9.71875C11.1186 9.88248 11.4108 9.94729 11.6646 9.94729C12.022 9.94729 12.3448 9.81972 12.6228 9.59863C13.1973 9.1416 13.5887 8.2722 13.5887 7.34961C13.5886 5.0875 11.9254 2.56173 8.41679 2.56152C5.48587 2.56152 2.95281 4.8005 2.75565 7.62012C2.74564 7.76355 2.74069 7.90597 2.74069 8.04717C2.74069 11.0115 4.92146 13.4374 8.16483 13.4375C9.45511 13.4375 10.7311 13.1154 11.617 12.4297C11.7126 12.3557 11.8257 12.3198 11.9379 12.3198C12.2286 12.3198 12.463 12.5552 12.463 12.8443C12.463 13.0012 12.3931 13.1563 12.2596 13.2598C11.1304 14.1338 9.59973 14.4873 8.16483 14.4873C4.30366 14.4872 1.6904 11.5548 1.6904 8.04545C1.6904 7.88077 1.69615 7.71483 1.7078 7.54785C1.94623 4.13367 4.97962 1.51074 8.41679 1.51074ZM6.29276 8.85254L7.06425 9.66309C7.36743 9.97672 7.707 10.176 8.15304 10.176C9.14872 10.176 10.3494 9.02447 10.3494 8.02209C10.3494 7.68178 10.2189 7.33315 9.8914 6.99707L9.88651 6.99316L9.09159 6.1582L6.29276 8.85254Z" fill="currentColor"/></svg>',
  cxMore: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4.16638 8.50146C4.99378 8.50146 5.66523 9.17215 5.66541 9.99951C5.66541 10.827 4.99389 11.4985 4.16638 11.4985C3.33902 11.4984 2.66833 10.8269 2.66833 9.99951C2.66851 9.17226 3.33913 8.50164 4.16638 8.50146Z" fill="currentColor"/><path d="M9.99939 8.50146C10.8268 8.50146 11.4982 9.17215 11.4984 9.99951C11.4984 10.827 10.8269 11.4985 9.99939 11.4985C9.17214 11.4982 8.50134 10.8268 8.50134 9.99951C8.50152 9.17234 9.17225 8.50177 9.99939 8.50146Z" fill="currentColor"/><path d="M15.8334 8.50146C16.6606 8.50166 17.3322 9.17228 17.3324 9.99951C17.3324 10.8269 16.6607 11.4983 15.8334 11.4985C15.006 11.4984 14.3353 10.8269 14.3353 9.99951C14.3355 9.17226 15.0061 8.50164 15.8334 8.50146Z" fill="currentColor"/></svg>',
  cxSidebar: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11.5 2.30762C13.1707 2.30762 14.5254 3.66235 14.5254 5.33301V10.666C14.5254 12.3367 13.1707 13.6914 11.5 13.6914H4.5C2.82934 13.6914 1.47461 12.3367 1.47461 10.666V5.33301C1.47461 3.66235 2.82934 2.30762 4.5 2.30762H11.5ZM6.52539 12.6416H11.5C12.5908 12.6416 13.4746 11.7568 13.4746 10.666V5.33301C13.4746 4.24225 12.5908 3.3584 11.5 3.3584H6.52539V12.6416ZM4.5 3.3584C3.40924 3.3584 2.52539 4.24225 2.52539 5.33301V10.666C2.52539 11.7568 3.40924 12.6416 4.5 12.6416H5.47461V3.3584H4.5Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxBell: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M7.99971 1.30786C8.28964 1.30789 8.5251 1.54332 8.5251 1.83325C8.5251 2.12319 8.28964 2.35862 7.99971 2.35864C6.80343 2.35871 5.88747 2.76384 5.25752 3.39478C4.62378 4.02965 4.24524 4.92715 4.19307 5.96509L4.07002 8.40552C4.05666 8.66978 3.98717 8.92819 3.86592 9.16333L3.0417 10.7629C2.98961 10.8642 3.00756 10.9299 3.01241 10.9397C3.01241 10.9397 3.01313 10.9439 3.02315 10.9495C3.03621 10.9566 3.07892 10.9748 3.17061 10.9749H12.8298C12.9219 10.9748 12.9645 10.9565 12.9773 10.9495C12.9873 10.9439 12.988 10.9397 12.988 10.9397C12.9929 10.9294 13.0118 10.8629 12.9597 10.762L11.8376 8.62231C11.7032 8.3655 11.8025 8.04784 12.0593 7.91333C12.3161 7.779 12.6338 7.87828 12.7683 8.13501L13.8903 10.2786L13.8923 10.2815C14.0625 10.6116 14.1129 11.0345 13.9294 11.4055C13.7296 11.8089 13.3181 12.0245 12.8298 12.0247H11.1481C10.8979 13.5375 9.58441 14.6914 8.00069 14.6917C6.41674 14.6917 5.10269 13.5376 4.85225 12.0247H3.17061C2.68215 12.0246 2.27081 11.809 2.071 11.4055C1.88737 11.0344 1.93783 10.6117 2.10811 10.2815L2.93233 8.68188C2.985 8.57975 3.01534 8.46763 3.0212 8.35278L3.14522 5.91333C3.20852 4.65152 3.67278 3.49557 4.51436 2.65259C5.35991 1.8057 6.55221 1.30793 7.99971 1.30786ZM5.92549 12.0247C6.15962 12.9536 6.99905 13.6418 8.00069 13.6418C9.00204 13.6416 9.84069 12.9534 10.0749 12.0247H5.92549Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxSearch: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M7.32849 1.91016C10.2877 1.91016 12.6867 4.30938 12.6869 7.26855C12.6869 8.57363 12.2192 9.7688 11.4437 10.6982L14.0433 13.2979C14.2481 13.5028 14.2481 13.8351 14.0433 14.04C13.8384 14.245 13.5062 14.2449 13.3011 14.04L10.6957 11.4346C9.77536 12.1793 8.60462 12.627 7.32849 12.627C4.36931 12.6268 1.97009 10.2278 1.97009 7.26855C1.97027 4.30949 4.36942 1.91033 7.32849 1.91016ZM7.32849 2.96094C4.94932 2.96111 3.02105 4.88939 3.02087 7.26855C3.02087 9.64787 4.94921 11.577 7.32849 11.5771C9.70792 11.5771 11.6371 9.64798 11.6371 7.26855C11.6369 4.88928 9.70781 2.96094 7.32849 2.96094Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxNewChat: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6.33325 1.80775C6.62314 1.80775 6.85855 2.04327 6.85864 2.33314C6.85864 2.62309 6.6232 2.85853 6.33325 2.85853H4.66626C3.66786 2.85871 2.85891 3.66777 2.85864 4.66615V11.3331C2.85864 12.3317 3.66769 13.1416 4.66626 13.1417H11.3333C12.332 13.1417 13.1418 12.3319 13.1418 11.3331V9.66615C13.1421 9.37654 13.3766 9.14191 13.6663 9.14174C13.956 9.14174 14.1914 9.37643 14.1917 9.66615V11.3331C14.1917 12.9118 12.9119 14.1915 11.3333 14.1915H4.66626C3.0878 14.1914 1.80786 12.9116 1.80786 11.3331V4.66615C1.80813 3.08787 3.08796 1.80793 4.66626 1.80775H6.33325Z" fill="currentColor"/><path d="M10.842 2.3224C11.6259 1.55062 12.8863 1.55447 13.6643 2.33217C14.4442 3.11217 14.4469 4.37719 13.6702 5.16029L9.41626 9.44642C9.05652 9.80891 8.59956 10.0602 8.10083 10.1701L6.19263 10.59C5.7111 10.696 5.28165 10.2668 5.38794 9.78529L5.80884 7.88197C5.9196 7.38049 6.17342 6.92108 6.53931 6.56068L10.842 2.3224ZM12.9221 3.07533C12.552 2.70522 11.9524 2.70334 11.5793 3.07045L7.27563 7.30873C7.05429 7.52675 6.90125 7.80517 6.83423 8.10853L6.54028 9.43861L7.87524 9.14467C8.17687 9.07819 8.45355 8.92637 8.67114 8.70717L12.9241 4.42006C13.2934 4.04753 13.2928 3.44643 12.9221 3.07533Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxFolder: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M5.59668 2.19995C5.95191 2.20003 6.29915 2.30563 6.59473 2.50269L7.92285 3.38745C8.06511 3.48229 8.23235 3.53288 8.40332 3.53296H12.2002C13.452 3.53306 14.4668 4.54876 14.4668 5.80054V11.4666C14.4668 12.7551 13.4222 13.8003 12.1338 13.8005H3.86621C2.57776 13.8003 1.5332 12.7551 1.5332 11.4666V4.53296C1.53345 3.24466 2.57791 2.2002 3.86621 2.19995H5.59668ZM13.5332 7.80054H2.4668V11.4666C2.4668 12.2396 3.09322 12.8667 3.86621 12.8669H12.1338C12.9068 12.8667 13.5332 12.2396 13.5332 11.4666V7.80054ZM2.4668 6.86694H13.5332V5.80054C13.5332 5.06422 12.9365 4.46666 12.2002 4.46655H8.40332C8.04816 4.46648 7.70081 4.36177 7.40527 4.16479L6.07715 3.27905C5.93489 3.18421 5.76765 3.13362 5.59668 3.13354H3.86621C3.09338 3.13379 2.46704 3.76012 2.4668 4.53296V6.86694Z" fill="currentColor"/></svg>',
  cxFlask: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11.3338 2.14062C11.6235 2.14093 11.8582 2.37626 11.8582 2.66602C11.8582 2.95578 11.6235 3.1911 11.3338 3.19141H10.5252V6.09473C10.5252 6.148 10.5401 6.20048 10.5692 6.24512L13.6248 10.9297C14.6329 12.4761 13.5227 14.5244 11.6766 14.5244H4.32308C2.47704 14.5243 1.36689 12.4761 2.37484 10.9297L5.4305 6.24512C5.45959 6.20046 5.47445 6.14802 5.47445 6.09473V3.19141H4.66683C4.37688 3.19141 4.14144 2.95597 4.14144 2.66602C4.14144 2.37607 4.37688 2.14062 4.66683 2.14062H11.3338ZM3.25472 11.5029C2.7018 12.351 3.31071 13.4745 4.32308 13.4746H11.6766C12.6891 13.4746 13.298 12.351 12.745 11.5029L11.2381 9.19141H4.76156L3.25472 11.5029ZM6.52523 6.09473C6.52523 6.35172 6.44978 6.60309 6.30941 6.81836L5.4471 8.14062H10.5526L9.69027 6.81836C9.54993 6.6031 9.47445 6.35169 9.47445 6.09473V3.19141H6.52523V6.09473Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxGlobe: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.47461C11.6037 1.47461 14.5254 4.39634 14.5254 8C14.5254 11.6037 11.6037 14.5254 8 14.5254C4.39634 14.5254 1.47461 11.6037 1.47461 8C1.47461 4.39634 4.39634 1.47461 8 1.47461ZM5.87012 8.52539C5.92564 9.91134 6.19693 11.1363 6.59375 12.0293C6.81716 12.532 7.06946 12.9068 7.32324 13.1484C7.57428 13.3873 7.80269 13.4745 8 13.4746C8.19723 13.4745 8.42487 13.3871 8.67578 13.1484C8.92962 12.9069 9.18182 12.532 9.40527 12.0293C9.80215 11.1363 10.0742 9.91142 10.1299 8.52539H5.87012ZM2.55078 8.52539C2.74797 10.5966 4.09925 12.3291 5.9541 13.0771C5.83897 12.8833 5.73221 12.6753 5.63477 12.4561C5.16951 11.4092 4.87546 10.0335 4.81934 8.52539H2.55078ZM11.1797 8.52539C11.1237 10.0335 10.8305 11.4092 10.3652 12.4561C10.2677 12.6755 10.1603 12.8832 10.0449 13.0771C11.9002 12.3293 13.252 10.5969 13.4492 8.52539H11.1797ZM5.9541 2.92188C4.09908 3.66986 2.74798 5.40329 2.55078 7.47461H4.81934C4.87546 5.96653 5.16951 4.59081 5.63477 3.54395C5.73233 3.32446 5.8388 3.11594 5.9541 2.92188ZM8 2.52539C7.80269 2.52546 7.57428 2.61265 7.32324 2.85156C7.06946 3.09315 6.81716 3.46804 6.59375 3.9707C6.19693 4.86365 5.92564 6.08866 5.87012 7.47461H10.1299C10.0742 6.08859 9.80215 4.86367 9.40527 3.9707C9.18182 3.46795 8.92962 3.09313 8.67578 2.85156C8.42487 2.61285 8.19723 2.52549 8 2.52539ZM10.0449 2.92188C10.1605 3.11604 10.2676 3.32427 10.3652 3.54395C10.8305 4.59082 11.1237 5.96649 11.1797 7.47461H13.4492C13.252 5.40298 11.9004 3.66967 10.0449 2.92188Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxTerminal: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11 8.97461C11.2897 8.97488 11.5254 9.21022 11.5254 9.5C11.5252 9.78962 11.2896 10.0251 11 10.0254H8.667C8.37717 10.0254 8.1418 9.78979 8.14161 9.5C8.14161 9.21006 8.37705 8.97461 8.667 8.97461H11Z" fill="currentColor"/><path d="M4.79493 6.12891C4.99995 5.92389 5.33209 5.92389 5.53711 6.12891L6.91895 7.51075C7.18896 7.78087 7.18903 8.21918 6.91895 8.48926L5.53711 9.8711C5.3321 10.0758 4.99986 10.0759 4.79493 9.8711C4.59 9.66617 4.59021 9.33396 4.79493 9.12891L5.92383 8L4.79493 6.8711C4.59 6.66617 4.59021 6.33396 4.79493 6.12891Z" fill="currentColor"/><path d="M11.1065 1.80762C11.4827 1.80762 11.7323 1.80647 11.9492 1.84082C13.0865 2.02112 13.9781 2.91343 14.1582 4.05079C14.1925 4.26758 14.1914 4.51664 14.1914 4.89258V11.1065C14.1914 11.4827 14.1926 11.7323 14.1582 11.9492C13.9779 13.0864 13.0864 13.9779 11.9492 14.1582C11.7323 14.1926 11.4827 14.1914 11.1065 14.1914H4.89258C4.51664 14.1914 4.26758 14.1925 4.05079 14.1582C2.91343 13.9781 2.02112 13.0865 1.84082 11.9492C1.80647 11.7323 1.80762 11.4827 1.80762 11.1065V4.89258C1.80762 4.51667 1.80653 4.26757 1.84082 4.05079C2.02099 2.91331 2.91331 2.02099 4.05079 1.84082C4.26756 1.80653 4.51667 1.80762 4.89258 1.80762H11.1065ZM4.89258 2.8584C4.47657 2.8584 4.32953 2.85978 4.21485 2.87793C3.52666 2.98693 2.98693 3.52666 2.87793 4.21485C2.85978 4.32953 2.8584 4.47657 2.8584 4.89258V11.1065C2.8584 11.5223 2.85982 11.6695 2.87793 11.7842C2.98693 12.4724 3.52666 13.0121 4.21485 13.1211C4.32954 13.1393 4.47651 13.1416 4.89258 13.1416H11.1065C11.5224 13.1416 11.6695 13.1392 11.7842 13.1211C12.4724 13.0121 13.0121 12.4724 13.1211 11.7842C13.1392 11.6695 13.1416 11.5224 13.1416 11.1065V4.89258C13.1416 4.47651 13.1393 4.32954 13.1211 4.21485C13.0121 3.52666 12.4724 2.98693 11.7842 2.87793C11.6695 2.85982 11.5223 2.8584 11.1065 2.8584H4.89258Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
  cxPlus: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10.0005 2.66846C10.3675 2.66872 10.6655 2.96639 10.6655 3.3335V9.33545H16.6665C17.0338 9.33545 17.3315 9.63322 17.3315 10.0005C17.3313 10.3675 17.0336 10.6655 16.6665 10.6655H10.6655V16.6665C10.6655 17.0336 10.3675 17.3313 10.0005 17.3315C9.63322 17.3315 9.33545 17.0338 9.33545 16.6665V10.6655H3.3335C2.96639 10.6655 2.66872 10.3675 2.66846 10.0005C2.66846 9.63322 2.96623 9.33545 3.3335 9.33545H9.33545V3.3335C9.33545 2.96623 9.63322 2.66846 10.0005 2.66846Z" fill="currentColor"/></svg>',
  cxArrowUp: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M9.31697 3.08317C9.71331 2.75987 10.2857 2.76021 10.6822 3.08317L10.7652 3.15739L16.3033 8.69645C16.563 8.95614 16.563 9.37718 16.3033 9.63688C16.0436 9.89642 15.6225 9.89653 15.3629 9.63688L10.6656 4.93864V16.6662C10.6656 17.0333 10.3676 17.331 10.0006 17.3312C9.6333 17.3312 9.33553 17.0334 9.33553 16.6662V4.93669L4.63728 9.63688C4.37759 9.89658 3.95558 9.89658 3.69588 9.63688C3.43668 9.37726 3.43664 8.95604 3.69588 8.69645L9.23494 3.15739L9.31697 3.08317Z" fill="currentColor"/></svg>',
  cxChevLeft: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M9.87117 11.6289C10.0762 11.8339 10.0762 12.166 9.87117 12.3711C9.66614 12.5761 9.334 12.5761 9.12898 12.3711L5.36433 8.60641C5.0296 8.27129 5.0296 7.72863 5.36433 7.39351L9.12898 3.62887C9.334 3.42384 9.66614 3.42384 9.87117 3.62887C10.0762 3.83389 10.0762 4.16603 9.87117 4.37105L6.24226 7.99996L9.87117 11.6289Z" fill="currentColor"/></svg>',
  cxChevRight: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5.96236 11.6289C5.75734 11.8339 5.75734 12.166 5.96236 12.3711C6.16739 12.5761 6.49953 12.5761 6.70455 12.3711L10.4692 8.60641C10.8039 8.27129 10.8039 7.72863 10.4692 7.39351L6.70455 3.62887C6.49952 3.42384 6.16739 3.42384 5.96236 3.62887C5.75734 3.83389 5.75734 4.16603 5.96236 4.37105L9.59127 7.99996L5.96236 11.6289Z" fill="currentColor"/></svg>',
  cxChevDown: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8.71677 4.71677C8.87298 4.56056 9.12696 4.56056 9.28317 4.71677C9.43938 4.87298 9.43938 5.12696 9.28317 5.28317L6.45993 8.10642C6.20609 8.36023 5.79384 8.36023 5.54001 8.10642L2.71677 5.28317C2.56056 5.12696 2.56056 4.87298 2.71677 4.71677C2.87298 4.56056 3.12696 4.56056 3.28317 4.71677L5.99997 7.43356L8.71677 4.71677Z" fill="currentColor"/></svg>',
  cxBranch: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11.667 1.97461C12.7851 1.97487 13.6924 2.88179 13.6924 4C13.6924 5.01485 12.9446 5.85303 11.9707 6H12.1914V6.13379C12.1912 7.45442 11.1205 8.52532 9.7998 8.52539H6.19922C5.45871 8.52577 4.85864 9.12567 4.8584 9.86621V10.0449C5.72198 10.2765 6.3584 11.0635 6.3584 12C6.3584 13.1184 5.45138 14.0254 4.33301 14.0254C3.21463 14.0254 2.30762 13.1184 2.30762 12C2.30762 11.0635 2.94403 10.2765 3.80762 10.0449V5.9541C2.94416 5.72243 2.30762 4.93645 2.30762 4C2.30762 2.88162 3.21463 1.97461 4.33301 1.97461C5.45138 1.97461 6.3584 2.88162 6.3584 4C6.3584 4.93645 5.72186 5.72243 4.8584 5.9541V7.88574C5.2408 7.62624 5.7024 7.47475 6.19922 7.47461H9.7998C10.5406 7.47454 11.1414 6.87452 11.1416 6.13379V6H11.3623C10.3884 5.85303 9.6416 5.01485 9.6416 4C9.6416 2.88162 10.5486 1.97461 11.667 1.97461ZM4.33301 11.0254C3.79453 11.0254 3.3584 11.4615 3.3584 12C3.3584 12.5385 3.79453 12.9746 4.33301 12.9746C4.87149 12.9746 5.30762 12.5385 5.30762 12C5.30762 11.4615 4.87149 11.0254 4.33301 11.0254ZM4.33301 3.02539C3.79453 3.02539 3.3584 3.46152 3.3584 4C3.3584 4.53848 3.79453 4.97461 4.33301 4.97461C4.87149 4.97461 5.30762 4.53848 5.30762 4C5.30762 3.46152 4.87149 3.02539 4.33301 3.02539ZM11.667 3.02539C11.1285 3.02539 10.6924 3.46152 10.6924 4C10.6924 4.53848 11.1285 4.97461 11.667 4.97461C12.2052 4.97435 12.6416 4.53831 12.6416 4C12.6416 3.46169 12.2052 3.02565 11.667 3.02539Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>',
};

function getContextRingSvg(percent: number, size = 16, stroke = 2): string {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  const offset = circumference - (clamped / 100) * circumference;
  const color = clamped >= 95 ? '#e05252' : clamped >= 80 ? '#d6b458' : '#58a6ff';

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="agy-context-ring" style="display: block;">
    <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="rgba(255, 255, 255, 0.15)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}"
      stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
      stroke-linecap="round" style="transform: rotate(-90deg); transform-origin: 50% 50%;"/>
  </svg>`;
}

// Theme CSS moved to modular src/ui/claude/ and src/ui/codex/ (1:1 extracted tokens)
// ─── State Management ──────────────────────────────────────────────────
type ClaudeMode = 'chat' | 'home' | 'code';
const CODEX_PRESETS: Array<{ id: string; label: string }> = [
  { id: 'default', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'tokyo-night', label: 'Tokyo' },
  { id: 'catppuccin', label: 'Catppuccin' },
  { id: 'nord', label: 'Nord' },
  { id: 'dracula', label: 'Dracula' },
  { id: 'gruvbox', label: 'Gruvbox' },
  { id: 'absolutely', label: 'OLED' },
];
let agyCurrentMode: ClaudeMode = 'code';
let agyCodexMode: 'chat' | 'work' = 'work';
let agyCodexPreset: string = (typeof localStorage !== 'undefined' && localStorage.getItem('agy_codex_preset')) || 'default';
let agyActiveEffort: string = 'High';
const MODEL_LAST_EFFORT_KEY = 'agy_model_last_effort_v1';
let agyModelLastEffort: Record<string, string> = (() => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MODEL_LAST_EFFORT_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
})();
function recordModelLastEffort(label: string): void {
  const fam = modelFamily(String(label || ''));
  const eff = extractEffortName(String(label || ''));
  if (!fam || !eff || eff === 'Thinking') return;
  if (agyModelLastEffort[fam] === eff) return;
  agyModelLastEffort[fam] = eff;
  try { localStorage.setItem(MODEL_LAST_EFFORT_KEY, JSON.stringify(agyModelLastEffort)); } catch {}
}
function getModelLastEffort(family: string, variants: NativeModelOptionEntry[], currentValue?: string | number): string {
  if (agyModelLastEffort[family]) return agyModelLastEffort[family];
  const cur = currentValue !== undefined ? variants.find((o) => String(o.value) === String(currentValue)) : undefined;
  const curEff = cur ? extractEffortName(String(cur.label || '')) : '';
  if (curEff && curEff !== 'Thinking') return curEff;
  if (variants.length > 1) {
    const pref = pickPreferredModelVariant(variants, currentValue);
    const prefEff = extractEffortName(String(pref?.label || ''));
    if (prefEff && prefEff !== 'Thinking') return prefEff;
  }
  return '';
}
let agyContextTab: 'context' | 'limits' = 'context';

interface ChatHistoryEntry { created: number; steps: number; project?: string }
interface NativeModelQuotaEntry { id: string; label: string; remainingFraction: number; resetTime?: string }
interface NativeUserTierInfo {
  id?: string;
  name?: string;
  description?: string;
  upgradeSubscriptionUri?: string;
  upgradeSubscriptionText?: string;
  upgradeButtonText?: string;
}
interface NativeModelOptionEntry {
  label: string;
  value: string | number;
  disabled?: boolean;
  tagTitle?: string;
  tagDescription?: string;
  modelId?: string;
  isCustom?: boolean;
  iconDetails?: OfficialModelIconDetails;
  quotaInfo?: { remainingFraction?: number; resetTime?: string };
}
interface NativeControlState {
  history?: { entries: ChatHistoryEntry[]; userName?: string; userEmail?: string; userAvatar?: string; loaded: boolean };
  userTier?: NativeUserTierInfo;
  selectedModel?: { label: string; value: string | number; iconDetails?: OfficialModelIconDetails };
  modelOptions: NativeModelOptionEntry[];
  orchestratorPlanners?: NativeModelOptionEntry[];
  orchestratorSelectedPlanner?: NativeModelOptionEntry;
  modelQuotas?: NativeModelQuotaEntry[];
  permissionsLabel?: string;
  reasoningPreview?: string;
  running?: boolean;
  existingConversation?: boolean;
  conversationId?: string;
}
let nativeControlState: NativeControlState | null = null;
let onNativeGenerationState: ((state: NativeControlState) => void) | undefined;

function createGenerationNotifier(notify: () => void) {
  let previous: NativeControlState | undefined;
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const clear = () => { if (timer) clearTimeout(timer); timer = undefined; };
  return {
    update(state: NativeControlState) {
      if (typeof state.running !== 'boolean') { clear(); return; }
      const sameConversation = previous?.conversationId === state.conversationId;
      if (state.running !== false || !sameConversation) clear();
      if (state.running === true && (!previous?.running || !sameConversation)) cancelled = false;
      if (previous?.running === true && state.running === false && sameConversation && !cancelled) {
        timer = setTimeout(() => { timer = undefined; if (!cancelled) notify(); }, 500);
      }
      previous = state;
    },
    cancel() { cancelled = true; clear(); },
    dispose: clear,
  };
}

function syncClaudeTranscriptInPage(): void {
  const active=document.body.classList.contains('agy-theme-claude');
  const mark=(node:Element,name:string,value:string)=>{if(node.getAttribute(name)!==value)node.setAttribute(name,value);};
  if(!active){
    document.querySelectorAll('.agy-transcript-summary,.agy-transcript-tasks').forEach(node=>node.remove());
    document.querySelectorAll('[data-agy-transcript],[data-agy-transcript-native],[data-agy-tool-state],[data-agy-tool-kind],[data-agy-tool-detail],[data-agy-transcript-prefix]').forEach(node=>{
      for(const {name} of [...node.attributes])if(name.startsWith('data-agy-transcript')||name.startsWith('data-agy-tool-'))node.removeAttribute(name);
    });return;
  }
  const view=document.querySelector('[data-testid="autoscroll-viewport"]');if(!view)return;
  const propsFor=(node:Element,predicate:(props:any)=>boolean):any=>{
    const key=Object.keys(node).find(key=>key.startsWith('__reactFiber$'));let fiber=key&&(node as any)[key];
    let root=fiber;for(let depth=0;root?.return&&depth<150;depth++)root=root.return;
    if(root?.stateNode?.current&&root.stateNode.current!==root&&fiber?.alternate)fiber=fiber.alternate;
    for(let depth=0;fiber&&depth<24;depth++,fiber=fiber.return)if(predicate(fiber.memoizedProps||{}))return fiber.memoizedProps;
  };
  const basename=(uri:unknown):string=>{
    if(typeof uri!=='string')return '';const name=uri.replace(/[/\\]+$/,'').split(/[/\\]/).pop()||'';
    try{return decodeURIComponent(name);}catch{return name;}
  };
  const describe=(step:any):any=>{
    const kind=step?.step?.case,value=step?.step?.value||{},info=value.result?.stepRenderInfo;
    const name=String(step?.metadata?.toolCall?.name||kind||'').toLowerCase(),prefix=String(info?.titlePrefix||'').toLowerCase();
    const parts=Array.isArray(info?.titleParts)?info.titleParts:[];
    const fileParts=parts.filter((item:any)=>['file','fileDiff'].includes(item.part?.case));
    const files=fileParts.map((item:any)=>item.part.value?.uri).filter((uri:unknown)=>typeof uri==='string');
    const path=value.absolutePathUri||value.targetFile||value.targetFileUri||value.args?.TargetFile||value.args?.AbsolutePath||value.args?.Path;
    if(!files.length&&typeof path==='string')files.push(path);
    let type='other';
    if(/^(created?|creating|wrote|writing)$/.test(prefix)||/write_to_file|create_file/.test(name))type='create';
    else if(fileParts.some((item:any)=>item.part.case==='fileDiff')||/codeaction|replace_file|edit_file|apply_patch/.test(name))type='edit';
    else if(/viewfile|view_file|read_file|read_notebook|read_url|view_content_chunk|readbrowserpage/.test(name)||/^(read|reading|analyzed|analyzing)(?: page| file| url)?$/.test(prefix)&&(files.length||/page|url/.test(prefix)))type='read';
    else if(/find|grep|search|listdirectory|list_directory/.test(name)||/^(searched|searching|found|listed)$/.test(prefix))type='search';
    else if(/runcommand|run_command|execute_command/.test(name)||info?.aggregationKey==='terminal')type='command';
    let additions=0,deletions=0,hasDiff=false;
    for(const part of fileParts)if(part.part.case==='fileDiff'){
      const stats=part.part.value?.diffStats;
      if(stats&&Number.isFinite(stats.additions)&&Number.isFinite(stats.deletions)){additions+=Math.max(0,stats.additions);deletions+=Math.max(0,stats.deletions);hasDiff=true;}
    }
    return {type,files,additions,deletions,hasDiff,status:step?.status};
  };
  const summaryFor=(steps:any[],running:boolean):any=>{
    const actions=steps.filter(step=>!['plannerResponse','systemMessage','ephemeralMessage','checkpoint','userInput'].includes(step?.step?.case)).map(describe);
    if(!actions.length||actions.some(action=>action.type==='other'||[4,6,7].includes(action.status)))return null;
    const types=new Set(actions.map(action=>action.type)),files=[...new Set(actions.flatMap(action=>action.files))] as string[];
    const file=files.length===1?basename(files[0]):files.length?`${files.length} files`:'';let verb='';
    if(types.size===1&&types.has('search'))verb=running?'Searching':'Found files';
    else if(types.size===1&&types.has('read'))verb=running?'Reading':'Read';
    else if(types.size===1&&types.has('create'))verb=running?'Creating':'Created';
    else if(types.size===1&&types.has('edit'))verb=running?'Editing':'Edited';
    else if(types.size===1&&types.has('command'))verb=running?'Running command':actions.length===1?'Ran command':'Ran commands';
    else if([...types].every(type=>['create','read'].includes(type)))verb=running?'Creating and reading':'Created and read';
    else if([...types].every(type=>['edit','read'].includes(type)))verb=running?'Editing and reading':'Edited and read';else return null;
    return {verb,file:types.has('command')||types.has('search')?'':file,hasDiff:actions.some(action=>action.hasDiff),additions:actions.reduce((sum,action)=>sum+action.additions,0),deletions:actions.reduce((sum,action)=>sum+action.deletions,0)};
  };
  const label=(trigger:Element,data:any)=>{
    let custom=Array.from(trigger.children).find(node=>node.classList.contains('agy-transcript-summary')) as HTMLElement;
    if(!data){custom?.remove();trigger.querySelectorAll(':scope > [data-agy-transcript-native]').forEach(node=>node.removeAttribute('data-agy-transcript-native'));return;}
    if(!custom){custom=document.createElement('span');custom.className='agy-transcript-summary';trigger.prepend(custom);}
    for(const child of Array.from(trigger.children))if(child!==custom&&child.tagName.toLowerCase()!=='svg')mark(child,'data-agy-transcript-native','true');
    const signature=JSON.stringify(data);if(custom.dataset.agySignature===signature)return;
    custom.dataset.agySignature=signature;custom.replaceChildren();
    const verb=document.createElement('span');verb.className=data.thinking?'agy-thought-preview':'agy-tool-verb';verb.textContent=data.verb;custom.append(verb);
    if(data.file){const file=document.createElement('span');file.className='agy-tool-file';file.textContent=data.file;custom.append(file);}
    if(data.hasDiff){const diff=document.createElement('span');diff.className='agy-tool-diff';
      const added=document.createElement('span');added.className='agy-tool-added';added.textContent=`+${data.additions}`;
      const removed=document.createElement('span');removed.className='agy-tool-removed';removed.textContent=`−${data.deletions}`;diff.append(added,removed);custom.append(diff);}
    if(data.duration){const duration=document.createElement('span');duration.className='agy-transcript-duration';duration.textContent=data.duration;custom.append(duration);}
  };
  for(const trigger of Array.from(view.querySelectorAll<HTMLElement>('button[data-testid="thinking-collapsible-trigger"],button[data-testid="tool-group-collapsible"],button[data-testid="worked-for-collapsible"]')).slice(0,400)){
    const kind=trigger.dataset.testid==='thinking-collapsible-trigger'?'thinking':'group';
    mark(trigger.parentElement!,'data-agy-transcript',kind);mark(trigger,'data-agy-tool-state',trigger.getAttribute('aria-expanded')==='true'?'expanded':'collapsed');
    if(kind==='thinking'){
      const props=propsFor(trigger,props=>typeof props.thinking==='string');
      const text=props?.thinking?.trim().split(/\n/).find((line:string)=>line.trim())?.replace(/\s+/g,' ').slice(0,350);
      const native=Array.from(trigger.children).find(node=>!node.classList.contains('agy-transcript-summary')&&node.tagName.toLowerCase()!=='svg');
      const duration=native?.textContent?.match(/(?:Thought for|Thinking for)\s+(.+)/)?.[1];label(trigger,text?{verb:text,thinking:true,duration}:null);
    }else{
      const props=propsFor(trigger,props=>Array.isArray(props.steps)||Array.isArray(props.segment?.steps));label(trigger,summaryFor(props?.steps||props?.segment?.steps||[],props?.isRunning===true));
    }
  }
  for(const trigger of Array.from(view.querySelectorAll<HTMLElement>('div.group.min-h-8')).slice(0,400)){
    const props=propsFor(trigger,props=>'title' in props&&'supplementaryView' in props&&'status' in props);if(!props||!trigger.parentElement)continue;
    const root=trigger.parentElement;mark(root,'data-agy-transcript','tool');mark(trigger,'data-agy-transcript','tool-trigger');
    mark(root,'data-agy-tool-state',props.loading?'running':props.isExpanded?'expanded':'collapsed');
    const detail=trigger.nextElementSibling;if(detail&&!detail.classList.contains('agy-transcript-tasks'))mark(detail,'data-agy-tool-detail','true');
    const stepProps=propsFor(trigger,props=>props.step?.step?.case),step=stepProps?.step;
    if(step){
      const action=describe(step);mark(root,'data-agy-tool-kind',action.type);
      const prefix=trigger.querySelector<HTMLElement>('.flex.flex-row.items-center > span.text-muted-foreground:first-child');
      if(prefix && action.type==='read' && /^(Analyzed|Analyzing)$/.test(prefix.textContent?.trim() || ''))mark(prefix,'data-agy-transcript-prefix',props.loading?'Reading':'Read');
      else prefix?.removeAttribute('data-agy-transcript-prefix');
      const args=step.step?.value?.args || {};
      const tasks=args.Todos || args.todos || args.Tasks || args.tasks;
      let checklist=root.querySelector<HTMLElement>(':scope > .agy-transcript-tasks');
      if(Array.isArray(tasks) && tasks.length && tasks.length<=50){
        const rows=tasks.map((task:any)=>({text:typeof task==='string'?task:task?.content || task?.description || task?.title || '',status:String(task?.status || 'pending')})).filter((task:any)=>typeof task.text==='string' && task.text.trim());
        const signature=JSON.stringify(rows);
        if(!checklist){checklist=document.createElement('ul');checklist.className='agy-transcript-tasks';checklist.setAttribute('aria-label','Agent tasks');root.append(checklist);}
        if(checklist.dataset.agySignature!==signature){checklist.dataset.agySignature=signature;checklist.replaceChildren();
          for(const task of rows){const item=document.createElement('li');item.dataset.status=/^(completed|done|complete)$/.test(task.status)?'done':/^(in_progress|running|active)$/.test(task.status)?'running':'pending';
            item.setAttribute('aria-label',`${task.text} — ${item.dataset.status}`);
            const icon=document.createElement('span');icon.className='agy-task-status';icon.setAttribute('aria-hidden','true');if(item.dataset.status==='done')icon.textContent='✓';
            const text=document.createElement('span');text.textContent=task.text;item.append(icon,text);checklist.append(item);}
        }
      }else checklist?.remove();
    }
  }
}

function syncClaudeMarkdown(): void {
  const attributes=['data-agy-markdown','data-agy-md-code-card','data-agy-md-code-header','data-agy-md-code-body','data-agy-md-code-toolbar'];
  const enabled=document.body.classList.contains('agy-theme-claude')||document.body.classList.contains('agy-theme-codex');
  if(!enabled){
    for(const name of attributes)document.querySelectorAll(`[${name}]`).forEach(node=>node.removeAttribute(name));
    return;
  }
  const mark=(node:Element,name:string)=>{if(!node.hasAttribute(name))node.setAttribute(name,'true');};
  for(const root of document.querySelectorAll<HTMLElement>('[data-testid="autoscroll-viewport"] [role="article"][aria-label="Agent response"] .leading-relaxed.select-text,[data-testid="planner-response-text"] > div,[data-testid="planner-response-text"]')){
    if(root.matches('[data-testid="planner-response-text"]')&&root.querySelector(':scope > div'))continue;
    mark(root,'data-agy-markdown');
    for(const block of root.querySelectorAll<HTMLElement>('pre .code-block')){
      const pre=block.closest('pre');if(!pre)continue;
      const card=pre.firstElementChild;if(!card||!card.contains(block))continue;
      mark(card,'data-agy-md-code-card');
      const header=card.firstElementChild;
      if(header&&header!==block&&!header.contains(block)){
        mark(header,'data-agy-md-code-header');
        const copy=header.querySelector('button[aria-label="Copy code"], button[aria-label*="Copy" i]');if(copy?.parentElement)mark(copy.parentElement,'data-agy-md-code-toolbar');
      }
      const body=block.parentElement;if(body&&body!==card)mark(body,'data-agy-md-code-body');
    }
  }
}

function syncClaudeFilePreviewsInPage(): void {
  const page=window as any;
  const registry=page.__agyFilePreviews || (page.__agyFilePreviews={items:new Set<any>(),byRoot:new WeakMap<Element,any>()});
  const enabled=document.body.classList.contains('agy-theme-claude');
  const dispose=(item:any)=>{item.version++;item.button.remove();item.pane.remove();registry.byRoot.delete(item.root);registry.items.delete(item);};
  for(const item of [...registry.items] as any[])if(!enabled||!item.root.isConnected||!['read','create','edit'].includes(item.root.dataset.agyToolKind))dispose(item);
  registry.autoOpened ||= new Set<HTMLElement>();
  for(const button of [...registry.autoOpened] as HTMLElement[]){
    if(!enabled){if(button.isConnected&&button.getAttribute('aria-expanded')==='true')button.click();registry.autoOpened.delete(button);}
    else if(!button.isConnected)registry.autoOpened.delete(button);
  }
  if(!enabled){document.querySelectorAll('[data-agy-single-file]').forEach(node=>node.removeAttribute('data-agy-single-file'));return;}
  const find=(node:Element,predicate:(props:any)=>boolean,limit=30):any=>{
    const key=Object.keys(node).find(key=>key.startsWith('__reactFiber$'));let fiber=key&&(node as any)[key],root=fiber;
    for(let i=0;root?.return&&i<500;i++)root=root.return;
    if(root?.stateNode?.current&&root.stateNode.current!==root&&fiber?.alternate)fiber=fiber.alternate;
    for(let i=0;fiber&&i<limit;i++,fiber=fiber.return)if(predicate(fiber.memoizedProps||{}))return fiber.memoizedProps;
  };
  const lines=(text:string,start=1,type='context')=>text.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n').map((text,index)=>({text,number:start+index,type}));
  const render=(item:any,rows:any[],path:string,note:string)=>{
    if(!item.root.isConnected||!enabled||!document.body.classList.contains('agy-theme-claude'))return;
    item.pane.replaceChildren();
    const caption=document.createElement('div');caption.className='agy-inline-file-path';caption.textContent=path;item.pane.append(caption);
    const code=document.createElement('div');code.className='agy-inline-file-code';code.setAttribute('role','region');code.setAttribute('aria-label',item.kind==='read'?'File contents':'File change');code.tabIndex=0;
    let chars=0,count=0;
    for(const row of rows){if(count>=1000||chars>=128000)break;chars+=row.text.length;count++;
      const line=document.createElement('div');line.className='agy-inline-file-line';line.dataset.type=row.type;
      const sign=document.createElement('span');sign.className='agy-inline-file-sign';sign.textContent=row.type==='added'?'+':row.type==='removed'?'−':'';sign.setAttribute('aria-hidden','true');
      const number=document.createElement('span');number.className='agy-inline-file-number';number.textContent=String(row.number||'');number.setAttribute('aria-hidden','true');
      const text=document.createElement('code');text.textContent=row.text;line.append(sign,number,text);code.append(line);
    }
    item.pane.append(code);
    if(count<rows.length)note=`Showing ${count} of ${rows.length} lines. Open the file for the full view. ${note}`;
    if(note){const footer=document.createElement('div');footer.className='agy-inline-file-note';footer.textContent=note;item.pane.append(footer);}
  };
  const load=async(item:any,version:number)=>{
    const step=item.step,value=step.step?.value||{},args=value.args||{},info=value.result?.stepRenderInfo;
    const path=item.path,uri=new URL(item.uri);uri.hash='';
    const source=step.metadata?.sourceTrajectoryStepInfo||{};
    const context=find(item.trigger,props=>props.value?.stepHandler,500)?.value;
    const current=()=>version===item.version&&item.root.isConnected&&document.body.classList.contains('agy-theme-claude');
    try{
      if(item.kind!=='read'){
        let diff=value.diff?.unifiedDiff||value.unifiedDiff;
        if(!diff){const api=find(item.trigger,props=>typeof props.value?.getCodeActionDiff==='function',500)?.value;
          if(api&&source.cascadeId&&Number.isInteger(source.stepIndex))try{diff=(await api.getCodeActionDiff({cascadeId:source.cascadeId,stepIndex:source.stepIndex}))?.diff?.unifiedDiff;}catch{}
        }
        if(!current())return;
        if(Array.isArray(diff?.lines)&&diff.lines.length){let old=0,next=0;
          const rows=diff.lines.map((line:any)=>{const type=line.type===1?'added':line.type===2?'removed':'context';if(type!=='removed')next++;if(type!=='added')old++;return{text:String(line.text??line.content??''),number:type==='removed'?old:next,type};});
          render(item,rows,path,'');return;
        }
        const content=args.Content??args.content??value.content;
        if(typeof content==='string'){
          const created=/^created$/i.test(info?.titlePrefix||'');
          render(item,lines(content,1,created?'added':'context'),path,created?'':'A full historical diff is unavailable.');return;
        }
        throw new Error('Saved change is unavailable. Open the file for the full view.');
      }
      // Native providers preserve remote-workspace routing and file-access policy.
      const providers=find(item.trigger,props=>{
        const map=props.value;return map&&typeof map.get==='function'&&typeof map.entries==='function'&&typeof map.get(uri.host)?.readFile==='function';
      },500)?.value;
      const provider=providers?.get(uri.host);if(!provider||typeof provider.stat!=='function')throw new Error('Native file provider is unavailable. Open the file for the full view.');
      const options={conversationId:source.cascadeId||context?.cascadeContext?.cascadeId,userInitiated:true};
      const stat=await provider.stat(uri.href,options);if(!current())return;
      if(stat?.type===2)throw new Error('This item is a folder.');
      if(!Number.isFinite(stat?.size)||stat.size>2*1024*1024)throw new Error('This file is too large for inline preview. Open the full file.');
      const bytes=await provider.readFile(uri.href,options);if(!current())return;
      const text=typeof bytes==='string'?bytes:new TextDecoder('utf-8').decode(bytes||new Uint8Array());
      if(text.length>2*1024*1024||text.slice(0,8192).includes('\0'))throw new Error('Binary or oversized files require the full viewer.');
      const part=info?.titleParts?.find((part:any)=>part.part?.case==='file')?.part.value;
      const start=Math.max(1,Number(part?.startLine)||1)-1,end=Number(part?.endLine)||0;
      let rows=lines(text);if(end>start)rows=rows.slice(start,end);
      render(item,rows,path,'');
    }catch(error){if(current()){item.loaded=false;item.pane.replaceChildren();const note=document.createElement('div');note.className='agy-inline-file-note';note.textContent=error instanceof Error?error.message:'Inline preview is unavailable. Open the full file.';item.pane.append(note);}}
  };
  for(const root of document.querySelectorAll<HTMLElement>('[data-agy-transcript="tool"][data-agy-tool-kind="read"],[data-agy-transcript="tool"][data-agy-tool-kind="create"],[data-agy-transcript="tool"][data-agy-tool-kind="edit"]')){
    const trigger=root.querySelector<HTMLElement>(':scope > [data-agy-transcript="tool-trigger"]');if(!trigger)continue;
    const props=find(trigger,props=>props.step?.step?.case),step=props?.step;
    if(!step||step.status!==3){const existing=registry.byRoot.get(root);if(existing)dispose(existing);continue;}
    const file=trigger.querySelector<HTMLElement>('button[data-uri]');
    const value=step.step.value||{},info=value.result?.stepRenderInfo;
    const part=info?.titleParts?.find((part:any)=>part.part?.case==='file')?.part.value;
    const raw=file?.dataset.uri||part?.uri||value.absolutePathUri;
    if(typeof raw!=='string')continue;
    let uri:URL;try{uri=new URL(raw);}catch{continue;}
    let path=uri.pathname;try{path=decodeURIComponent(path);}catch{}
    if(/^\/[A-Za-z]:\//.test(path))path=path.slice(1).replace(/\//g,'\\');
    const source=step.metadata?.sourceTrajectoryStepInfo||{};
    const key=`${source.cascadeId||''}/${source.stepIndex}/${uri.href}/${root.dataset.agyToolKind}`;
    let item=registry.byRoot.get(root);
    if(item&&item.key!==key){dispose(item);item=undefined;}
    if(item){item.step=step;continue;}
    const button=document.createElement('button');button.type='button';button.className='agy-inline-file-toggle';button.innerHTML='<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';button.setAttribute('aria-label',root.dataset.agyToolKind==='read'?'Preview file contents':'Preview file change');button.setAttribute('aria-expanded','false');
    const pane=document.createElement('div');pane.className='agy-inline-file-preview';pane.hidden=true;
    pane.id=`agy-inline-preview-${Math.random().toString(36).slice(2)}`;button.setAttribute('aria-controls',pane.id);
    const slot=trigger.querySelector<HTMLElement>(':scope > .shrink-0')||trigger;slot.append(button);root.append(pane);
    item={root,trigger,button,pane,step,key,path,uri:uri.href,kind:root.dataset.agyToolKind,version:0,loaded:false};registry.byRoot.set(root,item);registry.items.add(item);
    button.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();const open=pane.hidden;pane.hidden=!open;button.setAttribute('aria-expanded',String(open));
      if(open&&!item.loaded){item.loaded=true;pane.textContent='Loading…';void load(item,++item.version);}
    });
  }
  for(const button of document.querySelectorAll<HTMLElement>('[data-testid="tool-group-collapsible"],[data-testid="worked-for-collapsible"]')){
    const props=find(button,props=>Array.isArray(props.steps)||Array.isArray(props.segment?.steps));
    const steps=(props?.steps||props?.segment?.steps||[]).filter((step:any)=>!['plannerResponse','systemMessage','ephemeralMessage','checkpoint'].includes(step.step?.case));
    const step=steps.length===1?steps[0]:null;
    const file=step?.step?.value?.result?.stepRenderInfo?.titleParts?.some((part:any)=>part.part?.case==='file');
    const name=String(step?.metadata?.toolCall?.name||step?.step?.case||'');
    const single=step?.status===3&&(file||/viewFile|codeAction/.test(name))&&/read_file|view_file|write_file|write_to_file|replace_file|edit_file|viewFile|codeAction/.test(name);
    const root=button.parentElement!;
    if(single){
      if(button.getAttribute('aria-expanded')==='false'&&!registry.autoOpened.has(button)){registry.autoOpened.add(button);button.click();}
      if(button.getAttribute('aria-expanded')==='true'&&button.nextElementSibling)root.setAttribute('data-agy-single-file','true');
    }else root.removeAttribute('data-agy-single-file');
  }
  // A completed execution wrapper and its sole tool group must not repeat the same heading.
  for(const button of document.querySelectorAll<HTMLElement>('[data-testid="worked-for-collapsible"]')){
    const root=button.parentElement!;const groups=root.querySelectorAll<HTMLElement>('[data-testid="tool-group-collapsible"]');
    const own=button.querySelector<HTMLElement>('.agy-transcript-summary')?.dataset.agySignature;
    const inner=groups.length===1?groups[0].querySelector<HTMLElement>('.agy-transcript-summary')?.dataset.agySignature:undefined;
    if(own&&inner===own){
      root.setAttribute('data-agy-transcript-redundant','true');
      const nested=groups[0];if(nested.getAttribute('aria-expanded')==='false'&&!registry.autoOpened.has(nested)){registry.autoOpened.add(nested);nested.click();}
    }else root.removeAttribute('data-agy-transcript-redundant');
  }
}

// Runs in the renderer's world: React's expando properties are isolated from preload.
function nativeControlsInPage(action?: { value?: string | number; orchestratorPlannerValue?: string | number }): boolean {
  const page = window as any;
  const findProps = (selector: string, key: string): any => {
    const element = document.querySelector(selector);
    if (!element) return null;
    const fiberKey = Object.keys(element).find((name) => name.startsWith('__reactFiber$') || name.startsWith('__reactInternalInstance$'));
    let fiber = fiberKey && (element as any)[fiberKey];
    while (fiber) {
      if (fiber.memoizedProps && key in fiber.memoizedProps) return fiber.memoizedProps;
      fiber = fiber.return;
    }
    return null;
  };
  const findContextValue = (selector: string, key: string): any => {
    const element = document.querySelector(selector);
    if (!element) return null;
    const fiberKey = Object.keys(element).find((name) => name.startsWith('__reactFiber$') || name.startsWith('__reactInternalInstance$'));
    let fiber = fiberKey && (element as any)[fiberKey];
    while (fiber) {
      const val = fiber.memoizedProps?.value;
      if (val && typeof val === 'object' && key in val) return val;
      fiber = fiber.return;
    }
    return null;
  };
  const read = () => {
    page.__agySyncClaudeTranscript?.();
    page.__agySyncClaudeFiles?.();
    const models = findProps('[data-testid="model-selector-trigger"]', 'modelOptions');
    const modeCtx = findProps('[data-testid="model-selector-trigger"]', 'modePresets');
    const orchCtx = findContextValue('[data-testid="model-selector-trigger"]', 'orchestratorPlanners');
    const composer = findProps('[data-testid="agent-input-box"]', 'isRunning');
    const options = Array.isArray(models?.modelOptions) ? models.modelOptions : [];
    const rawPlanners: any[] = Array.isArray(orchCtx?.orchestratorPlanners) ? orchCtx.orchestratorPlanners : [];
    const pickedPlannerVal = orchCtx?.orchestratorPick?.model;
    const activePlanner = (pickedPlannerVal !== undefined && pickedPlannerVal !== 'default'
      ? rawPlanners.find((p: any) => String(p.value) === String(pickedPlannerVal))
      : undefined) || orchCtx?.orchestratorDefaultPlanner || rawPlanners[0];
    const activeSelectedModel = modeCtx?.modePresets?.effectiveModel || models?.selectedModel;
    let element = document.querySelector('[role="navigation"][aria-label="Sidebar"]');
    const fiberKey = element && Object.keys(element).find((key) => key.startsWith('__reactFiber$'));
    let fiber = element && fiberKey && (element as any)[fiberKey];
    let history: NativeControlState['history'];
    let userTier: NativeUserTierInfo | undefined;
    while (fiber) {
      const store = fiber.memoizedProps?.value?.store;
      if (typeof store?.getState === 'function') {
        const data = store.getState();
        const summaries = data.trajectorySummaries;
        if (data.userStatus?.userTier && typeof data.userStatus.userTier === 'object') {
          const ut = data.userStatus.userTier;
          userTier = {
            id: typeof ut.id === 'string' ? ut.id : undefined,
            name: typeof ut.name === 'string' ? ut.name : undefined,
            description: typeof ut.description === 'string' ? ut.description : undefined,
            upgradeSubscriptionUri: typeof ut.upgradeSubscriptionUri === 'string' ? ut.upgradeSubscriptionUri : undefined,
            upgradeSubscriptionText: typeof ut.upgradeSubscriptionText === 'string' ? ut.upgradeSubscriptionText : undefined,
            upgradeButtonText: typeof ut.upgradeButtonText === 'string' ? ut.upgradeButtonText : undefined,
          };
        }
        history = {
          loaded: summaries?.hasLoadedInitialSummaries === true,
          userName: typeof data.userStatus?.name === 'string' ? data.userStatus.name : undefined,
          userEmail: typeof data.userStatus?.email === 'string' ? data.userStatus.email : undefined,
          userAvatar: typeof data.userStatus?.profilePictureUrl === 'string' ? data.userStatus.profilePictureUrl : undefined,
          entries: Object.values(summaries?.summaries || {}).map((entry: any) => ({
            created: Number(entry.createdTime?.seconds || entry.trajectoryMetadata?.createdAt?.seconds || 0) * 1000,
            steps: Number.isFinite(Number(entry.stepCount)) ? Number(entry.stepCount) : 0,
            project: entry.trajectoryMetadata?.projectId || entry.trajectoryMetadata?.workspaceUris?.[0] || '', 
          })),
        };
        break;
      }
      fiber = fiber.return;
    }
    if (!userTier) {
      const statusHolder = findProps('[data-testid="model-selector-trigger"]', 'userStatus');
      const ut = statusHolder?.userStatus?.userTier;
      if (ut && typeof ut === 'object') {
        userTier = {
          id: typeof ut.id === 'string' ? ut.id : undefined,
          name: typeof ut.name === 'string' ? ut.name : undefined,
          description: typeof ut.description === 'string' ? ut.description : undefined,
          upgradeSubscriptionUri: typeof ut.upgradeSubscriptionUri === 'string' ? ut.upgradeSubscriptionUri : undefined,
          upgradeSubscriptionText: typeof ut.upgradeSubscriptionText === 'string' ? ut.upgradeSubscriptionText : undefined,
          upgradeButtonText: typeof ut.upgradeButtonText === 'string' ? ut.upgradeButtonText : undefined,
        };
      }
    }
    let reasoningPreview = '';
    const thinkingTriggers = Array.from(document.querySelectorAll('[data-turn-content="latest"] [data-testid="thinking-collapsible-trigger"]'));
    for (const trigger of thinkingTriggers.reverse()) {
      const key = Object.keys(trigger).find((name) => name.startsWith('__reactFiber$'));
      let current = key && (trigger as any)[key];
      for (let depth = 0; current && depth < 12; depth++, current = current.return) {
        const props = current.memoizedProps;
        if (typeof props?.thinking === 'string') {
          if (!props.stepHasNonThinkingContent && props.status !== 3) {
            const paragraphs = props.thinking.trim().split(/\n\s*\n/).filter(Boolean);
            reasoningPreview = (paragraphs[paragraphs.length - 1] || '').replace(/\s+/g, ' ').slice(0, 240);
          }
          break;
        }
      }
      if (reasoningPreview) break;
    }
    const normalizeRt = (rt: any): string | undefined => typeof rt === 'string'
      ? rt
      : (rt && typeof rt === 'object' && rt.seconds ? new Date(Number(rt.seconds) * 1000).toISOString() : undefined);
    const modelQuotas = options.flatMap((opt: any) => {
      const qi = opt?.quotaInfo;
      const out: Array<{ id: string; label: string; remainingFraction: number; resetTime?: string }> = [];
      const baseId = String(opt.modelId || opt.value || opt.label || '');
      const baseLabel = String(opt.label || opt.modelId || '');
      const frac = qi?.remainingFraction;
      if (typeof frac === 'number' && Number.isFinite(frac)) {
        out.push({ id: baseId, label: baseLabel, remainingFraction: Math.max(0, Math.min(1, frac)), resetTime: normalizeRt(qi?.resetTime) });
      }
      const wq = qi?.weeklyQuotaInfo || opt?.weeklyQuotaInfo;
      const wFrac = typeof qi?.weeklyRemainingFraction === 'number'
        ? qi.weeklyRemainingFraction
        : (typeof wq?.remainingFraction === 'number' ? wq.remainingFraction : undefined);
      if (typeof wFrac === 'number' && Number.isFinite(wFrac)) {
        out.push({
          id: `${baseId}:weekly`,
          label: `${baseLabel} (Weekly)`,
          remainingFraction: Math.max(0, Math.min(1, wFrac)),
          resetTime: normalizeRt(qi?.weeklyResetTime || wq?.resetTime),
        });
      }
      if (Array.isArray(qi?.buckets)) {
        for (const b of qi.buckets) {
          if (typeof b?.remainingFraction === 'number' && Number.isFinite(b.remainingFraction)) {
            out.push({
              id: String(b.id || b.window || `${baseId}:bucket`),
              label: `${baseLabel} ${b.window || b.displayName || ''}`.trim(),
              remainingFraction: Math.max(0, Math.min(1, b.remainingFraction)),
              resetTime: normalizeRt(b.resetTime),
            });
          }
        }
      }
      return out;
    });
    const state = {
      permissionsLabel: document.querySelector('[data-testid="permissions-selector-trigger"]')?.textContent?.trim(),
      reasoningPreview,
      history,
      userTier,
      selectedModel: activeSelectedModel && {
        label: activeSelectedModel.label,
        value: activeSelectedModel.value,
        ...(activeSelectedModel.iconDetails && (activeSelectedModel.iconDetails.uri || activeSelectedModel.iconDetails.darkUri)
          ? { iconDetails: { ...(activeSelectedModel.iconDetails.uri ? { uri: activeSelectedModel.iconDetails.uri } : {}), ...(activeSelectedModel.iconDetails.darkUri ? { darkUri: activeSelectedModel.iconDetails.darkUri } : {}) } }
          : {}),
      },
      modelOptions: options.map((opt: any) => ({
        label: opt.label,
        value: opt.value,
        disabled: !!opt.disabled,
        ...(typeof opt.tagTitle === 'string' && opt.tagTitle ? { tagTitle: opt.tagTitle } : {}),
        ...(typeof opt.tagDescription === 'string' && opt.tagDescription ? { tagDescription: opt.tagDescription } : {}),
        ...(typeof opt.modelId === 'string' && opt.modelId ? { modelId: opt.modelId } : {}),
        ...(opt.isCustom ? { isCustom: true } : {}),
        ...(opt.iconDetails && (opt.iconDetails.uri || opt.iconDetails.darkUri)
          ? { iconDetails: { ...(opt.iconDetails.uri ? { uri: opt.iconDetails.uri } : {}), ...(opt.iconDetails.darkUri ? { darkUri: opt.iconDetails.darkUri } : {}) } }
          : {}),
        ...(opt.quotaInfo && typeof opt.quotaInfo.remainingFraction === 'number'
          ? { quotaInfo: { remainingFraction: Math.max(0, Math.min(1, opt.quotaInfo.remainingFraction)), resetTime: normalizeRt(opt.quotaInfo.resetTime) } }
          : {}),
      })),
      ...(rawPlanners.length > 0 ? {
        orchestratorPlanners: rawPlanners.map((opt: any) => ({
          label: opt.label,
          value: opt.value,
          disabled: !!opt.disabled,
          ...(typeof opt.modelId === 'string' && opt.modelId ? { modelId: opt.modelId } : {}),
          ...(opt.iconDetails && (opt.iconDetails.uri || opt.iconDetails.darkUri)
            ? { iconDetails: { ...(opt.iconDetails.uri ? { uri: opt.iconDetails.uri } : {}), ...(opt.iconDetails.darkUri ? { darkUri: opt.iconDetails.darkUri } : {}) } }
            : {}),
        })),
        ...(activePlanner ? {
          orchestratorSelectedPlanner: {
            label: activePlanner.label,
            value: activePlanner.value,
            disabled: !!activePlanner.disabled,
            ...(activePlanner.iconDetails && (activePlanner.iconDetails.uri || activePlanner.iconDetails.darkUri)
              ? { iconDetails: { ...(activePlanner.iconDetails.uri ? { uri: activePlanner.iconDetails.uri } : {}), ...(activePlanner.iconDetails.darkUri ? { darkUri: activePlanner.iconDetails.darkUri } : {}) } }
              : {}),
          },
        } : {}),
      } : {}),
      modelQuotas,
      running: composer?.isRunning,
      existingConversation: composer?.inExistingConversation,
      conversationId: composer?.cascadeId || '',
    };
    const serialized = JSON.stringify(state);
    if (serialized !== page.__agyNativeControlBridge.last) {
      page.__agyNativeControlBridge.last = serialized;
      window.dispatchEvent(new CustomEvent('agy:native-state', { detail: serialized }));
    }
  };
  if (!page.__agyNativeControlBridge) {
    const bridge = { last: '', pending: undefined as any, observer: undefined as any };
    page.__agyNativeControlBridge = bridge;
    bridge.observer = new MutationObserver(() => {
      if (bridge.pending) return;
      bridge.pending = setTimeout(() => { bridge.pending = undefined; read(); }, 80);
    });
    bridge.observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'data-testid', 'disabled'] });
    window.addEventListener('pagehide', () => { bridge.observer.disconnect(); clearTimeout(bridge.pending); }, { once: true });
  }
  if (action) {
    const props = findProps('[data-testid="model-selector-trigger"]', 'modelOptions');
    const modeCtx = findProps('[data-testid="model-selector-trigger"]', 'modePresets');
    const orchCtx = findContextValue('[data-testid="model-selector-trigger"]', 'orchestratorPlanners');
    let ok = false;
    if (action.value !== undefined) {
      const option = props?.modelOptions?.find((opt: any) => String(opt.value) === String(action.value) && !opt.disabled);
      if (option) {
        const mp = modeCtx?.modePresets;
        if (mp?.activeMode && typeof mp.bindModeModel === 'function') {
          mp.bindModeModel(mp.activeMode, option);
          ok = true;
        } else if (typeof props?.setSelectedModel === 'function') {
          props.setSelectedModel(option);
          ok = true;
        }
      }
    }
    if (action.orchestratorPlannerValue !== undefined && typeof orchCtx?.orchestratorPick?.select === 'function') {
      orchCtx.orchestratorPick.select(action.orchestratorPlannerValue);
      ok = true;
    }
    if (!ok) return false;
    props?.setIsOpen?.(false);
    setTimeout(read, 0);
    return true;
  }
  read();
  return true;
}

function setupNativeControlBridge(): void {
  if (!webFrame?.executeJavaScript) return;
  let lastSentModelLabel = '';
  window.addEventListener('agy:native-state', (event: Event) => {
    try {
      const state = JSON.parse((event as CustomEvent<string>).detail) as NativeControlState;
      if (!Array.isArray(state.modelOptions)) return;
      if (state.conversationId !== nativeControlState?.conversationId) { insightsData = null; insightsReadAt = 0; closeInsightsPopover?.(); }
      nativeControlState = state;
      const nextLabel = String(state.selectedModel?.label || '').trim();
      if (nextLabel && nextLabel !== lastSentModelLabel) {
        lastSentModelLabel = nextLabel;
        void ipcRenderer.invoke('proxy:set-active-model', nextLabel).catch(() => {});
      }
      onNativeGenerationState?.(state);
      syncClaudeIdentity();
      syncMessageControls();
      if (!syncAuthScreenThemeSuspension()) {
        if (document.body.classList.contains('agy-theme-claude')) morphToClaudeDesktop();
        else if (document.body.classList.contains('agy-theme-codex')) {
          morphToCodexDesktop();
          if (state.modelQuotas?.length && agyLastCodexQuota.rowsCount === 0) void syncCodexUsageGauge(true);
        }
        else if (document.body.classList.contains('agy-theme-zcode')) morphToZcodeDesktop();
        else recordOfficialModelIcons(state.selectedModel, state.modelOptions);
        syncInsightsUi(); void refreshInsights();
      }
    } catch (error) { console.warn('[Antigravity+] Native control state unavailable', error); }
  });
  void webFrame.executeJavaScript(`window.__agySyncClaudeTranscript = (${syncClaudeTranscriptInPage.toString()}); window.__agySyncClaudeFiles = (${syncClaudeFilePreviewsInPage.toString()}); (${nativeControlsInPage.toString()})()`).catch((error) => {
    console.warn('[Antigravity+] Could not connect native model controls', error);
  });
}

function modelFamily(label: string): string {
  return label.replace(/\s*\((?:Minimal|Low|Medium|High|Extra\s+High|XHigh|Max)\)\s*$/i, '').trim();
}

function classifyQuotaWindow(windowVal?: unknown, combinedLabel = '', resetTime?: string): 'weekly' | '5h' {
  const winStr = String(windowVal || '').trim().toLowerCase();
  if (/week|7d|168h|604800|недел/i.test(winStr) || /week|7d|168h|недел/i.test(combinedLabel)) return 'weekly';
  if (/5h|daily|\b[1-5]h\b|\b\d+m\b/i.test(winStr)) return '5h';
  if (resetTime) {
    const resetMs = Date.parse(resetTime);
    // Google Antigravity's short rolling window is 5h; any reset > 6h out is a weekly/multi-day bucket
    if (Number.isFinite(resetMs) && resetMs - Date.now() > 6 * 3600 * 1000) return 'weekly';
  }
  return '5h';
}

function pickPreferredModelVariant(variants: NativeModelOptionEntry[], currentValue?: string | number): NativeModelOptionEntry {
  const currentMatch = currentValue !== undefined ? variants.find((opt) => String(opt.value) === String(currentValue)) : undefined;
  if (currentMatch && !currentMatch.disabled) return currentMatch;
  const fam = variants[0]?.label ? modelFamily(String(variants[0].label)) : '';
  const savedFamilyEffort = fam ? agyModelLastEffort[fam] : '';
  const preferredEfforts = [savedFamilyEffort, agyActiveEffort, 'High', 'Medium', 'Max', 'Extra High', 'Low', 'Minimal'].filter(Boolean);
  for (const effort of preferredEfforts) {
    const match = variants.find((opt) => !opt.disabled && new RegExp(`\\b${effort.replace(/\s+/g, '\\s+')}\\b`, 'i').test(opt.label || ''));
    if (match) return match;
  }
  return variants.find((opt) => !opt.disabled) || variants[0];
}

function resolvePlanUpgradeMeta(userTier?: NativeUserTierInfo): {
  planName: string;
  planSubtitle: string;
  buttonText: string;
  accessText: string;
  uri: string;
} {
  const id = userTier?.id || '';
  const rawName = userTier?.description || userTier?.name || '';
  const btn = userTier?.upgradeButtonText || '';
  const uri = userTier?.upgradeSubscriptionUri || 'https://one.google.com/about/plans';
  if (btn && !/\bupgrade\b/i.test(btn)) {
    return { planName: rawName, planSubtitle: '', buttonText: btn, accessText: btn, uri };
  }
  switch (id) {
    case 'free-tier':
    case 'g1-plus-tier':
      return {
        planName: rawName === 'Antigravity Starter Quota' ? 'Starter Quota' : (rawName || 'Starter Quota'),
        planSubtitle: btn ? '' : 'Higher limits on AI Pro',
        buttonText: btn || t('upgrade'),
        accessText: t('upgradeForAccess'),
        uri,
      };
    case 'g1-pro-tier':
      return /\btrial\b/i.test(rawName)
        ? { planName: rawName, planSubtitle: 'Start paid Pro for Argon & Neon', buttonText: btn || t('upgrade'), accessText: t('upgradeForAccess'), uri }
        : { planName: rawName, planSubtitle: 'Higher limits on AI Ultra', buttonText: btn || 'Upgrade to AI Ultra', accessText: t('upgradeForAccess'), uri };
    case 'g1-ultra-lite-tier':
      return { planName: rawName, planSubtitle: 'Upgrade for highest rate limits', buttonText: btn || t('upgrade'), accessText: t('upgradeForAccess'), uri };
    default:
      return { planName: rawName, planSubtitle: '', buttonText: btn || t('upgrade'), accessText: t('upgradeForAccess'), uri };
  }
}

function partitionModelPickerOptions(options: NativeModelOptionEntry[]): {
  available: NativeModelOptionEntry[];
  locked: NativeModelOptionEntry[];
  lockedHeader: string;
} {
  const available: NativeModelOptionEntry[] = [];
  const locked: NativeModelOptionEntry[] = [];
  const seenLockedFam = new Set<string>();
  for (const opt of options) {
    const isPlanLocked = opt.disabled === true && !!opt.tagTitle?.trim() && !opt.isCustom;
    if (isPlanLocked) {
      const fam = modelFamily(opt.label || '') || opt.label;
      if (!seenLockedFam.has(fam)) {
        seenLockedFam.add(fam);
        locked.push(opt);
      }
    } else {
      available.push(opt);
    }
  }
  const firstDesc = locked[0]?.tagDescription?.trim();
  const lockedHeader = firstDesc && locked.every((o) => o.tagDescription?.trim() === firstDesc)
    ? firstDesc
    : 'Not available on your plan';
  return { available, locked, lockedHeader };
}

function openPlanUpgradeUri(uri: string): void {
  const safe = typeof uri === 'string' && /^https:\/\//i.test(uri) ? uri : 'https://one.google.com/about/plans';
  void poolAPI.openExternal(safe).catch(() => {
    try { window.open(safe, '_blank', 'noopener,noreferrer'); } catch {}
  });
}

// ─── React Fiber Integration for Silent Model & Effort Switching ───────
function getModelFiberProps(): any {
  if (nativeControlState) return {
    ...nativeControlState,
    setSelectedModel: (option: { value: string | number }) => webFrame.executeJavaScript(
      `(${nativeControlsInPage.toString()})(${JSON.stringify({ value: option.value })})`,
    ),
    setOrchestratorPlanner: (plannerValue: string | number, orchestratorValue?: string | number) => webFrame.executeJavaScript(
      `(${nativeControlsInPage.toString()})(${JSON.stringify({
        ...(orchestratorValue !== undefined ? { value: orchestratorValue } : {}),
        orchestratorPlannerValue: plannerValue,
      })})`,
    ),
  };
  const trig = document.querySelector('button[data-testid="model-selector-trigger"]');
  if (!trig) return null;
  const fiberKey = Object.keys(trig).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
  if (!fiberKey) return null;
  let curr = (trig as any)[fiberKey];
  let modelProps: any = null;
  let orchCtx: any = null;
  while (curr) {
    if (!modelProps && curr.memoizedProps && curr.memoizedProps.setSelectedModel && curr.memoizedProps.modelOptions) {
      modelProps = curr.memoizedProps;
    }
    const v = curr.memoizedProps?.value;
    if (!orchCtx && v && typeof v === 'object' && Array.isArray(v.orchestratorPlanners)) {
      orchCtx = v;
    }
    if (modelProps && orchCtx) break;
    curr = curr.return;
  }
  if (!modelProps) return null;
  const planners: NativeModelOptionEntry[] | undefined = Array.isArray(modelProps.orchestratorPlanners)
    ? modelProps.orchestratorPlanners
    : (Array.isArray(orchCtx?.orchestratorPlanners) ? orchCtx.orchestratorPlanners : undefined);
  const pickedVal = orchCtx?.orchestratorPick?.model;
  const selectedPlanner = modelProps.orchestratorSelectedPlanner
    || (pickedVal !== undefined && pickedVal !== 'default'
      ? planners?.find((p) => String(p.value) === String(pickedVal))
      : undefined)
    || orchCtx?.orchestratorDefaultPlanner
    || planners?.[0];
  return {
    ...modelProps,
    ...(planners ? { orchestratorPlanners: planners, orchestratorSelectedPlanner: selectedPlanner } : {}),
    setOrchestratorPlanner: async (plannerValue: string | number, orchestratorValue?: string | number) => {
      if (orchestratorValue !== undefined) {
        const orchOpt = modelProps.modelOptions?.find((o: any) => String(o.value) === String(orchestratorValue) && !o.disabled);
        if (orchOpt) await modelProps.setSelectedModel?.(orchOpt);
      }
      if (typeof modelProps.setOrchestratorPlanner === 'function') {
        return modelProps.setOrchestratorPlanner(plannerValue, orchestratorValue);
      }
      if (typeof orchCtx?.orchestratorPick?.select === 'function') {
        orchCtx.orchestratorPick.select(plannerValue);
        return true;
      }
      return false;
    },
  };
}

function extractEffortName(label: string): string {
  const m = /\b(Extra\s+High|XHigh|Minimal|Low|Medium|High|Max|Thinking)\b/i.exec(String(label || ''));
  if (!m) return '';
  const raw = m[1];
  if (/^extra\s+high$/i.test(raw)) return 'Extra High';
  if (/^xhigh$/i.test(raw)) return 'XHigh';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function getActiveEffortContext(fiberProps: any): {
  isOrchestrator: boolean;
  activeLabel: string;
  activeFamily: string;
  pool: NativeModelOptionEntry[];
  selectOption: (opt: NativeModelOptionEntry) => Promise<boolean>;
} {
  const selectedLabel = String(fiberProps?.selectedModel?.label || '');
  const isOrch = isOrchestratorModelLabel(selectedLabel);
  const planners: NativeModelOptionEntry[] = Array.isArray(fiberProps?.orchestratorPlanners) ? fiberProps.orchestratorPlanners : [];
  if (isOrch && planners.length > 0) {
    const activePlanner = fiberProps.orchestratorSelectedPlanner || planners[0];
    const plannerLabel = String(activePlanner?.label || '');
    return {
      isOrchestrator: true,
      activeLabel: plannerLabel,
      activeFamily: modelFamily(plannerLabel),
      pool: planners,
      selectOption: async (opt) => (await fiberProps.setOrchestratorPlanner?.(opt.value)) !== false,
    };
  }
  const pool: NativeModelOptionEntry[] = Array.isArray(fiberProps?.modelOptions) ? fiberProps.modelOptions : [];
  return {
    isOrchestrator: isOrch,
    activeLabel: selectedLabel,
    activeFamily: modelFamily(selectedLabel),
    pool,
    selectOption: async (opt) => (await fiberProps.setSelectedModel?.(opt)) !== false,
  };
}

async function setAntigravityEffort(effort: string): Promise<boolean> {
  const fiberProps = getModelFiberProps();
  if (!fiberProps) return false;
  const ctx = getActiveEffortContext(fiberProps);
  if (!Array.isArray(ctx.pool) || !ctx.pool.length) return false;
  const rx = new RegExp(`\\b${effort.replace(/\s+/g, '\\s+')}\\b`, 'i');
  const target = ctx.pool.find((opt) => !opt.disabled && modelFamily(opt.label || '') === ctx.activeFamily && rx.test(opt.label || ''));
  if (target) {
    const accepted = await ctx.selectOption(target);
    if (accepted === false) return false;
    agyActiveEffort = effort;
    recordModelLastEffort(String(target.label || `${ctx.activeFamily} (${effort})`));
    updateModelAndEffortPills();
    return true;
  }
  return false;
}

type OrderedModelPickerItem =
  | { kind: 'model'; family: string }
  | { kind: 'orchestrator'; families: string[] };

/**
 * Preserves Antigravity's official model picker ordering (Photo 2):
 * Gemini models on top, the single `Orchestrator` submenu row IN THE MIDDLE
 * (between Gemini and Claude), and Claude / other models underneath.
 */
function buildOrderedModelPickerItems(options: NativeModelOptionEntry[]): OrderedModelPickerItem[] {
  const families = [...new Set(options.map((o) => modelFamily(String(o.label || '')) || String(o.label || '')).filter(Boolean))];
  const regular = families.filter((f) => !isOrchestratorModelLabel(f));
  const orch = families.filter((f) => isOrchestratorModelLabel(f));
  const items: OrderedModelPickerItem[] = regular.map((family) => ({ kind: 'model', family }));
  if (orch.length === 0) return items;

  // Insert Orchestrator right after the last Gemini family (so it sits cleanly between Gemini and Claude like official Antigravity)
  let insertAt = -1;
  for (let i = 0; i < regular.length; i++) {
    if (/gemini|gemma/i.test(regular[i])) insertAt = i + 1;
  }
  if (insertAt < 0) {
    // Fallback: natural index of the first Orchestrator option, or exact midpoint
    const firstOrchIdx = families.findIndex((f) => isOrchestratorModelLabel(f));
    insertAt = firstOrchIdx > 0 && firstOrchIdx < regular.length ? firstOrchIdx : Math.ceil(regular.length / 2);
  }
  items.splice(insertAt, 0, { kind: 'orchestrator', families: orch });
  return items;
}

function updateModelAndEffortPills(): void {
  const pModel = document.getElementById('agy-pill-model');
  const pEffort = document.getElementById('agy-pill-effort');
  const fiberProps = getModelFiberProps();
  const allOptions: NativeModelOptionEntry[] = Array.isArray(fiberProps?.modelOptions) ? fiberProps.modelOptions : [];
  const planners: NativeModelOptionEntry[] = Array.isArray(fiberProps?.orchestratorPlanners) ? fiberProps.orchestratorPlanners : [];
  const iconPool = planners.length ? [...allOptions, ...planners] : allOptions;
  recordOfficialModelIcons(fiberProps?.selectedModel, iconPool);

  const currentLabel = fiberProps?.selectedModel?.label || '';
  const effCtx = getActiveEffortContext(fiberProps);
  if (pModel) {
    // Photo 3 style across all custom UIs: "[Official Icon] Model Name" (effort stays in #agy-pill-effort)
    const isOrch = isOrchestratorModelLabel(currentLabel);
    const plannerFam = isOrch && effCtx.activeFamily ? effCtx.activeFamily : '';
    const targetText = isOrch
      ? (plannerFam && !isOrchestratorModelLabel(plannerFam) ? `${t('orchestrator')} · ${plannerFam}` : t('orchestrator'))
      : (currentLabel ? modelFamily(currentLabel) : 'Select model');
    const iconLabel = isOrch && effCtx.activeLabel ? effCtx.activeLabel : currentLabel;
    const iconDetails = isOrch && fiberProps?.orchestratorSelectedPlanner?.iconDetails
      ? fiberProps.orchestratorSelectedPlanner.iconDetails
      : fiberProps?.selectedModel?.iconDetails;
    const iconHtml = iconLabel && !document.body.classList.contains('agy-theme-codex')
      ? renderOfficialModelIcon(iconLabel, 14, { iconDetails, allOptions: iconPool, reserveSlot: false })
      : '';
    const modelKey = `${currentLabel}|${targetText}|${iconHtml}`;
    if (pModel.dataset.agyModelKey !== modelKey || pModel.textContent !== targetText) {
      pModel.dataset.agyModelKey = modelKey;
      pModel.innerHTML = `${iconHtml}<span class="agy-pill-model-text">${agyEsc(targetText)}</span>`;
    }
  }

  if (pEffort) {
    const hasEffortVariants = effCtx.pool.some((opt) =>
      !opt.disabled && modelFamily(String(opt.label || '')) === effCtx.activeFamily &&
      /\b(?:Minimal|Low|Medium|High|Extra\s+High|XHigh|Max)\b/i.test(String(opt.label || '')),
    );
    pEffort.hidden = Boolean(effCtx.activeLabel) && !hasEffortVariants;
    const extracted = extractEffortName(effCtx.activeLabel);
    const targetEffort = extracted || 'Default';
    if (extracted && extracted !== 'Thinking') {
      agyActiveEffort = extracted;
      recordModelLastEffort(effCtx.activeLabel);
    }
    if (pEffort.textContent !== targetEffort) pEffort.textContent = targetEffort;
  }
}

// ─── Shared LS Project, Chat Row, MCP Connectors & Codex UI ─────────────
type ProjectMetaEntry = { color?: string; badge?: string; icon?: string; label?: string; pinned?: boolean; archived?: boolean; section?: string; folders?: string[] };
type ChatMetaEntry = { pinned?: boolean; customTitle?: string; archived?: boolean };
interface ProjectsMetaStore {
  projects: Record<string, ProjectMetaEntry>;
  chats: Record<string, ChatMetaEntry>;
}
let agyProjectsMeta: ProjectsMetaStore = { projects: {}, chats: {} };
let agyProjectsMetaLoaded = false;
let agyProjectsMetaPending: Promise<ProjectsMetaStore> | null = null;
const agyKnownWorkspaceByName = new Map<string, string>();
let agyWorkspaceCacheFetchedAt = 0;

function toFileUriFromPath(fsPath: string): string {
  const raw = String(fsPath || '').trim();
  if (!raw) return '';
  if (raw.startsWith('file://')) return raw;
  const norm = raw.replace(/\\/g, '/');
  const segs = norm.split('/').map((seg, i) => (i === 0 && /^[a-zA-Z]:$/.test(seg) ? `${seg[0].toLowerCase()}%3A` : encodeURIComponent(seg))).join('/');
  return segs.startsWith('/') ? `file://${segs}` : `file:///${segs}`;
}

function isAbsFsPath(p?: string): boolean {
  return !!p && /^(?:[a-zA-Z]:[/\\]|\\\\|\/)/.test(fromFileUri(p).trim());
}

function recordKnownWorkspacePath(raw: string): void {
  const clean = fromFileUri(raw).trim();
  if (!clean) return;
  if (/^(?:[a-zA-Z]:[/\\]|\\\\|\/)/.test(clean)) {
    const base = formatPathBasename(clean).toLowerCase();
    if (base && !agyKnownWorkspaceByName.has(base)) {
      agyKnownWorkspaceByName.set(base, clean);
    }
  }
}

function collectKnownWorkspacePathsFromDom(): void {
  if (typeof document === 'undefined') return;
  const roots: Element[] = [
    ...Array.from(document.querySelectorAll('button[data-testid="project-selector-trigger"], [role="navigation"][aria-label="Sidebar"], [data-sidebar-scroll-container]')),
    ...Array.from(document.querySelectorAll('[data-testid="project-header"]')),
    ...Array.from(document.querySelectorAll('[data-testid="conversation-row-sidebar"]')).slice(0, 30),
  ];
  const walkVal = (value: unknown, depth = 0): void => {
    if (!value || typeof value !== 'object' || depth > 7) return;
    if (Array.isArray(value)) {
      for (const item of value.slice(0, 40)) {
        if (typeof item === 'string') recordKnownWorkspacePath(item);
        else walkVal(item, depth + 1);
      }
      return;
    }
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === 'string' && (/uri|path|folder|dir|root|workspace/i.test(k) || v.startsWith('file://') || /^[a-zA-Z]:[/\\]/.test(v))) {
        recordKnownWorkspacePath(v);
      } else if (v && typeof v === 'object' && !k.startsWith('_') && k !== 'children' && k !== 'return' && k !== 'alternate') {
        walkVal(v, depth + 1);
      }
    }
  };
  for (const el of roots) {
    const fKey = Object.keys(el).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
    let curr = fKey ? (el as any)[fKey] : null;
    for (let i = 0; i < 20 && curr; i++, curr = curr.return) {
      if (curr.memoizedProps) walkVal(curr.memoizedProps, 0);
      if (curr.memoizedState) walkVal(curr.memoizedState, 0);
    }
  }
}

async function refreshWorkspacePathCache(force = false): Promise<void> {
  collectKnownWorkspacePathsFromDom();
  if (!force && Date.now() - agyWorkspaceCacheFetchedAt < 60_000) return;
  agyWorkspaceCacheFetchedAt = Date.now();
  try {
    const [wsRes, dirRes, trajRes, listProjRes, readProjRes] = await Promise.all([
      callLsRpc('GetWorkspaceInfos', {}).catch(() => null),
      callLsRpc('GetWorkingDirectories', {}).catch(() => null),
      callLsRpc('GetAllCascadeTrajectories', {}).catch(() => null),
      callLsRpc('ListProjects', {}).catch(() => null),
      callLsRpc('ReadProjects', {}).catch(() => null),
    ]);
    const walk = (node: unknown, depth = 0) => {
      if (!node || typeof node !== 'object' || depth > 12) return;
      if (Array.isArray(node)) {
        for (const item of node) {
          if (typeof item === 'string') recordKnownWorkspacePath(item);
          else walk(item, depth + 1);
        }
        return;
      }
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (typeof v === 'string' && (/uri|path|folder|dir|root|workspace/i.test(k) || v.startsWith('file://') || /^[a-zA-Z]:[/\\]/.test(v))) {
          recordKnownWorkspacePath(v);
        } else if (v && typeof v === 'object') {
          walk(v, depth + 1);
        }
      }
    };
    walk(wsRes?.data);
    walk(dirRes?.data);
    walk(trajRes?.data);
    walk(listProjRes?.data);
    walk(readProjRes?.data);
  } catch {
    /* ignore */
  }
}
const PROJECT_COLORS = ['#10a37f', '#d97757', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4', '#6b7280'];
const PROJECT_ICON_PRESETS: Array<{ id: string; label: string; svg: () => string }> = [
  { id: '', label: 'Letter', svg: () => '' },
  { id: 'folder', label: 'Folder', svg: () => CLAUDE_ICONS.cxFolder },
  { id: 'globe', label: 'Web', svg: () => CLAUDE_ICONS.cxGlobe },
  { id: 'terminal', label: 'Terminal', svg: () => CLAUDE_ICONS.cxTerminal },
  { id: 'flask', label: 'Lab', svg: () => CLAUDE_ICONS.cxFlask },
  { id: 'code', label: 'Code', svg: () => CLAUDE_ICONS.code },
  { id: 'spark', label: 'AI', svg: () => CLAUDE_ICONS.spark },
];

function fromFileUri(raw: string): string {
  if (!raw || !raw.startsWith('file://')) return raw || '';
  try {
    let p = decodeURIComponent(raw.replace(/^file:\/\/(?:localhost)?/i, ''));
    if (/^\/[a-zA-Z]:/.test(p)) p = p.slice(1);
    return p;
  } catch {
    return raw;
  }
}

function formatPathBasename(p: string): string {
  const clean = fromFileUri(p).replace(/[/\\]+$/, '');
  return clean.split(/[/\\]/).pop() || clean;
}

function loadProjectsMeta(): Promise<ProjectsMetaStore> {
  if (agyProjectsMetaLoaded) return Promise.resolve(agyProjectsMeta);
  if (agyProjectsMetaPending) return agyProjectsMetaPending;
  agyProjectsMetaPending = ipcRenderer.invoke('projects:list-meta')
    .then((res: any) => {
      if (res?.success) {
        agyProjectsMeta = {
          projects: res.projects && typeof res.projects === 'object' ? res.projects : {},
          chats: res.chats && typeof res.chats === 'object' ? res.chats : {},
        };
        agyProjectsMetaLoaded = true;
        Object.keys(agyProjectsMeta.projects).forEach(recordKnownWorkspacePath);
        void refreshWorkspacePathCache();
      }
      return agyProjectsMeta;
    })
    .catch(() => agyProjectsMeta)
    .finally(() => { agyProjectsMetaPending = null; });
  return agyProjectsMetaPending;
}

async function saveProjectsMeta(): Promise<void> {
  try {
    const res = await ipcRenderer.invoke('projects:save-meta', agyProjectsMeta);
    if (res?.success) {
      agyProjectsMeta = {
        projects: res.projects && typeof res.projects === 'object' ? res.projects : agyProjectsMeta.projects,
        chats: res.chats && typeof res.chats === 'object' ? res.chats : agyProjectsMeta.chats,
      };
    }
  } catch {}
  syncProjectBadges();
  syncChatRowActions();
}

async function callLsRpc(method: string, payload?: Record<string, unknown>): Promise<any> {
  try {
    return await ipcRenderer.invoke('ls:rpc', method, payload || {});
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function ensureSharedUiStyles(): void {
  if (typeof document === 'undefined' || !document) return;
  try {
    const plat = `${typeof navigator !== 'undefined' ? (navigator.platform || navigator.userAgent || '') : ''} ${typeof process !== 'undefined' ? (process.platform || '') : ''}`;
    if (document.documentElement && /win/i.test(plat)) {
      document.documentElement.dataset.agyPlatform = 'win';
    }
  } catch { /* ignore */ }
  const needsShared = !!document.body && (
    document.body.classList.contains('agy-theme-claude')
    || document.body.classList.contains('agy-theme-codex')
    || document.body.classList.contains('agy-theme-zcode')
    || document.body.classList.contains('agy-theme-antigravity-flatnew')
  );
  let el = document.getElementById('agy-shared-ui-styles') as HTMLStyleElement | null;
  if (needsShared) {
    if (!el) {
      el = document.createElement('style');
      el.id = 'agy-shared-ui-styles';
      el.textContent = SHARED_THEME_UI_CSS;
      document.head.append(el);
    } else if (el.textContent !== SHARED_THEME_UI_CSS) {
      el.textContent = SHARED_THEME_UI_CSS;
    }
  } else {
    el?.remove();
  }
}

function extractConversationIdFromRow(row: HTMLElement): string {
  const direct = row.getAttribute('data-conversation-id') || row.getAttribute('data-cascade-id') || row.getAttribute('data-id');
  if (direct) return direct;
  const link = row.closest('a[href*="/c/"]') || row.querySelector<HTMLAnchorElement>('a[href*="/c/"]');
  const hrefMatch = /\/c\/([a-z0-9-]+)/i.exec(link?.getAttribute('href') || '');
  if (hrefMatch) return hrefMatch[1];
  const fiberKey = Object.keys(row).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
  let curr = fiberKey ? (row as any)[fiberKey] : null;
  for (let i = 0; i < 16 && curr; i++, curr = curr.return) {
    const p = curr.memoizedProps;
    const id = p?.cascadeId || p?.conversationId || p?.trajectoryId || (typeof p?.id === 'string' && /^[a-f0-9-]{8,}$/i.test(p.id) ? p.id : '');
    if (id) return String(id);
  }
  return '';
}

function getChatKeyFromRow(row: HTMLElement): string {
  return extractConversationIdFromRow(row) || row.querySelector('span.truncate, a, div')?.textContent?.trim() || '';
}

function extractWorkspacePathFromProps(value: unknown, depth = 0): string {
  if (!value || typeof value !== 'object' || depth > 4) return '';
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 6)) {
      if (typeof item === 'string' && (item.startsWith('file://') || /^[a-zA-Z]:[/\\]|^\//.test(item))) return fromFileUri(item);
      const nested = extractWorkspacePathFromProps(item, depth + 1);
      if (nested) return nested;
    }
    return '';
  }
  const rec = value as Record<string, unknown>;
  for (const key of ['workspaceUri', 'workspaceFolderAbsoluteUri', 'projectPath', 'rootUri', 'folderUri', 'uri', 'path']) {
    const raw = rec[key];
    if (typeof raw === 'string' && raw && !/^\/c\//.test(raw)) {
      return fromFileUri(raw);
    }
  }
  for (const nestedKey of ['workspace', 'project', 'group', 'folder', 'item', 'data', 'workspaceUris', 'uris', 'workspaceFolders', 'workspaces', 'directories']) {
    if (rec[nestedKey]) {
      const found = extractWorkspacePathFromProps(rec[nestedKey], depth + 1);
      if (found) return found;
    }
  }
  return '';
}

function getProjectPathFromHeader(header: HTMLElement): string {
  const direct = header.getAttribute('data-project-label') || header.getAttribute('title');
  const directDec = direct ? fromFileUri(direct) : '';
  if (directDec && isAbsFsPath(directDec)) {
    recordKnownWorkspacePath(directDec);
    header.dataset.agyProjectKey = directDec;
    return directDec;
  }
  const probeElements: HTMLElement[] = [header];
  try {
    const group = collectProjectBlockElements(header);
    for (const el of group.elements.slice(0, 6)) {
      if (el !== header) probeElements.push(el);
      const rows = el.matches('[data-testid="conversation-row-sidebar"]')
        ? [el]
        : Array.from(el.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]')).slice(0, 3);
      probeElements.push(...rows);
    }
  } catch { /* ignore */ }
  for (const node of probeElements) {
    const fiberKey = Object.keys(node).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
    let curr = fiberKey ? (node as any)[fiberKey] : null;
    for (let i = 0; i < 24 && curr; i++, curr = curr.return) {
      const found = extractWorkspacePathFromProps(curr.memoizedProps) || extractWorkspacePathFromProps(curr.memoizedState);
      if (found && isAbsFsPath(found)) {
        recordKnownWorkspacePath(found);
        header.dataset.agyProjectKey = found;
        return found;
      }
    }
  }
  if (header.dataset.agyProjectKey && isAbsFsPath(header.dataset.agyProjectKey)) {
    return header.dataset.agyProjectKey;
  }
  const labelEl = header.querySelector<HTMLElement>('span.truncate');
  const orig = labelEl?.dataset.agyOrigLabel || directDec || labelEl?.textContent?.trim() || '';
  if (orig) {
    const cached = agyKnownWorkspaceByName.get(formatPathBasename(orig).toLowerCase());
    if (cached) {
      header.dataset.agyProjectKey = cached;
      return cached;
    }
    if (!header.dataset.agyProjectKey) header.dataset.agyProjectKey = orig;
  }
  return orig || header.dataset.agyProjectKey || '';
}

function resolveProjectMetaKey(projectPath: string, header?: HTMLElement | null): { key: string; meta: ProjectMetaEntry } {
  const origLabel = header?.querySelector<HTMLElement>('span.truncate')?.dataset.agyOrigLabel || '';
  const candidates = [projectPath, header?.dataset.agyProjectKey || '', origLabel].filter(Boolean);
  for (const c of candidates) {
    if (agyProjectsMeta.projects[c]) return { key: c, meta: agyProjectsMeta.projects[c] };
  }
  const baseCandidates = new Set(candidates.map((c) => formatPathBasename(c).toLowerCase()).filter(Boolean));
  for (const [k, v] of Object.entries(agyProjectsMeta.projects)) {
    const normK = k.replace(/[/\\]+$/, '').toLowerCase();
    for (const c of candidates) {
      if (normK === c.replace(/[/\\]+$/, '').toLowerCase()) return { key: k, meta: v };
    }
    if (baseCandidates.has(formatPathBasename(k).toLowerCase())) {
      return { key: k, meta: v };
    }
    if (v.label && candidates.some((c) => v.label!.trim().toLowerCase() === c.trim().toLowerCase())) {
      return { key: k, meta: v };
    }
  }
  const canonical = projectPath || origLabel || header?.dataset.agyProjectKey || '';
  return { key: canonical, meta: agyProjectsMeta.projects[canonical] || {} };
}

function resolveRealProjectPath(projectPath: string, header?: HTMLElement | null, meta?: ProjectMetaEntry): string {
  const isAbs = (p?: string) => !!p && /^(?:[a-zA-Z]:[/\\]|\\\\|\/)/.test(fromFileUri(p));
  if (meta?.folders?.length) {
    const absFolder = meta.folders.find((f) => isAbs(f));
    if (absFolder) return fromFileUri(absFolder);
  }
  if (isAbs(projectPath)) return fromFileUri(projectPath);
  const resolved = resolveProjectMetaKey(projectPath, header);
  if (isAbs(resolved.key)) return fromFileUri(resolved.key);
  if (resolved.meta.folders?.length) {
    const absFolder = resolved.meta.folders.find((f) => isAbs(f));
    if (absFolder) return fromFileUri(absFolder);
  }
  const base = formatPathBasename(projectPath || header?.querySelector<HTMLElement>('span.truncate')?.dataset.agyOrigLabel || '').toLowerCase();
  return agyKnownWorkspaceByName.get(base) || projectPath;
}

function collectWorkspacePaths(): Array<{ name: string; path: string }> {
  const list: Array<{ name: string; path: string }> = [];
  const seen = new Set<string>();
  const add = (p: string) => {
    const clean = fromFileUri(p).trim();
    if (!clean || clean === 'No Project' || seen.has(clean)) return;
    seen.add(clean);
    list.push({ name: formatPathBasename(clean), path: clean });
  };
  const trig = document.querySelector('button[data-testid="project-selector-trigger"]');
  const cur = trig?.querySelector('span.truncate')?.textContent?.trim() || trig?.getAttribute('title') || '';
  if (cur) add(cur);
  document.querySelectorAll<HTMLElement>('[data-testid="project-header"]').forEach((h) => add(getProjectPathFromHeader(h)));
  Object.keys(agyProjectsMeta.projects).forEach(add);
  return list;
}

let agyCreateProjectInterceptorBound = false;

function ensureCreateProjectButtonInterceptor(): void {
  if (agyCreateProjectInterceptorBound || typeof document === 'undefined') return;
  agyCreateProjectInterceptorBound = true;
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement | null;
      const projHdr = target?.closest<HTMLElement>('[data-testid="project-header"]');
      if (projHdr) {
        const pName = (projHdr.querySelector('span.truncate')?.textContent || projHdr.textContent || '').trim();
        const pPath = getProjectPathFromHeader(projHdr) || pName;
        if (pName && pPath) rememberRecentCodexProject({ name: pName, path: pPath });
      }
      const addBtn = target?.closest<HTMLElement>('[data-testid="sidebar-add-project-button"]');
      if (!addBtn) return;
      const isClaude = document.body?.classList.contains('agy-theme-claude');
      const isCodex = document.body?.classList.contains('agy-theme-codex');
      const isZcode = document.body?.classList.contains('agy-theme-zcode');
      if (!isClaude && !isCodex && !isZcode) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (isClaude) launchClaudeCreateProject();
      else launchCodexCreateProject();
    },
    true,
  );
}

function findProjectHeaderForNativeMoreButton(btn: HTMLButtonElement): HTMLElement | null {
  if (btn.classList.contains('agy-proj-more-btn')) return null;
  if (btn.closest('#agy-claude-model-popover, #agy-zc-thought-popover, #agy-project-context-menu, [role="dialog"], [role="menu"]')) return null;
  const direct = btn.closest<HTMLElement>('[data-testid="project-header"]');
  if (direct && direct !== btn) return direct;
  if (!btn.closest('[role="navigation"][aria-label="Sidebar"], [data-sidebar-scroll-container]')) return null;
  let cur: HTMLElement | null = btn.parentElement;
  for (let depth = 0; cur && depth < 2; depth++, cur = cur.parentElement) {
    if (cur === document.body || cur === document.documentElement) break;
    if (cur.getAttribute('role') === 'navigation' || cur.hasAttribute('data-sidebar-scroll-container')) break;
    if (cur.querySelector('[data-testid="conversation-row-sidebar"]')) break;
    const headers = cur.querySelectorAll<HTMLElement>('[data-testid="project-header"]');
    if (headers.length === 1) return headers[0];
    if (headers.length > 1) break;
  }
  return null;
}

function isNativeProjectMoreButton(btn: HTMLButtonElement): boolean {
  if (btn.classList.contains('agy-proj-more-btn')) return false;
  const metaText = [
    btn.getAttribute('aria-label') || '',
    btn.getAttribute('title') || '',
    btn.getAttribute('data-testid') || '',
    btn.getAttribute('data-tooltip-id') || '',
  ].join(' ');
  // Never hijack the "+" (New Chat in project) button
  if (/\b(?:new|add|create|plus|compose)\b|нов(?:ый|ая|ое)/i.test(metaText)) return false;
  const svg = btn.querySelector('svg');
  const svgCls = svg ? String(svg.getAttribute('class') || '') : '';
  if (/lucide-plus/i.test(svgCls)) return false;
  if (
    btn.getAttribute('aria-haspopup') === 'menu'
    || /\b(?:more|options|menu|actions|ellipsis)\b/i.test(metaText)
    || /ellipsis|more-vertical|more-horizontal/i.test(svgCls)
    || (svg && svg.querySelectorAll('circle').length === 3)
  ) {
    return true;
  }
  return false;
}

let agyNativeProjMoreHooked = false;
function ensureNativeProjectMoreButtonHook(): void {
  if (agyNativeProjMoreHooked || typeof document === 'undefined') return;
  agyNativeProjMoreHooked = true;
  const intercept = (e: Event, openMenu: boolean) => {
    const target = e.target as Element | null;
    const btn = target?.closest?.('button') as HTMLButtonElement | null;
    if (!btn || !isNativeProjectMoreButton(btn)) return;
    const header = findProjectHeaderForNativeMoreButton(btn);
    if (!header) return;
    const path = getProjectPathFromHeader(header);
    if (!path) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (openMenu) {
      const r = btn.getBoundingClientRect();
      openProjectContextMenu(path, header, Math.max(8, r.left), r.bottom + 6);
    }
  };
  // Block Radix DropdownMenuTrigger on pointerdown/mousedown so Antigravity's native menu never opens underneath ours
  document.addEventListener('pointerdown', (e) => intercept(e, false), true);
  document.addEventListener('mousedown', (e) => intercept(e, false), true);
  document.addEventListener('click', (e) => intercept(e, true), true);
}

function collectProjectBlockElements(header: HTMLElement): { root: HTMLElement | null; elements: HTMLElement[] } {
  // Walk up only while parent contains exclusively THIS single project-header so intermediate flex containers never collapse multiple projects together
  let cur: HTMLElement = header;
  while (
    cur.parentElement
    && cur.parentElement !== document.body
    && cur.parentElement !== document.documentElement
    && cur.parentElement.getAttribute('role') !== 'navigation'
    && !cur.parentElement.hasAttribute('data-sidebar-scroll-container')
    && !cur.parentElement.matches('[data-testid="virtuoso-item-list"]')
    && cur.parentElement.querySelectorAll('[data-testid="project-header"]').length === 1
  ) {
    cur = cur.parentElement;
  }
  const root = cur.parentElement;
  // If this item already wraps BOTH the project header and its conversation rows, it is the whole block
  if (cur !== header && cur.querySelector('[data-testid="conversation-row-sidebar"]') && cur.querySelectorAll('[data-testid="project-header"]').length === 1) {
    return { root, elements: [cur] };
  }
  const elements: HTMLElement[] = [cur];
  let sib = cur.nextElementSibling as HTMLElement | null;
  while (sib) {
    if (sib.matches('[data-testid="project-header"]') || sib.querySelector('[data-testid="project-header"]')) break;
    if (sib.querySelector('[data-testid="sidebar-add-project-button"]') || sib.id?.startsWith('agy-')) break;
    if (
      !sib.matches('[data-testid="conversation-row-sidebar"]')
      && !sib.querySelector('[data-testid="conversation-row-sidebar"], [data-testid="new-conversation-button"]')
    ) {
      break;
    }
    elements.push(sib);
    sib = sib.nextElementSibling as HTMLElement | null;
  }
  return { root, elements };
}

function syncProjectBadges(): void {
  if (typeof document === 'undefined' || !document) return;
  ensureSharedUiStyles();
  ensureCreateProjectButtonInterceptor();
  ensureNativeProjectMoreButtonHook();
  collectKnownWorkspacePathsFromDom();
  // Clear stale archived hiding on Virtuoso-recycled nodes before re-evaluating visible project headers
  document.querySelectorAll<HTMLElement>('[role="navigation"][aria-label="Sidebar"] [data-agy-hidden-project="true"]').forEach((el) => {
    el.removeAttribute('data-agy-hidden-project');
    if (el.style.display === 'none') el.style.removeProperty('display');
  });
  const headers = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="project-header"]'));
  const groupsByRoot = new Map<HTMLElement, Array<{ pinned: boolean; elements: HTMLElement[] }>>();

  headers.forEach((header) => {
    const path = getProjectPathFromHeader(header);
    const resolved = path ? resolveProjectMetaKey(path, header) : { key: '', meta: {} as ProjectMetaEntry };
    const canonicalKey = resolved.key || path;
    const meta = resolved.meta;
    if (canonicalKey) header.dataset.agyProjectKey = canonicalKey;

    let badge = header.querySelector<HTMLElement>('.agy-project-badge');
    const label = header.querySelector<HTMLElement>('span.truncate');
    if (label && !label.dataset.agyOrigLabel) {
      const orig = (label.textContent || '').trim() || formatPathBasename(canonicalKey || path);
      if (orig) label.dataset.agyOrigLabel = orig;
    }

    if (!meta || (!meta.color && !meta.badge && !meta.icon)) {
      const hasNativeSvg = header.querySelector('svg:not(.agy-project-badge svg):not(.agy-proj-pin-mark svg)') !== null;
      if (!hasNativeSvg || document.body?.classList.contains('agy-theme-claude')) {
        if (!badge) {
          badge = document.createElement('i');
          badge.className = 'agy-project-badge';
          badge.style.fontStyle = 'normal';
          badge.setAttribute('aria-hidden', 'true');
          if (label) label.before(badge);
          else header.prepend(badge);
        }
        const defaultKey = 'default-folder';
        if (badge.dataset.agyIcon !== defaultKey) {
          badge.dataset.agyIcon = defaultKey;
          badge.innerHTML = CODEX_OFFICIAL_ICONS.folder16;
          badge.style.color = '#92918a';
        }
        badge.style.background = 'transparent';
      } else {
        badge?.remove();
      }
    } else {
      const letter = (meta.badge || formatPathBasename(canonicalKey || path).slice(0, 1) || 'P').toUpperCase().slice(0, 2);
      const color = meta.color || '#ececec';
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'agy-project-badge';
        badge.setAttribute('aria-hidden', 'true');
        if (label) label.before(badge);
        else header.prepend(badge);
      }
      if (meta.icon) {
        const key = `${meta.icon}|${color}`;
        if (badge.dataset.agyIcon !== key) {
          badge.dataset.agyIcon = key;
          badge.innerHTML = renderProjectIconMarkup(meta.icon, color);
        }
        badge.style.background = 'transparent';
      } else {
        if (badge.dataset.agyIcon) delete badge.dataset.agyIcon;
        if (badge.textContent !== letter) badge.textContent = letter;
        if (badge.style.background !== color) badge.style.background = color;
      }
    }
    if (label) {
      const customLabel = meta?.label?.trim();
      const shortName = customLabel || formatPathBasename(label.dataset.agyOrigLabel || canonicalKey || path);
      if (customLabel) {
        if (label.textContent !== customLabel) label.textContent = customLabel;
      } else if (label.dataset.agyOrigLabel && label.textContent !== label.dataset.agyOrigLabel) {
        label.textContent = label.dataset.agyOrigLabel;
      }
      if (document.body?.classList.contains('agy-theme-claude') && label.dataset.agyFolderName !== shortName) {
        label.dataset.agyFolderName = shortName;
      }
    }

    const isArchived = meta?.archived === true;
    const isPinned = meta?.pinned === true;
    const group = collectProjectBlockElements(header);
    const usesVirtuosoIndexWrapper = group.elements.some(
      (el) => el.hasAttribute('data-index') && !!el.closest('[data-testid="virtuoso-item-list"]'),
    );
    header.toggleAttribute('data-agy-hidden-project', isArchived);
    header.toggleAttribute('data-agy-pinned', isPinned);
    if (isArchived) {
      header.style.setProperty('display', 'none', 'important');
    } else if (header.style.display === 'none') {
      header.style.removeProperty('display');
    }

    for (const el of group.elements) {
      const isVirtuosoItem = el.hasAttribute('data-index') && !!el.closest('[data-testid="virtuoso-item-list"]');
      el.toggleAttribute('data-agy-pinned-group', isPinned);
      if (isVirtuosoItem) {
        // Never set display:none directly on a react-virtuoso [data-index] item — hide its inner project/chat nodes instead
        el.removeAttribute('data-agy-hidden-project');
        if (el.style.display === 'none') el.style.removeProperty('display');
        el.querySelectorAll<HTMLElement>('[data-testid="project-header"], [data-testid="conversation-row-sidebar"]').forEach((inner) => {
          inner.toggleAttribute('data-agy-hidden-project', isArchived);
          if (isArchived) inner.style.setProperty('display', 'none', 'important');
          else if (inner.style.display === 'none') inner.style.removeProperty('display');
        });
      } else {
        el.toggleAttribute('data-agy-hidden-project', isArchived);
        if (isArchived) {
          el.style.setProperty('display', 'none', 'important');
        } else if (el.style.display === 'none') {
          el.style.removeProperty('display');
        }
      }
    }
    if (!usesVirtuosoIndexWrapper && group.root) {
      const arr = groupsByRoot.get(group.root) || [];
      arr.push({ pinned: isPinned, elements: group.elements });
      groupsByRoot.set(group.root, arr);
    }

    let pinMark = header.querySelector<HTMLElement>('.agy-proj-pin-mark');
    if (isPinned) {
      if (!pinMark) {
        pinMark = document.createElement('span');
        pinMark.className = 'agy-proj-pin-mark';
        pinMark.setAttribute('aria-hidden', 'true');
        pinMark.innerHTML = CLAUDE_ICONS.pin;
        if (label) label.after(pinMark);
        else header.append(pinMark);
      }
    } else {
      pinMark?.remove();
    }
    const isCustomTheme = document.body?.classList.contains('agy-theme-codex')
      || document.body?.classList.contains('agy-theme-claude')
      || document.body?.classList.contains('agy-theme-zcode');
    const rowWrapper = header.parentElement
      && header.parentElement !== document.body
      && header.parentElement.getAttribute('role') !== 'navigation'
      && !header.parentElement.hasAttribute('data-sidebar-scroll-container')
      && header.parentElement.querySelectorAll('[data-testid="project-header"]').length === 1
      ? header.parentElement
      : null;

    if (isCustomTheme) {
      // Strip phantom Antigravity hover buttons (⋮ / + overlay) inside Codex, Claude, and ZCode
      header.querySelectorAll<HTMLElement>('button:not(.agy-proj-more-btn)').forEach((b) => {
        if (b.getAttribute('data-agy-native-proj-ui') !== 'true') b.setAttribute('data-agy-native-proj-ui', 'true');
      });
      if (rowWrapper) {
        for (const sib of Array.from(rowWrapper.children) as HTMLElement[]) {
          if (sib === header || sib.contains(header)) continue;
          if (sib.querySelector('[data-testid="conversation-row-sidebar"], [data-testid="project-header"]')) continue;
          if (sib.tagName === 'BUTTON' || sib.querySelector('button:not(.agy-proj-more-btn)')) {
            if (sib.getAttribute('data-agy-native-proj-ui') !== 'true') sib.setAttribute('data-agy-native-proj-ui', 'true');
          }
        }
      }
    } else {
      header.querySelectorAll<HTMLElement>('[data-agy-native-proj-ui="true"]').forEach((el) => el.removeAttribute('data-agy-native-proj-ui'));
      rowWrapper?.querySelectorAll<HTMLElement>('[data-agy-native-proj-ui="true"]').forEach((el) => el.removeAttribute('data-agy-native-proj-ui'));
    }

    let moreBtn = header.querySelector<HTMLButtonElement>('.agy-proj-more-btn');
    if (!isCustomTheme) {
      // Modified Default Antigravity already provides native hover ⋮ & + buttons; never add a duplicate ••• button
      moreBtn?.remove();
    } else if (!moreBtn && (canonicalKey || path)) {
      moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'agy-proj-more-btn';
      moreBtn.title = 'Project options';
      moreBtn.setAttribute('aria-label', 'Project options');
      moreBtn.setAttribute('aria-haspopup', 'menu');
      moreBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.2" cy="8" r="1.25"/><circle cx="8" cy="8" r="1.25"/><circle cx="12.8" cy="8" r="1.25"/></svg>';
      moreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const r = moreBtn!.getBoundingClientRect();
        openProjectContextMenu(getProjectPathFromHeader(header) || canonicalKey, header, r.right + 4, r.top);
      });
      header.append(moreBtn);
    }
    if (!(header as any)._agyProjHook) {
      (header as any)._agyProjHook = true;
      header.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openProjectContextMenu(getProjectPathFromHeader(header) || canonicalKey, header, e.clientX, e.clientY);
      });
    }
  });

  // Visually reorder pinned project blocks to the top via CSS flex order (React-safe, works across ALL 4 UIs)
  for (const [root, groups] of groupsByRoot.entries()) {
    const anyPinned = groups.some((g) => g.pinned);
    const children = Array.from(root.children) as HTMLElement[];
    const usesAbsoluteVirtualization = children.some((c) => {
      try { return window.getComputedStyle?.(c)?.position === 'absolute'; } catch { return false; }
    });
    if (!anyPinned || usesAbsoluteVirtualization) {
      root.removeAttribute('data-agy-has-pinned');
      if (root.style.display === 'flex' && root.style.flexDirection === 'column') {
        root.style.removeProperty('display');
        root.style.removeProperty('flex-direction');
      }
      for (const ch of children) {
        if (ch.style.order) ch.style.order = '';
      }
      continue;
    }
    root.setAttribute('data-agy-has-pinned', 'true');
    root.style.setProperty('display', 'flex', 'important');
    root.style.setProperty('flex-direction', 'column', 'important');
    const orderMap = new Map<HTMLElement, number>();
    let seq = 0;
    for (const g of groups) {
      const base = g.pinned ? -10000 + seq : 100 + seq;
      for (const el of g.elements) {
        orderMap.set(el, base);
        seq++;
      }
    }
    const firstAssignedIdx = children.findIndex((ch) => orderMap.has(ch));
    let chIdx = 0;
    for (const ch of children) {
      const assigned = orderMap.get(ch);
      const targetOrder = assigned !== undefined
        ? String(assigned)
        : (firstAssignedIdx >= 0 && chIdx < firstAssignedIdx ? String(-20000 + chIdx) : String(50000 + chIdx));
      if (ch.style.order !== targetOrder) ch.style.order = targetOrder;
      chIdx++;
    }
  }
}

let agyProjectArchiveOpSeq = 0;

async function restoreAllArchivedProjects(): Promise<number> {
  agyProjectArchiveOpSeq++;
  let restoredCount = 0;
  const toSync: Array<{ path: string; name?: string }> = [];
  for (const [key, entry] of Object.entries(agyProjectsMeta.projects)) {
    if (!entry || entry.archived !== true) continue;
    delete entry.archived;
    restoredCount++;
    const fsCandidate = (Array.isArray(entry.folders) && entry.folders.find((f) => isAbsFsPath(f)))
      || (isAbsFsPath(key) ? key : '');
    if (fsCandidate) {
      toSync.push({ path: fsCandidate, name: entry.label || formatPathBasename(fsCandidate) });
    }
  }
  if (restoredCount > 0) {
    syncProjectBadges();
    await saveProjectsMeta();
    for (const item of toSync) {
      await syncWorkspaceWithAntigravity(item.path, undefined, item.name).catch(() => {});
    }
    syncProjectBadges();
    showUiToastFn?.(`Восстановлено проектов: ${restoredCount}`);
  }
  return restoredCount;
}

function resolveActiveProjectEditScope(): ProjectEditScope {
  if (document.body?.classList.contains('agy-theme-codex')) return 'codex';
  if (document.body?.classList.contains('agy-theme-claude')) return 'claude';
  if (document.body?.classList.contains('agy-theme-zcode')) return 'zcode';
  return 'all';
}

async function removeOrHideProject(projectPath: string, header?: HTMLElement | null): Promise<void> {
  const opSeq = ++agyProjectArchiveOpSeq;
  // Mark archived in memory immediately before async IPC so UI/tests see hidden state deterministically
  const initResolved = resolveProjectMetaKey(projectPath, header);
  const initKey = initResolved.key || projectPath;
  if (initKey) {
    agyProjectsMeta.projects[initKey] = { ...initResolved.meta, archived: true, pinned: false };
  }
  // Hide immediately in DOM so the user sees instant removal without breaking Virtuoso [data-index] rows
  if (header) {
    header.setAttribute('data-agy-hidden-project', 'true');
    header.style.setProperty('display', 'none', 'important');
    for (const el of collectProjectBlockElements(header).elements) {
      const isVirtuosoItem = el.hasAttribute('data-index') && !!el.closest('[data-testid="virtuoso-item-list"]');
      if (isVirtuosoItem) {
        el.querySelectorAll<HTMLElement>('[data-testid="project-header"], [data-testid="conversation-row-sidebar"]').forEach((inner) => {
          inner.setAttribute('data-agy-hidden-project', 'true');
          inner.style.setProperty('display', 'none', 'important');
        });
      } else {
        el.setAttribute('data-agy-hidden-project', 'true');
        el.style.setProperty('display', 'none', 'important');
      }
    }
  }
  await refreshWorkspacePathCache(true).catch(() => {});
  if (agyProjectArchiveOpSeq !== opSeq) return;
  const resolved = resolveProjectMetaKey(projectPath, header);
  const key = resolved.key || projectPath;
  const realPath = resolveRealProjectPath(key, header, resolved.meta);
  const archivedEntry: ProjectMetaEntry = { ...resolved.meta, archived: true, pinned: false };
  agyProjectsMeta.projects[key] = archivedEntry;
  if (realPath && realPath !== key && isAbsFsPath(realPath)) {
    agyProjectsMeta.projects[realPath] = { ...(agyProjectsMeta.projects[realPath] || {}), ...archivedEntry };
  }
  if (isAbsFsPath(realPath)) {
    const uri = toFileUriFromPath(realPath);
    void callLsRpc('RemoveTrackedWorkspace', { workspace: uri, workspaceUri: uri });
  }
  await saveProjectsMeta();
  // Guarantee local state keeps archived:true even if IPC returned a narrower object
  agyProjectsMeta.projects[key] = { ...(agyProjectsMeta.projects[key] || {}), ...archivedEntry, archived: true, pinned: false };
  syncProjectBadges();
  showUiToastFn?.('Проект убран из списка');
}

function openProjectEditorForPath(projectPath: string, header?: HTMLElement | null): void {
  const scope = resolveActiveProjectEditScope();
  const resolved = resolveProjectMetaKey(projectPath, header);
  const key = resolved.key || projectPath;
  const meta = resolved.meta;
  const defaultName = header?.querySelector<HTMLElement>('span.truncate')?.dataset.agyOrigLabel
    || formatPathBasename(key)
    || 'Project';
  const realPath = resolveRealProjectPath(key, header, meta);
  const initialFolders = meta.folders?.length
    ? meta.folders
    : (/^(?:[a-zA-Z]:[/\\]|\\\\|\/)/.test(realPath) ? [realPath] : []);

  openProjectEditModal({
    scope,
    projectPath: realPath || key,
    currentName: meta.label || defaultName,
    defaultName,
    currentIcon: meta.icon,
    currentColor: meta.color,
    folders: initialFolders,
    onPickFolder: async () => {
      const res = await ipcRenderer.invoke('projects:pick-folder', initialFolders[0] || undefined);
      if (res?.success && !res.canceled && res.path) {
        recordKnownWorkspacePath(res.path);
        void syncWorkspaceWithAntigravity(res.path, res.uri);
        return String(res.path);
      }
      return null;
    },
    onSave: async (next) => {
      const prev = resolveProjectMetaKey(key, header).meta;
      agyProjectsMeta.projects[key] = {
        ...prev,
        ...(next.label ? { label: next.label } : { label: undefined }),
        icon: next.icon,
        color: next.color,
        folders: next.folders,
      };
      if (!next.label) delete agyProjectsMeta.projects[key].label;
      if (!next.folders.length) delete agyProjectsMeta.projects[key].folders;
      await saveProjectsMeta();
      syncProjectBadges();
      showUiToastFn?.('Настройки проекта сохранены');
    },
    onDelete: async () => {
      await removeOrHideProject(key, header);
    },
    onReset: async () => {
      delete agyProjectsMeta.projects[key];
      await saveProjectsMeta();
      syncProjectBadges();
      showUiToastFn?.('Стиль проекта сброшен');
    },
  });
}

function openProjectContextMenu(projectPath: string, header: HTMLElement, clientX: number, clientY: number): void {
  document.getElementById('agy-project-context-menu')?.remove();
  if (!projectPath) return;

  const isCodex = document.body?.classList.contains('agy-theme-codex');
  const isClaude = document.body?.classList.contains('agy-theme-claude');
  const isZcode = document.body?.classList.contains('agy-theme-zcode');
  const resolved = resolveProjectMetaKey(projectPath, header);
  const canonicalKey = resolved.key || projectPath;
  const meta = resolved.meta;
  const displayName = meta.label || header.querySelector<HTMLElement>('span.truncate')?.dataset.agyOrigLabel || formatPathBasename(canonicalKey);

  const menu = document.createElement('div');
  menu.id = 'agy-project-context-menu';
  menu.setAttribute('role', 'menu');
  menu.className = isCodex ? 'is-codex' : isClaude ? 'is-claude' : isZcode ? 'is-zcode' : 'is-native';

  const pinSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.8 2.2l4 4-1.6 1.6-1.1-.4-2.5 2.5.4 1.6-1.2 1.2-2.6-2.6L2.3 13l2.9-2.9-2.6-2.6 1.2-1.2 1.6.4 2.5-2.5-.4-1.1 1.6-1.6z"/></svg>';
  const copySvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V3.8A1.3 1.3 0 0 0 9.2 2.5H3.8A1.3 1.3 0 0 0 2.5 3.8v5.4a1.3 1.3 0 0 0 1.3 1.3h1.7"/></svg>';
  const gearSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="2.2"/><path d="M13.2 8a5.2 5.2 0 0 0-.1-.9l1.3-1-1.2-2.1-1.5.6a5.1 5.1 0 0 0-1.6-.9L9.8 2H7.2l-.3 1.7a5.1 5.1 0 0 0-1.6.9l-1.5-.6-1.2 2.1 1.3 1a5.2 5.2 0 0 0 0 1.8l-1.3 1 1.2 2.1 1.5-.6a5.1 5.1 0 0 0 1.6.9l.3 1.7h2.6l.3-1.7a5.1 5.1 0 0 0 1.6-.9l1.5.6 1.2-2.1-1.3-1c.1-.3.1-.6.1-.9z"/></svg>';
  const folderSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.8l1.4 1.5h4.8A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5v-7z"/></svg>';
  const archiveSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="12" height="3" rx="1"/><path d="M3 6v6.5A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V6M6.5 9.5h3"/></svg>';
  const listSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5"/></svg>';
  const trashSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h10M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.2a1.2 1.2 0 0 0 1.2 1.1h3.4a1.2 1.2 0 0 0 1.2-1.1l.6-8.2"/></svg>';
  const xSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

  const doPin = async () => {
    const latest = resolveProjectMetaKey(canonicalKey, header);
    const k = latest.key || canonicalKey;
    const prev = latest.meta;
    const nextPinned = !prev.pinned;
    agyProjectsMeta.projects[k] = { ...prev, pinned: nextPinned };
    await saveProjectsMeta();
    syncProjectBadges();
    showUiToastFn?.(nextPinned ? 'Проект закреплён' : 'Проект откреплён');
  };
  const doEdit = () => openProjectEditorForPath(canonicalKey, header);
  const doCopy = async () => {
    try { await navigator.clipboard?.writeText(displayName); } catch {}
    showUiToastFn?.(`Скопировано: ${displayName}`);
  };
  const doReveal = async () => {
    try {
      await refreshWorkspacePathCache(true);
      const latestMeta = resolveProjectMetaKey(canonicalKey, header).meta;
      const fromHeader = header ? getProjectPathFromHeader(header) : '';
      const resolvedReal = resolveRealProjectPath(canonicalKey, header, latestMeta);
      const base = formatPathBasename(fromHeader || canonicalKey || projectPath).toLowerCase();
      const fromCache = base ? (agyKnownWorkspaceByName.get(base) || '') : '';
      const rawCandidates = [
        ...(latestMeta.folders || []),
        resolvedReal,
        fromHeader,
        fromCache,
        canonicalKey,
        projectPath,
      ]
        .map((c) => fromFileUri(String(c || '')).trim())
        .filter(Boolean);
      // Prioritize existing absolute filesystem paths before basename fallbacks
      const uniqueCandidates = Array.from(new Set(rawCandidates)).sort((a, b) => Number(isAbsFsPath(b)) - Number(isAbsFsPath(a)));

      let opened = false;
      for (const cand of uniqueCandidates) {
        const res = await ipcRenderer.invoke('projects:reveal-in-explorer', cand).catch(() => null);
        if (res?.success) {
          opened = true;
          break;
        }
        if (isAbsFsPath(cand)) {
          const ext = await ipcRenderer.invoke('workspace:open-external', { target: 'explorer', path: cand }).catch(() => null);
          if (ext?.success) {
            opened = true;
            break;
          }
        }
      }
      if (!opened) {
        throw new Error('Папка проекта не найдена — укажите её в «Редактировать проект»');
      }
    } catch (err: any) {
      showUiToastFn?.(err?.message || 'Не удалось открыть папку');
    }
  };
  const doArchiveChats = async () => {
    let count = 0;
    const group = collectProjectBlockElements(header);
    for (const el of group.elements) {
      const rows = el.matches('[data-testid="conversation-row-sidebar"]')
        ? [el]
        : Array.from(el.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]'));
      for (const row of rows) {
        const key = getChatKeyFromRow(row);
        if (key) {
          agyProjectsMeta.chats[key] = { ...(agyProjectsMeta.chats[key] || {}), archived: true };
          count++;
        }
      }
    }
    await saveProjectsMeta();
    syncChatRowActions();
    showUiToastFn?.(count > 0 ? `Архивировано чатов: ${count}` : 'Нет активных чатов для архивации');
  };
  const doRemove = async () => {
    await removeOrHideProject(canonicalKey, header);
  };

  const archivedCount = Object.values(agyProjectsMeta.projects).filter((p) => p?.archived === true).length;
  const restoreRowHtml = archivedCount > 0
    ? `<div class="agy-pctx-sep"></div><button type="button" class="agy-pctx-item" data-act="restore-archived"><span class="agy-pctx-left">${archiveSvg}<span>${isClaude ? `Show Hidden Projects (${archivedCount})` : `Вернуть скрытые проекты (${archivedCount})`}</span></span></button>`
    : '';

  if (isCodex) {
    // Official OpenAI Codex Desktop context menu (Photo 5)
    menu.innerHTML = `
      <button type="button" class="agy-pctx-item" data-act="pin"><span class="agy-pctx-left">${pinSvg}<span>${meta.pinned ? 'Открепить' : 'Закрепить'}</span></span><span class="agy-pctx-shortcut">P</span></button>
      <button type="button" class="agy-pctx-item" data-act="edit"><span class="agy-pctx-left">${gearSvg}<span>Редактировать</span></span><span class="agy-pctx-shortcut">E</span></button>
      <div class="agy-pctx-sep"></div>
      <button type="button" class="agy-pctx-item" data-act="section"><span class="agy-pctx-left">${listSvg}<span>Переместить в раздел</span></span><span class="agy-pctx-shortcut">›</span></button>
      <button type="button" class="agy-pctx-item" data-act="reveal"><span class="agy-pctx-left">${folderSvg}<span>Открыть в Проводнике</span></span><span class="agy-pctx-shortcut">O</span></button>
      <div class="agy-pctx-sep"></div>
      <button type="button" class="agy-pctx-item" data-act="archive"><span class="agy-pctx-left">${archiveSvg}<span>Архивировать чаты</span></span><span class="agy-pctx-shortcut">A</span></button>
      <button type="button" class="agy-pctx-item" data-act="remove"><span class="agy-pctx-left">${xSvg}<span>Убрать проект</span></span></button>
      ${restoreRowHtml}
    `;
  } else if (isClaude) {
    // Official Claude Desktop context menu (Photo 4)
    menu.innerHTML = `
      <button type="button" class="agy-pctx-item" data-act="pin"><span class="agy-pctx-left">${pinSvg}<span>${meta.pinned ? 'Unpin Project' : 'Pin Project'}</span></span></button>
      <button type="button" class="agy-pctx-item" data-act="copy"><span class="agy-pctx-left">${copySvg}<span>Copy Project Name</span></span></button>
      <button type="button" class="agy-pctx-item" data-act="edit"><span class="agy-pctx-left">${gearSvg}<span>Project Settings</span></span></button>
      <button type="button" class="agy-pctx-item" data-act="reveal"><span class="agy-pctx-left">${folderSvg}<span>Show in File Explorer</span></span></button>
      <button type="button" class="agy-pctx-item is-danger" data-act="remove"><span class="agy-pctx-left">${trashSvg}<span>Delete Project</span></span></button>
      ${restoreRowHtml}
    `;
  } else {
    // Modified Default Antigravity ("агу") & ZCode context menu
    menu.innerHTML = `
      <button type="button" class="agy-pctx-item" data-act="pin"><span class="agy-pctx-left">${pinSvg}<span>${meta.pinned ? 'Открепить проект' : 'Закрепить проект'}</span></span></button>
      <button type="button" class="agy-pctx-item" data-act="copy"><span class="agy-pctx-left">${copySvg}<span>Копировать название</span></span></button>
      <button type="button" class="agy-pctx-item" data-act="edit"><span class="agy-pctx-left">${gearSvg}<span>Редактировать проект</span></span></button>
      <button type="button" class="agy-pctx-item" data-act="reveal"><span class="agy-pctx-left">${folderSvg}<span>Открыть в Проводнике</span></span></button>
      <div class="agy-pctx-sep"></div>
      <button type="button" class="agy-pctx-item is-danger" data-act="remove"><span class="agy-pctx-left">${trashSvg}<span>Убрать проект</span></span></button>
      ${restoreRowHtml}
    `;
  }

  document.body.append(menu);
  const w = menu.offsetWidth || 236;
  const h = menu.offsetHeight || 220;
  menu.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, clientX))}px`;
  menu.style.top = `${Math.max(8, Math.min(window.innerHeight - h - 8, clientY))}px`;

  const closeMenu = () => {
    document.removeEventListener('mousedown', onOutside, true);
    document.removeEventListener('keydown', onKey, true);
    menu.remove();
  };
  const runAction = (act: string) => {
    closeMenu();
    if (act === 'pin') void doPin();
    else if (act === 'edit') doEdit();
    else if (act === 'copy') void doCopy();
    else if (act === 'reveal') void doReveal();
    else if (act === 'archive') void doArchiveChats();
    else if (act === 'remove') void doRemove();
    else if (act === 'restore-archived') void restoreAllArchivedProjects();
    else if (act === 'section') void doPin();
  };
  const onOutside = (ev: MouseEvent) => {
    if (!menu.contains(ev.target as Node)) closeMenu();
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') { ev.preventDefault(); closeMenu(); return; }
    if (isCodex && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const k = ev.key.toLowerCase();
      if (k === 'p') { ev.preventDefault(); runAction('pin'); }
      else if (k === 'e') { ev.preventDefault(); runAction('edit'); }
      else if (k === 'o') { ev.preventDefault(); runAction('reveal'); }
      else if (k === 'a') { ev.preventDefault(); runAction('archive'); }
    }
  };
  menu.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      runAction(btn.dataset.act || '');
    });
  });
  setTimeout(() => {
    document.addEventListener('mousedown', onOutside, true);
    document.addEventListener('keydown', onKey, true);
  }, 10);
}

async function exportRowToMarkdown(row: HTMLElement): Promise<void> {
  const cascadeId = extractConversationIdFromRow(row);
  const title = row.querySelector('span.truncate, a, div')?.textContent?.trim() || 'conversation';
  let md = `# ${title}\n\n`;
  if (cascadeId) {
    const res = await callLsRpc('GetCascadeTrajectory', { cascadeId });
    const steps = res?.data?.trajectory?.steps || res?.data?.steps || [];
    if (Array.isArray(steps) && steps.length) {
      for (const s of steps) {
        const userText = s?.userInput?.items?.map((it: any) => it?.text || '').join('') || s?.userInput?.userResponse || '';
        const modelText = s?.plannerResponse?.response || s?.plannerResponse?.modifiedResponse || '';
        if (userText) md += `## User\n\n${userText}\n\n`;
        if (modelText) md += `## Assistant\n\n${modelText}\n\n`;
      }
    }
  }
  if (md.trim() === `# ${title}`) {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-message-id], [data-testid="user-input-step"], [data-quotable]'));
    for (const n of nodes) {
      const t = n.textContent?.trim();
      if (t) md += `${t}\n\n---\n\n`;
    }
  }
  try {
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[<>:"/\\|?*]+/g, '_').slice(0, 48) || 'chat'}.md`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showUiToastFn?.('Chat exported to Markdown');
  } catch {
    try { await navigator.clipboard?.writeText(md); showUiToastFn?.('Chat Markdown copied to clipboard'); } catch {}
  }
}

function openChatRowMenu(row: HTMLElement, clientX: number, clientY: number): void {
  document.getElementById('agy-chat-context-menu')?.remove();
  const key = getChatKeyFromRow(row);
  const cascadeId = extractConversationIdFromRow(row);
  const currentMeta = (key && agyProjectsMeta.chats[key]) || {};
  const labelNode = row.querySelector<HTMLElement>('span.truncate');
  const currentTitle = currentMeta.customTitle || labelNode?.textContent?.trim() || 'Untitled chat';

  const menu = document.createElement('div');
  menu.id = 'agy-chat-context-menu';
  menu.setAttribute('role', 'menu');
  const safeLeft = Math.max(8, Math.min(window.innerWidth - 230, clientX));
  const safeTop = Math.max(8, Math.min(window.innerHeight - 230, clientY));
  menu.style.left = `${safeLeft}px`;
  menu.style.top = `${safeTop}px`;

  const renderMain = () => {
    menu.innerHTML = `
      <button type="button" class="agy-ctx-item" data-act="pin">${CLAUDE_ICONS.pin}<span>${currentMeta.pinned ? 'Unpin chat' : 'Pin chat'}</span></button>
      <button type="button" class="agy-ctx-item" data-act="rename">${CLAUDE_ICONS.editPencil}<span>Rename chat</span></button>
      <button type="button" class="agy-ctx-item" data-act="fork">${CLAUDE_ICONS.fork}<span>Fork branch</span></button>
      <button type="button" class="agy-ctx-item" data-act="export">${CLAUDE_ICONS.exportDoc}<span>Export Markdown</span></button>
      <div class="agy-ctx-sep"></div>
      <button type="button" class="agy-ctx-item danger" data-act="delete">${CLAUDE_ICONS.trash}<span>Delete / Archive</span></button>
    `;
    menu.querySelector('[data-act="pin"]')?.addEventListener('click', async () => {
      if (!key) { menu.remove(); return; }
      const nextPinned = !agyProjectsMeta.chats[key]?.pinned;
      agyProjectsMeta.chats[key] = { ...agyProjectsMeta.chats[key], pinned: nextPinned };
      if (cascadeId) void callLsRpc('UpdateConversationAnnotations', { cascadeId, annotations: { pinned: nextPinned } });
      await saveProjectsMeta();
      menu.remove();
    });
    menu.querySelector('[data-act="rename"]')?.addEventListener('click', () => {
      menu.innerHTML = `
        <div style="padding:6px;display:flex;flex-direction:column;gap:6px;">
          <input type="text" id="agy-rename-input" class="agy-pm-input" value="${currentTitle.replace(/"/g, '&quot;')}" aria-label="Chat title">
          <div style="display:flex;gap:6px;justify-content:flex-end;">
            <button type="button" class="agy-pm-btn" id="agy-rename-cancel">Cancel</button>
            <button type="button" class="agy-pm-btn primary" id="agy-rename-save">Save</button>
          </div>
        </div>
      `;
      const input = menu.querySelector<HTMLInputElement>('#agy-rename-input');
      input?.focus(); input?.select();
      menu.querySelector('#agy-rename-cancel')?.addEventListener('click', renderMain);
      const save = async () => {
        const nextTitle = input?.value.trim() || '';
        if (!nextTitle) return;
        if (key) {
          agyProjectsMeta.chats[key] = { ...agyProjectsMeta.chats[key], customTitle: nextTitle };
          await saveProjectsMeta();
        }
        if (cascadeId) {
          void callLsRpc('UpdateConversationAnnotations', { cascadeId, annotations: { title: nextTitle } });
        }
        menu.remove();
      };
      menu.querySelector('#agy-rename-save')?.addEventListener('click', () => void save());
      input?.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); void save(); }
        if (ev.key === 'Escape') { ev.preventDefault(); menu.remove(); }
      });
    });
    menu.querySelector('[data-act="fork"]')?.addEventListener('click', async () => {
      menu.remove();
      if (!cascadeId) { showUiToastFn?.('Open this conversation first to fork it.'); return; }
      const res = await callLsRpc('ForkConversation', { cascadeId });
      if (res?.success) {
        showUiToastFn?.('Conversation forked');
      } else {
        showUiToastFn?.(res?.error || 'Could not fork conversation');
      }
    });
    menu.querySelector('[data-act="export"]')?.addEventListener('click', async () => {
      menu.remove();
      await exportRowToMarkdown(row);
    });
    menu.querySelector('[data-act="delete"]')?.addEventListener('click', async () => {
      menu.remove();
      const nativeDel = row.querySelector<HTMLElement>('button[aria-label*="Delete" i], button[title*="Delete" i], [data-testid*="delete"]');
      if (nativeDel) { nativeDel.click(); return; }
      if (cascadeId) {
        const res = await callLsRpc('DeleteCascadeTrajectory', { cascadeId });
        if (res?.success) showUiToastFn?.('Conversation deleted');
        else showUiToastFn?.(res?.error || 'Could not delete conversation');
      }
    });
  };
  renderMain();
  document.body.append(menu);
  const close = (e: Event) => {
    if (!menu.isConnected || (e instanceof KeyboardEvent && e.key === 'Escape') || (e instanceof MouseEvent && !menu.contains(e.target as Node))) {
      menu.remove();
      document.removeEventListener('click', close, true);
      document.removeEventListener('keydown', close, true);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', close, true);
    document.addEventListener('keydown', close, true);
  }, 20);
}

function syncChatRowActions(): void {
  const active = document.body?.classList.contains('agy-theme-claude')
    || document.body?.classList.contains('agy-theme-codex')
    || document.body?.classList.contains('agy-theme-zcode');
  void loadProjectsMeta();
  document.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]').forEach((row) => {
    let plusBtn = row.querySelector<HTMLButtonElement>('.agy-chat-plus-btn');
    if (!active) {
      plusBtn?.remove();
      if (row.hasAttribute('data-agy-pinned')) row.removeAttribute('data-agy-pinned');
      row.parentElement?.querySelectorAll<HTMLElement>('[data-agy-native-row-ui="true"]').forEach((el) => el.removeAttribute('data-agy-native-row-ui'));
      return;
    }
    // Hide Antigravity's native hover overlay ([Archive] [⋮]) in custom UIs so there are zero double-UI artifacts
    row.querySelectorAll<HTMLElement>('button:not(.agy-chat-plus-btn)').forEach((b) => {
      if (b.getAttribute('data-agy-native-row-ui') !== 'true') b.setAttribute('data-agy-native-row-ui', 'true');
    });
    const rowParent = row.parentElement;
    if (rowParent && rowParent.querySelectorAll('[data-testid="conversation-row-sidebar"]').length === 1) {
      for (const sib of Array.from(rowParent.children) as HTMLElement[]) {
        if (sib === row || sib.contains(row)) continue;
        if (sib.tagName === 'BUTTON' || sib.querySelector('button:not(.agy-chat-plus-btn)')) {
          if (sib.getAttribute('data-agy-native-row-ui') !== 'true') sib.setAttribute('data-agy-native-row-ui', 'true');
        }
      }
    }
    if (!plusBtn) {
      plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'agy-chat-plus-btn';
      plusBtn.title = 'Chat actions (Pin, Rename, Fork, Export, Delete)';
      plusBtn.setAttribute('aria-label', 'Chat actions');
      plusBtn.textContent = '⋯';
      plusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const r = plusBtn!.getBoundingClientRect();
        openChatRowMenu(row, r.right + 4, r.top);
      });
      row.append(plusBtn);
    }
    if (!(row as any)._agyRowCtxHook) {
      (row as any)._agyRowCtxHook = true;
      row.addEventListener('contextmenu', (e) => {
        if (!document.body.classList.contains('agy-theme-claude')
          && !document.body.classList.contains('agy-theme-codex')
          && !document.body.classList.contains('agy-theme-zcode')) return;
        e.preventDefault();
        e.stopPropagation();
        openChatRowMenu(row, e.clientX, e.clientY);
      });
    }
    const key = getChatKeyFromRow(row);
    const pinned = !!(key && agyProjectsMeta.chats[key]?.pinned);
    if (pinned) {
      if (row.getAttribute('data-agy-pinned') !== 'true') row.setAttribute('data-agy-pinned', 'true');
    } else if (row.hasAttribute('data-agy-pinned')) {
      row.removeAttribute('data-agy-pinned');
    }
  });
}

async function openMcpConnectorsPopover(anchor?: HTMLElement | null): Promise<void> {
  const existing = document.getElementById('agy-connectors-popover');
  if (existing) { existing.remove(); return; }
  const pop = document.createElement('div');
  pop.id = 'agy-connectors-popover';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'MCP Connectors');
  pop.innerHTML = `<div style="padding:6px 8px;font-weight:600;border-bottom:1px solid #2d3038;display:flex;justify-content:space-between;align-items:center;"><span>MCP Connectors</span><button type="button" class="agy-pm-btn" id="agy-conn-settings" style="padding:3px 8px;font-size:11px;">Settings</button></div><div id="agy-conn-body" style="padding:6px 4px;max-height:280px;overflow:auto;">Loading MCP servers…</div>`;
  document.body.append(pop);
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    pop.style.left = `${Math.max(10, Math.min(window.innerWidth - 310, r.left))}px`;
    if (r.top > window.innerHeight / 2) pop.style.bottom = `${window.innerHeight - r.top + 8}px`;
    else pop.style.top = `${r.bottom + 8}px`;
  } else {
    pop.style.left = '70px'; pop.style.top = '70px';
  }
  pop.querySelector('#agy-conn-settings')?.addEventListener('click', () => { pop.remove(); openSettingsDialog(); });

  const body = pop.querySelector<HTMLElement>('#agy-conn-body')!;
  const res = await callLsRpc('GetMcpServerStates', {});
  const states: any[] = Array.isArray(res?.data?.states) ? res.data.states : (Array.isArray(res?.data?.servers) ? res.data.servers : []);
  if (!res?.success || !states.length) {
    body.innerHTML = `<div style="padding:8px;color:#9da3b0;font-size:12px;">${agyEsc(res?.error ? 'LanguageServer unavailable: ' + res.error : 'No MCP servers configured yet.')}</div>`;
  } else {
    body.innerHTML = '';
    for (const s of states) {
      const name = String(s.serverName || s.name || s.id || 'Server');
      const enabled = s.enabled !== false && s.status !== 'MCP_SERVER_STATUS_DISABLED';
      const row = document.createElement('div');
      row.className = 'agy-conn-row';
      row.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(name)}</span>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `agy-pm-btn ${enabled ? 'primary' : ''}`;
      btn.style.padding = '3px 9px';
      btn.style.fontSize = '11px';
      btn.textContent = enabled ? 'On' : 'Off';
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        await callLsRpc('ToggleMcpServer', { serverName: name, name });
        const next = btn.textContent !== 'On';
        btn.textContent = next ? 'On' : 'Off';
        btn.classList.toggle('primary', next);
        btn.disabled = false;
      });
      row.append(btn);
      body.append(row);
    }
  }
  const close = (e: Event) => {
    if (!pop.isConnected || (e instanceof KeyboardEvent && e.key === 'Escape') || (e instanceof MouseEvent && !pop.contains(e.target as Node) && !(anchor && anchor.contains(e.target as Node)))) {
      pop.remove();
      document.removeEventListener('click', close, true);
      document.removeEventListener('keydown', close, true);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', close, true);
    document.addEventListener('keydown', close, true);
  }, 20);
}

function generateProjectUuid(): string {
  try {
    const c = (globalThis as any).crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  } catch {}
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function normalizeProjectFsPath(raw: string): string {
  return fromFileUri(String(raw || '').trim()).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
}

async function createOrUnarchiveLsProject(folderPath: string, folderUri: string, projectName?: string): Promise<void> {
  const normTarget = normalizeProjectFsPath(folderPath || folderUri);
  if (!folderUri || !normTarget) return;
  const resolvedName = (projectName || formatPathBasename(folderPath || folderUri) || 'Project').trim();
  try {
    const listRes = await callLsRpc('ListProjects', { backend: 'BACKEND_TYPE_LOCAL' }).catch(() => null);
    const projectIds: string[] = Array.isArray(listRes?.data?.projectIds) ? listRes.data.projectIds.filter(Boolean) : [];
    let existingMatch: any = null;
    if (projectIds.length > 0) {
      const readRes = await callLsRpc('ReadProjects', { ids: projectIds }).catch(() => null);
      const projects: any[] = Array.isArray(readRes?.data?.projects) ? readRes.data.projects : [];
      for (const p of projects) {
        const resources: any[] = Array.isArray(p?.projectResources?.resources) ? p.projectResources.resources : [];
        const hasMatch = resources.some((r) => {
          const u = r?.folderUri || r?.gitFolder?.folderUri || '';
          return u && normalizeProjectFsPath(String(u)) === normTarget;
        });
        if (hasMatch) {
          existingMatch = p;
          break;
        }
      }
    }
    if (existingMatch) {
      if (existingMatch.archived === true) {
        await callLsRpc('UpdateProject', {
          project: { ...existingMatch, archived: false },
        }).catch(() => null);
      }
      return;
    }
    await callLsRpc('CreateProject', {
      backend: 'BACKEND_TYPE_LOCAL',
      project: {
        id: generateProjectUuid(),
        name: resolvedName,
        projectResources: {
          resources: [{ folderUri }],
        },
        permissionGrants: { v2Migrated: true },
        settings: {},
        isWorkspaceOnly: false,
      },
    }).catch(() => null);
  } catch {
    /* ignore */
  }
}

async function syncWorkspaceWithAntigravity(folderPath: string, uri?: string, projectName?: string): Promise<void> {
  const fsPath = fromFileUri(folderPath || uri || '').trim();
  const folderUri = uri && uri.startsWith('file://') ? uri : toFileUriFromPath(fsPath);
  if (fsPath) {
    recordKnownWorkspacePath(fsPath);
    rememberRecentCodexProject({ name: projectName || formatPathBasename(fsPath), path: fsPath });
    const baseLower = formatPathBasename(fsPath).toLowerCase();
    let unarchived = false;
    for (const [k, entry] of Object.entries(agyProjectsMeta.projects)) {
      if (
        k.toLowerCase() === fsPath.toLowerCase()
        || (baseLower && formatPathBasename(k).toLowerCase() === baseLower)
      ) {
        if (entry?.archived) {
          delete entry.archived;
          unarchived = true;
        }
      }
    }
    if (unarchived) void saveProjectsMeta();
  }
  if (folderUri) {
    await callLsRpc('AddTrackedWorkspace', {
      workspace: folderUri,
      doNotWatchFiles: false,
      isPassiveWorkspace: false,
    }).catch(() => null);
    // Antigravity 2.39+ renders sidebar projects from ~/.gemini/config/projects/<uuid>.json via CreateProject
    await createOrUnarchiveLsProject(fsPath, folderUri, projectName);
    try {
      const dirsRes = await callLsRpc('GetWorkingDirectories', {}).catch(() => null);
      const rawDirs = dirsRes?.success !== false && Array.isArray(dirsRes?.data?.directories) ? dirsRes.data.directories : [];
      const existingUris: string[] = rawDirs
        .map((d: any) => String(d?.absoluteUri || d?.uri || '').trim())
        .filter(Boolean);
      // Guard: never call SetWorkingDirectories unless LS returned a non-empty list, otherwise it wipes existing projects
      if (existingUris.length > 0) {
        const merged = [...existingUris];
        const seenNorm = new Set(existingUris.map((u) => fromFileUri(u).replace(/[/\\]+$/, '').toLowerCase()));
        for (const ws of collectWorkspacePaths()) {
          if (!isAbsFsPath(ws.path)) continue;
          const resolvedMeta = resolveProjectMetaKey(ws.path);
          if (resolvedMeta.meta?.archived) continue;
          const norm = ws.path.replace(/[/\\]+$/, '').toLowerCase();
          if (!seenNorm.has(norm)) {
            seenNorm.add(norm);
            merged.push(toFileUriFromPath(ws.path));
          }
        }
        const normTarget = fsPath.replace(/[/\\]+$/, '').toLowerCase();
        if (!seenNorm.has(normTarget)) merged.push(folderUri);
        if (merged.length > existingUris.length) {
          await callLsRpc('SetWorkingDirectories', { directoryUris: merged }).catch(() => null);
        }
      }
    } catch {
      /* ignore */
    }
  }
  await refreshWorkspacePathCache(true).catch(() => {});
  syncProjectBadges();
  try { window.dispatchEvent(new Event('focus')); } catch { /* ignore */ }
}

function openProjectModal(
  mode: 'claude' | 'codex' = 'claude',
  initialTab: 'create' | 'open' | 'clone' | 'instructions' | 'style' | 'worktree' = 'create',
  preferredPath?: string,
): void {
  document.getElementById('agy-project-modal-overlay')?.remove();
  void loadProjectsMeta();
  const workspaces = collectWorkspacePaths();
  let activePath = preferredPath || workspaces[0]?.path || '';
  const defaultDoc: 'CLAUDE.md' | 'AGENTS.md' = mode === 'codex' ? 'AGENTS.md' : 'CLAUDE.md';

  const overlay = document.createElement('div');
  overlay.id = 'agy-project-modal-overlay';
  const modal = document.createElement('div');
  modal.id = 'agy-project-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Projects and Workspaces');
  overlay.append(modal);
  document.body.append(overlay);

  let currentTab = initialTab;
  const close = () => overlay.remove();
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

  const render = async () => {
    const wsOptions = collectWorkspacePaths();
    if (!activePath && wsOptions[0]) activePath = wsOptions[0].path;
    const tabs: Array<{ id: typeof currentTab; label: string }> = [
      { id: 'create', label: 'New Project' },
      { id: 'open', label: 'Open Folder' },
      { id: 'clone', label: 'Clone Repo' },
      { id: 'instructions', label: defaultDoc },
      { id: 'style', label: 'Style & Open In' },
      { id: 'worktree', label: 'Worktree & Diff' },
    ];
    modal.innerHTML = `
      <h3><span>Workspace & Project Manager</span><button type="button" class="agy-pm-btn" id="agy-pm-close" style="padding:3px 9px;">✕</button></h3>
      <div class="agy-pm-tabs">${tabs.map(t => `<button type="button" class="agy-pm-tab ${t.id === currentTab ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}</div>
      <div id="agy-pm-body"></div>
      <div class="agy-pm-status" id="agy-pm-status"></div>
    `;
    modal.querySelector('#agy-pm-close')?.addEventListener('click', close);
    modal.querySelectorAll<HTMLButtonElement>('.agy-pm-tab').forEach(btn => {
      btn.addEventListener('click', () => { currentTab = btn.dataset.tab as any; void render(); });
    });

    const body = modal.querySelector<HTMLElement>('#agy-pm-body')!;
    const status = modal.querySelector<HTMLElement>('#agy-pm-status')!;

    if (currentTab === 'create') {
      let pickedParent = '';
      let chosenColor = PROJECT_COLORS[0];
      body.innerHTML = `
        <div class="agy-pm-field"><label>Project name</label><input id="agy-pm-name" class="agy-pm-input" placeholder="my-app"></div>
        <div class="agy-pm-field"><label>Parent directory (optional)</label><div class="agy-pm-row"><input id="agy-pm-parent" class="agy-pm-input" placeholder="Default Projects folder"><button type="button" class="agy-pm-btn" id="agy-pm-pick-parent">Browse…</button></div></div>
        <div class="agy-pm-field"><label>Instructions template (${defaultDoc})</label><textarea id="agy-pm-inst" class="agy-pm-textarea"># Project Guidelines\n\n- Keep edits focused and verified.\n</textarea></div>
        <div class="agy-pm-row" style="justify-content:space-between;margin:8px 0;">
          <label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="agy-pm-git" checked> Initialize Git repository</label>
          <div class="agy-pm-grid">${PROJECT_COLORS.map((c, idx) => `<button type="button" class="agy-color-dot ${idx === 0 ? 'active' : ''}" data-color="${c}" style="background:${c};" aria-label="Color ${c}"></button>`).join('')}</div>
        </div>
        <div class="agy-pm-row" style="justify-content:flex-end;margin-top:12px;"><button type="button" class="agy-pm-btn primary" id="agy-pm-create-go">Create & Open in Antigravity</button></div>
      `;
      body.querySelectorAll<HTMLButtonElement>('.agy-color-dot').forEach(dot => {
        dot.addEventListener('click', () => {
          chosenColor = dot.dataset.color || PROJECT_COLORS[0];
          body.querySelectorAll('.agy-color-dot').forEach(d => d.classList.toggle('active', d === dot));
        });
      });
      body.querySelector('#agy-pm-pick-parent')?.addEventListener('click', async () => {
        const res = await ipcRenderer.invoke('projects:pick-folder', pickedParent || undefined);
        if (res?.success && !res.canceled && res.path) {
          pickedParent = res.path;
          (body.querySelector('#agy-pm-parent') as HTMLInputElement).value = res.path;
        }
      });
      body.querySelector('#agy-pm-create-go')?.addEventListener('click', async () => {
        const name = (body.querySelector('#agy-pm-name') as HTMLInputElement).value.trim();
        const parentDir = (body.querySelector('#agy-pm-parent') as HTMLInputElement).value.trim() || undefined;
        const initGit = (body.querySelector('#agy-pm-git') as HTMLInputElement).checked;
        const instructions = (body.querySelector('#agy-pm-inst') as HTMLTextAreaElement).value;
        if (!name) { status.textContent = 'Enter a project name.'; return; }
        status.textContent = 'Creating project…';
        const res = await ipcRenderer.invoke('projects:create-folder', { parentDir, name, initGit, instructions, instructionsFile: defaultDoc });
        if (!res?.success) { status.textContent = res?.error || 'Could not create project'; return; }
        agyProjectsMeta.projects[res.path] = { color: chosenColor, badge: name.slice(0, 1).toUpperCase() };
        await saveProjectsMeta();
        await syncWorkspaceWithAntigravity(res.path, res.uri, name);
        status.textContent = `Created & synced: ${res.path}`;
        showUiToastFn?.(`Project "${name}" ready`);
        setTimeout(close, 500);
      });
    } else if (currentTab === 'open') {
      body.innerHTML = `
        <p style="font-size:12.5px;color:#9da3b0;margin:0 0 12px;">Pick any existing folder on disk to register it as a tracked Antigravity workspace.</p>
        <div class="agy-pm-row">
          <button type="button" class="agy-pm-btn primary" id="agy-pm-open-disk">${CLAUDE_ICONS.folder}<span>Choose Folder…</span></button>
          <button type="button" class="agy-pm-btn" id="agy-pm-open-native">Native Sidebar Picker</button>
        </div>
      `;
      body.querySelector('#agy-pm-open-disk')?.addEventListener('click', async () => {
        const res = await ipcRenderer.invoke('projects:pick-folder');
        if (!res?.success || res.canceled || !res.path) return;
        status.textContent = 'Syncing workspace with Antigravity…';
        await syncWorkspaceWithAntigravity(res.path, res.uri, res.name || formatPathBasename(res.path));
        showUiToastFn?.(`Opened workspace ${formatPathBasename(res.path)}`);
        close();
      });
      body.querySelector('#agy-pm-open-native')?.addEventListener('click', () => {
        close();
        const trig = document.querySelector<HTMLButtonElement>('button[data-testid="project-selector-trigger"], [data-testid="sidebar-add-project-button"]');
        trig?.click();
      });
    } else if (currentTab === 'clone') {
      body.innerHTML = `
        <div class="agy-pm-field"><label>Git Repository URL (or owner/repo)</label><input id="agy-pm-repo" class="agy-pm-input" placeholder="https://github.com/owner/repo.git"></div>
        <div class="agy-pm-field"><label>Destination Parent Directory</label><div class="agy-pm-row"><input id="agy-pm-clone-parent" class="agy-pm-input" placeholder="Default Projects folder"><button type="button" class="agy-pm-btn" id="agy-pm-clone-browse">Browse…</button></div></div>
        <div class="agy-pm-field"><label>Folder Name (optional)</label><input id="agy-pm-clone-dir" class="agy-pm-input" placeholder="Auto from repo"></div>
        <div class="agy-pm-row" style="justify-content:flex-end;"><button type="button" class="agy-pm-btn primary" id="agy-pm-clone-go">Clone & Add Workspace</button></div>
      `;
      body.querySelector('#agy-pm-clone-browse')?.addEventListener('click', async () => {
        const res = await ipcRenderer.invoke('projects:pick-folder');
        if (res?.success && !res.canceled && res.path) (body.querySelector('#agy-pm-clone-parent') as HTMLInputElement).value = res.path;
      });
      body.querySelector('#agy-pm-clone-go')?.addEventListener('click', async () => {
        const rawUrl = (body.querySelector('#agy-pm-repo') as HTMLInputElement).value.trim();
        const repoUrl = /^[\w.-]+\/[\w.-]+$/.test(rawUrl) ? `https://github.com/${rawUrl}.git` : rawUrl;
        const parentDir = (body.querySelector('#agy-pm-clone-parent') as HTMLInputElement).value.trim() || undefined;
        const folderName = (body.querySelector('#agy-pm-clone-dir') as HTMLInputElement).value.trim() || undefined;
        if (!repoUrl) { status.textContent = 'Enter a repository URL.'; return; }
        status.textContent = 'Cloning repository…';
        const res = await ipcRenderer.invoke('projects:clone', { repoUrl, parentDir, folderName });
        if (!res?.success) { status.textContent = res?.error || 'Clone failed'; return; }
        await syncWorkspaceWithAntigravity(res.path, res.uri, res.name || folderName || formatPathBasename(res.path));
        status.textContent = `Cloned to ${res.path}`;
        showUiToastFn?.(`Cloned ${formatPathBasename(res.path)}`);
        setTimeout(close, 600);
      });
    } else if (currentTab === 'instructions') {
      let docFile: 'AGENTS.md' | 'CLAUDE.md' = defaultDoc;
      body.innerHTML = `
        <div class="agy-pm-field"><label>Workspace</label><select id="agy-pm-ws-select" class="agy-pm-select">${wsOptions.length ? wsOptions.map(w => `<option value="${w.path.replace(/"/g, '&quot;')}" ${w.path === activePath ? 'selected' : ''}>${w.name} (${w.path})</option>`).join('') : '<option value="">No active workspace detected</option>'}</select></div>
        <div class="agy-pm-row" style="margin-bottom:8px;">
          <button type="button" class="agy-pm-btn ${docFile === 'CLAUDE.md' ? 'primary' : ''}" data-doc="CLAUDE.md">CLAUDE.md</button>
          <button type="button" class="agy-pm-btn ${docFile === 'AGENTS.md' ? 'primary' : ''}" data-doc="AGENTS.md">AGENTS.md</button>
        </div>
        <textarea id="agy-pm-doc-content" class="agy-pm-textarea" style="min-height:170px;" placeholder="Project instructions…"></textarea>
        <div class="agy-pm-row" style="justify-content:flex-end;margin-top:10px;"><button type="button" class="agy-pm-btn primary" id="agy-pm-doc-save">Save Instructions</button></div>
      `;
      const select = body.querySelector<HTMLSelectElement>('#agy-pm-ws-select')!;
      const area = body.querySelector<HTMLTextAreaElement>('#agy-pm-doc-content')!;
      const loadDoc = async () => {
        activePath = select.value;
        if (!activePath) { area.value = ''; status.textContent = 'Pick or open a project first.'; return; }
        status.textContent = `Loading ${docFile}…`;
        const res = await ipcRenderer.invoke('projects:read-instructions', { projectPath: activePath, file: docFile });
        area.value = res?.content || '';
        status.textContent = res?.exists ? `Loaded ${res.path}` : `${docFile} does not exist yet — saving will create it.`;
      };
      select.addEventListener('change', () => void loadDoc());
      body.querySelectorAll<HTMLButtonElement>('[data-doc]').forEach(b => {
        b.addEventListener('click', () => {
          docFile = b.dataset.doc as any;
          body.querySelectorAll<HTMLButtonElement>('[data-doc]').forEach(x => x.classList.toggle('primary', x === b));
          void loadDoc();
        });
      });
      body.querySelector('#agy-pm-doc-save')?.addEventListener('click', async () => {
        if (!activePath) return;
        const res = await ipcRenderer.invoke('projects:write-instructions', { projectPath: activePath, file: docFile, content: area.value });
        status.textContent = res?.success ? `Saved ${res.path}` : (res?.error || 'Could not save');
      });
      void loadDoc();
    } else if (currentTab === 'style') {
      const curMeta = agyProjectsMeta.projects[activePath] || {};
      let selIcon = curMeta.icon || '';
      body.innerHTML = `
        <div class="agy-pm-field"><label>Workspace</label><select id="agy-pm-style-ws" class="agy-pm-select">${wsOptions.length ? wsOptions.map(w => `<option value="${w.path.replace(/"/g, '&quot;')}" ${w.path === activePath ? 'selected' : ''}>${w.name} (${w.path})</option>`).join('') : '<option value="">No active workspace detected</option>'}</select></div>
        <div class="agy-pm-field"><label>Badge Color</label><div class="agy-pm-grid">${PROJECT_COLORS.map(c => `<button type="button" class="agy-color-dot ${curMeta.color === c ? 'active' : ''}" data-color="${c}" style="background:${c};"></button>`).join('')}</div></div>
        <div class="agy-pm-field"><label>Project Icon</label><div class="agy-pm-row" style="flex-wrap:wrap;gap:6px;">${PROJECT_ICON_PRESETS.map(p => `<button type="button" class="agy-pm-btn ${selIcon === p.id ? 'primary' : ''}" data-proj-icon="${p.id}" style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;">${p.svg() ? `<span style="display:inline-flex;width:13px;height:13px;">${p.svg()}</span>` : ''}<span>${p.label}</span></button>`).join('')}</div></div>
        <div class="agy-pm-field"><label>Badge Letter / Icon Text (1-2 chars)</label><input id="agy-pm-badge" class="agy-pm-input" maxlength="2" value="${(curMeta.badge || '').replace(/"/g, '&quot;')}" placeholder="Auto"></div>
        <div class="agy-pm-row" style="margin-top:8px;flex-wrap:wrap;">
          <button type="button" class="agy-pm-btn" data-open="explorer">Explorer</button>
          <button type="button" class="agy-pm-btn" data-open="terminal">Terminal</button>
          <button type="button" class="agy-pm-btn" data-open="vscode">VS Code</button>
          <button type="button" class="agy-pm-btn" data-open="cursor">Cursor</button>
        </div>
        <div class="agy-pm-row" style="justify-content:flex-end;margin-top:12px;"><button type="button" class="agy-pm-btn primary" id="agy-pm-style-save">Save Style</button></div>
      `;
      let selColor = curMeta.color || PROJECT_COLORS[0];
      const wsSel = body.querySelector<HTMLSelectElement>('#agy-pm-style-ws')!;
      wsSel.addEventListener('change', () => { activePath = wsSel.value; });
      body.querySelectorAll<HTMLButtonElement>('.agy-color-dot').forEach(dot => {
        dot.addEventListener('click', () => {
          selColor = dot.dataset.color || PROJECT_COLORS[0];
          body.querySelectorAll('.agy-color-dot').forEach(d => d.classList.toggle('active', d === dot));
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-proj-icon]').forEach(btn => {
        btn.addEventListener('click', () => {
          selIcon = btn.dataset.projIcon || '';
          body.querySelectorAll('[data-proj-icon]').forEach(b => b.classList.toggle('primary', b === btn));
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!activePath) { status.textContent = 'Select a workspace first.'; return; }
          const res = await ipcRenderer.invoke('workspace:open-external', { target: btn.dataset.open, path: activePath });
          status.textContent = res?.success ? `Opened in ${btn.dataset.open}` : (res?.error || 'Could not open target');
        });
      });
      body.querySelector('#agy-pm-style-save')?.addEventListener('click', async () => {
        if (!activePath) return;
        const badge = (body.querySelector('#agy-pm-badge') as HTMLInputElement).value.trim().slice(0, 2);
        agyProjectsMeta.projects[activePath] = { color: selColor, badge, icon: selIcon || undefined };
        await saveProjectsMeta();
        status.textContent = 'Project style saved';
      });
    } else if (currentTab === 'worktree') {
      body.innerHTML = `
        <div class="agy-pm-field"><label>Workspace</label><select id="agy-pm-wt-ws" class="agy-pm-select">${wsOptions.length ? wsOptions.map(w => `<option value="${w.path.replace(/"/g, '&quot;')}" ${w.path === activePath ? 'selected' : ''}>${w.name} (${w.path})</option>`).join('') : '<option value="">No active workspace detected</option>'}</select></div>
        <div class="agy-pm-field"><label>New Worktree Branch Name (optional)</label><input id="agy-pm-wt-branch" class="agy-pm-input" placeholder="feature/my-worktree"></div>
        <div class="agy-pm-row" style="flex-wrap:wrap;">
          <button type="button" class="agy-pm-btn primary" id="agy-pm-wt-create">${CLAUDE_ICONS.worktree}<span>Create Worktree</span></button>
          <button type="button" class="agy-pm-btn" id="agy-pm-wt-diff">${CLAUDE_ICONS.diff}<span>Inspect Diff</span></button>
        </div>
        <pre id="agy-pm-wt-out" class="agy-pm-textarea" style="margin-top:10px;min-height:110px;"></pre>
      `;
      const out = body.querySelector<HTMLElement>('#agy-pm-wt-out')!;
      const wsSel = body.querySelector<HTMLSelectElement>('#agy-pm-wt-ws')!;
      wsSel.addEventListener('change', () => { activePath = wsSel.value; });
      body.querySelector('#agy-pm-wt-create')?.addEventListener('click', async () => {
        const branchName = (body.querySelector('#agy-pm-wt-branch') as HTMLInputElement).value.trim() || undefined;
        status.textContent = 'Creating worktree via LanguageServer…';
        const res = await callLsRpc('CreateWorktree', { workspacePath: activePath, branchName, cascadeId: nativeControlState?.conversationId });
        if (res?.success) {
          status.textContent = 'Worktree created';
          out.textContent = JSON.stringify(res.data || {}, null, 2);
        } else {
          status.textContent = res?.error || 'Opening native environment selector…';
          const envBtn = document.querySelector<HTMLButtonElement>('button[aria-label="Select Environment"]');
          envBtn?.click();
        }
      });
      body.querySelector('#agy-pm-wt-diff')?.addEventListener('click', async () => {
        status.textContent = 'Fetching worktree diff…';
        const res = await callLsRpc('GetWorktreeDiff', { workspacePath: activePath, cascadeId: nativeControlState?.conversationId });
        out.textContent = res?.success ? (res.data?.diff || res.data?.patch || JSON.stringify(res.data || {}, null, 2)) : (res?.error || 'Diff unavailable');
        status.textContent = res?.success ? 'Diff loaded' : 'Diff unavailable';
      });
    }
  };
  void render();
}

function setCodexPreset(presetId: string): void {
  const valid = CODEX_PRESETS.some(p => p.id === presetId) ? presetId : 'default';
  agyCodexPreset = valid;
  try { localStorage.setItem('agy_codex_preset', valid); } catch {}
  if (document.documentElement?.getAttribute('data-codex-preset') !== valid) {
    document.documentElement?.setAttribute('data-codex-preset', valid);
  }
  if (document.body?.getAttribute('data-codex-preset') !== valid) {
    document.body?.setAttribute('data-codex-preset', valid);
  }
}

function openUiSwitcherMenu(anchor: HTMLElement): void {
  const existing = document.getElementById('agy-cx-ui-switcher-menu');
  if (existing) { existing.remove(); return; }
  document.querySelectorAll('.agy-cx-dropdown, #agy-cx-more-menu, #agy-codex-profile-menu').forEach((el) => el.remove());

  const menu = document.createElement('div');
  menu.id = 'agy-cx-ui-switcher-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', t('switchUi'));

  const hdr = document.createElement('div');
  hdr.className = 'agy-cx-ui-sw-hdr';
  hdr.textContent = t('switchUi');
  menu.append(hdr);

  const uiOptions: Array<{ id: UiThemeMode; label: string }> = [
    { id: 'antigravity', label: 'Antigravity (Original)' },
    { id: 'antigravity-flatnew', label: 'Antigravity FlatNew' },
    { id: 'codex', label: 'Codex' },
    { id: 'claude', label: 'Claude' },
    { id: 'zcode', label: 'ZCode' },
  ];
  for (const item of uiOptions) {
    const active = agyActiveUiThemeMode === item.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'agy-cx-ui-sw-item';
    btn.setAttribute('role', 'menuitemradio');
    btn.setAttribute('aria-checked', String(active));
    btn.setAttribute('data-ui-mode', item.id);
    btn.setAttribute('data-active', String(active));
    btn.innerHTML = `<span>${agyEsc(item.label)}</span><span class="agy-cx-dd-check" aria-hidden="true">${active ? CODEX_OFFICIAL_ICONS.check16 : ''}</span>`;
    btn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      menu.remove();
      try { await poolAPI.setOptions({ uiThemeMode: item.id as any }); } catch {}
      await applyInterfaceTheme(item.id, true);
    });
    menu.append(btn);
  }

  const sep = document.createElement('div');
  sep.className = 'agy-cx-ui-sw-sep';
  const studioBtn = document.createElement('button');
  studioBtn.type = 'button';
  studioBtn.className = 'agy-cx-ui-sw-item';
  studioBtn.innerHTML = `<span>${agyEsc(t('settingsStudio'))}</span>`;
  studioBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    menu.remove();
    openSettingsDialog();
  });
  menu.append(sep, studioBtn);

  document.body.append(menu);
  const rect = anchor.getBoundingClientRect();
  menu.style.left = `${Math.max(10, Math.min(window.innerWidth - 236, rect.left))}px`;
  menu.style.top = `${Math.max(10, Math.min(window.innerHeight - 240, rect.bottom + 6))}px`;

  const close = (e: Event) => {
    if (!menu.isConnected || (e instanceof KeyboardEvent && e.key === 'Escape') || (e instanceof MouseEvent && !menu.contains(e.target as Node) && !anchor.contains(e.target as Node))) {
      menu.remove();
      document.removeEventListener('click', close, true);
      document.removeEventListener('keydown', close, true);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', close, true);
    document.addEventListener('keydown', close, true);
  }, 15);
}

function toggleCodexProfileMenu(): void {
  const existing = document.getElementById('agy-codex-profile-menu');
  if (existing) { existing.remove(); return; }
  const menu = document.createElement('div');
  menu.id = 'agy-codex-profile-menu';
  menu.innerHTML = `
    <div style="padding:6px 8px;border-bottom:1px solid var(--cx-border,#25282D);margin-bottom:6px;">
      <div data-agy-account-name style="font-size:12.5px;font-weight:600;">${agyEsc(claudeDisplayName)}</div>
      <div style="font-size:11px;color:var(--cx-text-muted,#8E939E);">Antigravity+ Gateway</div>
    </div>
    <div style="font-size:11px;color:var(--cx-text-muted);padding:2px 6px;">Appearance Preset</div>
    <div class="agy-cx-preset-grid">
      ${CODEX_PRESETS.map(p => `<button type="button" class="agy-cx-preset-chip ${agyCodexPreset === p.id ? 'active' : ''}" data-preset="${p.id}">${p.label}</button>`).join('')}
    </div>
    <div style="height:1px;background:var(--cx-border);margin:6px 4px;"></div>
    <button type="button" class="agy-ctx-item" id="agy-cx-open-projects">${CLAUDE_ICONS.folderPlus}<span>Projects &amp; Worktrees</span></button>
    <button type="button" class="agy-ctx-item" id="agy-cx-open-settings">${CLAUDE_ICONS.gear}<span>Settings</span></button>
  `;
  document.body.append(menu);
  syncClaudeIdentity();
  menu.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      setCodexPreset(btn.dataset.preset || 'default');
      menu.querySelectorAll('.agy-cx-preset-chip').forEach(c => c.classList.toggle('active', c === btn));
    });
  });
  menu.querySelector('#agy-cx-open-projects')?.addEventListener('click', () => { menu.remove(); openProjectModal('codex', 'create'); });
  menu.querySelector('#agy-cx-open-settings')?.addEventListener('click', () => { menu.remove(); openSettingsDialog(); });
  const close = (e: Event) => {
    if (!menu.isConnected || (e instanceof KeyboardEvent && e.key === 'Escape') || (e instanceof MouseEvent && !menu.contains(e.target as Node) && !(e.target as Element)?.closest('#agy-cx-rail-profile'))) {
      menu.remove();
      document.removeEventListener('click', close, true);
      document.removeEventListener('keydown', close, true);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', close, true);
    document.addEventListener('keydown', close, true);
  }, 20);
}

type CodexSpriteKind =
  | 'reading'
  | 'memory'
  | 'search'
  | 'code-searching'
  | 'code-thinking'
  | 'computer'
  | 'web-search'
  | 'navigate'
  | 'deep-research'
  | 'history'
  | 'image-scanning';

const CODEX_SEARCH_LENS_SVG = (() => {
  const radii = [3.91, 3.83, 3.71, 3.56, 3.37, 3.11, 2.77, 2.32, 1.65, 0.04];
  const paths = radii
    .map((ry, idx) => `<path transform="translate(${16 * idx + 7} 7) rotate(45)" d="M4 0A4 ${ry} 0 1 0 -4 0A4 ${ry} 0 1 0 4 0Z M4 0H8"/>`)
    .join('');
  return `<svg width="${16 * radii.length}" height="16" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round">${paths}</svg>`;
})();

function codexSpriteHtml(kind: CodexSpriteKind): string {
  if (kind === 'search') {
    return `<span class="codex-sprite-icon codex-sprite-search" dir="ltr" aria-hidden="true"><span class="codex-sprite-viewport"><span class="codex-search-lens">${CODEX_SEARCH_LENS_SVG}</span></span></span>`;
  }
  return `<span class="codex-sprite-icon codex-sprite-${kind}" aria-hidden="true"><span class="codex-sprite-viewport"><span class="codex-sprite-rows"><span class="codex-sprite-frames"></span></span></span></span>`;
}

/**
 * Official OpenAI Codex Desktop v26.1209 tool-to-animation mapping (`dI55` / `210371`).
 * Maps both English and Russian live Antigravity step labels to the exact Codex sprite:
 * - analyzing / reading / inspecting / viewing / skills -> `reading` (book page-flip)
 * - memory / recalling / knowledge -> `memory`
 * - image / screenshot / vision -> `image-scanning`
 * - web search / internet / fetch -> `web-search`
 * - navigate / browser / url -> `navigate`
 * - deep research / planning -> `deep-research`
 * - git history / commits / timeline -> `history`
 * - searching code / grep / find -> `search` (rotating magnifying lens)
 * - listing / exploring files & directories -> `code-searching`
 * - running commands / terminal / shell / build / test / computer -> `computer`
 * - editing / writing / thinking / reasoning -> `code-thinking`
 */
function pickCodexSpriteKind(text: string): CodexSpriteKind {
  const s = text.toLowerCase();
  if (/image|screenshot|скриншот|изображ|картин|photo|vision|capture|ocr|diagram/.test(s)) return 'image-scanning';
  if (/web\s*search|search\s+(?:the\s+)?web|internet|интернет|веб[- ]?поиск|поиск\s+в\s+сети|google|fetch|http|scrape|docs?\s+lookup/.test(s)) return 'web-search';
  if (/navigat|переход|brows|браузер|open.*url|visit|webview|\burl\b/.test(s)) return 'navigate';
  if (/memor|памят|recall|вспомин|internal[- ]knowledge|знани/.test(s)) return 'memory';
  if (/deep\s*research|глубок.*исслед|исследован|research|architect|проектир|\bplan(?:ning)?\b|планир/.test(s)) return 'deep-research';
  if (/histor|истор|git\s+log|commit|коммит|blame|timeline/.test(s)) return 'history';
  if (/analy[sz]|анализ|read|чита|прочита|изуч|inspect|view|просмотр|open\s+file|откр|review|провер|skill|навык|outline|symbol|definition/.test(s)) return 'reading';
  if (/grep|ripgrep|find_by_name|glob|search|ищет|поиск|найти|finding|looking\s+for|query/.test(s)) return 'search';
  if (/list_dir|list\s+file|list\s+dir|explor|сканир|каталог|директор|directory|workspace\s+tree/.test(s)) return 'code-searching';
  if (/run_command|\brun(?:ning)?\b|exec|bash|powershell|pwsh|shell|terminal|\bcmd\b|выполн|команд|запуск|build|сборк|compile|компил|test|тест|install|deploy|computer/.test(s)) return 'computer';
  return 'code-thinking';
}

const NON_TALKING_TOOL_RE = /analy[sz]|read|inspect|view|list|explor|search|grep|find|run|exec|command|terminal|shell|bash|powershell|edit|write|patch|brows|navigat|fetch|image|screenshot|think|plan|research|memor|history|анализ|чита|просмотр|ищет|поиск|выполн|команд|редакт|пиш|браузер|дума|планир|исслед|памят/i;
const TALKING_STATUS_RE = /^(?:generating|writing\s+response|typing|responding|answering|streaming|генерац|пишет\s+ответ|отвеча)/i;

/**
 * True while the agent is "talking": the final answer text is streaming after the last
 * thinking / tool step and no retry/error alert or trailing tool step is active.
 * Matches official Codex Desktop: zero activity animation during talking.
 */
function isAgentTalking(mount: Element | null): boolean {
  const body = document.body;
  const set = (value: boolean): boolean => {
    if (body && body.hasAttribute('data-agy-talking') !== value) body.toggleAttribute('data-agy-talking', value);
    return value;
  };
  if (!mount || getRealStatusAlertText()) return set(false);
  const texts = mount.querySelectorAll<HTMLElement>('[data-testid="planner-response-text"], [data-testid="assistant-message"]');
  let lastText: HTMLElement | null = null;
  for (let i = texts.length - 1; i >= 0; i--) {
    if ((texts[i].textContent || '').trim()) { lastText = texts[i]; break; }
  }
  if (!lastText) return set(false);
  const steps = mount.querySelectorAll<HTMLElement>(
    '[data-agy-transcript="tool-trigger"], [data-testid="thinking-collapsible-trigger"], [data-testid="tool-group-collapsible"], [data-testid*="tool" i]',
  );
  for (const step of Array.from(steps)) {
    if (step.closest('#agy-codex-activity, #agy-native-code-activity, #agy-response-activity, #agy-zcode-activity')) continue;
    // A step that appears after the answer text means work resumed: not talking.
    if (lastText.compareDocumentPosition(step) & Node.DOCUMENT_POSITION_FOLLOWING && !lastText.contains(step)) return set(false);
  }
  const loader = mount.querySelector<HTMLElement>('[data-testid="agent-loading"]');
  if (loader && (lastText.compareDocumentPosition(loader) & Node.DOCUMENT_POSITION_FOLLOWING) && !lastText.contains(loader)) {
    const loaderTxt = (loader.textContent || '').replace(/\s+/g, ' ').trim();
    if (loaderTxt && !TALKING_STATUS_RE.test(loaderTxt) && NON_TALKING_TOOL_RE.test(loaderTxt)) {
      return set(false);
    }
  }
  return set(true);
}

function syncCodexAnswerActions(): void {
  const viewport = document.querySelector('[data-testid="autoscroll-viewport"]');
  if (!viewport) return;
  for (const vote of viewport.querySelectorAll<HTMLElement>('button[aria-label="Bad response"],button[title="Bad response"],button[data-state][aria-pressed]')) {
    let group = vote.parentElement;
    for (let depth = 0; group && depth < 5; depth++, group = group.parentElement) {
      if (group.querySelector('[data-testid="planner-response-text"]')) break;
      const count = group.querySelectorAll('button').length;
      if (count < 2 || count > 6) continue;
      const time = Array.from(group.querySelectorAll<HTMLElement>('div,span,time')).find(el =>
        !el.childElementCount && !el.closest('button') && /^(?:just now|\d+\s*(?:s|m|h|d|w|mo|y) ago|только что|\d+\s*(?:сек|мин|ч|д)\.? назад)$/i.test(el.textContent?.trim() || ''));
      if (!time) continue;
      if (!time.hasAttribute('data-agy-cx-time')) time.setAttribute('data-agy-cx-time','');
      if (!group.hasAttribute('data-agy-cx-actions')) group.setAttribute('data-agy-cx-actions','');
      break;
    }
  }
}

function syncCodexActivity(): void {
  const nativeLoader = document.querySelector<HTMLElement>('[data-testid="agent-loading"]');
  const isRunning = nativeControlState?.running === true || !!nativeLoader;
  if (!isRunning) document.body?.removeAttribute('data-agy-talking');
  const isCodex = document.body?.classList.contains('agy-theme-codex');
  const isClaude = document.body?.classList.contains('agy-theme-claude');
  const isZcode = document.body?.classList.contains('agy-theme-zcode');
  const running = isRunning && !hasDockedNativePrompt();

  // Default Antigravity (Modified) borrowed animations (Codex WebP sprites / Claude Flipbook / ZCode wf-face)
  if (!isCodex && !isClaude && !isZcode) {
    document.getElementById('agy-codex-activity')?.remove();
    const nativeMode = agyUiStudioConfig.nativeCodeAnim;
    if (!running || (nativeMode !== 'codex-sprites' && nativeMode !== 'claude-clawd' && nativeMode !== 'zcode-wf')) {
      document.getElementById('agy-native-code-activity')?.remove();
      return;
    }
    const mount = document.querySelector('[data-turn-content="latest"]') || nativeLoader?.parentElement || null;
    if (!mount) return;
    if (isAgentTalking(mount)) {
      document.getElementById('agy-native-code-activity')?.remove();
      return;
    }
    const alertMsg = getRealStatusAlertText();
    const text = alertMsg || getLiveToolActionText() || nativeControlState?.reasoningPreview || 'Working…';
    const kind = pickCodexSpriteKind(text);
    const key = nativeMode + ':' + kind;
    let row = document.getElementById('agy-native-code-activity');
    if (!row || row.getAttribute('data-anim-key') !== key) {
      row?.remove();
      row = document.createElement('div');
      row.id = 'agy-native-code-activity';
      row.setAttribute('role', 'status');
      row.setAttribute('data-anim-key', key);
      row.innerHTML = nativeMode === 'codex-sprites'
        ? `<span class="codex-activity-slot">${codexSpriteHtml(kind)}</span><span class="codex-activity-text"></span>`
        : nativeMode === 'zcode-wf'
          ? `${renderZcodeWfFace('focused', 4, 'float', 18)}<span class="codex-activity-text"></span>`
          : `<span class="agy-activity-spark" style="display:inline-flex;width:16px;height:16px;overflow:hidden;color:#d97757;" aria-hidden="true"><span></span></span><span class="codex-activity-text"></span>`;
      if (nativeMode === 'claude-clawd') {
        const strip = row.querySelector('.agy-activity-spark > span') as HTMLElement | null;
        const sprite = CLAUDE_ACTIVITY_SPRITES.shimmer;
        if (strip && sprite) {
          strip.innerHTML = sprite.svg;
          strip.animate?.(
            Array.from({ length: sprite.frameCount }, (_, index) => ({ transform: `translateY(-${100 / sprite.frameCount * index}%)` })),
            { duration: sprite.speed * sprite.frameCount, iterations: Infinity, easing: `steps(${sprite.frameCount}, jump-none)` },
          );
        }
      }
      mount.append(row);
    } else if (row.parentElement !== mount) {
      mount.append(row);
    }
    const label = row.querySelector<HTMLElement>('.codex-activity-text');
    if (label && label.textContent !== text) label.textContent = text;
    return;
  }

  document.getElementById('agy-native-code-activity')?.remove();
  const active = isCodex && running;
  if (!active) {
    document.getElementById('agy-codex-activity')?.remove();
    return;
  }
  const mount = document.querySelector('[data-turn-content="latest"]');
  if (!mount) return;
  if ((isAgentTalking(mount) || (!getRealStatusAlertText() && !!getLiveToolActionText(true)))) {
    document.getElementById('agy-codex-activity')?.remove();
    return;
  }
  const alertMsg = getRealStatusAlertText();
  const toolAction = alertMsg ? '' : getLiveToolActionText();
  const preview = nativeControlState?.reasoningPreview || '';
  const detail = toolAction || preview;
  const thinking = !alertMsg && (!detail || /^(?:working|thinking|generating|processing|думаю|работаю)[. …]*$/i.test(detail.trim()));
  const text = thinking ? (getActiveLang() === 'ru' ? 'Думаю' : 'Thinking') : alertMsg || detail;
  const showSprite = agyUiStudioConfig.codexAnim.sprites;
  const spriteKind = pickCodexSpriteKind(text);
  const kind = showSprite ? spriteKind : 'text-only';
  let row = document.getElementById('agy-codex-activity');
  if (!row || row.getAttribute('data-sprite-kind') !== kind) {
    row?.remove();
    row = document.createElement('div');
    row.id = 'agy-codex-activity';
    row.className = 'codex-activity-row';
    row.setAttribute('role', 'status');
    row.setAttribute('data-sprite-kind', kind);
    row.innerHTML = showSprite
      ? `<span class="codex-activity-slot">${codexSpriteHtml(spriteKind)}</span><span class="codex-activity-text"></span>`
      : `<span class="codex-activity-text"></span>`;
    mount.append(row);
  } else if (row.parentElement !== mount) {
    mount.append(row);
  }
  row.setAttribute('data-status-alert', alertMsg ? 'true' : 'false');
  row.dataset.thinking = String(thinking);
  const label = row.querySelector<HTMLElement>('.codex-activity-text');
  if (label && label.textContent !== text) label.textContent = text;
  let timerEl = row.querySelector<HTMLElement>('.codex-activity-timer');
  if (!timerEl) {
    timerEl = document.createElement('span');
    timerEl.className = 'codex-activity-timer';
    row.append(timerEl);
  }
  const elapsedTxt = formatTurnElapsed();
  if (timerEl.textContent !== elapsedTxt) timerEl.textContent = elapsedTxt;
  syncCodexHeaderDiffStat();
}

let agyTurnStartedAt = 0;
let agyTurnTickTimer: ReturnType<typeof setInterval> | undefined;
let agyTurnStartChars = 0;
const CODEX_RECENT_PROJECTS_KEY = 'agy_codex_recent_projects';
let agyCodexHeroPrompt: CodexHeroPromptSpec | null = null;
let agyCodexHeroPromptLang: 'en' | 'ru' | null = null;
let agyCodexHeroUserShuffled = false;
let agyCodexHeroHoverTimer: ReturnType<typeof setTimeout> | undefined;

function getRealStatusAlertText(): string {
  const candidates = document.querySelectorAll<HTMLElement>(
    '[data-testid="agent-loading"], [data-turn-content="latest"] [role="status"], [data-turn-content="latest"] [data-testid*="retry" i], [data-turn-content="latest"] [data-testid*="error" i]',
  );
  for (const el of candidates) {
    if (el.id === 'agy-response-activity' || el.id === 'agy-codex-activity' || el.id === 'agy-zcode-activity') continue;
    const raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw || raw.length > 220) continue;
    if (/\b(?:retrying|unavailable|attempt\s+\d+\/\d+|rate\s*limit|quota|overloaded|timed?\s*out|waiting|429|503|error)\b/i.test(raw)) {
      return raw;
    }
  }
  return '';
}

function localizeLiveActionText(raw: string): string {
  const isRu = getActiveLang() === 'ru';
  if (!isRu) return raw;
  if (/^(?:analy[sz](?:ing|ed)?)/i.test(raw)) {
    const rest = raw.replace(/^analy[sz](?:ing|ed)?\s*/i, '').trim();
    return rest ? `Анализирует ${rest}` : 'Анализирует…';
  }
  if (/^(?:read(?:ing)?|view(?:ing|ed)?|inspect(?:ing|ed)?|open(?:ing|ed)?)/i.test(raw)) {
    const rest = raw.replace(/^(?:reading|read|viewing|viewed|view|inspecting|inspected|inspect|opening|opened|open)\s+/i, '').trim();
    return rest && rest !== raw ? `Читает ${rest}` : 'Читает…';
  }
  if (/^(?:list(?:ing|ed)?|explor(?:ing|ed)?)/i.test(raw)) {
    const rest = raw.replace(/^(?:listing|listed|list|exploring|explored|explore)\s+/i, '').trim();
    return rest && rest !== raw ? `Изучает ${rest}` : 'Изучает файлы…';
  }
  if (/^(?:search(?:ing|ed)?|grep(?:ping)?|find(?:ing)?)/i.test(raw)) {
    const rest = raw.replace(/^(?:searching|searched|search|grepping|grep|finding|find)\s+/i, '').trim();
    return rest && rest !== raw ? `Ищет ${rest}` : 'Ищет…';
  }
  if (/^(?:run(?:ning)?|exec(?:uting)?|command|powershell|bash|terminal)/i.test(raw)) {
    const rest = raw.replace(/^(?:running|run|executing|exec)\s+/i, '').trim();
    return rest && rest !== raw ? `Выполняет ${rest}` : 'Выполняет команду…';
  }
  if (/^(?:edit(?:ing|ed)?|writ(?:ing|e)|patch(?:ing)?|updat(?:ing|e))/i.test(raw)) {
    const rest = raw.replace(/^(?:editing|edited|edit|writing|write|patching|patch|updating|update)\s+/i, '').trim();
    return rest && rest !== raw ? `Редактирует ${rest}` : 'Редактирует…';
  }
  if (/^(?:brows(?:ing)?|navigat(?:ing)?)/i.test(raw)) {
    const rest = raw.replace(/^(?:browsing|browse|navigating|navigate)\s+/i, '').trim();
    return rest && rest !== raw ? `Открывает ${rest}` : 'Открывает страницу…';
  }
  if (/^(?:think(?:ing)?|reason(?:ing)?)/i.test(raw)) {
    return 'Размышляет…';
  }
  return raw;
}

function getLiveToolActionText(visibleStepOnly = false): string {
  const mount = document.querySelector('[data-turn-content="latest"]');
  if (!mount) return '';

  // Find the latest non-empty response text so we only inspect steps that came AFTER it (or all steps before any response).
  const texts = mount.querySelectorAll<HTMLElement>('[data-testid="planner-response-text"], [data-testid="assistant-message"]');
  let lastText: HTMLElement | null = null;
  for (let i = texts.length - 1; i >= 0; i--) {
    if ((texts[i].textContent || '').trim()) { lastText = texts[i]; break; }
  }
  const isAfterLastText = (el: Element): boolean => {
    if (!lastText) return true;
    return !!(lastText.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && !lastText.contains(el);
  };

  // 1. Check live Antigravity tool / step triggers trailing after any prose.
  const steps = Array.from(
    mount.querySelectorAll<HTMLElement>(
      '[data-agy-transcript="tool-trigger"], [data-testid="thinking-collapsible-trigger"], [data-testid="tool-group-collapsible"] button, [data-testid*="tool" i], button[aria-expanded]',
    ),
  ).filter((el) =>
    !el.closest('#agy-codex-activity, #agy-native-code-activity, #agy-response-activity, #agy-zcode-activity')
    && isAfterLastText(el),
  );

  for (let i = steps.length - 1; i >= 0; i--) {
    const raw = (steps[i]?.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw || raw.length < 3 || raw.length > 140) continue;
    // Skip completed summary headers ("Thought for 5s", "Worked for 12s", "Done", "Completed")
    if (/^(?:thought\s+for\s+\d|worked\s+for\s+\d|done\b|completed\b|готово\b|заверш)/i.test(raw)) continue;
    if (visibleStepOnly) {
      const step = steps[i];
      if (step.closest('[hidden],[aria-hidden="true"]') || !step.getClientRects().length || getComputedStyle(step).visibility === 'hidden') continue;
      if (!step.closest('[data-testid*="tool" i],[data-agy-transcript="tool-trigger"]') && !NON_TALKING_TOOL_RE.test(raw)) continue;
    }
    const timer = steps[i].lastElementChild?.textContent?.trim();
    const action = timer && /^\d+(?:m\s*)?\d*s$/.test(timer) && raw.endsWith(timer)
      ? raw.slice(0, -timer.length).trim() : raw;
    return localizeLiveActionText(action);
  }

  if (visibleStepOnly) return "";
  // 2. Fallback to live native [data-testid="agent-loading"] label (e.g. "Analyzing...", "Reading...", "Thinking...").
  const loader = mount.querySelector<HTMLElement>('[data-testid="agent-loading"]');
  if (loader && isAfterLastText(loader)) {
    const loaderRaw = (loader.textContent || '').replace(/\s+/g, ' ').trim();
    if (loaderRaw && loaderRaw.length >= 3 && loaderRaw.length <= 140 && !TALKING_STATUS_RE.test(loaderRaw)) {
      return localizeLiveActionText(loaderRaw);
    }
  }

  return '';
}

function hideNativeChromeElements(attrName: 'data-agy-codex-hide' | 'data-agy-zcode-hide'): void {
  // 1. Hide native top menu bar containing "Workspace" / "View" / "Window" / "Antigravity+"
  const topCandidates = document.querySelectorAll<HTMLElement>('#root > div > div, #root > div > header');
  for (const el of topCandidates) {
    if (el.id.startsWith('agy-') || el.querySelector('#antigravity\\.agentSidePanelInputBox, [role="navigation"]')) continue;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt.length < 90 && /\bWorkspace\b.*\bView\b.*\bWindow\b/i.test(txt)) {
      if (el.getAttribute(attrName) !== 'true') el.setAttribute(attrName, 'true');
    }
  }
  // 1b. Hide Antigravity 2.39+ floating top-left chrome bar (logo menu + sidebar toggle + back/forward + search)
  const logoOrSearch = document.querySelector<HTMLElement>('[data-testid="app-logo-menu-trigger"], [data-testid="sidebar-search-button"]');
  const floatingTopBar = logoOrSearch?.closest<HTMLElement>('div.absolute.left-0.top-0');
  if (floatingTopBar && !floatingTopBar.id.startsWith('agy-') && !floatingTopBar.querySelector('[role="navigation"]')) {
    if (floatingTopBar.getAttribute(attrName) !== 'true') floatingTopBar.setAttribute(attrName, 'true');
  }
  // 2. Hide native top toolbar row inside sidebar (Back / Forward / Search)
  const nav = document.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"], [role="navigation"]');
  if (nav) {
    for (const child of Array.from(nav.children) as HTMLElement[]) {
      if (child.id.startsWith('agy-')) continue;
      if (child.querySelector('[data-testid="conversation-row-sidebar"], [data-testid="project-header"]')) continue;
      const hasNavArrows = child.querySelector('button[aria-label*="Back" i], button[aria-label*="Forward" i], button[aria-label*="Search" i]');
      if (hasNavArrows && child.getBoundingClientRect().height < 64) {
        if (child.getAttribute(attrName) !== 'true') child.setAttribute(attrName, 'true');
      }
    }
    // Hide duplicate "Projects" section header in Codex
    if (attrName === 'data-agy-codex-hide') {
      const projHeaders = Array.from(nav.querySelectorAll<HTMLElement>('[data-testid="section-header"], div')).filter(
        (el) => !el.id.startsWith('agy-') && el.childElementCount <= 2 && /^\s*Projects\s*$/i.test(el.textContent || ''),
      );
      if (projHeaders.length > 1) {
        for (let i = 1; i < projHeaders.length; i++) {
          if (projHeaders[i].getAttribute(attrName) !== 'true') projHeaders[i].setAttribute(attrName, 'true');
        }
      }
    }
  }
}

function markNativeTopRightGhosts(enable: boolean): void {
  if (!enable) {
    document.querySelectorAll('[data-agy-native-right-ghost]').forEach((el) => el.removeAttribute('data-agy-native-right-ghost'));
    return;
  }
  const controls = document.querySelectorAll<HTMLElement>(
    'button[data-testid="toggle-aux-sidebar"], button[data-testid="toggle-overview-panel"], button[data-testid="toggle-maximize-pane"], [data-testid="custom-window-controls"], [data-window-controls], button[data-testid^="window-control-"], [data-agy-native-update-ghost="true"]',
  );
  const winW = window.innerWidth || 1280;
  for (const ctrl of controls) {
    if (ctrl.closest('[id^="agy-"], [role="navigation"], [data-agy-chat-titlebar], [data-testid="autoscroll-viewport"], #antigravity\\.agentSidePanelInputBox')) continue;
    let cur: HTMLElement | null = ctrl.parentElement;
    for (let depth = 0; cur && depth < 4; depth++, cur = cur.parentElement) {
      if (cur === document.body || cur === document.documentElement || cur.id === 'root' || cur.tagName === 'MAIN' || cur.id.startsWith('agy-')) break;
      if (cur.querySelector('main, [role="navigation"], [data-testid="autoscroll-viewport"], #antigravity\\.agentSidePanelInputBox, [data-testid="user-input-step"], [data-testid="pane-titlebar-toolbar"], [id^="agy-"]')) break;
      const r = cur.getBoundingClientRect();
      const emptyBox = r.width === 0 && r.height === 0;
      const topRightCorner = r.width <= 320 && r.height <= 96 && r.top <= 110 && r.right >= winW - 280;
      if (emptyBox || topRightCorner) {
        if (cur.getAttribute('data-agy-native-right-ghost') !== 'true') {
          cur.setAttribute('data-agy-native-right-ghost', 'true');
        }
      }
    }
  }
}

function isOrchestratorOrSwarmViewActive(): boolean {
  return document.querySelector(
    '[data-aux-pane-open="true"], [data-testid*="orchestrat" i], [data-testid*="swarm" i], [class*="react-flow"]',
  ) !== null;
}

function loadRecentCodexProjects(): CodexHeroProjectCandidate[] {
  try {
    const raw = window.localStorage?.getItem(CODEX_RECENT_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CodexHeroProjectCandidate =>
        Boolean(item && typeof item.name === 'string' && typeof item.path === 'string' && item.name && item.path),
    );
  } catch {
    return [];
  }
}

function rememberRecentCodexProject(project: CodexHeroProjectCandidate | null | undefined): void {
  if (!project || !project.name || !project.path) return;
  try {
    const prev = loadRecentCodexProjects().filter((p) => p.path !== project.path && p.name !== project.name);
    const next = [{ name: project.name, path: project.path }, ...prev].slice(0, 12);
    window.localStorage?.setItem(CODEX_RECENT_PROJECTS_KEY, JSON.stringify(next));
  } catch {}
}

function getEffectiveRecentCodexProjects(allProjects: readonly CodexHeroProjectCandidate[]): CodexHeroProjectCandidate[] {
  const stored = loadRecentCodexProjects();
  const byPath = new Map(allProjects.map((p) => [p.path, p]));
  const result: CodexHeroProjectCandidate[] = [];
  const seen = new Set<string>();
  const push = (p: CodexHeroProjectCandidate | undefined) => {
    if (!p || !p.name || !p.path || seen.has(p.path)) return;
    seen.add(p.path);
    result.push(p);
  };
  for (const item of stored) {
    push(byPath.get(item.path) ?? item);
  }
  if (allProjects[0]) push(allProjects[0]);
  return result;
}

function resolveCodexWelcomeSpec(opts?: {
  forceShuffle?: boolean;
  preferredProjectPath?: string | null;
  preferredProjectOnly?: boolean;
}): CodexHeroPromptSpec {
  const lang: 'en' | 'ru' = getActiveLang() === 'ru' ? 'ru' : 'en';
  const projects = collectWorkspacePaths();
  const recent = getEffectiveRecentCodexProjects(projects);
  const canUpgradeFromEmpty = !agyCodexHeroUserShuffled && agyCodexHeroPrompt !== null && !agyCodexHeroPrompt.isProjectPrompt && (projects.length > 0 || recent.length > 0);

  if (
    !opts?.forceShuffle
    && !opts?.preferredProjectPath
    && !canUpgradeFromEmpty
    && agyCodexHeroPrompt
    && agyCodexHeroPromptLang === lang
  ) {
    return agyCodexHeroPrompt;
  }

  const next = pickCodexHeroPrompt({
    lang,
    projects,
    recentProjects: recent,
    preferredProjectPath: opts?.preferredProjectPath ?? null,
    preferSignature: Boolean(opts?.preferredProjectPath || agyCodexHeroPrompt === null || canUpgradeFromEmpty),
    previousFullText: opts?.forceShuffle ? agyCodexHeroPrompt?.fullText ?? null : null,
  });
  agyCodexHeroPrompt = next;
  agyCodexHeroPromptLang = lang;
  return next;
}

function getCodexWelcomeHeading(): string {
  return resolveCodexWelcomeSpec().fullText;
}

function renderCodexWelcomeHeading(h2: HTMLElement | null): void {
  if (!h2 || h2.dataset.codexCustomGreeting) return;
  const lang: 'en' | 'ru' = getActiveLang() === 'ru' ? 'ru' : 'en';
  if (agyCodexMode === 'chat') {
    const chatText = lang === 'ru' ? 'Чем помочь?' : 'What can I help with?';
    const sig = `${lang}:chat:${chatText}`;
    if (h2.dataset.codexHeadingSig !== sig) {
      h2.dataset.codexHeadingSig = sig;
      h2.textContent = chatText;
    }
    return;
  }
  const spec = resolveCodexWelcomeSpec();
  const sig = `${lang}:work:${spec.id}:${spec.projectPath ?? ''}:${spec.projectName ?? ''}`;
  if (h2.dataset.codexHeadingSig === sig) return;
  h2.dataset.codexHeadingSig = sig;
  if (spec.isProjectPrompt && spec.projectName) {
    const tip = lang === 'ru' ? 'Сменить проект' : 'Change project';
    h2.innerHTML = `${agyEsc(spec.prefix)}<button type="button" id="agy-cx-hero-project-btn" data-project-path="${agyEsc(spec.projectPath || '')}" title="${agyEsc(tip)}">${agyEsc(spec.projectName)}</button>${agyEsc(spec.suffix)}`;
  } else {
    h2.textContent = spec.fullText;
  }
}

function triggerCodexLogoHoverAnimation(btn: HTMLElement): void {
  if (btn.classList.contains('is-anim-hello') || btn.classList.contains('is-anim-loader')) return;
  const cls = Math.random() < 0.5 ? 'is-anim-hello' : 'is-anim-loader';
  btn.classList.add(cls);
  const cleanup = () => {
    btn.classList.remove('is-anim-hello', 'is-anim-loader');
    if (agyCodexHeroHoverTimer) {
      clearTimeout(agyCodexHeroHoverTimer);
      agyCodexHeroHoverTimer = undefined;
    }
  };
  btn.addEventListener('animationend', cleanup, { once: true });
  if (agyCodexHeroHoverTimer) clearTimeout(agyCodexHeroHoverTimer);
  agyCodexHeroHoverTimer = setTimeout(cleanup, 2700);
}

function triggerCodexLogoClickSpin(btn: HTMLElement): void {
  btn.classList.remove('is-pop', 'is-anim-hello', 'is-anim-loader');
  if (typeof btn.getAnimations === 'function') {
    btn.getAnimations().forEach((anim) => {
      if (anim.id === 'agy-cx-spin') anim.cancel();
    });
  }
  if (typeof btn.animate === 'function') {
    const anim = btn.animate(
      [
        { transform: 'rotate(0deg) scale(1)' },
        { transform: 'rotate(-165deg) scale(1.18)', offset: 0.34 },
        { transform: 'rotate(-366deg) scale(0.985)', offset: 0.78 },
        { transform: 'rotate(-360deg) scale(1)' },
      ],
      { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    anim.id = 'agy-cx-spin';
  }
  void btn.offsetWidth;
  btn.classList.add('is-pop');
}

function formatTurnElapsed(): string {
  if (!agyTurnStartedAt) return '';
  const sec = Math.max(0, Math.floor((Date.now() - agyTurnStartedAt) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getLiveTokPerSec(): number {
  if (!agyTurnStartedAt || !nativeControlState?.running) return 0;
  const elapsedSec = (Date.now() - agyTurnStartedAt) / 1000;
  if (elapsedSec < 0.8) return 0;
  const latest = document.querySelector<HTMLElement>('[data-turn-content="latest"] [data-testid="planner-response-text"]');
  const chars = Math.max(0, (latest?.textContent?.length || 0) - agyTurnStartChars);
  if (chars < 8) return 0;
  return Math.round((chars / 4) / elapsedSec);
}

function syncLiveTurnTelemetry(): void {
  const running = nativeControlState?.running === true;
  if (document.body) {
    const nextAttr = running ? 'true' : 'false';
    if (document.body.getAttribute('data-agy-running') !== nextAttr) {
      document.body.setAttribute('data-agy-running', nextAttr);
    }
  }
  if (running) {
    if (!agyTurnStartedAt) {
      agyTurnStartedAt = Date.now();
      const latest = document.querySelector<HTMLElement>('[data-turn-content="latest"] [data-testid="planner-response-text"]');
      agyTurnStartChars = latest?.textContent?.length || 0;
    }
    if (!agyTurnTickTimer) {
      agyTurnTickTimer = setInterval(() => {
        if (!nativeControlState?.running) {
          if (agyTurnTickTimer) clearInterval(agyTurnTickTimer);
          agyTurnTickTimer = undefined;
          return;
        }
        const elapsed = formatTurnElapsed();
        document.querySelectorAll<HTMLElement>('.codex-activity-timer, .agy-zc-act-timer, .agy-turn-timer').forEach((el) => {
          if (el.textContent !== elapsed) el.textContent = elapsed;
        });
        const latestTurn = document.querySelector<HTMLElement>('[data-turn-content="latest"]');
        const curChars = latestTurn?.textContent?.length || 0;
        const deltaChars = Math.max(0, curChars - agyTurnStartChars);
        const estTok = Math.max(0, Math.round(deltaChars / 4));
        const tokText = estTok >= 1000
          ? `↓ ${(estTok / 1000).toFixed(1)}k tokens`
          : estTok > 0
            ? `↓ ${estTok} tokens`
            : '';
        document.querySelectorAll<HTMLElement>('.agy-turn-tokens').forEach((el) => {
          if (el.textContent !== tokText) el.textContent = tokText;
        });
        syncZcodeContextPill();
      }, 1000);
    }
  } else {
    agyTurnStartedAt = 0;
    agyTurnStartChars = 0;
    if (agyTurnTickTimer) {
      clearInterval(agyTurnTickTimer);
      agyTurnTickTimer = undefined;
    }
  }
}

function syncCodexHeaderDiffStat(): void {
  const btn = document.getElementById('agy-cx-top-diff');
  if (!btn) return;
  let add = 0;
  let del = 0;
  document.querySelectorAll<HTMLElement>('[data-testid="diff-line-count"]').forEach((node) => {
    const txt = node.textContent || '';
    const mAdd = txt.match(/\+(\d+)/);
    const mDel = txt.match(/-(\d+)/);
    if (mAdd) add += Number(mAdd[1]) || 0;
    if (mDel) del += Number(mDel[1]) || 0;
  });
  const want = add > 0 || del > 0
    ? `${CLAUDE_ICONS.diff}<span class="agy-cx-diff-stat"><span class="agy-cx-diff-add">+${add}</span><span class="agy-cx-diff-del">-${del}</span></span>`
    : CLAUDE_ICONS.diff;
  if (btn.innerHTML !== want) btn.innerHTML = want;
}

function codexModePlaceholder(): string {
  const ru = getActiveLang() === 'ru';
  if (nativeControlState?.running) return ru ? 'Уточните задачу или добавьте инструкции в очередь…' : 'Send a follow-up or queue instructions...';
  if (agyCodexMode === 'chat') return ru ? 'Спросите что угодно' : 'Ask anything';
  return ru ? 'Поручите что угодно' : 'Do anything';
}

function setCodexWorkMode(mode: 'chat' | 'work'): void {
  agyCodexMode = mode;
  if (document.body?.getAttribute('data-codex-mode') !== mode) {
    document.body?.setAttribute('data-codex-mode', mode);
  }
  document.querySelectorAll<HTMLButtonElement>('#agy-cx-mode-switcher [data-cx-mode]').forEach((btn) => {
    const active = btn.dataset.cxMode === mode;
    if (btn.classList.contains('active') !== active) btn.classList.toggle('active', active);
  });
  const welcomeH2 = document.querySelector<HTMLElement>('#agy-codex-welcome h2');
  renderCodexWelcomeHeading(welcomeH2);
  const drawer = document.getElementById('agy-codex-bottom-drawer');
  if (drawer) drawer.style.display = mode === 'chat' ? 'none' : '';
  const inputBox = document.getElementById('antigravity.agentSidePanelInputBox');
  if (inputBox) applyThemedPlaceholder(inputBox, codexModePlaceholder());
}

function agyEsc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

let agyCodexSidebarCollapsed = false;

const SIDEBAR_RESIZE_CONFIG: Record<'codex' | 'claude' | 'zcode', { cssVar: string; defaultW: number; collapsedClass: string }> = {
  codex: { cssVar: '--agy-cx-sidebar-w', defaultW: 240, collapsedClass: 'agy-cx-sidebar-collapsed' },
  claude: { cssVar: '--agy-cl-sidebar-w', defaultW: 228, collapsedClass: 'agy-claude-sidebar-collapsed' },
  zcode: { cssVar: '--agy-zc-sidebar-w', defaultW: 248, collapsedClass: 'agy-zcode-sidebar-collapsed' },
};

function findSidebarElements(): { nav: HTMLElement | null; wrapper: HTMLElement | null } {
  const nav = document.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"]')
    || document.querySelector<HTMLElement>('aside[aria-label*="Sidebar" i], [role="navigation"][aria-label*="Sidebar" i]');
  if (!nav) return { nav: null, wrapper: null };
  const parent = nav.parentElement;
  const wrapper = parent && parent !== document.body && parent.id !== 'root' && !parent.querySelector('main')
    ? parent
    : null;
  return { nav, wrapper };
}

function clearCustomSidebarResizer(): void {
  document.getElementById('agy-sidebar-resizer')?.remove();
  for (const cfg of Object.values(SIDEBAR_RESIZE_CONFIG)) {
    document.documentElement.style.removeProperty(cfg.cssVar);
  }
  document.querySelectorAll<HTMLElement>('[data-agy-resized-width="true"]').forEach((el) => {
    el.style.removeProperty('width');
    el.removeAttribute('data-agy-resized-width');
  });
}

function applySidebarWidthValue(theme: 'codex' | 'claude' | 'zcode', widthPx: number | null): void {
  const cfg = SIDEBAR_RESIZE_CONFIG[theme];
  const { nav, wrapper } = findSidebarElements();
  if (widthPx === null) {
    document.documentElement.style.removeProperty(cfg.cssVar);
    if (nav?.hasAttribute('data-agy-resized-width')) {
      nav.style.removeProperty('width');
      nav.removeAttribute('data-agy-resized-width');
    }
    if (wrapper?.hasAttribute('data-agy-resized-width')) {
      wrapper.style.removeProperty('width');
      wrapper.removeAttribute('data-agy-resized-width');
    }
    return;
  }
  const maxW = Math.max(240, Math.min(560, Math.round((window.innerWidth || 1280) * 0.6)));
  const clamped = Math.round(Math.max(180, Math.min(maxW, widthPx)));
  document.documentElement.style.setProperty(cfg.cssVar, `${clamped}px`);
  if (nav) {
    nav.style.width = `${clamped}px`;
    nav.setAttribute('data-agy-resized-width', 'true');
  }
  if (wrapper) {
    wrapper.style.width = `${clamped}px`;
    wrapper.setAttribute('data-agy-resized-width', 'true');
  }
}

function syncCustomSidebarResizer(theme: 'codex' | 'claude' | 'zcode'): void {
  const cfg = SIDEBAR_RESIZE_CONFIG[theme];
  for (const [k, other] of Object.entries(SIDEBAR_RESIZE_CONFIG)) {
    if (k !== theme) document.documentElement.style.removeProperty(other.cssVar);
  }
  const { nav, wrapper } = findSidebarElements();
  const collapsed = !nav
    || document.body.classList.contains(cfg.collapsedClass)
    || nav.style.display === 'none';

  const storageKey = `agy_sidebar_w_${theme}`;
  if (!collapsed) {
    try {
      const savedRaw = localStorage.getItem(storageKey);
      const saved = savedRaw ? Number(savedRaw) : NaN;
      if (Number.isFinite(saved) && saved >= 180) {
        applySidebarWidthValue(theme, saved);
      } else if (!document.documentElement.style.getPropertyValue(cfg.cssVar)) {
        if (nav?.hasAttribute('data-agy-resized-width')) {
          nav.style.removeProperty('width');
          nav.removeAttribute('data-agy-resized-width');
        }
        if (wrapper?.hasAttribute('data-agy-resized-width')) {
          wrapper.style.removeProperty('width');
          wrapper.removeAttribute('data-agy-resized-width');
        }
      }
    } catch {}
  }

  let resizer = document.getElementById('agy-sidebar-resizer') as HTMLDivElement | null;
  if (!resizer) {
    resizer = document.createElement('div');
    resizer.id = 'agy-sidebar-resizer';
    resizer.setAttribute('role', 'separator');
    resizer.setAttribute('aria-orientation', 'vertical');
    resizer.setAttribute('aria-label', 'Resize sidebar');
    resizer.title = 'Перетащите для изменения ширины (двойной клик — сброс)';
    document.body.append(resizer);

    resizer.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const activeTheme: 'codex' | 'claude' | 'zcode' | null =
        document.body.classList.contains('agy-theme-codex') ? 'codex'
        : document.body.classList.contains('agy-theme-claude') ? 'claude'
        : document.body.classList.contains('agy-theme-zcode') ? 'zcode'
        : null;
      if (!activeTheme) return;
      const els = findSidebarElements();
      if (!els.nav) return;
      e.preventDefault();
      e.stopPropagation();

      const startX = e.clientX;
      const fallbackW = SIDEBAR_RESIZE_CONFIG[activeTheme].defaultW;
      const measured = els.nav.getBoundingClientRect().width;
      const startW = measured >= 120 ? measured : (parseFloat(els.nav.style.width) || fallbackW);
      let latestW = startW;

      resizer!.setAttribute('data-dragging', 'true');
      document.body.style.cursor = 'col-resize';

      const onMove = (mv: MouseEvent) => {
        latestW = Math.round(startW + (mv.clientX - startX));
        applySidebarWidthValue(activeTheme, latestW);
        const r = els.nav!.getBoundingClientRect();
        const edge = r.right > 0 ? r.right : (activeTheme === 'codex' ? 52 + latestW : latestW);
        resizer!.style.left = `${Math.round(edge - 4)}px`;
        if (activeTheme === 'claude') {
          document.body.style.setProperty('--agy-sidebar-edge', `${Math.max(142, Math.round(edge))}px`);
        } else if (activeTheme === 'codex') {
          document.documentElement.style.setProperty('--agy-sidebar-edge', `${Math.round(edge)}px`);
        }
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        resizer?.removeAttribute('data-dragging');
        document.body.style.removeProperty('cursor');
        const maxW = Math.max(240, Math.min(560, Math.round((window.innerWidth || 1280) * 0.6)));
        const finalW = Math.round(Math.max(180, Math.min(maxW, latestW)));
        try { localStorage.setItem(`agy_sidebar_w_${activeTheme}`, String(finalW)); } catch {}
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    resizer.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const activeTheme: 'codex' | 'claude' | 'zcode' | null =
        document.body.classList.contains('agy-theme-codex') ? 'codex'
        : document.body.classList.contains('agy-theme-claude') ? 'claude'
        : document.body.classList.contains('agy-theme-zcode') ? 'zcode'
        : null;
      if (!activeTheme) return;
      try { localStorage.removeItem(`agy_sidebar_w_${activeTheme}`); } catch {}
      applySidebarWidthValue(activeTheme, null);
      syncCustomSidebarResizer(activeTheme);
    });
  }

  if (collapsed || !nav) {
    resizer.style.display = 'none';
    return;
  }
  const rect = nav.getBoundingClientRect();
  const fallbackRight = (theme === 'codex' ? 52 : 0) + (parseFloat(document.documentElement.style.getPropertyValue(cfg.cssVar)) || cfg.defaultW);
  const edge = rect.right > 20 ? rect.right : fallbackRight;
  resizer.style.display = '';
  resizer.style.left = `${Math.round(edge - 4)}px`;
  if (theme === 'codex') {
    document.documentElement.style.setProperty('--agy-sidebar-edge', `${Math.round(edge)}px`);
  } else if (theme === 'claude') {
    document.body.style.setProperty('--agy-sidebar-edge', `${Math.max(142, Math.round(edge))}px`);
  }
}

function morphToCodexDesktop(): void {
  if (isAuthOrOnboardingScreen()) { suspendCustomUiForAuthScreen(); return; }
  if (!document.documentElement.classList.contains('agy-theme-codex')) {
    document.documentElement.classList.add('agy-theme-codex');
  }
  if (!document.body.classList.contains('agy-theme-codex')) {
    document.body.classList.add('agy-theme-codex');
  }
  setCodexPreset(agyCodexPreset);
  if (document.body.getAttribute('data-codex-mode') !== agyCodexMode) {
    document.body.setAttribute('data-codex-mode', agyCodexMode);
  }
  ensureSharedUiStyles();

  // 1. Full-width 36px Top Window Bar (clean #191919 chrome)
  let topbar = document.getElementById('agy-codex-topbar');
  if (!topbar) {
    topbar = document.createElement('div');
    topbar.id = 'agy-codex-topbar';
    topbar.innerHTML = `
      <div class="agy-cx-top-left">
        <button type="button" class="agy-cx-icon-btn" id="agy-cx-top-sidebar" title="Toggle Sidebar">${CLAUDE_ICONS.cxSidebar}</button>
        <button type="button" class="agy-cx-icon-btn" id="agy-cx-top-back" title="Back">${CLAUDE_ICONS.cxChevLeft}</button>
        <button type="button" class="agy-cx-icon-btn" id="agy-cx-top-fwd" title="Forward">${CLAUDE_ICONS.cxChevRight}</button>
      </div>
      <div class="agy-cx-top-right">
        <div class="agy-cx-win-ctrls">
          <button type="button" class="agy-cx-win-btn" aria-label="Minimize" data-agy-window-action="minimize"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M1.5 6h9"/></svg></button>
          <button type="button" class="agy-cx-win-btn" aria-label="Maximize or restore" data-agy-window-action="maximize"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.1"><rect x="2" y="2" width="8" height="8" rx="0.5"/></svg></button>
          <button type="button" class="agy-cx-win-btn" aria-label="Close window" data-agy-window-action="close"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><path d="m2.5 2.5 7 7m0-7-7 7"/></svg></button>
        </div>
      </div>
    `;
    document.body.prepend(topbar);
    topbar.querySelector('#agy-cx-top-sidebar')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      agyCodexSidebarCollapsed = !agyCodexSidebarCollapsed;
      document.body.classList.toggle('agy-cx-sidebar-collapsed', agyCodexSidebarCollapsed);
      const btn = topbar!.querySelector<HTMLButtonElement>('#agy-cx-top-sidebar');
      btn?.setAttribute('aria-expanded', agyCodexSidebarCollapsed ? 'false' : 'true');
      const navEl = document.querySelector<HTMLElement>('div[role="navigation"][aria-label="Sidebar"]');
      const w = agyCodexSidebarCollapsed ? 0 : Math.max(200, Math.round(navEl?.getBoundingClientRect().width || 236));
      document.documentElement.style.setProperty('--agy-sidebar-edge', `${w}px`);
    });
    topbar.querySelector('#agy-cx-top-back')?.addEventListener('click', () => window.history.back());
    topbar.querySelector('#agy-cx-top-fwd')?.addEventListener('click', () => window.history.forward());
  }

  // 1b. Main Pane Floating Header ([ Chat | Work ] + Switch to Plus + Worktree/Popout)
  const mainPane = document.querySelector<HTMLElement>('main');
  if (mainPane) {
    let mainHeader = document.getElementById('agy-codex-main-header');
    if (!mainHeader) {
      mainHeader = document.createElement('div');
      mainHeader.id = 'agy-codex-main-header';
      mainHeader.innerHTML = `
        <div class="agy-cx-main-center">
          <div id="agy-cx-mode-switcher" role="tablist" aria-label="Codex Mode">
            <button type="button" class="agy-cx-mode-btn ${agyCodexMode === 'chat' ? 'active' : ''}" data-cx-mode="chat" role="tab">Chat</button>
            <button type="button" class="agy-cx-mode-btn ${agyCodexMode === 'work' ? 'active' : ''}" data-cx-mode="work" role="tab">Work</button>
          </div>
        </div>
        <div class="agy-cx-main-right">
          <button type="button" class="agy-cx-pill" id="agy-cx-top-worktree" title="Worktree &amp; Environment">${CLAUDE_ICONS.cxBranch}</button>
          <button type="button" class="agy-cx-pill chip" id="agy-cx-top-diff" title="Inspect Diff">${CLAUDE_ICONS.diff}</button>
          <button type="button" class="agy-cx-pill" id="agy-top-term-btn" title="Terminal">${CLAUDE_ICONS.cxTerminal}</button>
        </div>
      `;
      mainPane.prepend(mainHeader);
      mainHeader.querySelectorAll<HTMLButtonElement>('#agy-cx-mode-switcher [data-cx-mode]').forEach((btn) => {
        btn.addEventListener('click', () => setCodexWorkMode(btn.dataset.cxMode === 'chat' ? 'chat' : 'work'));
      });
      mainHeader.querySelector('#agy-cx-top-worktree')?.addEventListener('click', () => openProjectModal('codex', 'worktree'));
      mainHeader.querySelector('#agy-cx-top-diff')?.addEventListener('click', () => openProjectModal('codex', 'worktree'));
    } else if (mainHeader.parentElement !== mainPane) {
      mainPane.prepend(mainHeader);
    }
    // Hide Antigravity's floating vertical step-dots rail on the edge of conversation-view / mainPane in Codex
    const convView = mainPane.querySelector<HTMLElement>('[data-testid="conversation-view"]') || mainPane;
    convView.querySelectorAll<HTMLElement>('div, nav, aside').forEach((container) => {
      if (container === convView || container === mainPane) return;
      if (container.id?.startsWith('agy-') || container.id === 'antigravity.agentSidePanelInputBox') return;
      const tid = container.getAttribute('data-testid') || '';
      if (/^(?:autoscroll-viewport|conversation-view|user-input-step|agent-input-box|planner-response-text|assistant-message|turn-content|worked-for|tool-group)/.test(tid)) return;
      if (container.querySelector('[data-testid="autoscroll-viewport"], #antigravity\\.agentSidePanelInputBox, [data-testid="user-input-step"], [data-testid="planner-response-text"], [data-testid="project-header"]')) return;
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.width <= 72 && rect.height >= 40) {
        const items = Array.from(container.querySelectorAll<HTMLElement>('button, [role="button"], span, div'));
        const allSmallDots = items.length >= 4 && items.every((it) => {
          const r = it.getBoundingClientRect();
          return (r.width === 0 && r.height === 0) || (r.width <= 28 && r.height <= 28);
        });
        if (allSmallDots && !container.hasAttribute('data-agy-cx-hide-dots')) {
          container.setAttribute('data-agy-cx-hide-dots', 'true');
        }
      }
    });
  }

  // 2. Left Navigation Rail (52px, #181818 with 1px divider, working Codex nav icons + More popover + avatar)
  let rail = document.getElementById('agy-codex-nav-rail');
  if (!rail) {
    rail = document.createElement('aside');
    rail.id = 'agy-codex-nav-rail';
    rail.setAttribute('aria-label', 'Codex Navigation Rail');
    const booksIcon = CODEX_OFFICIAL_ICONS.books20;
    rail.innerHTML = `
      <div class="agy-cx-rail-group">
        <button type="button" class="agy-cx-rail-btn active" id="agy-cx-rail-home" title="Новый чат">${CODEX_OFFICIAL_ICONS.homeFill20}</button>
        <button type="button" class="agy-cx-rail-btn" id="agy-cx-rail-auto" title="Автоматизации и расписание">${CODEX_OFFICIAL_ICONS.calendar20}</button>
        <button type="button" class="agy-cx-rail-btn" id="agy-cx-rail-history" title="История и библиотека">${booksIcon}</button>
        <button type="button" class="agy-cx-rail-btn" id="agy-cx-rail-mcp" title="Плагины и MCP">${CODEX_OFFICIAL_ICONS.plugin20}</button>
        <button type="button" class="agy-cx-rail-btn" id="agy-cx-rail-more" title="Ещё">${CODEX_OFFICIAL_ICONS.more20}</button>
      </div>
      <div class="agy-cx-rail-group">
        <div id="agy-cx-update-wrap" data-visible="false">
          <button type="button" id="agy-cx-update-btn" aria-label="Update available">
            <span class="agy-cx-update-circle">${CODEX_OFFICIAL_ICONS.download16}</span>
          </button>
          <span class="agy-cx-update-pill">Update available</span>
        </div>
        <button type="button" id="agy-cx-usage-btn" aria-label="Usage &amp; limits" aria-expanded="false">${renderCodexUsageGaugeMarkup(100, 100)}</button>
        <button type="button" class="agy-cx-avatar-btn" id="agy-cx-rail-profile" title="Профиль и настройки">AG</button>
      </div>
    `;
    document.body.prepend(rail);
    const setRailActive = (id: string) => {
      rail?.querySelectorAll('.agy-cx-rail-btn').forEach((b) => b.classList.toggle('active', b.id === id));
    };
    rail.querySelector('#agy-cx-update-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const nativeUpdate = findNativeAntigravityUpdateButton();
      if (nativeUpdate) nativeUpdate.click();
    });
    rail.querySelector('#agy-cx-usage-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      void toggleCodexUsagePopover(e.currentTarget as HTMLButtonElement);
    });
    rail.querySelector('#agy-cx-rail-home')?.addEventListener('click', () => { setRailActive('agy-cx-rail-home'); handleNewConversation(); });
    rail.querySelector('#agy-cx-rail-auto')?.addEventListener('click', () => {
      setRailActive('agy-cx-rail-auto');
      document.querySelector<HTMLElement>('[data-testid="automations-button"]')?.click();
    });
    rail.querySelector('#agy-cx-rail-history')?.addEventListener('click', () => {
      setRailActive('agy-cx-rail-history');
      document.querySelector<HTMLElement>('[data-testid="history-button"]')?.click();
    });
    rail.querySelector('#agy-cx-rail-mcp')?.addEventListener('click', (e) => {
      setRailActive('agy-cx-rail-mcp');
      void openMcpConnectorsPopover(e.currentTarget as HTMLElement);
    });
    rail.querySelector('#agy-cx-rail-more')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const existingMore = document.getElementById('agy-cx-more-menu');
      if (existingMore) { existingMore.remove(); return; }
      const btn = e.currentTarget as HTMLElement;
      const rect = btn.getBoundingClientRect();
      const menu = document.createElement('div');
      menu.id = 'agy-cx-more-menu';
      menu.style.top = `${Math.max(44, Math.min(window.innerHeight - 200, rect.top - 4))}px`;
      menu.innerHTML = `
        <button type="button" class="agy-cx-more-item" data-more="projects">${CODEX_OFFICIAL_ICONS.folder16}<span>Проекты</span></button>
        <button type="button" class="agy-cx-more-item" data-more="review">${CODEX_OFFICIAL_ICONS.branch16}<span>Проверка кода</span></button>
        <button type="button" class="agy-cx-more-item" data-more="quotas">${CODEX_OFFICIAL_ICONS.bell20}<span>Квоты и лимиты</span></button>
        <button type="button" class="agy-cx-more-item" data-more="settings">${CODEX_OFFICIAL_ICONS.settings16}<span>Настройки и UI Studio</span></button>
      `;
      document.body.appendChild(menu);
      menu.querySelector('[data-more="projects"]')?.addEventListener('click', () => { menu.remove(); launchCodexCreateProject(); });
      menu.querySelector('[data-more="review"]')?.addEventListener('click', () => {
        menu.remove();
        const ov = document.querySelector<HTMLElement>('[data-testid="toggle-overview-panel"]');
        if (ov) ov.click(); else openProjectModal('codex', 'worktree');
      });
      menu.querySelector('[data-more="quotas"]')?.addEventListener('click', () => { menu.remove(); openInsightsFn?.('quotas'); });
      menu.querySelector('[data-more="settings"]')?.addEventListener('click', () => {
        menu.remove();
        document.querySelector<HTMLElement>('[data-testid="settings-button"]')?.click();
      });
      const closeMore = (ev: Event) => {
        if (!menu.isConnected || (ev instanceof KeyboardEvent && ev.key === 'Escape') ||
          (ev instanceof MouseEvent && !menu.contains(ev.target as Node) && !(ev.target as Element)?.closest('#agy-cx-rail-more'))) {
          menu.remove();
          document.removeEventListener('click', closeMore);
          document.removeEventListener('keydown', closeMore);
        }
      };
      document.addEventListener('click', closeMore);
      document.addEventListener('keydown', closeMore);
    });
    rail.querySelector('#agy-cx-rail-profile')?.addEventListener('click', (e) => { e.stopPropagation(); toggleCodexProfileMenu(); });
  }

  // 3. Sidebar Brand Header & Native Project/Conversation Lists
  const realNav = document.querySelector<HTMLElement>('div[role="navigation"][aria-label="Sidebar"]');
  if (document.body.classList.contains('agy-cx-sidebar-collapsed') !== agyCodexSidebarCollapsed) {
    document.body.classList.toggle('agy-cx-sidebar-collapsed', agyCodexSidebarCollapsed);
  }
  const topToggleBtn = document.getElementById('agy-cx-top-sidebar');
  topToggleBtn?.setAttribute('aria-expanded', agyCodexSidebarCollapsed ? 'false' : 'true');
  if (realNav) {
    const collapsed = agyCodexSidebarCollapsed;
    if (codexFooterNav !== realNav && typeof ResizeObserver !== 'undefined') {
      codexFooterObserver?.disconnect();
      codexFooterNav = realNav;
      codexFooterObserver = new ResizeObserver(() => {
        if (!agyCodexSidebarCollapsed) document.documentElement.style.setProperty('--agy-sidebar-edge', Math.round(realNav.getBoundingClientRect().right) + 'px');
      });
      codexFooterObserver.observe(realNav);
    }
    const navW = collapsed ? 0 : Math.round(realNav.getBoundingClientRect().width || 236);
    document.documentElement.style.setProperty('--agy-sidebar-edge', `${navW}px`);

    // Ensure ONLY ONE scroll container in Codex sidebar renders a scrollbar without blocking Virtuoso
    const sbScrollers = Array.from(realNav.querySelectorAll<HTMLElement>('[data-virtuoso-scroller], [data-sidebar-scroll-container], .overflow-y-auto'));
    const primaryScroller = realNav.querySelector<HTMLElement>('[data-virtuoso-scroller]')
      || realNav.querySelector<HTMLElement>('[data-sidebar-scroll-container]')
      || sbScrollers.find((s) => s.scrollHeight > s.clientHeight + 2)
      || sbScrollers[0]
      || null;
    for (const s of sbScrollers) {
      if (s === primaryScroller) {
        if (s.getAttribute('data-agy-cx-sb-scroll') !== 'true') s.setAttribute('data-agy-cx-sb-scroll', 'true');
        s.removeAttribute('data-agy-cx-sb-noscroll');
      } else if (primaryScroller && s.contains(primaryScroller)) {
        // Ancestor wrapper of Virtuoso scroller must not be forced overflow-y:hidden
        s.removeAttribute('data-agy-cx-sb-scroll');
        s.removeAttribute('data-agy-cx-sb-noscroll');
      } else {
        s.removeAttribute('data-agy-cx-sb-scroll');
        if (s.getAttribute('data-agy-cx-sb-noscroll') !== 'true') s.setAttribute('data-agy-cx-sb-noscroll', 'true');
      }
    }

    let brand = realNav.querySelector('#agy-codex-sidebar-brand');
    if (!brand) {
      brand = document.createElement('div');
      brand.id = 'agy-codex-sidebar-brand';
      brand.innerHTML = `
        <button type="button" class="agy-cx-brand-left" id="agy-cx-brand-menu"><span>Codex</span>${CLAUDE_ICONS.cxChevDown}</button>
        <div class="agy-cx-brand-actions">
          <button type="button" class="agy-cx-icon-btn" id="agy-cx-bell-btn" title="Activity &amp; Quotas">${CLAUDE_ICONS.cxBell}</button>
          <button type="button" class="agy-cx-icon-btn" id="agy-cx-search-btn" title="Search chats">${CLAUDE_ICONS.cxSearch}</button>
        </div>
      `;
      realNav.prepend(brand);
      brand.querySelector('#agy-cx-brand-menu')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openUiSwitcherMenu(e.currentTarget as HTMLElement);
      });
      brand.querySelector('#agy-cx-bell-btn')?.addEventListener('click', () => openInsightsFn?.('quotas'));
      brand.querySelector('#agy-cx-search-btn')?.addEventListener('click', () => {
        let wrap = document.getElementById('agy-codex-search-wrap');
        if (wrap) {
          wrap.remove();
          document.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]').forEach(r => { r.style.display = ''; });
          return;
        }
        wrap = document.createElement('div');
        wrap.id = 'agy-codex-search-wrap';
        wrap.style.padding = '4px 10px 6px';
        wrap.innerHTML = `<input type="search" id="agy-cx-filter-input" class="agy-pm-input" placeholder="Search conversations…">`;
        brand!.after(wrap);
        const inp = wrap.querySelector<HTMLInputElement>('#agy-cx-filter-input')!;
        inp.focus();
        inp.addEventListener('input', () => {
          const q = inp.value.trim().toLowerCase();
          document.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]').forEach(r => {
            const match = !q || (r.textContent || '').toLowerCase().includes(q);
            r.style.display = match ? '' : 'none';
          });
        });
      });
    }

    const newConvBtn = realNav.querySelector<HTMLElement>('[data-testid="new-conversation-button"]');
    if (newConvBtn && !newConvBtn.querySelector('.agy-cx-newconv-icon')) {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'agy-cx-newconv-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.innerHTML = CLAUDE_ICONS.cxNewChat;
      newConvBtn.prepend(iconSpan);
    }

    // Official Codex Sidebar Navigation ("Пространство", "Проверка кода", "Плагины", "Ещё")
    const CODEX_SIDEBAR_PREFS_KEY = 'agy_codex_sidebar_nav_v1';
    const readCodexSidebarPrefs = (): { library: boolean; review: boolean; plugins: boolean } => {
      try {
        const parsed = JSON.parse(localStorage.getItem(CODEX_SIDEBAR_PREFS_KEY) || '{}');
        return {
          library: parsed.library !== false,
          review: parsed.review !== false,
          plugins: parsed.plugins !== false,
        };
      } catch {
        return { library: true, review: true, plugins: true };
      }
    };
    const saveCodexSidebarPrefs = (prefs: { library: boolean; review: boolean; plugins: boolean }) => {
      try { localStorage.setItem(CODEX_SIDEBAR_PREFS_KEY, JSON.stringify(prefs)); } catch {}
    };
    const CODEX_MORE_GRID_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><circle cx="5.2" cy="5.2" r="1.9"/><circle cx="10.8" cy="5.2" r="1.9"/><circle cx="5.2" cy="10.8" r="1.9"/><circle cx="10.8" cy="10.8" r="1.9"/></svg>';
    const CODEX_SCHEDULED_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="3.2" width="11.6" height="10.6" rx="2.4"/><path d="M5.2 1.8v2.6M10.8 1.8v2.6M5.7 9.1l1.6 1.6 3.1-3.2"/></svg>';
    const CODEX_SLIDERS_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"><path d="M2.4 5h4.2M10.2 5h3.4M2.4 11h3.4M9.4 11h4.2"/><circle cx="8.4" cy="5" r="1.7"/><circle cx="7.6" cy="11" r="1.7"/></svg>';

    let cxNav = realNav.querySelector<HTMLElement>('#agy-codex-sidebar-nav');
    if (!cxNav) {
      cxNav = document.createElement('div');
      cxNav.id = 'agy-codex-sidebar-nav';
      cxNav.innerHTML = `
        <button type="button" class="agy-cx-sidebar-nav-btn" data-cx-nav="library"><span class="agy-cx-snav-ico">${CODEX_OFFICIAL_ICONS.books16}</span><span>Пространство</span></button>
        <button type="button" class="agy-cx-sidebar-nav-btn" data-cx-nav="review"><span class="agy-cx-snav-ico">${CODEX_OFFICIAL_ICONS.branch16}</span><span>Проверка кода</span></button>
        <button type="button" class="agy-cx-sidebar-nav-btn" data-cx-nav="plugins"><span class="agy-cx-snav-ico">${CODEX_OFFICIAL_ICONS.plugin16}</span><span>Плагины</span></button>
        <button type="button" class="agy-cx-sidebar-nav-btn" data-cx-nav="more" id="agy-cx-sidebar-more-btn"><span class="agy-cx-snav-ico">${CODEX_MORE_GRID_ICON}</span><span>Ещё</span></button>
      `;
      const navGroupHost = realNav.querySelector<HTMLElement>('[data-testid="sidebar-navigation-items"]');
      const scrollHost = realNav.querySelector<HTMLElement>('[data-sidebar-scroll-container]');
      if (navGroupHost && navGroupHost.parentElement) {
        navGroupHost.after(cxNav);
      } else if (scrollHost && scrollHost.parentElement) {
        scrollHost.parentElement.insertBefore(cxNav, scrollHost);
      } else if (brand) {
        brand.after(cxNav);
      }

      const syncNavVisibility = () => {
        const p = readCodexSidebarPrefs();
        cxNav?.querySelector<HTMLElement>('[data-cx-nav="library"]')?.toggleAttribute('hidden', !p.library);
        cxNav?.querySelector<HTMLElement>('[data-cx-nav="review"]')?.toggleAttribute('hidden', !p.review);
        cxNav?.querySelector<HTMLElement>('[data-cx-nav="plugins"]')?.toggleAttribute('hidden', !p.plugins);
      };
      syncNavVisibility();

      cxNav.querySelector('[data-cx-nav="library"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const nativeCust = document.querySelector<HTMLElement>(
          'a[href="/customizations"], a[href*="/customizations"], [data-testid="customizations-button"], [data-testid="sidebar-customizations-button"]',
        );
        if (nativeCust) nativeCust.click();
        else document.querySelector<HTMLElement>('[data-testid="settings-button"]')?.click();
      });

      cxNav.querySelector('[data-cx-nav="review"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const reviewBtn = document.querySelector<HTMLElement>(
          '[data-testid="toggle-overview-panel"], button[aria-label*="Review" i], button[aria-label*="Changes" i], button[aria-label*="Diff" i]',
        );
        if (reviewBtn) reviewBtn.click();
        else openProjectModal('codex', 'worktree');
      });

      cxNav.querySelector('[data-cx-nav="plugins"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const nativePlugins = document.querySelector<HTMLElement>(
          'a[href="/plugins"], a[href*="/plugins"], [data-testid="plugins-button"], [data-testid="sidebar-plugins-button"]',
        );
        if (nativePlugins) nativePlugins.click();
        else void openCodexPluginsDropdown(e.currentTarget as HTMLElement);
      });

      cxNav.querySelector('#agy-cx-sidebar-more-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const btn = e.currentTarget as HTMLButtonElement;
        const existing = document.getElementById('agy-cx-sidebar-more-pop');
        if (existing) {
          existing.remove();
          btn.classList.remove('active');
          return;
        }
        btn.classList.add('active');
        const rect = btn.getBoundingClientRect();
        const pop = document.createElement('div');
        pop.id = 'agy-cx-sidebar-more-pop';
        pop.style.left = `${Math.min(window.innerWidth - 252, Math.round(rect.right + 10))}px`;
        pop.style.top = `${Math.max(44, Math.min(window.innerHeight - 130, Math.round(rect.top - 10)))}px`;

        const renderMainView = () => {
          pop.innerHTML = `
            <button type="button" class="agy-cx-smore-item" data-smore="scheduled"><span class="agy-cx-snav-ico">${CODEX_SCHEDULED_ICON}</span><span>Запланировано</span></button>
            <div class="agy-cx-smore-sep"></div>
            <button type="button" class="agy-cx-smore-item" data-smore="customize"><span class="agy-cx-snav-ico">${CODEX_SLIDERS_ICON}</span><span>Настроить боковую панель</span></button>
          `;
          pop.querySelector('[data-smore="scheduled"]')?.addEventListener('click', (ev) => {
            ev.stopPropagation();
            closeMorePop();
            const autoBtn = document.querySelector<HTMLElement>('[data-testid="automations-button"], a[href="/automations"]');
            if (autoBtn) autoBtn.click();
            else openInsightsFn?.('history');
          });
          pop.querySelector('[data-smore="customize"]')?.addEventListener('click', (ev) => {
            ev.stopPropagation();
            renderCustomizeView();
          });
        };

        const renderCustomizeView = () => {
          const prefs = readCodexSidebarPrefs();
          pop.innerHTML = `
            <div class="agy-cx-smore-hdr">Настроить боковую панель</div>
            <label class="agy-cx-smore-toggle"><input type="checkbox" data-pref="library" ${prefs.library ? 'checked' : ''}><span>Пространство</span></label>
            <label class="agy-cx-smore-toggle"><input type="checkbox" data-pref="review" ${prefs.review ? 'checked' : ''}><span>Проверка кода</span></label>
            <label class="agy-cx-smore-toggle"><input type="checkbox" data-pref="plugins" ${prefs.plugins ? 'checked' : ''}><span>Плагины</span></label>
            <div class="agy-cx-smore-sep"></div>
            <button type="button" class="agy-cx-smore-item" data-smore="studio"><span class="agy-cx-snav-ico">${CODEX_OFFICIAL_ICONS.settings16}</span><span>Открыть UI Studio</span></button>
          `;
          pop.querySelectorAll<HTMLInputElement>('input[data-pref]').forEach((chk) => {
            chk.addEventListener('change', () => {
              const cur = readCodexSidebarPrefs();
              const k = chk.getAttribute('data-pref') as 'library' | 'review' | 'plugins';
              cur[k] = chk.checked;
              saveCodexSidebarPrefs(cur);
              syncNavVisibility();
            });
          });
          pop.querySelector('[data-smore="studio"]')?.addEventListener('click', (ev) => {
            ev.stopPropagation();
            closeMorePop();
            document.querySelector<HTMLElement>('[data-testid="settings-button"]')?.click();
            setTimeout(() => document.getElementById('agy-tab-ui-plus')?.click(), 180);
          });
        };

        const closeMorePop = () => {
          pop.remove();
          btn.classList.remove('active');
          document.removeEventListener('mousedown', onDocDown);
          document.removeEventListener('keydown', onKeyDown);
        };
        const onDocDown = (ev: MouseEvent) => {
          if (!pop.isConnected) { closeMorePop(); return; }
          if (!pop.contains(ev.target as Node) && !(ev.target as Element)?.closest('#agy-cx-sidebar-more-btn')) {
            closeMorePop();
          }
        };
        const onKeyDown = (ev: KeyboardEvent) => {
          if (ev.key === 'Escape') closeMorePop();
        };

        renderMainView();
        document.body.appendChild(pop);
        setTimeout(() => {
          document.addEventListener('mousedown', onDocDown);
          document.addEventListener('keydown', onKeyDown);
        }, 0);
      });
    }

    const firstProj = realNav.querySelector<HTMLElement>('[data-testid="project-header"]');
    if (firstProj && !document.getElementById('agy-cx-projects-label')) {
      const secLabel = document.createElement('div');
      secLabel.id = 'agy-cx-projects-label';
      secLabel.className = 'agy-cx-sidebar-section-label';
      secLabel.innerHTML = `<span>${agyEsc(t('projects'))}</span><button type="button" class="agy-cx-sec-add-btn" id="agy-cx-add-proj-btn" title="New Project / Clone">${CLAUDE_ICONS.folderPlus}</button>`;
      // Place "Projects" directly above the scrollable project list (outside Virtuoso rows & horizontal flex wrappers)
      const scrollContainer = realNav.querySelector<HTMLElement>('[data-sidebar-scroll-container]');
      if (scrollContainer && scrollContainer.parentElement) {
        scrollContainer.parentElement.insertBefore(secLabel, scrollContainer);
      } else {
        let anchorRow: HTMLElement = firstProj;
        while (anchorRow.parentElement && anchorRow.parentElement !== realNav) {
          const p = anchorRow.parentElement;
          const cs = getComputedStyle(p);
          const isHorizFlex = (cs.display === 'flex' || cs.display === 'inline-flex')
            && (cs.flexDirection === 'row' || cs.flexDirection === 'row-reverse');
          if (isHorizFlex) anchorRow = p;
          else break;
        }
        anchorRow.parentElement?.insertBefore(secLabel, anchorRow);
      }
      secLabel.querySelector('#agy-cx-add-proj-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        launchCodexCreateProject();
      });
    }

    realNav.querySelectorAll<HTMLElement>('[data-testid="project-header"]').forEach((hdr) => {
      if (!hdr.querySelector('.agy-cx-proj-icon')) {
        const iconEl = document.createElement('span');
        iconEl.className = 'agy-cx-proj-icon';
        iconEl.setAttribute('aria-hidden', 'true');
        iconEl.innerHTML = CLAUDE_ICONS.cxFolder;
        hdr.prepend(iconEl);
      }
    });
  }

  // 4. Composer, Footer, Bottom Drawer, Topbar Title & Welcome
  const inputBox = document.getElementById('antigravity.agentSidePanelInputBox');
  if (inputBox) {
    const curWs = collectWorkspacePaths()[0]?.name || 'Choose project';
    const folderNameEl = document.getElementById('agy-project-folder-name');
    if (folderNameEl && folderNameEl.textContent !== curWs) folderNameEl.textContent = curWs;

    syncNativeErrorCards();
  const isNonChatRoute = /^\/(?:settings|automations|customizations|sidecars)/i.test(location.pathname);
    const hasMessages = nativeControlState?.existingConversation === true || Array.from(document.querySelectorAll(
      '[data-testid="virtuoso-item-list"] > *, [class*="chat-scroll"] > *, [data-message-id]',
    )).some(el => !el.closest('[role="navigation"]'));
    if (document.body.classList.contains('agy-cx-empty-chat') !== !hasMessages) {
      document.body.classList.toggle('agy-cx-empty-chat', !hasMessages);
    }
    if (!isNonChatRoute && !hasMessages && !isOrchestratorOrSwarmViewActive()) {
      let welcome = document.getElementById('agy-codex-welcome');
      if (!welcome) {
        welcome = document.createElement('div');
        welcome.id = 'agy-codex-welcome';
        welcome.innerHTML = `<button type="button" id="agy-cx-blossom-btn" title="Codex">${CODEX_HERO_LOGO_SVG}</button><h2></h2>`;
        inputBox.parentElement?.insertBefore(welcome, inputBox);
        const blossomBtn = welcome.querySelector<HTMLButtonElement>('#agy-cx-blossom-btn');
        blossomBtn?.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          triggerCodexLogoHoverAnimation(blossomBtn);
        });
        blossomBtn?.addEventListener('click', (e) => {
          const btn = e.currentTarget as HTMLButtonElement;
          triggerCodexLogoClickSpin(btn);
          agyCodexHeroUserShuffled = true;
          if (agyCodexMode === 'work') {
            resolveCodexWelcomeSpec({ forceShuffle: true });
          } else {
            setCodexWorkMode('work');
            resolveCodexWelcomeSpec({ forceShuffle: true });
          }
          renderCodexWelcomeHeading(welcome?.querySelector('h2') ?? null);
        });
        welcome.addEventListener('click', (e) => {
          const projBtn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('#agy-cx-hero-project-btn');
          if (!projBtn) return;
          e.stopPropagation();
          openCodexProjectsDropdown(projBtn);
        });
      }
      renderCodexWelcomeHeading(welcome.querySelector('h2'));

      // Codex New Chat attached top bar ("Этот компьютер" + "Выбрать проект", Photo 14)
      let ncBar = document.getElementById('agy-codex-newchat-bar');
      const hasSelectedWs = curWs && curWs !== 'Choose project' && curWs !== t('chooseProject');
      if (!ncBar) {
        ncBar = document.createElement('div');
        ncBar.id = 'agy-codex-newchat-bar';
        ncBar.innerHTML = `
          <button type="button" class="agy-cx-nc-item" id="agy-cx-nc-host">${CODEX_OFFICIAL_ICONS.laptop16}<span>${agyEsc(t('thisComputer'))}</span></button>
          <button type="button" class="agy-cx-nc-item" id="agy-cx-nc-project" data-muted="${!hasSelectedWs}">${CODEX_OFFICIAL_ICONS.folder16}<span id="agy-cx-nc-project-label">${agyEsc(hasSelectedWs ? curWs : t('chooseProject'))}</span></button>
        `;
        inputBox.before(ncBar);
        ncBar.querySelector('#agy-cx-nc-host')?.addEventListener('click', (e) => {
          e.stopPropagation();
          document.querySelector<HTMLButtonElement>('button[aria-label="Select Environment"]')?.click();
        });
        ncBar.querySelector('#agy-cx-nc-project')?.addEventListener('click', (e) => {
          e.stopPropagation();
          openCodexProjectsDropdown(e.currentTarget as HTMLElement);
        });
      } else {
        if (ncBar.nextElementSibling !== inputBox) inputBox.before(ncBar);
        const hostSpan = ncBar.querySelector<HTMLElement>('#agy-cx-nc-host span');
        if (hostSpan && hostSpan.textContent !== t('thisComputer')) hostSpan.textContent = t('thisComputer');
        const projBtn = ncBar.querySelector<HTMLElement>('#agy-cx-nc-project');
        const projSpan = ncBar.querySelector<HTMLElement>('#agy-cx-nc-project-label');
        const wantLbl = hasSelectedWs ? curWs : t('chooseProject');
        if (projSpan && projSpan.textContent !== wantLbl) projSpan.textContent = wantLbl;
        projBtn?.setAttribute('data-muted', String(!hasSelectedWs));
      }
    } else {
      const existingWelcome = document.getElementById('agy-codex-welcome');
      if (existingWelcome) {
        existingWelcome.remove();
        agyCodexHeroPrompt = null;
        agyCodexHeroUserShuffled = false;
      }
      document.getElementById('agy-codex-newchat-bar')?.remove();
    }

    let footer = document.getElementById('agy-codex-composer-footer');
    if (!footer) {
      footer = document.createElement('div');
      footer.id = 'agy-codex-composer-footer';
      footer.setAttribute('role', 'group');
      footer.setAttribute('aria-label', 'Codex composer controls');
      footer.innerHTML = `
        <div class="agy-cx-footer-group">
          <button type="button" class="agy-cx-pill" id="agy-btn-attach" title="Attach files or MCP context">${CLAUDE_ICONS.cxPlus}</button>
          <button type="button" class="agy-cx-pill" id="agy-pill-permissions" hidden>Full access</button>
        </div>
        <div class="agy-cx-footer-group">
          <div class="agy-cx-model-group">
            <button type="button" class="agy-cx-pill" id="agy-pill-model">Select model</button>
            <button type="button" class="agy-cx-pill" id="agy-pill-effort">Medium</button>
          </div>
          <button type="button" class="agy-cx-send-btn" id="agy-cx-send-btn" title="Send (Enter)">${CLAUDE_ICONS.cxArrowUp}</button>
        </div>
      `;
      inputBox.after(footer);
      footer.querySelector('#agy-cx-send-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const activeWs = collectWorkspacePaths()[0];
        if (agyCodexHeroPrompt?.isProjectPrompt && agyCodexHeroPrompt.projectName && agyCodexHeroPrompt.projectPath) {
          rememberRecentCodexProject({ name: agyCodexHeroPrompt.projectName, path: agyCodexHeroPrompt.projectPath });
        } else if (activeWs) {
          rememberRecentCodexProject(activeWs);
        }
        const trigger = inputBox.querySelector<HTMLButtonElement>('button[data-tooltip-id="input-send-button-cancel-tooltip"], button[data-tooltip-id="input-send-button-send-tooltip"]');
        if (trigger) trigger.click();
        else inputBox.querySelector<HTMLElement>('textarea, [contenteditable="true"]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
      });
    } else if (inputBox.nextElementSibling !== footer) {
      inputBox.after(footer);
    }

    let drawer = document.getElementById('agy-codex-bottom-drawer');
    if (!drawer) {
      drawer = document.createElement('div');
      drawer.id = 'agy-codex-bottom-drawer';
      drawer.innerHTML = `
        <div id="agy-codex-project-pills">
          <button type="button" class="agy-project-pill" id="agy-project-folder-btn">${CODEX_OFFICIAL_ICONS.folder16}<span id="agy-project-folder-name">${agyEsc(curWs)}</span></button>
        </div>
        <button type="button" class="agy-cx-drawer-item" id="agy-cx-drawer-files" title="Browse Workspace Files">${CODEX_OFFICIAL_ICONS.books16}<span>Files</span></button>
        <button type="button" class="agy-cx-drawer-item" id="agy-cx-drawer-plugins" title="Plugins &amp; MCP Connectors">${CODEX_OFFICIAL_ICONS.plugin16}<span>Plugins</span></button>
      `;
      footer.after(drawer);
      drawer.querySelector('#agy-project-folder-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openCodexProjectsDropdown(e.currentTarget as HTMLElement);
      });
      drawer.querySelector('#agy-cx-drawer-files')?.addEventListener('click', (e) => {
        e.stopPropagation();
        void openCodexFilesDropdown(e.currentTarget as HTMLElement);
      });
      drawer.querySelector('#agy-cx-drawer-plugins')?.addEventListener('click', (e) => {
        e.stopPropagation();
        void openCodexPluginsDropdown(e.currentTarget as HTMLElement);
      });
    } else {
      const fName = drawer.querySelector('#agy-project-folder-name');
      if (fName && fName.textContent !== curWs) fName.textContent = curWs;
      if (footer.nextElementSibling !== drawer) footer.after(drawer);
    }
    const editor = inputBox.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
    const syncCodexDrawerVisibility = () => {
      const dr = document.getElementById('agy-codex-bottom-drawer');
      if (!dr) return;
      const isRunNow = nativeControlState?.running === true;
      const ed = inputBox.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
      const txt = ed && 'value' in ed ? (ed as HTMLTextAreaElement).value : (ed?.textContent || '');
      const hasAttachments = inputBox.querySelector('img, [data-testid*="attachment" i], [data-testid*="image" i], [data-testid*="context-chip" i], [data-testid*="file-chip" i]') !== null;
      const shouldCollapse = agyCodexMode === 'chat' || hasMessages || isRunNow || txt.trim().length > 0 || hasAttachments;
      const nextVal = shouldCollapse ? 'true' : 'false';
      if (dr.getAttribute('data-collapsed') !== nextVal) dr.setAttribute('data-collapsed', nextVal);
    };
    if (editor && !editor.dataset.agyCxDrawerBound) {
      editor.dataset.agyCxDrawerBound = 'true';
      editor.addEventListener('input', syncCodexDrawerVisibility);
    }
    syncCodexDrawerVisibility();

    applyThemedPlaceholder(inputBox, codexModePlaceholder());
    const cxSend = footer.querySelector<HTMLButtonElement>('#agy-cx-send-btn');
    if (cxSend) {
      const isRun = nativeControlState?.running === true;
      const wantHtml = isRun ? CLAUDE_ICONS.stop : CLAUDE_ICONS.cxArrowUp;
      if (cxSend.innerHTML !== wantHtml) cxSend.innerHTML = wantHtml;
      const rawText = editor && 'value' in editor ? (editor as HTMLTextAreaElement).value : (editor?.textContent || '');
      const hasText = isRun || rawText.trim().length > 0;
      const nextAttr = hasText ? 'true' : 'false';
      if (cxSend.getAttribute('data-has-text') !== nextAttr) cxSend.setAttribute('data-has-text', nextAttr);
    }
    updateModelAndEffortPills();
  }

  markSidebarRowActions();
  syncCodexAnswerActions();
  syncCodexActivity();
  syncProjectBadges();
  syncChatRowActions();
  syncProjectPickerAnchor();
  syncPermissionsControl();
  syncEnvironmentControl();
  hideNativeChromeElements('data-agy-codex-hide');
  markNativeTopRightGhosts(true);
  syncClaudeSettingsSkin();
  syncComposerFrost();
  syncCodexUpdateIndicator();
  syncCodexRailActiveByRoute();
  syncLocalizedStrings();
  if (document.getElementById('agy-sidebar-resizer')) clearCustomSidebarResizer();
  void syncCodexUsageGauge();
  attachClaudeDelegation();
}

let agyCodexRouteSyncBound = false;

function syncCodexRailActiveByRoute(): void {
  const rail = document.getElementById('agy-codex-nav-rail');
  if (!rail) return;
  if (!agyCodexRouteSyncBound) {
    agyCodexRouteSyncBound = true;
    window.addEventListener('popstate', () => syncCodexRailActiveByRoute());
    window.addEventListener('hashchange', () => syncCodexRailActiveByRoute());
  }
  const path = `${window.location.pathname} ${window.location.hash}`.toLowerCase();
  const autoActive = path.includes('automation')
    || document.querySelector('[data-testid="automations-button"][aria-current="page"], [data-testid="automations-button"][data-active="true"]') !== null;
  const historyActive = path.includes('history') || path.includes('library')
    || document.querySelector('[data-testid="history-button"][aria-current="page"], [data-testid="history-button"][data-active="true"]') !== null;
  const mcpOpen = document.getElementById('agy-connectors-popover') !== null;
  const activeId = mcpOpen
    ? 'agy-cx-rail-mcp'
    : autoActive
      ? 'agy-cx-rail-auto'
      : historyActive
        ? 'agy-cx-rail-history'
        : 'agy-cx-rail-home';
  rail.querySelectorAll<HTMLElement>('.agy-cx-rail-btn').forEach((btn) => {
    const shouldBeActive = btn.id === activeId;
    if (btn.classList.contains('active') !== shouldBeActive) {
      btn.classList.toggle('active', shouldBeActive);
    }
  });
}

function syncLocalizedStrings(): void {
  // Codex mode switcher
  const chatBtn = document.querySelector<HTMLElement>('#agy-cx-mode-switcher [data-cx-mode="chat"]');
  if (chatBtn && chatBtn.textContent !== t('chat')) chatBtn.textContent = t('chat');
  const workBtn = document.querySelector<HTMLElement>('#agy-cx-mode-switcher [data-cx-mode="work"]');
  if (workBtn && workBtn.textContent !== t('work')) workBtn.textContent = t('work');

  // Codex welcome heading — preserve interactive project selector & dynamic Codex prompts
  const welcomeH2 = document.querySelector<HTMLElement>('#agy-codex-welcome h2');
  renderCodexWelcomeHeading(welcomeH2);

  // Codex update pill & drawer labels
  const cxUpPill = document.querySelector<HTMLElement>('#agy-cx-update-wrap .agy-cx-update-pill');
  if (cxUpPill && cxUpPill.textContent !== t('updateAvailable')) cxUpPill.textContent = t('updateAvailable');

  const filesBtn = document.querySelector<HTMLElement>('#agy-cx-drawer-files span:last-child');
  if (filesBtn && filesBtn.textContent !== t('files')) filesBtn.textContent = t('files');
  const pluginsBtn = document.querySelector<HTMLElement>('#agy-cx-drawer-plugins span:last-child');
  if (pluginsBtn && pluginsBtn.textContent !== t('plugins')) pluginsBtn.textContent = t('plugins');

  // Claude update pill
  const clUpLabel = document.querySelector<HTMLElement>('#agy-cl-update-pill span:last-child');
  if (clUpLabel && clUpLabel.textContent !== t('updateAvailable')) clUpLabel.textContent = t('updateAvailable');

  // ZCode greeting & update button — keep time-of-day ZCode greeting
  const zcH2Text = document.querySelector<HTMLElement>('#agy-zcode-welcome .agy-zc-welcome-text');
  const zcWantGreeting = zcodeTimeGreeting();
  if (zcH2Text && zcH2Text.textContent !== zcWantGreeting) zcH2Text.textContent = zcWantGreeting;
  const zcUpText = document.querySelector<HTMLElement>('#agy-zc-update-btn .agy-zc-update-label');
  if (zcUpText && zcUpText.textContent !== t('updateAvailable')) zcUpText.textContent = t('updateAvailable');
}

function applyThemedPlaceholder(inputBox: HTMLElement, text: string): void {
  const editor = inputBox.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
  if (editor) {
    if ('placeholder' in editor) {
      const ta = editor as HTMLTextAreaElement;
      if (ta.dataset.agyOrigPlaceholder === undefined) ta.dataset.agyOrigPlaceholder = ta.placeholder || '';
      if (ta.placeholder !== text) ta.placeholder = text;
    }
    if (editor.dataset.agyOrigDataPlaceholder === undefined) {
      editor.dataset.agyOrigDataPlaceholder = editor.getAttribute('data-placeholder') ?? '';
    }
    if (editor.getAttribute('data-placeholder') !== text) editor.setAttribute('data-placeholder', text);
  }
  const placeholderP = editor?.nextElementSibling as HTMLElement | null;
  if (placeholderP?.tagName === 'P' && placeholderP.classList.contains('pointer-events-none')) {
    if (placeholderP.dataset.agyOrigPlaceholder === undefined) placeholderP.dataset.agyOrigPlaceholder = placeholderP.textContent || '';
    if (placeholderP.textContent !== text) placeholderP.textContent = text;
  }
}

function restoreNativePlaceholders(): void {
  document.querySelectorAll<HTMLElement>('[data-agy-orig-placeholder]').forEach((el) => {
    const orig = el.dataset.agyOrigPlaceholder ?? '';
    if ('placeholder' in el) (el as HTMLTextAreaElement).placeholder = orig;
    if (el.tagName === 'P' && el.textContent !== orig) el.textContent = orig;
    delete el.dataset.agyOrigPlaceholder;
  });
  document.querySelectorAll<HTMLElement>('[data-agy-orig-data-placeholder]').forEach((el) => {
    const orig = el.dataset.agyOrigDataPlaceholder ?? '';
    if (orig) el.setAttribute('data-placeholder', orig);
    else el.removeAttribute('data-placeholder');
    delete el.dataset.agyOrigDataPlaceholder;
  });
}

function markSidebarRowActions(): void {
  document.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]').forEach((row) => {
    const nonPlus = Array.from(row.children).filter(c => !c.classList.contains('agy-chat-plus-btn'));
    const right = nonPlus[nonPlus.length - 1] as HTMLElement | undefined;
    const inner = right?.firstElementChild as HTMLElement | null;
    const status = inner?.lastElementChild as HTMLElement | null;
    if (!right || !inner || !status) return;
    const isVolatileTimeLeaf = status === inner.firstElementChild
      && status.children.length <= 1
      && /^(?:now|\d+[smhdw]|yesterday)$/i.test(status.textContent?.trim() || '');
    if (isVolatileTimeLeaf) {
      if (!status.dataset.agyRowVolatile) status.dataset.agyRowVolatile = 'true';
    } else if (status !== inner.firstElementChild) {
      if (!right.dataset.agyRowActions) right.dataset.agyRowActions = 'true';
      if (!inner.dataset.agyRowActionInner) inner.dataset.agyRowActionInner = 'true';
      if (!status.dataset.agyRowStatus) status.dataset.agyRowStatus = 'true';
    }
  });
}

function applyCodexTheme(enable: boolean): void {
  closeInsightsPopover?.();
  let styleEl = document.getElementById('agy-codex-desktop-theme');
  if (enable) {
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'agy-codex-desktop-theme';
      styleEl.textContent = CODEX_DESKTOP_CSS;
      document.head.append(styleEl);
    }
    morphToCodexDesktop();
  } else {
    agyCodexSidebarCollapsed = false;
    styleEl?.remove();
    document.documentElement?.classList.remove('agy-theme-codex');
    document.body?.classList.remove('agy-theme-codex', 'agy-cx-sidebar-collapsed', 'agy-cx-empty-chat');
    document.body?.removeAttribute('data-codex-preset');
    document.body?.removeAttribute('data-codex-mode');
    document.body?.removeAttribute('data-agy-running');
    if (!document.body?.classList.contains('agy-theme-claude')) {
      document.documentElement.style.removeProperty('--agy-sidebar-edge');
    }
    if (!document.body?.classList.contains('agy-theme-claude') && !document.body?.classList.contains('agy-theme-zcode')) {
      restoreNativePlaceholders();
    }
    document.querySelectorAll('[data-agy-codex-hide]').forEach((el) => el.removeAttribute('data-agy-codex-hide'));
    markNativeTopRightGhosts(false);
    document.querySelectorAll('[data-agy-permissions-menu]').forEach((el) => el.removeAttribute('data-agy-permissions-menu'));
    document.querySelectorAll('[data-agy-row-actions], [data-agy-row-action-inner], [data-agy-row-status], [data-agy-row-volatile]').forEach((el) => {
      el.removeAttribute('data-agy-row-actions');
      el.removeAttribute('data-agy-row-action-inner');
      el.removeAttribute('data-agy-row-status');
      el.removeAttribute('data-agy-row-volatile');
    });
    codexFooterObserver?.disconnect();
    codexFooterNav = null;
    document.getElementById('agy-codex-nav-rail')?.remove();
    document.getElementById('agy-cx-more-menu')?.remove();
    document.getElementById('agy-codex-sidebar-nav')?.remove();
    document.getElementById('agy-cx-sidebar-more-pop')?.remove();
    document.getElementById('agy-cx-usage-popover')?.remove();
    document.querySelectorAll('.agy-cx-dropdown').forEach((el) => el.remove());
    document.getElementById('agy-codex-sidebar-brand')?.remove();
    document.getElementById('agy-codex-newchat-bar')?.remove();
    document.getElementById('agy-cx-ui-switcher-menu')?.remove();
    document.documentElement.removeAttribute('data-codex-preset');
    document.getElementById('agy-cx-projects-label')?.remove();
    document.getElementById('agy-codex-search-wrap')?.remove();
    document.getElementById('agy-codex-topbar')?.remove();
    document.getElementById('agy-codex-main-header')?.remove();
    document.getElementById('agy-codex-welcome')?.remove();
    agyCodexHeroPrompt = null;
    agyCodexHeroUserShuffled = false;
    document.getElementById('agy-codex-bottom-drawer')?.remove();
    document.getElementById('agy-codex-project-pills')?.remove();
    document.getElementById('agy-codex-composer-footer')?.remove();
    document.getElementById('agy-codex-profile-menu')?.remove();
    document.getElementById('agy-codex-activity')?.remove();
    document.getElementById('agy-project-modal-overlay')?.remove();
    if (!document.body?.classList.contains('agy-theme-claude') && !document.body?.classList.contains('agy-theme-zcode')) {
      clearCustomSidebarResizer();
    }
    document.getElementById('agy-chat-context-menu')?.remove();
    document.getElementById('agy-connectors-popover')?.remove();
    document.querySelectorAll('.agy-cx-newconv-icon, .agy-cx-proj-icon').forEach(el => el.remove());
    document.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]').forEach(r => { r.style.display = ''; });
    syncCoworkView();
    syncProjectPickerAnchor();
    syncPermissionsControl();
    syncEnvironmentControl();
    syncProjectBadges();
    syncChatRowActions();
    ensureSharedUiStyles();
    syncInsightsUi();
  }
}

let agyThemeSuspendedForAuth = false;

function isAuthOrOnboardingScreen(): boolean {
  if (typeof location === 'undefined' || typeof document === 'undefined') return false;
  const pathname = String(location.pathname || '');
  const hash = String(location.hash || '');
  if (/^\/(?:onboarding|login|signin|sign-in|auth|oauth|welcome)(?:\/|$)/i.test(pathname)) return true;
  if (/^#\/?(?:onboarding|login|signin|sign-in|auth|oauth)(?:\/|$)/i.test(hash)) return true;
  const hasAppShell = Boolean(
    document.querySelector(
      '[role="navigation"][aria-label="Sidebar"], [id="antigravity.agentSidePanelInputBox"], [data-testid="new-conversation-button"], [data-testid="settings-button"], [data-testid="autoscroll-viewport"]',
    ),
  );
  if (hasAppShell) return false;
  return Array.from(document.querySelectorAll<HTMLElement>('h1, h2, button, a, p, div')).some((el) => {
    if (el.closest('#agy-channel-welcome, #agy-login-brand, #agy-ui-plus-panel')) return false;
    if (el.childElementCount > 2) return false;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 90) return false;
    return /^(?:Welcome to Antigravity!?|Sign in(?: with Google)?|Continue with Google|Log in(?: with Google)?|Signing in(?:\.\.\.|…)?|Waiting for (?:authentication|sign[- ]?in)|Complete sign[- ]?in|Войти(?: через Google)?|Вход в аккаунт)/i.test(txt);
  });
}

function suspendCustomUiForAuthScreen(): void {
  agyThemeSuspendedForAuth = true;
  if (document.body) document.body.setAttribute('data-agy-auth-screen', 'true');
  applyOldAntigravityTheme(false, false);
  applyClaudeTheme(false);
  applyCodexTheme(false);
  applyZcodeTheme(false);
  clearCustomSidebarResizer();
  markNativeTopRightGhosts(false);
  document.getElementById('agy-ui-studio-style')?.remove();
  document.getElementById('agy-insights-popover')?.remove();
  document.getElementById('agy-insights-style')?.remove();
  document.getElementById('agy-error-window')?.remove();
}

function syncAuthScreenThemeSuspension(): boolean {
  if (isAuthOrOnboardingScreen()) {
    if (
      !agyThemeSuspendedForAuth
      || document.body?.classList.contains('agy-theme-codex')
      || document.body?.classList.contains('agy-theme-claude')
      || document.body?.classList.contains('agy-theme-zcode')
      || document.getElementById('agy-codex-nav-rail')
      || document.getElementById('agy-claude-chrome-bar')
      || document.getElementById('agy-zcode-topbar')
    ) {
      suspendCustomUiForAuthScreen();
    }
    return true;
  }
  if (agyThemeSuspendedForAuth) {
    agyThemeSuspendedForAuth = false;
    document.body?.removeAttribute('data-agy-auth-screen');
    void applyInterfaceTheme(agyActiveUiThemeMode);
  }
  return false;
}

let frostObserver: ResizeObserver | undefined;
let frostTargets: Element[] = [];

function syncComposerFrost(): void {
  const box = document.getElementById('antigravity.agentSidePanelInputBox');
  const frost = box?.querySelector<HTMLElement>('[data-testid="holiday-frost-overlay"]');
  const card = frost?.parentElement;
  const footer = box?.nextElementSibling?.id === 'agy-codex-composer-footer' ? box.nextElementSibling : null;
  const targets = box && card && frost ? [box, card, frost, ...(footer ? [footer] : [])] : [];
  if (targets.length === frostTargets.length && targets.every((el, i) => el === frostTargets[i])) return;
  frostObserver?.disconnect();
  frostTargets = targets;
  if (!box || !card || !frost) return;
  // The native renderer measures the editor card. The themed surface also includes the toolbar.
  const fit = () => {
    if (!frost.isConnected) return;
    const frame = box.getBoundingClientRect();
    const origin = card.getBoundingClientRect();
    const end = footer?.getBoundingClientRect();
    if (!frame.width || !origin.width) return;
    const bottom = end?.height ? Math.max(frame.bottom, end.bottom) : frame.bottom;
    const inset = [frame.top - origin.top - card.clientTop + 1,
      origin.left + card.clientLeft + card.clientWidth - frame.right + 1,
      origin.top + card.clientTop + card.clientHeight - bottom + 1,
      frame.left - origin.left - card.clientLeft + 1].map(n => n + 'px').join(' ');
    if (frost.style.getPropertyValue('--agy-frost-inset') !== inset) frost.style.setProperty('--agy-frost-inset', inset);
  };
  frostObserver = new ResizeObserver(fit);
  for (const node of targets) if (node !== frost) frostObserver.observe(node);
  fit();
  // Native frost observes only the card. Trigger one remeasure after the outer
  // frame is fitted, without changing the visible editor width by a whole pixel.
  if (card.clientWidth) {
    const previous = card.style.getPropertyValue('max-width');
    const priority = card.style.getPropertyPriority('max-width');
    card.style.setProperty('max-width', (card.getBoundingClientRect().width - 0.25) + 'px', 'important');
    requestAnimationFrame(() => requestAnimationFrame(() => card.style.setProperty('max-width', previous, priority)));
  }
}

function installSeasonalStyles(): void {
  if (document.getElementById("agy-seasonal-styles")) return;
  const style = document.createElement("style");
  style.id = "agy-seasonal-styles";
  style.textContent = `body.agy-theme-codex [id="antigravity.agentSidePanelInputBox"]:has(+ #agy-codex-composer-footer) [data-testid="add-context-button"],
body.agy-theme-zcode [id="antigravity.agentSidePanelInputBox"]:has(#agy-zcode-composer-footer) [data-testid="add-context-button"] { display:none!important; }
body:is(.agy-theme-codex,.agy-theme-claude,.agy-theme-zcode) [id="antigravity.agentSidePanelInputBox"] [data-testid="holiday-frost-overlay"] {
  position:absolute!important; inset:var(--agy-frost-inset,0)!important;
  width:auto!important; height:auto!important; pointer-events:none!important;
  overflow:hidden!important; border-radius:var(--agy-frost-radius,14px)!important;
  clip-path:inset(0 round var(--agy-frost-radius,14px))!important;
}
body:is(.agy-theme-codex,.agy-theme-claude,.agy-theme-zcode) .surface-composer-card:has(> [data-testid="holiday-frost-overlay"]) {
  overflow:visible!important;
}
body:is(.agy-theme-codex,.agy-theme-claude,.agy-theme-zcode) [data-testid="holiday-frost-overlay"] > canvas {
  width:100%!important; height:100%!important;
}
body.agy-theme-codex { --agy-frost-radius:20px; }
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"]:has([data-testid="holiday-frost-overlay"]) {
  z-index:11!important; overflow:visible!important;
}
body.agy-theme-codex .surface-composer-card:has(> [data-testid="holiday-frost-overlay"]) {
  border-radius:20px!important;
}
body.agy-theme-zcode { --agy-frost-radius:0 0 14px 14px; }
/* 2.41.1 draws 5px beyond the overlay on raised surfaces. Keep its canvas,
   hit area and dismiss button together, including when seasonal effects are off. */
body:is(.agy-theme-antigravity-old,.agy-theme-codex,.agy-theme-claude,.agy-theme-zcode) .surface-composer:has(> [data-testid="holiday-snow-overlay"]) {
  overflow:visible!important;
}
body:is(.agy-theme-antigravity-old,.agy-theme-codex,.agy-theme-claude,.agy-theme-zcode) .surface-composer > [data-testid="holiday-snow-overlay"] {
  --snow-edge:calc(-3px - var(--snow-ridge-top,-3px));
  position:absolute!important;
  inset:calc(var(--snow-edge) - var(--snow-lift,1px)) calc(var(--snow-edge) + var(--snow-inset,-1px)) 0!important;
  overflow:visible!important;
  max-width:none!important;
  width:auto!important;
  pointer-events:none!important;
}
body.agy-theme-antigravity-flatnew .surface-composer { --snow-lift:0px; --snow-inset:0px; }
body.agy-theme-zcode #agy-zcode-project-strip + [id="antigravity.agentSidePanelInputBox"] { --snow-lift:39px; }
body.agy-theme-codex #agy-codex-newchat-bar + [id="antigravity.agentSidePanelInputBox"] { --snow-lift:40px; --snow-inset:12px; }
body.agy-theme-claude .surface-composer > [data-testid="holiday-snow-overlay"] { --snow-inset:1px; }
`;
  document.head.append(style);
}

async function applyInterfaceTheme(mode: string, disableConflictingPlus = false): Promise<void> {
  installSeasonalStyles();
  const rawMode = String(mode || 'antigravity');
  const m = rawMode as UiThemeMode;
  agyActiveUiThemeMode = m;
  if (isAuthOrOnboardingScreen()) {
    suspendCustomUiForAuthScreen();
    return;
  }
  agyThemeSuspendedForAuth = false;
  document.body?.removeAttribute('data-agy-auth-screen');
  if (disableConflictingPlus && plusCustomizations.cssEnabled) {
    const layoutMatch = /^\s*\/\*\s*@antigravity-layout:\s*(claude|codex|zcode|native)\s*\*\//i.exec(plusCustomizations.css);
    const activeLayout = layoutMatch ? layoutMatch[1].toLowerCase() : '';
    const expectsNative = m === 'antigravity' || m === 'antigravity-old' || m === 'antigravity-flatnew';
    const conflicts = (m === 'claude' && activeLayout !== 'claude')
      || (m === 'codex' && activeLayout !== 'codex')
      || (m === 'zcode' && activeLayout !== 'zcode')
      || (expectsNative && (activeLayout === 'claude' || activeLayout === 'codex' || activeLayout === 'zcode'));
    if (conflicts) {
      plusCustomizations.cssEnabled = false;
      try { await ipcRenderer.invoke('plus-customizations:save', plusCustomizations); } catch {}
      applyPlusCustomizations();
    }
  }
  applyOldAntigravityTheme(m === 'antigravity-old' || m === 'antigravity-flatnew', m === 'antigravity-flatnew');
  // Disable inactive themes before enabling the target theme so teardown cannot strip new placeholders or controls
  if (m !== 'claude') applyClaudeTheme(false);
  if (m !== 'codex') applyCodexTheme(false);
  if (m !== 'zcode') applyZcodeTheme(false);
  if (m === 'claude') applyClaudeTheme(true);
  else if (m === 'codex') applyCodexTheme(true);
  else if (m === 'zcode') applyZcodeTheme(true);
  applyUiStudioConfig(agyUiStudioConfig, m);
  syncCodexActivity();
  syncComposerFrost();
  syncZcodeActivity();
  syncClaudeActivity();
  ensureSharedUiStyles();
  syncProjectBadges();
}

let agyZcodeHighspeed = false;

function zcodeTimeGreeting(): string {
  const h = new Date().getHours();
  if (getActiveLang() === 'ru') {
    if (h < 12) return 'Доброе утро, продуктивной работы';
    if (h < 18) return 'Добрый день, продуктивной работы';
    return 'Добрый вечер, продуктивной работы';
  }
  if (h < 12) return 'Morning, nice work today';
  if (h < 18) return 'Afternoon, nice work today';
  return 'Evening, nice work today';
}

function syncZcodeActivity(): void {
  const isZcode = document.body?.classList.contains('agy-theme-zcode');
  const running = nativeControlState?.running === true;
  if (!isZcode || !running) {
    document.getElementById('agy-zcode-activity')?.remove();
    return;
  }
  const mount = document.querySelector('[data-turn-content="latest"]');
  if (!mount) return;
  if ((isAgentTalking(mount) || (!getRealStatusAlertText() && !!getLiveToolActionText(true)))) {
    document.getElementById('agy-zcode-activity')?.remove();
    return;
  }
  const alertMsg = getRealStatusAlertText();
  const toolAction = alertMsg ? '' : getLiveToolActionText();
  const preview = nativeControlState?.reasoningPreview || '';
  const text = alertMsg || toolAction || preview || 'Working on it…';
  const expr = /search|read|grep|find/i.test(text)
    ? 'focused'
    : /test|verify|check|done/i.test(text)
      ? 'happy'
      : 'pill';
  let box = document.getElementById('agy-zcode-activity');
  if (!box || box.getAttribute('data-expr') !== expr) {
    box?.remove();
    box = document.createElement('div');
    box.id = 'agy-zcode-activity';
    box.setAttribute('role', 'status');
    box.setAttribute('data-expr', expr);
    const faceHtml = agyUiStudioConfig.codexAnim.sprites ? renderZcodeWfFace(expr, 4, 'float', 20) : '';
    const barHtml = agyUiStudioConfig.codexAnim.shimmer ? '<div class="agy-zc-act-bar"></div>' : '';
    box.innerHTML = `<div class="agy-zc-act-row">${faceHtml}<span class="agy-zc-act-text"></span><span class="agy-zc-act-timer"></span></div>${barHtml}`;
    mount.append(box);
  } else if (box.parentElement !== mount) {
    mount.append(box);
  }
  box.setAttribute('data-status-alert', alertMsg ? 'true' : 'false');
  const label = box.querySelector<HTMLElement>('.agy-zc-act-text');
  if (label && label.textContent !== text) label.textContent = text;
  const timer = box.querySelector<HTMLElement>('.agy-zc-act-timer');
  const elapsed = formatTurnElapsed();
  if (timer && timer.textContent !== elapsed) timer.textContent = elapsed;
}

function syncZcodeContextPill(): void {
  const btn = document.getElementById('agy-zc-context-btn');
  if (!btn) return;
  const ctx = insightsData?.context;
  const pct = ctx && ctx.limit > 0 ? Math.max(0, Math.min(100, (ctx.used / ctx.limit) * 100)) : 0;
  const tps = getLiveTokPerSec();
  const label = ctx
    ? (tps > 0 ? `${tokenNumber(ctx.used)} · ${tps} tok/s` : `${tokenNumber(ctx.used)} / ${tokenNumber(ctx.limit)}`)
    : (tps > 0 ? `${tps} tok/s` : 'Context');
  const s1 = Math.min(pct, 40);
  const s2 = Math.max(0, Math.min(pct - 40, 25));
  const s3 = Math.max(0, Math.min(pct - 65, 20));
  const s4 = Math.max(0, Math.min(pct - 85, 15));
  const html = `<span class="agy-zc-ctx-bar"><span class="agy-zc-ctx-seg" style="width:${s1}%;background:#38bdf8;"></span><span class="agy-zc-ctx-seg" style="width:${s2}%;background:#7dd3fc;"></span><span class="agy-zc-ctx-seg" style="width:${s3}%;background:#bae6fd;"></span><span class="agy-zc-ctx-seg" style="width:${s4}%;background:#f59e0b;"></span></span><span>${label}</span>`;
  if (btn.innerHTML !== html) btn.innerHTML = html;
  btn.title = ctx ? `${Math.round(pct)}% context used · ${tokenNumber(ctx.used)} / ${tokenNumber(ctx.limit)}` : 'Context & Token Usage';
}

function openZcodeProfileMenu(anchor: HTMLElement): void {
  const existing = document.getElementById('agy-zc-profile-popover');
  if (existing) { existing.remove(); return; }
  const rect = anchor.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.id = 'agy-zc-profile-popover';
  pop.className = 'agy-zc-popover';
  pop.style.left = `${Math.max(10, rect.left)}px`;
  pop.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 8)}px`;
  pop.innerHTML = `
    <div style="padding:10px 12px 6px;">
      <div data-agy-account-name style="font-size:13px;font-weight:600;"></div>
      <div style="font-size:11px;opacity:0.65;">Antigravity+ Account</div>
    </div>
    <div class="agy-zc-pop-divider"></div>
    <div class="agy-zc-pop-list">
      <button type="button" class="agy-zc-pop-item" id="agy-zc-pm-quotas"><span>Accounts &amp; Limits</span></button>
      <button type="button" class="agy-zc-pop-item" id="agy-zc-pm-settings"><span>Settings</span><span style="font-size:11px;opacity:0.65;">Ctrl+,</span></button>
    </div>
  `;
  document.body.append(pop);
  syncClaudeIdentity();
  pop.querySelector('#agy-zc-pm-quotas')?.addEventListener('click', () => { pop.remove(); openInsightsFn?.('quotas'); });
  pop.querySelector('#agy-zc-pm-settings')?.addEventListener('click', () => { pop.remove(); openSettingsDialog(); });
  const close = (ev: Event) => {
    if (!pop.isConnected) return;
    if ((ev instanceof KeyboardEvent && ev.key === 'Escape') ||
      (ev instanceof MouseEvent && !pop.contains(ev.target as Node) && !(ev.target as Element)?.closest('#agy-zc-user-profile'))) {
      pop.remove();
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
  }, 0);
}

function isOrchestratorModelLabel(label: string): boolean {
  return /^Orchestrator\b|\(Orchestrator\)/i.test(String(label || '').trim());
}

function formatOrchestratorVariantLabel(label: string): string {
  const clean = String(label || '').trim();
  const paren = /^Orchestrator\s*\(([^)]+)\)\s*$/i.exec(clean);
  if (paren?.[1]) return paren[1].trim();
  const suffix = clean.replace(/^Orchestrator[\s:-]+/i, '').trim();
  return suffix || clean;
}

function openZcodeThoughtPopover(anchor: HTMLElement): void {
  const existing = document.getElementById('agy-zc-thought-popover');
  document.getElementById('agy-zc-orchestrator-submenu')?.remove();
  if (existing) { existing.remove(); return; }
  const rect = anchor.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.id = 'agy-zc-thought-popover';
  pop.className = 'agy-zc-popover';
  pop.style.left = `${Math.max(12, Math.min(window.innerWidth - 296, rect.right - 280))}px`;
  pop.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 8)}px`;
  pop.style.width = '286px';
  pop.style.maxHeight = 'min(480px, 75vh)';
  pop.style.overflowY = 'auto';

  const closeAll = () => {
    document.getElementById('agy-zc-orch-effort-submenu')?.remove();
    document.getElementById('agy-zc-orchestrator-submenu')?.remove();
    pop.remove();
  };

  const props = getModelFiberProps();
  const curLabel = String(props?.selectedModel?.label || '');
  const allOptions: NativeModelOptionEntry[] = Array.isArray(props?.modelOptions) ? props.modelOptions : [];
  recordOfficialModelIcons(props?.selectedModel, allOptions);
  const { available: options, locked: lockedOptions, lockedHeader } = partitionModelPickerOptions(allOptions);
  const planMeta = resolvePlanUpgradeMeta(nativeControlState?.userTier);
  const extSvg = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5l-6 6M6.5 3.5H4a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 4 13.5h7a1.5 1.5 0 0 0 1.5-1.5V9.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // 1. Models section (real Antigravity icons, Orchestrator IN THE MIDDLE between Gemini & Claude, Icon | Model without effort)
  const modelTitle = document.createElement('div');
  modelTitle.className = 'agy-zc-pop-section-title';
  modelTitle.textContent = t('modelHeader');
  const modelList = document.createElement('div');
  modelList.className = 'agy-zc-pop-list';

  if (options.length > 0) {
    const orderedItems = buildOrderedModelPickerItems(options);
    let subCloseTimer: ReturnType<typeof setTimeout> | undefined;
    const hideOrchSubmenu = () => {
      document.getElementById('agy-zc-orch-effort-submenu')?.remove();
      document.getElementById('agy-zc-orchestrator-submenu')?.remove();
      pop.querySelector('[data-agy-orchestrator-trigger]')?.setAttribute('data-submenu-open', 'false');
    };

    for (const entry of orderedItems) {
      if (entry.kind === 'model') {
        const fam = entry.family;
        const variants = options.filter((opt) => (modelFamily(String(opt.label || '')) || String(opt.label || '')) === fam);
        const opt = pickPreferredModelVariant(variants, props?.selectedModel?.value);
        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'agy-zc-pop-item';
        itemBtn.disabled = !!opt.disabled;
        const isActive = modelFamily(curLabel) === fam;
        const lastEff = getModelLastEffort(fam, variants, props?.selectedModel?.value);
        const iconHtml = renderOfficialModelIcon(opt.label || fam, 14, { iconDetails: opt.iconDetails, allOptions, reserveSlot: true });
        itemBtn.setAttribute('data-active', isActive ? 'true' : 'false');
        itemBtn.innerHTML = `<span style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;overflow:hidden;">${iconHtml}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(fam)}</span>${lastEff ? `<span class="agy-model-last-effort">${agyEsc(lastEff)}</span>` : ''}</span>${isActive ? '<span style="color:#38bdf8;flex-shrink:0;">✓</span>' : ''}`;
        itemBtn.addEventListener('mouseenter', () => { clearTimeout(subCloseTimer); hideOrchSubmenu(); });
        itemBtn.addEventListener('click', async () => {
          try {
            await props?.setSelectedModel?.(opt);
            recordModelLastEffort(String(opt.label || ''));
          } catch { /* ignore */ }
          closeAll();
          morphToZcodeDesktop();
        });
        modelList.append(itemBtn);
      } else {
        const orchestratorFamilies = entry.families;
        const orchSelected = isOrchestratorModelLabel(curLabel);
        const orchBtn = document.createElement('button');
        orchBtn.type = 'button';
        orchBtn.className = 'agy-zc-pop-item agy-model-submenu-trigger';
        orchBtn.setAttribute('data-agy-orchestrator-trigger', 'true');
        orchBtn.setAttribute('data-active', orchSelected ? 'true' : 'false');
        orchBtn.setAttribute('aria-haspopup', 'menu');
        orchBtn.setAttribute('data-submenu-open', 'false');
        const planners: NativeModelOptionEntry[] = Array.isArray(props?.orchestratorPlanners) ? props.orchestratorPlanners : [];
        const activePlanner: NativeModelOptionEntry | undefined = props?.orchestratorSelectedPlanner || planners[0];
        const orchBaseOpt = options.find((o) => isOrchestratorModelLabel(String(o.label || '')) && !o.disabled);
        const iconPool = planners.length ? [...allOptions, ...planners] : allOptions;
        const activePlannerSummary = orchSelected && activePlanner
          ? `${modelFamily(activePlanner.label || '')}${extractEffortName(activePlanner.label || '') ? ` ${extractEffortName(activePlanner.label || '')}` : ''}`
          : '';
        // Official Antigravity style (Photo 2 & 3): empty 14px spacer + "Orchestrator" + active planner/effort + ›
        orchBtn.innerHTML = `<span style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;overflow:hidden;">${renderModelIconSpacer(14)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(t('orchestrator'))}</span>${activePlannerSummary ? `<span style="font-size:11px;opacity:.6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(activePlannerSummary)}</span>` : ''}</span><span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">${orchSelected ? '<span style="color:#38bdf8;">✓</span>' : ''}<span style="opacity:.65;">›</span></span>`;

        const showOrchSubmenu = () => {
          clearTimeout(subCloseTimer);
          document.getElementById('agy-zc-orch-effort-submenu')?.remove();
          document.getElementById('agy-zc-orchestrator-submenu')?.remove();
          const sub = document.createElement('div');
          sub.id = 'agy-zc-orchestrator-submenu';
          sub.className = 'agy-zc-popover agy-model-submenu';
          sub.setAttribute('role', 'menu');
          sub.setAttribute('aria-label', t('orchestrator'));
          const subList = document.createElement('div');
          subList.className = 'agy-zc-pop-list';
          let effortCloseTimer: ReturnType<typeof setTimeout> | undefined;
          const hideEffortSub = () => document.getElementById('agy-zc-orch-effort-submenu')?.remove();

          if (planners.length > 0) {
            const plannerFamilies = [...new Set(planners.map((p) => modelFamily(String(p.label || ''))).filter(Boolean))];
            for (const pfam of plannerFamilies) {
              const pVariants = planners.filter((p) => modelFamily(String(p.label || '')) === pfam && !p.disabled);
              if (!pVariants.length) continue;
              const preferred = pickPreferredModelVariant(pVariants, activePlanner?.value);
              const effLabel = extractEffortName(preferred.label || '');
              const isFamActive = orchSelected && modelFamily(activePlanner?.label || '') === pfam;
              const vIcon = renderOfficialModelIcon(preferred.label || pfam, 14, { iconDetails: preferred.iconDetails, allOptions: iconPool, reserveSlot: true });
              const vBtn = document.createElement('button');
              vBtn.type = 'button';
              vBtn.className = 'agy-zc-pop-item';
              vBtn.setAttribute('data-active', isFamActive ? 'true' : 'false');
              vBtn.setAttribute('data-agy-orch-planner', pfam);
              vBtn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;min-width:0;flex:1;overflow:hidden;">${vIcon}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(pfam)}</span>${effLabel ? `<span style="font-size:11.5px;opacity:.6;flex-shrink:0;">${agyEsc(effLabel)}</span>` : ''}</span><span style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;">${isFamActive ? '<span style="color:#38bdf8;">✓</span>' : ''}${pVariants.length > 1 ? '<span style="opacity:.65;">›</span>' : ''}</span>`;

              const openEffortSub = () => {
                clearTimeout(subCloseTimer);
                clearTimeout(effortCloseTimer);
                hideEffortSub();
                if (pVariants.length <= 1) return;
                const effPop = document.createElement('div');
                effPop.id = 'agy-zc-orch-effort-submenu';
                effPop.className = 'agy-zc-popover agy-model-submenu';
                effPop.setAttribute('role', 'menu');
                const effList = document.createElement('div');
                effList.className = 'agy-zc-pop-list';
                for (const evOpt of pVariants) {
                  const eName = extractEffortName(evOpt.label || '') || evOpt.label;
                  const isEffActive = orchSelected && String(activePlanner?.value) === String(evOpt.value);
                  const eBtn = document.createElement('button');
                  eBtn.type = 'button';
                  eBtn.className = 'agy-zc-pop-item';
                  eBtn.setAttribute('data-active', isEffActive ? 'true' : 'false');
                  eBtn.innerHTML = `<span>${agyEsc(eName)}</span>${isEffActive ? '<span style="color:#38bdf8;flex-shrink:0;">✓</span>' : ''}`;
                  eBtn.addEventListener('click', async (ev) => {
                    ev.stopPropagation();
                    try { await props?.setOrchestratorPlanner?.(evOpt.value, orchBaseOpt?.value); } catch { /* ignore */ }
                    closeAll();
                    morphToZcodeDesktop();
                  });
                  effList.append(eBtn);
                }
                effPop.append(effList);
                effPop.addEventListener('mouseenter', () => { clearTimeout(subCloseTimer); clearTimeout(effortCloseTimer); });
                effPop.addEventListener('mouseleave', () => {
                  effortCloseTimer = setTimeout(hideEffortSub, 180);
                  subCloseTimer = setTimeout(hideOrchSubmenu, 220);
                });
                document.body.append(effPop);
                const subRect = sub.getBoundingClientRect();
                const rowRect = vBtn.getBoundingClientRect();
                const ew = 164;
                const canR = subRect.right + ew + 10 <= window.innerWidth;
                effPop.style.width = `${ew}px`;
                effPop.style.left = `${canR ? subRect.right + 6 : Math.max(10, subRect.left - ew - 6)}px`;
                effPop.style.top = `${Math.max(10, Math.min(window.innerHeight - (effPop.offsetHeight || 140) - 10, rowRect.top - 4))}px`;
              };

              vBtn.addEventListener('mouseenter', openEffortSub);
              vBtn.addEventListener('click', async (ev) => {
                ev.stopPropagation();
                try { await props?.setOrchestratorPlanner?.(preferred.value, orchBaseOpt?.value); } catch { /* ignore */ }
                closeAll();
                morphToZcodeDesktop();
              });
              subList.append(vBtn);
            }
          } else {
            for (const fam of orchestratorFamilies) {
              const variants = options.filter((opt) => (modelFamily(String(opt.label || '')) || String(opt.label || '')) === fam);
              const opt = pickPreferredModelVariant(variants, props?.selectedModel?.value);
              const vBtn = document.createElement('button');
              vBtn.type = 'button';
              vBtn.className = 'agy-zc-pop-item';
              vBtn.disabled = !!opt.disabled;
              const isActive = modelFamily(curLabel) === fam;
              const vIcon = renderOfficialModelIcon(opt.label || fam, 14, { iconDetails: opt.iconDetails, allOptions: iconPool, reserveSlot: true });
              vBtn.setAttribute('data-active', isActive ? 'true' : 'false');
              vBtn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;min-width:0;overflow:hidden;">${vIcon}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(formatOrchestratorVariantLabel(fam))}</span></span>${isActive ? '<span style="color:#38bdf8;flex-shrink:0;">✓</span>' : ''}`;
              vBtn.addEventListener('click', async (ev) => {
                ev.stopPropagation();
                try { await props?.setSelectedModel?.(opt); } catch { /* ignore */ }
                closeAll();
                morphToZcodeDesktop();
              });
              subList.append(vBtn);
            }
          }
          sub.append(subList);
          sub.addEventListener('mouseenter', () => clearTimeout(subCloseTimer));
          sub.addEventListener('mouseleave', () => {
            subCloseTimer = setTimeout(hideOrchSubmenu, 220);
          });
          document.body.append(sub);
          const popRect = pop.getBoundingClientRect();
          const btnRect = orchBtn.getBoundingClientRect();
          const subW = planners.length > 0 ? 252 : 228;
          const canRight = popRect.right + subW + 12 <= window.innerWidth;
          const left = canRight ? popRect.right + 6 : Math.max(10, popRect.left - subW - 6);
          const subH = sub.offsetHeight || 150;
          const top = Math.max(10, Math.min(window.innerHeight - subH - 10, btnRect.top + (btnRect.height - subH) / 2));
          sub.style.width = `${subW}px`;
          sub.style.left = `${left}px`;
          sub.style.top = `${top}px`;
          orchBtn.setAttribute('data-submenu-open', 'true');
        };

        orchBtn.addEventListener('mouseenter', showOrchSubmenu);
        orchBtn.addEventListener('mouseleave', () => {
          subCloseTimer = setTimeout(hideOrchSubmenu, 180);
        });
        orchBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (document.getElementById('agy-zc-orchestrator-submenu')) hideOrchSubmenu();
          else showOrchSubmenu();
        });
        modelList.append(orchBtn);
      }
    }
  } else {
    const fallbackBtn = document.createElement('button');
    fallbackBtn.type = 'button';
    fallbackBtn.className = 'agy-zc-pop-item';
    fallbackBtn.textContent = 'Open native model picker…';
    fallbackBtn.addEventListener('click', () => {
      closeAll();
      const picker = document.querySelector<HTMLElement>('[data-testid="model-picker-button"]')
        || document.querySelector<HTMLElement>('button[aria-label*="model" i]:not([id^="agy-"])');
      picker?.click();
    });
    modelList.append(fallbackBtn);
  }

  pop.append(modelTitle, modelList);

  if (lockedOptions.length > 0) {
    const lockedDiv = document.createElement('div');
    lockedDiv.className = 'agy-zc-pop-divider';
    const lockedHdr = document.createElement('div');
    lockedHdr.className = 'agy-zc-pop-locked-hdr';
    lockedHdr.textContent = lockedHeader;
    const lockedList = document.createElement('div');
    lockedList.className = 'agy-zc-pop-list';
    for (const opt of lockedOptions) {
      const fam = modelFamily(String(opt.label || '')) || String(opt.label || '');
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'agy-zc-pop-item is-locked';
      const lockedIcon = renderOfficialModelIcon(opt.label || fam, 14, { iconDetails: opt.iconDetails, allOptions, reserveSlot: true });
      row.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;min-width:0;overflow:hidden;">${lockedIcon}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(fam)}</span></span><span class="agy-zc-pop-badge"><span>${agyEsc(opt.tagTitle || t('paidPlan'))}</span>${extSvg}</span>`;
      row.addEventListener('click', () => {
        pop.remove();
        openPlanUpgradeUri(planMeta.uri);
      });
      lockedList.append(row);
    }
    const upgradeRow = document.createElement('button');
    upgradeRow.type = 'button';
    upgradeRow.className = 'agy-zc-pop-item';
    upgradeRow.style.fontWeight = '500';
    upgradeRow.innerHTML = `<span>${agyEsc(planMeta.accessText)}</span><span class="agy-zc-pop-badge">${extSvg}</span>`;
    upgradeRow.addEventListener('click', () => {
      pop.remove();
      openPlanUpgradeUri(planMeta.uri);
    });
    lockedList.append(upgradeRow);
    pop.append(lockedDiv, lockedHdr, lockedList);
  }

  const div = document.createElement('div');
  div.className = 'agy-zc-pop-divider';

  // 2. ComposerThoughtSlider section (works for BOTH regular models AND Orchestrator planners!)
  const effCtx = getActiveEffortContext(props);
  const nativeEfforts = ['Minimal', 'Low', 'Medium', 'High', 'Extra High', 'xhigh', 'Max'].filter((lvl) =>
    effCtx.pool.some((item: any) => !item.disabled && modelFamily(String(item.label || '')) === effCtx.activeFamily && new RegExp(`\\b${lvl.replace(/\s+/g, '\\s+')}\\b`, 'i').test(String(item.label || ''))),
  );
  if (nativeEfforts.length > 0 || options.length === 0) {
    const levels = nativeEfforts.length > 0 ? nativeEfforts : ['Low', 'Medium', 'High', 'Extra High'];
    const activeEffort = extractEffortName(effCtx.activeLabel) || agyActiveEffort || 'Medium';
    const sliderEl = createZcodeThoughtSlider({
      levels,
      activeLevel: activeEffort,
      highspeed: agyZcodeHighspeed,
      onChange: (nextLevel) => {
        agyActiveEffort = nextLevel;
        void setAntigravityEffort(nextLevel).then((ok) => {
          if (ok) morphToZcodeDesktop();
        });
      },
    });
    const hsRow = document.createElement('button');
    hsRow.type = 'button';
    hsRow.className = 'agy-zc-pop-item';
    hsRow.style.cssText = 'border-top:1px solid rgba(255,255,255,0.08);border-radius:0;padding:8px 12px;';
    hsRow.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;color:${agyZcodeHighspeed ? '#c4b5fd' : '#a3a3a3'};">${ZCODE_ICONS.zap}<span>High-Speed style</span></span><span style="font-size:11px;color:${agyZcodeHighspeed ? '#a78bfa' : '#737373'};">${agyZcodeHighspeed ? 'ON' : 'OFF'}</span>`;
    hsRow.addEventListener('click', () => {
      agyZcodeHighspeed = !agyZcodeHighspeed;
      document.getElementById('agy-zc-model-btn')?.classList.toggle('is-highspeed', agyZcodeHighspeed);
      pop.remove();
      openZcodeThoughtPopover(anchor);
    });
    pop.append(div, sliderEl, hsRow);
  }

  // 3. View Usage + Plan Footer (mirrors native 2.40.0)
  const usageDiv = document.createElement('div');
  usageDiv.className = 'agy-zc-pop-divider';
  const usageWrap = document.createElement('div');
  usageWrap.className = 'agy-zc-pop-list';
  const usageRow = document.createElement('button');
  usageRow.type = 'button';
  usageRow.className = 'agy-zc-pop-item';
  usageRow.innerHTML = `<span style="display:inline-flex;align-items:center;gap:7px;">${ZCODE_ICONS.gauge || ''}<span>${agyEsc(t('viewUsage'))}</span></span><span style="opacity:.55;">›</span>`;
  usageRow.addEventListener('click', (ev) => {
    ev.stopPropagation();
    closeAll();
    openInsightsPopover('quotas', anchor);
  });
  usageWrap.append(usageRow);
  pop.append(usageDiv, usageWrap);

  if (planMeta.planName) {
    const planDiv = document.createElement('div');
    planDiv.className = 'agy-zc-pop-divider';
    const planBtn = document.createElement('button');
    planBtn.type = 'button';
    planBtn.className = 'agy-zc-plan-footer';
    planBtn.innerHTML = `<span class="agy-model-plan-meta"><span class="agy-model-plan-name">${agyEsc(planMeta.planName)}</span>${planMeta.planSubtitle ? `<span class="agy-model-plan-sub">${agyEsc(planMeta.planSubtitle)}</span>` : ''}</span><span class="agy-zc-plan-btn">${agyEsc(planMeta.buttonText)}</span>`;
    planBtn.addEventListener('click', () => {
      pop.remove();
      openPlanUpgradeUri(planMeta.uri);
    });
    pop.append(planDiv, planBtn);
  }
  document.body.append(pop);
  const close = (ev: Event) => {
    if (!pop.isConnected) {
      document.getElementById('agy-zc-orchestrator-submenu')?.remove();
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
      return;
    }
    if ((ev instanceof KeyboardEvent && ev.key === 'Escape') ||
      (ev instanceof MouseEvent
        && !pop.contains(ev.target as Node)
        && !document.getElementById('agy-zc-orchestrator-submenu')?.contains(ev.target as Node)
        && !(ev.target as Element)?.closest('#agy-zc-model-btn'))) {
      closeAll();
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
  }, 0);
}

function morphToZcodeDesktop(): void {
  if (isAuthOrOnboardingScreen()) { suspendCustomUiForAuthScreen(); return; }
  if (!document.documentElement.classList.contains('agy-theme-zcode')) {
    document.documentElement.classList.add('agy-theme-zcode');
  }
  if (!document.body.classList.contains('agy-theme-zcode')) {
    document.body.classList.add('agy-theme-zcode');
  }
  ensureSharedUiStyles();
  attachClaudeDelegation();

  // 1. Sidebar Top (Z logo + <- -> + green update circle) + Primary Nav + Real User Footer
  const nav = document.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"]')
    || document.querySelector<HTMLElement>('aside[aria-label*="Sidebar" i], [role="navigation"][aria-label*="Sidebar" i]');
  if (nav) {
    let sbTop = document.getElementById('agy-zcode-sidebar-top');
    if (!sbTop) {
      sbTop = document.createElement('div');
      sbTop.id = 'agy-zcode-sidebar-top';
      sbTop.innerHTML = `
        <button type="button" class="agy-zc-logo-mark" id="agy-zc-ui-switcher" title="${agyEsc(t('switchUi'))}" style="border:none;cursor:pointer;padding:0;">${ZCODE_ICONS.logo}</button>
        <button type="button" class="agy-zc-nav-arrow" id="agy-zc-back" title="Back">${ZCODE_ICONS.arrowLeft}</button>
        <button type="button" class="agy-zc-nav-arrow" id="agy-zc-fwd" title="Forward">${ZCODE_ICONS.arrowRight}</button>
        <button type="button" id="agy-zc-update-circle" data-visible="false" title="${t('updateAvailable')}">${ZCODE_ICONS.refreshCw}</button>
      `;
      nav.prepend(sbTop);
      sbTop.querySelector('#agy-zc-ui-switcher')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openUiSwitcherMenu(e.currentTarget as HTMLElement);
      });
      sbTop.querySelector('#agy-zc-back')?.addEventListener('click', () => window.history.back());
      sbTop.querySelector('#agy-zc-fwd')?.addEventListener('click', () => window.history.forward());
      sbTop.querySelector('#agy-zc-update-circle')?.addEventListener('click', () => {
        const nativeUpdate = findNativeAntigravityUpdateButton();
        if (nativeUpdate) nativeUpdate.click();
      });
    }
    const upCircle = document.getElementById('agy-zc-update-circle');
    if (upCircle) {
      const nativeUpdateBtn = findNativeAntigravityUpdateButton();
      if (nativeUpdateBtn) nativeUpdateBtn.setAttribute('data-agy-native-update-ghost', 'true');
      upCircle.setAttribute('data-visible', nativeUpdateBtn !== null ? 'true' : 'false');
    }

    let sbHeader = document.getElementById('agy-zcode-sidebar-header');
    if (!sbHeader) {
      sbHeader = document.createElement('div');
      sbHeader.id = 'agy-zcode-sidebar-header';
      sbHeader.innerHTML = `
        <button type="button" class="agy-zc-nav-btn" id="agy-zc-new-task">
          <span class="agy-zc-nav-left">${ZCODE_ICONS.plusCircle}<span>New task</span></span>
          <span class="agy-zc-shortcut">Ctrl+N</span>
        </button>
        <button type="button" class="agy-zc-nav-btn" id="agy-zc-nav-auto">
          <span class="agy-zc-nav-left">${ZCODE_ICONS.calendarClock}<span>Automations</span></span>
        </button>
        <button type="button" class="agy-zc-nav-btn" id="agy-zc-nav-plugins">
          <span class="agy-zc-nav-left">${ZCODE_ICONS.pluginGrid}<span>Plugin Marketplace</span></span>
        </button>
      `;
      sbTop.after(sbHeader);
      sbHeader.querySelector('#agy-zc-new-task')?.addEventListener('click', () => handleNewConversation());
      sbHeader.querySelector('#agy-zc-nav-auto')?.addEventListener('click', () => {
        document.querySelector<HTMLElement>('[data-testid="automations-button"]')?.click();
      });
      sbHeader.querySelector('#agy-zc-nav-plugins')?.addEventListener('click', (e) => {
        void openMcpConnectorsPopover(e.currentTarget as HTMLElement);
      });
    }

    let sbFooter = document.getElementById('agy-zcode-sidebar-footer');
    if (!sbFooter) {
      sbFooter = document.createElement('div');
      sbFooter.id = 'agy-zcode-sidebar-footer';
      sbFooter.innerHTML = `
        <button type="button" class="agy-zc-user-btn" id="agy-zc-user-profile" title="Account &amp; Theme Switcher">
          <span class="agy-zc-avatar" id="agy-zc-user-avatar">AG</span>
          <span data-agy-account-name style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>
        </button>
        <div class="agy-zc-footer-icons">
          <button type="button" class="agy-zc-foot-icon" id="agy-zc-foot-limits" title="Limits">${ZCODE_ICONS.smartphone}</button>
          <button type="button" class="agy-zc-foot-icon" id="agy-zc-foot-settings" title="Settings">${ZCODE_ICONS.settings}</button>
        </div>
      `;
      nav.append(sbFooter);
      sbFooter.querySelector('#agy-zc-user-profile')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openZcodeProfileMenu(e.currentTarget as HTMLElement);
      });
      sbFooter.querySelector('#agy-zc-foot-limits')?.addEventListener('click', () => openInsightsFn?.('quotas'));
      sbFooter.querySelector('#agy-zc-foot-settings')?.addEventListener('click', () => openSettingsDialog());
    }
    syncClaudeIdentity();
  }

  const sidebarCollapsed = !nav || (nav.style.display === 'none' || (nav.getBoundingClientRect().width > 0 && nav.getBoundingClientRect().width <= 24));
  document.body.classList.toggle('agy-zcode-sidebar-collapsed', sidebarCollapsed);

  syncNativeErrorCards();
  const isNonChatRoute = /^\/(?:settings|automations|customizations|sidecars)/i.test(location.pathname);
  const hasMessages = nativeControlState?.existingConversation === true
    || Array.from(document.querySelectorAll(
      '[data-testid="user-message"], [data-testid="assistant-message"], [data-testid="user-input-step"], [data-testid="planner-response-text"], [data-testid="virtuoso-item-list"] > *, [class*="chat-scroll"] > *, [data-message-id], [data-turn-content], [data-agy-native-error-card="true"]',
    )).some((el) => !el.closest('[role="navigation"]'));
  const isEmptyNewChat = !isNonChatRoute && !hasMessages && !isOrchestratorOrSwarmViewActive();
  document.body.setAttribute('data-agy-zcode-new-chat', isEmptyNewChat ? 'true' : 'false');
  document.body.setAttribute('data-agy-running', nativeControlState?.running === true ? 'true' : 'false');

  // 2. Inset Main Card Top-Right Controls (? >_ Sidebar - □ ×) & Wireframe Z Watermark
  const zcMain = document.querySelector<HTMLElement>('main');
  if (zcMain) {
    let mainCtrls = document.getElementById('agy-zcode-main-controls');
    if (!mainCtrls) {
      mainCtrls = document.createElement('div');
      mainCtrls.id = 'agy-zcode-main-controls';
      mainCtrls.innerHTML = `
        <button type="button" class="agy-zc-icon-btn" id="agy-zc-ctrl-help" title="Limits &amp; Help">${ZCODE_ICONS.helpCircle}</button>
        <button type="button" class="agy-zc-icon-btn" id="agy-zc-ctrl-term" title="Terminal">${ZCODE_ICONS.terminal}</button>
        <button type="button" class="agy-zc-icon-btn" id="agy-zc-ctrl-sidebar" title="Toggle Sidebar">${ZCODE_ICONS.sidebar}</button>
        <button type="button" class="agy-zc-icon-btn agy-zc-win-btn" aria-label="Minimize" data-agy-window-action="minimize"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M1.5 6h9"/></svg></button>
        <button type="button" class="agy-zc-icon-btn agy-zc-win-btn" aria-label="Maximize or restore" data-agy-window-action="maximize"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.1"><rect x="2" y="2" width="8" height="8" rx="0.5"/></svg></button>
        <button type="button" class="agy-zc-icon-btn agy-zc-win-btn" aria-label="Close window" data-agy-window-action="close"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><path d="m2.5 2.5 7 7m0-7-7 7"/></svg></button>
      `;
      zcMain.prepend(mainCtrls);
      mainCtrls.querySelector('#agy-zc-ctrl-help')?.addEventListener('click', () => openInsightsFn?.('quotas'));
      mainCtrls.querySelector('#agy-zc-ctrl-term')?.addEventListener('click', () => {
        const termBtn = document.querySelector<HTMLElement>('[data-testid="toggle-terminal-button"]')
          || document.querySelector<HTMLElement>('button[data-testid="toggle-terminal"]')
          || document.querySelector<HTMLElement>('button[aria-label*="Terminal" i]:not([id^="agy-"])')
          || document.querySelector<HTMLElement>('button[title*="Terminal" i]:not([id^="agy-"])');
        if (termBtn) termBtn.click();
        else document.dispatchEvent(new KeyboardEvent('keydown', { key: '`', code: 'Backquote', ctrlKey: true, bubbles: true, cancelable: true }));
      });
      mainCtrls.querySelector('#agy-zc-ctrl-sidebar')?.addEventListener('click', () => {
        const native = document.querySelector<HTMLButtonElement>('[data-testid="sidebar-toggle"]')
          || document.querySelector<HTMLButtonElement>('button[aria-label*="sidebar" i]:not([id^="agy-"])');
        if (native) native.click();
        else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', code: 'KeyB', ctrlKey: true, bubbles: true }));
      });
    }

    let watermark = document.getElementById('agy-zcode-watermark');
    if (isEmptyNewChat) {
      if (!watermark) {
        watermark = document.createElement('div');
        watermark.id = 'agy-zcode-watermark';
        watermark.innerHTML = ZCODE_WATERMARK_SVG;
        zcMain.prepend(watermark);
      }
    } else if (watermark) {
      watermark.remove();
    }
  }

  // 3. Greeting + Attached "Select project v" Strip + Composer Footer + 4 Quick Chips
  const inputBox = document.getElementById('antigravity.agentSidePanelInputBox');
  if (isNonChatRoute) {
    document.getElementById('agy-zcode-welcome')?.remove();
    document.getElementById('agy-zcode-project-strip')?.remove();
    document.getElementById('agy-zcode-quick-chips')?.remove();
    document.getElementById('agy-zcode-watermark')?.remove();
  }
  if (inputBox && !isNonChatRoute) {

    let welcome = document.getElementById('agy-zcode-welcome');
    if (isEmptyNewChat) {
      if (!welcome) {
        welcome = document.createElement('div');
        welcome.id = 'agy-zcode-welcome';
        welcome.innerHTML = `<h2><span class="agy-zc-welcome-text">${zcodeTimeGreeting()}</span></h2>`;
        inputBox.before(welcome);
      }
    } else if (welcome) {
      welcome.remove();
    }

    let projStrip = document.getElementById('agy-zcode-project-strip');
    if (!projStrip) {
      projStrip = document.createElement('div');
      projStrip.id = 'agy-zcode-project-strip';
      projStrip.innerHTML = `
        <button type="button" class="agy-zc-proj-btn" id="agy-zc-select-project">
          ${ZCODE_ICONS.folder}
          <span id="agy-zc-project-label">Select project</span>
          ${ZCODE_ICONS.chevronDown}
        </button>
      `;
      inputBox.before(projStrip);
      projStrip.querySelector('#agy-zc-select-project')?.addEventListener('click', (e) => {
        e.stopPropagation();
        void openCodexProjectsDropdown(e.currentTarget as HTMLElement);
      });
    } else if (projStrip.nextElementSibling !== inputBox) {
      inputBox.before(projStrip);
    }
    const curWs = collectWorkspacePaths()[0]?.name || '';
    const projLabel = document.getElementById('agy-zc-project-label');
    const wantProj = curWs && curWs !== 'Choose project' ? curWs : 'Select project';
    if (projLabel && projLabel.textContent !== wantProj) projLabel.textContent = wantProj;

    let footer = document.getElementById('agy-zcode-composer-footer');
    if (!footer) {
      footer = document.createElement('div');
      footer.id = 'agy-zcode-composer-footer';
      footer.innerHTML = `
        <div class="agy-zc-footer-left">
          <button type="button" class="agy-zc-text-btn" id="agy-zc-attach-btn" title="Attach file">${ZCODE_ICONS.plus}</button>
          <button type="button" class="agy-zc-text-btn agy-zc-access-btn" id="agy-zc-access-btn" title="Permissions">${ZCODE_ICONS.shieldAlert}<span id="agy-zc-access-label">Full access</span>${ZCODE_ICONS.chevronDown}</button>
        </div>
        <div class="agy-zc-footer-right">
          <button type="button" id="agy-zc-context-btn" title="Context &amp; Token Usage"></button>
          <button type="button" class="agy-zc-text-btn" id="agy-zc-model-btn" title="Model &amp; Reasoning Effort"><span class="agy-zc-hs-label" id="agy-zc-model-label">Manage models</span></button>
          <button type="button" id="agy-zc-send-btn" data-has-text="false" title="Send">${ZCODE_ICONS.arrowUp}</button>
        </div>
      `;
      inputBox.append(footer);
      footer.querySelector('#agy-zc-context-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openInsightsPopover('context', e.currentTarget as HTMLElement);
      });
      footer.querySelector('#agy-zc-attach-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const fileInput = inputBox.querySelector<HTMLInputElement>('input[type="file"]:not([webkitdirectory])')
          || document.querySelector<HTMLInputElement>('input[type="file"]:not([webkitdirectory])');
        if (fileInput) { fileInput.click(); return; }
        const attachBtn = inputBox.querySelector<HTMLButtonElement>('[data-testid="add-context-button"],[data-testid="attach-button"]')
          || inputBox.querySelector<HTMLButtonElement>('button[aria-label*="Attach" i]:not([id^="agy-"]), button[aria-label*="Add context" i]:not([id^="agy-"]), button[aria-label*="Mention" i]:not([id^="agy-"])')
          || document.querySelector<HTMLButtonElement>('[data-testid="attach-button"], button[aria-label*="Attach" i]:not([id^="agy-"])');
        attachBtn?.click();
      });
      footer.querySelector('#agy-zc-access-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const perm = document.querySelector<HTMLElement>('[data-testid="permissions-selector-trigger"]')
          || document.querySelector<HTMLElement>('[data-testid="permission-mode-button"]');
        perm?.click();
        syncPermissionsControl();
        setTimeout(syncPermissionsControl, 0);
        setTimeout(syncPermissionsControl, 80);
      });
      footer.querySelector('#agy-zc-model-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openZcodeThoughtPopover(e.currentTarget as HTMLElement);
      });
      footer.querySelector('#agy-zc-send-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const cancelCandidate = document.querySelector<HTMLButtonElement>('button[data-tooltip-id="input-send-button-cancel-tooltip"]');
        const cancelVisible = !!cancelCandidate && cancelCandidate.style.display !== 'none' && !cancelCandidate.hidden && cancelCandidate.getAttribute('aria-hidden') !== 'true';
        const isRunNow = nativeControlState?.running === true || cancelVisible;
        if (isRunNow) {
          const stopBtn = inputBox.querySelector<HTMLButtonElement>('button[data-tooltip-id="input-send-button-cancel-tooltip"]')
            || inputBox.querySelector<HTMLButtonElement>('button[aria-label*="Stop" i]:not([id^="agy-"]), button[aria-label*="Cancel" i]:not([id^="agy-"])')
            || document.querySelector<HTMLButtonElement>('button[data-tooltip-id="input-send-button-cancel-tooltip"]');
          stopBtn?.click();
          return;
        }
        const nativeSend = inputBox.querySelector<HTMLButtonElement>('button[data-tooltip-id="input-send-button-send-tooltip"]')
          || document.querySelector<HTMLButtonElement>('button[data-tooltip-id="input-send-button-send-tooltip"]')
          || inputBox.querySelector<HTMLButtonElement>('button[type="submit"]:not([id^="agy-"]), button[aria-label*="Send" i]:not([id^="agy-"])');
        if (nativeSend && !nativeSend.disabled) {
          nativeSend.click();
          return;
        }
        const editor = inputBox.querySelector<HTMLElement>('[contenteditable="true"], textarea, [role="textbox"]');
        if (editor) {
          editor.focus();
          editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
        }
      });
    }

    // Sync real active model name (Icon | Model, effort level stays in Thought Slider, never next to model name)
    const modelProps = getModelFiberProps();
    const allZcOptions: NativeModelOptionEntry[] = Array.isArray(modelProps?.modelOptions) ? modelProps.modelOptions : [];
    recordOfficialModelIcons(modelProps?.selectedModel, allZcOptions);
    const rawModelLabel = String(modelProps?.selectedModel?.label || '').trim();
    const displayModel = rawModelLabel ? (modelFamily(rawModelLabel) || rawModelLabel) : 'Manage models';
    const zcModelLabel = document.getElementById('agy-zc-model-label');
    if (zcModelLabel && zcModelLabel.textContent !== displayModel) zcModelLabel.textContent = displayModel;
    const zcModelBtn = document.getElementById('agy-zc-model-btn');
    if (zcModelBtn) {
      zcModelBtn.classList.toggle('is-highspeed', agyZcodeHighspeed);
      const zcIconHtml = rawModelLabel
        ? renderOfficialModelIcon(rawModelLabel, 14, {
            iconDetails: modelProps?.selectedModel?.iconDetails,
            allOptions: allZcOptions,
            reserveSlot: false,
          })
        : '';
      let zcIcon = document.getElementById('agy-zc-model-icon');
      if (zcIconHtml) {
        if (!zcIcon) {
          zcIcon = document.createElement('span');
          zcIcon.id = 'agy-zc-model-icon';
          zcIcon.className = 'agy-zc-model-icon-slot';
          zcIcon.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';
          zcModelBtn.prepend(zcIcon);
        }
        if (zcIcon.dataset.agyModelKey !== zcIconHtml) {
          zcIcon.dataset.agyModelKey = zcIconHtml;
          zcIcon.innerHTML = zcIconHtml;
        }
      } else {
        zcIcon?.remove();
      }
    }

    let quickChips = document.getElementById('agy-zcode-quick-chips');
    if (isEmptyNewChat) {
      if (!quickChips) {
        quickChips = document.createElement('div');
        quickChips.id = 'agy-zcode-quick-chips';
        quickChips.innerHTML = `
          <button type="button" class="agy-zc-quick-chip" style="--zc-wf-delay:0s" data-prompt="Write a concise weekly summary of recent project progress">${ZCODE_ICONS.alarmClock}<span>Weekly Summary</span></button>
          <button type="button" class="agy-zc-quick-chip" style="--zc-wf-delay:0.045s" data-prompt="Find and fix the latest build or runtime error in this workspace">${ZCODE_ICONS.bug}<span>Error Fix</span></button>
          <button type="button" class="agy-zc-quick-chip" style="--zc-wf-delay:0.09s" data-prompt="Create a structured presentation deck for this project">${ZCODE_ICONS.presentation}<span>PPT Creation</span></button>
          <button type="button" class="agy-zc-quick-chip" style="--zc-wf-delay:0.135s" data-prompt="Schedule a background maintenance task for this repository">${ZCODE_ICONS.moon}<span>Idle-time task</span></button>
        `;
        inputBox.after(quickChips);
        quickChips.querySelectorAll<HTMLButtonElement>('.agy-zc-quick-chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            const promptText = chip.dataset.prompt || '';
            const editor = inputBox.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
            if (editor && promptText) {
              editor.focus();
              if ('value' in editor) {
                (editor as HTMLTextAreaElement).value = promptText;
                editor.dispatchEvent(new Event('input', { bubbles: true }));
              } else {
                document.execCommand('insertText', false, promptText);
              }
            }
          });
        });
      }
    } else if (quickChips) {
      quickChips.remove();
    }

    const zcSend = footer.querySelector<HTMLButtonElement>('#agy-zc-send-btn');
    if (zcSend) {
      const isRun = nativeControlState?.running === true;
      const wantHtml = isRun ? ZCODE_ICONS.stop : ZCODE_ICONS.arrowUp;
      if (zcSend.innerHTML !== wantHtml) zcSend.innerHTML = wantHtml;
      const editor = inputBox.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
      const rawText = editor && 'value' in editor ? (editor as HTMLTextAreaElement).value : (editor?.textContent || '');
      zcSend.setAttribute('data-has-text', isRun || rawText.trim().length > 0 ? 'true' : 'false');
    }
    applyThemedPlaceholder(inputBox, 'Ask ZCode anything, @ to add context, / for commands or capabilities');
  }

  hideNativeChromeElements('data-agy-zcode-hide');
  markNativeTopRightGhosts(true);
  syncComposerFrost();
  syncZcodeActivity();
  syncZcodeContextPill();
  syncLiveTurnTelemetry();
  syncPermissionsControl();
  syncChatRowActions();
  markSidebarRowActions();
  syncProjectBadges();
  syncInsightsUi();
  syncCoworkView();
  syncLocalizedStrings();
  syncCustomSidebarResizer('zcode');
}

function applyZcodeTheme(enable: boolean): void {
  closeInsightsPopover?.();
  let styleEl = document.getElementById('agy-zcode-desktop-theme');
  if (enable) {
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'agy-zcode-desktop-theme';
      styleEl.textContent = ZCODE_DESKTOP_CSS;
      document.head.append(styleEl);
    }
    morphToZcodeDesktop();
  } else {
    styleEl?.remove();
    document.documentElement.classList.remove('agy-theme-zcode');
    document.body?.classList.remove('agy-theme-zcode', 'agy-zcode-sidebar-collapsed');
    document.body?.removeAttribute('data-agy-zcode-new-chat');
    document.body?.removeAttribute('data-agy-running');
    document.getElementById('agy-zcode-sidebar-top')?.remove();
    document.getElementById('agy-zcode-sidebar-header')?.remove();
    document.getElementById('agy-zcode-sidebar-footer')?.remove();
    document.getElementById('agy-zcode-main-controls')?.remove();
    document.getElementById('agy-zcode-watermark')?.remove();
    document.getElementById('agy-zcode-welcome')?.remove();
    document.getElementById('agy-zcode-project-strip')?.remove();
    document.getElementById('agy-zcode-composer-footer')?.remove();
    document.getElementById('agy-zcode-quick-chips')?.remove();
    document.getElementById('agy-zcode-activity')?.remove();
    document.getElementById('agy-zc-thought-popover')?.remove();
    document.getElementById('agy-zc-profile-popover')?.remove();
    document.getElementById('agy-project-modal-overlay')?.remove();
    document.getElementById('agy-chat-context-menu')?.remove();
    document.getElementById('agy-connectors-popover')?.remove();
    if (!document.body?.classList.contains('agy-theme-claude') && !document.body?.classList.contains('agy-theme-codex')) {
      clearCustomSidebarResizer();
    }
    document.querySelectorAll('.agy-cx-dropdown').forEach((el) => el.remove());
    document.querySelectorAll('[data-agy-zcode-hide]').forEach((el) => el.removeAttribute('data-agy-zcode-hide'));
    markNativeTopRightGhosts(false);
    document.querySelectorAll('[data-agy-permissions-menu]').forEach((el) => el.removeAttribute('data-agy-permissions-menu'));
    if (!document.body?.classList.contains('agy-theme-claude') && !document.body?.classList.contains('agy-theme-codex')) {
      restoreNativePlaceholders();
    }
    ensureSharedUiStyles();
    syncCoworkView();
    syncProjectBadges();
    syncChatRowActions();
    syncInsightsUi();
    syncPermissionsControl();
  }
}

function openSettingsDialog(): void {
  const allBtns = Array.from(document.querySelectorAll('button'));
  const btn = allBtns.find(b => b.textContent?.trim() === 'Settings' && !b.closest('#agy-claude-user-menu'));
  if (btn) {
    btn.click();
    return;
  }
  document.dispatchEvent(new KeyboardEvent('keydown', { key: ',', code: 'Comma', ctrlKey: true, bubbles: true }));
}

function setClaudeMode(mode: ClaudeMode): void {
  if (mode === 'chat') mode = 'code';
  agyCurrentMode = mode;
  try { if (mode !== 'home') localStorage.setItem('agy_claude_mode', mode); } catch {}
  document.body.classList.remove('agy-mode-home', 'agy-mode-code', 'agy-mode-chat');
  document.body.classList.add(mode === 'home' ? 'agy-mode-home' : 'agy-mode-code');

  const pills = document.querySelectorAll('.agy-mode-pill');
  pills.forEach((p) => {
    const isTarget = p.getAttribute('data-mode') === mode;
    if (p.classList.contains('active') !== isTarget) p.classList.toggle('active', isTarget);
  });

  syncCoworkView();
  const textarea = document.querySelector('div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"], div[id="antigravity.agentSidePanelInputBox"] textarea');
  if (textarea) {
    const ph = mode === 'code' ? 'Describe a task or ask a question' : 'Write a message...';
    if ('placeholder' in textarea) (textarea as HTMLTextAreaElement).placeholder = ph;
    textarea.setAttribute('data-placeholder', ph);
  }

  document.querySelectorAll('.agy-claude-disclaimer, #agy-claude-disclaimer').forEach(d => {
    const targetDisp = mode === 'code' ? 'none' : 'block';
    if ((d as HTMLElement).style.display !== targetDisp) (d as HTMLElement).style.display = targetDisp;
  });
}

function handleNewConversation(): void {
  const realNav = document.querySelector('div[role="navigation"][aria-label="Sidebar"]');
  const origNew = (realNav?.querySelector('a[href="/"], a[aria-label*="New Conversation"]') || document.querySelector('[data-testid="new-conversation-button"]')) as HTMLElement | null;
  if (origNew) {
    origNew.click();
  } else {
    window.location.href = '/';
  }
}

function syncClaudeSettingsSkin(): void {
  const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Settings"]');
  if (!dialog) return;
  const general = dialog.querySelector<HTMLElement>('[data-testid="settings-nav-item-General"]');
  if (!general) return;
  let row = general.parentElement;
  while (row && row !== dialog) {
    const style = getComputedStyle(row);
    if (style.display.includes('flex') && style.flexDirection === 'row' && row.children.length >= 2) break;
    row = row.parentElement;
  }
  if (!row) return;
  const sidebar = Array.from(row.children).find((child) => child.contains(general)) as HTMLElement | undefined;
  if (!sidebar) return;
  sidebar.setAttribute('data-agy-settings-sidebar', 'true');
  row.setAttribute('data-agy-settings-layout','true');
  const navColumn = sidebar.querySelector<HTMLElement>('.bg-sidebar') ?? sidebar;
  const isCodexLayout = document.body.classList.contains('agy-theme-codex');
  if (!isCodexLayout) {
    dialog.querySelector('#agy-settings-back')?.remove();
    sidebar.querySelector('#agy-settings-profile')?.remove();
    sidebar.querySelector('[data-agy-profile-source]')?.removeAttribute('data-agy-profile-source');
  }
  if (isCodexLayout && !dialog.querySelector('#agy-settings-back')) {
    const back = document.createElement('button');
    back.type = 'button';
    back.id = 'agy-settings-back';
    back.textContent = '←   Вернуться в приложение';
    back.addEventListener('click', () => {
      const close = dialog.querySelector<HTMLElement>('button[aria-label^="Close" i],button[title^="Close" i],[data-testid="settings-close-button"]');
      if (close) close.click();
      else back.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', code:'Escape', bubbles:true, cancelable:true}));
    });
    navColumn.prepend(back);
  }
  for (const child of Array.from(row.children)) if (child !== sidebar) child.setAttribute('data-agy-settings-content', 'true');
  const nativeSearch = sidebar.querySelector<HTMLInputElement>('input[type="search"]:not(#agy-settings-search), input[placeholder*="Search" i]:not(#agy-settings-search), input[placeholder="Поиск настроек"]:not(#agy-settings-search)');
  let search = sidebar.querySelector<HTMLInputElement>('#agy-settings-search');
  if (nativeSearch) {
    // Antigravity 2.40 already renders its own Settings search bar — never render a duplicate (Photo 7).
    sidebar.querySelector('#agy-settings-search-wrap')?.remove();
    search = null;
  } else if (!search) {
    const wrapper = document.createElement('label'); wrapper.id = 'agy-settings-search-wrap';
    wrapper.innerHTML = `${CLAUDE_ICONS.search}<input id="agy-settings-search" type="search" placeholder="Search" aria-label="Search settings sections">`;
    const backButton = navColumn.querySelector('#agy-settings-back');
    if (backButton) backButton.after(wrapper);
    else navColumn.prepend(wrapper);
    search = wrapper.querySelector('input')!;
    search.addEventListener('input', () => syncClaudeSettingsSkin());
    search.addEventListener('keydown', (event) => { if (event.key === 'Escape' && search!.value) { event.preventDefault(); event.stopPropagation(); search!.value = ''; syncClaudeSettingsSkin(); } });
  }
  const codexSettings = isCodexLayout;
  const labels: Record<string,string> = {
    General:'Общие', 'General+':'Общие+', Application:'Приложение', Appearance:'Внешний вид', Shortcuts:'Сочетания клавиш',
    Notifications:'Уведомления', Models:'Модели', Browser:'Браузер', Conversations:'Чаты', UI:'Интерфейс',
  };
  if (codexSettings) {
    const input = nativeSearch || search;
    if (input && input.placeholder !== 'Поиск настроек') input.placeholder = 'Поиск настроек';
    const email = Array.from(sidebar.querySelectorAll<HTMLElement>('span,div')).find(el => !el.childElementCount && el.textContent?.includes('@'));
    const account = email?.closest<HTMLElement>('button,[role="button"],.cursor-pointer');
    const header = sidebar.querySelector('h1');
    if (header && !sidebar.querySelector('#agy-settings-profile')) {
      const profile = document.createElement('button');
      profile.id = 'agy-settings-profile';
      profile.type = 'button';
      profile.textContent = claudeDisplayName;
      profile.dataset.initial = claudeDisplayName.slice(0,1).toUpperCase();
      profile.onclick = () => {
        if (account?.isConnected) account.click();
        else sidebar.querySelector<HTMLElement>('#agy-tab-general-plus')?.click();
      };
      header.before(profile);
      if (account && !account.contains(header)) account.dataset.agyProfileSource = 'true';
    }
    const copy: Record<string,string> = {
      ...labels, Settings:'Приложение', Projects:'Проекты', 'Not in Project':'Без проекта',
      'Manage your notification preferences.':'Выберите, какие уведомления вы хотите получать и каким способом',
      'Configure the agent’s visual theme and display preferences.':'Выберите цвета и шрифты для оформления приложения',
      "Configure the agent's visual theme and display preferences.":'Выберите цвета и шрифты для оформления приложения',
      'Enable notifications for agent':'Уведомления на рабочем столе',
      'System notifications when your action is needed or the agent finishes.':'Уведомлять, когда требуется ваше действие или агент завершает работу.',
      Sound:'Звук', 'Enable sounds for agent':'Звук уведомлений', 'Play sounds when your action is needed or the agent finishes.':'Воспроизводить звук, когда требуется ваше действие или агент завершает работу.',
      Volume:'Громкость', Chat:'Чат', 'Conversation steps':'Шаги диалога', 'Choose how much detail is shown during a conversation.':'Выберите уровень детализации шагов в чате.',
      Theme:'Цветовой режим', Contrast:'Контрастность', Font:'Шрифт', 'Font size':'Размер шрифта', 'Seasonal touches':'Сезонные эффекты', 'Dark Theme':'Тёмная тема', 'Light Theme':'Светлая тема',
    };
    for (const el of dialog.querySelectorAll<HTMLElement>('h1,h2,h3,[data-agy-settings-content] :is(p,span,div)')) {
      if (el.childElementCount || el.closest('button,[contenteditable],#agy-general-plus-panel,#agy-ui-studio-panel')) continue;
      const key = el.textContent?.trim() || '';
      if (Object.prototype.hasOwnProperty.call(copy,key)) el.textContent = copy[key];
    }
  }
  const query = search?.value.toLocaleLowerCase().trim() || '';
  for (const button of Array.from(sidebar.querySelectorAll<HTMLElement>('[data-testid^="settings-nav-item-"]'))) {
    if (!button.querySelector('svg')) {
      const name = button.dataset.testid || '';
      const svg = /Notifications/.test(name) ? CLAUDE_ICONS.cxBell : /Appearance/.test(name) ? CLAUDE_ICONS.splitView : /Browser/.test(name) ? CLAUDE_ICONS.globe : /General|App/.test(name) ? CLAUDE_ICONS.gear : /Model/.test(name) ? CLAUDE_ICONS.code : /Appearance/.test(name) ? CLAUDE_ICONS.splitView : /Shortcuts/.test(name) ? CLAUDE_ICONS.code : /Account/.test(name) ? CLAUDE_ICONS.globe : /Feedback/.test(name) ? CLAUDE_ICONS.info : CLAUDE_ICONS.folder;
      const template = document.createElement('template'); template.innerHTML = svg || CLAUDE_ICONS.gear;
      const icon = template.content.firstElementChild!; icon.setAttribute('aria-hidden', 'true'); icon.classList.add('agy-settings-nav-icon'); button.prepend(icon);
    }
    const title = labels[button.textContent?.trim() || ''];
    const caption = button.querySelector<HTMLElement>('span.truncate');
    if (codexSettings && title && caption && caption.dataset.agyCaption !== title) caption.dataset.agyCaption = title;
    const hidden = !!query && !button.textContent?.toLocaleLowerCase().includes(query) && !title?.toLocaleLowerCase().includes(query);
    if (hidden) button.setAttribute('data-agy-settings-filtered', 'true'); else button.removeAttribute('data-agy-settings-filtered');
  }
}

function isOwnedUiMutationTarget(element: HTMLElement | null): boolean {
  return !!element && element !== document.body && !!element.closest('[id^="agy-"], [data-agy-plus], .agy-chat-plus-btn, .agy-project-badge');
}

function resolveCodexPermissionPreset(nativeLabel: string): 'request_review' | 'auto' | 'turbo' {
  const s = nativeLabel.toLowerCase();
  if (/request\s*review|ask|запраш|review/.test(s)) return 'request_review';
  if (/turbo|full|полн/.test(s)) return 'turbo';
  return 'auto';
}

function selectNativePermissionPreset(preset: 'request_review' | 'auto' | 'turbo'): void {
  const native = document.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]');
  if (!native || native.disabled) return;
  const candidates = preset === 'auto' ? ['auto', 'default'] : [preset];
  const dispatchClick = () => {
    const controls = native.getAttribute('aria-controls');
    const menu = (controls ? document.getElementById(controls) : null)
      || document.querySelector<HTMLElement>('[role="menu"]:has([data-testid^="permissions-preset-option-"])');
    if (!menu) return false;
    const option = candidates.map((id) => menu.querySelector<HTMLElement>(`[data-testid="permissions-preset-option-${id}"]`)).find(Boolean) || null;
    if (!option || option.hasAttribute('data-disabled') || option.getAttribute('aria-disabled') === 'true') return false;
    option.click();
    return true;
  };
  if (dispatchClick()) {
    setTimeout(syncPermissionsControl, 20);
    setTimeout(syncPermissionsControl, 120);
    return;
  }
  // Open native menu silently for a single tick to dispatch the real Antigravity preset option.
  document.body.setAttribute('data-agy-perm-dispatching', 'true');
  native.click();
  let tries = 0;
  const finish = () => {
    const done = dispatchClick();
    if (done || ++tries >= 6) {
      if (!done && native.getAttribute('aria-expanded') === 'true') native.click();
      setTimeout(() => {
        document.body.removeAttribute('data-agy-perm-dispatching');
        syncPermissionsControl();
      }, 24);
      setTimeout(syncPermissionsControl, 140);
      return;
    }
    setTimeout(finish, 18);
  };
  setTimeout(finish, 12);
}

function openCodexPermissionsPopover(anchor: HTMLElement): void {
  const existing = document.getElementById('agy-codex-permissions-popover');
  if (existing) { existing.remove(); return; }
  const native = document.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]');
  const currentPreset = resolveCodexPermissionPreset(native?.textContent?.trim() || '');
  const pop = document.createElement('div');
  pop.id = 'agy-codex-permissions-popover';
  pop.className = 'agy-cx-perm-popover';
  pop.setAttribute('role', 'menu');
  pop.setAttribute('aria-label', t('permTitle'));

  const header = document.createElement('div');
  header.className = 'agy-cx-perm-header';
  const titleSpan = document.createElement('span');
  titleSpan.className = 'agy-cx-perm-title';
  titleSpan.textContent = t('permTitle');
  const learnBtn = document.createElement('button');
  learnBtn.type = 'button';
  learnBtn.className = 'agy-cx-perm-learn';
  learnBtn.textContent = t('permLearnMore');
  learnBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    pop.remove();
    const settingsBtn = document.querySelector<HTMLButtonElement>('[data-testid="settings-button"]');
    settingsBtn?.click();
  });
  header.append(titleSpan, learnBtn);
  pop.append(header);

  const items: Array<{
    preset: 'request_review' | 'auto' | 'turbo';
    icon: string;
    title: string;
    desc: string;
    tone: 'default' | 'warning';
  }> = [
    {
      preset: 'request_review',
      icon: CODEX_OFFICIAL_ICONS.handStop16,
      title: t('permAskTitle'),
      desc: t('permAskDesc'),
      tone: 'default',
    },
    {
      preset: 'auto',
      icon: CODEX_OFFICIAL_ICONS.shieldTerminal20,
      title: t('permAutoTitle'),
      desc: t('permAutoDesc'),
      tone: 'default',
    },
    {
      preset: 'turbo',
      icon: CODEX_OFFICIAL_ICONS.shieldWarning20,
      title: t('permFullTitle'),
      desc: t('permFullDesc'),
      tone: 'warning',
    },
  ];

  const list = document.createElement('div');
  list.className = 'agy-cx-perm-list';
  items.forEach((item, index) => {
    const selected = currentPreset === item.preset;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'agy-cx-perm-opt';
    btn.setAttribute('role', 'menuitemradio');
    btn.setAttribute('aria-checked', String(selected));
    btn.setAttribute('data-perm-preset', item.preset);
    btn.setAttribute('data-tone', item.tone);
    btn.setAttribute('data-selected', String(selected));
    btn.dataset.permShortcut = String(index + 1);
    btn.innerHTML = `<span class="agy-cx-perm-icon" aria-hidden="true">${item.icon}</span><span class="agy-cx-perm-copy"><span class="agy-cx-perm-name">${agyEsc(item.title)}</span><span class="agy-cx-perm-desc">${agyEsc(item.desc)}</span></span><span class="agy-cx-perm-check" aria-hidden="true">${selected ? CODEX_OFFICIAL_ICONS.check16 : ''}</span>`;
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      pop.remove();
      selectNativePermissionPreset(item.preset);
    });
    list.append(btn);
  });
  pop.append(list);

  document.body.append(pop);
  const rect = anchor.getBoundingClientRect();
  const popWidth = Math.min(600, window.innerWidth - 24);
  pop.style.left = `${Math.max(10, Math.min(window.innerWidth - popWidth - 10, rect.left))}px`;
  pop.style.bottom = `${Math.max(10, window.innerHeight - rect.top + 8)}px`;

  const close = (event: Event) => {
    if (pop.isConnected && event instanceof KeyboardEvent && !event.ctrlKey && !event.metaKey && !event.altKey && /^[1-3]$/.test(event.key)) {
      const targetBtn = pop.querySelector<HTMLButtonElement>(`[data-perm-shortcut="${event.key}"]`);
      if (targetBtn) { event.preventDefault(); event.stopPropagation(); targetBtn.click(); }
      return;
    }
    if (
      !pop.isConnected
      || (event instanceof KeyboardEvent && event.key === 'Escape')
      || (event instanceof MouseEvent && !pop.contains(event.target as Node) && !(event.target as Element)?.closest('#agy-pill-permissions'))
    ) {
      pop.remove();
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
  }, 0);
}

function syncPermissionsControl(): void {
  const native = document.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]');
  const isCodex = document.body.classList.contains('agy-theme-codex');
  const isZcode = document.body.classList.contains('agy-theme-zcode');
  const themed = document.body.classList.contains('agy-theme-claude') || isCodex || isZcode;
  const pill = (isZcode ? document.getElementById('agy-zc-access-btn') : document.getElementById('agy-pill-permissions')) as HTMLButtonElement | null;
  if (!pill || !native || !themed) {
    const sharedPill = document.getElementById('agy-pill-permissions') as HTMLButtonElement | null;
    if (sharedPill && (!themed || isZcode || !native)) sharedPill.hidden = true;
    document.getElementById('agy-codex-permissions-popover')?.remove();
    document.querySelectorAll('[data-agy-permissions-menu]').forEach((element) => element.removeAttribute('data-agy-permissions-menu'));
    return;
  }
  pill.hidden = false; pill.disabled = native.disabled;
  const rawLabel = native.textContent?.trim() || 'Mode';
  const preset = resolveCodexPermissionPreset(rawLabel);
  const label = isCodex
    ? (preset === 'turbo' ? t('permFullTitle') : preset === 'request_review' ? t('permAskTitle') : /^plan/i.test(rawLabel) ? rawLabel : t('permAutoTitle'))
    : rawLabel;
  const zcodeLabel = isZcode ? document.getElementById('agy-zc-access-label') : null;
  if (zcodeLabel) {
    if (zcodeLabel.textContent !== label) zcodeLabel.textContent = label;
  } else if (pill.textContent !== label) {
    pill.textContent = label;
  }
  const permKind = /^plan/i.test(rawLabel) ? 'plan' : preset === 'request_review' ? 'ask' : preset === 'auto' ? 'auto' : 'full';
  if (pill.getAttribute('data-perm') !== permKind) pill.setAttribute('data-perm', permKind);
  pill.setAttribute('aria-label', native.getAttribute('aria-label') || `Agent permissions: ${label}`);
  pill.setAttribute('aria-haspopup', 'menu');
  const codexOpen = isCodex && !!document.getElementById('agy-codex-permissions-popover');
  pill.setAttribute('aria-expanded', isCodex ? String(codexOpen) : (native.getAttribute('aria-expanded') || 'false'));
  const controls = native.getAttribute('aria-controls');
  if (controls) pill.setAttribute('aria-controls', controls); else pill.removeAttribute('aria-controls');
  const menu = controls ? document.getElementById(controls) : null;
  const positioner = menu?.parentElement;
  if (menu?.getAttribute('role') === 'menu' && positioner) {
    const rect = pill.getBoundingClientRect();
    positioner.setAttribute('data-agy-permissions-menu', 'true');
    const values = { left: `${Math.max(8, Math.min(rect.left, innerWidth - 262))}px`, bottom: `${Math.max(8, innerHeight - rect.top + 6)}px` };
    for (const [name, value] of Object.entries(values)) if (positioner.style.getPropertyValue(`--agy-mode-${name}`) !== value) positioner.style.setProperty(`--agy-mode-${name}`, value);
  }
}


function syncEnvironmentControl(): void {
  const themed = document.body.classList.contains('agy-theme-claude') || document.body.classList.contains('agy-theme-codex');
  const host = document.getElementById('agy-claude-project-pills') || document.getElementById('agy-codex-project-pills');
  const nativeEnvironment = document.querySelector<HTMLButtonElement>('button[aria-label="Select Environment"]');
  const nativeBranch = document.querySelector<HTMLButtonElement>('button[aria-label="Select Default Branch"]');
  if (!themed || !host) {
    document.querySelectorAll('[data-agy-workspace-popup],[data-agy-workspace-positioner]').forEach(element => {
      element.removeAttribute('data-agy-workspace-popup'); element.removeAttribute('data-agy-workspace-positioner');
    });
    return;
  }
  const sync = (kind: 'environment'|'branch', native: HTMLButtonElement|null) => {
    const id = `agy-project-${kind}-btn`;
    let pill = document.getElementById(id) as HTMLButtonElement|null;
    if (!native) { pill?.remove(); return; }
    if (!pill) {
      pill=document.createElement('button');pill.type='button';pill.id=id;pill.className='agy-project-pill';
      pill.innerHTML=`<span data-agy-workspace-icon aria-hidden="true"></span><span data-agy-workspace-label></span>`;
      if(kind==='environment'){
        host.insertBefore(pill,host.firstChild);
      }else if(host.id==='agy-codex-project-pills'){
        const folderBtn=document.getElementById('agy-project-folder-btn');
        if(folderBtn)folderBtn.after(pill);else host.append(pill);
      }else{
        host.insertBefore(pill,document.getElementById('agy-project-folder-btn'));
      }
      pill.addEventListener('click',event=>{
        event.stopPropagation();
        const target=document.querySelector<HTMLButtonElement>(kind==='environment'?'button[aria-label="Select Environment"]':'button[aria-label="Select Default Branch"]');
        target?.click();syncEnvironmentControl();setTimeout(syncEnvironmentControl,0);setTimeout(syncEnvironmentControl,80);
      });
    }
    const label=native.textContent?.trim()|| (kind==='environment'?'Local':'Branch');
    const text=pill.querySelector('[data-agy-workspace-label]')!;if(text.textContent!==label)text.textContent=label;
    const icon=pill.querySelector('[data-agy-workspace-icon]')!;
    const source=native.querySelector('svg');
    const drawing=source?.outerHTML||'';if(icon.innerHTML!==drawing)icon.innerHTML=drawing;
    pill.disabled=native.disabled;pill.setAttribute('aria-label',`${kind==='environment'?'Workspace environment':'Default branch'}: ${label}`);pill.setAttribute('aria-haspopup',native.getAttribute('aria-haspopup')||'dialog');pill.setAttribute('aria-expanded',native.getAttribute('aria-expanded')||'false');
    const controlled=native.getAttribute('aria-controls');if(controlled)pill.setAttribute('aria-controls',controlled);else pill.removeAttribute('aria-controls');
    if(native.getAttribute('aria-expanded')!=='true')return;
    let menu:HTMLElement|null=controlled?document.getElementById(controlled):null;
    if(!menu&&kind==='environment')menu=[...document.querySelectorAll<HTMLElement>('[role="dialog"]')].find(element=>[...element.querySelectorAll('button')].some(button=>button.textContent?.trim()==='New Worktree'))||null;
    if(!menu&&kind==='branch')menu=document.querySelector('[data-testid="branch-option"]')?.closest<HTMLElement>('[role="listbox"]')||null;
    if(!menu)return;
    const surface=menu.closest<HTMLElement>('[data-side]')||menu;
    const positioner=surface.parentElement!;
    surface.setAttribute('data-agy-workspace-popup',kind);positioner.setAttribute('data-agy-workspace-positioner',kind);
    const rect=pill.getBoundingClientRect();
    for(const [name,value] of Object.entries({left:`${Math.max(8,Math.min(rect.left,innerWidth-220))}px`,bottom:`${Math.max(8,innerHeight-rect.top+6)}px`})){
      if(positioner.style.getPropertyValue(`--agy-workspace-${name}`)!==value)positioner.style.setProperty(`--agy-workspace-${name}`,value);
    }
    if(kind==='environment')for(const button of surface.querySelectorAll('button'))button.toggleAttribute('data-agy-selected-environment',button.textContent?.trim()===label);
  };
  sync('environment',nativeEnvironment);sync('branch',nativeBranch);
}

function syncProjectPickerAnchor(): void {
  const native = document.querySelector<HTMLButtonElement>('[data-testid="project-selector-trigger"]');
  const anchor = document.getElementById('agy-project-folder-btn');
  if (!native) return;
  const themed = document.body.classList.contains('agy-theme-claude') || document.body.classList.contains('agy-theme-codex');
  if (!anchor || !themed) {
    if (native.hasAttribute('data-agy-project-anchor')) {
      if (native.dataset.agyVirtualAnchor) {
        Reflect.deleteProperty(native, 'getBoundingClientRect');
        delete native.dataset.agyVirtualAnchor;
      }
      native.removeAttribute('data-agy-project-anchor');
      native.tabIndex = 0;
    }
    return;
  }
  const rect = anchor.getBoundingClientRect();
  for (const [name, value] of Object.entries({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })) {
    const property = `--agy-project-${name}`;
    const pixels = `${value}px`;
    if (native.style.getPropertyValue(property) !== pixels) native.style.setProperty(property, pixels);
  }
  // Floating UI measures the trigger even when its native toolbar is display:none.
  if (!native.dataset.agyVirtualAnchor && !Object.hasOwnProperty.call(native,'getBoundingClientRect')) {
    native.dataset.agyVirtualAnchor = 'true';
    native.getBoundingClientRect = () => document.getElementById('agy-project-folder-btn')?.getBoundingClientRect()
      ?? HTMLElement.prototype.getBoundingClientRect.call(native);
  }
  native.setAttribute('data-agy-project-anchor', 'true');
  native.tabIndex = -1;
  anchor.setAttribute('aria-haspopup', 'menu');
  anchor.setAttribute('aria-expanded', native.getAttribute('aria-expanded') || 'false');
  const controls = native.getAttribute('aria-controls');
  if (controls) anchor.setAttribute('aria-controls', controls);
  else anchor.removeAttribute('aria-controls');
}

function updateEnterBtnState(): void {
  const inputBox = document.getElementById('antigravity.agentSidePanelInputBox');
  if (!inputBox) return;
  updateClawdVisibility(inputBox);

  const btn = inputBox.querySelector('.agy-enter-btn') as HTMLElement | null;
  if (!btn) return;

  const cancelTrigger = inputBox.querySelector('button[data-tooltip-id="input-send-button-cancel-tooltip"]') as HTMLElement | null;
  // The native cancel button is hidden by our theme, even during generation.
  const isGenerating = cancelTrigger !== null;

  if (isGenerating) {
    if (!btn.classList.contains('is-generating')) {
      btn.classList.add('is-generating');
      btn.innerHTML = CLAUDE_ICONS.stop;
      btn.title = 'Stop response';
    }
    return;
  }

  if (btn.classList.contains('is-generating')) {
    btn.classList.remove('is-generating');
    btn.innerHTML = CLAUDE_ICONS.enter;
    btn.title = 'Send (Enter)';
  }

  const ta = inputBox.querySelector('textarea, [contenteditable="true"]') as HTMLElement | null;
  const val = ('value' in (ta || {}) ? (ta as HTMLTextAreaElement).value : ta?.textContent) || '';
  const hasText = val.trim().length > 0;
  if (btn.classList.contains('active') !== hasText) btn.classList.toggle('active', hasText);

  const lines = val.split('\n').length;
  const isMulti = lines > 1 || val.length > 80;
  if (btn.classList.contains('multiline') !== isMulti) btn.classList.toggle('multiline', isMulti);
}

// ─── Attach Popover Menu (PLUS BUTTON) ─────────────────────────────────
function openClaudePlusPopover(): void {
  let pop = document.getElementById('agy-claude-plus-popover');
  if (pop) { pop.remove(); return; }

  const btnAttach = document.getElementById('agy-btn-attach');
  pop = document.createElement('div');
  pop.id = 'agy-claude-plus-popover';
  pop.className = 'agy-claude-popover';
  pop.style.width = '230px';

  pop.innerHTML = `
    <button type="button" class="agy-menu-item" id="agy-plus-opt-files">
      ${CLAUDE_ICONS.paperclip}
      <span>Add files or photos</span>
      <span class="agy-menu-shortcut">Ctrl+U</span>
    </button>
    <button type="button" class="agy-menu-item" id="agy-plus-opt-folder">
      ${CLAUDE_ICONS.folder}
      <span>Add folder</span>
    </button>
    <div class="agy-menu-divider"></div>
    <button type="button" class="agy-menu-item" id="agy-plus-opt-slash">
      ${CLAUDE_ICONS.slash}
      <span>Slash commands</span>
    </button>
    <button type="button" class="agy-menu-item" id="agy-plus-opt-connectors">
      ${CLAUDE_ICONS.connectors}
      <span>Manage connectors</span>
    </button>
    <button type="button" class="agy-menu-item" id="agy-plus-opt-plugins">
      ${CLAUDE_ICONS.plugin}
      <span>Add plugins</span>
    </button>
  `;
  document.body.append(pop);

  if (btnAttach) {
    const rect = btnAttach.getBoundingClientRect();
    pop.style.left = `${Math.max(10, rect.left)}px`;
    pop.style.bottom = `${window.innerHeight - rect.top + 8}px`;
  }

  pop.querySelector('#agy-plus-opt-files')?.addEventListener('click', (e) => {
    e.stopPropagation();
    pop?.remove();
    const composer = document.getElementById('antigravity.agentSidePanelInputBox');
    const fileInput = composer?.querySelector<HTMLInputElement>('input[type="file"]:not([webkitdirectory])')
      || document.querySelector<HTMLInputElement>('input[type="file"]:not([webkitdirectory])');
    fileInput?.click();
  });

  pop.querySelector('#agy-plus-opt-folder')?.addEventListener('click', (e) => {
    e.stopPropagation();
    pop?.remove();
    openProjectModal(document.body.classList.contains('agy-theme-codex') ? 'codex' : 'claude', 'open');
  });

  pop.querySelector('#agy-plus-opt-slash')?.addEventListener('click', (e) => {
    e.stopPropagation();
    pop?.remove();
    const ta = document.querySelector('div[id="antigravity.agentSidePanelInputBox"] textarea, div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"]') as HTMLElement | null;
    if (ta) {
      ta.focus();
      if ('value' in ta) {
        (ta as HTMLTextAreaElement).value = '/';
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        document.execCommand('insertText', false, '/');
      }
    }
  });

  pop.querySelector('#agy-plus-opt-connectors')?.addEventListener('click', (e) => {
    e.stopPropagation();
    pop?.remove();
    void openMcpConnectorsPopover(document.getElementById('agy-btn-attach'));
  });

  pop.querySelector('#agy-plus-opt-plugins')?.addEventListener('click', (e) => {
    e.stopPropagation();
    pop?.remove();
    const customizeBtn = document.getElementById('agy-nav-customize');
    if (customizeBtn) customizeBtn.click();
  });

  const closeHandler = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!pop?.contains(target) && !target?.closest('#agy-btn-attach')) {
      pop?.remove();
      document.removeEventListener('click', closeHandler);
    }
  };
  setTimeout(() => document.addEventListener('click', closeHandler), 50);
}

// ─── Top Chrome Hamburger Menu Popover ─────────────────────────────────
function openHamburgerMenu(): void {
  let pop = document.getElementById('agy-claude-hamburger-menu');
  if (pop) { pop.remove(); return; }

  const btnMenu = document.getElementById('agy-top-menu-btn');
  pop = document.createElement('div');
  pop.id = 'agy-claude-hamburger-menu';
  pop.className = 'agy-claude-popover';
  pop.style.width = '200px';

  pop.innerHTML = `
    <button type="button" class="agy-menu-item" id="agy-hmenu-new">
      ${CLAUDE_ICONS.plus}
      <span>New session</span>
      <span class="agy-menu-shortcut">Ctrl+N</span>
    </button>
    <button type="button" class="agy-menu-item" id="agy-hmenu-open">
      ${CLAUDE_ICONS.folder}
      <span>Open folder...</span>
      <span class="agy-menu-shortcut">Ctrl+O</span>
    </button>
    <div class="agy-menu-divider"></div>
    <button type="button" class="agy-menu-item" id="agy-hmenu-settings">
      ${CLAUDE_ICONS.gear}
      <span>Settings</span>
      <span class="agy-menu-shortcut">Ctrl+,</span>
    </button>
  `;
  document.body.append(pop);

  if (btnMenu) {
    const rect = btnMenu.getBoundingClientRect();
    pop.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 208))}px`;
    pop.style.right = 'auto';
    pop.style.top = `${rect.bottom + 6}px`;
  }

  pop.querySelector('#agy-hmenu-new')?.addEventListener('click', () => { pop?.remove(); handleNewConversation(); });
  pop.querySelector('#agy-hmenu-open')?.addEventListener('click', () => {
    pop?.remove();
    openProjectModal('claude', 'open');
  });
  pop.querySelector('#agy-hmenu-settings')?.addEventListener('click', () => { pop?.remove(); openSettingsDialog(); });

  const closeHandler = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!pop?.contains(target) && !target?.closest('#agy-top-menu-btn')) {
      pop?.remove();
      document.removeEventListener('click', closeHandler);
    }
  };
  setTimeout(() => document.addEventListener('click', closeHandler), 50);
}

// ─── Global Event Delegation (Attached ONCE) ───────────────────────────
let claudeDelegationAttached = false;
function attachClaudeDelegation(): void {
  if (claudeDelegationAttached) return;
  claudeDelegationAttached = true;
  window.addEventListener('resize', syncProjectPickerAnchor);
  window.addEventListener('resize', syncEnvironmentControl);
  // Native inactive window chrome dimming (matches Claude Desktop & Codex Desktop)
  document.documentElement.dataset.windowActive = document.hasFocus?.() === false ? 'false' : 'true';
  window.addEventListener('focus', () => { document.documentElement.dataset.windowActive = 'true'; });
  window.addEventListener('blur', () => { document.documentElement.dataset.windowActive = 'false'; });
  document.addEventListener('keydown', (event) => {
    // Ctrl+K / Cmd+K quick search in Codex Desktop
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k' && document.body.classList.contains('agy-theme-codex')) {
      const searchBtn = document.getElementById('agy-cx-search-btn');
      if (searchBtn) {
        event.preventDefault(); event.stopPropagation();
        const existing = document.getElementById('agy-cx-filter-input') as HTMLInputElement | null;
        if (existing) existing.focus();
        else searchBtn.click();
        return;
      }
    }
    if (event.key === 'Escape' && document.getElementById('agy-codex-search-wrap')) {
      document.getElementById('agy-codex-search-wrap')?.remove();
      document.querySelectorAll<HTMLElement>('[data-testid="conversation-row-sidebar"]').forEach(r => { r.style.display = ''; });
      return;
    }
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || !/^[1-3]$/.test(event.key) || !document.body.classList.contains('agy-theme-claude')) return;
    const native = document.querySelector('[data-testid="permissions-selector-trigger"]');
    const controls = native?.getAttribute('aria-controls');
    const menu = controls ? document.getElementById(controls) : null;
    if (native?.getAttribute('aria-expanded') !== 'true' || !menu?.closest('[data-agy-permissions-menu]')) return;
    const keyIdx = Number(event.key) - 1;
    const candidates = keyIdx === 1 ? ['auto', 'default'] : [keyIdx === 0 ? 'request_review' : 'turbo'];
    const option = candidates.map((id) => menu.querySelector<HTMLElement>(`[data-testid="permissions-preset-option-${id}"]`)).find(Boolean) || null;
    if (!option || option.hasAttribute('data-disabled') || option.getAttribute('aria-disabled') === 'true') return;
    event.preventDefault(); event.stopPropagation(); option.click();
  }, true);
  window.addEventListener('resize', syncPermissionsControl);
  window.addEventListener('scroll', syncPermissionsControl, true);
  window.addEventListener('resize', syncClaudeHeader);
  window.addEventListener('resize', clearIncomingTextEffects);
  window.addEventListener('scroll', clearIncomingTextEffects, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearIncomingTextEffects(); });
  window.addEventListener('pagehide', () => {
    if (claudeActivityTimer) clearInterval(claudeActivityTimer);
    claudeActivityTimer = undefined; streamEffectsObserver?.disconnect(); clearIncomingTextEffects();
  }, { once: true });
  window.addEventListener('scroll', syncProjectPickerAnchor, true);

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const windowAction = target.closest('[data-agy-window-action]')?.getAttribute('data-agy-window-action');
    if (windowAction && ['minimize', 'maximize', 'close'].includes(windowAction)) {
      e.stopPropagation();
      const script = windowAction === 'maximize'
        ? '(async () => { const api = window.electronNative; if (await api.isMaximized()) api.unmaximize(); else api.maximize(); })()'
        : `window.electronNative?.${windowAction}?.()`;
      void webFrame?.executeJavaScript?.(script).catch((error) => console.warn('[Antigravity+] Window action failed', error));
      return;
    }

    const navActions: Record<string, string> = {
      'agy-nav-history': '[data-testid="history-button"]',
      'agy-nav-scheduled': '[data-testid="automations-button"]',
      'agy-nav-customize': 'a[href="/customizations"]',
      'agy-nav-projects': '[data-testid="project-header"], [data-testid="sidebar-add-project-button"]',
    };
    for (const [id, selector] of Object.entries(navActions)) {
      if (target.closest(`#${id}`)) {
        e.stopPropagation();
        if (id === 'agy-nav-projects') {
          openProjectModal(document.body.classList.contains('agy-theme-codex') ? 'codex' : 'claude', 'create');
          return;
        }
        const native = document.querySelector<HTMLElement>(selector);
        native?.click();
        return;
      }
    }

    // 1. Mode Switcher
    const modeBtn = target.closest('.agy-mode-pill') as HTMLElement | null;
    if (modeBtn) {
      const mode = modeBtn.getAttribute('data-mode') as ClaudeMode;
      if (mode) setClaudeMode(mode);
      return;
    }

    // 2. New Chat
    if (target.closest('#agy-claude-new-btn')) {
      if (agyCurrentMode === 'home') { void coworkView?.navigate(); return; }
      handleNewConversation();
      return;
    }

    // 3. User Card Menu Trigger
    if (target.closest('#agy-claude-user-card')) {
      e.stopPropagation();
      toggleUserMenu();
      return;
    }

    // 4. Composer Pill Triggers
    if (target.closest('#agy-pill-model')) {
      e.stopPropagation();
      if (document.body.classList.contains('agy-theme-codex')) openClaudeEffortPopover();
      else openClaudeModelPopover();
      return;
    }
    if (target.closest('#agy-pill-effort')) {
      e.stopPropagation();
      openClaudeEffortPopover();
      return;
    }
    if (target.closest('#agy-pill-context')) {
      e.stopPropagation();
      toggleContextPopover();
      return;
    }
    if (target.closest('#agy-pill-permissions')) {
      e.stopPropagation();
      const pill = target.closest('#agy-pill-permissions') as HTMLElement;
      if (document.body.classList.contains('agy-theme-codex')) {
        openCodexPermissionsPopover(pill);
        syncPermissionsControl();
        return;
      }
      document.querySelector<HTMLButtonElement>('[data-testid="permissions-selector-trigger"]')?.click();
      syncPermissionsControl(); setTimeout(syncPermissionsControl, 0); setTimeout(syncPermissionsControl, 80);
      return;
    }
    if (target.closest('#agy-btn-attach')) {
      e.stopPropagation();
      openClaudePlusPopover();
      return;
    }

    // 5. In-composer enter / stop button
    if (target.closest('.agy-enter-btn')) {
      e.stopPropagation();
      const inputBox = document.getElementById('antigravity.agentSidePanelInputBox');
      if (!inputBox) return;

      const cancelTrigger = inputBox.querySelector('button[data-tooltip-id="input-send-button-cancel-tooltip"]') as HTMLButtonElement | null;
      if (cancelTrigger) {
        cancelTrigger.click();
        return;
      }

      const sendTrigger = inputBox.querySelector('button[data-tooltip-id="input-send-button-send-tooltip"]') as HTMLButtonElement | null;
      if (sendTrigger) {
        sendTrigger.click();
      } else {
        const ta = inputBox.querySelector('textarea, [contenteditable="true"]') as HTMLElement | null;
        if (ta) {
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
        }
      }
      setTimeout(updateEnterBtnState, 60);
      return;
    }

    // 6. Top Chrome Buttons
    if (target.closest('#agy-top-menu-btn')) {
      e.stopPropagation();
      const nativeMenu = document.querySelector('button[data-testid="titlebar-more-actions"]') as HTMLButtonElement | null;
      if (nativeMenu) {
        nativeMenu.click();
      } else {
        openHamburgerMenu();
      }
      return;
    }
    if (target.closest('#agy-top-sidebar-btn')) {
      e.stopPropagation();
      const realToggle = (
        document.querySelector('button[data-testid="sidebar-toggle"]')
        || document.querySelector('button[aria-label="Toggle Sidebar"]:not([id^="agy-"])')
        || document.querySelector('button[aria-label*="sidebar"]:not([id^="agy-"])')
      ) as HTMLButtonElement | null;
      if (realToggle && !realToggle.closest('[id^="agy-"]')) {
        realToggle.click();
      } else {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', code: 'KeyB', ctrlKey: true, bubbles: true }));
      }
      return;
    }
    if (target.closest('#agy-top-back-btn')) {
      e.stopPropagation();
      window.history.back();
      return;
    }
    if (target.closest('#agy-top-fwd-btn')) {
      e.stopPropagation();
      window.history.forward();
      return;
    }
    if (target.closest('#agy-top-settings-btn')) {
      e.stopPropagation();
      openSettingsDialog();
      return;
    }
    if (target.closest('#agy-top-term-btn')) {
      e.stopPropagation();
      const nativeTerm = document.querySelector<HTMLElement>('[data-testid="toggle-terminal-button"]')
        || document.querySelector<HTMLElement>('button[data-testid="toggle-terminal"]')
        || document.querySelector<HTMLElement>('button[aria-label*="Terminal" i]:not([id^="agy-"])')
        || document.querySelector<HTMLElement>('button[title*="Terminal" i]:not([id^="agy-"])');
      if (nativeTerm && !nativeTerm.closest('[id^="agy-"]')) {
        nativeTerm.click();
      } else {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: '`', code: 'Backquote', ctrlKey: true, bubbles: true }));
      }
      return;
    }
  }, true);
}


// Shared data and controls for native Antigravity and the optional Claude skin.
let insightsData: any = null;
let insightsPending: Promise<void> | undefined;
let insightsReadAt = 0;
let insightsReadKey = '';
let openInsightsFn: ((tab?: 'context'|'usage'|'quotas'|'storage'|'continue'|'history') => void) | undefined;
const tokenNumber = (value: number) => new Intl.NumberFormat('en-US', { notation: value >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value);
const spaceNumber = (value: number) => value >= 1073741824 ? `${(value/1073741824).toFixed(1)} GB` : value >= 1048576 ? `${(value/1048576).toFixed(1)} MB` : `${Math.ceil(value/1024)} KB`;
function insightNode(tag: string, text = '', className = ''): HTMLElement {
  const node = document.createElement(tag); node.textContent = text; node.className = className; return node;
}
function insightRow(parent: HTMLElement, label: string, value: string): HTMLElement {
  const row = insightNode('div', '', 'agy-insight-row'); row.append(insightNode('span',label),insightNode('strong',value)); parent.append(row); return row;
}
async function refreshInsights(force = false): Promise<void> {
  const id = nativeControlState?.conversationId || (/^\/c\/([a-f0-9-]{36})/i.exec(location.pathname)?.[1] || '');
  const key = `${id}/${chatHistoryRange}`;
  if (insightsPending) { await insightsPending; if (insightsReadKey !== key) return refreshInsights(force); return; }
  if (!force && insightsReadKey === key && Date.now()-insightsReadAt < 15000) return;
  insightsPending = (async () => {
    try {
      const data = await ipcRenderer.invoke('telemetry:read', { conversationId:id, days:chatHistoryRange });
      if ((nativeControlState?.conversationId || (/^\/c\/([a-f0-9-]{36})/i.exec(location.pathname)?.[1] || '')) !== id || chatHistoryRange !== Number(key.split('/').pop())) return;
      insightsData = data; insightsReadKey = key; insightsReadAt = Date.now();
      syncInsightsUi();
      const welcome = document.querySelector<HTMLElement>('[data-agy-new-chat]') || document.getElementById('agy-native-history-host');
      if (welcome) renderChatHistoryOverview(welcome);
    } catch { insightsData = { success:false, error:'Local statistics could not be read.' }; }
    finally { insightsPending = undefined; }
  })();
  return insightsPending;
}
function contextLabel(): string {
  const context = insightsData?.context;
  if (!context) return 'Context';
  return `Context ${Math.round(context.used/context.limit*100)}%`;
}
function renderContextDetails(parent: HTMLElement): void {
  const context = insightsData?.context;
  if (!context) {
    parent.append(insightNode('p', insightsData?.success === false ? insightsData.error : 'No saved context metadata for this conversation yet. Send a message or refresh after the model starts.'));
    return;
  }
  insightRow(parent,'Context window',`${tokenNumber(context.used)} / ${tokenNumber(context.limit)}`);
  const meter = document.createElement('progress'); meter.max=context.limit; meter.value=Math.min(context.limit,context.used); meter.setAttribute('aria-label','Estimated context window usage'); parent.append(meter);
  const fraction = context.used/context.limit;
  parent.append(insightNode('p',fraction>=0.9 ? 'Context is nearly full. Antigravity may compress earlier details.' : fraction>=0.8 ? 'Context is filling up. Consider continuing in a new chat.' : 'Server estimate from the latest saved model call.','agy-insight-note'));
  insightRow(parent,'Model',context.model);
  insightRow(parent,'Saved',new Date(context.savedAt).toLocaleString());
  insightRow(parent,'Context reductions',String(context.reductions));
  for (const [name,value] of [['Fresh input',context.usage.input],['Cached input',context.usage.cached],['Output',context.usage.output],['Thinking · included in output',context.usage.thinking]] as [string,number][]) insightRow(parent,name,tokenNumber(value));
  if (context.timeline?.length>1) {
    const bars=insightNode('div','','agy-context-timeline');bars.setAttribute('role','img');bars.setAttribute('aria-label','Context window across recent model calls');
    for(const point of context.timeline){const bar=insightNode('span');bar.style.height=`${Math.max(2,Math.min(100,point.used/point.limit*100))}%`;bar.title=`Call ${point.index+1}: ${tokenNumber(point.used)} / ${tokenNumber(point.limit)}`;bars.append(bar);}parent.append(bars);
  }
  parent.append(insightNode('p','Context reductions can also result from pruning; they are not proof of a full compaction. Counts reflect saved calls, not live tokenization.','agy-insight-note'));
}

let closeInsightsPopover: (() => void) | undefined;
function openInsightsPopover(initial: 'context'|'usage'|'quotas', preferredAnchor?: HTMLElement): void {
  const previous = document.getElementById('agy-insights-popover');
  if (previous?.dataset.tab === initial && previous.dataset.anchor === (preferredAnchor?.id || 'agy-pill-context')) { closeInsightsPopover?.(); return; }
  closeInsightsPopover?.();
  const claude = document.body.classList.contains('agy-theme-claude') || document.body.classList.contains('agy-theme-codex');
  const anchor = preferredAnchor || document.getElementById(claude ? 'agy-pill-context' : 'agy-native-context');
  if (!anchor) return;
  const pop = insightNode('section'); pop.id = 'agy-insights-popover';
  pop.dataset.anchor = anchor.id; pop.dataset.tab = initial;
  if (claude) pop.className = 'agy-claude-popover';
  pop.setAttribute('role','dialog'); pop.setAttribute('aria-label','Context, usage and account limits');
  anchor.setAttribute('aria-expanded','true'); anchor.setAttribute('aria-controls',pop.id);
  const tabs = insightNode('div','','agy-context-tabs'); tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Context views');
  const pane = insightNode('div','','agy-compact-content'); pane.id='agy-compact-context-content';pane.setAttribute('role','tabpanel');
  pop.append(tabs,pane); document.body.append(pop);
  let active = initial, generation = 0, closed = false;
  const position = () => {
    if (!anchor.isConnected) { close(); return; }
    const rect=anchor.getBoundingClientRect(), width=Math.min(340,window.innerWidth-20);
    pop.style.width=`${width}px`;
    pop.style.left=`${Math.max(10,Math.min(window.innerWidth-width-10,rect.right-width))}px`;
    const above=rect.top-10,below=window.innerHeight-rect.bottom-10;
    const up=above>=160||above>=below;
    pop.style.top=up?'':`${rect.bottom+8}px`;pop.style.bottom=up?`${window.innerHeight-rect.top+8}px`:'';
    pop.style.maxHeight=`${Math.max(80,Math.min(400,up?above:below))}px`;
  };
  const close = () => {
    if (closed) return;closed=true;generation++;pop.remove();anchor.setAttribute('aria-expanded','false');anchor.removeAttribute('aria-controls');
    document.removeEventListener('click',outside,true);document.removeEventListener('keydown',keydown);window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);
    if(closeInsightsPopover===close)closeInsightsPopover=undefined;
  };
  const outside = (event:Event) => {if(!pop.contains(event.target as Node)&&!anchor.contains(event.target as Node))close();};
  const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();close();anchor.focus();}};
  closeInsightsPopover=close;
  const render=async(next:typeof active)=>{
    active=next;pop.dataset.tab=next;const request=++generation;
    tabs.querySelectorAll<HTMLButtonElement>('button').forEach(button=>{const selected=button.dataset.tab===active;button.classList.toggle('active',selected);button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;});
    pane.replaceChildren(insightNode('p','Loading…','agy-insight-note'));position();
    try {
      if(next==='quotas'){
        const [status, snap]=await Promise.all([poolAPI.getStatus(), fetchCodexUsageSnapshot()]);if(closed||request!==generation)return;pane.replaceChildren();
        const wrap=document.createElement('div');
        wrap.className='agy-limits-wrap';
        const makeLimitItem=(lblText:string,pct:number|null,resetHint?:string)=>{
          const item=document.createElement('div');item.className='agy-limit-item';
          const head=document.createElement('div');head.className='agy-limit-head';
          const l=document.createElement('span');l.className='agy-limit-label';l.textContent=lblText;
          const v=document.createElement('span');v.className='agy-limit-val';
          const lvl=pct===null?'':pct<5?'critical':pct<15?'low':'normal';
          if(pct===null){v.textContent='—';}else{v.textContent=t('leftPct',{n:pct});if(lvl)v.dataset.level=lvl;}
          head.append(l,v);
          item.append(head);
          if(pct!==null){
            const bar=document.createElement('div');bar.className='agy-limit-bar';
            const fill=document.createElement('div');fill.className='agy-limit-bar-fill';
            const usedPct=Math.max(0,Math.min(100,100-pct));
            fill.style.width=`${Math.max(usedPct > 0 ? 4 : 0, usedPct)}%`;
            if(lvl)fill.dataset.level=lvl;
            bar.append(fill);
            item.append(bar);
          }
          if(resetHint){
            const rs=document.createElement('div');rs.className='agy-limit-reset';rs.textContent=t('resetsAt',{t:resetHint});
            item.append(rs);
          }
          return item;
        };
        const gSec=document.createElement('div');gSec.className='agy-limit-group';
        const gTitle=document.createElement('div');gTitle.className='agy-limit-group-title';gTitle.textContent=t('geminiModels');
        gSec.append(gTitle, makeLimitItem(t('fiveHourLimit'),snap.gemini5h,snap.gemini5hReset));
        if(snap.geminiWeekly!==null) gSec.append(makeLimitItem(t('weeklyLimit'),snap.geminiWeekly,snap.geminiWeeklyReset));
        const divEl=document.createElement('div');divEl.className='agy-limit-divider';
        const cSec=document.createElement('div');cSec.className='agy-limit-group';
        const cTitle=document.createElement('div');cTitle.className='agy-limit-group-title';cTitle.textContent=t('claudeGptModels');
        cSec.append(cTitle, makeLimitItem(t('fiveHourLimit'),snap.claudeGpt5h,snap.claudeGpt5hReset));
        if(snap.claudeGptWeekly!==null) cSec.append(makeLimitItem(t('weeklyLimit'),snap.claudeGptWeekly,snap.claudeGptWeeklyReset));
        wrap.append(gSec,divEl,cSec);
        pane.append(wrap);
        if(!snap.rows.length)pane.append(insightNode('p','No saved quota data. Refresh Account Pool in General+.','agy-insight-note'));
        if(status.summary?.checkedAt)pane.append(insightNode('p',`Updated ${new Date(status.summary.checkedAt).toLocaleTimeString()}`,'agy-insight-note'));
      }else{
        await refreshInsights();if(closed||request!==generation)return;pane.replaceChildren();
        if(next==='context'){
          const context=insightsData?.context;
          if(claude){
            const details=document.createElement('details');details.className='agy-claude-context-details';
            const summary=document.createElement('summary');summary.className='agy-claude-context-summary';
            const heading=insightNode('span','','agy-claude-context-heading');heading.append(insightNode('span','Context window'),insightNode('span',context?`${tokenNumber(context.used)} / ${tokenNumber(context.limit)} (${Math.round(context.used/context.limit*100)}%)`:'—','agy-claude-context-count'));
            const chevron=insightNode('span','','agy-claude-context-chevron');chevron.innerHTML='<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';chevron.setAttribute('aria-hidden','true');heading.append(chevron);
            const meter=document.createElement('progress');meter.max=context?.limit||1;meter.value=Math.min(context?.limit||1,context?.used||0);meter.setAttribute('aria-label','Context window used');meter.dataset.level=context&&context.used/context.limit>=.95?'critical':context&&context.used/context.limit>=.8?'warning':'normal';summary.append(heading,meter);details.append(summary);
            if(context){
              const used=insightNode('div','','agy-context-breakdown-row');used.append(insightNode('i','','agy-context-used-swatch'),insightNode('span','Used context'),insightNode('span',tokenNumber(context.used)),insightNode('strong',`${Math.round(context.used/context.limit*100)}%`));
              const free=insightNode('div','','agy-context-breakdown-row');free.append(insightNode('i','','agy-context-free-swatch'),insightNode('span','Free space'),insightNode('span',tokenNumber(Math.max(0,context.limit-context.used))),insightNode('strong',`${Math.max(0,100-context.used/context.limit*100).toFixed(1)}%`));details.append(used,free);
              details.append(insightNode('p','Server estimate. This Antigravity metadata does not include a breakdown by system prompt, MCP tools or memory files.','agy-insight-note'));
              insightRow(details,'Model',context.model);insightRow(details,'Context reductions',String(context.reductions));
              details.append(insightNode('p',`Latest saved call: ${new Date(context.savedAt).toLocaleString()}`,'agy-insight-note'));
            }else details.append(insightNode('p',insightsData?.success===false?insightsData.error:'Available after a model call is saved.','agy-insight-note'));
            pane.append(details);
            const footer=insightNode('div','','agy-context-detail-footer');const button=document.createElement('button');button.type='button';button.textContent='See detailed breakdown';button.setAttribute('aria-expanded','false');button.addEventListener('click',()=>{details.open=!details.open;});
            details.addEventListener('toggle',()=>{button.setAttribute('aria-expanded',String(details.open));button.textContent=details.open?'Hide detailed breakdown':'See detailed breakdown';position();});footer.append(button);pane.append(footer);
          }else{
          insightRow(pane,'Context window',context?`${Math.round(context.used/context.limit*100)}%`:'—');
          const meter=document.createElement('progress');meter.max=context?.limit||1;meter.value=Math.min(context?.limit||1,context?.used||0);meter.setAttribute('aria-label','Context window used');meter.dataset.level=context&&context.used/context.limit>=.95?'critical':context&&context.used/context.limit>=.8?'warning':'normal';pane.append(meter);
          if(context){pane.append(insightNode('p',`${tokenNumber(context.used)} / ${tokenNumber(context.limit)} tokens · server estimate`,'agy-insight-note'));
            if(context.used/context.limit>=.8)pane.append(insightNode('p',context.used>=context.limit?'Context is full. Earlier details may be compressed.':'Approaching the context limit.','agy-insight-note'));
            const details=document.createElement('details');details.append(insightNode('summary','Details'));insightRow(details,'Model',context.model);insightRow(details,'Context reductions',String(context.reductions));details.append(insightNode('p',`Latest saved call: ${new Date(context.savedAt).toLocaleString()}`,'agy-insight-note'));pane.append(details);
          }else pane.append(insightNode('p',insightsData?.success===false?insightsData.error:'Available after a model call is saved.','agy-insight-note'));
          }
        }else{
          const s=insightsData?.summary;
          if(s){for(const [label,value] of [['Fresh input',s.input],['Cached input',s.cached],['Output',s.output],['Thinking',s.thinking],['Model calls',s.calls]] as [string,number][])insightRow(pane,label,tokenNumber(value));
            pane.append(insightNode('p',`${chatHistoryRange?`Past ${chatHistoryRange} days`:'All local history'} · thinking is included in output${s.approximateDates?' · some dates estimated':''}.`,'agy-insight-note'));
          }else pane.append(insightNode('p',insightsData?.error||'No saved usage data.','agy-insight-note'));
        }
      }
    }catch{if(!closed&&request===generation)pane.replaceChildren(insightNode('p','Could not load saved data. Reopen this menu to retry.','agy-insight-note'));}
    position();
  };
  for(const [key,label] of [['context','Context'],['usage','Usage'],['quotas','Limits']] as const){const button=document.createElement('button');button.type='button';button.dataset.tab=key;button.id=`agy-compact-tab-${key}`;button.className='agy-context-tab-btn';button.textContent=label;button.setAttribute('role','tab');button.setAttribute('aria-controls',pane.id);button.addEventListener('click',()=>{pane.setAttribute('aria-labelledby',button.id);void render(key);});tabs.append(button);}
  tabs.addEventListener('keydown',(event:KeyboardEvent)=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const buttons=[...tabs.querySelectorAll<HTMLButtonElement>('button')],index=buttons.findIndex(button=>button.dataset.tab===active);const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowRight'?1:buttons.length-1))%buttons.length;buttons[next].click();buttons[next].focus();});
  pane.setAttribute('aria-labelledby',`agy-compact-tab-${initial}`);
  document.addEventListener('click',outside,true);document.addEventListener('keydown',keydown);window.addEventListener('resize',position);window.addEventListener('scroll',position,true);
  void render(initial);
}

function syncInsightsUi(): void {
  const input = document.querySelector<HTMLElement>('[data-testid="agent-input-box"]');
  if (!input) return;
  if (!document.getElementById('agy-insights-style')) {
    const style=document.createElement('style');style.id='agy-insights-style';style.textContent=`
      #agy-native-insights-controls{display:flex;align-items:center;justify-content:flex-end;gap:10px;font-size:11px;color:var(--muted-foreground,#92918a);padding:3px 2px}
      #agy-native-insights-controls button{color:inherit;background:none;border:0;cursor:pointer;padding:3px}
      body.agy-theme-claude #agy-native-insights-controls, body.agy-theme-codex #agy-native-insights-controls{display:none}
      .agy-insights-content{font-size:12px;line-height:1.55;min-height:100px;overflow-wrap:anywhere}
      .agy-insight-row{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:7px 0;border-bottom:1px solid var(--border,#ffffff12)}
      .agy-insight-row strong{font-weight:500;text-align:right}
      .agy-insight-note{font-size:11px;opacity:.7;margin:10px 0}
      .agy-insights-content progress{width:100%;height:7px;accent-color:var(--primary,#9b8af0);margin-top:12px}
      .agy-context-timeline{display:flex;align-items:flex-end;gap:3px;height:55px;margin-top:16px}.agy-context-timeline span{flex:1;background:var(--primary,#8a82c2);min-width:2px;border-radius:2px 2px 0 0}
      #agy-insights-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:14px}#agy-insights-tabs button{font-size:12px;padding:5px 8px;background:transparent;border:0;border-radius:5px;color:inherit;cursor:pointer}#agy-insights-tabs button[aria-selected=true]{background:var(--secondary,#383837)}
      body:not(.agy-theme-claude) [data-agy-native-home]{padding-top:clamp(12px,8vh,80px)!important;gap:16px!important;overflow:auto}
      body.agy-theme-claude #agy-native-history-host{display:none}

      #agy-pill-context{width:24px!important;min-width:24px!important;height:24px!important;padding:5px!important;display:inline-flex;align-items:center;justify-content:center}
      #agy-insights-popover{position:fixed;z-index:1000000;box-sizing:border-box;padding:10px;border:1px solid var(--border,#ffffff20);border-radius:8px;background:var(--card,var(--background,#202024));color:var(--foreground,#ddd);font-size:12px;line-height:1.45;font-family:inherit;overflow:auto;overscroll-behavior:contain;box-shadow:0 4px 16px #0003}
      body.agy-theme-claude #agy-insights-popover{padding:10px!important;background:#20201e!important;color:#c5c2ba!important;border-color:#ffffff20!important;border-radius:10px!important;gap:0!important}
      #agy-insights-popover .agy-context-tabs{display:flex;background:var(--secondary,#ffffff08);border-radius:5px;padding:2px;gap:2px;margin:0 0 8px}
      #agy-insights-popover .agy-context-tab-btn{flex:1;font-size:11px;font-weight:500;padding:3px 8px;color:var(--muted-foreground,#96958e);border:0;border-radius:4px;background:transparent;cursor:pointer}
      #agy-insights-popover .agy-context-tab-btn.active{background:var(--accent,#ffffff10);color:var(--foreground,#ddd)}
      body.agy-theme-claude #agy-insights-popover .agy-context-tabs{background:#ffffff09}
      body.agy-theme-claude #agy-insights-popover .agy-context-tab-btn.active{background:#383837;color:#e1e0d9}
      #agy-insights-popover .agy-insight-row{padding:3px 0;border:0;gap:10px;font-size:12px;color:inherit}
      #agy-insights-popover .agy-insight-row strong{font-weight:400;max-width:65%;overflow-wrap:anywhere}
      #agy-insights-popover .agy-insight-note{margin:5px 0;font-size:10px;line-height:1.45;color:inherit;opacity:.65}
      #agy-insights-popover progress{display:block;width:100%;height:4px;appearance:none;border:0;border-radius:3px;overflow:hidden;background:#ffffff12;color:#58a6ff;margin:5px 0}
      #agy-insights-popover progress::-webkit-progress-bar{background:#ffffff12;border-radius:3px}
      #agy-insights-popover progress::-webkit-progress-value{background:#58a6ff;border-radius:3px}
      #agy-insights-popover progress[data-level=warning]::-webkit-progress-value{background:#d6b458}
      #agy-insights-popover progress[data-level=critical]::-webkit-progress-value{background:#e05252}

      body.agy-theme-claude #agy-insights-popover .agy-claude-context-details{margin:0;font-size:12px}
      body.agy-theme-claude #agy-insights-popover .agy-claude-context-summary{display:block;list-style:none;cursor:pointer;opacity:1;padding:2px 0}
      body.agy-theme-claude #agy-insights-popover .agy-claude-context-summary::-webkit-details-marker{display:none}
      body.agy-theme-claude #agy-insights-popover .agy-claude-context-heading{display:flex;align-items:center;gap:7px;color:#92918a;line-height:20px}
      body.agy-theme-claude #agy-insights-popover .agy-claude-context-count{margin-left:auto;font-variant-numeric:tabular-nums}
      body.agy-theme-claude #agy-insights-popover .agy-claude-context-chevron{display:inline-block;transition:transform 150ms ease}
      body.agy-theme-claude #agy-insights-popover details[open] .agy-claude-context-chevron{transform:rotate(90deg)}
      body.agy-theme-claude #agy-insights-popover .agy-context-breakdown-row{display:grid;grid-template-columns:10px 1fr auto 42px;align-items:center;gap:6px;padding:3px 0;font-size:12px}
      body.agy-theme-claude #agy-insights-popover .agy-context-breakdown-row>span:nth-last-child(2){color:#92918a;font-variant-numeric:tabular-nums}
      body.agy-theme-claude #agy-insights-popover .agy-context-breakdown-row strong{text-align:right;font-size:11px}
      body.agy-theme-claude #agy-insights-popover .agy-context-breakdown-row i{width:10px;height:10px;border-radius:2px;background:#3989e7}
      body.agy-theme-claude #agy-insights-popover .agy-context-breakdown-row .agy-context-free-swatch{background:#363635}
      body.agy-theme-claude #agy-insights-popover .agy-context-detail-footer{border-top:1px solid #353532;padding-top:8px;margin-top:5px}
      body.agy-theme-claude #agy-insights-popover .agy-context-detail-footer button{background:#383837;color:#e1e0d9;border:0;border-radius:4px;padding:2px 6px;font-size:11px;line-height:17px;cursor:pointer}
      #agy-insights-popover details{margin-top:6px;font-size:11px}#agy-insights-popover summary{cursor:pointer;opacity:.7}
      #agy-insights-popover .agy-compact-heading{font-size:11px;font-weight:500;margin:8px 0 3px}#agy-insights-popover .agy-compact-heading:first-child{margin-top:0}
      #agy-insights-popover button:focus-visible,#agy-insights-popover summary:focus-visible{outline:1px solid currentColor;outline-offset:2px}
      #agy-modal-overlay[data-agy-insights]{background:#0006;backdrop-filter:none}
      #agy-modal-card[data-agy-insights]{width:540px;max-width:calc(100vw - 32px);max-height:80vh;padding:18px;background:var(--card,var(--background,#202024));color:var(--foreground,#ddd);border:1px solid var(--border,#ffffff20);border-radius:10px;box-shadow:0 8px 28px #0003}
      #agy-modal-card[data-agy-insights] h2{font-size:15px;margin:0}
      #agy-modal-card[data-agy-insights] .agy-insights-row{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding:10px 0;border-bottom:1px solid var(--border,#ffffff18);font-size:12px}
      #agy-modal-card[data-agy-insights] .agy-insights-row strong{font-weight:500}
      #agy-modal-card[data-agy-insights] .agy-insights-note{font-size:11px;line-height:1.5;color:var(--muted-foreground,#999);margin:3px 0 8px}
      #agy-modal-card[data-agy-insights] .agy-insights-row>span{white-space:nowrap}
      #agy-modal-card[data-agy-insights] .agy-toolbar{display:flex;align-items:center;gap:8px;margin-bottom:12px}
      #agy-modal-card[data-agy-insights] .agy-btn{background:var(--secondary,#ffffff0a);color:inherit;border-color:var(--border,#ffffff18)}
      #agy-modal-card[data-agy-insights] #agy-insights-tabs{display:none}
      body.agy-theme-claude #agy-modal-card[data-agy-insights]{background:#20201e;color:#c5c2ba;border-color:#ffffff20}

      body:not(.agy-theme-claude) #agy-insights-popover{background:var(--card);color:var(--foreground);border-color:var(--card-border,var(--border));font-size:13px;border-radius:8px;box-shadow:0 4px 8px #0002;padding:8px}
      body:not(.agy-theme-claude) #agy-insights-popover .agy-context-tabs{background:var(--muted);border-radius:6px}
      body:not(.agy-theme-claude) #agy-insights-popover .agy-context-tab-btn{color:var(--secondary-foreground);font-family:inherit;font-size:12px;border-radius:4px}
      body:not(.agy-theme-claude) #agy-insights-popover .agy-context-tab-btn.active{background:var(--secondary);color:var(--primary)}
      body:not(.agy-theme-claude) #agy-insights-popover .agy-context-tab-btn:hover{background:var(--secondary);color:var(--foreground)}
      body:not(.agy-theme-claude) #agy-insights-popover progress::-webkit-progress-bar{background:var(--secondary)}
      body:not(.agy-theme-claude) #agy-insights-popover progress[data-level=normal]::-webkit-progress-value{background:var(--primary)}
      body:not(.agy-theme-claude) #agy-insights-popover button:focus-visible{outline-color:var(--primary)}
      body.agy-theme-claude button[aria-label="Select Environment"],body.agy-theme-claude button[aria-label="Select Default Branch"],body.agy-theme-codex button[aria-label="Select Environment"],body.agy-theme-codex button[aria-label="Select Default Branch"],body.agy-theme-zcode button[aria-label="Select Environment"],body.agy-theme-zcode button[aria-label="Select Default Branch"]{display:none!important}
      body.agy-theme-codex #agy-project-branch-btn{display:inline-flex!important;align-items:center;gap:5px;max-width:180px}
      [data-agy-workspace-label]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-agy-workspace-icon]{display:flex;align-items:center}[data-agy-workspace-icon] svg{width:13px;height:13px}
      body.agy-theme-claude [data-agy-workspace-positioner]{position:fixed!important;inset:auto!important;left:var(--agy-workspace-left)!important;bottom:var(--agy-workspace-bottom)!important;transform:none!important;z-index:999999!important;width:200px!important;max-width:calc(100vw - 16px)!important}
      body.agy-theme-claude [data-agy-workspace-popup]{background:#20201e!important;border:1px solid #ffffff20!important;border-radius:10px!important;color:#c5c2ba!important;padding:4px!important;width:200px!important;min-width:0!important;box-shadow:none!important;font:13px/1.4 AnthropicSans,Arial,sans-serif!important}
      body.agy-theme-claude [data-agy-workspace-popup] button,body.agy-theme-claude [data-agy-workspace-popup] [role=option]{position:relative;color:#c5c2ba!important;border-radius:5px!important;padding:5px 8px!important;min-height:27px;font-size:13px!important}
      body.agy-theme-claude [data-agy-workspace-popup] button:hover,body.agy-theme-claude [data-agy-workspace-popup] [role=option]:hover,body.agy-theme-claude [data-agy-workspace-popup] [data-highlighted]{background:#383837!important;color:#e1e0d9!important}
      body.agy-theme-claude [data-agy-workspace-popup=environment] button svg{display:none}
      body.agy-theme-claude [data-agy-selected-environment]::after{content:'✓';position:absolute;right:8px;color:#58a6ff;font-size:13px}
      #agy-native-history-host{width:100%;max-width:36rem;margin:12px auto;max-height:40vh;overflow:auto}
      body:not(.agy-theme-claude) #agy-chat-history-overview{padding:12px;border:1px solid var(--border,#ffffff15);border-radius:8px;background:var(--card,transparent);font-size:12px}
      body:not(.agy-theme-claude) .agy-history-controls{display:flex;justify-content:space-between;gap:8px;margin-bottom:12px}
      body:not(.agy-theme-claude) .agy-history-controls button{background:transparent;color:var(--muted-foreground,#999);border:0;padding:4px 6px;border-radius:4px;cursor:pointer}
      body:not(.agy-theme-claude) .agy-history-controls button[aria-selected=true],body:not(.agy-theme-claude) .agy-history-controls button[aria-pressed=true]{background:var(--secondary,#383837);color:var(--foreground,#ddd)}
      body:not(.agy-theme-claude) .agy-history-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
      body:not(.agy-theme-claude) .agy-history-cards>div{display:flex;flex-direction:column;padding:6px;background:var(--secondary,#ffffff08);border-radius:4px}
      body:not(.agy-theme-claude) .agy-history-cards strong{font-size:14px}
      body:not(.agy-theme-claude) .agy-history-note{font-size:10px;opacity:.65;margin:8px 0 0}
      body:not(.agy-theme-claude) .agy-history-models>div{display:flex;justify-content:space-between;gap:12px;padding:6px 0}
      body:not(.agy-theme-claude) .agy-history-heatmap{display:none}
      .agy-history-cards>div{min-width:0}.agy-history-cards strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .agy-insights-content textarea{width:100%;min-height:180px;padding:10px;background:var(--secondary,#242424);color:inherit;border:1px solid var(--border,#444);border-radius:6px;box-sizing:border-box}
      .agy-insights-content button:focus-visible,#agy-native-insights-controls button:focus-visible{outline:2px solid var(--primary,#aaa);outline-offset:2px}
    `;document.head.append(style);
  }
  let strip=document.getElementById('agy-native-insights-controls');
  if(!strip){strip=insightNode('div');strip.id='agy-native-insights-controls';for(const [tab,label] of [['context','Context'],['usage','Usage'],['quotas','Quota history']] as const){const button=document.createElement('button');button.type='button';button.dataset.insightTab=tab;button.id=`agy-native-${tab}`;button.textContent=label;button.addEventListener('click',()=>openInsightsPopover(tab,button));strip.append(button);}input.after(strip);}
  else if(strip.previousSibling!==input)input.after(strip);
  const text=contextLabel();const trigger=strip.querySelector('[data-insight-tab=context]');if(trigger?.textContent!==text)trigger!.textContent=text;
  const claude=document.getElementById('agy-pill-context');if(claude){const context=insightsData?.context;const percent=context?context.used/context.limit*100:0;const ring=getContextRingSvg(percent,14,2);if(claude.dataset.ring!==ring){claude.innerHTML=ring;claude.dataset.ring=ring;}const tokText=context?tokenNumber(context.used):'';if(claude.getAttribute('data-tok')!==tokText){if(tokText)claude.setAttribute('data-tok',tokText);else claude.removeAttribute('data-tok');}const level=percent>=92?'critical':percent>=80?'warning':'normal';if(claude.getAttribute('data-level')!==level)claude.setAttribute('data-level',level);claude.title=context?`${Math.round(percent)}% context used · ${tokenNumber(context.used)} / ${tokenNumber(context.limit)}`:'Context usage unavailable';claude.setAttribute('aria-label',claude.title);claude.setAttribute('aria-haspopup','dialog');}
  syncZcodeContextPill();
  syncLiveTurnTelemetry();
  const home=!nativeControlState?.existingConversation&&!nativeControlState?.conversationId&&!/^\/c\//.test(location.pathname);
  const oldNativeHome=document.body.classList.contains('agy-theme-antigravity-old')&&!document.body.classList.contains('agy-theme-antigravity-flatnew');
  let host=document.getElementById('agy-native-history-host');
  if(home&&oldNativeHome&&!document.body.classList.contains('agy-theme-claude')&&!document.body.classList.contains('agy-theme-codex')&&!document.body.classList.contains('agy-theme-zcode')){
    if(!host){
      host=insightNode('div');host.id='agy-native-history-host';
      let screen:HTMLElement|null=input;while(screen&&!screen.className.includes('pt-[30vh]'))screen=screen.parentElement;
      if(screen){screen.dataset.agyNativeHome='true';screen.prepend(host);}else input.before(host);
    }renderChatHistoryOverview(host);
  }else {
    host?.remove();
    document.querySelectorAll('[data-agy-native-home]').forEach(el=>el.removeAttribute('data-agy-native-home'));
  }
}

// ─── Main Claude Desktop DOM Injection (STABLE SINGLETONS - NO FLICKER) ──
let chatHistoryTab: 'overview' | 'models' = 'overview';
let chatHistoryRange = 0;
function summarizeChatHistory(entries: ChatHistoryEntry[], days: number, now = Date.now()) {
  const start = days ? now - days * 86400000 : 0;
  const filtered = entries.filter((entry) => !days || entry.created >= start);
  const daily: Record<string, number> = {};
  const hours = Array(24).fill(0) as number[];
  for (const entry of filtered) {
    if (!(entry.created > 0) || entry.created > now) continue;
    const date = new Date(entry.created);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    daily[key] = (daily[key] || 0) + 1;
    hours[date.getHours()]++;
  }
  return { sessions: filtered.length, steps: filtered.reduce((total, entry) => total + entry.steps, 0), daily,
    projects: new Set(filtered.map((entry) => entry.project).filter(Boolean)).size,
    latest: Math.max(0, ...filtered.map((entry) => entry.created)),
    activeDays: Object.keys(daily).length, peakHour: hours.some(Boolean) ? hours.indexOf(Math.max(...hours)) : null };
}

function renderChatHistoryOverview(screen: HTMLElement): void {
  let panel = screen.querySelector<HTMLElement>('#agy-chat-history-overview');
  if (!panel) {
    panel = document.createElement('section'); panel.id = 'agy-chat-history-overview';
    panel.setAttribute('aria-label', 'Local chat history');
    panel.innerHTML = '<div class="agy-history-controls"><div role="tablist" aria-label="History view"><button type="button" role="tab" data-history-tab="overview">Overview</button><button type="button" role="tab" data-history-tab="models">Models</button></div><div role="group" aria-label="Time range"><button type="button" data-history-range="0">All</button><button type="button" data-history-range="30">30d</button><button type="button" data-history-range="7">7d</button></div></div><div class="agy-history-content" role="tabpanel"></div>';
    const welcome = screen.querySelector('#agy-new-chat-welcome'); if (welcome) welcome.after(panel); else screen.prepend(panel);
    panel.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>('button');
      if (button?.dataset.historyTab) chatHistoryTab = button.dataset.historyTab as typeof chatHistoryTab;
      if (button?.dataset.historyRange !== undefined) chatHistoryRange = Number(button.dataset.historyRange);
      if (button) { renderChatHistoryOverview(screen); void refreshInsights(true); }
    });
  }
  const history = nativeControlState?.history;
  const key = JSON.stringify([chatHistoryTab, chatHistoryRange, history, nativeControlState?.modelOptions, insightsData]);
  if (panel.dataset.renderKey === key) return;
  panel.dataset.renderKey = key;
  panel.querySelectorAll<HTMLButtonElement>('[data-history-tab]').forEach((button) => button.setAttribute('aria-selected', String(button.dataset.historyTab === chatHistoryTab)));
  panel.querySelectorAll<HTMLButtonElement>('[data-history-range]').forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.historyRange) === chatHistoryRange)));
  const content = panel.querySelector<HTMLElement>('.agy-history-content')!;
  content.replaceChildren();
  if (!history?.loaded) { content.textContent = 'Chat history is loading…'; return; }
  if (chatHistoryTab === 'models') {
    const list = document.createElement('div'); list.className = 'agy-history-models';
    const models = Object.entries(insightsData?.summary?.models || {}) as [string,any][];
    for (const [name, value] of models.sort((a,b) => b[1].input+b[1].cached+b[1].output-a[1].input-a[1].cached-a[1].output)) {
      const row = document.createElement('div'), label = document.createElement('strong'), detail = document.createElement('span');
      label.textContent = name; detail.textContent = `${tokenNumber(value.input+value.cached+value.output)} tokens · ${value.calls} calls`;
      row.append(label,detail);list.append(row);
    }
    if (!models.length) list.textContent = insightsData?.success === false ? insightsData.error : 'No recorded model usage in this range.';
    content.append(list);
    panel.querySelectorAll<HTMLElement>('[data-history-range]').forEach(button => { button.hidden = false; });
    return;
  }
  panel.querySelectorAll<HTMLElement>('[data-history-range]').forEach(button => { button.hidden = false; });
  const stats = summarizeChatHistory(history.entries, chatHistoryRange);
  const cards = document.createElement('div'); cards.className = 'agy-history-cards';
  const peak = stats.peakHour === null ? '—' : new Date(2000, 0, 1, stats.peakHour).toLocaleTimeString(undefined, { hour: 'numeric' });
  const usage = insightsData?.success ? insightsData.summary : null;
  const activity = insightsData?.success ? insightsData.activity : null;
  for (const [label, value, hint] of (usage ? [
    ['Fresh input', tokenNumber(usage.input), 'Reported input excluding cached tokens'],
    ['Cached input', tokenNumber(usage.cached), 'Reported cached input tokens'],
    ['Output', tokenNumber(usage.output), 'Reported output including thinking'],
  ] : [
    ['Sessions', stats.sessions.toLocaleString(), 'Local sessions started in this range'],
    ['Steps', stats.steps.toLocaleString(), 'All trajectory steps, including tool calls'],
    ['Projects', stats.projects.toLocaleString(), 'Projects with local sessions'],
    ['Active days', stats.activeDays.toLocaleString(), 'Days on which a session was created'],
    ['Peak start hour', peak, 'Most common session creation hour'],
    ['Last session', stats.latest ? new Date(stats.latest).toLocaleDateString() : '—', 'Latest local session'],
  ])) {
    const card = document.createElement('div'); card.title = hint;
    const title = document.createElement('span'); title.textContent = label;
    const number = document.createElement('strong'); number.textContent = value;
    card.append(title, number); cards.append(card);
  }
  const chart = document.createElement('div'); chart.className = 'agy-history-heatmap';
  chart.setAttribute('role', 'img'); chart.setAttribute('aria-label', 'Local chat activity per day, past 26 weeks');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  for (let offset = 181; offset >= 0; offset--) {
    const date = new Date(today); date.setDate(date.getDate() - offset);
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const count = (activity?.daily || stats.daily)[day] || 0;
    const square = document.createElement('span'); square.title = `${day}: ${count} ${activity ? 'messages' : 'sessions started'}`;
    if (count) square.dataset.level = String(Math.min(3, count));
    chart.append(square);
  }
  const note = document.createElement('p'); note.className = 'agy-history-note';
  note.textContent = usage ? `Saved local token usage${insightsData.unavailable ? ` · ${insightsData.unavailable} databases unavailable` : ''}${usage.approximateDates ? ' · some dates estimated' : ''} · local history` : 'Local history · session starts · past 26 weeks';
  content.append(cards, chart, note);
}

type ClawdState = keyof typeof CLAWD_ORIGINAL_SPRITES;
function decodeClawdFrames(sprite: { base: string; deltas: string[] }): Uint8Array[] {
  const pixels = Uint8Array.from(sprite.base, (value) => value === '.' ? 255 : parseInt(value, 36));
  const frames = [pixels.slice()];
  for (const delta of sprite.deltas) {
    if (delta) for (const change of delta.split(',')) pixels[parseInt(change.slice(0, -1), 36)] = change.endsWith('.') ? 255 : parseInt(change.slice(-1), 36);
    frames.push(pixels.slice());
  }
  return frames;
}
const clawdFrameCache = new Map<ClawdState, Uint8Array[]>();
let clawdTimer: ReturnType<typeof setTimeout> | undefined;
let clawdCanvas: HTMLCanvasElement | undefined;
let clawdPlayUntil = 0;
let clawdPlayState: ClawdState = 'Waving';
let clawdCurrentState: ClawdState | undefined;
let clawdFrame = 0;

function hasDockedNativePrompt(): boolean {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-testid="ask-question-header-text"], [data-testid="permission-app-header"], [data-testid="permission-target-editor"]')).some(element => element.getBoundingClientRect().height > 0);
}
function composerHasDraftText(inputBox?: HTMLElement | null): boolean {
  const roots = [
    inputBox,
    document.getElementById('antigravity.agentSidePanelInputBox'),
    document.querySelector<HTMLElement>('[data-testid="agent-input-box"]'),
    document.querySelector<HTMLElement>('#agy-cowork-root .agy-cowork-input-shell'),
  ].filter((node, idx, arr): node is HTMLElement => !!node && arr.indexOf(node) === idx);
  for (const root of roots) {
    if (root.querySelector('.agy-enter-btn.active, [data-lexical-text="true"]')) return true;
    const candidates: HTMLElement[] = [];
    if (root.tagName === 'TEXTAREA' || root.tagName === 'INPUT' || root.getAttribute?.('contenteditable') === 'true' || root.getAttribute?.('role') === 'textbox') {
      candidates.push(root);
    }
    candidates.push(...Array.from(root.querySelectorAll<HTMLElement>('textarea, input:not([type="hidden"]):not([type="button"]):not([type="submit"]), [contenteditable="true"], [role="textbox"], [data-lexical-editor="true"]')));
    for (const element of candidates) {
      const value = element.tagName === 'TEXTAREA' || element.tagName === 'INPUT'
        ? (element as HTMLTextAreaElement | HTMLInputElement).value
        : (element.textContent || '');
      if (value.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '').trim().length > 0) return true;
    }
  }
  return false;
}
function updateClawdVisibility(inputBox?: HTMLElement | null): void {
  const button = document.getElementById('agy-clawd') as HTMLButtonElement | null;
  if (!button) return;
  const docked = hasDockedNativePrompt()
    || !!document.querySelector('[data-testid="agent-input-box"] [data-agy-native-error-card="true"]');
  const typing = !docked && composerHasDraftText(inputBox ?? button.parentElement);
  button.style.visibility = docked ? 'hidden' : '';
  button.style.opacity = typing ? '0' : '';
  button.style.pointerEvents = typing ? 'none' : '';
  button.toggleAttribute('data-typing', typing);
  button.tabIndex = docked || typing ? -1 : 0;
}
function latestErrorIsGeoBlocked(value: unknown, depth = 0): boolean | undefined {
  if (!value || typeof value !== 'object' || depth > 14) return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.errorCode === 'number' && (typeof record.fullError === 'string' || typeof record.shortError === 'string')) {
    const message = String(record.fullError || record.shortError || '');
    return record.errorCode === 400 && /user location is not supported|location is not supported for|not available in your (?:country|region)|country is not supported|unsupported (?:user )?location/i.test(message);
  }
  const values = Array.isArray(value) ? [...value].reverse() : Object.entries(record).reverse().filter(([key]) => !/request|token|credential|auth/i.test(key)).map(([,item]) => item);
  for (const item of values) { const result = latestErrorIsGeoBlocked(item, depth + 1); if (result !== undefined) return result; }
  return undefined;
}
function isNativeAntigravityErrorBanner(el: HTMLElement): boolean {
  if (!el || el.id.startsWith('agy-') || el.id === 'antigravity.agentSidePanelInputBox') return false;
  if (el.querySelector('#antigravity\\.agentSidePanelInputBox')) return false;
  const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (!txt || txt.length > 900) return false;
  const hasBannerHeading = /Agent terminated due to error|Agent execution terminated due to error/i.test(txt);
  const btns = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).map((b) => (b.textContent || '').trim());
  const hasErrorActions = btns.includes('Copy debug info') && (btns.includes('Retry') || btns.includes('Try again'));
  return hasBannerHeading || hasErrorActions;
}

function syncNativeErrorCards(): void {
  document.getElementById('agy-error-window')?.remove();
  if (!document.body || document.body.classList.contains('agy-theme-codex')) {
    document.querySelectorAll<HTMLElement>('[data-agy-native-error-card="true"]').forEach((el) => {
      el.removeAttribute('data-agy-native-error-card');
    });
    return;
  }
  const inputWrapper = document.querySelector<HTMLElement>('[data-testid="agent-input-box"]');
  const matched = new Set<HTMLElement>();
  if (inputWrapper) {
    for (const child of Array.from(inputWrapper.children) as HTMLElement[]) {
      if (isNativeAntigravityErrorBanner(child)) {
        matched.add(child);
        if (child.getAttribute('data-agy-native-error-card') !== 'true') {
          child.setAttribute('data-agy-native-error-card', 'true');
        }
      }
    }
  }
  document.querySelectorAll<HTMLElement>('[data-agy-native-error-card="true"]').forEach((el) => {
    if (!matched.has(el)) el.removeAttribute('data-agy-native-error-card');
  });
}

function syncGeoErrorHint(): void {
  syncNativeErrorCards();
  const turn = document.querySelector<HTMLElement>('[data-turn-content="latest"]');
  const debug = Array.from(turn?.querySelectorAll<HTMLButtonElement>('button') || []).find(button => (button.innerText || button.textContent || '').trim() === 'Copy debug info');
  let geo = false;
  if (debug) {
    const key = Object.keys(debug).find(key => key.startsWith('__reactFiber'));
    let fiber: any = key ? (debug as any)[key] : undefined;
    for (let depth=0; fiber && depth<30; depth++,fiber=fiber.return) {
      if (fiber.memoizedProps?.trajectorySlice) { geo = latestErrorIsGeoBlocked(fiber.memoizedProps.trajectorySlice) === true; break; }
    }
  }
  document.querySelectorAll<HTMLElement>('[data-agy-geo-hidden]').forEach(element => { if (!geo || !turn?.contains(element)) { element.style.display = element.dataset.agyGeoHidden || ''; element.removeAttribute('data-agy-geo-hidden'); } });
  const existing = document.getElementById('agy-geo-error');
  if (!geo || !turn) {
    existing?.remove();
    return;
  }
  if (existing && turn.contains(existing)) {
    return;
  }
  existing?.remove();
  const notice = document.createElement('div'); notice.id = 'agy-geo-error'; notice.setAttribute('role','alert');
  notice.style.cssText = 'padding:12px;margin:10px 0;border:1px solid var(--border,#777);border-radius:8px;font-size:14px;line-height:1.5';
  notice.textContent = 'Google недоступен из текущей локации. Включите VPN или используйте поддерживаемый сетевой маршрут, затем нажмите Retry. Обычная смена DNS не меняет внешний IP.';
  const generic = Array.from(turn.querySelectorAll<HTMLElement>('p,div,span')).find(element => !element.children.length && (element.innerText || element.textContent || '').trim() === 'Agent execution terminated due to error.');
  if (generic) { generic.dataset.agyGeoHidden = generic.style.display; generic.style.display = 'none'; generic.after(notice); }
  else turn.append(notice);
}

function syncOriginalClawd(inputBox: HTMLElement): void {
  if (!agyUiStudioConfig.claudeAnim.clawd) {
    document.getElementById('agy-clawd')?.remove();
    return;
  }
  let button = document.getElementById('agy-clawd') as HTMLButtonElement | null;
  if (!button) {
    button = document.createElement('button'); button.id = 'agy-clawd'; button.type = 'button';
    button.setAttribute('aria-label', 'Play with Clawd');
    const canvas = document.createElement('canvas'); canvas.width = 48; canvas.height = 36; canvas.setAttribute('aria-hidden', 'true'); button.append(canvas);
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      const states: ClawdState[] = ['Waving', 'JumpingHappy', 'DancingHappy', 'BreakDancing'];
      clawdPlayState = states[(states.indexOf(clawdPlayState) + 1) % states.length];
      const sprite = CLAWD_ORIGINAL_SPRITES[clawdPlayState];
      clawdPlayUntil = Date.now() + (sprite.deltas.length + 1) / sprite.fps * 1000;
      clawdCurrentState = undefined; drawOriginalClawd();
    });
  }
  if (button.parentElement !== inputBox) inputBox.append(button);
  if (!inputBox.dataset.agyClawdInputBound) {
    inputBox.dataset.agyClawdInputBound = '1';
    const syncTyping = () => updateClawdVisibility(inputBox);
    for (const eventName of ['beforeinput', 'input', 'keydown', 'keyup', 'paste', 'cut', 'compositionstart', 'compositionupdate', 'compositionend', 'change']) {
      inputBox.addEventListener(eventName, (event) => {
        syncTyping();
        if (typeof queueMicrotask === 'function') queueMicrotask(syncTyping);
        if ((event as KeyboardEvent).key === 'Enter' || eventName === 'beforeinput' || eventName === 'paste' || eventName === 'cut') {
          setTimeout(syncTyping, 30);
        }
      }, true);
    }
  }
  if (!document.documentElement?.dataset?.agyClawdGlobalBound) {
    if (document.documentElement?.dataset) document.documentElement.dataset.agyClawdGlobalBound = '1';
    const syncGlobal = () => {
      updateClawdVisibility();
      if (typeof queueMicrotask === 'function') queueMicrotask(() => updateClawdVisibility());
    };
    for (const eventName of ['beforeinput', 'input', 'compositionend', 'keyup']) {
      document.addEventListener(eventName, syncGlobal, true);
    }
  }
  updateClawdVisibility(inputBox);
  clawdCanvas = button.querySelector('canvas')!;
  if (!clawdTimer) drawOriginalClawd();
}
function drawOriginalClawd(): void {
  if (clawdTimer) clearTimeout(clawdTimer); clawdTimer = undefined;
  const canvas = clawdCanvas;
  if (!canvas?.isConnected || !document.body.classList.contains('agy-theme-claude')) { clawdCanvas = undefined; return; }
  updateClawdVisibility(canvas.parentElement?.parentElement);
  if (document.hidden) { clawdTimer = setTimeout(drawOriginalClawd, 1000); return; }
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const state: ClawdState = Date.now() < clawdPlayUntil ? clawdPlayState : nativeControlState?.running ? nativeControlState.reasoningPreview ? 'Thinking' : 'Laptop' : 'LookingAround';
  if (state !== clawdCurrentState) { clawdCurrentState = state; clawdFrame = 0; }
  const sprite = CLAWD_ORIGINAL_SPRITES[state];
  let frames = clawdFrameCache.get(state);
  if (!frames) { frames = decodeClawdFrames(sprite); clawdFrameCache.set(state, frames); }
  let ctx: CanvasRenderingContext2D | null = null;
  try { ctx = canvas.getContext('2d'); } catch { return; }
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const pixels = frames[reduced ? 0 : clawdFrame % frames.length];
  const anchor = sprite.a0;
  const x = Math.round(canvas.width / 2 - (anchor[0] + anchor[2] / 2)), y = Math.round(canvas.height - (anchor[1] + anchor[3]));
  for (let index = 0; index < pixels.length; index++) {
    if (pixels[index] === 255) continue;
    ctx.fillStyle = sprite.palette[pixels[index]];
    ctx.fillRect(x + index % sprite.w, y + Math.floor(index / sprite.w), 1, 1);
  }
  canvas.dataset.state = state; clawdFrame++;
  clawdTimer = setTimeout(drawOriginalClawd, reduced ? 500 : 1000 / sprite.fps);
}

let claudeActivityTimer: ReturnType<typeof setInterval> | undefined;
let claudeActivityStartedAt = 0;
let claudeActivityConversation = '';
let claudeActivityWord = 0;
function syncClaudeActivity(): void {
  const active = document.body.classList.contains('agy-theme-claude') && nativeControlState?.running === true && !hasDockedNativePrompt();
  if (!active) {
    if (claudeActivityTimer) clearInterval(claudeActivityTimer);
    claudeActivityTimer = undefined; claudeActivityStartedAt = 0;
    document.getElementById('agy-response-activity')?.remove();
    syncStreamingTextEffects(false);
    return;
  }
  const conversation = nativeControlState?.conversationId || '';
  if (!claudeActivityStartedAt || (conversation && claudeActivityConversation && conversation !== claudeActivityConversation)) {
    claudeActivityStartedAt = Date.now(); claudeActivityWord = 0;
    syncStreamingTextEffects(false, true);
  }
  claudeActivityConversation = conversation;
  const mount = document.querySelector('[data-turn-content="latest"]');
  if (mount && (isAgentTalking(mount) || (!getRealStatusAlertText() && !!getLiveToolActionText(true)))) {
    document.getElementById('agy-response-activity')?.remove();
  } else if (mount) {
    let row = document.getElementById('agy-response-activity');
    if (!row) {
      row = document.createElement('div'); row.id = 'agy-response-activity'; row.setAttribute('role', 'status');
      row.innerHTML = '<span class="agy-activity-spark" aria-hidden="true"><span></span></span><button type="button" class="agy-activity-label" tabindex="-1"></button><span class="agy-turn-timer"></span><span class="agy-turn-tokens"></span><span class="agy-visually-hidden">Generating response</span>';
      mount.append(row);
      row.querySelector('.agy-activity-label')?.addEventListener('click', () => {
        const triggers = mount.querySelectorAll<HTMLButtonElement>('[data-testid="thinking-collapsible-trigger"]');
        triggers[triggers.length - 1]?.click();
      });
      const strip = row.querySelector('.agy-activity-spark > span') as HTMLElement;
      const sprite = CLAUDE_ACTIVITY_SPRITES.shimmer;
      strip.innerHTML = sprite.svg;
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) strip.animate?.(
        Array.from({ length: sprite.frameCount }, (_, index) => ({ transform: `translateY(-${100 / sprite.frameCount * index}%)` })),
        { duration: sprite.speed * sprite.frameCount, iterations: Infinity, easing: `steps(${sprite.frameCount}, jump-none)` },
      );
    } else if (row.parentElement !== mount) mount.append(row);
    const label = row.querySelector('.agy-activity-label')!;
    const alertMsg = getRealStatusAlertText();
    const preview = nativeControlState?.reasoningPreview || '';
    row.setAttribute('data-status-alert', alertMsg ? 'true' : 'false');
    row.toggleAttribute('data-reasoning-preview', !alertMsg && !!preview);
    label.setAttribute('tabindex', !alertMsg && preview ? '0' : '-1');
    (label as HTMLButtonElement).disabled = !preview || !!alertMsg;
    const text = alertMsg || preview || (claudeActivityWord === 0 ? 'Working on it…' : `${CLAUDE_THINKING_WORDS[(claudeActivityWord - 1) % CLAUDE_THINKING_WORDS.length]}…`);
    if (label.textContent !== text) label.textContent = text;
  }
  if (!claudeActivityTimer) claudeActivityTimer = setInterval(() => {
    claudeActivityWord++; syncClaudeActivity();
  }, 4200);
  syncStreamingTextEffects(true);
}

interface IncomingTextPiece { node: Text; start: number; end: number; overlay: HTMLElement }
let streamEffectsObserver: MutationObserver | undefined;
let streamEffectsFrame: number | undefined;
let streamEffectsRunning = false;
let streamEffectsConversation = '';
let streamEffectsText: string[] = [];
const incomingTextPieces = new Set<IncomingTextPiece>();
function clearIncomingTextEffects(): void {
  incomingTextPieces.forEach((piece) => piece.overlay.remove()); incomingTextPieces.clear();
  (window.CSS as any)?.highlights?.delete('agy-stream-incoming');
  document.getElementById('agy-stream-overlay')?.remove();
}
function refreshIncomingHighlights(): void {
  const highlights = (window.CSS as any)?.highlights;
  const Highlight = (window as any).Highlight;
  if (!highlights || !Highlight) return;
  const ranges: Range[] = [];
  for (const piece of incomingTextPieces) {
    if (!piece.node.isConnected || piece.end > piece.node.length) { piece.overlay.remove(); incomingTextPieces.delete(piece); continue; }
    const range = document.createRange(); range.setStart(piece.node, piece.start); range.setEnd(piece.node, piece.end); ranges.push(range);
  }
  if (ranges.length) highlights.set('agy-stream-incoming', new Highlight(...ranges));
  else highlights.delete('agy-stream-incoming');
}
function animateIncomingText(response: HTMLElement, offset: number): void {
  if (!(window.CSS as any)?.highlights || !(window as any).Highlight || typeof response.animate !== 'function' ||
    document.hidden || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || window.getSelection()?.type === 'Range') return;
  let layer = document.getElementById('agy-stream-overlay');
  if (!layer) { layer = document.createElement('div'); layer.id = 'agy-stream-overlay'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer); }
  const walker = document.createTreeWalker(response, NodeFilter.SHOW_TEXT);
  let seen = 0, count = 0;
  while (walker.nextNode() && count < 80) {
    const node = walker.currentNode as Text;
    const start = Math.max(0, offset - seen); seen += node.length;
    if (start >= node.length || !node.parentElement || node.parentElement.closest('pre,code,button,style,script,svg,.katex,[contenteditable]')) continue;
    const style = getComputedStyle(node.parentElement);
    for (const match of node.data.slice(start).matchAll(/\S+/gu)) {
      if (++count > 80) break;
      const from = start + match.index!, to = from + match[0].length;
      const range = document.createRange(); range.setStart(node, from); range.setEnd(node, to);
      const rects = range.getClientRects();
      if (rects.length !== 1) continue;
      const rect = rects[0];
      if (rect.width <= 0 || rect.height <= 0 || rect.bottom < 0 || rect.top > innerHeight) continue;
      const overlay = document.createElement('span'); overlay.textContent = match[0];
      const lineHeight = parseFloat(style.lineHeight) || rect.height;
      Object.assign(overlay.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top - (lineHeight - rect.height) / 2}px`,
        font: style.font, fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
        fontStyle: style.fontStyle, lineHeight: `${lineHeight}px`, letterSpacing: style.letterSpacing, color: style.color,
        whiteSpace: 'pre', pointerEvents: 'none', userSelect: 'none' });
      overlay.style.setProperty('font-family', style.fontFamily, 'important');
      layer.append(overlay);
      const piece = { node, start: from, end: to, overlay }; incomingTextPieces.add(piece);
      const animation = overlay.animate([{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'blur(0px)' }],
        { duration: 220, easing: 'cubic-bezier(.2,.65,.3,1)', fill: 'both' });
      const release = () => { incomingTextPieces.delete(piece); overlay.remove(); refreshIncomingHighlights(); };
      void animation.finished.then(release, release);
    }
  }
  refreshIncomingHighlights();
}
function collectStreamingProseBlocks(): HTMLElement[] {
  const selector = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th';
  return [...document.querySelectorAll<HTMLElement>('[data-turn-content="latest"] [data-testid="planner-response-text"]')].flatMap((response) => {
    const blocks = [...response.querySelectorAll<HTMLElement>(selector)].filter((block) => !block.closest('pre,code') && !block.querySelector(selector));
    return blocks.length ? blocks : [response];
  });
}
function flushStreamingTextEffects(): void {
  streamEffectsFrame = undefined;
  if (!streamEffectsRunning) return;
  const responses = collectStreamingProseBlocks();
  responses.forEach((response, index) => {
    const text = response.textContent || '';
    const previous = streamEffectsText[index] || '';
    streamEffectsText[index] = text;
    if (text.length > previous.length && text.startsWith(previous)) animateIncomingText(response, previous.length);
  });
  streamEffectsText.length = responses.length;
  refreshIncomingHighlights();
}
function syncStreamingTextEffects(running: boolean, reset = false): void {
  if (!agyUiStudioConfig.claudeAnim.streamingFade) {
    clearIncomingTextEffects(); streamEffectsRunning = false;
    streamEffectsObserver?.disconnect(); streamEffectsObserver = undefined;
    return;
  }
  const conversation = nativeControlState?.conversationId || '';
  if (reset || (streamEffectsConversation && conversation !== streamEffectsConversation)) {
    clearIncomingTextEffects(); streamEffectsRunning = false;
  }
  streamEffectsConversation = conversation;
  if (running && !streamEffectsRunning) {
    streamEffectsText = collectStreamingProseBlocks().map((response) => response.textContent || '');
  }
  streamEffectsRunning = running;
  if (!running) { streamEffectsObserver?.disconnect(); streamEffectsObserver = undefined; return; }
  if (streamEffectsObserver) return;
  streamEffectsObserver = new MutationObserver((mutations) => {
    const relevant = mutations.some((mutation) => {
      const element = mutation.target instanceof Element ? mutation.target : mutation.target.parentElement;
      return element?.closest('[data-testid="planner-response-text"]') || [...mutation.addedNodes].some((node) => node instanceof Element &&
        (node.matches('[data-testid="planner-response-text"]') || node.querySelector('[data-testid="planner-response-text"]')));
    });
    if (relevant && streamEffectsFrame === undefined) streamEffectsFrame = requestAnimationFrame(flushStreamingTextEffects);
  });
  streamEffectsObserver.observe(document.body, { childList: true, characterData: true, subtree: true });
}

interface MessageRevisionData { id: string; conversationId: string; targetOrdinal: number; targetStepIndex: number; originalText: string; text: string; createdAt: number }
const MESSAGE_REVISION_TOKEN = /\u2063AGY_REVISION:([a-f0-9-]{36})\u2063/g;
let messageRevisionConversation = '';
let messageRevisions: MessageRevisionData[] = [];
let messageControlSequence = 0;
let messageIndexFingerprint = '';
let messageIndexes = new Map<string, { stepIndex: number; ordinal: number; conversationId: string }>();
let messageIndexPending = false;
const messageAppliedRanges = new Map<string, { from: number; to: number }>();
function nativeMessageInfoInPage(key?: string): any {
  const elements = key ? [document.querySelector(`[data-agy-message-key="${key}"]`)] : [...document.querySelectorAll('[data-testid="user-input-step"][data-agy-message-key]')];
  return elements.filter(Boolean).map((element) => {
    const fiberKey = Object.keys(element!).find((name) => name.startsWith('__reactFiber$'));
    let fiber = fiberKey && (element as any)[fiberKey], message: any, context: any;
    while (fiber) {
      const props = fiber.memoizedProps;
      if (!message && props?.cascadeId && props.step?.items) message = { cascadeId: props.cascadeId, metadata: props.metadata, step: props.step };
      if (!context && props?.value?.cascadeContext?.state?.agentStateProvider && props.value.inputBoxRef) context = props.value;
      fiber = fiber.return;
    }
    if (!message || !context || context.isSubagent) return { key: (element as HTMLElement).dataset.agyMessageKey, error: 'This message is unavailable for editing.' };
    const steps = context.cascadeContext.state.agentStateProvider.getState()?.trajectorySlice?.stepsInSlice || [];
    const target = message.metadata?.sourceTrajectoryStepInfo?.stepIndex;
    if (steps[0]?.metadata?.sourceTrajectoryStepInfo?.stepIndex !== 0 || !Number.isInteger(target)) return { key: (element as HTMLElement).dataset.agyMessageKey, error: 'Load the beginning of this conversation before editing.' };
    const users = steps.filter((step: any) => step.step?.case === 'userInput');
    const ordinal = users.findIndex((step: any) => step.metadata?.sourceTrajectoryStepInfo?.stepIndex === target);
    if (ordinal < 0) return { key: (element as HTMLElement).dataset.agyMessageKey, error: 'Message is missing from the loaded history.' };
    const attachments = ['media', 'artifactComments', 'fileDiffComments', 'fileComments'].some((name) => message.step[name]?.length > 0);
    return { key: (element as HTMLElement).dataset.agyMessageKey, conversationId: message.cascadeId, stepIndex: target, ordinal,
      error: attachments ? 'Inline editing currently supports text-only messages.' : undefined };
  });
}
function removeInlineMessageEditor(step: HTMLElement): void {
  step.querySelector('.agy-message-editor')?.remove(); step.removeAttribute('data-agy-editing');
}
async function submitMessageRevision(step: HTMLElement, text: string, status: HTMLElement): Promise<boolean> {
  const key = step.dataset.agyMessageKey!;
  const info = (await webFrame.executeJavaScript(`(${nativeMessageInfoInPage.toString()})(${JSON.stringify(key)})`))?.[0];
  if (!info || info.error) throw new Error(info?.error || 'Message is no longer available.');
  if (nativeControlState?.conversationId !== info.conversationId) throw new Error('The active conversation changed.');
  const composer = document.querySelector<HTMLElement>('[data-testid="agent-input-box"] [contenteditable="true"]');
  if (!composer || composer.textContent?.trim()) throw new Error('Send or clear the composer draft before replacing this message.');
  if (nativeControlState?.running) {
    document.querySelector<HTMLButtonElement>('.agy-enter-btn.is-generating, #agy-cx-send-btn[data-has-text="true"], #agy-zc-send-btn[data-has-text="true"], button[data-tooltip-id="input-send-button-cancel-tooltip"]')?.click();
    for (let attempt = 0; nativeControlState?.running && attempt < 100; attempt++) await new Promise((resolve) => setTimeout(resolve, 100));
    if (nativeControlState?.running) throw new Error('Wait until the current response stops.');
  }
  status.textContent = 'Sending replacement…';
  const originalText = step.querySelector<HTMLElement>('.agy-revised-message-text')?.textContent || step.querySelector<HTMLElement>('[data-quotable]')?.textContent || '';
  const result = await ipcRenderer.invoke('messages:create-revision', { conversationId: info.conversationId, targetOrdinal: info.ordinal, targetStepIndex: info.stepIndex,
    originalText: originalText.replace(MESSAGE_REVISION_TOKEN, '').trimEnd(), text });
  if (!result.success) throw new Error(result.error || 'Could not save the edit.');
  if (nativeControlState?.conversationId !== info.conversationId || composer.textContent?.trim()) throw new Error('Conversation or composer changed; replacement was not sent.');
  const inserted = await webFrame.executeJavaScript(`(() => {
    const editor = document.querySelector('[data-testid="agent-input-box"] [contenteditable="true"]');
    if (!editor || editor.textContent.trim()) return false;
    editor.focus(); return document.execCommand('insertText', false, ${JSON.stringify(result.message)});
  })()`, true);
  if (!inserted) throw new Error('Could not insert the replacement into the native editor.');
  messageRevisions.push(result.revision); messageIndexFingerprint = '';
  await new Promise((resolve) => setTimeout(resolve, 100));
  document.querySelector<HTMLButtonElement>('.agy-enter-btn, #agy-cx-send-btn, #agy-zc-send-btn, button[data-tooltip-id="input-send-button-send-tooltip"]')?.click();
  let accepted = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    const current = document.querySelector<HTMLElement>('[data-testid="agent-input-box"] [contenteditable="true"]');
    if (current && !current.textContent?.trim()) { accepted = true; break; }
    if ([...document.querySelectorAll('[data-testid="user-input-step"] [data-quotable]')].some((element) => element.textContent?.includes(result.revision.id))) { accepted = true; break; }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!accepted) throw new Error('The native editor did not accept the replacement. Your text is retained.');
  removeInlineMessageEditor(step); return true;
}
function openInlineMessageEditor(step: HTMLElement): void {
  if (step.querySelector('.agy-message-editor')) return;
  document.querySelectorAll<HTMLElement>('[data-agy-editing]').forEach(removeInlineMessageEditor);
  const editor = document.createElement('form'); editor.className = 'agy-message-editor';
  const textarea = document.createElement('textarea'); textarea.setAttribute('aria-label', 'Edit message'); textarea.rows = 3;
  textarea.value = step.querySelector('.agy-revised-message-text')?.textContent || step.querySelector('[data-quotable]')?.textContent || '';
  const actions = document.createElement('div'); actions.className = 'agy-message-edit-actions';
  const status = document.createElement('span'); status.setAttribute('role', 'status');
  const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancel'; cancel.addEventListener('click', () => removeInlineMessageEditor(step));
  const send = document.createElement('button'); send.type = 'submit'; send.className = 'agy-message-edit-send'; send.textContent = 'Send';
  actions.append(status, cancel, send); editor.append(textarea, actions); step.append(editor); step.dataset.agyEditing = 'true'; textarea.focus();
  textarea.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.preventDefault(); removeInlineMessageEditor(step); }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); editor.requestSubmit(); }
  });
  editor.addEventListener('submit', async (event) => {
    event.preventDefault(); if (!textarea.value.trim() || send.disabled) return;
    send.disabled = true; cancel.disabled = true;
    try { await submitMessageRevision(step, textarea.value, status); }
    catch (error) { status.textContent = error instanceof Error ? error.message : 'Could not replace the message.'; }
    finally { send.disabled = false; cancel.disabled = false; }
  });
}
function syncMessageControls(): void {
  if (!document.getElementById('agy-logical-message-style')) {
    const style = document.createElement('style'); style.id = 'agy-logical-message-style';
    style.textContent = '[data-agy-message-revision] [data-quotable],[data-agy-replaced-turn]{display:none!important}.agy-revised-message-text{white-space:pre-wrap;overflow-wrap:anywhere}';
    document.head.append(style);
  }
  const claude = document.body.classList.contains('agy-theme-claude');
  const conversation = nativeControlState?.conversationId || '';
  if (conversation && conversation !== messageRevisionConversation) {
    messageRevisionConversation = conversation; messageRevisions = []; messageIndexes.clear(); messageAppliedRanges.clear(); messageIndexFingerprint = '';
    void ipcRenderer.invoke('messages:list-revisions', conversation).then((result) => {
      if (conversation === messageRevisionConversation && result.success) { messageRevisions = result.revisions || []; messageIndexFingerprint = ''; syncMessageControls(); }
    }).catch((error) => console.warn('[Antigravity+] Message edits unavailable', error));
  }
  const steps = [...document.querySelectorAll<HTMLElement>('[data-testid="user-input-step"]')];
  for (const step of steps) {
    if (!step.dataset.agyMessageKey) step.dataset.agyMessageKey = `agy-message-${++messageControlSequence}`;
    const raw = step.querySelector<HTMLElement>('[data-quotable]');
    const ids = [...(raw?.textContent || '').matchAll(MESSAGE_REVISION_TOKEN)].map((match) => match[1]);
    if (ids.length && raw) {
      let text = step.querySelector<HTMLElement>('.agy-revised-message-text');
      if (!text) { text = document.createElement('div'); text.className = 'agy-revised-message-text'; raw.after(text); }
      const clean = (raw.textContent || '').replace(MESSAGE_REVISION_TOKEN, '').trimEnd();
      if (text.textContent !== clean) text.textContent = clean;
      if (!step.dataset.agyMessageRevision) step.dataset.agyMessageRevision = ids[0];
    }
    if (claude && !step.querySelector('.agy-message-actions')) {
      const articleRoot = step.closest<HTMLElement>('[role="article"]') || step;
      const toolbar = document.createElement('div'); toolbar.className = 'agy-message-actions';
      const timestamp = document.createElement('span'); timestamp.textContent = (step.querySelector(':is(.user-input-buttons-container, [data-testid="user-message-actions"]) > span') || articleRoot.querySelector(':is(.user-input-buttons-container, [data-testid="user-message-actions"]) > span'))?.textContent || '';
      const retry = document.createElement('button'); retry.type = 'button'; retry.title = 'Retry response'; retry.setAttribute('aria-label', 'Retry response'); retry.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7v5h-5M4 17v-5h5M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 18 17"/></svg>';
      retry.addEventListener('click', async () => {
        if (retry.disabled) return; retry.disabled = true;
        try { await submitMessageRevision(step, step.querySelector('.agy-revised-message-text')?.textContent || raw?.textContent || '', timestamp); }
        catch (error) { timestamp.textContent = error instanceof Error ? error.message : 'Retry failed'; }
        finally { retry.disabled = false; }
      });
      const edit = document.createElement('button'); edit.type = 'button'; edit.title = 'Edit message'; edit.setAttribute('aria-label', 'Edit message');
      edit.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/></svg>';
      edit.addEventListener('click', () => openInlineMessageEditor(step));
      const copy = document.createElement('button'); copy.type = 'button'; copy.title = 'Copy message'; copy.setAttribute('aria-label', 'Copy message');
      copy.innerHTML = (step.querySelector('button[aria-label="Copy"]') || articleRoot.querySelector('button[aria-label="Copy"]'))?.innerHTML || CLAUDE_ICONS.copy;
      copy.addEventListener('click', () => { void navigator.clipboard.writeText(step.querySelector('.agy-revised-message-text')?.textContent || raw?.textContent || '').catch(() => { timestamp.textContent = 'Could not copy'; }); });
      const revert = document.createElement('button');
      revert.type = 'button';
      revert.className = 'agy-message-revert';
      revert.title = 'Undo to this point';
      revert.setAttribute('aria-label', revert.title);
      revert.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 8-5 5 5 5M4 13h11a4 4 0 0 0 0-8"/></svg>';
      revert.addEventListener('click', () => (step.querySelector<HTMLButtonElement>('[data-testid="revert-button"]') || articleRoot.querySelector<HTMLButtonElement>('[data-testid="revert-button"]'))?.click());
      toolbar.append(timestamp, retry, edit, copy, revert); step.append(toolbar);
    }
    const revert = step.querySelector<HTMLButtonElement>('.agy-message-revert');
    if (revert) {
      const nativeRevert = step.querySelector<HTMLButtonElement>('[data-testid="revert-button"]')
        || step.closest<HTMLElement>('[role="article"]')?.querySelector<HTMLButtonElement>('[data-testid="revert-button"]')
        || null;
      if (revert.hidden !== !nativeRevert) revert.hidden = !nativeRevert;
      if (revert.disabled !== !!nativeRevert?.disabled) revert.disabled = !!nativeRevert?.disabled;
    }
  }
  const fingerprint = `${conversation}:${steps.map((step) => step.dataset.agyMessageKey).join(',')}`;
  if (!messageIndexPending && fingerprint !== messageIndexFingerprint && steps.length) {
    messageIndexPending = true; messageIndexFingerprint = fingerprint;
    void webFrame.executeJavaScript(`(${nativeMessageInfoInPage.toString()})()`).then((infos) => {
      for (const info of infos || []) if (!info.error) messageIndexes.set(info.key, info);
      syncMessageRevisionVisibility();
    }).catch(() => {}).finally(() => { messageIndexPending = false; });
  }
  syncMessageRevisionVisibility();
}
function syncMessageRevisionVisibility(): void {
  const steps = [...document.querySelectorAll<HTMLElement>('[data-testid="user-input-step"]')];
  steps.forEach((step) => {
    const record = messageRevisions.find((revision) => revision.id === step.dataset.agyMessageRevision);
    const info = messageIndexes.get(step.dataset.agyMessageKey || '');
    if (record && info) messageAppliedRanges.set(record.id, { from: record.targetStepIndex, to: info.stepIndex });
  });
  const ranges = [...messageAppliedRanges.values()];
  for (const step of steps) {
    const info = messageIndexes.get(step.dataset.agyMessageKey || '');
    const turn = step.closest<HTMLElement>('[data-turn-content]');
    const hidden = info && ranges.some((revision) => info.stepIndex >= revision.from && info.stepIndex < revision.to);
    if (turn && hidden && !turn.hasAttribute('data-agy-replaced-turn')) turn.dataset.agyReplacedTurn = 'true';
    else if (turn && !hidden && turn.hasAttribute('data-agy-replaced-turn')) turn.removeAttribute('data-agy-replaced-turn');
  }
}

let claudeAvatarUrl = '';
function applyUserAvatarEl(el: HTMLElement | null, displayName: string, avatarUrl: string): void {
  if (!el) return;
  const initials = displayName.split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || 'AG';
  const safeUrl = /^(?:https:\/\/|data:image\/)/i.test(avatarUrl) ? avatarUrl : '';
  if (safeUrl) {
    const existingImg = el.querySelector<HTMLImageElement>('img.agy-user-avatar-img');
    if (existingImg && existingImg.getAttribute('src') === safeUrl) return;
    el.textContent = '';
    const img = document.createElement('img');
    img.className = 'agy-user-avatar-img';
    img.src = safeUrl;
    img.alt = displayName || 'User';
    img.referrerPolicy = 'no-referrer';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:999px;display:block;';
    img.addEventListener('error', () => {
      if (img.parentElement === el) el.textContent = initials;
    }, { once: true });
    el.append(img);
  } else {
    if (el.querySelector('img')) el.textContent = initials;
    else if (el.textContent !== initials) el.textContent = initials;
  }
}
function syncClaudeIdentity(status?: PoolStatusData): void {
  const account = status?.accounts?.find((entry) => entry.id === status.activeAccountId || entry.isActive);
  if (account) {
    claudeDisplayName = account.name || account.label || account.email?.split('@')[0] || 'Antigravity+';
    if (account.picture) claudeAvatarUrl = account.picture;
  } else if (nativeControlState?.history?.userName) {
    claudeDisplayName = nativeControlState.history.userName;
  }
  if (nativeControlState?.history?.userAvatar) claudeAvatarUrl = nativeControlState.history.userAvatar;
  document.querySelectorAll('[data-agy-account-name]').forEach((element) => {
    if (element.textContent !== claudeDisplayName) element.textContent = claudeDisplayName;
  });
  applyUserAvatarEl(document.getElementById('agy-zc-user-avatar'), claudeDisplayName, claudeAvatarUrl);
  const profile = document.getElementById('agy-cx-rail-profile');
  if (profile && profile.dataset.name !== claudeDisplayName) profile.dataset.name = claudeDisplayName;
  applyUserAvatarEl(document.getElementById('agy-cx-rail-profile'), claudeDisplayName, claudeAvatarUrl);
  applyUserAvatarEl(document.getElementById('agy-claude-user-avatar'), claudeDisplayName, claudeAvatarUrl);
  const planMeta = resolvePlanUpgradeMeta(nativeControlState?.userTier);
  document.querySelectorAll<HTMLElement>('[data-agy-account-plan]').forEach((el) => {
    const label = planMeta.planName || 'Antigravity+';
    if (el.textContent !== label) el.textContent = label;
  });
  const heading = document.querySelector('#agy-new-chat-welcome h1');
  const greeting = claudeDisplayName === 'Antigravity+' ? 'What’s up next?' : `What’s up next, ${claudeDisplayName}?`;
  if (heading && heading.textContent !== greeting) heading.textContent = greeting;
}

function syncClaudeHeader(): void {
  const nav = document.querySelector<HTMLElement>('[role="navigation"][aria-label="Sidebar"]');
  const edge = nav?.getBoundingClientRect().right || 0;
  const value = `${Math.max(142, edge)}px`;
  if (document.body.style.getPropertyValue('--agy-sidebar-edge') !== value) document.body.style.setProperty('--agy-sidebar-edge', value);
  const pane = document.querySelector<HTMLElement>('[data-aux-pane-open="true"]');
  const auxEdge = `${pane?.getBoundingClientRect().left || window.innerWidth}px`;
  if (document.body.style.getPropertyValue('--agy-aux-edge') !== auxEdge) document.body.style.setProperty('--agy-aux-edge', auxEdge);
}

function syncClaudeAuxActions(): void {
  const controls = [
    { id: 'toggle-overview-panel', label: 'Toggle overview panel', icon: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor"><rect x="2.5" y="2" width="11" height="12" rx="1.5"/><path d="M5 5.5h6M5 8h6M5 10.5h4"/></svg>' },
    { id: 'toggle-maximize-pane', label: 'Maximize or restore pane', icon: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg>' },
    { id: 'toggle-aux-sidebar', label: 'Toggle side panel', icon: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor"><rect x="2" y="2" width="12" height="12" rx="1"/><path d="M10 2v12"/></svg>' },
  ];
  let bar = document.getElementById('agy-aux-actions');
  const chromeTrailing = document.querySelector('#agy-claude-chrome-bar .agy-chrome-trailing');
  const termBtn = document.getElementById('agy-top-term-btn');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'agy-aux-actions';
    if (chromeTrailing && termBtn) chromeTrailing.insertBefore(bar, termBtn);
    else if (chromeTrailing) chromeTrailing.prepend(bar);
    else document.body.append(bar);
  } else if (chromeTrailing && bar.parentElement !== chromeTrailing) {
    if (termBtn && termBtn.parentElement === chromeTrailing) chromeTrailing.insertBefore(bar, termBtn);
    else chromeTrailing.prepend(bar);
  }
  for (const control of controls) {
    const native = document.querySelector<HTMLButtonElement>(`button[data-testid="${control.id}"]`);
    let proxy = bar.querySelector<HTMLButtonElement>(`[data-agy-aux-action="${control.id}"]`);
    if (!native) { proxy?.remove(); continue; }
    if (!proxy) {
      proxy = document.createElement('button'); proxy.type = 'button';
      proxy.dataset.agyAuxAction = control.id; proxy.title = control.label; proxy.setAttribute('aria-label', control.label);
      proxy.innerHTML = control.icon;
      proxy.addEventListener('click', () => document.querySelector<HTMLButtonElement>(`button[data-testid="${control.id}"]`)?.click());
      const next = controls.slice(controls.indexOf(control) + 1).map(item => bar!.querySelector(`[data-agy-aux-action="${item.id}"]`)).find(Boolean);
      bar.insertBefore(proxy, next || null);
    }
  }
}

function morphToClaudeDesktop(): void {
  if (isAuthOrOnboardingScreen()) { suspendCustomUiForAuthScreen(); return; }
  if (!document.documentElement.classList.contains('agy-theme-claude')) {
    document.documentElement.classList.add('agy-theme-claude');
  }
  if (!document.body.classList.contains('agy-theme-claude')) {
    document.body.classList.add('agy-theme-claude');
  }
  const modeClass = `agy-mode-${agyCurrentMode}`;
  if (!document.body.classList.contains(modeClass)) {
    document.body.classList.remove('agy-mode-home', 'agy-mode-code', 'agy-mode-chat');
    document.body.classList.add(modeClass);
  }

  // 1. Top Chrome Bar (single unified 36px window header)
  let bar = document.getElementById('agy-claude-chrome-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'agy-claude-chrome-bar';
    bar.innerHTML = `
      <button type="button" class="agy-chrome-btn" title="Menu" id="agy-top-menu-btn">${CLAUDE_ICONS.menu}</button>
      <button type="button" class="agy-chrome-btn" title="Toggle Sidebar (Ctrl+B)" id="agy-top-sidebar-btn">${CLAUDE_ICONS.sidebarToggle}</button>
      <button type="button" class="agy-chrome-btn" title="Back" id="agy-top-back-btn">${CLAUDE_ICONS.back}</button>
      <button type="button" class="agy-chrome-btn" title="Forward" id="agy-top-fwd-btn">${CLAUDE_ICONS.forward}</button>
      <button type="button" class="agy-chrome-title-wrap" id="agy-claude-chrome-proj" title="Workspace">${CLAUDE_ICONS.laptop}<span id="agy-claude-chrome-proj-name">Workspace</span></button>
      <div class="agy-chrome-trailing">
        <button type="button" class="agy-chrome-btn active" title="Terminal" id="agy-top-term-btn">${CLAUDE_ICONS.terminal}</button>
        <button type="button" class="agy-chrome-btn" aria-label="Minimize" data-agy-window-action="minimize"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="M1 6h10"/></svg></button>
        <button type="button" class="agy-chrome-btn" aria-label="Maximize or restore" data-agy-window-action="maximize"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><rect x="1.5" y="1.5" width="9" height="9"/></svg></button>
        <button type="button" class="agy-chrome-btn" aria-label="Close window" data-agy-window-action="close"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 2 8 8m0-8-8 8"/></svg></button>
      </div>
    `;
    document.body.prepend(bar);
    bar.querySelector('#agy-claude-chrome-proj')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openProjectModal('claude', 'open');
    });
  }
  const chromeProjName = document.getElementById('agy-claude-chrome-proj-name');
  const nativeSeg = document.querySelector<HTMLElement>('[data-testid="breadcrumb-segment"]')?.textContent?.trim();
  const wsName = collectWorkspacePaths()[0]?.name || nativeSeg || 'Workspace';
  if (chromeProjName && chromeProjName.textContent !== wsName) chromeProjName.textContent = wsName;

  // Some pane toolbars share the top row with the custom window buttons.
  const windowControls = bar.querySelector<HTMLElement>('.agy-chrome-trailing');
  const controlsLeft = windowControls?.getBoundingClientRect().left ?? window.innerWidth;
  document.querySelectorAll<HTMLElement>('[data-testid="pane-titlebar-toolbar"]').forEach(toolbar => {
    const parent = toolbar.parentElement?.getBoundingClientRect();
    const gap = parent && parent.height > 0 && parent.top < 36 && controlsLeft > 0
      ? Math.max(0, Math.min(parent.width / 2, parent.right - controlsLeft + 8)) : 0;
    if (gap > 0) {
      const value = `${Math.ceil(gap)}px`;
      if (toolbar.style.getPropertyValue('--agy-window-gap') !== value) toolbar.style.setProperty('--agy-window-gap', value);
      if (!toolbar.hasAttribute('data-agy-window-gap')) toolbar.setAttribute('data-agy-window-gap', '');
    } else if (toolbar.hasAttribute('data-agy-window-gap')) {
      toolbar.removeAttribute('data-agy-window-gap'); toolbar.style.removeProperty('--agy-window-gap');
    }
  });

  // 2. Sidebar Header
  const realNav = document.querySelector<HTMLElement>('div[role="navigation"][aria-label="Sidebar"]');
  if (realNav) {
    const collapsed = realNav.getBoundingClientRect().width < 20 || realNav.style.display === 'none';
    if (document.body.classList.contains('agy-claude-sidebar-collapsed') !== collapsed) {
      document.body.classList.toggle('agy-claude-sidebar-collapsed', collapsed);
    }
    let sHeader = realNav.querySelector('#agy-claude-sidebar-header') as HTMLElement | null;
    if (!sHeader) {
      sHeader = document.createElement('div');
      sHeader.id = 'agy-claude-sidebar-header';
      sHeader.innerHTML = `
        <div class="agy-claude-mode-pills" role="group" aria-label="Mode">
          <button type="button" class="agy-mode-pill ${agyCurrentMode === 'home' ? 'active' : ''}" data-mode="home">
            ${CLAUDE_ICONS.cowork}
            <span>Cowork</span>
          </button>
          <button type="button" class="agy-mode-pill ${agyCurrentMode === 'code' ? 'active' : ''}" data-mode="code">
            ${CLAUDE_ICONS.code}
            <span>Code</span>
          </button>
        </div>

        <button type="button" class="agy-sidebar-row-btn agy-new-btn" id="agy-claude-new-btn">
          <span class="agy-new-plus-icon">${CLAUDE_ICONS.plus}</span>
          <span>New</span>
        </button>

        <div id="agy-sidebar-nav-items">
          <button type="button" class="agy-sidebar-row-btn" id="agy-nav-customize">${claudeIconGlyph('Settings', 15)}<span>Customize</span></button>
          <details id="agy-sidebar-more"><summary>${claudeIconGlyph('CaretRight', 13)}<span>More</span></summary>
            <button type="button" class="agy-sidebar-row-btn" id="agy-nav-projects">${claudeIconGlyph('Folder', 15)}<span>${t('projects')}</span></button>
            <button type="button" class="agy-sidebar-row-btn" id="agy-nav-history">${claudeIconGlyph('History', 15)}<span>History</span></button>
            <button type="button" class="agy-sidebar-row-btn" id="agy-nav-scheduled">${claudeIconGlyph('ExtendedThinking', 15)}<span>Scheduled</span></button>
          </details>
        </div>
      `;
      realNav.prepend(sHeader);
    } else {
      sHeader.querySelectorAll('.agy-mode-pill').forEach(p => {
        const isTarget = p.getAttribute('data-mode') === agyCurrentMode;
        if (p.classList.contains('active') !== isTarget) p.classList.toggle('active', isTarget);
      });
    }

    // 2b. Claude Update Available Pill (only visible when Antigravity has an update)
    let clUpdate = realNav.querySelector('#agy-cl-update-pill') as HTMLButtonElement | null;
    if (!clUpdate) {
      clUpdate = document.createElement('button');
      clUpdate.id = 'agy-cl-update-pill';
      clUpdate.type = 'button';
      clUpdate.style.cssText = 'display:none;align-items:center;gap:8px;width:calc(100% - 16px);margin:4px 8px;padding:7px 11px;border-radius:10px;border:1px solid rgba(217,119,87,0.35);background:rgba(217,119,87,0.14);color:#faf9f5;font-size:12.5px;font-weight:500;cursor:pointer;';
      clUpdate.innerHTML = `<span style="color:#d97757;display:inline-flex;">${claudeIconGlyph('Download', 15)}</span><span>${t('updateAvailable')}</span>`;
      clUpdate.addEventListener('click', (e) => {
        e.stopPropagation();
        findNativeAntigravityUpdateButton()?.click();
      });
      realNav.append(clUpdate);
    }
    const nativeUpdateBtn = findNativeAntigravityUpdateButton();
    if (nativeUpdateBtn) nativeUpdateBtn.setAttribute('data-agy-native-update-ghost', 'true');
    const hasNativeUpdate = Boolean(nativeUpdateBtn);
    clUpdate.style.display = hasNativeUpdate ? 'flex' : 'none';

    // 3. Official Claude Desktop User Card at Sidebar bottom (Photo 8)
    let uCard = realNav.querySelector('#agy-claude-user-card') as HTMLButtonElement | null;
    if (!uCard) {
      uCard = document.createElement('button');
      uCard.id = 'agy-claude-user-card';
      uCard.type = 'button';
      uCard.innerHTML = `
        <span class="agy-cl-user-avatar" id="agy-claude-user-avatar">AG</span>
        <span class="agy-cl-user-meta">
          <span class="agy-cl-user-name" data-agy-account-name></span>
          <span class="agy-cl-user-plan" data-agy-account-plan>Antigravity+</span>
        </span>
        <span style="margin-left: auto; color: var(--cds-text-muted); flex-shrink: 0;">${claudeIconGlyph('CaretDown', 13)}</span>
      `;
      realNav.append(uCard);
    }
  }

  // 4. Composer & Project Pills
  const inputBox = document.getElementById('antigravity.agentSidePanelInputBox');
  if (inputBox) {
    syncNativeErrorCards();
    syncOriginalClawd(inputBox);
    // Project selection pills: ONLY SHOWN IN NEW CHAT (when native project-selector-trigger exists AND no messages)
    const nativeProjectTrigger = document.querySelector('button[data-testid="project-selector-trigger"]') as HTMLButtonElement | null;
    // Empty scroll containers are also mounted on the new-chat screen.
    const hasMessages = nativeControlState?.existingConversation === true || Array.from(document.querySelectorAll(
      '[data-testid="virtuoso-item-list"] > *, [class*="chat-scroll"] > *, [data-message-id], [data-turn-content], [data-testid="user-input-step"], [data-testid="planner-response-text"], [data-agy-native-error-card="true"]',
    )).some(el => !el.closest('[role="navigation"]'));
    let emptyScreen: HTMLElement | null = inputBox.parentElement;
    while (emptyScreen && !emptyScreen.className.includes('pt-[30vh]')) emptyScreen = emptyScreen.parentElement;
    // 2.29 separates the scrollable home greeting from the bottom composer.
    if (!emptyScreen) {
      const home = inputBox.closest('.agy-home');
      const greeting = home?.querySelector<HTMLElement>('[data-testid="home-greeting"]');
      emptyScreen = greeting?.parentElement?.parentElement || null;
      if (emptyScreen) emptyScreen.dataset.agyNewChat = 'v229';
    }
    if (emptyScreen) {
      if (!emptyScreen.dataset.agyNewChat) emptyScreen.dataset.agyNewChat = 'true';
      if (!emptyScreen.querySelector('#agy-new-chat-welcome')) {
        const welcome = document.createElement('div');
        welcome.id = 'agy-new-chat-welcome';
        welcome.innerHTML = `${CLAUDE_ICONS.spark}<h1>What’s up next?</h1>`;
        emptyScreen.prepend(welcome);
      }
      renderChatHistoryOverview(emptyScreen);
    }
    const route = (window.location.hash.replace(/^#/, '') || window.location.pathname).split('?')[0];
    const isNewChatRoute = nativeControlState?.existingConversation === false || /^\/(?:new|new-chat|chat\/?|chat\/new)?\/?$/.test(route);
    let projectPills = document.getElementById('agy-claude-project-pills');

    if (nativeProjectTrigger && isNewChatRoute && !hasMessages) {
      const currentProjectPath = nativeProjectTrigger.querySelector('span.truncate')?.textContent?.trim() || 'No Project';
      const currentProjectName = currentProjectPath.replace(/[/\\]+$/, '').split(/[/\\]/).pop() || currentProjectPath;
      if (!projectPills) {
        projectPills = document.createElement('div');
        projectPills.id = 'agy-claude-project-pills';
        projectPills.className = 'agy-project-pills';
        projectPills.innerHTML = `
          <button type="button" class="agy-project-pill agy-pill-folder" id="agy-project-folder-btn" title="Select project">
            ${claudeIconGlyph('Folder', 14)}
            <span id="agy-project-folder-name"></span>
            <span class="agy-pill-chevron">${claudeIconGlyph('CaretDown', 12)}</span>
          </button>
          <button type="button" class="agy-project-pill agy-pill-add" id="agy-project-add-btn" title="Open folder / New project">
            ${claudeIconGlyph('FolderPlus', 14)}
          </button>
        `;
        projectPills.querySelector('#agy-project-folder-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          syncProjectPickerAnchor();
          const trig = document.querySelector('button[data-testid="project-selector-trigger"]') as HTMLButtonElement | null;
          trig?.click();
        });
        projectPills.querySelector('#agy-project-add-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          launchClaudeCreateProject();
        });
      }
      const nameEl = projectPills.querySelector('#agy-project-folder-name');
      if (nameEl && nameEl.textContent !== currentProjectName) nameEl.textContent = currentProjectName;
    } else {
      // In active conversation or when trigger is gone: REMOVE project pills!
      if (projectPills) {
        projectPills.remove();
        projectPills = null;
      }
    }

    // Enter / Stop button inside composer
    let enterBtn = inputBox.querySelector('.agy-enter-btn') as HTMLButtonElement | null;
    if (!enterBtn) {
      enterBtn = document.createElement('button');
      enterBtn.className = 'agy-enter-btn';
      enterBtn.type = 'button';
      enterBtn.title = 'Send (Enter)';
      enterBtn.innerHTML = CLAUDE_ICONS.enter;
      inputBox.append(enterBtn);
    }

    const ta = inputBox.querySelector('textarea, [contenteditable="true"]') as HTMLElement | null;
    if (ta && !(ta as any)._agyObserverAttached) {
      (ta as any)._agyObserverAttached = true;
      ta.addEventListener('input', updateEnterBtnState);
      ta.addEventListener('keyup', updateEnterBtnState);
    }
    updateEnterBtnState();

    // Claude Code keeps the attachment control in the input and workspace
    // controls on the separate row underneath it.
    let attachBtn = document.getElementById('agy-btn-attach') as HTMLButtonElement | null;
    if (!attachBtn) {
      attachBtn = document.createElement('button');
      attachBtn.id = 'agy-btn-attach';
      attachBtn.type = 'button';
      attachBtn.className = 'agy-btn-plus-big';
      attachBtn.title = 'Add context (Ctrl+U)';
      attachBtn.innerHTML = CLAUDE_ICONS.plus;
    }
    if (attachBtn.parentElement !== inputBox) inputBox.append(attachBtn);

    // Keep the toolbar separate from the native input box.
    let footer = document.getElementById('agy-claude-composer-footer');
    if (!footer) {
      footer = document.createElement('div');
      footer.id = 'agy-claude-composer-footer';
      footer.className = 'agy-composer-footer';
      footer.setAttribute('role', 'group');
      footer.setAttribute('aria-label', 'Message options');
      footer.innerHTML = `
        <div class="agy-composer-footer-left">
          <button type="button" class="agy-ctrl-pill" id="agy-pill-permissions" hidden>Mode</button>
        </div>
        <div class="agy-composer-footer-right">
          <button type="button" class="agy-ctrl-pill" id="agy-pill-model" style="font-weight: 500; color: var(--cds-text-secondary);">Select model</button>
          <button type="button" class="agy-ctrl-pill" id="agy-pill-effort" style="font-weight: 500; color: var(--cds-text-muted);">Medium</button>
          <button type="button" class="agy-ctrl-pill" id="agy-pill-context" title="Context usage">
            ${getContextRingSvg(0, 14, 1.8)}
          </button>
        </div>
      `;
      inputBox.after(footer);

      // Composer clicks are handled once by attachClaudeDelegation.
    }

    // React can replace or move the native composer without removing our siblings.
    if (inputBox.nextElementSibling !== footer) inputBox.after(footer);
    if (projectPills) {
      const footerLeft = footer.querySelector('.agy-composer-footer-left');
      if (projectPills.parentElement !== footerLeft) footerLeft?.prepend(projectPills);
      syncEnvironmentControl();
    }

    // Disclaimer
    let disclaimer = document.getElementById('agy-claude-disclaimer');
    if (!disclaimer) {
      disclaimer = document.createElement('div');
      disclaimer.id = 'agy-claude-disclaimer';
      disclaimer.className = 'agy-claude-disclaimer';
      disclaimer.textContent = 'Claude is AI and can make mistakes. Please double-check responses.';
      footer.after(disclaimer);
    }
    const targetDisp = agyCurrentMode === 'code' ? 'none' : 'block';
    if (disclaimer.style.display !== targetDisp) disclaimer.style.display = targetDisp;

    if (footer.nextElementSibling !== disclaimer) footer.after(disclaimer);
    const placeholderText = nativeControlState?.running
      ? 'Enter to send, Ctrl+Enter to queue for later'
      : agyCurrentMode === 'code' ? 'Describe a task or ask a question' : 'Write a message…';
    applyThemedPlaceholder(inputBox, placeholderText);
    updateModelAndEffortPills();
  } else {
    document.getElementById('agy-clawd')?.remove();
    document.getElementById('agy-claude-project-pills')?.remove();
    document.getElementById('agy-new-chat-welcome')?.remove();
    document.getElementById('agy-chat-history-overview')?.remove();
    document.querySelectorAll('[data-agy-new-chat]').forEach(element => element.removeAttribute('data-agy-new-chat'));
    document.getElementById('agy-claude-composer-footer')?.remove();
    document.getElementById('agy-claude-disclaimer')?.remove();
  }

  markSidebarRowActions();
  document.querySelectorAll<HTMLElement>('[data-testid="project-header"]').forEach((header) => {
    const path = getProjectPathFromHeader(header) || header.getAttribute('data-project-label') || '';
    const customLabel = path ? agyProjectsMeta.projects[path]?.label?.trim() : '';
    const name = customLabel || (path ? path.replace(/[/\\]+$/, '').split(/[/\\]/).pop() || path : '');
    const label = header.querySelector<HTMLElement>('span.truncate');
    if (label && name && label.dataset.agyFolderName !== name) label.dataset.agyFolderName = name;
    if (path && header.title !== path) header.title = path;
  });
  const titlebar = document.querySelector<HTMLElement>('[data-testid="pane-titlebar-toolbar"]')?.parentElement;
  if (titlebar) {
    if (!titlebar.dataset.agyChatTitlebar) titlebar.dataset.agyChatTitlebar = 'true';
    const breadcrumb = titlebar.querySelector('[data-testid="breadcrumb-segment"]');
    if (breadcrumb && !titlebar.querySelector('#agy-chat-location-icon')) {
      const icon = document.createElement('span'); icon.id = 'agy-chat-location-icon';
      icon.innerHTML = CLAUDE_ICONS.laptop; icon.setAttribute('aria-hidden', 'true');
      breadcrumb.before(icon);
    }
    if (
      titlebar.parentElement
      && titlebar.parentElement.tagName !== 'MAIN'
      && !titlebar.parentElement.querySelector('[data-testid="autoscroll-viewport"], [data-testid="agent-input-box"]')
      && !titlebar.parentElement.dataset.agyChatTitlebarSlot
    ) {
      titlebar.parentElement.dataset.agyChatTitlebarSlot = 'true';
    }
  }
  syncClaudeHeader();
  syncComposerFrost();
  syncClaudeAuxActions();
  syncCoworkView();
  syncClaudeIdentity();
  syncClaudeActivity();
  syncClaudeMarkdown();
  syncMessageControls();
  syncProjectPickerAnchor();
  syncPermissionsControl();
  syncClaudeSettingsSkin();
  syncProjectBadges();
  syncChatRowActions();
  ensureSharedUiStyles();
  if (document.getElementById('agy-sidebar-resizer')) clearCustomSidebarResizer();
  markNativeTopRightGhosts(true);
  attachClaudeDelegation();
  document.querySelectorAll<HTMLElement>('[data-testid="sidebar-toggle"]').forEach((button) => {
    if (button.parentElement && button.parentElement.getAttribute('data-agy-native-sidebar-toolbar') !== 'true') {
      button.parentElement.setAttribute('data-agy-native-sidebar-toolbar', 'true');
    }
  });
  if (realNav) {
    Array.from(realNav.children).forEach((child) => {
      if (child.id.startsWith('agy-')) return;
      if (child.querySelector('[data-testid="project-header"], [data-testid="conversation-row-sidebar"], [data-testid="virtuoso-item-list"], [data-testid="sidebar-add-project-button"]')) {
        if (child.hasAttribute('data-agy-native-navigation')) child.removeAttribute('data-agy-native-navigation');
        return;
      }
      if (child.querySelector('[data-testid="history-button"], [data-testid="new-conversation-button"]')) {
        if (child.getAttribute('data-agy-native-navigation') !== 'true') {
          child.setAttribute('data-agy-native-navigation', 'true');
        }
      }
    });
  }
}

// ─── Popovers Implementation ───────────────────────────────────────────
function toggleUserMenu(): void {
  let menu = document.getElementById('agy-claude-user-menu');
  if (menu) { menu.remove(); return; }

  menu = document.createElement('div');
  menu.id = 'agy-claude-user-menu';
  menu.className = 'agy-claude-popover';
  menu.style.bottom = '44px';
  menu.style.left = '8px';

  menu.innerHTML = `
    <div class="agy-menu-user-header" style="padding: 6px 10px 4px 10px;">
      <div class="agy-menu-user-title" data-agy-account-name style="font-weight: 400; color: #92918a; font-size: 13px;"></div>
      <div class="agy-menu-user-subtitle" style="font-size: 11.5px; color: #898781;">Gateway</div>
    </div>
    <div class="agy-menu-divider"></div>
    <button type="button" class="agy-menu-item" id="agy-btn-settings">
      ${CLAUDE_ICONS.gear}
      <span>Settings</span>
      <span class="agy-menu-shortcut">Ctrl+,</span>
    </button>
    <button type="button" class="agy-menu-item" id="agy-btn-projects">
      ${CLAUDE_ICONS.folderPlus}
      <span>Projects &amp; Workspaces</span>
    </button>
    <button type="button" class="agy-menu-item" id="agy-btn-switch-ui">
      ${CLAUDE_ICONS.spark}
      <span>${agyEsc(t('switchUi'))}</span>
      <span class="agy-menu-shortcut">›</span>
    </button>
  `;
  document.body.append(menu);
  syncClaudeIdentity();

  menu.querySelector('#agy-btn-settings')?.addEventListener('click', (e) => {
    e.stopPropagation();
    menu?.remove();
    openSettingsDialog();
  });
  menu.querySelector('#agy-btn-projects')?.addEventListener('click', (e) => {
    e.stopPropagation();
    menu?.remove();
    launchClaudeCreateProject();
  });
  menu.querySelector('#agy-btn-switch-ui')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const card = document.getElementById('agy-claude-user-card') || (e.currentTarget as HTMLElement);
    menu?.remove();
    openUiSwitcherMenu(card);
  });

  const closeHandler = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!menu?.contains(target) && !target?.closest('#agy-claude-user-card')) {
      menu?.remove();
      document.removeEventListener('click', closeHandler);
    }
  };
  setTimeout(() => document.addEventListener('click', closeHandler), 50);
}

function openClaudeModelPopover(): void {
  const existing = document.getElementById('agy-claude-model-popover');
  document.getElementById('agy-model-orchestrator-submenu')?.remove();
  if (existing) { existing.remove(); return; }
  const props = getModelFiberProps();
  const allOptions: NativeModelOptionEntry[] = Array.isArray(props?.modelOptions) ? props.modelOptions : [];
  recordOfficialModelIcons(props?.selectedModel, allOptions);
  const { available: options, locked: lockedOptions, lockedHeader } = partitionModelPickerOptions(allOptions);
  const current = props?.selectedModel;
  const orderedItems = buildOrderedModelPickerItems(options);
  const planMeta = resolvePlanUpgradeMeta(nativeControlState?.userTier);
  const extSvg = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5l-6 6M6.5 3.5H4a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 4 13.5h7a1.5 1.5 0 0 0 1.5-1.5V9.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const isCodexModelPop = document.body.classList.contains('agy-theme-codex');
  const pop = document.createElement('div');
  pop.id = 'agy-claude-model-popover';
  pop.className = isCodexModelPop ? 'agy-claude-popover agy-cx-model-popover' : 'agy-claude-popover';
  pop.style.width = isCodexModelPop ? '254px' : '310px';
  pop.style.maxHeight = isCodexModelPop ? 'min(320px, 76vh)' : 'min(520px, 76vh)';
  pop.style.overflowY = 'auto';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Select model');
  const closePopoverAndSub = () => {
    document.getElementById('agy-model-orch-effort-submenu')?.remove();
    document.getElementById('agy-model-orchestrator-submenu')?.remove();
    pop.remove();
  };
  let orchCloseTimer: ReturnType<typeof setTimeout> | undefined;
  const hideOrchSubmenu = () => {
    document.getElementById('agy-model-orch-effort-submenu')?.remove();
    document.getElementById('agy-model-orchestrator-submenu')?.remove();
    pop.querySelector('[data-agy-orchestrator-trigger]')?.setAttribute('data-submenu-open', 'false');
  };

  const hdr = document.createElement('div');
  hdr.className = 'agy-model-hdr';
  hdr.textContent = isCodexModelPop ? 'Выбрать модель' : t('modelHeader');
  pop.append(hdr);
  if (isCodexModelPop) {
    const group = document.createElement('div');
    group.className = 'agy-cx-model-default-group';
    group.innerHTML = '<span>По умолчанию</span><small>Рекомендуемый набор моделей</small>';
    pop.append(group);
  }
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.padding = '4px 10px';
  if (!allOptions.length) status.textContent = 'Model controls are loading. Reopen this picker in a moment.';

  const bindSelectOption = (button: HTMLButtonElement, option: NativeModelOptionEntry) => {
    button.addEventListener('click', async (event) => {
      event.stopPropagation();
      button.disabled = true;
      try {
        const latest = getModelFiberProps();
        const target = latest?.modelOptions?.find((opt: any) => String(opt.value) === String(option.value) && !opt.disabled);
        if (!target || await latest.setSelectedModel(target) === false) throw new Error('Model is no longer available. Reopen the picker.');
        recordModelLastEffort(String(target.label || ''));
        updateModelAndEffortPills();
        closePopoverAndSub();
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'Could not change model.';
        button.disabled = false;
      }
    });
  };

  let regularIndex = 0;
  for (const entry of orderedItems) {
    if (entry.kind === 'model') {
      const family = entry.family;
      const index = regularIndex++;
      const variants = options.filter((option) => modelFamily(option.label || '') === family);
      const option = pickPreferredModelVariant(variants, current?.value);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'agy-model-opt';
      button.disabled = !!option.disabled;
      button.dataset.modelValue = String(option.value);
      const iconHtml = renderOfficialModelIcon(option.label || family, 14, { iconDetails: option.iconDetails, allOptions, reserveSlot: true });
      const lastEff = getModelLastEffort(family, variants, current?.value);
      button.innerHTML = `<span class="agy-model-opt-main">${iconHtml}<div class="agy-model-opt-info" style="flex-direction:row;align-items:baseline;gap:6px;"><div class="agy-model-opt-name"></div><div class="agy-model-opt-desc"></div></div></span><span class="agy-model-opt-check"></span>`;
      const infoEl = button.querySelector('.agy-model-opt-info')!;
      const nameEl = button.querySelector('.agy-model-opt-name')!;
      nameEl.textContent = family;
      const descEl = button.querySelector('.agy-model-opt-desc')!;
      if (option.disabled) {
        (infoEl as HTMLElement).style.flexDirection = 'column';
        (infoEl as HTMLElement).style.gap = '2px';
        descEl.textContent = option.tagTitle || 'Unavailable for this account';
      } else {
        descEl.remove();
        if (lastEff) {
          const effBadge = document.createElement('span');
          effBadge.className = 'agy-model-last-effort';
          effBadge.textContent = lastEff;
          infoEl.append(effBadge);
        }
      }
      const selected = modelFamily(current?.label || '') === family;
      button.setAttribute('aria-pressed', String(selected));
      if (!isCodexModelPop && index < 9) {
        button.dataset.modelShortcut = String(index + 1);
        button.setAttribute('aria-keyshortcuts', String(index + 1));
        button.querySelector('.agy-model-opt-check')!.textContent = String(index + 1);
      }
      if (selected) button.querySelector('.agy-model-opt-check')!.innerHTML = CLAUDE_ICONS.check;
      button.addEventListener('mouseenter', () => { clearTimeout(orchCloseTimer); hideOrchSubmenu(); });
      bindSelectOption(button, option);
      pop.append(button);
    } else {
      // Official Antigravity 2.40 style (Photo 2 & 3): Orchestrator IN THE MIDDLE (between Gemini & Claude),
      // with empty 14px spacer slot (no fake icon) and 2-level flyout submenu: Planner Model -> Thinking Effort!
      const orchestratorFamilies = entry.families;
      const planners: NativeModelOptionEntry[] = Array.isArray(props?.orchestratorPlanners) ? props.orchestratorPlanners : [];
      const activePlanner: NativeModelOptionEntry | undefined = props?.orchestratorSelectedPlanner || planners[0];
      const orchBaseOpt = options.find((o) => isOrchestratorModelLabel(String(o.label || '')) && !o.disabled);
      const iconPool = planners.length ? [...allOptions, ...planners] : allOptions;
      const orchSelected = isOrchestratorModelLabel(current?.label || '');
      const orchBtn = document.createElement('button');
      orchBtn.type = 'button';
      orchBtn.className = 'agy-model-opt agy-model-submenu-trigger';
      orchBtn.setAttribute('data-agy-orchestrator-trigger', 'true');
      orchBtn.setAttribute('aria-haspopup', 'menu');
      orchBtn.setAttribute('aria-pressed', String(orchSelected));
      orchBtn.setAttribute('data-submenu-open', 'false');
      const activePlannerTag = orchSelected && activePlanner
        ? `${modelFamily(activePlanner.label || '')}${extractEffortName(activePlanner.label || '') ? ` ${extractEffortName(activePlanner.label || '')}` : ''}`
        : '';
      orchBtn.innerHTML = `<span class="agy-model-opt-main">${renderModelIconSpacer(14)}<div class="agy-model-opt-info" style="flex-direction:row;align-items:baseline;gap:6px;"><div class="agy-model-opt-name">${agyEsc(t('orchestrator'))}</div>${activePlannerTag ? `<span style="font-size:12px;opacity:.58;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${agyEsc(activePlannerTag)}</span>` : ''}</div></span><span class="agy-model-submenu-right">${orchSelected ? `<span class="agy-model-opt-check" style="margin-left:0;">${CLAUDE_ICONS.check}</span>` : ''}<span class="agy-model-submenu-chevron" aria-hidden="true">${CODEX_OFFICIAL_ICONS.chevronRight16}</span></span>`;

      const openOrchSubmenu = () => {
        clearTimeout(orchCloseTimer);
        document.getElementById('agy-model-orch-effort-submenu')?.remove();
        document.getElementById('agy-model-orchestrator-submenu')?.remove();
        const sub = document.createElement('div');
        sub.id = 'agy-model-orchestrator-submenu';
        sub.className = 'agy-claude-popover agy-model-submenu';
        sub.setAttribute('role', 'menu');
        sub.setAttribute('aria-label', t('orchestrator'));
        let effortCloseTimer: ReturnType<typeof setTimeout> | undefined;
        const hideEffortSub = () => document.getElementById('agy-model-orch-effort-submenu')?.remove();

        if (planners.length > 0) {
          const plannerFamilies = [...new Set(planners.map((p) => modelFamily(String(p.label || ''))).filter(Boolean))];
          for (const pfam of plannerFamilies) {
            const pVariants = planners.filter((p) => modelFamily(String(p.label || '')) === pfam && !p.disabled);
            if (!pVariants.length) continue;
            const preferred = pickPreferredModelVariant(pVariants, activePlanner?.value);
            const effLabel = extractEffortName(preferred.label || '');
            const isFamSelected = orchSelected && modelFamily(activePlanner?.label || '') === pfam;
            const vIcon = renderOfficialModelIcon(preferred.label || pfam, 14, { iconDetails: preferred.iconDetails, allOptions: iconPool, reserveSlot: true });
            const subBtn = document.createElement('button');
            subBtn.type = 'button';
            subBtn.className = 'agy-model-opt';
            subBtn.setAttribute('aria-pressed', String(isFamSelected));
            subBtn.setAttribute('data-agy-orch-planner', pfam);
            subBtn.innerHTML = `<span class="agy-model-opt-main">${vIcon}<div class="agy-model-opt-info" style="flex-direction:row;align-items:baseline;gap:6px;"><div class="agy-model-opt-name">${agyEsc(pfam)}</div>${effLabel ? `<span style="font-size:12px;opacity:.58;flex-shrink:0;">${agyEsc(effLabel)}</span>` : ''}</div></span><span class="agy-model-submenu-right">${isFamSelected ? `<span class="agy-model-opt-check" style="margin-left:0;">${CLAUDE_ICONS.check}</span>` : ''}${pVariants.length > 1 ? `<span class="agy-model-submenu-chevron" aria-hidden="true">${CODEX_OFFICIAL_ICONS.chevronRight16}</span>` : ''}</span>`;

            const openEffortSub = () => {
              clearTimeout(orchCloseTimer);
              clearTimeout(effortCloseTimer);
              hideEffortSub();
              if (pVariants.length <= 1) return;
              const effPop = document.createElement('div');
              effPop.id = 'agy-model-orch-effort-submenu';
              effPop.className = 'agy-claude-popover agy-model-submenu';
              effPop.setAttribute('role', 'menu');
              for (const evOpt of pVariants) {
                const eName = extractEffortName(evOpt.label || '') || evOpt.label;
                const isEffActive = orchSelected && String(activePlanner?.value) === String(evOpt.value);
                const eBtn = document.createElement('button');
                eBtn.type = 'button';
                eBtn.className = 'agy-model-opt';
                eBtn.setAttribute('aria-pressed', String(isEffActive));
                eBtn.innerHTML = `<span class="agy-model-opt-name">${agyEsc(eName)}</span><span class="agy-model-opt-check">${isEffActive ? CLAUDE_ICONS.check : ''}</span>`;
                eBtn.addEventListener('click', async (ev) => {
                  ev.stopPropagation();
                  eBtn.disabled = true;
                  try {
                    const latest = getModelFiberProps();
                    await latest?.setOrchestratorPlanner?.(evOpt.value, orchBaseOpt?.value);
                    updateModelAndEffortPills();
                    closePopoverAndSub();
                  } catch {
                    eBtn.disabled = false;
                  }
                });
                effPop.append(eBtn);
              }
              effPop.addEventListener('mouseenter', () => { clearTimeout(orchCloseTimer); clearTimeout(effortCloseTimer); });
              effPop.addEventListener('mouseleave', () => {
                effortCloseTimer = setTimeout(hideEffortSub, 180);
                orchCloseTimer = setTimeout(hideOrchSubmenu, 220);
              });
              document.body.append(effPop);
              const subRect = sub.getBoundingClientRect();
              const rowRect = subBtn.getBoundingClientRect();
              const ew = 168;
              const canR = subRect.right + ew + 10 <= window.innerWidth;
              effPop.style.width = `${ew}px`;
              effPop.style.left = `${canR ? subRect.right + 6 : Math.max(10, subRect.left - ew - 6)}px`;
              effPop.style.top = `${Math.max(10, Math.min(window.innerHeight - (effPop.offsetHeight || 150) - 10, rowRect.top - 4))}px`;
            };

            subBtn.addEventListener('mouseenter', openEffortSub);
            subBtn.addEventListener('click', async (ev) => {
              ev.stopPropagation();
              try {
                const latest = getModelFiberProps();
                await latest?.setOrchestratorPlanner?.(preferred.value, orchBaseOpt?.value);
                updateModelAndEffortPills();
                closePopoverAndSub();
              } catch { /* ignore */ }
            });
            sub.append(subBtn);
          }
        } else {
          orchestratorFamilies.forEach((family) => {
            const variants = options.filter((option) => modelFamily(option.label || '') === family);
            const option = pickPreferredModelVariant(variants, current?.value);
            const subBtn = document.createElement('button');
            subBtn.type = 'button';
            subBtn.className = 'agy-model-opt';
            subBtn.disabled = !!option.disabled;
            subBtn.dataset.modelValue = String(option.value);
            const isSelected = modelFamily(current?.label || '') === family;
            const vIcon = renderOfficialModelIcon(option.label || family, 14, { iconDetails: option.iconDetails, allOptions: iconPool, reserveSlot: true });
            subBtn.setAttribute('aria-pressed', String(isSelected));
            subBtn.innerHTML = `<span class="agy-model-opt-main">${vIcon}<div class="agy-model-opt-info"><div class="agy-model-opt-name">${agyEsc(formatOrchestratorVariantLabel(family))}</div></div></span><span class="agy-model-opt-check">${isSelected ? CLAUDE_ICONS.check : ''}</span>`;
            bindSelectOption(subBtn, option);
            sub.append(subBtn);
          });
        }
        sub.addEventListener('mouseenter', () => clearTimeout(orchCloseTimer));
        sub.addEventListener('mouseleave', () => {
          orchCloseTimer = setTimeout(hideOrchSubmenu, 220);
        });
        document.body.append(sub);
        const popRect = pop.getBoundingClientRect();
        const btnRect = orchBtn.getBoundingClientRect();
        const subW = planners.length > 0 ? 264 : 240;
        const canPlaceRight = popRect.right + subW + 12 <= window.innerWidth;
        const leftPos = canPlaceRight ? popRect.right + 6 : Math.max(10, popRect.left - subW - 6);
        const subH = sub.offsetHeight || 150;
        const topPos = Math.max(10, Math.min(window.innerHeight - subH - 10, btnRect.top + (btnRect.height - subH) / 2));
        sub.style.width = `${subW}px`;
        sub.style.left = `${leftPos}px`;
        sub.style.top = `${topPos}px`;
        orchBtn.setAttribute('data-submenu-open', 'true');
      };

      orchBtn.addEventListener('mouseenter', openOrchSubmenu);
      orchBtn.addEventListener('mouseleave', () => {
        orchCloseTimer = setTimeout(hideOrchSubmenu, 180);
      });
      orchBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (document.getElementById('agy-model-orchestrator-submenu')) hideOrchSubmenu();
        else openOrchSubmenu();
      });
      pop.append(orchBtn);
    }
  }
  if (status.textContent) pop.append(status);

  if (lockedOptions.length > 0) {
    const sep = document.createElement('div');
    sep.className = 'agy-model-sep';
    const lockHdr = document.createElement('div');
    lockHdr.className = 'agy-model-locked-hdr';
    lockHdr.textContent = lockedHeader;
    pop.append(sep, lockHdr);
    for (const opt of lockedOptions) {
      const fam = modelFamily(opt.label || '') || opt.label;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'agy-model-locked-item';
      const lockedIcon = renderOfficialModelIcon(opt.label || fam, 14, { iconDetails: opt.iconDetails, allOptions, reserveSlot: true });
      row.innerHTML = `<span class="agy-model-locked-main">${lockedIcon}<span class="agy-model-locked-name">${agyEsc(fam)}</span></span><span class="agy-model-locked-badge"><span>${agyEsc(opt.tagTitle || t('paidPlan'))}</span>${extSvg}</span>`;
      row.addEventListener('click', (ev) => {
        ev.stopPropagation();
        pop.remove();
        openPlanUpgradeUri(planMeta.uri);
      });
      pop.append(row);
    }
    const upgradeRow = document.createElement('button');
    upgradeRow.type = 'button';
    upgradeRow.className = 'agy-model-upgrade-row';
    upgradeRow.innerHTML = `<span>${agyEsc(planMeta.accessText)}</span><span class="agy-model-locked-badge">${extSvg}</span>`;
    upgradeRow.addEventListener('click', (ev) => {
      ev.stopPropagation();
      pop.remove();
      openPlanUpgradeUri(planMeta.uri);
    });
    pop.append(upgradeRow);
  }

  const anchor = document.querySelector<HTMLElement>('.agy-cx-model-group') || document.getElementById('agy-pill-model');
  if (!isCodexModelPop) {
    const usageSep = document.createElement('div');
    usageSep.className = 'agy-model-sep';
    const usageBtn = document.createElement('button');
    usageBtn.type = 'button';
    usageBtn.className = 'agy-model-usage-row';
    usageBtn.innerHTML = `<span class="agy-model-usage-left"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M2.5 11.5a5.5 5.5 0 1 1 11 0M8 8l2.6-2.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${agyEsc(t('viewUsage'))}</span></span><span style="opacity:.55;">›</span>`;
    usageBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      closePopoverAndSub();
      if (anchor) openInsightsPopover('quotas', anchor);
    });
    pop.append(usageSep, usageBtn);

    if (planMeta.planName) {
      const planSep = document.createElement('div');
      planSep.className = 'agy-model-sep';
      const footerBtn = document.createElement('button');
      footerBtn.type = 'button';
      footerBtn.className = 'agy-model-plan-footer';
      footerBtn.innerHTML = `<span class="agy-model-plan-meta"><span class="agy-model-plan-name">${agyEsc(planMeta.planName)}</span>${planMeta.planSubtitle ? `<span class="agy-model-plan-sub">${agyEsc(planMeta.planSubtitle)}</span>` : ''}</span><span class="agy-model-plan-btn">${agyEsc(planMeta.buttonText)}</span>`;
      footerBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        pop.remove();
        openPlanUpgradeUri(planMeta.uri);
      });
      pop.append(planSep, footerBtn);
    }
  }

  document.body.append(pop);
  (pop.querySelector('[aria-pressed="true"]') as HTMLButtonElement | null)?.focus({ preventScroll: true });
  if (anchor) {
    const rect = anchor.getBoundingClientRect();
    const isCodex = document.body.classList.contains('agy-theme-codex');
    const leftPos = rect.right - (isCodex ? 254 : 310);
    pop.style.left = `${Math.max(10, Math.min(window.innerWidth - (isCodex ? 264 : 320), leftPos))}px`;
    pop.style.bottom = `${window.innerHeight - rect.top + 8}px`;
  }
  const close = (event: Event) => {
    if (pop.isConnected && event instanceof KeyboardEvent && !event.ctrlKey && !event.metaKey && !event.altKey && /^[1-9]$/.test(event.key)) {
      const option = pop.querySelector<HTMLButtonElement>(`[data-model-shortcut="${event.key}"]`);
      if (option && !option.disabled) { event.preventDefault(); event.stopPropagation(); option.click(); }
      return;
    }
    if (!pop.isConnected || (event instanceof KeyboardEvent && event.key === 'Escape') ||
      (event instanceof MouseEvent
        && !pop.contains(event.target as Node)
        && !document.getElementById('agy-model-orchestrator-submenu')?.contains(event.target as Node)
        && !(event.target as Element)?.closest('#agy-pill-model'))) {
      closePopoverAndSub();
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    }
  };
  document.addEventListener('click', close);
  document.addEventListener('keydown', close);
}

function createCodexDropdown(id: string, anchor: HTMLElement, placeholder: string): {
  pop: HTMLDivElement;
  input: HTMLInputElement;
  list: HTMLDivElement;
  close: () => void;
} | null {
  const existing = document.getElementById(id);
  document.querySelectorAll('.agy-cx-dropdown').forEach((el) => el.remove());
  if (existing) return null;

  const pop = document.createElement('div');
  pop.id = id;
  pop.className = 'agy-cx-dropdown';
  pop.setAttribute('role', 'dialog');
  const searchSvg = CODEX_OFFICIAL_ICONS.search16;
  pop.innerHTML = `<div class="agy-cx-dd-search-wrap">${searchSvg}<input type="search" class="agy-cx-dd-search" placeholder="${placeholder}" /></div><div class="agy-cx-dd-list"></div>`;
  document.body.append(pop);

  const rect = anchor.getBoundingClientRect();
  pop.style.left = `${Math.max(10, Math.min(window.innerWidth - 274, rect.left))}px`;
  if (rect.bottom + 310 < window.innerHeight) {
    pop.style.top = `${rect.bottom + 6}px`;
  } else {
    pop.style.bottom = `${window.innerHeight - rect.top + 6}px`;
  }

  const input = pop.querySelector<HTMLInputElement>('.agy-cx-dd-search')!;
  const list = pop.querySelector<HTMLDivElement>('.agy-cx-dd-list')!;
  setTimeout(() => input.focus(), 10);

  const onOutside = (ev: Event) => {
    if (!pop.isConnected || (ev instanceof KeyboardEvent && ev.key === 'Escape') ||
      (ev instanceof MouseEvent && !pop.contains(ev.target as Node) && !anchor.contains(ev.target as Node))) {
      pop.remove();
      document.removeEventListener('click', onOutside);
      document.removeEventListener('keydown', onOutside);
    }
  };
  document.addEventListener('click', onOutside);
  document.addEventListener('keydown', onOutside);

  return {
    pop,
    input,
    list,
    close: () => {
      pop.remove();
      document.removeEventListener('click', onOutside);
      document.removeEventListener('keydown', onOutside);
    },
  };
}

function insertTextIntoComposer(text: string): void {
  const box = document.querySelector<HTMLElement>('div[id="antigravity.agentSidePanelInputBox"]');
  if (!box) return;
  const ta = box.querySelector<HTMLTextAreaElement>('textarea');
  if (ta) {
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = start + text.length;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus();
    return;
  }
  const ce = box.querySelector<HTMLElement>('[contenteditable="true"]');
  if (ce) {
    ce.focus();
    try { document.execCommand('insertText', false, text); } catch {
      ce.textContent = (ce.textContent || '') + text;
      ce.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}

function openCodexProjectsDropdown(anchor: HTMLElement): void {
  const dd = createCodexDropdown('agy-cx-projects-dd', anchor, t('searchProjects'));
  if (!dd) return;
  const headers = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="project-header"]'));
  const items: Array<{ el: HTMLElement | null; label: string; path: string; iconHtml: string; color: string }> = [];
  const seenKeys = new Set<string>();
  const activeWs = collectWorkspacePaths()[0];
  const activePath = activeWs?.path || '';
  const activeName = activeWs?.name || '';
  for (const el of headers) {
    const label = (el.querySelector('span.truncate')?.textContent || el.textContent || '').trim();
    const path = getProjectPathFromHeader(el) || label;
    if (!label) continue;
    seenKeys.add(path);
    seenKeys.add(label);
    const badge = el.querySelector<HTMLElement>('.agy-project-badge');
    const iconHtml = badge ? badge.innerHTML : CODEX_OFFICIAL_ICONS.folder16;
    const color = badge ? badge.style.color || '' : '';
    items.push({ el, label, path, iconHtml, color });
  }
  for (const ws of collectWorkspacePaths()) {
    if (seenKeys.has(ws.path) || seenKeys.has(ws.name)) continue;
    seenKeys.add(ws.path);
    seenKeys.add(ws.name);
    items.push({ el: null, label: ws.name, path: ws.path, iconHtml: CODEX_OFFICIAL_ICONS.folder16, color: '' });
  }

  const renderList = (query: string) => {
    dd.list.innerHTML = '';
    const q = query.trim().toLowerCase();
    const filtered = items.filter((item) => !q || item.label.toLowerCase().includes(q) || item.path.toLowerCase().includes(q));
    for (const item of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agy-cx-dd-item';
      const isSelected = Boolean(activePath && (item.path === activePath || item.label === activeName));
      const ico = document.createElement('span');
      ico.className = 'agy-cx-dd-item-icon';
      if (item.color) ico.style.color = item.color;
      ico.innerHTML = item.iconHtml;
      const lbl = document.createElement('span');
      lbl.className = 'agy-cx-dd-item-label';
      lbl.textContent = item.label;
      btn.append(ico, lbl);
      if (isSelected) {
        const chk = document.createElement('span');
        chk.className = 'agy-cx-dd-check';
        chk.innerHTML = CODEX_OFFICIAL_ICONS.check16;
        btn.append(chk);
      }
      btn.addEventListener('click', () => {
        dd.close();
        rememberRecentCodexProject({ name: item.label, path: item.path });
        if (item.el) item.el.click();
        else void syncWorkspaceWithAntigravity(item.path);
        const folderName = document.getElementById('agy-project-folder-name');
        if (folderName) folderName.textContent = item.label;
        const ncLbl = document.getElementById('agy-cx-nc-project-label');
        if (ncLbl) ncLbl.textContent = item.label;
        document.getElementById('agy-cx-nc-project')?.setAttribute('data-muted', 'false');
        resolveCodexWelcomeSpec({ preferredProjectPath: item.path });
        renderCodexWelcomeHeading(document.querySelector<HTMLElement>('#agy-codex-welcome h2'));
      });
      dd.list.append(btn);
    }
    if (!filtered.length && q) {
      const empty = document.createElement('div');
      empty.className = 'agy-cx-dd-empty';
      empty.textContent = 'No matching projects';
      dd.list.append(empty);
    }

    // Official Codex footer actions: divider + "+ Новый проект" + "✕ Работать без проекта" (Photo 15)
    const div = document.createElement('div');
    div.className = 'agy-cx-dd-divider';
    const newRow = document.createElement('button');
    newRow.type = 'button';
    newRow.className = 'agy-cx-dd-item';
    newRow.dataset.action = 'new-project';
    newRow.innerHTML = `<span class="agy-cx-dd-item-icon">${CODEX_OFFICIAL_ICONS.plus16}</span><span class="agy-cx-dd-item-label">${agyEsc(t('newProject'))}</span>`;
    newRow.addEventListener('click', () => { dd.close(); launchCodexCreateProject(); });

    const noProjRow = document.createElement('button');
    noProjRow.type = 'button';
    noProjRow.className = 'agy-cx-dd-item';
    noProjRow.dataset.action = 'no-project';
    const hasNoProj = !activePath || activeName === 'Choose project';
    noProjRow.innerHTML = `<span class="agy-cx-dd-item-icon">${CODEX_OFFICIAL_ICONS.x16}</span><span class="agy-cx-dd-item-label">${agyEsc(t('workWithoutProject'))}</span>${hasNoProj ? `<span class="agy-cx-dd-check">${CODEX_OFFICIAL_ICONS.check16}</span>` : ''}`;
    noProjRow.addEventListener('click', () => {
      dd.close();
      const folderName = document.getElementById('agy-project-folder-name');
      if (folderName) folderName.textContent = t('chooseProject');
      const ncLbl = document.getElementById('agy-cx-nc-project-label');
      if (ncLbl) ncLbl.textContent = t('chooseProject');
      document.getElementById('agy-cx-nc-project')?.setAttribute('data-muted', 'true');
      const nativeTrig = document.querySelector<HTMLButtonElement>('button[data-testid="project-selector-trigger"]');
      if (nativeTrig) {
        nativeTrig.click();
        setTimeout(() => {
          const noneOpt = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"], [role="option"], button'))
            .find((el) => /no\s+project|without\s+project|без\s+проекта|playground/i.test(el.textContent || ''));
          if (noneOpt) noneOpt.click();
          else if (nativeTrig.getAttribute('aria-expanded') === 'true') nativeTrig.click();
        }, 40);
      }
    });
    dd.list.append(div, newRow, noProjRow);
  };

  renderList('');
  dd.input.addEventListener('input', () => renderList(dd.input.value));
}

let agyLastCodexQuota: { primary: number; secondary: number; checkedAt: number; rowsCount: number } = { primary: 100, secondary: 100, checkedAt: 0, rowsCount: 0 };

function findNativeAntigravityUpdateButton(): HTMLButtonElement | null {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button, [role="button"]'));
  for (const btn of buttons) {
    if (btn.id === 'agy-cx-update-btn' || btn.closest('#agy-codex-nav-rail')) continue;
    const text = (btn.textContent || btn.getAttribute('aria-label') || '').trim();
    if (/restart to update|update available|install update/i.test(text)) return btn;
  }
  return null;
}

function syncCodexUpdateIndicator(): void {
  const wrap = document.getElementById('agy-cx-update-wrap');
  if (!wrap) return;
  const nativeBtn = findNativeAntigravityUpdateButton();
  if (nativeBtn) nativeBtn.setAttribute('data-agy-native-update-ghost', 'true');
  const visible = Boolean(nativeBtn);
  if (wrap.dataset.visible !== String(visible)) {
    wrap.dataset.visible = String(visible);
  }
}

function launchClaudeCreateProject(): void {
  openClaudeCreateProjectModal({
    onPickFolder: async () => {
      try {
        const res = await ipcRenderer.invoke('projects:pick-folder');
        return res?.path || null;
      } catch {
        return null;
      }
    },
    onCreate: async ({ mode, name, folderPath, instructions, icon, color }) => {
      try {
        let targetPath = folderPath;
        let targetUri: string | undefined;
        if (mode === 'scratch') {
          const res = await ipcRenderer.invoke('projects:create-folder', {
            parentDir: folderPath || undefined,
            name,
            initGit: true,
            instructions: instructions || undefined,
            instructionsFile: 'CLAUDE.md',
          });
          if (!res?.success) return { ok: false, error: res?.error || 'Could not create folder.' };
          targetPath = res.path || folderPath;
          targetUri = res.uri;
        } else if (targetPath && instructions) {
          await ipcRenderer.invoke('projects:write-instructions', { projectPath: targetPath, file: 'CLAUDE.md', content: instructions });
        }
        const metaKey = targetPath || name;
        if (metaKey) {
          const prev = agyProjectsMeta.projects[metaKey] || {};
          const nextEntry: ProjectMetaEntry = {
            ...prev,
            ...(icon ? { icon } : {}),
            ...(color ? { color } : {}),
            ...(targetPath ? { folders: [targetPath] } : {}),
          };
          delete nextEntry.archived;
          agyProjectsMeta.projects[metaKey] = nextEntry;
          await saveProjectsMeta();
        }
        if (targetPath) {
          await syncWorkspaceWithAntigravity(targetPath, targetUri, name);
        }
        syncProjectBadges();
        showUiToastFn?.(`Проект «${name}» добавлен`);
        return { ok: true };
      } catch (e: any) {
        return { ok: false, error: e?.message || String(e) };
      }
    },
  });
}

function launchCodexCreateProject(): void {
  openCodexCreateProjectModal({
    onPickFolder: async () => {
      try {
        const res = await ipcRenderer.invoke('projects:pick-folder');
        return res?.path || null;
      } catch {
        return null;
      }
    },
    onCreate: async ({ name, parentDir, icon, color }) => {
      try {
        const pickedSameFolder = Boolean(parentDir && formatPathBasename(parentDir).toLowerCase() === name.trim().toLowerCase());
        let createdPath = '';
        let createdUri: string | undefined;
        if (pickedSameFolder && parentDir) {
          createdPath = parentDir;
          createdUri = toFileUriFromPath(parentDir);
        } else {
          const res = await ipcRenderer.invoke('projects:create-folder', { parentDir: parentDir || undefined, name, initGit: true });
          if (!res?.success) return { ok: false, error: res?.error || 'Failed to create folder' };
          createdPath = res.path || parentDir || '';
          createdUri = res.uri;
        }
        const metaKey = createdPath || name;
        if (metaKey) {
          const prev = agyProjectsMeta.projects[metaKey] || {};
          const nextEntry: ProjectMetaEntry = {
            ...prev,
            ...(icon ? { icon } : {}),
            ...(color ? { color } : {}),
            ...(createdPath ? { folders: [createdPath] } : {}),
          };
          delete nextEntry.archived;
          agyProjectsMeta.projects[metaKey] = nextEntry;
          await saveProjectsMeta();
        }
        if (createdPath) {
          await syncWorkspaceWithAntigravity(createdPath, createdUri, name);
          const shortName = formatPathBasename(createdPath) || name;
          const folderName = document.getElementById('agy-project-folder-name');
          if (folderName) folderName.textContent = shortName;
          const ncLbl = document.getElementById('agy-cx-nc-project-label');
          if (ncLbl) ncLbl.textContent = shortName;
          document.getElementById('agy-cx-nc-project')?.setAttribute('data-muted', 'false');
          const zcLbl = document.getElementById('agy-zc-project-label');
          if (zcLbl) zcLbl.textContent = shortName;
        }
        syncProjectBadges();
        showUiToastFn?.(`Проект «${name}» добавлен`);
        return { ok: true };
      } catch (e: any) {
        return { ok: false, error: e?.message || String(e) };
      }
    },
  });
}

const agyCachedWeeklyQuotas = new Map<string, {
  ts: number;
  geminiWeekly: number | null;
  claudeGptWeekly: number | null;
  geminiWeeklyReset?: string;
  claudeGptWeeklyReset?: string;
}>();

async function fetchCodexUsageSnapshot(): Promise<CodexUsageSnapshot> {
  try {
    const status = await poolAPI.getStatus();
    const groups = status?.summary?.groups || [];
    const rows: CodexUsageSnapshot['rows'] = [];
    let gemini5h: number | null = null;
    let geminiWeekly: number | null = null;
    let claudeGpt5h: number | null = null;
    let claudeGptWeekly: number | null = null;
    let gemini5hReset: string | undefined;
    let geminiWeeklyReset: string | undefined;
    let claudeGpt5hReset: string | undefined;
    let claudeGptWeeklyReset: string | undefined;
    const fmtReset = (rt?: string): string | undefined => {
      if (!rt) return undefined;
      const ms = Date.parse(rt);
      if (!Number.isFinite(ms)) return undefined;
      const d = new Date(ms);
      return ms - Date.now() > 24 * 3600 * 1000
        ? d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    for (const g of groups) {
      const gName = String(g.displayName || '').toLowerCase();
      for (const b of g.buckets || []) {
        if (typeof b.remainingFraction !== 'number') continue;
        const pct = Math.max(0, Math.min(100, Math.round(b.remainingFraction * 100)));
        const bName = String(b.displayName || b.id || '').toLowerCase();
        const combined = `${gName} ${bName}`;
        const resetHint = fmtReset(b.resetTime);
        rows.push({
          label: String(b.displayName || g.displayName || b.id || 'Limit'),
          remainingPct: pct,
          resetHint,
        });
        const winKind = classifyQuotaWindow(b.window, combined, b.resetTime);
        if (/claude|gpt|openai|anthropic|opus|sonnet|haiku|\bo[134]\b/i.test(combined)) {
          if (winKind === 'weekly') {
            if (claudeGptWeekly === null || pct < claudeGptWeekly) { claudeGptWeekly = pct; claudeGptWeeklyReset = resetHint || claudeGptWeeklyReset; }
          } else {
            if (claudeGpt5h === null || pct < claudeGpt5h) { claudeGpt5h = pct; claudeGpt5hReset = resetHint || claudeGpt5hReset; }
          }
        } else {
          if (winKind === 'weekly') {
            if (geminiWeekly === null || pct < geminiWeekly) { geminiWeekly = pct; geminiWeeklyReset = resetHint || geminiWeeklyReset; }
          } else {
            if (gemini5h === null || pct < gemini5h) { gemini5h = pct; gemini5hReset = resetHint || gemini5hReset; }
          }
        }
      }
    }

    // Always supplement missing 5h or weekly buckets from live Antigravity React fiber modelQuotas
    const hadPoolRows = rows.length > 0;
    const needSupplement = !hadPoolRows || geminiWeekly === null || claudeGptWeekly === null || gemini5h === null || claudeGpt5h === null;
    if (needSupplement && Array.isArray(nativeControlState?.modelQuotas) && nativeControlState.modelQuotas.length > 0) {
      for (const mq of nativeControlState.modelQuotas) {
        const pct = Math.max(0, Math.min(100, Math.round(mq.remainingFraction * 100)));
        const combined = `${mq.id} ${mq.label}`.toLowerCase();
        const winKind = classifyQuotaWindow(undefined, combined, mq.resetTime);
        const resetHint = fmtReset(mq.resetTime);
        if (!hadPoolRows) {
          rows.push({
            label: mq.label || mq.id || 'Limit',
            remainingPct: pct,
            resetHint,
          });
        }
        if (/claude|gpt|openai|anthropic|opus|sonnet|haiku|\bo[134]\b/i.test(combined)) {
          if (winKind === 'weekly') {
            if (claudeGptWeekly === null || pct < claudeGptWeekly) { claudeGptWeekly = pct; claudeGptWeeklyReset = resetHint || claudeGptWeeklyReset; }
          } else if (claudeGpt5h === null || pct < claudeGpt5h) {
            claudeGpt5h = pct; claudeGpt5hReset = resetHint || claudeGpt5hReset;
          }
        } else {
          if (winKind === 'weekly') {
            if (geminiWeekly === null || pct < geminiWeekly) { geminiWeekly = pct; geminiWeeklyReset = resetHint || geminiWeeklyReset; }
          } else if (gemini5h === null || pct < gemini5h) {
            gemini5h = pct; gemini5hReset = resetHint || gemini5hReset;
          }
        }
      }
    }

    const activeAcc = Array.isArray((status as any)?.accounts) ? (status as any).accounts.find((a: any) => a.active || a.isActive || a.id === (status as any).activeAccountId) : null;
    const sourceBase = activeAcc?.email || nativeControlState?.history?.userEmail || 'Antigravity';
    const cachedWeekly = agyCachedWeeklyQuotas.get(sourceBase);
    const cacheValid = cachedWeekly && (Date.now() - cachedWeekly.ts < 15 * 60 * 1000);
    if (geminiWeekly === null && cacheValid && cachedWeekly.geminiWeekly !== null) {
      geminiWeekly = cachedWeekly.geminiWeekly;
      geminiWeeklyReset = geminiWeeklyReset || cachedWeekly.geminiWeeklyReset;
    }
    if (claudeGptWeekly === null && cacheValid && cachedWeekly.claudeGptWeekly !== null) {
      claudeGptWeekly = cachedWeekly.claudeGptWeekly;
      claudeGptWeeklyReset = claudeGptWeeklyReset || cachedWeekly.claudeGptWeeklyReset;
    }
    if (geminiWeekly !== null || claudeGptWeekly !== null) {
      agyCachedWeeklyQuotas.set(sourceBase, {
        ts: Date.now(),
        geminiWeekly,
        claudeGptWeekly,
        geminiWeeklyReset,
        claudeGptWeeklyReset,
      });
    }

    const fallbackPrimary = rows.length ? rows[0].remainingPct : null;
    const resolvedGemini5h = gemini5h ?? (claudeGpt5h === null ? fallbackPrimary : null);
    const resolvedClaude5h = claudeGpt5h ?? (gemini5h === null ? fallbackPrimary : null);
    const primaryPct = resolvedClaude5h ?? resolvedGemini5h ?? 100;
    const secondaryPct = claudeGptWeekly ?? geminiWeekly ?? resolvedGemini5h ?? resolvedClaude5h ?? primaryPct;
    const sourceLabel = t('resourceSource', { src: rows.length ? sourceBase : `${sourceBase} (no quota data)` });
    return {
      sourceLabel,
      primaryPct,
      secondaryPct,
      gemini5h: resolvedGemini5h,
      geminiWeekly,
      claudeGpt5h: resolvedClaude5h,
      claudeGptWeekly,
      gemini5hReset,
      geminiWeeklyReset,
      claudeGpt5hReset,
      claudeGptWeeklyReset,
      rows,
    };
  } catch {
    return {
      sourceLabel: t('resourceSource', { src: nativeControlState?.history?.userEmail ? `${nativeControlState.history.userEmail} (no quota data)` : 'Antigravity (no quota data)' }),
      primaryPct: 100,
      secondaryPct: 100,
      gemini5h: null,
      geminiWeekly: null,
      claudeGpt5h: null,
      claudeGptWeekly: null,
      rows: [],
    };
  }
}

async function syncCodexUsageGauge(force = false): Promise<CodexUsageSnapshot | null> {
  const btn = document.getElementById('agy-cx-usage-btn');
  if (!btn) return null;
  const now = Date.now();
  if (!force && now - agyLastCodexQuota.checkedAt < 45000) return null;
  agyLastCodexQuota.checkedAt = now;
  const snap = await fetchCodexUsageSnapshot();
  agyLastCodexQuota.rowsCount = snap.rows.length;
  const refilled = snap.primaryPct > agyLastCodexQuota.primary + 1 || snap.secondaryPct > agyLastCodexQuota.secondary + 1;
  agyLastCodexQuota.primary = snap.primaryPct;
  agyLastCodexQuota.secondary = snap.secondaryPct;
  btn.innerHTML = renderCodexUsageGaugeMarkup(snap.primaryPct, snap.secondaryPct);
  if (refilled) {
    const wrap = btn.querySelector<HTMLElement>('.agy-cx-gauge-wrap');
    if (wrap) {
      wrap.dataset.refilling = 'true';
      window.setTimeout(() => { if (wrap.isConnected) wrap.dataset.refilling = 'false'; }, 1600);
    }
  }
  return snap;
}

async function toggleCodexUsagePopover(anchor: HTMLButtonElement): Promise<void> {
  const existing = document.getElementById('agy-cx-usage-popover');
  if (existing) {
    existing.remove();
    anchor.setAttribute('aria-expanded', 'false');
    return;
  }
  document.querySelectorAll('.agy-cx-dropdown, #agy-cx-more-menu').forEach((el) => el.remove());
  anchor.setAttribute('aria-expanded', 'true');

  const pop = document.createElement('div');
  pop.id = 'agy-cx-usage-popover';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Usage limits');
  pop.innerHTML = `<div class="agy-cx-usage-hdr">Источник ресурсов: Antigravity</div><div class="agy-cx-usage-rows"><div class="agy-cx-dd-empty">Загрузка лимитов…</div></div><div class="agy-cx-usage-footer"><button type="button" class="agy-cx-usage-manage">Manage usage</button></div>`;
  document.body.append(pop);

  pop.querySelector('.agy-cx-usage-manage')?.addEventListener('click', () => {
    pop.remove();
    anchor.setAttribute('aria-expanded', 'false');
    openInsightsFn?.('quotas');
  });

  const snap = (await syncCodexUsageGauge(true)) || (await fetchCodexUsageSnapshot());
  if (!pop.isConnected) return;
  const hdr = pop.querySelector<HTMLElement>('.agy-cx-usage-hdr');
  if (hdr) hdr.textContent = snap.sourceLabel;
  const rowsHost = pop.querySelector<HTMLElement>('.agy-cx-usage-rows')!;
  rowsHost.innerHTML = '';
  const buildRow = (label: string, pct: number | null, groupTip: string) => {
    const row = document.createElement('div');
    row.className = 'agy-cx-usage-row';
    row.dataset.groupTip = groupTip;
    const lbl = document.createElement('span');
    lbl.className = 'agy-cx-usage-row-lbl';
    lbl.textContent = label;
    const val = document.createElement('span');
    val.className = 'agy-cx-usage-row-val';
    if (pct === null) {
      val.textContent = '—';
    } else {
      val.textContent = t('leftPct', { n: pct });
      if (pct < 5) val.dataset.level = 'critical';
      else if (pct < 15) val.dataset.level = 'low';
    }
    row.append(lbl, val);
    return row;
  };

  const secGemini = document.createElement('div');
  secGemini.className = 'agy-cx-usage-section';
  const gHdr = document.createElement('div');
  gHdr.style.cssText = 'font-size:11px;font-weight:600;opacity:0.55;padding:0 2px 2px;';
  gHdr.textContent = t('geminiModels');
  secGemini.append(gHdr, buildRow(t('fiveHourLimit'), snap.gemini5h, t('geminiModels')));
  if (snap.geminiWeekly !== null) {
    secGemini.append(buildRow(t('weeklyLimit'), snap.geminiWeekly, t('geminiModels')));
  } else if (snap.gemini5hReset) {
    const rRow = document.createElement('div');
    rRow.className = 'agy-cx-usage-row';
    rRow.innerHTML = `<span class="agy-cx-usage-row-lbl" style="opacity:0.6;font-size:12px;">${agyEsc(t('resetsAt', { t: snap.gemini5hReset }))}</span>`;
    secGemini.append(rRow);
  }
  const div = document.createElement('div');
  div.className = 'agy-cx-usage-divider';
  const secClaudeGpt = document.createElement('div');
  secClaudeGpt.className = 'agy-cx-usage-section';
  const cHdr = document.createElement('div');
  cHdr.style.cssText = 'font-size:11px;font-weight:600;opacity:0.55;padding:0 2px 2px;';
  cHdr.textContent = t('claudeGptModels');
  secClaudeGpt.append(cHdr, buildRow(t('fiveHourLimit'), snap.claudeGpt5h, t('claudeGptModels')));
  if (snap.claudeGptWeekly !== null) {
    secClaudeGpt.append(buildRow(t('weeklyLimit'), snap.claudeGptWeekly, t('claudeGptModels')));
  } else if (snap.claudeGpt5hReset) {
    const rRow = document.createElement('div');
    rRow.className = 'agy-cx-usage-row';
    rRow.innerHTML = `<span class="agy-cx-usage-row-lbl" style="opacity:0.6;font-size:12px;">${agyEsc(t('resetsAt', { t: snap.claudeGpt5hReset }))}</span>`;
    secClaudeGpt.append(rRow);
  }
  rowsHost.append(secGemini, div, secClaudeGpt);
  const manageBtn = pop.querySelector<HTMLElement>('.agy-cx-usage-manage');
  if (manageBtn) manageBtn.textContent = t('manageUsage');

  const onClose = (ev: Event) => {
    if (!pop.isConnected || (ev instanceof KeyboardEvent && ev.key === 'Escape') ||
      (ev instanceof MouseEvent && !pop.contains(ev.target as Node) && !anchor.contains(ev.target as Node))) {
      pop.remove();
      anchor.setAttribute('aria-expanded', 'false');
      document.removeEventListener('click', onClose);
      document.removeEventListener('keydown', onClose);
    }
  };
  document.addEventListener('click', onClose);
  document.addEventListener('keydown', onClose);
}

async function openCodexFilesDropdown(anchor: HTMLElement): Promise<void> {
  const dd = createCodexDropdown('agy-cx-files-dd', anchor, 'Search project files...');
  if (!dd) return;
  dd.list.innerHTML = '<div class="agy-cx-dd-empty">Loading recent project files…</div>';

  const footer = document.createElement('div');
  footer.className = 'agy-cx-dd-footer';
  footer.innerHTML = `<button type="button" class="agy-cx-dd-footer-btn"><span style="display:inline-flex;align-items:center;gap:8px;">${CODEX_OFFICIAL_ICONS.books16}<span>Browse all</span></span><span style="opacity:.55;display:inline-flex;">${CODEX_OFFICIAL_ICONS.arrowUpRight16}</span></button>`;
  footer.querySelector('button')?.addEventListener('click', () => { dd.close(); openProjectModal('codex', 'instructions'); });
  dd.pop.append(footer);

  const wsList = collectWorkspacePaths();
  const activeWs = wsList[0]?.path || '';
  let files: Array<{ name: string; relPath: string; ext: string }> = [];
  if (activeWs) {
    try {
      const res = await ipcRenderer.invoke('projects:list-recent-files', { projectPath: activeWs, limit: 30 });
      if (res?.success && Array.isArray(res.files)) files = res.files;
    } catch {}
  }

  const fileIcon = (ext: string) => {
    if (/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(ext)) return `<span style="color:#c084fc;display:inline-flex;">${CODEX_OFFICIAL_ICONS.photo16}</span>`;
    if (/\.(ts|tsx|js|jsx|mjs|cjs|py|rs|go|cs|cpp|c|h)$/i.test(ext)) return `<span style="color:#60a5fa;display:inline-flex;">${CODEX_OFFICIAL_ICONS.code16}</span>`;
    return CODEX_OFFICIAL_ICONS.doc16;
  };

  const renderList = (query: string) => {
    dd.list.innerHTML = '';
    const q = query.trim().toLowerCase();
    const filtered = files.filter((f) => !q || f.name.toLowerCase().includes(q) || f.relPath.toLowerCase().includes(q));
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'agy-cx-dd-empty';
      empty.textContent = activeWs ? 'No matching files' : 'Open a project to see recent files';
      dd.list.append(empty);
      return;
    }
    for (const f of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agy-cx-dd-item';
      btn.title = f.relPath;
      btn.innerHTML = `<span class="agy-cx-dd-item-icon">${fileIcon(f.ext)}</span>`;
      const lbl = document.createElement('span');
      lbl.className = 'agy-cx-dd-item-label';
      lbl.textContent = f.name;
      btn.append(lbl);
      btn.addEventListener('click', () => {
        dd.close();
        insertTextIntoComposer(`@${f.relPath} `);
      });
      dd.list.append(btn);
    }
  };

  renderList('');
  dd.input.addEventListener('input', () => renderList(dd.input.value));
}


async function openCodexPluginsDropdown(anchor: HTMLElement): Promise<void> {
  const dd = createCodexDropdown('agy-cx-plugins-dd', anchor, 'Search plugins...');
  if (!dd) return;
  dd.list.innerHTML = '<div class="agy-cx-dd-empty">Loading plugins &amp; MCP…</div>';

  const footer = document.createElement('div');
  footer.className = 'agy-cx-dd-footer';
  footer.innerHTML = `<button type="button" class="agy-cx-dd-footer-btn"><span style="display:inline-flex;align-items:center;gap:8px;">${CODEX_OFFICIAL_ICONS.plugin16}<span>Connect plugins</span></span><span style="opacity:.55;display:inline-flex;">${CODEX_OFFICIAL_ICONS.chevronRight16}</span></button>`;
  footer.querySelector('button')?.addEventListener('click', () => {
    dd.close();
    const cust = document.querySelector<HTMLElement>('a[href="/customizations"]');
    if (cust) cust.click(); else openSettingsDialog();
  });
  dd.pop.append(footer);

  const res = await callLsRpc('GetMcpServerStates', {});
  const states: any[] = Array.isArray(res?.data?.states) ? res.data.states : (Array.isArray(res?.data?.servers) ? res.data.servers : []);

  const renderList = (query: string) => {
    dd.list.innerHTML = '';
    const q = query.trim().toLowerCase();
    const filtered = states.filter((s) => {
      const name = String(s.serverName || s.name || s.id || '');
      return !q || name.toLowerCase().includes(q);
    });
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'agy-cx-dd-empty';
      empty.textContent = states.length ? 'No matching plugins' : 'No MCP plugins configured yet';
      dd.list.append(empty);
      return;
    }
    for (const s of filtered) {
      const name = String(s.serverName || s.name || s.id || 'Plugin');
      let enabled = s.enabled !== false && s.status !== 'MCP_SERVER_STATUS_DISABLED';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agy-cx-dd-item';
      const ico = document.createElement('span');
      ico.className = 'agy-cx-dd-item-icon';
      ico.innerHTML = CODEX_OFFICIAL_ICONS.plugin16;
      const lbl = document.createElement('span');
      lbl.className = 'agy-cx-dd-item-label';
      lbl.textContent = name;
      const badge = document.createElement('span');
      badge.className = 'agy-cx-dd-item-badge';
      badge.dataset.on = String(enabled);
      badge.textContent = enabled ? 'On' : 'Off';
      btn.append(ico, lbl, badge);
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        await callLsRpc('ToggleMcpServer', { serverName: name, name });
        enabled = !enabled;
        badge.dataset.on = String(enabled);
        badge.textContent = enabled ? 'On' : 'Off';
        btn.disabled = false;
      });
      dd.list.append(btn);
    }
  };

  renderList('');
  dd.input.addEventListener('input', () => renderList(dd.input.value));
}


function openClaudeEffortPopover(): void {
  const existing = document.getElementById('agy-claude-effort-popover');
  if (existing) { existing.remove(); return; }
  const props = getModelFiberProps();
  const effCtx = getActiveEffortContext(props);
  const label = effCtx.activeLabel;
  const family = effCtx.activeFamily;
  const allEffortCandidates = ['Minimal', 'Low', 'Medium', 'High', 'Extra High', 'xhigh', 'Max'] as const;
  const efforts: string[] = [];
  for (const effort of allEffortCandidates) {
    const rx = new RegExp(`\\b(${effort.replace(/\s+/g, '\\s+')})\\b`, 'i');
    const matchedOpt = effCtx.pool.find((option: any) => !option.disabled && modelFamily(option.label || '') === family && rx.test(option.label || ''));
    if (matchedOpt) {
      const exactMatch = String(matchedOpt.label || '').match(rx)?.[1] || effort;
      if (!efforts.some((e) => e.toLowerCase() === exactMatch.toLowerCase())) efforts.push(exactMatch);
    }
  }
  const hasDedicatedTopTier = efforts.some((e) => /^(xhigh|extra\s*high|max)$/i.test(e));
  const isMaxPowerStop = (idx: number): boolean => {
    const name = efforts[idx] || '';
    if (hasDedicatedTopTier) return /^(xhigh|extra\s*high|max)$/i.test(name);
    return efforts.length >= 3 && idx === efforts.length - 1;
  };
  const isCodex = document.body.classList.contains('agy-theme-codex');
  const pop = document.createElement('div');
  pop.id = 'agy-claude-effort-popover';
  pop.className = isCodex ? 'agy-claude-popover agy-cx-power-popover' : 'agy-claude-popover';
  pop.style.width = isCodex ? '254px' : '240px';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Reasoning effort');

  let cleanupUltraWebGL: (() => void) | null = null;
  let cleanupTrackParticles: (() => void) | null = null;
  const cleanupAllEffects = () => {
    cleanupUltraWebGL?.(); cleanupUltraWebGL = null;
    cleanupTrackParticles?.(); cleanupTrackParticles = null;
  };

  const currentEffort = efforts.find((effort) => new RegExp(`\\b${effort.replace(/\s+/g, '\\s+')}\\b`, 'i').test(label)) || (label.includes('Thinking') ? 'Thinking' : 'Default');

  if (isCodex) {
    const shortModel = family || label || 'Model';
    const resetSvg = CODEX_OFFICIAL_ICONS.reset16;
    const boltSvg = CODEX_OFFICIAL_ICONS.bolt16;
    const chevSvg = CODEX_OFFICIAL_ICONS.chevronRight16;
    pop.innerHTML = `
      <div class="agy-cx-ps-header">
        <button type="button" class="agy-cx-ps-fast-btn" id="agy-cx-ps-fast" aria-pressed="false" title="Fast mode (визуальный режим в Antigravity)">${boltSvg}</button>
        <span class="agy-cx-ps-effort-label" id="agy-effort-val"></span>
        <button type="button" class="agy-cx-ps-model-btn" id="agy-cx-ps-model-switch"><span id="agy-cx-ps-model-name"></span>${chevSvg}</button>
        <button type="button" class="agy-cx-ps-reset-btn" id="agy-cx-ps-reset" title="Reset to default">${resetSvg}</button>
      </div>
      <div role="status" class="agy-effort-rec" style="display:none"></div>
    `;
    const modelNameEl = pop.querySelector('#agy-cx-ps-model-name');
    if (modelNameEl) modelNameEl.textContent = shortModel;
    const value = pop.querySelector('#agy-effort-val')!;
    const status = pop.querySelector<HTMLElement>('[role="status"]')!;
    value.textContent = currentEffort;

    pop.querySelector('#agy-cx-ps-model-switch')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      cleanupAllEffects();
      pop.remove();
      openClaudeModelPopover();
    });

    if (efforts.length > 1) {
      const root = document.createElement('div');
      root.className = 'agy-cx-ps-root';
      const track = document.createElement('div');
      track.className = 'agy-cx-ps-track';
      const fill = document.createElement('div');
      fill.className = 'agy-cx-ps-fill';
      const canvas = document.createElement('canvas');
      canvas.className = 'agy-cx-ps-canvas';
      const particlesHost = document.createElement('div');
      particlesHost.className = 'agy-cx-track-particles';
      const fastHost = document.createElement('div');
      fastHost.className = 'agy-cx-fast-particles';
      fill.append(canvas, particlesHost, fastHost);

      const ticks = document.createElement('div');
      ticks.className = 'agy-cx-ps-ticks';
      ticks.setAttribute('aria-hidden', 'true');
      efforts.forEach((effort, idx) => {
        const pct = (idx / (efforts.length - 1)) * 100;
        const tick = document.createElement('span');
        tick.className = 'agy-cx-ps-tick';
        tick.dataset.effort = effort;
        tick.style.left = `calc(${pct}% + ${12 - pct * 0.24}px)`;
        ticks.append(tick);
      });
      track.append(fill, ticks);

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'agy-cx-ps-thumb-wrap';
      const thumb = document.createElement('span');
      thumb.className = 'agy-cx-ps-thumb';
      thumbWrap.append(thumb);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.id = 'agy-effort-slider';
      slider.className = 'agy-cx-ps-range';
      slider.min = '0';
      slider.max = String(efforts.length - 1);
      slider.step = '1';
      slider.value = String(Math.max(0, efforts.indexOf(currentEffort as any)));
      slider.setAttribute('aria-label', 'Reasoning effort');
      slider.setAttribute('aria-valuetext', currentEffort);

      root.append(track, thumbWrap, slider);
      pop.insertBefore(root, status);

      let wasMax = false;
      let fastModeOn = false;
      let cleanupFastParticles: (() => void) | null = null;
      const syncFast = () => {
        cleanupFastParticles?.(); cleanupFastParticles = null;
        if (fastModeOn) {
          particlesHost.style.opacity = '0';
          cleanupFastParticles = mountCodexFastParticles(fastHost, 1.35);
        } else {
          particlesHost.style.opacity = '';
        }
      };
      pop.querySelector<HTMLButtonElement>('#agy-cx-ps-fast')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        fastModeOn = !fastModeOn;
        (ev.currentTarget as HTMLButtonElement).setAttribute('aria-pressed', String(fastModeOn));
        syncFast();
      });
      const paintCodex = (allowBurst: boolean) => {
        const idx = Number(slider.value);
        const pct = (idx / (efforts.length - 1)) * 100;
        const isMax = isMaxPowerStop(idx);
        value.textContent = efforts[idx] || currentEffort;
        root.style.setProperty('--ps-pct', `calc(${pct}% + ${14 - pct * 0.14}px)`);
        root.style.setProperty('--ps-thumb-left', `calc(${pct}% + ${14 - pct * 0.28}px)`);
        pop.dataset.maxPower = String(isMax);
        if (isMax) {
          if (!cleanupUltraWebGL) cleanupUltraWebGL = attachCodexUltraWebGL(canvas);
          if (!cleanupTrackParticles) cleanupTrackParticles = mountCodexTrackParticles(particlesHost);
          if (allowBurst && !wasMax) triggerCodexMaxBurst(thumbWrap);
        } else {
          cleanupAllEffects();
        }
        wasMax = isMax;
      };

      requestAnimationFrame(() => paintCodex(false));
      slider.addEventListener('input', () => paintCodex(true));
      slider.addEventListener('change', async () => {
        const effort = efforts[Number(slider.value)];
        slider.disabled = true;
        try {
          if (!await setAntigravityEffort(effort)) throw new Error('This effort is no longer available.');
          value.textContent = effort;
          slider.setAttribute('aria-valuetext', effort);
        } catch (error) {
          status.style.display = 'block';
          status.textContent = error instanceof Error ? error.message : 'Could not change effort.';
          slider.value = String(Math.max(0, efforts.indexOf(currentEffort as any)));
        } finally {
          slider.disabled = false;
          paintCodex(false);
        }
      });

      pop.querySelector('#agy-cx-ps-reset')?.addEventListener('click', () => {
        const midIdx = Math.max(0, efforts.findIndex((e) => /^medium$/i.test(e)));
        slider.value = String(midIdx);
        paintCodex(false);
        slider.dispatchEvent(new Event('change'));
      });
    } else {
      status.style.display = 'block';
      status.textContent = label ? 'This model has a fixed reasoning configuration.' : 'Select a model first.';
    }
  } else {
    pop.innerHTML = '<div class="agy-effort-header"><span>Effort <strong id="agy-effort-val"></strong></span><span title="Reasoning effort supported by the selected model" aria-label="About reasoning effort">' + CLAUDE_ICONS.help + '</span></div><div class="agy-effort-sub"><span>Faster</span><span>Smarter</span></div><div role="status" class="agy-effort-rec">Recommended</div>';
    const value = pop.querySelector('#agy-effort-val')!;
    const status = pop.querySelector('[role="status"]')!;
    value.textContent = currentEffort;
    if (efforts.length > 1) {
      const slider = document.createElement('input');
      slider.type = 'range'; slider.id = 'agy-effort-slider'; slider.min = '0'; slider.max = String(efforts.length - 1); slider.step = '1';
      slider.value = String(Math.max(0, efforts.indexOf(value.textContent as any)));
      slider.setAttribute('aria-label', 'Reasoning effort'); slider.setAttribute('aria-valuetext', value.textContent!);
      slider.className = 'agy-effort-range';
      const rail = document.createElement('div'); rail.className = 'agy-effort-rail';
      const ticks = document.createElement('div'); ticks.className = 'agy-effort-ticks'; ticks.setAttribute('aria-hidden', 'true');
      const choices = document.createElement('datalist'); choices.id = 'agy-effort-choices';
      slider.setAttribute('list', choices.id);
      efforts.forEach((effort, index) => {
        const percentage = index / (efforts.length - 1) * 100;
        const tick = document.createElement('span'); tick.dataset.effort = effort; tick.title = effort;
        tick.style.left = `calc(${percentage}% + ${8 - percentage * .16}px)`;
        ticks.append(tick);
        const option = document.createElement('option'); option.value = String(index); option.label = effort; choices.append(option);
      });
      const mosaicWrap = document.createElement('span');
      mosaicWrap.className = 'agy-claude-mosaic-wrap';
      mosaicWrap.setAttribute('aria-hidden', 'true');
      const mosaicCanvas = document.createElement('canvas');
      mosaicCanvas.className = 'agy-claude-mosaic-canvas';
      mosaicWrap.append(mosaicCanvas);
      rail.append(mosaicWrap, ticks, slider, choices);
      let lastClaudeIdx = -1;
      const paint = () => {
        const idx = Number(slider.value);
        const isMax = isMaxPowerStop(idx);
        rail.style.setProperty('--agy-effort-position', `${idx / (efforts.length - 1) * 100}%`);
        pop.dataset.maxPower = String(isMax);
        if (idx !== lastClaudeIdx) {
          value.textContent = efforts[idx] || currentEffort;
          if (lastClaudeIdx !== -1) {
            value.classList.remove('agy-effort-slide-up');
            void (value as HTMLElement).offsetWidth;
            value.classList.add('agy-effort-slide-up');
          }
          lastClaudeIdx = idx;
        }
        if (isMax) {
          if (!cleanupUltraWebGL) cleanupUltraWebGL = attachClaudeMosaicWebGL(mosaicCanvas);
        } else {
          cleanupAllEffects();
        }
      };
      requestAnimationFrame(paint);
      slider.addEventListener('input', paint);
      status.textContent = 'Choose reasoning effort';
      slider.addEventListener('change', async () => {
        const effort = efforts[Number(slider.value)];
        slider.disabled = true;
        status.textContent = 'Applying…';
        try {
          if (!await setAntigravityEffort(effort)) throw new Error('This effort is no longer available. Reopen the picker.');
          value.textContent = effort;
          slider.setAttribute('aria-valuetext', effort);
          status.textContent = 'Effort applied';
        } catch (error) {
          status.textContent = error instanceof Error ? error.message : 'Could not change effort.';
          slider.value = String(Math.max(0, efforts.indexOf(value.textContent as any)));
        } finally { slider.disabled = false; paint(); }
      });
      pop.insertBefore(rail, status);
    } else {
      status.textContent = label ? 'This model has a fixed reasoning configuration.' : 'Select a model first.';
    }
  }
  document.body.append(pop);
  const anchor = document.querySelector('.agy-cx-model-group') || document.getElementById('agy-pill-effort');
  if (anchor) {
    const rect = anchor.getBoundingClientRect();
    const w = isCodex ? 254 : 240;
    pop.style.left = `${Math.max(10, Math.min(window.innerWidth - w - 10, rect.right - w))}px`;
    pop.style.bottom = `${window.innerHeight - rect.top + 8}px`;
  }
  const close = (event: Event) => {
    if (!pop.isConnected || (event instanceof KeyboardEvent && event.key === 'Escape') ||
      (event instanceof MouseEvent && !pop.contains(event.target as Node) && !(event.target as Element)?.closest('#agy-pill-effort'))) {
      cleanupAllEffects();
      pop.remove();
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    }
  };
  document.addEventListener('click', close);
  document.addEventListener('keydown', close);
}

function toggleContextPopover(): void { openInsightsFn?.('context'); }

function applyClaudeTheme(enable: boolean): void {
  closeInsightsPopover?.();
  let styleEl = document.getElementById('agy-claude-desktop-theme');
  if (enable) {
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'agy-claude-desktop-theme';
      styleEl.textContent = CLAUDE_DESKTOP_CSS;
      document.head.append(styleEl);
    }
    document.getElementById('agy-native-history-host')?.remove();
    document.querySelectorAll('[data-agy-native-home]').forEach(element => element.removeAttribute('data-agy-native-home'));
    morphToClaudeDesktop();
  } else {
    styleEl?.remove();
    document.querySelectorAll<HTMLElement>('[data-agy-window-gap]').forEach(element => {
      element.removeAttribute('data-agy-window-gap'); element.style.removeProperty('--agy-window-gap');
    });
    document.documentElement.classList.remove('agy-theme-claude');
    document.body?.classList.remove('agy-theme-claude', 'agy-mode-home', 'agy-mode-code', 'agy-mode-chat', 'agy-claude-sidebar-collapsed');
    document.body?.style.removeProperty('--agy-sidebar-edge');
    document.body?.style.removeProperty('--agy-aux-edge');
    document.body?.removeAttribute('data-agy-running');
    syncCoworkView();
    syncProjectPickerAnchor();
    syncClaudeActivity(); clearIncomingTextEffects();
    if (!document.body?.classList.contains('agy-theme-codex') && !document.body?.classList.contains('agy-theme-zcode')) {
      restoreNativePlaceholders();
    }
    document.querySelectorAll('[data-agy-permissions-menu]').forEach((el) => el.removeAttribute('data-agy-permissions-menu'));
    document.querySelectorAll('[data-agy-workspace-popup],[data-agy-workspace-positioner]').forEach((el) => {
      el.removeAttribute('data-agy-workspace-popup'); el.removeAttribute('data-agy-workspace-positioner');
    });
    document.querySelectorAll('.agy-message-actions, .agy-message-editor, .agy-enter-btn, #agy-chat-location-icon').forEach((element) => element.remove());
    document.querySelectorAll('[data-agy-editing], [data-agy-native-navigation], [data-agy-native-sidebar-toolbar], [data-agy-chat-titlebar], [data-agy-chat-titlebar-slot], [data-agy-row-actions], [data-agy-row-action-inner], [data-agy-row-status], [data-agy-row-volatile], [data-agy-folder-name]').forEach((element) => {
      element.removeAttribute('data-agy-editing');
      element.removeAttribute('data-agy-native-navigation');
      element.removeAttribute('data-agy-native-sidebar-toolbar');
      element.removeAttribute('data-agy-chat-titlebar');
      element.removeAttribute('data-agy-chat-titlebar-slot');
      element.removeAttribute('data-agy-row-actions');
      element.removeAttribute('data-agy-row-action-inner');
      element.removeAttribute('data-agy-row-status');
      element.removeAttribute('data-agy-row-volatile');
      element.removeAttribute('data-agy-folder-name');
    });
    document.getElementById('agy-claude-chrome-bar')?.remove();
    document.getElementById('agy-aux-actions')?.remove();
    document.getElementById('agy-claude-sidebar-header')?.remove();
    document.getElementById('agy-cl-update-pill')?.remove();
    document.getElementById('agy-claude-user-card')?.remove();
    document.getElementById('agy-claude-composer-footer')?.remove();
    document.getElementById('agy-clawd')?.remove();
    if (!document.body?.classList.contains('agy-theme-codex') && !document.body?.classList.contains('agy-theme-zcode')) {
      clearCustomSidebarResizer();
      markNativeTopRightGhosts(false);
    }
    document.getElementById('agy-claude-project-pills')?.remove();
    document.getElementById('agy-new-chat-welcome')?.remove();
    document.getElementById('agy-chat-history-overview')?.remove();
    document.querySelectorAll('[data-agy-new-chat]').forEach(element => element.removeAttribute('data-agy-new-chat'));
    document.getElementById('agy-claude-user-menu')?.remove();
    document.getElementById('agy-claude-effort-popover')?.remove();
    document.getElementById('agy-claude-context-popover')?.remove();
    document.getElementById('agy-claude-model-popover')?.remove();
    document.getElementById('agy-claude-plus-popover')?.remove();
    document.getElementById('agy-claude-hamburger-menu')?.remove();
    document.getElementById('agy-project-modal-overlay')?.remove();
    document.getElementById('agy-chat-context-menu')?.remove();
    document.getElementById('agy-connectors-popover')?.remove();
    document.querySelectorAll('.agy-claude-disclaimer, #agy-claude-disclaimer').forEach(d => d.remove());
    syncInsightsUi(); syncEnvironmentControl(); syncPermissionsControl(); syncProjectBadges(); syncChatRowActions(); ensureSharedUiStyles(); syncClaudeMarkdown();
  }
  void webFrame?.executeJavaScript?.('window.__agySyncClaudeTranscript?.(); window.__agySyncClaudeFiles?.()').catch(() => {});
}


interface CustomModelEntry {
  name: string;
  displayName?: string;
  description?: string;
  provider: string;
  apiKey: string;
  apiUrl: string;
  externalModelName: string;
  apiFormat?: string;
  enabled?: boolean;
  allowUnauthorized?: boolean;
  encrypted?: boolean;
  [key: string]: unknown;
}
interface ProviderPreset {
  id: string;
  label: string;
  defaultUrl: string;
  apiFormat: string;
  keyRequired: boolean;
}
interface ModelChoice {
  id: string;
  displayName?: string;
  contextWindow?: number;
  maxOutputTokens?: number;
  supportsVision?: boolean;
  supportsThinking?: boolean;
}
interface ActionResult {
  success: boolean;
  error?: string;
  message?: string;
  count?: number;
  status?: number;
}
interface DiscoveryResult extends ActionResult {
  models?: ModelChoice[];
}
interface GatewayConfig {
  url: string;
  token: string;
  dashboardUrl: string;
}
interface GoogleAccountEntry {
  id: string;
  label?: string;
  refreshToken?: string;
  accessToken?: string;
  expiresAt?: number;
  clientId?: string;
  clientSecret?: string;
  project?: string;
  enabled?: boolean;
}
const storageAPI = {
  getCustomModels: (): Promise<CustomModelEntry[]> => ipcRenderer.invoke('storage:get-custom-models'),
  saveCustomModel: (model: CustomModelEntry): Promise<ActionResult> =>
    ipcRenderer.invoke('storage:save-custom-model', model),
  deleteCustomModel: (name: string): Promise<ActionResult> => ipcRenderer.invoke('storage:delete-custom-model', name),
  testModelConnection: (model: Partial<CustomModelEntry>): Promise<ActionResult> =>
    ipcRenderer.invoke('storage:test-model-connection', model),
  getPresets: (): Promise<ProviderPreset[]> => ipcRenderer.invoke('storage:get-provider-presets'),
  discoverModels: (params: Partial<CustomModelEntry>): Promise<DiscoveryResult> =>
    ipcRenderer.invoke('storage:discover-models', params),
};

interface PoolAccountData {
  id: string;
  email: string;
  name?: string;
  picture?: string;
  label?: string;
  cooldownUntil: number;
  isActive: boolean;
  lastQuota?: {
    checkedAt: number;
    remainingFraction?: number;
    resetTime?: string;
    groups?: Array<{ displayName?: string; buckets: Array<{ id?: string; displayName?: string; window?: string; remainingFraction?: number; resetTime?: string }> }>;
  };
}

interface PoolStatusData {
  nativeNotifications?: boolean;
  success: boolean;
  accounts: PoolAccountData[];
  activeAccountId?: string;
  geminiFallbackModel?: string;
  autoHotswap: boolean;
  combineLimits: boolean;
  quotaDisplayMode?: 'normalized' | 'additive' | 'active';
  showActiveInLimits?: boolean;
  soundEnabled?: boolean;
  soundTheme?: string;
  updateServerUrl?: string;
  autoCheckUpdates?: boolean;
  promptEngineMode?: 'antigravity' | 'claude' | 'custom';
  customPromptText?: string;
  uiThemeMode?: 'antigravity' | 'antigravity-old' | 'antigravity-flatnew' | 'claude' | 'codex' | 'zcode';
  appVersion?: string;
  summary?: {
    checkedAt: number;
    totalAccounts: number;
    activeAccountsCount: number;
    combinedRemainingFraction: number;
    totalCapacityPercent: number;
    earliestResetTime?: string;
    groups: Array<{ displayName?: string; buckets: Array<{ id?: string; displayName?: string; window?: string; remainingFraction?: number; resetTime?: string }> }>;
  } | null;
  error?: string;
}

const poolAPI = {
  getStatus: async (): Promise<PoolStatusData> => {
    const status = await ipcRenderer.invoke('pool:get-status');
    syncClaudeIdentity(status);
    return status;
  },
  captureNative: (): Promise<{ success: boolean; account?: PoolAccountData; error?: string }> =>
    ipcRenderer.invoke('pool:capture-native'),
  startLogin: (): Promise<{ success: boolean; account?: PoolAccountData; error?: string }> =>
    ipcRenderer.invoke('pool:start-login'),
  cancelLogin: (): Promise<{ success: boolean }> => ipcRenderer.invoke('pool:cancel-login'),
  setActive: (id: string): Promise<{ success: boolean; error?: string }> => ipcRenderer.invoke('pool:set-active', id),
  setOptions: (opts: {
    geminiFallbackModel?: string;
    autoHotswap?: boolean;
    combineLimits?: boolean;
    quotaDisplayMode?: 'normalized' | 'additive' | 'active';
    showActiveInLimits?: boolean;
    soundEnabled?: boolean;
    soundTheme?: string;
    updateServerUrl?: string;
    autoCheckUpdates?: boolean;
    promptEngineMode?: 'antigravity' | 'claude' | 'custom';
    customPromptText?: string;
    uiThemeMode?: 'antigravity' | 'antigravity-old' | 'antigravity-flatnew' | 'claude' | 'codex' | 'zcode';
  }): Promise<{ success: boolean }> => ipcRenderer.invoke('pool:set-options', opts),
  checkAdmin: (): Promise<{ success: boolean; isAdmin: boolean; agentIsAdmin?: boolean | null; supported?: boolean }> => ipcRenderer.invoke('plus:check-admin'),
  relaunchAdmin: (): Promise<{ success: boolean; error?: string }> => ipcRenderer.invoke('plus:relaunch-admin'),
  removeAccount: (id: string): Promise<{ success: boolean }> => ipcRenderer.invoke('pool:remove-account', id),
  refreshQuota: (): Promise<{ success: boolean; summary?: unknown; error?: string }> =>
    ipcRenderer.invoke('pool:refresh-quota'),
  exportConfig: (): Promise<{ success: boolean; json?: string; error?: string }> =>
    ipcRenderer.invoke('pool:export-config'),
  importConfig: (jsonStr: string): Promise<{ success: boolean; count?: number; error?: string }> =>
    ipcRenderer.invoke('pool:import-config', jsonStr),
  getAudioData: (soundName: string): Promise<{ success: boolean; dataUri?: string; error?: string }> =>
    ipcRenderer.invoke('sound:get-audio-data', soundName),
  playSoundNative: (soundName: string): Promise<{ success: boolean; filePath?: string; error?: string }> =>
    ipcRenderer.invoke('sound:play-sound-native', soundName),
  openExternal: (url: string): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke('shell:open-external', url),
  checkUpdate: (url?: string): Promise<{
    success: boolean;
    updateAvailable: boolean;
    currentVersion: string;
    latestVersion?: string;
    downloadUrl?: string;
    changelog?: string;
    releaseDate?: string;
    error?: string;
  }> => ipcRenderer.invoke('plus:check-update', url),
  downloadAndApplyUpdate: (downloadUrl: string): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke('plus:download-and-apply-update', downloadUrl),
  onUpdateProgress: (callback: (p: { percent: number; downloadedBytes: number; totalBytes: number }) => void) => {
    const fn = (_e: any, d: any) => callback(d);
    ipcRenderer.on('plus:update-progress', fn);
    return () => ipcRenderer.removeListener('plus:update-progress', fn);
  },
};

window.addEventListener('DOMContentLoaded', () => {
  try {
    let modelList: CustomModelEntry[] = [];
    let renderVersion = 0;
    let searchTerm = '';
    let activeGeneralRefresh: (() => Promise<void>) | null = null;
  let cancelModalOperation: (() => void) | undefined;
  const requireSuccess = (result: ActionResult): ActionResult => {
    if (!result?.success) throw new Error(result?.error || 'The operation could not be completed.');
    return result;
  };
  function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function setStatus(target: HTMLElement, text: string, error = false): void {
    target.textContent = text;
    target.className = `agy-status${error ? ' agy-error' : ''}`;
  }
  function statusNode(): HTMLElement {
    const node = element('div', 'agy-status');
    node.setAttribute('role', 'status');
    node.setAttribute('aria-live', 'polite');
    return node;
  }
  const ANTIGRAVITY_PLUS_PATH = "M85.00,2820.07C84.17,2819.60 77.80,2817.80 70.84,2816.07C24.04,2804.47 -0.00,2776.84 -0.00,2734.63C-0.00,2725.47 0.43,2717.19 0.95,2716.24C1.48,2715.28 3.99,2708.20 6.53,2700.50C20.42,2658.45 42.51,2629.06 127.12,2540.04C240.37,2420.88 333.86,2274.78 416.69,2087.50C450.71,2010.58 455.79,1998.65 465.86,1972.00C469.70,1961.83 474.69,1948.78 476.96,1943.00C483.90,1925.27 496.72,1890.92 502.97,1873.27C506.24,1864.05 512.08,1847.95 515.94,1837.50C522.87,1818.73 553.12,1727.80 565.00,1690.00C568.38,1679.28 573.77,1662.40 576.99,1652.50C583.94,1631.13 589.97,1611.54 593.01,1600.50C595.16,1592.69 599.28,1578.53 602.91,1566.50C605.85,1556.77 621.69,1501.98 623.29,1496.00C626.69,1483.34 637.42,1446.86 644.47,1424.00C645.23,1421.53 647.04,1414.78 648.49,1409.00C651.51,1396.96 653.53,1389.56 658.59,1372.00C663.19,1356.01 666.09,1345.64 668.93,1335.00C670.18,1330.33 671.80,1324.47 672.52,1322.00C673.25,1319.53 675.04,1313.00 676.51,1307.50C677.98,1302.00 679.78,1295.47 680.51,1293.00C681.24,1290.53 683.04,1284.00 684.51,1278.50C690.20,1257.17 691.15,1253.73 708.81,1191.00C714.30,1171.47 719.78,1151.67 720.98,1147.00C723.36,1137.69 737.16,1088.28 742.48,1070.00C744.32,1063.67 748.16,1050.17 751.02,1040.00C753.87,1029.83 759.11,1012.05 762.66,1000.50C770.15,976.16 774.07,963.10 777.67,950.50C779.08,945.55 781.50,937.45 783.04,932.50C787.61,917.81 793.53,898.43 798.00,883.50C808.00,850.13 821.49,809.19 842.49,748.50C848.39,731.45 856.10,709.01 859.63,698.63C868.30,673.11 882.87,634.42 894.39,606.31C899.62,593.55 906.24,576.90 909.10,569.31C932.87,506.08 991.08,386.64 1024.60,332.31C1028.39,326.16 1035.74,314.23 1040.92,305.81C1086.83,231.17 1149.91,159.72 1212.50,111.46C1288.14,53.13 1373.73,17.18 1467.00,4.54C1473.88,3.61 1481.97,2.19 1485.00,1.38C1496.01,-1.55 1579.82,-0.12 1599.00,3.32C1607.53,4.86 1619.67,7.02 1626.00,8.15C1683.52,18.35 1751.55,43.44 1793.50,69.92C1799.55,73.74 1811.16,81.05 1819.30,86.18C1940.92,162.76 2045.36,304.70 2136.30,517.00C2138.77,522.77 2145.06,537.40 2150.26,549.50C2155.46,561.60 2162.10,577.35 2165.00,584.50C2167.90,591.65 2172.19,602.00 2174.52,607.50C2179.76,619.88 2180.87,622.88 2197.01,668.00C2204.19,688.08 2213.86,715.08 2218.50,728.00C2223.13,740.92 2228.96,757.58 2231.44,765.00C2233.92,772.42 2237.92,784.12 2240.34,791.00C2242.75,797.88 2247.32,812.05 2250.49,822.50C2253.65,832.95 2259.52,851.62 2263.53,864.00C2267.54,876.38 2271.79,889.88 2272.99,894.00C2274.18,898.12 2276.90,906.90 2279.03,913.50C2286.52,936.69 2306.88,1003.65 2310.51,1017.00C2315.49,1035.31 2318.09,1044.59 2323.26,1062.50C2325.17,1069.10 2328.64,1081.47 2330.97,1090.00C2333.31,1098.53 2336.70,1110.45 2338.50,1116.50C2344.53,1136.72 2346.75,1144.43 2349.46,1154.50C2350.94,1160.00 2352.52,1165.62 2352.99,1167.00C2354.37,1171.09 2363.49,1203.13 2368.51,1221.50C2370.02,1227.00 2372.73,1236.67 2374.55,1243.00C2376.37,1249.33 2380.17,1263.50 2382.99,1274.50C2385.81,1285.50 2390.17,1301.70 2392.66,1310.50C2395.16,1319.30 2399.81,1335.95 2403.00,1347.50C2406.20,1359.05 2410.82,1375.47 2413.29,1384.00C2415.75,1392.53 2419.88,1407.15 2422.47,1416.50C2425.05,1425.85 2428.86,1439.12 2430.93,1446.00C2433.01,1452.88 2435.67,1462.10 2436.85,1466.50C2441.04,1482.14 2444.24,1493.63 2447.01,1503.00C2448.55,1508.22 2451.03,1517.00 2452.53,1522.50C2456.85,1538.41 2461.69,1554.96 2468.47,1577.00C2471.94,1588.28 2475.77,1600.88 2476.98,1605.00C2478.19,1609.12 2480.76,1617.45 2482.70,1623.50C2484.64,1629.55 2489.50,1645.08 2493.51,1658.00C2508.67,1706.85 2520.05,1742.96 2524.41,1756.00C2533.38,1782.82 2540.97,1804.93 2548.99,1827.50C2553.48,1840.15 2559.54,1857.25 2562.45,1865.50C2565.37,1873.75 2569.87,1886.12 2572.47,1893.00C2575.06,1899.88 2578.88,1910.49 2580.96,1916.58C2585.10,1928.70 2603.70,1975.59 2615.04,2002.50C2618.98,2011.85 2626.38,2029.62 2631.48,2042.00C2649.59,2085.92 2687.67,2167.83 2706.80,2204.00C2725.29,2238.97 2732.00,2251.21 2741.32,2267.00C2747.33,2277.18 2756.74,2293.38 2762.24,2303.00C2772.50,2320.93 2803.63,2369.07 2818.85,2390.50C2839.83,2420.07 2851.00,2435.24 2858.94,2445.00C2891.71,2485.25 2914.79,2511.88 2933.48,2531.00C3035.93,2635.77 3064.91,2684.68 3056.39,2738.38C3041.80,2830.40 2909.33,2844.97 2787.72,2767.92C2740.10,2737.75 2666.41,2681.29 2626.00,2644.00C2619.12,2637.66 2607.20,2626.80 2599.50,2619.87C2579.00,2601.43 2523.31,2544.55 2506.30,2524.69C2498.21,2515.23 2487.49,2503.00 2482.49,2497.50C2454.27,2466.50 2405.98,2404.75 2377.31,2363.00C2333.93,2299.83 2324.62,2286.01 2312.93,2267.50C2288.36,2228.58 2270.39,2199.60 2259.29,2181.00C2218.16,2112.10 2202.07,2084.81 2186.48,2057.50C2166.51,2022.51 2160.99,2013.06 2139.53,1977.00C2131.18,1962.97 2122.83,1948.80 2120.98,1945.50C2102.02,1911.69 2047.53,1826.73 2027.35,1799.50C1971.79,1724.52 1938.08,1686.42 1895.00,1649.91C1803.18,1572.11 1714.01,1533.39 1596.50,1520.28C1576.51,1518.06 1490.58,1517.67 1475.50,1519.74C1470.55,1520.42 1462.00,1521.43 1456.50,1521.99C1420.00,1525.73 1368.93,1538.81 1329.00,1554.66C1185.23,1611.73 1078.26,1721.99 943.05,1952.50C936.27,1964.05 926.20,1981.15 920.68,1990.50C915.15,1999.85 907.64,2012.67 903.98,2019.00C870.11,2077.68 816.11,2169.13 797.39,2199.50C738.05,2295.81 683.39,2376.06 636.63,2435.50C625.23,2449.99 594.21,2487.85 587.07,2495.99C542.72,2546.56 506.31,2584.23 458.98,2628.52C447.31,2639.44 407.73,2673.80 395.50,2683.62C358.78,2713.13 337.92,2728.97 316.00,2744.01C306.93,2750.24 296.80,2757.19 293.50,2759.45C254.15,2786.47 206.82,2806.69 161.00,2816.04C155.22,2817.22 148.39,2818.82 145.81,2819.59C140.47,2821.20 87.67,2821.61 85.00,2820.07ZM2679.00,769.38C2632.66,763.65 2604.87,738.65 2593.78,692.74C2591.57,683.59 2591.55,682.59 2591.03,584.30C2590.60,504.81 2590.24,484.84 2589.20,483.80C2588.16,482.76 2568.26,482.39 2489.20,481.95C2375.16,481.32 2375.51,481.35 2352.95,469.98C2287.84,437.15 2287.11,334.50 2351.75,302.11C2375.52,290.19 2371.17,290.58 2486.71,290.00C2581.19,289.53 2587.03,289.40 2588.71,287.71C2590.40,286.03 2590.53,280.17 2591.06,186.21C2591.67,76.63 2591.33,82.74 2597.82,64.00C2626.39,-18.58 2748.86,-18.58 2775.84,64.00C2782.58,84.61 2782.35,80.58 2782.95,188.70C2783.39,267.35 2783.76,287.16 2784.80,288.20C2785.84,289.24 2806.29,289.61 2887.80,290.05C2999.91,290.66 2994.60,290.33 3014.00,297.99C3039.62,308.11 3060.36,332.31 3066.95,359.78C3067.62,362.60 3068.81,365.43 3069.59,366.07C3071.27,367.47 3071.69,402.91 3070.04,404.56C3069.51,405.09 3067.92,409.57 3066.52,414.51C3058.25,443.60 3039.01,464.52 3011.40,474.43C2991.26,481.67 2995.42,481.43 2885.54,481.77C2796.90,482.04 2786.39,482.24 2784.82,483.66C2783.18,485.14 2783.05,491.41 2782.77,583.87C2782.43,691.79 2782.62,688.10 2776.35,707.50C2763.33,747.78 2721.13,774.60 2679.00,769.38Z";
  const ICONS = {
    users: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    userPlus: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`,
    plus: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    download: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    upload: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    refresh: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
    zap: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    check: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    x: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    search: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    globe: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    edit: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  };

  const AVAILABLE_SOUNDS = [
    { id: 'ps5-notification.mp3', label: 'PS5 Notification' },
    { id: 'minecraft-notification.mp3', label: 'Minecraft Ping' },
    { id: 'undertale-sound-effect-undernet-notification.mp3', label: 'Undertale Undernet' },
    { id: 'franklin-notification-gta-v.mp3', label: 'GTA V Franklin' },
    { id: 'formula-1-radio-notification.mp3', label: 'Formula 1 Radio' },
    { id: 'snapchat-message.mp3', label: 'Snapchat Message' },
    { id: 'goofy-ahh-samsung.mp3', label: 'Goofy Ahh Samsung' },
    { id: 'fears-to-fathom-notification-sound.mp3', label: 'Fears to Fathom' },
    { id: 'pipe-notification.mp3', label: 'Metal Pipe' },
    { id: 'notification-bell.mp3', label: 'Classic Bell' },
    { id: 'hell_AJWSn3e.mp3', label: 'Hell Laugh' },
    { id: 'notification-sound.mp3', label: 'Smooth Chime' },
    { id: 'android-notification_6JB3TLU.mp3', label: 'Android Whistle' },
  ];

  let activeAudio: HTMLAudioElement | null = null;
  let audioCtx: AudioContext | null = null;

  if (typeof window !== 'undefined') {
    const unlockAudio = () => {
      try {
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        } else if (!audioCtx) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            audioCtx = new AudioContextClass();
          }
        }
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('click', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
  }

  async function playSound(soundName?: string): Promise<void> {
    const safeTheme = soundName || 'minecraft-notification.mp3';
    try {
      const res = await poolAPI.getAudioData(safeTheme);
      if (res && res.success && res.dataUri) {
        // Method 1: Web Audio API (direct hardware pipeline in Chromium/Electron)
        try {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            if (!audioCtx || audioCtx.state === 'closed') {
              audioCtx = new AudioContextClass();
            }
            if (audioCtx.state === 'suspended') {
              await audioCtx.resume();
            }
            const base64Data = res.dataUri.split(',')[1];
            const raw = window.atob(base64Data);
            const arr = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) {
              arr[i] = raw.charCodeAt(i);
            }
            const audioBuffer = await audioCtx.decodeAudioData(arr.buffer.slice(0));
            const source = audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            const gain = audioCtx.createGain();
            gain.gain.value = 1.0;
            source.connect(gain);
            gain.connect(audioCtx.destination);
            source.start(0);
            return;
          }
        } catch (ctxErr) {
          console.warn('[Antigravity+] Web Audio failed, falling back to HTML5 Audio:', ctxErr);
        }

        // Method 2: HTML5 Audio element
        try {
          if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
          }
          activeAudio = new Audio(res.dataUri);
          activeAudio.volume = 1.0;
          await activeAudio.play();
          return;
        } catch (audioErr) {
          console.warn('[Antigravity+] HTML5 Audio failed:', audioErr);
        }
      }
    } catch (e) {
      console.warn('[Antigravity+] Electron audio playback error:', e);
    }
  }


  function showToast(message: string, durationMs = 3800): void {
    if (typeof document === 'undefined' || !document?.body) return;
    installStyles();
    let container = document.getElementById('agy-toast-container');
    if (!container) {
      container = element('div');
      container.id = 'agy-toast-container';
      container.className = 'agy-toast-container';
      document.body.append(container);
    }
    const toast = element('div', 'agy-toast');
    toast.innerHTML = `
      <div class="agy-toast-icon">${ICONS.zap}</div>
      <div class="agy-toast-body">
        <div class="agy-toast-title">Antigravity+</div>
        <div class="agy-toast-msg">${agyEsc(message)}</div>
      </div>
    `;
    container.append(toast);
    requestAnimationFrame(() => {
      toast.classList.add('agy-toast-visible');
    });
    setTimeout(() => {
      toast.classList.remove('agy-toast-visible');
      setTimeout(() => toast.remove(), 350);
    }, durationMs);
  }

  function button(
    label: string,
    action: () => void | Promise<void>,
    status?: HTMLElement,
    primary = false,
    iconSvg?: string,
  ): HTMLButtonElement {
    const node = element('button', `agy-btn${primary ? ' agy-primary' : ''}`);
    node.type = 'button';
    if (iconSvg) {
      const iconWrap = element('span', 'agy-btn-icon');
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.innerHTML = iconSvg;
      node.append(iconWrap);
    }
    const textWrap = element('span', 'agy-btn-text', label);
    node.append(textWrap);
    node.addEventListener('click', async () => {
      if (node.disabled) return;
      node.disabled = true;
      try {
        await action();
      } catch (error) {
        const target = status || document.getElementById('agy-main-status');
        if (target) setStatus(target, error instanceof Error ? error.message : String(error), true);
      } finally {
        node.disabled = false;
      }
    });
    return node;
  }
  function field(parent: HTMLElement, title: string, id: string, value = '', type = 'text'): HTMLInputElement {
    const label = element('label', 'agy-field');
    label.htmlFor = id;
    label.append(element('span', '', title));
    const input = element('input');
    input.id = id;
    input.type = type;
    input.value = value;
    input.autocomplete = 'off';
    label.append(input);
    parent.append(label);
    return input;
  }
  function selectField(
    parent: HTMLElement,
    title: string,
    id: string,
    options: [string, string][],
    value: string,
  ): HTMLSelectElement {
    const label = element('label', 'agy-field');
    label.htmlFor = id;
    label.append(element('span', '', title));
    const select = element('select');
    select.id = id;
    for (const [key, caption] of options) {
      const option = element('option', '', caption);
      option.value = key;
      select.append(option);
    }
    select.value = value;
    label.append(select);
    parent.append(label);
    return select;
  }
  function jsonField(parent: HTMLElement, title: string, id: string, value: unknown): HTMLTextAreaElement {
    const label = element('label', 'agy-field');
    label.htmlFor = id;
    label.append(element('span', '', title));
    const input = element('textarea');
    input.id = id;
    input.rows = 3;
    input.spellcheck = false;
    input.value = value ? JSON.stringify(value, null, 2) : '';
    input.placeholder = '{}';
    label.append(input);
    parent.append(label);
    return input;
  }
  function readJson(input: HTMLTextAreaElement, title: string): Record<string, unknown> | undefined {
    if (!input.value.trim()) return undefined;
    try {
      const value = JSON.parse(input.value);
      if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error();
      return value;
    } catch {
      throw new Error(`${title} must be a JSON object.`);
    }
  }
  function readNumber(input: HTMLInputElement, title: string, minimum = 0): number | undefined {
    if (!input.value.trim()) return undefined;
    const value = Number(input.value);
    if (!Number.isSafeInteger(value) || value < minimum)
      throw new Error(`${title} must be a whole number of at least ${minimum}.`);
    return value;
  }
  function validUrl(value: string): string {
    let url: URL;
    try {
      url = new URL(value.trim());
    } catch {
      throw new Error('Enter a complete http:// or https:// API URL.');
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new Error('Use an HTTP or HTTPS URL. Enter credentials in the API key field.');
    return value.trim();
  }
  function installStyles(): void {
    if (typeof document === 'undefined' || !document) return;
    if (document.getElementById('agy-manager-style')) return;
    const style = element('style');
    style.id = 'agy-manager-style';
    style.textContent = `
      #agy-custom-models-section, #agy-account-pool-section, #agy-modal-overlay, .agy-native-container, #agy-general-plus-panel {
        font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
        color: #e4e4e7;
        box-sizing: border-box;
        -webkit-font-smoothing: antialiased;
      }
      #agy-custom-models-section *, #agy-account-pool-section *, #agy-modal-overlay *, .agy-native-container *, #agy-general-plus-panel * {
        box-sizing: border-box;
      }
      #agy-custom-models-section [hidden], #agy-account-pool-section [hidden], #agy-modal-overlay [hidden], .agy-native-container [hidden], #agy-general-plus-panel [hidden] {
        display: none !important;
      }
      div[role="dialog"][aria-label="Settings"] #agy-custom-models-section,
      div[role="dialog"][aria-label="Settings"] #agy-account-pool-section,
      .settings-modal-container #agy-custom-models-section,
      .settings-modal-container #agy-account-pool-section {
        display: none !important;
      }
      .agy-native-container, #agy-general-plus-panel {
        padding: 24px 32px 80px 32px;
        width: 100%;
        max-width: 820px;
        margin: 0;
        color: #f4f4f5;
        font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-sizing: border-box;
      }
      /* General+ is inside the native settings dialog and follows its font size and theme. */
      #agy-general-plus-panel {
        font: inherit;
        color: inherit;
        padding: 0;
        max-width: none;
      }
      .agy-native-header {
        margin-bottom: 24px;
      }
      .agy-native-page-title {
        font-size: 22px;
        font-weight: 700;
        color: #e4cdff;
        letter-spacing: -0.01em;
        margin: 0 0 4px 0;
      }
      .agy-native-page-subtitle {
        font-size: 13px;
        color: #9ca3af;
        line-height: 1.45;
        margin: 0;
      }
      .agy-native-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin: 24px 0 8px 0;
      }
      .agy-native-section-title {
        font-size: 13px;
        font-weight: 600;
        color: #ffffff;
        margin: 0;
        letter-spacing: 0.01em;
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .agy-count-pill {
        background: rgba(255, 255, 255, 0.12);
        color: #d4d4d8;
        border-radius: 10px;
        font-size: 11px;
        font-weight: 600;
        padding: 1px 7px;
        line-height: 1.3;
      }
      .agy-native-card {
        background: #141417;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        overflow: hidden;
        margin-bottom: 16px;
      }
      .agy-native-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 16px;
        min-height: 44px;
        gap: 16px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }
      .agy-native-row:first-child {
        border-top: none;
      }
      .agy-native-row-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .agy-native-title {
        font-size: 13.5px;
        font-weight: 500;
        color: #f4f4f5;
      }
      .agy-native-desc {
        font-size: 12px;
        color: #8a8f98;
        line-height: 1.35;
      }
      .agy-segmented {
        display: inline-flex;
        background: #0d0d10;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 8px;
        padding: 2px;
        gap: 2px;
        flex-shrink: 0;
      }
      .agy-segmented-btn {
        background: transparent;
        border: none;
        color: #8a8f98;
        padding: 4px 12px;
        font-size: 12.5px;
        font-weight: 500;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.15s ease;
        user-select: none;
        font-family: inherit;
      }
      .agy-segmented-btn:hover {
        color: #ffffff;
      }
      .agy-segmented-btn.agy-active {
        background: #2b2b34;
        color: #ffffff;
        box-shadow: 0 1px 3px rgba(0,0,0,0.4);
        font-weight: 500;
      }
      .agy-native-select {
        background: #1c1c22 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a8f98' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 8px;
        color: #ffffff;
        color-scheme: dark;
        font-size: 12.5px;
        font-weight: 500;
        padding: 5px 30px 5px 12px;
        outline: none;
        cursor: pointer;
        appearance: none;
        font-family: inherit;
      }
      .agy-native-select option {
        background-color: #1c1c22;
        color: #f3f3f3;
      }
      .agy-native-select:focus {
        border-color: rgba(255, 255, 255, 0.28);
      }
      .agy-native-btn {
        background: #222228;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 8px;
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 500;
        padding: 5px 12px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: all 0.15s ease;
        user-select: none;
        font-family: inherit;
      }
      .agy-native-btn:hover {
        background: #2e2e36;
        border-color: rgba(255, 255, 255, 0.22);
      }
      .agy-native-btn.agy-primary {
        background: #7c6ef9;
        border-color: rgba(255, 255, 255, 0.2);
        color: #ffffff;
        font-weight: 600;
      }
      .agy-native-btn.agy-primary:hover {
        background: #6d5ef5;
      }
      button[data-testid="install-editor"], [data-testid="install-editor"] {
        display: none !important;
      }
      #agy-tab-general-plus,
      #agy-tab-ui-plus {
        cursor: pointer;
        user-select: none;
        transition: all 0.15s ease;
      }
      #agy-tab-general-plus.agy-active-tab,
      #agy-tab-general-plus.bg-sidebar-secondary,
      #agy-tab-ui-plus.agy-active-tab,
      #agy-tab-ui-plus.bg-sidebar-secondary {
        background-color: rgba(255, 255, 255, 0.08) !important;
        color: #ffffff !important;
        border-radius: 8px !important;
      }
      #agy-tab-general-plus:hover:not(.agy-active-tab):not(.bg-sidebar-secondary),
      #agy-tab-ui-plus:hover:not(.agy-active-tab):not(.bg-sidebar-secondary) {
        background-color: rgba(255, 255, 255, 0.04) !important;
      }
      [role="dialog"][aria-label="Settings"] :has(> #agy-tab-general-plus.agy-active-tab, > #agy-tab-ui-plus.agy-active-tab) > [data-testid="settings-nav-item-General"] {
        background: transparent !important;
      }
      .agy-account-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 16px;
        min-height: 48px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
        gap: 12px;
      }
      .agy-account-row:first-child {
        border-top: none;
      }
      .agy-account-avatar {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: #27272a;
        border: 1px solid rgba(255,255,255,0.1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 600;
        color: #ffffff;
        flex-shrink: 0;
      }
      .agy-account-row[data-active="true"] .agy-account-avatar {
        background: #7c6ef9;
        border-color: #8b7ef8;
      }
      .agy-status-pill {
        font-size: 10px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 5px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      .agy-status-pill.active {
        background: rgba(34, 197, 94, 0.15);
        color: #4ade80;
        border: 1px solid rgba(34, 197, 94, 0.3);
      }
      .agy-status-pill.standby {
        background: rgba(255, 255, 255, 0.08);
        color: #a1a1aa;
        border: 1px solid rgba(255, 255, 255, 0.05);
      }
      .agy-status-pill.cooldown {
        background: rgba(239, 68, 68, 0.15);
        color: #f87171;
        border: 1px solid rgba(239, 68, 68, 0.3);
      }
      #agy-custom-models-section, #agy-account-pool-section {
        margin: 20px 0;
        padding: 20px 22px;
        border: 1px solid #26262d;
        border-radius: 12px;
        background: #141417;
        min-width: 0;
      }
      #agy-custom-models-section h2, #agy-account-pool-section h2, #agy-modal-overlay h2 {
        font-size: 16px;
        margin: 0;
        color: #fafafa;
        font-weight: 600;
        letter-spacing: -0.01em;
      }
      #agy-custom-models-section h3, #agy-account-pool-section h3 {
        font-size: 13px;
        margin: 0;
        color: #f4f4f5;
        font-weight: 600;
      }
      .agy-toolbar, .agy-actions, .agy-group-heading, .agy-row {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
      }
      .agy-toolbar {
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .agy-actions {
        margin: 10px 0;
      }
      .agy-muted {
        color: #8b8b96;
        font-size: 12px;
        overflow-wrap: anywhere;
        line-height: 1.4;
      }
      .agy-group {
        margin-top: 16px;
        border-top: 1px solid #23232a;
        padding-top: 14px;
      }
      .agy-group-heading {
        justify-content: space-between;
      }
      .agy-row {
        justify-content: space-between;
        border: 1px solid #26262e;
        border-radius: 8px;
        padding: 11px 14px;
        margin-top: 8px;
        background: #19191d;
        transition: border-color .15s ease, background .15s ease;
      }
      .agy-row:hover {
        border-color: #34343e;
        background: #1c1c22;
      }
      .agy-row-info {
        flex: 1;
        min-width: 150px;
        overflow-wrap: anywhere;
      }
      .agy-row[data-enabled="false"] .agy-row-info {
        opacity: .5;
      }
      .agy-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        color: #d4d4d8;
        background: #1e1e23;
        border: 1px solid #2e2e38;
        border-radius: 6px;
        padding: 5px 11px;
        height: 28px;
        cursor: pointer;
        white-space: nowrap;
        user-select: none;
        transition: all .15s ease;
      }
      .agy-btn:hover {
        background: #26262c;
        border-color: #3f3f4c;
        color: #fafafa;
      }
      .agy-btn:active {
        transform: translateY(1px);
      }
      .agy-btn:disabled {
        opacity: .45;
        cursor: wait;
      }
      .agy-btn.agy-primary {
        background: #6366f1;
        color: #ffffff;
        border-color: #6366f1;
        font-weight: 500;
      }
      .agy-btn.agy-primary:hover {
        background: #5457e5;
        border-color: #5457e5;
        filter: none;
      }
      .agy-btn-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: inherit;
        flex-shrink: 0;
      }
      .agy-btn-icon svg {
        display: block;
      }
      :focus-visible {
        outline: 2px solid #6366f1;
        outline-offset: 2px;
      }
      .agy-status {
        color: #4ade80;
        font-size: 12px;
        margin-top: 8px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .agy-status:empty {
        display: none;
      }
      .agy-error {
        color: #f87171;
      }
      .agy-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin-bottom: 12px;
        min-width: 0;
        color: #9d9da8;
        font-size: 12px;
        font-weight: 500;
      }
      #agy-custom-models-section input, #agy-modal-overlay input, #agy-modal-overlay select, #agy-modal-overlay textarea {
        font: inherit;
        width: 100%;
        background: #18181c;
        border: 1px solid #2a2a33;
        border-radius: 6px;
        color: #fafafa;
        padding: 7px 10px;
        min-width: 0;
        font-size: 12.5px;
        transition: border-color .15s ease;
      }
      #agy-custom-models-section input:focus, #agy-modal-overlay input:focus, #agy-modal-overlay select:focus, #agy-modal-overlay textarea:focus {
        border-color: #6366f1;
        outline: none;
      }
      #agy-modal-overlay textarea {
        font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
        resize: vertical;
      }
      #agy-modal-overlay input[type=checkbox] {
        width: auto;
        accent-color: #6366f1;
      }
      #agy-modal-overlay {
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(0, 0, 0, 0.72);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      #agy-modal-card {
        width: 860px;
        max-width: 95vw;
        max-height: 90vh;
        overflow-y: auto;
        background: #111114;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 14px;
        padding: 24px 28px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75);
      }
      .agy-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0 14px;
      }
      .agy-discovery {
        max-height: 240px;
        overflow: auto;
        margin: 12px 0;
        border: 1px solid #24242c;
        border-radius: 6px;
        background: #18181c;
        padding: 6px 10px;
      }
      .agy-choice {
        display: flex;
        gap: 10px;
        align-items: center;
        padding: 6px 0;
        border-bottom: 1px solid #202026;
        overflow-wrap: anywhere;
      }
      .agy-choice:last-child {
        border-bottom: none;
      }
      #agy-modal-overlay details {
        border: 1px solid #272730;
        border-radius: 8px;
        margin: 12px 0;
        padding: 12px;
        background: #18181c;
      }
      #agy-modal-overlay summary {
        cursor: pointer;
        margin-bottom: 10px;
        font-weight: 500;
        color: #f4f4f5;
      }
      @media(max-width:600px){
        .agy-grid { grid-template-columns: 1fr; }
        #agy-modal-card { padding: 16px; }
        .agy-row .agy-actions { width: 100%; }
      }
      .agy-plus-accent {
        display: inline-block;
        color: #60a5fa;
        font-weight: 700;
        font-size: 0.9em;
        margin-left: 2px;
        text-shadow: 0 0 8px rgba(96,165,250,0.55);
      }
      .agy-pill-logo {
        width: 15px;
        height: 15px;
        color: #60a5fa;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .agy-pill-logo svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      .agy-pool-pill {
        position: fixed;
        top: 7px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 99999;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        background: transparent !important;
        border: none !important;
        border-radius: 0 !important;
        padding: 0 4px;
        font: 500 12px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #a1a1aa;
        cursor: pointer;
        white-space: nowrap;
        user-select: none;
        box-shadow: none !important;
        transition: color .15s ease, opacity .15s ease;
        outline: none;
      }
      .agy-pool-pill:hover {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: #ffffff !important;
      }
      .agy-pool-pill:hover .agy-pill-icon {
        color: #ffffff;
      }
      .agy-pool-pill:hover .agy-pill-text {
        color: #ffffff;
      }
      .agy-pool-pill:active {
        transform: translateX(-50%);
        opacity: 0.8;
      }
      .agy-pill-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #8a8f98;
        transition: color .15s ease;
      }
      .agy-pill-text {
        font-size: 12px;
        font-weight: 500;
        color: #d4d4d8;
        transition: color .15s ease;
      }
      .agy-pill-badge {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 0 !important;
        font-weight: 600;
        font-size: 11px;
        color: #c4b5fd;
        line-height: 1;
      }
      .agy-pill-badge[data-state="ok"] {
        color: #4ade80 !important;
        background: transparent !important;
        border: none !important;
      }
      .agy-pill-badge[data-state="warn"] {
        color: #facc15 !important;
        background: transparent !important;
        border: none !important;
      }
      .agy-pool-card {
        border: 1px solid #26262e;
        border-radius: 10px;
        padding: 16px 18px;
        margin: 12px 0 16px 0;
        background: #18181c;
      }
      .agy-pool-metric {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
      }
      .agy-pool-progress-track {
        width: 100%;
        height: 6px;
        background: #22222a;
        border-radius: 9999px;
        overflow: hidden;
        margin: 6px 0 12px 0;
      }
      .agy-pool-progress-fill {
        height: 100%;
        border-radius: 9999px;
        transition: width .3s ease, background .3s ease;
        background: #6366f1;
      }
      .agy-account-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 14px;
        background: #19191d;
        border: 1px solid #272730;
        border-radius: 8px;
        margin-top: 8px;
        gap: 12px;
        transition: border-color .15s ease;
      }
      .agy-account-item:hover {
        border-color: #343440;
      }
      .agy-account-item[data-active="true"] {
        border-color: #6366f1;
        background: #1c1a26;
      }
      .agy-account-avatar {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: #282832;
        border: 1px solid #363644;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        font-size: 13px;
        color: #fafafa;
        flex-shrink: 0;
      }
      .agy-account-item[data-active="true"] .agy-account-avatar {
        background: #6366f1;
        border-color: #818cf8;
        color: #ffffff;
      }
      .agy-badge {
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 4px;
        font-weight: 600;
        letter-spacing: 0.02em;
        text-transform: uppercase;
        line-height: 1.2;
      }
      .agy-badge-active {
        background: #15291d;
        color: #4ade80;
        border: 1px solid #1f5032;
      }
      .agy-badge-standby {
        background: #23232b;
        color: #9d9da8;
        border: 1px solid #33333f;
      }
      .agy-badge-cooldown {
        background: #2c1518;
        color: #f87171;
        border: 1px solid #541c22;
      }
      .agy-toggle-label {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-size: 12.5px;
        color: #d4d4d8;
        margin: 4px 16px 4px 0;
        user-select: none;
      }
      .agy-toggle-label input {
        accent-color: #6366f1;
        cursor: pointer;
      }
      .agy-toast-container {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999999;
        display: flex;
        flex-direction: column;
        gap: 10px;
        pointer-events: none;
      }
      .agy-toast {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 12px;
        background: rgba(20, 20, 25, 0.95);
        backdrop-filter: blur(12px);
        border: 1px solid #363644;
        border-radius: 10px;
        padding: 12px 16px;
        box-shadow: 0 12px 36px rgba(0,0,0,0.55);
        color: #f4f4f5;
        font: 12.5px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        transform: translateY(12px) scale(0.96);
        opacity: 0;
        transition: transform .25s cubic-bezier(0.16, 1, 0.3, 1), opacity .25s ease;
        max-width: 380px;
      }
      .agy-toast.agy-toast-visible {
        transform: translateY(0) scale(1);
        opacity: 1;
      }
      .agy-toast-icon {
        color: #6366f1;
        display: flex;
        align-items: center;
        flex-shrink: 0;
      }
      .agy-toast-body {
        display: flex;
        flex-direction: column;
      }
      .agy-toast-title {
        font-weight: 600;
        font-size: 12px;
        color: #818cf8;
        margin-bottom: 2px;
      }
      .agy-toast-msg {
        color: #e4e4e7;
        font-size: 12px;
      }
    `;
    document.head.append(style);
  }
  function openModal(title: string): { body: HTMLElement; status: HTMLElement; close: () => void } {
    cancelModalOperation?.();
    cancelModalOperation = undefined;
    document.getElementById('agy-modal-overlay')?.remove();
    const previousFocus = document.activeElement as HTMLElement | null;
    const overlay = element('div');
    overlay.id = 'agy-modal-overlay';
    const card = element('div');
    card.id = 'agy-modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'agy-modal-title');
    const header = element('div', 'agy-toolbar');
    const heading = element('h2', '', title);
    heading.id = 'agy-modal-title';
    const close = () => {
      cancelModalOperation?.();
      cancelModalOperation = undefined;
      overlay.remove();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
    header.append(heading, button('Close', close, undefined, false, ICONS.x));
    const body = element('div');
    const status = statusNode();
    card.append(header, body, status);
    overlay.append(card);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) close();
    });
    overlay.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
      if (event.key !== 'Tab') return;
      const controls = Array.from(
        card.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select,textarea,summary'),
      );
      const first = controls[0],
        last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    });
    document.body.append(overlay);
    header.querySelector('button')?.focus();
    return { body, status, close };
  }


  async function openDiagnostics(): Promise<void> {
    closeInsightsPopover?.();
    const modal=openModal('Local diagnostics');
    modal.body.closest<HTMLElement>('#agy-modal-card')!.dataset.agyInsights='true';
    modal.body.closest<HTMLElement>('#agy-modal-overlay')!.dataset.agyInsights='true';
    modal.status.textContent='Checking local services…';
    try {
      const result=await ipcRenderer.invoke('plus:diagnostics');
      requireSuccess(result);
      if(!modal.body.isConnected)return;
      const report=result.report;
      modal.body.append(element('p','agy-insights-note','Local checks only. Account identities, API keys, paths and message content are excluded.'));
      for(const check of report.checks){
        const row=element('div','agy-insights-row');
        const label=element('div');label.append(element('strong','',check.name),element('p','agy-insights-note',check.detail));
        row.append(label,element('span','agy-insights-note',check.status === 'ok' ? 'OK' : check.status === 'warning' ? 'Check' : 'Info'));
        modal.body.append(row);
      }
      modal.body.append(button('Copy report',async()=>{
        await navigator.clipboard.writeText(JSON.stringify(report,null,2));
        modal.status.textContent='Report copied.';
      },modal.status));
      modal.status.textContent=report.healthy ? 'Local checks passed.' : 'Some local checks need attention.';
    }catch(error){modal.status.textContent=error instanceof Error ? error.message : String(error);}
  }

  function openInsights(tab: 'context'|'usage'|'quotas'|'storage'|'continue'|'history' = 'context'): void {
    if (tab === 'context' || tab === 'usage' || tab === 'quotas') { openInsightsPopover(tab); return; }
    closeInsightsPopover?.();
    const modal=openModal(tab === 'storage' ? 'Local storage' : tab === 'history' ? 'Quota history' : 'Continue in a new chat');
    modal.body.closest<HTMLElement>('#agy-modal-card')!.dataset.agyInsights='true';
    modal.body.closest<HTMLElement>('#agy-modal-overlay')!.dataset.agyInsights='true';
    const action = (label: string, callback: () => void | Promise<void>) => button(label, callback, modal.status);
    const tabs=element('div');tabs.id='agy-insights-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Usage views');tabs.hidden=true;
    const pane=element('div','agy-insights-content');pane.setAttribute('role','tabpanel');pane.id='agy-insights-pane';
    modal.body.append(tabs,pane);
    let revision=0;
    const select=async(next:typeof tab)=>{
      tab=next;const current=++revision;
      tabs.querySelectorAll<HTMLButtonElement>('button').forEach(button=>button.setAttribute('aria-selected',String(button.dataset.tab===tab)));
      pane.replaceChildren();pane.append(insightNode('p','Loading…'));
      try{
        if(tab==='context'||tab==='usage'){
          await refreshInsights(true);if(current!==revision||!pane.isConnected)return;pane.replaceChildren();
          if(tab==='context')renderContextDetails(pane);
          else if(insightsData?.success){const s=insightsData.summary;for(const [label,value] of [['Model calls',s.calls],['Fresh input',s.input],['Cached input',s.cached],['Output',s.output],['Thinking · included in output',s.thinking],['Total processed',s.total]] as [string,number][])insightRow(pane,label,tokenNumber(value));
            insightRow(pane,'Prompt cache share',s.cacheRate===null?'Unavailable':`${Math.round(s.cacheRate*100)}%`);
            pane.append(insightNode('p',`Saved local calls · ${chatHistoryRange?`${chatHistoryRange} days`:'all history'}${insightsData.unavailable?` · ${insightsData.unavailable} unreadable databases`:''}${s.approximateDates?' · some dates use file modification time':''}. Token counts measure repeated processing, not subscription cost.`,'agy-insight-note'));
          }else pane.append(insightNode('p',insightsData?.error||'No saved usage yet.'));
          const actions=element('div','agy-toolbar');actions.append(action('Refresh',()=>select(tab)),action('Continue in new chat',()=>select('continue')));pane.append(actions);
        }else if(tab==='quotas'||tab==='history'){
          const [result,status]=await Promise.all([ipcRenderer.invoke('pool:history'),poolAPI.getStatus()]);if(current!==revision||!pane.isConnected)return;pane.replaceChildren();requireSuccess(result);
          for(const account of status.accounts||[]){const rows=result.rows.filter((row:any)=>row.account===account.id);const details=document.createElement('details');details.open=account.isActive;details.append(insightNode('summary',`${account.name||account.label||'Account'}${account.isActive?' · active':''}`));
            if(!rows.length)details.append(insightNode('p','No recorded quotas yet. Refresh Account Pool to start recording.','agy-insight-note'));
            for(const row of rows){insightRow(details,row.label,`${Math.round(row.remaining*100)}% remaining${row.stale?' · stale':''}`);
              const notes=[row.group,`Updated ${new Date(row.at).toLocaleString()}`,row.reset?`Resets ${new Date(row.reset).toLocaleString()}`:'Reset unknown',row.warning?`${row.usedPercent}% used`:null,row.etaMs!==null?`Estimated remaining: ${Math.max(1,Math.round(row.etaMs/60000))} min at recent pace`:null].filter(Boolean);
              details.append(insightNode('p',notes.join(' · '),'agy-insight-note'));
              if(row.history.length>1){const bars=insightNode('div','','agy-context-timeline');bars.setAttribute('role','img');bars.setAttribute('aria-label',`${row.label}: recorded quota history`);for(const point of row.history){const bar=insightNode('span');bar.style.height=`${Math.max(2,point.remaining*100)}%`;bar.title=`${new Date(point.at).toLocaleString()}: ${Math.round(point.remaining*100)}%`;bars.append(bar);}details.append(bars);}
            }pane.append(details);
          }
          pane.append(insightNode('p','History starts when Antigravity+ records a quota refresh. Values older than 15 minutes are marked stale. Forecasts need at least three readings, 30 minutes and a measurable decline.','agy-insight-note'));
          pane.append(action('Refresh quotas',async()=>{setStatus(modal.status,'Refreshing account quotas…');requireSuccess(await poolAPI.refreshQuota());setStatus(modal.status,'');await select('history');}));
        }else if(tab==='storage'){
          const result=requireSuccess(await ipcRenderer.invoke('storage:inspect-space')) as unknown as Awaited<ReturnType<typeof import('./storageInsights').inspectStorage>>;if(current!==revision||!pane.isConnected)return;pane.replaceChildren();
          for(const row of result.rows)insightRow(pane,row.name,`${spaceNumber(row.bytes)} · ${row.count} files`);
          pane.append(insightNode('p',`Cleanup: ${result.candidates} log/crash files older than seven days · ${spaceNumber(result.reclaimable)}.${result.partial?' Scan limit reached; sizes are partial.':''} Conversations, attachments and active web caches are preserved.`,'agy-insight-note'));
          const preview=document.createElement('details');preview.append(insightNode('summary','Preview cleanup files'));
          for(const file of result.preview)preview.append(insightNode('p',`${file.group} / ${file.name} · ${spaceNumber(file.bytes)}`,'agy-insight-note'));
          if(result.candidates>result.preview.length)preview.append(insightNode('p',`…and ${result.candidates-result.preview.length} more old log/crash files.`,'agy-insight-note'));pane.append(preview);
          if(result.candidates){let confirmed=false;const clean=action('Review cleanup',async()=>{
            if(!confirmed){confirmed=true;clean.textContent=`Move ${result.candidates} files to Recycle Bin`;setStatus(modal.status,'Confirm to move the previewed old logs and crash reports to your system trash.');return;}
            const removed=requireSuccess(await ipcRenderer.invoke('storage:clean-space',result.id)) as unknown as Awaited<ReturnType<typeof import('./storageInsights').cleanStorage>>;await select('storage');setStatus(modal.status,`${removed.removed} files moved to trash · ${spaceNumber(removed.bytes)}. ${removed.skipped} changed or unavailable files skipped.`);
          });pane.append(clean);}pane.append(action('Scan again',()=>select('storage')));
        }else{
          pane.replaceChildren();pane.append(insightNode('p','Review the context below before opening a new chat. This includes the last loaded messages; attachments and earlier unloaded history are not copied.'));
          const draft=document.createElement('textarea');draft.setAttribute('aria-label','Context to carry into a new chat');draft.maxLength=32000;
          const messages=[...document.querySelectorAll<HTMLElement>('[data-testid="user-input-step"] [data-quotable],[data-testid="planner-response-text"]')].filter(node=>!node.closest('[data-agy-replaced-turn]')).slice(-10).map(node=>`${node.closest('[data-testid="user-input-step"]')?'User':'Assistant'}:\n${node.textContent?.replace(MESSAGE_REVISION_TOKEN,'').trim().slice(0,4000)||''}`);
          draft.value=`Continue the task from the following conversation context. Check the actual project files before making changes.\nSource conversation: ${nativeControlState?.conversationId||'unknown'}\n\n${messages.join('\n\n')}`.slice(0,24000);
          pane.append(draft,action('Open new chat with this draft',async()=>{
            if(nativeControlState?.running)throw new Error('Wait for the current response to finish.');
            const editor=document.querySelector<HTMLElement>('[data-testid="agent-input-box"] [contenteditable="true"]');
            if(editor?.textContent?.trim())throw new Error('Your composer contains a draft. Save or clear it before continuing.');
            if(!draft.value.trim())throw new Error('Add some context first.');
            const fresh=document.querySelector<HTMLButtonElement>('[data-testid="new-conversation-button"]');if(!fresh)throw new Error('Native New Chat action is unavailable.');
            fresh.click();
            for(let n=0;n<40;n++){await new Promise(resolve=>setTimeout(resolve,100));if(!/^\/c\//.test(location.pathname)&&!nativeControlState?.conversationId)break;}
            if(/^\/c\//.test(location.pathname)||nativeControlState?.conversationId)throw new Error('New chat did not open. Your context remains in this window.');
            const inserted=await webFrame.executeJavaScript(`(()=>{const e=document.querySelector('[data-testid="agent-input-box"] [contenteditable="true"]');if(!e||e.textContent.trim())return false;e.focus();return document.execCommand('insertText',false,${JSON.stringify(draft.value)});})()`,true);
            if(!inserted)throw new Error('The native editor did not accept the draft. Your context remains here.');
            modal.close();
          }));
        }
      }catch(error){if(current!==revision||!pane.isConnected)return;pane.replaceChildren(insightNode('p',error instanceof Error?error.message:String(error)));pane.append(action('Retry',()=>select(tab)));}
    };
    for(const [key,label] of [['context','Context'],['usage','Usage'],['quotas','Quota history'],['storage','Storage'],['continue','Continue']] as const){const control=action(label,()=>select(key));control.dataset.tab=key;control.setAttribute('role','tab');control.setAttribute('aria-controls','agy-insights-pane');tabs.append(control);}
    void select(tab);
  }
  openInsightsFn=openInsights;

  function createGoogleAccountPanel(
    parent: HTMLElement,
    initialAccounts: GoogleAccountEntry[],
    modelName?: string,
  ): () => GoogleAccountEntry[] {
    let accounts = initialAccounts.map((account) => ({ ...account }));
    const locallyEdited = new Set<string>();
    const panel = element('details');
    panel.open = true;
    panel.append(element('summary', '', 'Google accounts'));
    panel.append(
      element(
        'p',
        'agy-muted',
        'Add accounts you own using your Desktop OAuth client or a credential file. Save the model to retain changes. Existing secrets stay masked.',
      ),
    );
    const list = element('div');
    list.id = 'agy-google-accounts-list';
    const editor = element('div');
    const status = statusNode();
    const randomId = () => `account-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const addAccount = (account: GoogleAccountEntry) => {
      if (!account.id || (!account.refreshToken && !account.accessToken))
        throw new Error('An account needs an ID and a refresh token or access token.');
      if (account.refreshToken && !account.clientId)
        throw new Error('An OAuth client ID is required with a refresh token.');
      const index = accounts.findIndex((value) => value.id === account.id);
      if (index < 0) {
        if (accounts.length >= 50) throw new Error('A model can contain at most 50 Google accounts.');
        accounts.push(account);
      } else accounts[index] = account;
      locallyEdited.add(account.id);
      renderAccounts();
    };
    function editAccount(account?: GoogleAccountEntry): void {
      editor.replaceChildren();
      editor.append(element('h3', '', account ? 'Edit account' : 'Add account credentials'));
      const accountGrid = element('div', 'agy-grid');
      const id = field(accountGrid, 'Account ID', 'agy-account-id', account?.id || randomId());
      const label = field(accountGrid, 'Label', 'agy-account-label', account?.label || '');
      const clientId = field(accountGrid, 'Desktop OAuth client ID', 'agy-account-client-id', account?.clientId || '');
      const clientSecret = field(
        accountGrid,
        'OAuth client secret (if required)',
        'agy-account-client-secret',
        account?.clientSecret || '',
        'password',
      );
      const refresh = field(
        accountGrid,
        'Refresh token',
        'agy-account-refresh-token',
        account?.refreshToken || '',
        'password',
      );
      const access = field(
        accountGrid,
        'Access token (optional with refresh token)',
        'agy-account-access-token',
        account?.accessToken || '',
        'password',
      );
      const expires = field(
        accountGrid,
        'Access token expiry (Unix milliseconds)',
        'agy-account-expires-at',
        account?.expiresAt != null ? String(account.expiresAt) : '',
        'number',
      );
      const project = field(accountGrid, 'Cloud project (optional)', 'agy-account-project', account?.project || '');
      editor.append(accountGrid);
      const actions = element('div', 'agy-actions');
      actions.append(
        button(
          'Apply account',
          () => {
            const accountId = id.value.trim();
            if (account && accountId !== account.id && accounts.some((value) => value.id === accountId))
              throw new Error('That account ID already exists.');
            const updated: GoogleAccountEntry = {
              id: accountId,
              label: label.value.trim(),
              clientId: clientId.value.trim(),
              clientSecret: clientSecret.value.trim(),
              refreshToken: refresh.value.trim(),
              accessToken: access.value.trim(),
              expiresAt: readNumber(expires, 'Token expiry', 1),
              project: project.value.trim(),
              enabled: account?.enabled !== false,
            };
            // IDs bind masked secrets to their stored record, so changing an existing ID requires fresh credentials.
            if (
              account &&
              accountId !== account.id &&
              [updated.refreshToken, updated.accessToken, updated.clientSecret].some((value) => value?.includes('***'))
            )
              throw new Error('Keep the account ID unchanged when using masked credentials.');
            addAccount(updated);
            if (account && accountId !== account.id) accounts = accounts.filter((value) => value.id !== account.id);
            editor.replaceChildren();
            renderAccounts();
            setStatus(status, 'Account updated. Save the model to keep these changes.');
          },
          status,
        ),
        button('Cancel account edit', () => editor.replaceChildren(), status),
      );
      editor.append(actions);
    }
    function renderAccounts(): void {
      list.replaceChildren();
      if (!accounts.length) list.append(element('p', 'agy-muted', 'No Google accounts configured.'));
      for (const account of accounts) {
        const row = element('div', 'agy-row');
        const info = element('div', 'agy-row-info');
        info.append(
          element('strong', '', account.label || account.id),
          element(
            'div',
            'agy-muted',
            `${account.id} · ${account.enabled === false ? 'Disabled' : 'Enabled'}${account.project ? ` · ${account.project}` : ''}`,
          ),
        );
        const actions = element('div', 'agy-actions');
        actions.append(
          button('Edit account', () => editAccount(account), status),
          button(
            account.enabled === false ? 'Enable account' : 'Disable account',
            () => {
              account.enabled = account.enabled === false;
              renderAccounts();
            },
            status,
          ),
          button(
            'Test account',
            async () => {
              setStatus(status, 'Checking account access and quota…');
              const result = await ipcRenderer.invoke(
                'storage:google-test-account',
                modelName && !locallyEdited.has(account.id)
                  ? { modelName, accountId: account.id }
                  : { account, ...(modelName ? { modelName } : {}) },
              );
              requireSuccess(result);
              setStatus(
                status,
                result.message ||
                  (result.quota
                    ? `Account verified. Quota: ${JSON.stringify(result.quota)}`
                    : 'Account verified. Generation was not tested.'),
              );
            },
            status,
          ),
          button(
            'Remove account',
            () => {
              accounts = accounts.filter((value) => value.id !== account.id);
              locallyEdited.delete(account.id);
              renderAccounts();
            },
            status,
          ),
        );
        row.append(info, actions);
        list.append(row);
      }
    }
    const actions = element('div', 'agy-actions');
    actions.append(
      button('Add account', () => editAccount(), status),
      button(
        'Pool status',
        async () => {
          const result = await ipcRenderer.invoke('storage:google-pool-status');
          if (result?.success === false) requireSuccess(result);
          setStatus(status, JSON.stringify(result, null, 2));
        },
        status,
      ),
    );
    const login = element('details');
    login.append(element('summary', '', 'Sign in with your OAuth client'));
    login.append(
      element(
        'p',
        'agy-muted',
        'Enter a Desktop OAuth client from your Google Cloud project. The browser opens only when you choose Sign in. Your project and account must be eligible for Cloud Code.',
      ),
    );
    const loginLabel = field(login, 'Account label', 'agy-google-login-label');
    const loginClient = field(login, 'Desktop OAuth client ID', 'agy-google-login-client-id');
    const loginSecret = field(
      login,
      'OAuth client secret (if required)',
      'agy-google-login-client-secret',
      '',
      'password',
    );
    const loginActions = element('div', 'agy-actions');
    loginActions.append(
      button(
        'Sign in with Google',
        async () => {
          if (!loginClient.value.trim()) throw new Error('Enter your Desktop OAuth client ID.');
          const cancel = () => {
            void ipcRenderer.invoke('storage:google-login-cancel').catch(() => {});
          };
          cancelModalOperation = cancel;
          setStatus(status, 'Complete consent in your browser. This login expires after two minutes.');
          try {
            const result = await ipcRenderer.invoke('storage:google-login', {
              clientId: loginClient.value.trim(),
              clientSecret: loginSecret.value.trim() || undefined,
              label: loginLabel.value.trim() || undefined,
            });
            requireSuccess(result);
            if (!panel.isConnected) return;
            if (!result.account) throw new Error('Google login did not return an account.');
            addAccount(result.account as GoogleAccountEntry);
            loginSecret.value = '';
            setStatus(
              status,
              'Account authorized. Save the model within 10 minutes to retain it; otherwise sign in again.',
            );
          } finally {
            if (cancelModalOperation === cancel) cancelModalOperation = undefined;
          }
        },
        status,
      ),
      button(
        'Cancel Google login',
        async () => {
          requireSuccess(await ipcRenderer.invoke('storage:google-login-cancel'));
          cancelModalOperation = undefined;
          setStatus(status, 'Google login cancelled.');
        },
        status,
      ),
    );
    login.append(loginActions);
    const importer = element('details');
    importer.append(element('summary', '', 'Import account credentials'));
    importer.append(
      element(
        'p',
        'agy-muted',
        'Import your own authorized_user JSON, an account object, or an accounts array. Importing does not open a browser or make network requests.',
      ),
    );
    const accountJson = jsonField(importer, 'Account JSON', 'agy-google-account-json', undefined);
    const file = field(importer, 'Credential JSON file', 'agy-google-account-file', '', 'file');
    file.accept = '.json,application/json';
    file.addEventListener('change', async () => {
      try {
        const selected = file.files?.[0];
        if (!selected) return;
        if (selected.size > 512 * 1024) throw new Error('Account files must be smaller than 512 KB.');
        accountJson.value = await selected.text();
      } catch (error) {
        setStatus(status, String(error), true);
      }
    });
    importer.append(
      button(
        'Import accounts',
        () => {
          let data: unknown;
          try {
            data = JSON.parse(accountJson.value);
          } catch {
            throw new Error('Account credentials must be valid JSON.');
          }
          const root = data as { accounts?: unknown[]; googleAccounts?: unknown[] };
          const values = Array.isArray(data) ? data : root?.accounts || root?.googleAccounts || [data];
          if (!Array.isArray(values) || !values.length || values.length + accounts.length > 50)
            throw new Error('Import between 1 and 50 accounts.');
          const incoming = values.map((value) => {
            if (!value || typeof value !== 'object' || Array.isArray(value))
              throw new Error('Each account must be a JSON object.');
            const entry = value as Record<string, unknown>;
            const text = (key: string, alternate = key): string => String(entry[key] || entry[alternate] || '');
            const account: GoogleAccountEntry = {
              id: text('id') || randomId(),
              label: text('label', 'accountEmail') || 'Imported account',
              refreshToken: text('refreshToken', 'refresh_token'),
              accessToken: text('accessToken', 'access_token'),
              clientId: text('clientId', 'client_id'),
              clientSecret: text('clientSecret', 'client_secret'),
              project: text('project', 'quota_project_id'),
              enabled: entry.enabled !== false,
              ...(entry.expiresAt != null ? { expiresAt: Number(entry.expiresAt) } : {}),
            };
            if (!account.refreshToken && !account.accessToken)
              throw new Error('An imported account must contain a refresh token or access token.');
            if (account.refreshToken && !account.clientId)
              throw new Error('An imported refresh token requires its OAuth client ID.');
            return account;
          });
          for (const account of incoming) addAccount(account);
          accountJson.value = '';
          file.value = '';
          setStatus(status, `Imported ${incoming.length} accounts. Save the model to encrypt and retain them.`);
        },
        status,
      ),
    );
    panel.append(list, actions, editor, login, importer, status);
    parent.append(panel);
    renderAccounts();
    return () => accounts.map((account) => ({ ...account }));
  }
  function findRefreshButton(): HTMLButtonElement | null {
    return (
      Array.from(document.querySelectorAll('button')).find(
        (node) =>
          !node.closest('#agy-custom-models-section') &&
          (node.textContent?.trim() === 'Refresh' ||
            /refresh quota/i.test(`${node.getAttribute('aria-label') || ''} ${node.title || ''}`)),
      ) || null
    );
  }
  async function modelsChanged(): Promise<void> {
    customModelsCache.ts = 0;
    await renderCustomModelsList();
    if (activeGeneralRefresh) {
      try {
        await activeGeneralRefresh();
      } catch {
        /* ignore */
      }
    }
    findRefreshButton()?.click();
  }
  function uniqueName(base: string): string {
    let name = base,
      index = 2;
    while (modelList.some((model) => model.name === name)) name = `${base}-${index++}`;
    return name;
  }
  async function renderCustomModelsList(): Promise<void> {
    const target = document.getElementById('agy-custom-models-content');
    if (!target) return;
    const version = ++renderVersion;
    try {
      const models = await storageAPI.getCustomModels();
      if (version !== renderVersion || !target.isConnected) return;
      modelList = models;
      target.replaceChildren();
      const groups = new Map<string, CustomModelEntry[]>();
      for (const model of models) {
        if (
          searchTerm &&
          !`${model.displayName} ${model.name} ${model.externalModelName} ${model.provider}`
            .toLowerCase()
            .includes(searchTerm)
        )
          continue;
        const key = `${model.provider}\n${model.apiUrl}`;
        groups.set(key, [...(groups.get(key) || []), model]);
      }
      if (!groups.size)
        target.append(
          element(
            'p',
            'agy-muted',
            models.length
              ? 'No models match this search.'
              : 'Add a provider model, discover a local server, or import a configuration to get started.',
          ),
        );
      for (const models of groups.values()) {
        const first = models[0];
        const group = element('section', 'agy-group');
        const header = element('div', 'agy-group-heading');
        const heading = element('div');
        heading.append(
          element(
            'h3',
            '',
            `${first.provider} · ${models.filter((model) => model.enabled !== false).length}/${models.length} enabled`,
          ),
          element('div', 'agy-muted', first.apiUrl),
        );
        const groupStatus = statusNode();
        const actions = element('div', 'agy-actions');
        actions.append(button('Discover models', () => openModelModal(first, 'discover'), groupStatus));
        const allEnabled = models.every((model) => model.enabled !== false);
        actions.append(
          button(
            allEnabled ? 'Disable group' : 'Enable group',
            async () => {
              for (const model of models)
                requireSuccess(await storageAPI.saveCustomModel({ ...model, enabled: !allEnabled }));
              await modelsChanged();
            },
            groupStatus,
          ),
        );
        header.append(heading, actions);
        group.append(header, groupStatus);
        for (const model of models) {
          const row = element('div', 'agy-row');
          row.dataset.enabled = String(model.enabled !== false);
          const info = element('div', 'agy-row-info');
          info.append(
            element('strong', '', model.displayName || model.name),
            element('div', 'agy-muted', model.externalModelName),
          );
          const rowStatus = statusNode();
          info.append(rowStatus);
          const actions = element('div', 'agy-actions');
          actions.append(
            button(
              model.enabled === false ? 'Enable' : 'Disable',
              async () => {
                requireSuccess(await storageAPI.saveCustomModel({ ...model, enabled: model.enabled === false }));
                await modelsChanged();
              },
              rowStatus,
            ),
            button(
              'Test',
              async () => {
                setStatus(rowStatus, 'Testing…');
                const result = requireSuccess(await storageAPI.testModelConnection(model));
                setStatus(rowStatus, result.message || 'Connection successful.');
              },
              rowStatus,
            ),
            button('Edit', () => openModelModal(model, 'edit'), rowStatus),
            button('Duplicate', () => openModelModal(model, 'duplicate'), rowStatus),
            button(
              'Delete',
              async () => {
                if (!window.confirm(`Delete “${model.displayName || model.name}”?`)) return;
                requireSuccess(await storageAPI.deleteCustomModel(model.name));
                await modelsChanged();
              },
              rowStatus,
            ),
          );
          row.append(info, actions);
          group.append(row);
        }
        target.append(group);
      }
    } catch (error) {
      setStatus(target, error instanceof Error ? error.message : 'Could not load custom models.', true);
    }
  }

  async function openModelModal(
    existing?: CustomModelEntry,
    mode: 'edit' | 'duplicate' | 'discover' = 'edit',
  ): Promise<void> {
    const { body, status, close } = openModal(
      mode === 'duplicate'
        ? 'Duplicate model'
        : mode === 'discover'
          ? 'Discover provider models'
          : existing
            ? 'Edit model'
            : 'Add custom model',
    );
    try {
      const presets = await storageAPI.getPresets();
      if (!body.isConnected) return;
      const providers = [...presets];
      if (existing && !providers.some((preset) => preset.id === existing.provider))
        providers.push({
          id: existing.provider,
          label: existing.provider,
          defaultUrl: existing.apiUrl,
          apiFormat: existing.apiFormat || 'openai',
          keyRequired: false,
        });
      if (!providers.length) throw new Error('Provider presets are unavailable. Close this dialog and try again.');
      const provider = selectField(
        body,
        'Provider',
        'agy-provider',
        providers.map((preset) => [preset.id, preset.label]),
        existing?.provider || providers[0].id,
      );
      const preset = () => providers.find((value) => value.id === provider.value) || providers[0];
      const apiUrl = field(body, 'API URL', 'agy-api-url', existing?.apiUrl || preset().defaultUrl, 'url');
      const apiKey = field(
        body,
        'API key',
        'agy-api-key',
        existing?.apiKey === 'none' ? '' : existing?.apiKey || '',
        'password',
      );
      apiKey.placeholder = preset().keyRequired ? 'Enter provider API key' : 'Optional for local servers';
      const apiFormat = selectField(
        body,
        'API format',
        'agy-api-format',
        [
          ['openai', 'OpenAI compatible'],
          ['anthropic', 'Anthropic Messages'],
          ['google', 'Google Gemini'],
        ],
        existing?.apiFormat || preset().apiFormat,
      );
      const grid = element('div', 'agy-grid');
      const modelId = field(
        grid,
        'Provider model ID',
        'agy-model-id',
        mode === 'discover' ? '' : existing?.externalModelName || '',
      );
      const displayName = field(
        grid,
        'Display name',
        'agy-display-name',
        mode === 'duplicate'
          ? `${existing?.displayName || existing?.externalModelName || ''} copy`
          : mode === 'discover'
            ? ''
            : existing?.displayName || '',
      );
      body.append(grid);
      const name = field(
        body,
        'Configuration name (unique)',
        'agy-model-name',
        mode === 'duplicate' ? uniqueName(`${existing?.name}-copy`) : mode === 'discover' ? '' : existing?.name || '',
      );
      name.placeholder = 'Generated from provider and model ID when left blank';
      const description = field(body, 'Description', 'agy-description', String(existing?.description || ''));
      const googleConfig = element('div');
      googleConfig.id = 'agy-google-account-config';
      const googleProject = field(
        googleConfig,
        'Default Cloud Code project (optional)',
        'agy-google-project',
        String(existing?.googleProject || ''),
      );
      const initialPool = existing?.googlePool as
        | { strategy?: string; maxConcurrency?: number; cooldownMs?: number }
        | undefined;
      const poolGrid = element('div', 'agy-grid');
      const poolStrategy = selectField(
        poolGrid,
        'Account selection',
        'agy-google-pool-strategy',
        [
          ['round-robin', 'Round robin'],
          ['least-loaded', 'Least loaded'],
          ['quota', 'Remaining quota'],
        ],
        initialPool?.strategy || 'least-loaded',
      );
      const poolConcurrency = field(
        poolGrid,
        'Maximum requests per account',
        'agy-google-pool-concurrency',
        String(initialPool?.maxConcurrency || 2),
        'number',
      );
      const poolCooldown = field(
        poolGrid,
        'Account cooldown (milliseconds)',
        'agy-google-pool-cooldown',
        String(initialPool?.cooldownMs || 60000),
        'number',
      );
      googleConfig.append(poolGrid);
      const readAccounts = createGoogleAccountPanel(
        googleConfig,
        Array.isArray(existing?.googleAccounts) ? (existing.googleAccounts as GoogleAccountEntry[]) : [],
        existing?.name,
      );
      const updateGoogleVisibility = () => {
        const isGoogle = provider.value === 'google-cloudcode';
        googleConfig.hidden = !isGoogle;
        apiKey.closest('label')!.hidden = isGoogle;
        apiFormat.closest('label')!.hidden = isGoogle;
      };
      updateGoogleVisibility();
      body.append(googleConfig);
      const advanced = element('details');
      advanced.append(element('summary', '', 'Advanced settings'));
      const advancedGrid = element('div', 'agy-grid');
      const effort = selectField(
        advancedGrid,
        'Reasoning effort',
        'agy-reasoning-effort',
        ['', 'none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'].map((value) => [
          value,
          value || 'Provider default',
        ]),
        String(existing?.reasoningEffort || ''),
      );
      const thinking = field(
        advancedGrid,
        'Thinking budget (tokens)',
        'agy-thinking-budget',
        existing?.thinkingBudget != null ? String(existing.thinkingBudget) : '',
        'number',
      );
      const maxOutput = field(
        advancedGrid,
        'Maximum output tokens',
        'agy-max-output',
        existing?.maxOutputTokens != null ? String(existing.maxOutputTokens) : '',
        'number',
      );
      const context = field(
        advancedGrid,
        'Context window (tokens)',
        'agy-context-window',
        existing?.contextWindow != null ? String(existing.contextWindow) : '',
        'number',
      );
      const timeout = field(
        advancedGrid,
        'Request timeout (milliseconds)',
        'agy-timeout',
        existing?.timeout != null ? String(existing.timeout) : '',
        'number',
      );
      const retries = field(
        advancedGrid,
        'Maximum retries (0–5)',
        'agy-max-retries',
        existing?.maxRetries != null ? String(existing.maxRetries) : '',
        'number',
      );
      retries.max = '5';
      const vision = selectField(
        advancedGrid,
        'Image input',
        'agy-vision',
        [
          ['', 'Auto detect'],
          ['true', 'Supported'],
          ['false', 'Unsupported'],
        ],
        existing?.supportsVision == null ? '' : String(existing.supportsVision),
      );
      const rawUrl = selectField(
        advancedGrid,
        'Endpoint path',
        'agy-raw-url',
        [
          ['false', 'Normalize for provider'],
          ['true', 'Use exactly as entered'],
        ],
        String(existing?.rawUrl === true),
      );
      const tls = selectField(
        advancedGrid,
        'TLS certificates',
        'agy-tls',
        [
          ['false', 'Verify certificates'],
          ['true', 'Allow self-signed certificates'],
        ],
        String(existing?.allowUnauthorized === true),
      );
      const enabled = selectField(
        advancedGrid,
        'Model state',
        'agy-enabled',
        [
          ['true', 'Enabled'],
          ['false', 'Disabled'],
        ],
        String(existing?.enabled !== false),
      );
      advanced.append(advancedGrid);
      const fallbacks = field(
        advanced,
        'Fallback model configuration names (comma separated)',
        'agy-fallback-models',
        Array.isArray(existing?.fallbackModels) ? existing.fallbackModels.join(', ') : '',
      );
      const headers = jsonField(advanced, 'Custom headers (JSON)', 'agy-custom-headers', existing?.customHeaders);
      const extraBody = jsonField(advanced, 'Additional request fields (JSON)', 'agy-extra-body', existing?.extraBody);
      const breaker = existing?.circuitBreaker as
        | { enabled?: boolean; failureThreshold?: number; cooldownMs?: number }
        | undefined;
      const breakerGrid = element('div', 'agy-grid');
      const breakerEnabled = selectField(
        breakerGrid,
        'Circuit breaker',
        'agy-breaker-enabled',
        [
          ['', 'Default'],
          ['true', 'Enabled'],
          ['false', 'Disabled'],
        ],
        breaker?.enabled == null ? '' : String(breaker.enabled),
      );
      const breakerThreshold = field(
        breakerGrid,
        'Failures before cooldown',
        'agy-breaker-threshold',
        breaker?.failureThreshold != null ? String(breaker.failureThreshold) : '',
        'number',
      );
      const breakerCooldown = field(
        breakerGrid,
        'Cooldown (milliseconds)',
        'agy-breaker-cooldown',
        breaker?.cooldownMs != null ? String(breaker.cooldownMs) : '',
        'number',
      );
      advanced.append(breakerGrid);
      body.append(advanced);
      const discovery = element('div', 'agy-discovery');
      const discoveryFilter = element('div');
      discoveryFilter.hidden = true;
      const discoverySearch = field(discoveryFilter, 'Search provider models', 'agy-discovery-search', '', 'search');
      discoverySearch.placeholder = 'Filter by model name or ID';
      discoverySearch.addEventListener('input', () => showChoices());
      let choices: ModelChoice[] = [];
      const selected = new Set<string>();
      function connection(): Partial<CustomModelEntry> {
        return {
          provider: provider.value,
          apiUrl: validUrl(apiUrl.value),
          apiKey: apiKey.value.trim() || 'none',
          apiFormat: apiFormat.value,
          name: existing?.name,
          allowUnauthorized: tls.value === 'true',
          externalModelName: modelId.value.trim(),
          customHeaders: readJson(headers, 'Custom headers'),
          rawUrl: rawUrl.value === 'true',
          ...(provider.value === 'google-cloudcode'
            ? {
                googleAccounts: readAccounts(),
                googleProject: googleProject.value.trim(),
                googlePool: {
                  strategy: poolStrategy.value,
                  maxConcurrency: readNumber(poolConcurrency, 'Account concurrency', 1),
                  cooldownMs: readNumber(poolCooldown, 'Account cooldown', 1),
                },
              }
            : {}),
        };
      }
      function modelConfig(id: string, title: string, localName?: string): CustomModelEntry {
        if (!id.trim() || /\s/.test(id.trim())) throw new Error('Enter a model ID without spaces.');
        if (preset().keyRequired && !apiKey.value.trim()) throw new Error('Enter an API key for this provider.');
        if (provider.value === 'google-cloudcode' && !readAccounts().some((account) => account.enabled !== false))
          throw new Error('Add and enable at least one Google account.');
        const maxRetries = readNumber(retries, 'Maximum retries');
        if (maxRetries != null && maxRetries > 5) throw new Error('Maximum retries cannot exceed 5.');
        const customHeaders = readJson(headers, 'Custom headers');
        if (customHeaders && Object.values(customHeaders).some((value) => typeof value !== 'string'))
          throw new Error('Custom header values must be strings.');
        return {
          ...(mode === 'edit' && existing ? existing : {}),
          ...connection(),
          name: localName || name.value.trim() || uniqueName(`models/${provider.value}/${id}`),
          provider: provider.value,
          apiUrl: apiUrl.value.trim(),
          apiKey: apiKey.value.trim() || 'none',
          externalModelName: id.trim(),
          displayName: title || id.trim(),
          description: description.value.trim(),
          enabled: enabled.value === 'true',
          apiFormat: apiFormat.value,
          googleAccounts: provider.value === 'google-cloudcode' ? readAccounts() : undefined,
          googleProject: provider.value === 'google-cloudcode' ? googleProject.value.trim() || undefined : undefined,
          googlePool:
            provider.value === 'google-cloudcode'
              ? {
                  strategy: poolStrategy.value,
                  maxConcurrency: readNumber(poolConcurrency, 'Account concurrency', 1),
                  cooldownMs: readNumber(poolCooldown, 'Account cooldown', 1),
                }
              : undefined,
          reasoningEffort: effort.value || undefined,
          thinkingBudget: readNumber(thinking, 'Thinking budget'),
          maxOutputTokens: readNumber(maxOutput, 'Maximum output tokens', 1),
          contextWindow: readNumber(context, 'Context window', 1),
          timeout: readNumber(timeout, 'Timeout', 1),
          maxRetries,
          fallbackModels: fallbacks.value
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean),
          customHeaders,
          extraBody: readJson(extraBody, 'Additional request fields'),
          supportsVision: vision.value === '' ? undefined : vision.value === 'true',
          rawUrl: rawUrl.value === 'true',
          allowUnauthorized: tls.value === 'true',
          circuitBreaker:
            breakerEnabled.value || breakerThreshold.value || breakerCooldown.value
              ? {
                  enabled: breakerEnabled.value !== 'false',
                  failureThreshold: readNumber(breakerThreshold, 'Failure threshold', 1),
                  cooldownMs: readNumber(breakerCooldown, 'Cooldown', 1),
                }
              : undefined,
          ...(existing?.name && mode === 'edit'
            ? { originalName: existing.name }
            : existing?.name
              ? { copyFrom: existing.name }
              : {}),
        };
      }
      function showChoices(): void {
        discovery.replaceChildren();
        discoveryFilter.hidden = !choices.length;
        if (!choices.length) return;
        const query = discoverySearch.value.trim().toLowerCase();
        const visible = choices.filter((model) =>
          `${model.displayName || ''} ${model.id}`.toLowerCase().includes(query),
        );
        const toolbar = element('div', 'agy-actions');
        const count = element(
          'span',
          'agy-muted',
          `${visible.length} of ${choices.length} models · ${selected.size} selected`,
        );
        toolbar.append(
          count,
          button(
            query ? 'Select filtered' : 'Select all',
            () => {
              for (const model of visible) selected.add(model.id);
              showChoices();
            },
            status,
          ),
          button(
            'Clear selection',
            () => {
              selected.clear();
              showChoices();
            },
            status,
          ),
        );
        discovery.append(toolbar);
        if (!visible.length) discovery.append(element('p', 'agy-muted', 'No provider models match this search.'));
        for (const model of visible) {
          const label = element('label', 'agy-choice');
          const checkbox = element('input');
          checkbox.type = 'checkbox';
          checkbox.checked = selected.has(model.id);
          checkbox.addEventListener('change', () => {
            if (checkbox.checked) selected.add(model.id);
            else selected.delete(model.id);
            count.textContent = `${visible.length} of ${choices.length} models · ${selected.size} selected`;
          });
          label.append(
            checkbox,
            element(
              'span',
              '',
              model.displayName && model.displayName !== model.id ? `${model.displayName} · ${model.id}` : model.id,
            ),
          );
          discovery.append(label);
        }
      }
      const actions = element('div', 'agy-actions');
      actions.append(
        button(
          'Test connection',
          async () => {
            setStatus(status, 'Testing…');
            const result = requireSuccess(await storageAPI.testModelConnection(connection()));
            setStatus(status, result.message || 'Connection successful.');
          },
          status,
        ),
        button(
          'Fetch provider models',
          async () => {
            setStatus(status, 'Fetching models…');
            const result = await storageAPI.discoverModels(connection());
            requireSuccess(result);
            choices = result.models || [];
            discoverySearch.value = '';
            selected.clear();
            showChoices();
            setStatus(
              status,
              choices.length
                ? 'Select models below, then choose Add selected.'
                : 'This provider returned no models. You can enter a model ID manually.',
            );
          },
          status,
        ),
        button(
          'Save model',
          async () => {
            requireSuccess(await storageAPI.saveCustomModel(modelConfig(modelId.value, displayName.value.trim())));
            await modelsChanged();
            close();
          },
          status,
          true,
        ),
      );
      body.append(actions, discoveryFilter, discovery);
      body.append(
        button(
          'Add selected',
          async () => {
            if (!selected.size) throw new Error('Select at least one model from the fetched list.');
            let saved = 0;
            for (const choice of choices.filter((model) => selected.has(model.id))) {
              const prior = modelList.find(
                (model) =>
                  model.provider === provider.value &&
                  model.apiUrl === apiUrl.value.trim() &&
                  model.externalModelName === choice.id,
              );
              const config = modelConfig(
                choice.id,
                choice.displayName || choice.id,
                prior?.name || uniqueName(`models/${provider.value}/${choice.id}`),
              );
              // Prefer explicit form overrides; otherwise retain the catalog's advertised limits/capabilities.
              for (const key of ['contextWindow', 'maxOutputTokens', 'supportsVision', 'supportsThinking'] as const) {
                if (config[key] === undefined && choice[key] !== undefined) config[key] = choice[key];
              }
              if (
                typeof config.contextWindow === 'number' &&
                typeof config.maxOutputTokens === 'number' &&
                config.maxOutputTokens >= config.contextWindow &&
                !maxOutput.value.trim()
              ) {
                config.maxOutputTokens = config.contextWindow > 1 ? config.contextWindow - 1 : undefined;
              }
              delete config.originalName;
              if (prior) config.originalName = prior.name;
              else if (existing?.name) config.copyFrom = existing.name;
              requireSuccess(await storageAPI.saveCustomModel(config));
              saved++;
            }
            await modelsChanged();
            setStatus(status, `Saved ${saved} models.`);
          },
          status,
        ),
      );
      provider.addEventListener('change', () => {
        apiUrl.value = preset().defaultUrl;
        apiFormat.value = preset().apiFormat;
        apiKey.value = '';
        choices = [];
        selected.clear();
        discoverySearch.value = '';
        showChoices();
        updateGoogleVisibility();
      });
    } catch (error) {
      setStatus(status, error instanceof Error ? error.message : 'Could not open model settings.', true);
    }
  }

  async function openImportExport(kind: 'import' | 'export'): Promise<void> {
    const { body, status } = openModal(kind === 'export' ? 'Export models' : 'Import models');
    body.append(
      element(
        'p',
        'agy-muted',
        kind === 'export'
          ? 'Credentials are removed from this export. Add API keys on the destination device.'
          : 'Paste a model configuration as JSON or an exported base64 string. Existing configurations are merged by name.',
      ),
    );
    const input = jsonField(body, 'Configuration', 'agy-config-json', undefined);
    input.rows = 14;
    if (kind === 'export') {
      input.readOnly = true;
      try {
        input.value = JSON.stringify(await ipcRenderer.invoke('storage:export-custom-models'), null, 2);
      } catch (error) {
        setStatus(status, String(error), true);
      }
      const actions = element('div', 'agy-actions');
      actions.append(
        button(
          'Select all',
          () => {
            input.focus();
            input.select();
          },
          status,
        ),
        button(
          'Copy JSON',
          async () => {
            await navigator.clipboard.writeText(input.value);
            setStatus(status, 'Configuration copied.');
          },
          status,
        ),
      );
      body.append(actions);
    } else {
      const file = field(body, 'Or choose a JSON file', 'agy-import-file', '', 'file');
      file.accept = '.json,application/json';
      file.addEventListener('change', async () => {
        try {
          const selected = file.files?.[0];
          if (!selected) return;
          if (selected.size > 2 * 1024 * 1024) throw new Error('Configuration files must be smaller than 2 MB.');
          input.value = await selected.text();
        } catch (error) {
          setStatus(status, String(error), true);
        }
      });
      body.append(
        button(
          'Import configuration',
          async () => {
            if (!input.value.trim()) throw new Error('Paste a configuration or choose a file first.');
            const result = requireSuccess(await ipcRenderer.invoke('storage:import-custom-models', input.value.trim()));
            await modelsChanged();
            setStatus(status, `Imported ${result.count ?? 0} models. Add any missing API keys before use.`);
          },
          status,
          true,
        ),
      );
    }
  }
  async function discoverLocal(): Promise<void> {
    const { body, status } = openModal('Local model servers');
    setStatus(status, 'Checking Ollama, LM Studio and llama.cpp on this computer…');
    try {
      const result = (await ipcRenderer.invoke('storage:discover-local')) as ActionResult & {
        servers?: { provider: string; apiUrl: string; models: ModelChoice[] }[];
      };
      requireSuccess(result);
      if (!body.isConnected) return;
      setStatus(
        status,
        result.servers?.length
          ? 'Choose a server to configure its models.'
          : 'No local model servers were found. Start a server or add its URL manually.',
      );
      for (const server of result.servers || []) {
        const row = element('div', 'agy-row');
        row.append(
          element('span', '', `${server.provider} · ${server.models.length} models`),
          element('div', 'agy-muted', server.apiUrl),
          button(
            'Configure',
            () =>
              openModelModal(
                { name: '', provider: server.provider, apiUrl: server.apiUrl, apiKey: 'none', externalModelName: '' },
                'discover',
              ),
            status,
          ),
        );
        body.append(row);
      }
    } catch (error) {
      setStatus(status, String(error), true);
    }
  }
  async function openGateway(): Promise<void> {
    const { body, status } = openModal('Remote gateway');
    try {
      const saved = (await ipcRenderer.invoke('storage:get-gateway')) as GatewayConfig;
      if (!body.isConnected) return;
      body.append(
        element(
          'p',
          'agy-muted',
          'Connect to your proxy gateway to import its model aliases and open its management dashboard.',
        ),
      );
      const url = field(body, 'Gateway URL', 'agy-gateway-url', saved?.url || '', 'url');
      const token = field(body, 'Gateway token', 'agy-gateway-token', saved?.token || '', 'password');
      const dashboard = field(body, 'Dashboard URL (optional)', 'agy-dashboard-url', saved?.dashboardUrl || '', 'url');
      const config = (): GatewayConfig => ({
        url: validUrl(url.value),
        token: token.value.trim(),
        dashboardUrl: dashboard.value.trim() ? validUrl(dashboard.value) : '',
      });
      const save = async () => {
        requireSuccess(await ipcRenderer.invoke('storage:save-gateway', config()));
      };
      const actions = element('div', 'agy-actions');
      actions.append(
        button(
          'Save connection',
          async () => {
            await save();
            setStatus(status, 'Gateway connection saved.');
          },
          status,
          true,
        ),
        button(
          'Test gateway',
          async () => {
            setStatus(status, 'Connecting…');
            const result = requireSuccess(await ipcRenderer.invoke('storage:test-gateway', config()));
            setStatus(status, result.message || 'Gateway reachable and authentication accepted.');
          },
          status,
        ),
        button(
          'Import model aliases',
          async () => {
            await save();
            const result = requireSuccess(await ipcRenderer.invoke('storage:import-gateway-models'));
            await modelsChanged();
            setStatus(status, `Imported ${result.count ?? 0} gateway models.`);
          },
          status,
        ),
        button(
          'Open dashboard',
          async () => {
            await save();
            requireSuccess(await ipcRenderer.invoke('storage:open-gateway-dashboard'));
          },
          status,
        ),
      );
      body.append(actions);
    } catch (error) {
      setStatus(status, String(error), true);
    }
  }
  function findSettingsMount(): HTMLElement | null {
    if (typeof document === 'undefined' || !document) return null;
    if (document.querySelector('[data-testid="agent-input-box"], [data-testid="autoscroll-viewport"], #agy-cowork-root')) return null;
    // Inside Antigravity Settings dialog, custom models are centralized exclusively in General+
    if (
      document.querySelector('div[role="dialog"][aria-label="Settings"]') ||
      document.querySelector('.settings-modal-container')
    ) {
      return null;
    }
    const headings = Array.from(document.querySelectorAll<HTMLElement>('h1,h2,h3,h4,[role="heading"],div,span'));
    const heading = headings.find(
      (node) =>
        node.children.length === 0 &&
        /^(Models\s*(?:&|and)\s*Usage|Model Settings|MCP Servers|MCP)$/i.test(node.textContent?.trim() || '') &&
        !node.closest('#agy-custom-models-section,button,nav,[role="tablist"],[hidden],[aria-hidden="true"],[data-testid="planner-response-text"],[data-testid="user-input-step"],[data-testid="autoscroll-viewport"],#agy-cowork-root'),
    );
    if (heading) {
      const section = heading.closest('section');
      if (section) return section;
      const panel = heading.closest('[role="tabpanel"]');
      if (panel) return panel as HTMLElement;
      let content: HTMLElement = heading;
      while (content.parentElement && content.parentElement !== document.body) {
        if (content.parentElement.classList.contains('overflow-y-auto')) return content;
        content = content.parentElement;
      }
      return heading.parentElement?.parentElement || heading.parentElement;
    }
    const refresh = findRefreshButton();
    const legacy = refresh?.parentElement?.parentElement?.parentElement;
    if (legacy && /MCP|Model Context Protocol/i.test(legacy.textContent || '')) return legacy;
    return null;
  }

  function createNativeSectionHeader(title: string, actionRight?: HTMLElement, badge?: string | number): HTMLElement {
    const wrap = element('div', 'flex flex-col gap-1.5 w-full');
    const inner = element('div', 'flex flex-wrap items-center justify-between gap-2 w-full');
    const titleRow = element('div', 'flex items-center gap-2 shrink-0');
    const h3 = element('h3', 'agy-general-section-title m-0 font-medium text-foreground whitespace-nowrap', title);
    titleRow.append(h3);
    if (badge !== undefined && badge !== null) {
      const b = element(
        'span',
        'text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground font-mono font-medium shrink-0',
        String(badge),
      );
      titleRow.append(b);
    }
    inner.append(titleRow);
    if (actionRight) {
      actionRight.classList.add('shrink-0');
      inner.append(actionRight);
    }
    wrap.append(inner);
    return wrap;
  }

  function createNativeCard(): HTMLElement {
    return element('div', 'agy-card agy-general-card bg-transparent rounded-xl border border-border overflow-hidden divide-y divide-border');
  }

  function createNativeRow(title: string, desc: string, control: HTMLElement): HTMLElement {
    const row = element('div', 'agy-general-row py-2 px-3 w-full bg-transparent flex justify-between gap-4 items-center');

    const left = element('div', 'flex-1 flex flex-col gap-0.5');
    const titleWrap = element('div', 'flex items-center gap-1.5');
    titleWrap.append(element('span', 'agy-general-row-title text-foreground', title));

    const descWrap = element('span', 'agy-general-row-description text-muted-foreground whitespace-pre-wrap', desc);
    left.append(titleWrap, descWrap);

    const right = element('div', 'shrink-0 flex items-center gap-2');
    right.append(control);

    row.append(left, right);
    return row;
  }

  function createNativeSwitch(
    checked: boolean,
    onChange: (checked: boolean) => void | Promise<void>,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    btn.className = `relative inline-flex items-center rounded-full transition-colors duration-200 ease-in-out shrink-0 h-6 w-11 ${
      checked ? 'bg-primary' : 'bg-secondary'
    } cursor-pointer`;

    const thumb = document.createElement('span');
    thumb.className =
      'inline-block rounded-full bg-white transition-transform duration-200 ease-in-out shadow-sm h-4 w-4';
    thumb.style.transform = `translateX(${checked ? 24 : 4}px)`;
    btn.append(thumb);

    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        const next = btn.getAttribute('aria-checked') !== 'true';
        btn.setAttribute('aria-checked', next ? 'true' : 'false');
        btn.className = `relative inline-flex items-center rounded-full transition-colors duration-200 ease-in-out shrink-0 h-6 w-11 ${
          next ? 'bg-primary' : 'bg-secondary'
        } cursor-pointer`;
        thumb.style.transform = `translateX(${next ? 24 : 4}px)`;
        await onChange(next);
      } finally {
        btn.disabled = false;
      }
    });

    return btn;
  }

  function createNativeSelect<T extends string>(
    options: Array<{ value: T; label: string }>,
    selectedValue: T,
    onChange: (val: T) => void | Promise<void>,
  ): HTMLElement {
    if (!document.body.classList.contains('agy-theme-antigravity-old') || document.body.classList.contains('agy-theme-antigravity-flatnew')) {
      const wrap = document.createElement('div'); wrap.style.cssText = 'position:relative;min-width:145px';
      const trigger = document.createElement('button'); trigger.type = 'button';
      trigger.className = 'agy-general-select-trigger'; trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
      trigger.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;border:0;border-radius:9999px;padding:4px 10px;background:var(--secondary, #303245);color:var(--foreground, #e1e2ee);font:inherit;font-size:12px;cursor:pointer';
      const label = document.createElement('span'); label.textContent = options.find(x => x.value === selectedValue)?.label || '';
      const arrow = document.createElement('span'); arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '⌄'; trigger.append(label, arrow); wrap.append(trigger);
      let menu: HTMLElement | null = null;
      const close = () => { menu?.remove(); menu = null; trigger.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', keydown, true); window.removeEventListener('resize', close); window.removeEventListener('scroll', close, true); };
      const outside = (event: Event) => { if (!wrap.contains(event.target as Node) && !menu?.contains(event.target as Node)) close(); };
      const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); close(); trigger.focus(); return; } if (menu && ['ArrowDown','ArrowUp','Home','End'].includes(event.key)) { event.preventDefault(); const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('button')); const index = items.indexOf(document.activeElement as HTMLButtonElement); const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[next]?.focus(); } };
      trigger.addEventListener('click', () => {
        if (menu) { close(); return; }
        menu = document.createElement('div'); menu.className = 'agy-general-select-menu'; menu.setAttribute('role', 'listbox');
        menu.style.cssText = 'position:fixed;z-index:2147483000;min-width:210px;max-height:280px;overflow:auto;padding:5px;border:1px solid var(--border, #454756);border-radius:10px;background:var(--popover, #2b2d40);color:var(--popover-foreground, #e1e2ee);box-shadow:0 12px 30px #0005';
        for (const option of options) { const item = document.createElement('button'); item.type = 'button'; item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(option.value === selectedValue)); item.style.cssText = 'display:flex;justify-content:space-between;gap:14px;width:100%;border:0;border-radius:6px;padding:8px;text-align:left;background:transparent;color:inherit;font:inherit;font-size:12px;cursor:pointer'; item.textContent = option.label; if (option.value === selectedValue) { const check = document.createElement('span'); check.textContent = '✓'; item.append(check); } item.addEventListener('pointerenter', () => { item.style.background = 'var(--accent, #414355)'; }); item.addEventListener('pointerleave', () => { item.style.background = 'transparent'; }); item.addEventListener('click', async () => { label.textContent = option.label; close(); await onChange(option.value); }); menu.append(item); }
        document.body.append(menu); const rect = trigger.getBoundingClientRect(); const box = menu.getBoundingClientRect(); menu.style.left = `${Math.max(8, Math.min(rect.right - box.width, window.innerWidth - box.width - 8))}px`; menu.style.top = `${rect.bottom + box.height + 8 < window.innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - box.height - 4)}px`;
        trigger.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', keydown, true); window.addEventListener('resize', close); window.addEventListener('scroll', close, true);
      });
      return wrap;
    }
    const select = document.createElement('select');
    select.className =
      'bg-secondary text-foreground text-xs rounded-lg border border-border px-2.5 py-1.5 outline-none cursor-pointer';
    options.forEach((opt) => {
      const el = document.createElement('option');
      el.value = opt.value;
      el.textContent = opt.label;
      el.selected = opt.value === selectedValue;
      select.append(el);
    });
    select.addEventListener('change', async () => {
      await onChange(select.value as T);
    });
    return select;
  }

  function createNativeButton(
    label: string,
    onClick: () => void | Promise<void>,
    primary = false,
    iconSvg?: string,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `agy-button agy-button-xs inline-flex items-center font-medium transition-colors select-none outline-none cursor-pointer justify-center whitespace-nowrap shrink-0 disabled:opacity-50 ${
      primary
        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
    } h-7 text-xs rounded-md gap-1.5 px-2.5`;
    if (iconSvg) {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'shrink-0 flex items-center justify-center';
      iconSpan.innerHTML = iconSvg;
      btn.append(iconSpan);
    }
    const textSpan = document.createElement('span');
    textSpan.className = 'whitespace-nowrap';
    textSpan.textContent = label;
    btn.append(textSpan);
    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        await onClick();
      } finally {
        btn.disabled = false;
      }
    });
    return btn;
  }

  async function buildNativeGeneralPlusUI(container: HTMLElement, onUpdate?: () => void): Promise<void> {
    container.replaceChildren();

    const settingsStyle = document.createElement('style');
    settingsStyle.textContent = `
body:not(.agy-theme-antigravity-old):not(.agy-theme-claude) #agy-general-plus-panel .agy-general-card,
body.agy-theme-antigravity-flatnew #agy-general-plus-panel .agy-general-card { background:transparent!important;border:1px solid var(--border, #414355)!important;border-radius:16px!important; }
body:not(.agy-theme-antigravity-old):not(.agy-theme-claude) #agy-general-plus-panel .agy-general-row,
body.agy-theme-antigravity-flatnew #agy-general-plus-panel .agy-general-row { padding:8px 12px!important; }
#agy-general-plus-panel .agy-general-section-title { font-size:inherit; font-weight:450; line-height:inherit; }
#agy-general-plus-panel .agy-general-row-title { font-size:inherit; font-weight:inherit; line-height:inherit; }
#agy-general-plus-panel .agy-general-row-description { font-size:0.857em; font-weight:inherit; line-height:1.35; }
body.agy-theme-antigravity-flatnew .agy-general-select-menu { box-shadow:none!important; }
.agy-general-select-trigger:focus-visible,.agy-general-select-menu button:focus-visible { outline:2px solid var(--ring, #aab7dd)!important;outline-offset:2px; }
`;
    container.append(settingsStyle);

    const inner = element('div', 'agy-general-inner p-6 flex flex-col gap-4 w-full max-w-2xl mx-auto box-border');
    container.append(inner);

    const header = element('div', 'flex flex-col gap-1 w-full bg-transparent');
    header.innerHTML = `
      <div class="flex justify-between items-start gap-4 w-full bg-transparent">
        <div class="flex-1 flex flex-col gap-1 min-w-0 bg-transparent">
          <h2 class="text-xl m-0 font-medium truncate flex-1 text-foreground">General+</h2>
          <div class="text-sm text-muted-foreground whitespace-pre-wrap">Configure Antigravity+ multi-account pooling, hot-swapping, limits, and sound alerts.</div>
        </div>
      </div>
    `;

    const contentArea = element('div', 'flex flex-col gap-8 w-full');
    inner.append(header, contentArea);


    async function refresh(): Promise<void> {
      activeGeneralRefresh = refresh;
      contentArea.replaceChildren();
      try {
        const data = await poolAPI.getStatus();
        if (!data.success) {
          contentArea.append(element('p', 'text-xs text-red-400', data.error || 'Failed to load Antigravity+ status'));
          return;
        }

        const accounts = data.accounts || [];
        const summary = data.summary;
        const mode = data.quotaDisplayMode || 'normalized';
        const showActive = data.showActiveInLimits === true;
        const autoHotswap = data.autoHotswap !== false;
        const soundEnabled = data.soundEnabled !== false;
        const soundTheme = data.soundTheme || 'notification-sound.mp3';
        const totalCap = summary?.totalCapacityPercent ?? 0;
        const combinedFraction = summary?.combinedRemainingFraction ?? 0;

        // --- SECTION 0: Interface Language (6 UN Official Languages) ---
        const secLang = element('div', 'space-y-2');
        secLang.append(createNativeSectionHeader(t('langLabel')));
        const langCard = createNativeCard();
        const langSelect = document.createElement('select');
        langSelect.className = 'agy-native-select';
        langSelect.style.cssText = 'height:30px;padding:0 28px 0 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background-color:#1c1c22;color:#f3f3f3;color-scheme:dark;font-size:12.5px;cursor:pointer;';
        const curLang = getActiveLang();
        for (const lang of UN_LANGUAGES) {
          const opt = document.createElement('option');
          opt.value = lang.code;
          opt.textContent = `${lang.native} (${lang.label})`;
          opt.selected = lang.code === curLang;
          langSelect.append(opt);
        }
        langSelect.addEventListener('change', () => {
          setActiveLang(langSelect.value as UnLangCode);
          void refresh();
          syncLocalizedStrings();
        });
        langCard.append(createNativeRow(t('langLabel'), t('langHint'), langSelect));
        secLang.append(langCard);
        contentArea.append(secLang);

        const netResult = await ipcRenderer.invoke('network-route:list');
        const networkSection = element('div', 'space-y-2');
        const networkCard = createNativeCard();
        if (!netResult?.success) {
          networkSection.append(createNativeSectionHeader('Google connections'));
          networkCard.append(createNativeRow('Connection unavailable', netResult?.error || 'Could not load connection settings.', element('span')));
        } else {
          type NetMode = 'direct' | 'socks4' | 'socks5' | 'http' | 'relay';
          type NetworkProfile = {id:string;name:string;mode:NetMode;endpoint:string;hasSecret:boolean};
          const modes: Array<{value:NetMode;label:string}> = [{value:'socks4',label:'SOCKS4 / SOCKS4a'}, {value:'socks5',label:'SOCKS5'}, {value:'http',label:'HTTP / HTTPS proxy'}, {value:'relay',label:'Custom server / Worker'}];
          networkSection.append(createNativeSectionHeader('Google connections', createNativeButton('Add connection',()=>showNetworkEditor(),true), netResult.profiles.length));
          const perform = async (channel:string, value:unknown) => {const result=await ipcRenderer.invoke(channel,value);if(!result?.success){showToast(result?.error || 'Could not update connection');return false;}await refresh();return true;};
          const directControls=element('div','flex items-center gap-2');
          directControls.append(netResult.activeId ? createNativeButton('Use',()=>perform('network-route:activate',null).then(()=>{})) : element('span','text-xs text-muted-foreground','Active'));
          networkCard.append(createNativeRow('Direct', 'Connect to Google without a proxy.', directControls));
          for (const profile of netResult.profiles as NetworkProfile[]) {
            const controls=element('div','flex items-center gap-2');
            controls.append(netResult.activeId===profile.id ? element('span','text-xs text-muted-foreground','Active') : createNativeButton('Use',()=>perform('network-route:activate',profile.id).then(()=>{})));
            controls.append(createNativeButton('Edit',()=>showNetworkEditor(profile)),createNativeButton('Delete',()=>perform('network-route:delete',profile.id).then(()=>{})));
            networkCard.append(createNativeRow(profile.name,`${modes.find(mode=>mode.value===profile.mode)?.label || profile.mode} · ${profile.endpoint}`,controls));
          }
          if (!netResult.profiles.length) networkCard.append(createNativeRow('No connections added', 'Add a proxy or custom server to route Google requests.', element('span')));
          function showNetworkEditor(profile?:NetworkProfile):void {
            const {body,status,close}=openModal(profile?'Edit connection':'Add connection');
            const card=body.closest<HTMLElement>('#agy-modal-card'); if(card) card.style.width='520px';
            body.append(element('p','agy-muted','Choose how Antigravity+ connects to Google. Other providers keep their own connections.'));
            const name=field(body,'Name','agy-network-name',profile?.name || ''); name.placeholder='For example, Home proxy';
            const type=selectField(body,'Connection type','agy-network-mode',modes.map(mode=>[mode.value,mode.label]),profile?.mode || 'socks5');
            const address=field(body,'Server address','agy-network-address',profile?.endpoint || '','url');
            const hint=element('p','agy-muted'); body.append(hint);
            const key=field(body,'Server key','agy-network-key','','password'); key.autocomplete='new-password';
            key.placeholder=profile?.hasSecret ? 'Saved — leave empty to keep' : 'Enter relay key';
            const keyField=key.closest<HTMLElement>('label')!;
            const updateFields=()=>{
              const mode=type.value as NetMode;
              const relay=mode==='relay';keyField.hidden=!relay;key.disabled=!relay;
              address.placeholder=mode==='socks4'?'socks4a://host:1080':mode==='socks5'?'socks5h://host:1080':mode==='http'?'http://host:8080':'https://relay.example';
              hint.textContent=relay?'Use an HTTPS server that implements the AG+ relay protocol.':'Optional proxy credentials can be included in the address: user:password@host.';
            };
            type.addEventListener('change',updateFields);updateFields();
            const actions=element('div','agy-actions');
            actions.append(button('Cancel',close,status),button('Save connection',async()=>{
              if (!name.value.trim()) {setStatus(status,'Enter a connection name.',true);name.focus();return;}
              if (!address.value.trim()) {setStatus(status,'Enter the server address.',true);address.focus();return;}
              const result=await ipcRenderer.invoke('network-route:upsert',{id:profile?.id,name:name.value,mode:type.value,endpoint:address.value,secret:key.disabled?'':key.value});
              if(!result?.success){setStatus(status,result?.error || 'Could not save connection.',true);return;}
              close();await refresh();
            },status,true));
            body.append(actions);name.focus();
          }
        }
        networkSection.append(networkCard); contentArea.append(networkSection);

        // File-based plugins are managed independently from inline theme scripts.
        const pluginsSec = element('div', 'space-y-2');
        pluginsSec.append(createNativeSectionHeader('Plugins'));
        const pluginsCard = createNativeCard();
        const openPlugins = createNativeButton('Open folder', async () => {
          const result = await ipcRenderer.invoke('plus-plugins:open');
          if (!result?.success) showToast(result?.error || 'Could not open plugins folder');
        });
        pluginsCard.append(createNativeRow('Plugin folder', 'Add a plugin folder containing plus-plugin.json. Plugins run with your user permissions.', openPlugins));
        const pluginsResult = await ipcRenderer.invoke('plus-plugins:list');
        if (!pluginsResult?.success) pluginsCard.append(createNativeRow('Plugins unavailable', pluginsResult?.error || 'Could not load plugins.', element('span', 'text-xs text-muted-foreground')));
        else if (!pluginsResult.plugins.length) pluginsCard.append(createNativeRow('No plugins installed', 'Add a plugin to the folder, then reopen General+.', element('span', 'text-xs text-muted-foreground')));
        else for (const plugin of pluginsResult.plugins) {
          const detail = `v${plugin.version} · ${plugin.id}${plugin.hasPatch ? ' · modifies app.asar' : ''}`;
          pluginsCard.append(createNativeRow(plugin.name, detail, createNativeSwitch(plugin.enabled, async (enabled) => {
            const result = await ipcRenderer.invoke('plus-plugins:set-enabled', plugin.id, enabled);
            if (!result?.success) { showToast(result?.error || 'Could not update plugin'); await refresh(); return; }
            showToast(result.hasPatch ? 'Reapply the patch and restart Antigravity to change this plugin.' : 'Restart Antigravity to apply plugin changes.');
            await refresh();
          })));
        }
        pluginsSec.append(pluginsCard);

        // --- SECTION 2: Audio Notifications ---
        const sec2 = element('div', 'space-y-2');
        sec2.append(createNativeSectionHeader('Audio Notifications'));
        const soundCard = createNativeCard();

        if (data.nativeNotifications) {
          soundCard.append(createNativeRow('Native notifications', 'Completion sounds and volume are managed in Antigravity Settings > Notifications.', createNativeButton('Open Notifications', () => {
            const button = document.querySelector<HTMLButtonElement>('[data-testid="settings-nav-item-Notifications"]');
            if (button) button.click(); else showToast('Open the Notifications section in Settings.');
          })));
        } else {
        soundCard.append(
          createNativeRow(
            'Assistant Completion Sound',
            'Play sound chime when the assistant finishes generating a response.',
            createNativeSwitch(soundEnabled, async (val) => {
              await poolAPI.setOptions({ soundEnabled: val });
              await refresh();
            }),
          ),
        );

        const soundSelectWrap = element('div', 'flex items-center gap-2');
        const soundSelect = createNativeSelect(
          AVAILABLE_SOUNDS.map((s) => ({ value: s.id, label: s.label })),
          soundTheme,
          async (val) => {
            await poolAPI.setOptions({ soundTheme: val });
            await refresh();
          },
        );
        const testSoundBtn = createNativeButton('Test ▶', async () => {
          showToast(`Playing sound: ${soundTheme}`);
          await playSound(soundTheme);
        });
        soundSelectWrap.append(soundSelect, testSoundBtn);

        soundCard.append(
          createNativeRow(
            'Notification Sound Theme',
            'Select sound effect for assistant completion and account transitions.',
            soundSelectWrap,
          ),
        );

        }
        sec2.append(soundCard);
        contentArea.append(sec2);

        // --- SECTION: System Prompt Engine ---
        const promptEngineMode = data.promptEngineMode || 'antigravity';
        const customPromptText = data.customPromptText || '';
        const uiThemeMode = data.uiThemeMode || 'antigravity';

        const promptSec = element('div', 'space-y-2');
        promptSec.append(createNativeSectionHeader('System Prompt Engine'));
        const promptCard = createNativeCard();

        promptCard.append(
          createNativeRow(
            'Persona & Tool Directives',
            'Select instructions injected into models. Claude mode activates senior staff discipline and tool rules.',
            createNativeSelect(
              [
                { value: 'antigravity', label: 'Antigravity (Default)' },
                { value: 'claude', label: 'Claude (Claude Code Senior Engineer + Tools)' },
                { value: 'custom', label: 'Custom System Prompt' },
              ],
              promptEngineMode,
              async (val) => {
                await poolAPI.setOptions({ promptEngineMode: val as any });
                await refresh();
                showToast(`System Prompt Engine set to: ${val}`);
              },
            ),
          ),
        );

        if (promptEngineMode === 'custom') {
          const customWrap = element('div', 'p-3 flex flex-col gap-2');
          const customArea = element('textarea') as HTMLTextAreaElement;
          customArea.rows = 4;
          customArea.className =
            'w-full p-2 bg-background/50 border border-border/50 rounded text-xs text-foreground font-mono';
          customArea.placeholder = 'Enter custom system instructions for all models...';
          customArea.value = customPromptText;
          const saveBtn = createNativeButton(
            'Save Custom Prompt',
            async () => {
              await poolAPI.setOptions({ customPromptText: customArea.value.trim() });
              showToast('Custom prompt saved.');
            },
            true,
          );
          customWrap.append(customArea, saveBtn);
          promptCard.append(customWrap);
        }
        promptSec.append(promptCard);
        contentArea.append(promptSec);

        // UI & Theme settings moved to the dedicated "UI" tab in Settings.
        const uiShortcutSec = element('div', 'space-y-2');
        uiShortcutSec.append(createNativeSectionHeader('Interface & UI Studio'));
        const uiShortcutCard = createNativeCard();
        uiShortcutCard.append(
          createNativeRow(
            'UI Studio (Themes, Palette, Animations & Steps)',
            'All interface themes, custom palettes, presets, code animations, and Steps controls live in the dedicated UI tab.',
            createNativeButton('Open UI Settings', () => {
              document.getElementById('agy-tab-ui-plus')?.click();
            }),
          ),
        );
        uiShortcutSec.append(uiShortcutCard);
        contentArea.append(uiShortcutSec, pluginsSec);

        // --- SECTION: Administrator Mode ---
        const adminSec = element('div', 'space-y-2');
        adminSec.append(createNativeSectionHeader('Administrator Privileges'));
        const adminCard = createNativeCard();

        let isAdmin = false;
        let agentIsAdmin: boolean | null = null;
        let adminSupported = true;
        try {
          const adminCheck = await poolAPI.checkAdmin();
          isAdmin = adminCheck.isAdmin;
          agentIsAdmin = adminCheck.agentIsAdmin ?? null;
          adminSupported = adminCheck.supported !== false;
        } catch {}

        const adminStatusWrap = element('div', 'flex items-center gap-2');
        if (isAdmin && agentIsAdmin !== false) {
          adminStatusWrap.textContent = agentIsAdmin ? 'App and agent service: administrator' : 'App: administrator · agent status unavailable';
        } else {
          adminStatusWrap.append(element('span', 'text-xs text-muted-foreground mr-2', isAdmin ? 'App: administrator · agent service: standard user' : 'Standard user'));
          const elevateBtn = createNativeButton(
            'Restart as administrator',
            async () => {
              showToast('Approve the Windows UAC prompt to restart as administrator.');
              const result = await poolAPI.relaunchAdmin();
              if (!result.success) showToast(result.error || 'Elevation failed. Antigravity remains open.');
              else showToast('Administrator rights confirmed. Restarting Antigravity…');
            },
            true,
          );
          if (adminSupported) adminStatusWrap.append(elevateBtn);
          else adminStatusWrap.append(element('span','text-xs text-muted-foreground','Use sudo for individual terminal commands.'));
        }

        adminCard.append(
          createNativeRow(
            'Process Elevation',
            isAdmin
              ? 'Antigravity is currently running with full Administrator / root privileges. The local agent service and newly created terminals inherit the elevated process token. Remote sessions keep their remote permissions.'
              : 'Restart Antigravity as Administrator so terminal commands and PowerShell execution have full system access.',
            adminStatusWrap,
          ),
        );
        adminSec.append(adminCard);
        contentArea.append(adminSec);

        // --- SECTION 4: Custom Models & Local Gateways ---
        let customModels: CustomModelEntry[] = [];
        try {
          customModels = await storageAPI.getCustomModels();
        } catch {
          customModels = [];
        }

        const sec4 = element('div', 'space-y-2');
        const modelActions = element('div', 'flex flex-wrap items-center gap-1.5 shrink-0');
        modelActions.append(
          createNativeButton('Add Model', () => openModelModal(undefined, 'edit'), true, ICONS.plus),
          createNativeButton('Discover', discoverLocal, false, ICONS.search),
          createNativeButton('Gateway', openGateway, false, ICONS.globe),
          createNativeButton('Export', () => openImportExport('export'), false, ICONS.upload),
          createNativeButton('Import', () => openImportExport('import'), false, ICONS.download),
        );
        sec4.append(createNativeSectionHeader('Custom Models & Local Gateways', modelActions, customModels.length));

        const modelsCard = createNativeCard();
        if (customModels.length === 0) {
          modelsCard.append(
            createNativeRow(
              'No custom models configured yet',
              'Connect Ollama, LM Studio, OpenAI, Anthropic, DeepSeek, or custom proxy gateways.',
              createNativeButton('Add Model', () => openModelModal(undefined, 'edit'), true, ICONS.plus),
            ),
          );
        } else {
          customModels.forEach((model) => {
            const row = element(
              'div',
              'py-2.5 px-3 w-full bg-transparent flex justify-between gap-4 items-center border-b border-border/40 last:border-b-0',
            );

            const left = element('div', 'flex items-center gap-3 min-w-0 flex-1');

            // Provider badge
            const providerName = (model.provider || 'custom').toUpperCase();
            const providerBadge = element(
              'span',
              'text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-secondary text-secondary-foreground shrink-0 border border-border/50',
              providerName,
            );

            const info = element('div', 'flex flex-col gap-0.5 min-w-0 flex-1');
            const titleRow = element('div', 'flex items-center gap-2');
            const nameEl = element(
              'span',
              'text-sm font-medium text-foreground truncate',
              model.displayName || model.name,
            );
            titleRow.append(nameEl);

            if (model.reasoningEffort || (model as any).thinkingBudget) {
              titleRow.append(
                element(
                  'span',
                  'text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-400 border border-purple-500/30 shrink-0',
                  'THINKING',
                ),
              );
            }

            if (model.supportsVision) {
              titleRow.append(
                element(
                  'span',
                  'text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 shrink-0',
                  'VISION',
                ),
              );
            }

            const modelIdStr = model.externalModelName || model.name;
            const sub = element(
              'span',
              'text-xs text-muted-foreground truncate',
              `${modelIdStr} • ${model.apiUrl}`,
            );
            info.append(titleRow, sub);
            left.append(providerBadge, info);

            const right = element('div', 'shrink-0 flex items-center gap-2');

            // Test button
            const testBtn = createNativeButton(
              'Test',
              async () => {
                showToast(`Testing connection to ${model.displayName || model.name}…`);
                try {
                  const res = await storageAPI.testModelConnection({
                    provider: model.provider,
                    apiUrl: model.apiUrl,
                    apiKey: model.apiKey,
                    allowUnauthorized: model.allowUnauthorized,
                    apiFormat: model.apiFormat,
                  });
                  if (res.success) {
                    showToast(`✓ ${model.displayName || model.name}: Connected successfully!`);
                  } else {
                    showToast(`✗ ${model.displayName || model.name}: ${res.error || 'Connection failed'}`);
                  }
                } catch (e: unknown) {
                  const msg = e instanceof Error ? e.message : String(e);
                  showToast(`✗ ${model.displayName || model.name}: ${msg}`);
                }
              },
              false,
              ICONS.zap,
            );


            // Edit button
            const editBtn = createNativeButton(
              'Edit',
              () => openModelModal(model, 'edit'),
              false,
              ICONS.edit,
            );

            // Delete button
            const deleteBtn = createNativeButton(
              'Delete',
              async () => {
                if (confirm(`Delete custom model "${model.displayName || model.name}"?`)) {
                  await storageAPI.deleteCustomModel(model.name);
                  await modelsChanged();
                }
              },
              false,
              ICONS.x,
            );

            // Enable switch
            const isEnabled = model.enabled !== false;
            const toggle = createNativeSwitch(isEnabled, async (val) => {
              model.enabled = val;
              await storageAPI.saveCustomModel(model);
              await modelsChanged();
            });

            right.append(toggle, testBtn, editBtn, deleteBtn);
            row.append(left, right);
            modelsCard.append(row);
          });
        }
        sec4.append(modelsCard);
        contentArea.append(sec4);

        // --- SECTION 5: Antigravity+ In-App Updates ---
        const sec5 = element('div', 'space-y-2');
        const updateActions = element('div', 'flex items-center gap-2');
        const updateStatusEl = element(
          'span',
          'text-xs text-muted-foreground',
          `v${data.appVersion || '2.1.0'}`,
        );
        const updateBox = element('div', 'flex flex-col gap-2 w-full');

        function renderUpdateAvailable(info: {
          latestVersion?: string;
          downloadUrl?: string;
          changelog?: string;
          releaseDate?: string;
        }) {
          updateBox.replaceChildren();
          const banner = element('div', 'p-3 rounded-md bg-secondary/50 border border-border flex flex-col gap-2');
          const top = element('div', 'flex items-center justify-between');
          const title = element(
            'div',
            'font-medium text-sm text-foreground',
            `Antigravity+ v${info.latestVersion} is available!`,
          );
          top.append(title);
          if (info.releaseDate) {
            top.append(element('span', 'text-xs text-muted-foreground', info.releaseDate));
          }

          const changelog = element(
            'pre',
            'text-xs text-muted-foreground whitespace-pre-wrap font-sans bg-background/50 p-2 rounded border border-border/50 max-h-36 overflow-y-auto',
            info.changelog || 'Performance improvements and bug fixes.',
          );

          const progressContainer = element('div', 'w-full hidden flex-col gap-1.5');
          const progressLabel = element('div', 'text-xs text-muted-foreground flex justify-between');
          const lblText = element('span', '', 'Downloading update…');
          const pctText = element('span', 'pct font-mono', '0%');
          progressLabel.append(lblText, pctText);
          const progressBar = element('div', 'w-full h-2 rounded-full bg-secondary overflow-hidden');
          const progressFill = element('div', 'h-full bg-green-500 rounded-full transition-all duration-150');
          progressFill.style.width = '0%';
          progressBar.append(progressFill);
          progressContainer.append(progressLabel, progressBar);

          const installBtn = createNativeButton(
            'Download & Install Update',
            async () => {
              (installBtn as HTMLButtonElement).disabled = true;
              installBtn.textContent = 'Downloading…';
              progressContainer.classList.remove('hidden');
              progressContainer.classList.add('flex');

              const unsubscribe = poolAPI.onUpdateProgress((p) => {
                progressFill.style.width = `${p.percent}%`;
                pctText.textContent = `${p.percent}%`;
              });

              try {
                const res = await poolAPI.downloadAndApplyUpdate(info.downloadUrl || '');
                unsubscribe();
                if (res.success) {
                  installBtn.textContent = 'Restarting…';
                  updateStatusEl.textContent = 'Patch applied! Relaunching Antigravity…';
                  updateStatusEl.className = 'text-xs text-green-400 font-medium';
                } else {
                  (installBtn as HTMLButtonElement).disabled = false;
                  installBtn.textContent = 'Retry Install';
                  updateStatusEl.textContent = res.error || 'Failed to install update';
                  updateStatusEl.className = 'text-xs text-red-400';
                }
              } catch (err: unknown) {
                unsubscribe();
                (installBtn as HTMLButtonElement).disabled = false;
                installBtn.textContent = 'Retry Install';
                const msg = err instanceof Error ? err.message : String(err);
                updateStatusEl.textContent = msg;
                updateStatusEl.className = 'text-xs text-red-400';
              }
            },
            true,
            ICONS.download,
          );

          banner.append(top, changelog, progressContainer, installBtn);
          updateBox.append(banner);
        }

        const checkUpdateBtn = createNativeButton(
          'Check for Updates',
          async () => {
            updateStatusEl.textContent = 'Checking Cloudflare Worker for updates…';
            updateStatusEl.className = 'text-xs text-muted-foreground';
            try {
              const check = await poolAPI.checkUpdate();
              if (!check.success) {
                updateStatusEl.textContent = check.error || 'Failed to check updates';
                updateStatusEl.className = 'text-xs text-red-400';
                return;
              }
              if (check.updateAvailable) {
                updateStatusEl.textContent = `Update available: v${check.latestVersion || 'new'}!`;
                updateStatusEl.className = 'text-xs text-green-400 font-medium';
                renderUpdateAvailable(check);
              } else {
                updateStatusEl.textContent = `Up to date (v${check.currentVersion}).`;
                updateStatusEl.className = 'text-xs text-muted-foreground';
                updateBox.replaceChildren();
              }
            } catch (e: unknown) {
              const msg = e instanceof Error ? e.message : String(e);
              updateStatusEl.textContent = msg;
              updateStatusEl.className = 'text-xs text-red-400';
            }
          },
          false,
          ICONS.refresh,
        );

        updateActions.append(checkUpdateBtn);
        sec5.append(createNativeSectionHeader('Antigravity+ Updates', updateActions));

        const updateCard = createNativeCard();
        updateCard.append(
          createNativeRow(
            `Installed Release: v${data.appVersion || '2.1.0'}`,
            'Direct headless updates via Cloudflare Worker. Checks version, downloads the patch, and restarts automatically.',
            updateStatusEl,
          ),
        );

        updateCard.append(updateBox);
        sec5.append(updateCard);
        contentArea.append(sec5);

        const insightsSection = element('div', 'space-y-2');
        insightsSection.append(createNativeSectionHeader('Usage & storage'));
        const insightsCard = createNativeCard();
        insightsCard.append(
          createNativeRow('Context & token usage', 'Saved model usage, cache share and context window metadata.', createNativeButton('Open usage', () => openInsights('usage'))),
          createNativeRow('Quota history', 'Per-account readings, reset times and consumption trends.', createNativeButton('View history', () => openInsights('history'))),
          createNativeRow('Continue in a new chat', 'Review the last loaded messages and carry them into a fresh draft.', createNativeButton('Prepare context', () => openInsights('continue'))),
          createNativeRow('Local diagnostics', 'Check local proxy, language server and configuration. No provider requests are sent.', createNativeButton('Run diagnostics', () => openDiagnostics())),
          createNativeRow('Local storage', 'Inspect chat storage and review old logs before moving them to trash.', createNativeButton('Manage storage', () => openInsights('storage'))),
        ); insightsSection.append(insightsCard); contentArea.append(insightsSection);

        const webSection = element('div', 'space-y-2');
        webSection.append(createNativeSectionHeader('Gemini Web MCP · Experimental'));
        const webCard = createNativeCard();
        const webStatus = element('div', 'text-xs text-muted-foreground');
        webStatus.textContent = 'Uses the model selected in Gemini Web. Only explicitly supplied prompts are sent.';
        const webAction = async (channel: string, value?: any) => {
          webStatus.textContent = 'Working…';
          try {
            const result = await ipcRenderer.invoke(channel, value);
            webStatus.textContent = result?.error || result?.message || (channel === 'gemini-web:status' ? (result?.ready ? `Ready${result.model ? ' · ' + result.model : ''}` : 'Sign in to Gemini in the separate browser.') : result?.enabled ? 'MCP enabled. Refresh installed MCP servers in Customizations.' : 'MCP disabled.');
          } catch (error: any) { webStatus.textContent = error?.message || 'Gemini Web is unavailable.'; }
        };
        webCard.append(
          createNativeRow('Browser sign-in', 'Sign in in ordinary Chrome, select a model, then close those separate browser windows.', createNativeButton('Open sign-in', () => webAction('gemini-web:open', 'signin'))),
          createNativeRow('Connect saved session', 'After closing the sign-in browser, start the bridge with the same profile.', createNativeButton('Connect', () => webAction('gemini-web:open', 'connect'))),
          createNativeRow('Session', 'Check the selected Web model and whether the input is available.', createNativeButton('Check session', () => webAction('gemini-web:status'))),
          createNativeRow('MCP tools', 'Adds gemini_web_open, gemini_web_status and gemini_web_ask to native MCP configuration.', createNativeButton('Enable MCP', () => webAction('gemini-web:configure', true))),
          createNativeRow('Remove integration', 'Removes this MCP entry and keeps the browser session.', createNativeButton('Disable MCP', () => webAction('gemini-web:configure', false))),
          webStatus,
        );
        webSection.append(webCard); contentArea.append(webSection);

        // --- SECTION 6: Community & About ---
        const customizationSection = element('div', 'space-y-2');
        customizationSection.append(createNativeSectionHeader('Custom themes & plugins'));
        const customizationCard = createNativeCard();
        let themeEnabled = plusCustomizations.cssEnabled;
        customizationCard.append(createNativeRow('Custom theme', 'Load a .plus or CSS file and apply your own interface.', createNativeSwitch(themeEnabled, checked => { themeEnabled = checked; })));
        const cssWrap = element('div', 'p-3 flex flex-col gap-2');
        const cssWidget = createCssEditor(plusCustomizations.themeSource || plusCustomizations.css); const cssEditor = cssWidget.input;
        const filesRow = element('div', 'flex flex-wrap items-center gap-2');
        const themeFiles = document.createElement('select'); themeFiles.className = 'bg-secondary text-foreground text-xs rounded-lg border border-border px-2.5 py-1.5 outline-none cursor-pointer'; themeFiles.setAttribute('aria-label', 'Theme files');
        const fileStatus = element('span', 'text-xs text-muted-foreground');
        const refreshThemeFiles = async () => { const result = await ipcRenderer.invoke('plus-customizations:themes'); if (!result?.success) { fileStatus.textContent = result?.error || 'Could not list themes'; return; } themeFiles.replaceChildren(); const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = result.files.length ? 'Select theme file' : 'No theme files'; themeFiles.append(placeholder); for (const name of result.files) { const option = document.createElement('option'); option.value = name; option.textContent = name; themeFiles.append(option); } };
        filesRow.append(themeFiles, createNativeButton('Load', async () => { if (!themeFiles.value) return; const result = await ipcRenderer.invoke('plus-customizations:theme-read', themeFiles.value); if (!result?.success) { fileStatus.textContent = result?.error || 'Could not read theme'; return; } cssEditor.value = result.css; themeScriptEditor.value = result.themeScript || ''; cssEditor.dispatchEvent(new Event('input', { bubbles: true })); fileStatus.textContent = 'Loaded into editor'; }), createNativeButton('Open themes folder', async () => { const result = await ipcRenderer.invoke('plus-customizations:themes-open'); if (!result?.success) fileStatus.textContent = result?.error || 'Could not open folder'; }), createNativeButton('Refresh', refreshThemeFiles), fileStatus);
        const themeScriptEditor = document.createElement('textarea'); themeScriptEditor.className = 'w-full p-2 bg-background/50 border border-border/50 rounded text-xs text-foreground font-mono'; themeScriptEditor.rows = 6; themeScriptEditor.value = plusCustomizations.themeScript || ''; themeScriptEditor.placeholder = '// Optional theme JavaScript: create elements and return a cleanup function'; themeScriptEditor.setAttribute('aria-label', 'Theme JavaScript');
        const themeScriptDetails = document.createElement('details'); const themeScriptSummary = document.createElement('summary'); themeScriptSummary.textContent = 'Theme JavaScript'; themeScriptDetails.append(themeScriptSummary, themeScriptEditor); themeScriptDetails.hidden = true;
        cssWrap.append(filesRow, cssWidget.root, themeScriptDetails); customizationCard.append(cssWrap); void refreshThemeFiles();
        const pluginList = element('div', 'flex flex-col');
        const renderPlugins = () => { pluginList.replaceChildren(); for (const plugin of plusCustomizations.plugins) {
          const row = element('div', 'p-3 flex flex-col gap-2');
          const controls = element('div', 'flex items-center gap-2');
          controls.append(createNativeSwitch(plugin.enabled, checked => { plugin.enabled = checked; }), createNativeButton('Remove', () => { plusCustomizations.plugins = plusCustomizations.plugins.filter(p => p !== plugin); renderPlugins(); }));
          row.append(createNativeRow(plugin.name, plugin.id, controls));
          const editor = document.createElement('textarea'); editor.rows = 6; editor.value = plugin.code; editor.spellcheck = false; editor.className = 'w-full p-2 bg-background/50 border border-border/50 rounded text-xs text-foreground font-mono'; editor.setAttribute('aria-label', plugin.name + ' JavaScript'); editor.oninput = () => { plugin.code = editor.value; }; row.append(editor); pluginList.append(row);
        } };
        renderPlugins(); customizationCard.append(pluginList);
        const actions = element('div', 'p-3 flex flex-wrap items-center gap-2'); const status = element('span', 'text-xs text-muted-foreground');
        actions.append(createNativeButton('Add plugin', async () => { const name = await agyAskText('Plugin name'); if (!name?.trim()) return; const id = 'plugin-' + Date.now().toString(36); plusCustomizations.plugins.push({ id, name: name.trim().slice(0, 100), code: '// JavaScript: document, window, api\n', enabled: false }); renderPlugins(); }), createNativeButton('Save and apply', async () => { let parsed: {css:string;script:string}; try { parsed = compilePlusTheme(cssEditor.value); } catch (error) { status.textContent = (error as Error).message; return; } plusCustomizations.css = parsed.css; plusCustomizations.themeSource = cssEditor.value.startsWith('@plus 1\n') ? cssEditor.value : ''; plusCustomizations.cssEnabled = themeEnabled; plusCustomizations.themeScript = plusCustomizations.themeSource ? parsed.script : themeScriptEditor.value; const result = await ipcRenderer.invoke('plus-customizations:save', plusCustomizations); if (!result?.success) { status.textContent = result?.error || 'Could not save'; return; } if (themeEnabled) { const layoutMatch = /^\s*\/\*\s*@antigravity-layout:\s*(claude|codex|zcode|native)\s*\*\//i.exec(plusCustomizations.css); if (layoutMatch) { const nextLayout = layoutMatch[1].toLowerCase(); const nextMode = nextLayout === 'claude' ? 'claude' : nextLayout === 'codex' ? 'codex' : nextLayout === 'zcode' ? 'zcode' : 'antigravity'; const changed = await poolAPI.setOptions({ uiThemeMode: nextMode }); if (!changed?.success) { status.textContent = 'Could not change layout'; return; } await applyInterfaceTheme(nextMode, false); } } applyPlusCustomizations(); status.textContent = 'Saved'; }, true), status);
        customizationCard.append(actions); customizationSection.append(customizationCard); contentArea.append(customizationSection);
        const sec6 = element('div', 'space-y-2');
        sec6.append(createNativeSectionHeader('About Antigravity+'));
        const aboutCard = createNativeCard();
        aboutCard.append(
          createNativeRow(
            'Official Channel • @AnGrPlus',
            'Official Antigravity+ channel. News, updates, release downloads, and community discussion.',
            createNativeButton(
              'Join Channel',
              async () => {
                await poolAPI.openExternal('https://t.me/AnGrPlus');
              },
              true,
              ICONS.globe,
            ),
          ),
          createNativeRow(
            'Project Authors • @unixmk',
            'Created and maintained by unixmk team. Developer updates and creator channel.',
            createNativeButton(
              'Developer Channel',
              async () => {
                await poolAPI.openExternal('https://t.me/unixmk');
              },
              false,
              ICONS.globe,
            ),
          ),
        );
        sec6.append(aboutCard);
        contentArea.append(sec6);

        onUpdate?.();
      } catch (e: unknown) {
        contentArea.append(element('p', 'text-xs text-red-400', String(e)));
      }
    }

    await refresh();
  }

  function agyAskText(message: string, initial = ''): Promise<string | null> {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center';
      const box = document.createElement('div');
      box.style.cssText = 'background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:10px;padding:16px;width:380px;display:flex;flex-direction:column;gap:10px;font:13px system-ui,sans-serif';
      const label = document.createElement('div'); label.textContent = message;
      const input = document.createElement('input'); input.value = initial; input.style.cssText = 'background:#111;color:#eee;border:1px solid #555;border-radius:6px;padding:6px';
      const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
      const done = (v: string | null) => { overlay.remove(); resolve(v); };
      const mk = (txt: string, cb: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.style.cssText = 'padding:5px 14px;border-radius:6px;border:1px solid #555;background:#2a2a2a;color:#eee;cursor:pointer'; b.onclick = cb; return b; };
      row.append(mk('Cancel', () => done(null)), mk('OK', () => done(input.value)));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(input.value); else if (e.key === 'Escape') done(null); });
      box.append(label, input, row); overlay.append(box); document.body.append(overlay); input.focus();
    });
  }

  function findSettingsGeneralTab(): HTMLElement | null {
    if (typeof document === 'undefined' || !document) return null;
    const dialog =
      document.querySelector('div[role="dialog"][aria-label="Settings"]') ||
      document.querySelector('.settings-modal-container') ||
      document.body;

    const navItems = Array.from(
      dialog.querySelectorAll<HTMLElement>('button[data-testid*="settings-nav-item"], button, [role="tab"]'),
    );

    for (const item of navItems) {
      if (item.id === 'agy-tab-general-plus' || item.id === 'agy-tab-ui-plus') continue;
      const text = item.textContent?.trim();
      if (text === 'General') {
        return item;
      }
    }
    return null;
  }

  function findSettingsContentPane(): HTMLElement | null {
    if (typeof document === 'undefined' || !document) return null;
    const generalTab = findSettingsGeneralTab();
    if (generalTab) {
      // Find the sidebar container (parent of all tab buttons)
      let sidebar: HTMLElement | null = generalTab.parentElement;
      while (sidebar && sidebar.parentElement && sidebar.parentElement !== document.body) {
        const parent = sidebar.parentElement;
        const computed = window.getComputedStyle(parent);
        const isFlexRow = computed.display.includes('flex') && !computed.flexDirection.includes('column');
        if (isFlexRow && parent.children.length >= 2) {
          // This flex row has the sidebar and the right content pane
          for (const child of Array.from(parent.children) as HTMLElement[]) {
            if (child.id === 'agy-general-plus-panel' || child.id === 'agy-ui-plus-panel') continue;
            if (!child.contains(generalTab)) {
              return child;
            }
          }
        }
        sidebar = parent;
      }
    }

    const dialog =
      document.querySelector<HTMLElement>('div[role="dialog"][aria-label="Settings"]') ||
      document.querySelector<HTMLElement>('.settings-modal-container');
    if (dialog) {
      const grow = dialog.querySelector<HTMLElement>('.grow.w-full');
      if (grow) return grow;

      const wideCols = Array.from(dialog.querySelectorAll<HTMLElement>('div')).filter((d) => {
        const r = d.getBoundingClientRect();
        return r.width >= 400 && r.height >= 300;
      });
      if (wideCols.length > 0) {
        return wideCols[wideCols.length - 1];
      }
    }

    return null;
  }

  let nativeSettingsDelegationAttached = false;
  function injectGeneralPlusTab(): void {
    if (!nativeSettingsDelegationAttached) {
      nativeSettingsDelegationAttached = true;
      document.addEventListener("click", event => {
        const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-testid^="settings-nav-item-"]') : null;
        if (target && target.id !== "agy-tab-general-plus") deactivateGeneralPlusTab();
        if (target && target.id !== "agy-tab-ui-plus") deactivateUiStudioTab();
      }, true);
    }
    if (typeof document === 'undefined' || !document || !document.body) return;

    const generalTab = findSettingsGeneralTab();
    if (!generalTab || !generalTab.parentElement) return;

    let plusTab = document.getElementById('agy-tab-general-plus') as HTMLElement | null;
    if (!plusTab) {
      plusTab = generalTab.cloneNode(true) as HTMLElement;
      plusTab.id = 'agy-tab-general-plus';
      plusTab.setAttribute('data-agy-tab', 'general-plus');
      plusTab.setAttribute('data-testid', 'settings-nav-item-GeneralPlus');

      plusTab.className = generalTab.className.replace(/\bbg-sidebar-secondary\b/g, '').trim();
      if (!plusTab.classList.contains('hover:bg-sidebar-muted')) plusTab.classList.add('hover:bg-sidebar-muted');
      const span = plusTab.querySelector('span');
      if (span) {
        span.textContent = 'General+';
        span.className =
          'transition-colors select-none truncate flex-1 text-secondary-foreground group-hover:text-foreground';
      } else {
        plusTab.textContent = 'General+';
      }

      if (generalTab.nextSibling) {
        generalTab.parentElement.insertBefore(plusTab, generalTab.nextSibling);
      } else {
        generalTab.parentElement.appendChild(plusTab);
      }

      plusTab.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        deactivateUiStudioTab();
        activateGeneralPlusTab(plusTab!, generalTab);
      });

      Array.from(generalTab.parentElement.children).forEach((child) => {
        if (child !== plusTab && child.id !== 'agy-tab-ui-plus') {
          child.addEventListener('click', () => {
            deactivateGeneralPlusTab(plusTab!);
            deactivateUiStudioTab();
          });
        }
      });
    }

    // Dedicated "UI" tab right after General+
    if (!document.getElementById('agy-tab-ui-plus')) {
      const uiTab = generalTab.cloneNode(true) as HTMLElement;
      uiTab.id = 'agy-tab-ui-plus';
      uiTab.setAttribute('data-agy-tab', 'ui-plus');
      uiTab.setAttribute('data-testid', 'settings-nav-item-UI');
      uiTab.className = generalTab.className.replace(/\bbg-sidebar-secondary\b/g, '').trim();
      if (!uiTab.classList.contains('hover:bg-sidebar-muted')) uiTab.classList.add('hover:bg-sidebar-muted');
      const uiSpan = uiTab.querySelector('span');
      if (uiSpan) {
        uiSpan.textContent = 'UI';
        uiSpan.className =
          'transition-colors select-none truncate flex-1 text-secondary-foreground group-hover:text-foreground';
      } else {
        uiTab.textContent = 'UI';
      }
      if (plusTab.nextSibling) {
        generalTab.parentElement.insertBefore(uiTab, plusTab.nextSibling);
      } else {
        generalTab.parentElement.appendChild(uiTab);
      }
      uiTab.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        deactivateGeneralPlusTab();
        activateUiStudioTab(uiTab, generalTab);
      });
    }
  }

  function activateUiStudioTab(uiTab: HTMLElement, _generalTab?: HTMLElement): void {
    uiTab.classList.add('bg-sidebar-secondary', 'agy-active-tab');
    uiTab.classList.remove('hover:bg-sidebar-muted');
    const generalTab = _generalTab || findSettingsGeneralTab();
    if (generalTab?.classList.contains('bg-sidebar-secondary')) {
      generalTab.dataset.agyWasActive = 'true';
      generalTab.classList.remove('bg-sidebar-secondary');
    }
    const span = uiTab.querySelector('span');
    if (span) span.className = 'transition-colors select-none truncate flex-1 text-foreground';

    const contentPane = findSettingsContentPane();
    if (!contentPane || !contentPane.parentElement) return;
    contentPane.style.display = 'none';
    contentPane.setAttribute('data-agy-pane-hidden', 'true');

    let panel = document.getElementById('agy-ui-plus-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'agy-ui-plus-panel';
      contentPane.parentElement.insertBefore(panel, contentPane.nextSibling);
    }
    panel.className = 'flex-1 grow overflow-y-auto h-full box-border';
    panel.style.display = 'block';
    panel.style.flex = '1 1 0%';
    panel.style.width = '100%';
    panel.style.height = '100%';
    panel.style.overflowY = 'auto';

    renderUiStudioPanel(panel, {
      getThemeMode: () => agyActiveUiThemeMode,
      setThemeMode: async (val) => {
        await poolAPI.setOptions({ uiThemeMode: val as any });
        await applyInterfaceTheme(val, true);
        showToast(`Interface theme set to: ${val === 'claude' ? 'Claude Desktop' : val === 'codex' ? 'Codex Desktop' : val === 'zcode' ? 'ZCode' : val === 'antigravity-flatnew' ? 'Antigravity FlatNew' : 'Antigravity (Original)'}`);
      },
      getConfig: () => agyUiStudioConfig,
      updateConfig: (next) => {
        agyUiStudioConfig = next;
        saveUiStudioConfig(next);
        applyUiStudioConfig(next, agyActiveUiThemeMode);
        syncCodexActivity();
        if (agyActiveUiThemeMode === 'claude') morphToClaudeDesktop();
        else if (agyActiveUiThemeMode === 'codex') morphToCodexDesktop();
        else if (agyActiveUiThemeMode === 'zcode') morphToZcodeDesktop();
      },
      showToast,
    });
  }

  function deactivateUiStudioTab(uiTab?: HTMLElement): void {
    const tab = uiTab || document.getElementById('agy-tab-ui-plus');
    if (tab) {
      tab.classList.add('hover:bg-sidebar-muted');
      tab.classList.remove('agy-active-tab', 'bg-sidebar-secondary');
      const span = tab.querySelector('span');
      if (span) {
        span.className =
          'transition-colors select-none truncate flex-1 text-secondary-foreground group-hover:text-foreground';
      }
    }
    const panel = document.getElementById('agy-ui-plus-panel');
    if (panel) panel.style.display = 'none';
    const generalActive = document.getElementById('agy-tab-general-plus')?.classList.contains('agy-active-tab');
    if (!generalActive) {
      const generalTab = findSettingsGeneralTab();
      if (generalTab?.dataset.agyWasActive) {
        generalTab.classList.add('bg-sidebar-secondary');
        delete generalTab.dataset.agyWasActive;
      }
      document.querySelectorAll<HTMLElement>('[data-agy-pane-hidden="true"]').forEach((p) => {
        p.style.display = '';
        p.removeAttribute('data-agy-pane-hidden');
      });
    }
  }

  function activateGeneralPlusTab(plusTab: HTMLElement, _generalTab?: HTMLElement): void {
    plusTab.classList.add('bg-sidebar-secondary', 'agy-active-tab');
    plusTab.classList.remove('hover:bg-sidebar-muted');
    const generalTab = _generalTab || findSettingsGeneralTab();
    if (generalTab?.classList.contains('bg-sidebar-secondary')) {
      generalTab.dataset.agyWasActive = 'true';
      generalTab.classList.remove('bg-sidebar-secondary');
    }
    const plusSpan = plusTab.querySelector('span');
    if (plusSpan) {
      plusSpan.className = 'transition-colors select-none truncate flex-1 text-foreground';
    }

    const contentPane = findSettingsContentPane();
    if (!contentPane || !contentPane.parentElement) return;

    // Completely hide the native settings content pane while General+ is active
    contentPane.style.display = 'none';
    contentPane.setAttribute('data-agy-pane-hidden', 'true');

    let panel = document.getElementById('agy-general-plus-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'agy-general-plus-panel';
      contentPane.parentElement.insertBefore(panel, contentPane.nextSibling);
    }
    panel.className = 'flex-1 grow overflow-y-auto h-full box-border';
    panel.style.display = 'block';
    panel.style.flex = '1 1 0%';
    panel.style.width = '100%';
    panel.style.height = '100%';
    panel.style.overflowY = 'auto';
    panel.style.backgroundColor = 'var(--background, #121316)';
    panel.style.color = 'var(--foreground, #f3f4f6)';
    panel.style.position = 'relative';
    panel.style.zIndex = '';

    void buildNativeGeneralPlusUI(panel);
  }

  function deactivateGeneralPlusTab(plusTab?: HTMLElement): void {
    const tab = plusTab || document.getElementById('agy-tab-general-plus');
    if (tab) {
      tab.classList.add('hover:bg-sidebar-muted');
      tab.classList.remove('agy-active-tab');
      tab.classList.remove('bg-sidebar-secondary');
      const span = tab.querySelector('span');
      if (span) {
        span.className =
          'transition-colors select-none truncate flex-1 text-secondary-foreground group-hover:text-foreground';
      }
    }
    const generalTab = findSettingsGeneralTab();
    if (generalTab?.dataset.agyWasActive) {
      generalTab.classList.add('bg-sidebar-secondary');
      delete generalTab.dataset.agyWasActive;
    }

    const panel = document.getElementById('agy-general-plus-panel');
    if (panel) {
      panel.style.display = 'none';
    }

    // Restore the native content pane with 100% of its internal React state untouched!
    const hiddenPanes = document.querySelectorAll<HTMLElement>('[data-agy-pane-hidden="true"]');
    hiddenPanes.forEach((p) => {
      p.style.display = '';
      p.removeAttribute('data-agy-pane-hidden');
    });
  }


  showUiToastFn = showToast;

  function injectCustomModelsSection(): void {
    if (typeof document === 'undefined' || !document) return;
    if (document.getElementById('agy-custom-models-section')) return;
    const mount = findSettingsMount();
    if (!mount) return;
    installStyles();
    const section = element('section');
    section.id = 'agy-custom-models-section';
    section.setAttribute('aria-label', 'Custom Models');
    const header = element('div', 'agy-toolbar');
    header.append(
      element('h2', '', 'Custom Models'),
      button('Add model', () => openModelModal(), undefined, true, ICONS.plus),
    );
    const actions = element('div', 'agy-actions');
    actions.append(
      button('Discover local', discoverLocal, undefined, false, ICONS.search),
      button('Import', () => openImportExport('import'), undefined, false, ICONS.download),
      button('Export', () => openImportExport('export'), undefined, false, ICONS.upload),
      button('Remote gateway', openGateway, undefined, false, ICONS.globe),
    );
    const search = field(section, 'Search models', 'agy-model-search', searchTerm, 'search');
    search.placeholder = 'Search by name, model ID or provider';
    search.addEventListener('input', () => {
      searchTerm = search.value.trim().toLowerCase();
      void renderCustomModelsList();
    });
    const content = element('div');
    content.id = 'agy-custom-models-content';
    const status = statusNode();
    status.id = 'agy-main-status';
    section.prepend(
      header,
      element('p', 'agy-muted', 'Provider connections, local models and remote gateways.'),
      actions,
    );
    section.append(status, content);
    mount.append(section);
    void renderCustomModelsList();
  }


  let isBrandingRunning = false;
  let adminStatus: Promise<{ success: boolean; isAdmin: boolean }> | undefined;
  function applyAntigravityPlusBranding(): void {
    if (isBrandingRunning) return;
    if (typeof document === 'undefined' || !document || !document.body) return;
    // Preserve pure stock Google Antigravity branding when running default Google Antigravity UI.
    if (!document.body.classList.contains('agy-theme-antigravity-old')) return;
    isBrandingRunning = true;
    try {
      // Update document title if needed
      if (document.title && !document.title.includes('Antigravity+')) {
        if (document.title.includes('Antigravity')) {
          document.title = document.title.replace(/\bAntigravity\b(?!\+)/g, 'Antigravity+');
        }
      }

      // Replace sidebar/activitybar logo icon with Antigravity+ icon
      const svgs = document.querySelectorAll<SVGSVGElement>('svg');
      for (const svg of svgs) {
        if (
          svg.closest(
            '[id^="agy-"], [class*="agy-"], [class*="codex-"], [data-agy-plus], [data-testid="install-editor"]',
          )
        ) {
          continue;
        }
        if (svg.getAttribute('data-agy-plus') === 'true') continue;

        const path = svg.querySelector('path');
        const dAttr = path?.getAttribute('d') || '';
        const viewBox = svg.getAttribute('viewBox') || '';

        const isArchLogo =
          viewBox === '0 0 180 180' ||
          (dAttr.includes('144.248') && dAttr.includes('149.062')) ||
          (dAttr.includes('89.8727') && dAttr.includes('28.125'));

        const isAgyLogo =
          isArchLogo ||
          dAttr.startsWith('M85') ||
          dAttr.includes('2820') ||
          dAttr.includes('2821');

        if (isAgyLogo) {
          svg.setAttribute('data-agy-plus', 'true');
          svg.setAttribute('viewBox', '0 0 3071 2821');
          svg.innerHTML = `<path fill="currentColor" fill-rule="evenodd" d="${ANTIGRAVITY_PLUS_PATH}"/>`;
        }
      }

      // Minimal Admin Badge next to brand logo
      if (!document.getElementById('agy-admin-header-badge')) {
        adminStatus ??= poolAPI.checkAdmin();
        adminStatus
          .then((res) => {
            if (res.isAdmin && !document.getElementById('agy-admin-header-badge')) {
              const logoSvg = document.querySelector('svg[data-agy-plus="true"]');
              if (logoSvg && logoSvg.parentElement) {
                const badge = document.createElement('span');
                badge.id = 'agy-admin-header-badge';
                badge.className = 'agy-admin-badge';
                badge.title = 'Antigravity+ is running with Administrator Privileges';
                badge.textContent = '🛡️';
                logoSvg.parentElement.append(badge);
              }
            }
          })
          .catch(() => {});
      }

      // Add + to "Antigravity" text nodes safely without altering DOM element tree structure
      try {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const parent = node.parentElement;
          if (!parent) continue;
          if (
            parent.closest(
              '#agy-modal-overlay, #agy-pool-pill, #agy-account-pool-section, #agy-custom-models-section, #agy-toast-container, script, style, textarea, input, code, pre',
            )
          ) {
            continue;
          }
          if (node.nodeValue && node.nodeValue.trim() === 'Antigravity') {
            node.nodeValue = 'Antigravity+';
          }
        }
      } catch {
        /* ignore */
      }

    } finally {
      isBrandingRunning = false;
    }
  }

  function cleanupLegacyModelSections(): void {
    if (typeof document === 'undefined' || !document) return;
    if (document.querySelector('[data-testid="agent-input-box"], [data-testid="autoscroll-viewport"], #agy-cowork-root')) document.querySelectorAll('#agy-custom-models-section, #agy-account-pool-section').forEach(el => el.remove());
    const isDialog =
      document.querySelector('div[role="dialog"][aria-label="Settings"]') ||
      document.querySelector('.settings-modal-container');
    if (isDialog) {
      document.querySelectorAll('#agy-custom-models-section, #agy-account-pool-section').forEach((el) => el.remove());
      const plusTab = document.getElementById('agy-tab-general-plus');
      const isPlusActive = plusTab?.classList.contains('agy-active-tab') || document.getElementById('agy-tab-ui-plus')?.classList.contains('agy-active-tab');
      if (!isPlusActive) {
        const panel = document.getElementById('agy-general-plus-panel');
        if (panel) panel.style.display = 'none';
        document.querySelectorAll<HTMLElement>('[data-agy-pane-hidden="true"]').forEach((p) => {
          p.style.display = '';
          p.removeAttribute('data-agy-pane-hidden');
        });
      }
    } else {
      const panel = document.getElementById('agy-general-plus-panel');
      if (panel) panel.remove();
    }
  }


  function setupInjectionObserver(): void {
    if (typeof document === 'undefined' || !document || !document.body) return;
    void showChannelWelcome().catch(error => console.error('[Antigravity+ channels]', error));
    let plusMenuVersion = '';
    const syncPlusMenuVersion = () => injectPlusMenuVersion(plusMenuVersion);
    void ipcRenderer.invoke('plus:get-version').then(result => { if (result?.version) { plusMenuVersion = String(result.version); syncPlusMenuVersion(); } }).catch(() => {});
    const checkPlusUpdate = async () => {
      if (document.getElementById('agy-update-notice')) return;
      const result = await poolAPI.checkUpdate();
      if (!result.success || !result.updateAvailable || !result.downloadUrl) return;
      const notice = document.createElement('div'); notice.id = 'agy-update-notice';
      notice.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:100000;display:flex;align-items:center;gap:12px;max-width:420px;padding:12px 14px;border:1px solid var(--border,#444);border-radius:10px;background:var(--card,#242424);color:var(--foreground,#eee);box-shadow:0 8px 24px #0005;font:13px system-ui';
      const label = document.createElement('span'); label.textContent = `Antigravity+ ${result.latestVersion || ''} доступен`;
      const install = document.createElement('button'); install.type = 'button'; install.textContent = 'Обновить'; install.style.cssText = 'cursor:pointer;border:0;border-radius:6px;padding:7px 10px;background:var(--primary,#c6c9e8);color:var(--primary-foreground,#222)';
      const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.textContent = '×'; dismiss.setAttribute('aria-label','Закрыть'); dismiss.style.cssText = 'cursor:pointer;border:0;background:transparent;color:inherit;font-size:18px';
      dismiss.onclick = () => notice.remove();
      install.onclick = async () => { install.disabled = true; label.textContent = 'Загрузка обновления…'; try { const applied = await poolAPI.downloadAndApplyUpdate(result.downloadUrl); if (!applied.success) throw new Error(applied.error || 'Не удалось установить обновление'); } catch (error) { label.textContent = (error as Error).message; install.disabled = false; } };
      notice.append(label, install, dismiss); document.body.append(notice);
    };
    const firstUpdateCheck = setTimeout(() => { void checkPlusUpdate().catch(error => console.error('[Antigravity+ update]', error)); }, 15000);
    const updateTimer = setInterval(() => { void checkPlusUpdate().catch(error => console.error('[Antigravity+ update]', error)); }, 6 * 60 * 60 * 1000);
    window.addEventListener('pagehide', () => { clearTimeout(firstUpdateCheck); clearInterval(updateTimer); }, { once:true });
    poolAPI
      .getStatus()
      .then((status) => {
        void applyInterfaceTheme(status?.uiThemeMode || 'antigravity', false);
      })
      .catch(() => {
        applyOldAntigravityTheme(false);
        applyClaudeTheme(false);
        applyCodexTheme(false);
        applyZcodeTheme(false);
      });
    syncPlusLoginBrand();
    applyAntigravityPlusBranding();
    if (!syncAuthScreenThemeSuspension()) {

      injectGeneralPlusTab();
      cleanupLegacyModelSections();
      injectCustomModelsSection();
      void loadProjectsMeta().then(() => syncProjectBadges());
      syncInsightsUi(); void refreshInsights();
    }
    const onRouteChange = () => {
      syncPlusLoginBrand();
      syncAuthScreenThemeSuspension();
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    const insightsTimer = setInterval(() => {
      if (!document.hidden && !syncAuthScreenThemeSuspension()) {
        syncInsightsUi();
        void refreshInsights();
      }
    }, 15000);
    window.addEventListener('pagehide', () => {
      clearInterval(insightsTimer);
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    }, { once:true });

    let pending: ReturnType<typeof setTimeout> | undefined;
    const observer = new MutationObserver((mutations) => {
      if (typeof document === 'undefined' || !document || !document.body) return;

      const isOnlyAgy = mutations.every((m) => {
        const el = (m.target instanceof HTMLElement ? m.target : m.target.parentElement) as HTMLElement | null;
        return !el || isOwnedUiMutationTarget(el);
      });
      if (isOnlyAgy) return;

      if (pending) return;
      pending = setTimeout(() => {
        pending = undefined;
        if (typeof document === 'undefined' || !document || !document.body) return;
        syncGeoErrorHint();
        syncPlusLoginBrand();
        syncPlusMenuVersion();
        if (syncAuthScreenThemeSuspension()) return;
        syncInsightsUi(); syncEnvironmentControl();
        applyAntigravityPlusBranding();

        cleanupLegacyModelSections();
        if (document.body.classList.contains('agy-theme-claude')) {
          morphToClaudeDesktop();
        } else if (document.body.classList.contains('agy-theme-codex')) {
          morphToCodexDesktop();
        } else if (document.body.classList.contains('agy-theme-zcode')) {
          morphToZcodeDesktop();
        } else {
          syncCodexActivity();
          syncProjectBadges();
        }
        if (!document.getElementById('agy-tab-general-plus') || !document.getElementById('agy-tab-ui-plus')) injectGeneralPlusTab();
        if (!document.getElementById('agy-custom-models-section')) injectCustomModelsSection();
      }, 250);
    });

    observer.observe(document.body, {
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['aria-label', 'data-testid'],
      subtree: true,
    });
    window.addEventListener(
      'pagehide',
      () => {
        observer.disconnect();
        if (pending) clearTimeout(pending);
      },
      { once: true },
    );
  }

  // --- Network Interceptor for Model Injection --------------------------

  function isSafeToIntercept(url: string): boolean {
    // Never touch the internal Connect-RPC LanguageServerService channel —
    // those responses are protocol-framed, not plain JSON, and rewriting
    // them corrupts the renderer's RPC client / store hydration.
    if (url.includes('exa.language_server_pb.')) return false;
    if (url.includes('/LanguageServerService/')) return false;
    return true;
  }

  function isJsonResponse(contentType: string | null): boolean {
    return contentType?.split(';', 1)[0].trim().toLowerCase() === 'application/json';
  }

  const customModelsCache: { models: any[]; ts: number } = { models: [], ts: 0 };

  async function getCustomModelsForInjection(): Promise<any[]> {
    if (Date.now() - customModelsCache.ts < 30000) return customModelsCache.models;
    try {
      customModelsCache.models = (await storageAPI.getCustomModels()).filter((model) => model.enabled !== false);
      customModelsCache.ts = Date.now();
    } catch {
      /* ignore */
    }
    return customModelsCache.models;
  }

  // Intercept XHR to inject custom models into GetAvailableModels responses
  const origXHROpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ) {
    (this as any)._agy_url = typeof url === 'string' ? url : url.toString();
    (this as any)._agy_method = method;
    (this as any)._agy_async = async !== false;
    return origXHROpen.call(this, method, url, async !== false, username, password);
  };

  const origXHRSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
    const url: string = (this as any)._agy_url || '';

    if ((url.includes('GetAvailableModels') || url.includes('fetchAvailableModels')) && isSafeToIntercept(url)) {
      // Warm the cache without delaying native XHR events. If it is not ready by
      // DONE, leave the response alone; load/readystatechange ordering must survive.
      if ((this as any)._agy_async) void getCustomModelsForInjection();
      const origOnReady = this.onreadystatechange;
      this.onreadystatechange = (ev: Event) => {
        if (
          this.readyState === 4 &&
          this.status === 200 &&
          (this.responseType === '' || this.responseType === 'text') &&
          isJsonResponse(this.getResponseHeader('content-type'))
        ) {
          const customModels = customModelsCache.models;
          if (customModels && customModels.length > 0) {
            try {
              const responseText = this.responseText;
              if (responseText && responseText.length > 10) {
                const parsed = JSON.parse(responseText) as Record<string, unknown>;
                const modelsObj = (parsed.models || parsed.availableModels || parsed.available_models || {}) as Record<
                  string,
                  unknown
                >;
                const placeholderMap = assignCustomPlaceholderIds(customModels);
                for (const m of customModels) {
                  const slug =
                    'custom-' +
                    ((m.externalModelName || m.name || '') as string)
                      .replace(/^models\//, '')
                      .replace(/[^a-zA-Z0-9]+/g, '-')
                      .replace(/^-+|-+$/g, '')
                      .toLowerCase();
                  const key = String(m.displayName || m.name || 'custom-model').toLowerCase();
                  (modelsObj as Record<string, unknown>)[slug] = {
                    displayName: m.displayName || m.name,
                    recommended: true,
                    maxTokens: m.contextWindow || 1048576,
                    maxOutputTokens: m.maxOutputTokens || 4096,
                    tokenizerType: 'LLAMA_WITH_SPECIAL',
                    model: placeholderMap.get(key) || 'MODEL_PLACEHOLDER_M400',
                    apiProvider: 'API_PROVIDER_GOOGLE_GEMINI',
                    modelProvider: 'MODEL_PROVIDER_GOOGLE',
                  };
                }
                // Override response
                Object.defineProperty(this, 'responseText', { value: JSON.stringify(parsed), writable: true });
                Object.defineProperty(this, 'response', { value: JSON.stringify(parsed), writable: true });
              }
            } catch {
              /* ignore parse errors */
            }
          }
        }
        if (origOnReady) origOnReady.call(this, ev);
      };
    }
    return origXHRSend.call(this, body);
  };

  // Intercept fetch responses for model endpoints
  const origFetch = window.fetch;
  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const response = await origFetch.call(window, input, init);

    if (
      (url.includes('GetAvailableModels') || url.includes('fetchAvailableModels')) &&
      isSafeToIntercept(url) &&
      response.ok
    ) {
      if (!isJsonResponse(response.headers.get('content-type'))) {
        return response;
      }
      const customModels = await getCustomModelsForInjection();
      if (customModels && customModels.length > 0) {
        try {
          const cloned = response.clone();
          const text = await cloned.text();
          if (text && text.length > 10) {
            const parsed = JSON.parse(text) as Record<string, unknown>;
            const modelsObj = (parsed.models || parsed.availableModels || parsed.available_models || {}) as Record<
              string,
              unknown
            >;
            const placeholderMap = assignCustomPlaceholderIds(customModels);
            for (const m of customModels) {
              const slug =
                'custom-' +
                ((m.externalModelName || m.name || '') as string)
                  .replace(/^models\//, '')
                  .replace(/[^a-zA-Z0-9]+/g, '-')
                  .replace(/^-+|-+$/g, '')
                  .toLowerCase();
              const key = String(m.displayName || m.name || 'custom-model').toLowerCase();
              (modelsObj as Record<string, unknown>)[slug] = {
                displayName: m.displayName || m.name,
                recommended: true,
                maxTokens: m.contextWindow || 1048576,
                maxOutputTokens: m.maxOutputTokens || 4096,
                tokenizerType: 'LLAMA_WITH_SPECIAL',
                model: placeholderMap.get(key) || 'MODEL_PLACEHOLDER_M400',
                apiProvider: 'API_PROVIDER_GOOGLE_GEMINI',
                modelProvider: 'MODEL_PROVIDER_GOOGLE',
              };
            }
            return new Response(JSON.stringify(parsed), {
              status: response.status,
              statusText: response.statusText,
              headers: response.headers,
            });
          }
        } catch {
          /* ignore parse errors */
        }
      }
    }

    return response;
  };

  function assignCustomPlaceholderIds(models: Array<Record<string, unknown>>): Map<string, string> {
    const SLOTS = 200;
    const assigned = new Map<string, string>();
    const used = new Set<number>();
    const keys = [...new Set(models.map((m) => String(m.displayName || m.name || 'custom-model').toLowerCase()))].sort();
    for (const key of keys) {
      let slot = Math.abs(hashCodeStr(key)) % SLOTS;
      if (used.size < SLOTS) {
        while (used.has(slot)) slot = (slot + 1) % SLOTS;
        used.add(slot);
      }
      assigned.set(key, `MODEL_PLACEHOLDER_M${400 + slot}`);
    }
    return assigned;
  }

  function hashCodeStr(s: string): number {
    let h = 5381;
    for (let i = 0; i < s.length; i++) {
      h = (h << 5) + h + s.charCodeAt(i);
      h = h & h;
    }
    return Math.abs(h);
  }

  // Hotkey, hot-swap notifications & pool modal listeners
  if (typeof ipcRenderer?.on === 'function') {
    ipcRenderer.on('open-account-pool', () => {
      const plusTab = document.getElementById('agy-tab-general-plus');
      if (plusTab && (plusTab.offsetParent !== null || plusTab.offsetWidth > 0)) {
        plusTab.click();
      } else {
        showToast('Account Pool is unavailable in the GitHub edition');
      }
    });

    document.addEventListener?.('keydown', (event: KeyboardEvent) => {
      const devtoolsKey = event.key === 'F12' || ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'i');
      if (!devtoolsKey || event.defaultPrevented || event.repeat) return;
      event.preventDefault(); event.stopPropagation();
      void ipcRenderer.invoke('window:toggle-devtools').catch(() => {});
    }, true);

    let lastAudioPlayTime = 0;
    const triggerAudio = (soundName?: string) => {
      const now = Date.now();
      // Completed turns are already deduplicated by the native lifecycle notifier.
      if (soundName && now - lastAudioPlayTime < 300) return;
      lastAudioPlayTime = now;
      poolAPI.getStatus().then((status) => {
        if (status && !status.nativeNotifications && status.soundEnabled !== false) {
          void playSound(soundName || status.soundTheme);
        }
      }).catch(() => {});
    };

    // Manual test previews from settings or hot-swap notifications
    ipcRenderer.on('agent:play-sound', (_event, soundName) => {
      triggerAudio(soundName);
    });

    const generationNotifier = createGenerationNotifier(() => triggerAudio());
    onNativeGenerationState = (state) => generationNotifier.update(state);
    const markCancelled = () => generationNotifier.cancel();
    window.addEventListener('pagehide', () => generationNotifier.dispose(), { once: true });

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      // Catch clicks on Stop/Cancel buttons anywhere in the window
      window.addEventListener(
        'click',
        (e) => {
          try {
            const target = e.target as HTMLElement | null;
            if (!target) return;
            const btn = target.closest('button, [role="button"], a');
            if (!btn) return;
            if (btn.closest('#agy-general-plus-panel, #agy-account-pool-modal, .settings-editor, .settings-modal-container')) {
              return;
            }
            const label = (
              btn.getAttribute('aria-label') ||
              btn.getAttribute('title') ||
              btn.textContent ||
              ''
            ).toLowerCase();
            if (
              label.includes('stop') ||
              label.includes('cancel') ||
              label.includes('отмена') ||
              label.includes('остановить') ||
              btn.querySelector('.codicon-debug-stop')
            ) {
              console.log('[Antigravity+] User clicked stop/cancel: suppressing completion chime');
              markCancelled();
            }
          } catch {
            /* ignore */
          }
        },
        true, // Capturing phase
      );

      // Catch Escape key cancellation
      window.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Escape' && nativeControlState?.running && !document.querySelector('.agy-claude-popover')) {
            console.log('[Antigravity+] Escape pressed: suppressing completion chime');
            markCancelled();
          }
        },
        true,
      );
    }

    ipcRenderer.on('pool:byok-fallback', (_event, data: {model:string}) => { showToast(`Gemini quota reached: using ${data.model} through your API key. API billing applies.`); });
    ipcRenderer.on('pool:hotswapped', (_event, data: { from: string; to: string }) => {
      showToast(`Seamless Hot-Swap: switched to ${data.to} (limit reached on ${data.from})`);

    });
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 's' || e.key === 'S' || e.code === 'KeyS')) {
        e.preventDefault();
        const plusTab = document.getElementById('agy-tab-general-plus');
        if (plusTab && (plusTab.offsetParent !== null || plusTab.offsetWidth > 0)) {
          plusTab.click();
        } else {
          showToast('Account Pool is unavailable in the GitHub edition');
        }
      }
    });
  }

  // Background auto-refresh of quotas every 3 minutes
  if (typeof setInterval !== 'undefined') {
    setInterval(() => {
      poolAPI.refreshQuota().catch(() => {});
    }, 180000);


  }

  setupNativeControlBridge();
  setupInjectionObserver();
  } catch (preloadInitError) {
    console.error('[Antigravity+] Error in preload initialization:', preloadInitError);
  }
});

