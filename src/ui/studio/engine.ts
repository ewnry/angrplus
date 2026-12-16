import { CODEX_SPRITES_CSS } from '../codex/assets';
import { createDefaultUiStudioConfig } from './presets';
import type { UiFontChoice, UiStudioConfig, UiThemeMode } from './types';

const STORAGE_KEY = 'agy_ui_studio_config_v1';
const STYLE_ID = 'agy-ui-studio-style';

function fontStack(choice: UiFontChoice): string {
  switch (choice) {
    case 'anthropic':
      return "'AnthropicSans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    case 'openai':
      return "'OpenAISans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    case 'system':
      return "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    case 'mono':
      return "'JetBrains Mono', 'Cascadia Code', ui-monospace, Consolas, monospace";
    default:
      return '';
  }
}

export function loadUiStudioConfig(): UiStudioConfig {
  const fallback = createDefaultUiStudioConfig();
  try {
    const raw = window.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      palette: { ...fallback.palette, ...(parsed.palette || {}) },
      claudeAnim: { ...fallback.claudeAnim, ...(parsed.claudeAnim || {}) },
      codexAnim: { ...fallback.codexAnim, ...(parsed.codexAnim || {}) },
      customPresets: Array.isArray(parsed.customPresets) ? parsed.customPresets : [],
    };
  } catch {
    return fallback;
  }
}

export function saveUiStudioConfig(config: UiStudioConfig): void {
  try {
    window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {}
}

export function buildUiStudioCss(config: UiStudioConfig, activeMode: UiThemeMode): string {
  const isNative = activeMode === 'antigravity' || activeMode === 'antigravity-old' || activeMode === 'antigravity-flatnew';
  const parts: string[] = [];

  // 1. Animation speed multiplier across all 3 UIs
  const speedScale = config.animationSpeed === 'reduced' ? 0.01 : config.animationSpeed === 'snappy' ? 0.65 : 1;
  if (config.animationSpeed === 'reduced') {
    parts.push(`
body[data-agy-anim-speed="reduced"] *,
body[data-agy-anim-speed="reduced"] *::before,
body[data-agy-anim-speed="reduced"] *::after {
  animation-duration: 0.01ms !important;
  transition-duration: 0.01ms !important;
}`);
  } else if (speedScale !== 1) {
    parts.push(`
body[data-agy-anim-speed="snappy"] {
  --transition-duration-basic: 0.095s !important;
  --transition-duration-moderate: 0.13s !important;
  --transition-duration-relaxed: 0.19s !important;
}`);
  }

  // 2. Per-UI micro-animation toggles
  if (!config.claudeAnim.shimmer) {
    parts.push(`
body.agy-theme-claude #agy-response-activity .agy-activity-label {
  animation: none !important;
  background: none !important;
  color: var(--cds-text-muted) !important;
}`);
  }
  if (!config.claudeAnim.microMotion) {
    parts.push(`
body.agy-theme-claude .agy-claude-popover,
body.agy-theme-claude #agy-claude-user-menu,
body.agy-theme-claude #agy-claude-model-popover,
body.agy-theme-claude #agy-claude-effort-popover,
body.agy-theme-claude #agy-claude-plus-popover,
body.agy-theme-claude #agy-claude-hamburger-menu {
  animation: none !important;
}
body.agy-theme-claude .agy-mode-pill,
body.agy-theme-claude .agy-sidebar-row-btn,
body.agy-theme-claude .agy-ctrl-pill,
body.agy-theme-claude .agy-enter-btn {
  transition: none !important;
  transform: none !important;
}`);
  }
  if (!config.codexAnim.sprites) {
    parts.push(`
body[data-agy-codex-sprites="off"].agy-theme-zcode .wf-face {
  display: none !important;
}`);
  }
  if (!config.codexAnim.shimmer) {
    parts.push(`
body.agy-theme-codex #agy-codex-activity span {
  animation: none !important;
  background: none !important;
  color: var(--color-token-text-secondary) !important;
}
body.agy-theme-zcode #agy-zcode-activity span,
body.agy-theme-zcode .agy-zc-shimmer-text,
body.agy-theme-zcode .uis-shimmer {
  animation: none !important;
  background: none !important;
  -webkit-text-fill-color: currentColor !important;
  color: var(--zc-text-secondary, #b0b3c0) !important;
}
body.agy-theme-zcode .tool-call-progress-indeterminate {
  animation: none !important;
}`);
  }
  if (!config.codexAnim.pulsingDot) {
    parts.push(`
body.agy-theme-codex [data-testid="conversation-row-sidebar"][data-active="true"] [data-agy-row-status] {
  animation: none !important;
}`);
  }
  if (!config.codexAnim.springMotion) {
    parts.push(`
body.agy-theme-codex #agy-codex-profile-menu,
body.agy-theme-codex .agy-claude-popover,
body.agy-theme-zcode #agy-zcode-profile-menu,
body.agy-theme-zcode #agy-zcode-thought-popover {
  animation: none !important;
}
body.agy-theme-codex .agy-cx-rail-btn,
body.agy-theme-codex .agy-cx-mode-btn,
body.agy-theme-codex .agy-cx-pill,
body.agy-theme-codex .agy-cx-send-btn,
body.agy-theme-zcode .agy-zc-rail-btn,
body.agy-theme-zcode .agy-zc-chip,
body.agy-theme-zcode .agy-zc-send-btn {
  transition: none !important;
  transform: none !important;
}`);
  }

  // 3. Universal STEPS controls + Codex-adapted Steps styling
  parts.push(`
/* ─── Codex-Adapted Steps Styling (OpenAI.Codex v26.1120) ─────────────── */
body.agy-theme-codex [data-testid="tool-group-collapsible"],
body.agy-theme-codex [data-testid="thinking-collapsible-trigger"] {
  background: var(--gray-150) !important;
  border: 1px solid var(--color-token-border-default) !important;
  border-radius: var(--radius-token-row) !important;
  color: var(--color-token-text-secondary) !important;
  font-family: var(--font-sans) !important;
  font-size: 13px !important;
  padding: 6px 10px !important;
  transition: background-color var(--transition-duration-basic) var(--ease-enter-snappy), border-color var(--transition-duration-basic) var(--ease-enter-snappy) !important;
}
body.agy-theme-codex [data-testid="tool-group-collapsible"]:hover,
body.agy-theme-codex [data-testid="thinking-collapsible-trigger"]:hover {
  background: var(--gray-200) !important;
  border-color: var(--color-token-border-heavy) !important;
  color: var(--color-token-text-primary) !important;
}
body.agy-theme-codex [data-testid="tool-group-collapsible"] + div,
body.agy-theme-codex [data-testid="thinking-collapsible-trigger"] + div {
  border-left: 1.5px solid var(--color-token-border-heavy) !important;
  margin-left: 10px !important;
  padding-left: 12px !important;
}`);

  const STEP_SEL = [
    '[data-testid="tool-group-collapsible"]',
    '[data-testid="thinking-collapsible-trigger"]',
    '[data-testid="worked-for-collapsible"]',
    '[data-agy-transcript="tool-trigger"]',
    '[data-agy-transcript="group"] > button',
    '[data-agy-transcript="thinking"] > button',
    '[data-testid="autoscroll-viewport"] div.group.min-h-8',
  ];
  const stepRules = (prefix: string, suffix = '') => STEP_SEL.map((s) => `${prefix} ${s}${suffix}`).join(',\n');

  if (!config.stepsAnimated) {
    parts.push(`
${stepRules('body[data-agy-steps-anim="off"]')},
${stepRules('body[data-agy-steps-anim="off"]', ' *')} {
  animation: none !important;
  transition: none !important;
}`);
  }
  if (config.stepsMode === 'enhanced') {
    parts.push(`
@keyframes agy-step-enter {
  from { opacity: 0; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}
${stepRules('body[data-agy-steps-mode="enhanced"]')} {
  background: rgba(255, 255, 255, 0.035) !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  border-radius: 9px !important;
  padding: 6px 10px !important;
  margin-top: 3px !important;
  margin-bottom: 3px !important;
  transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease !important;
  ${config.stepsAnimated ? 'animation: agy-step-enter 180ms cubic-bezier(0.23, 1, 0.32, 1) both;' : ''}
}
${stepRules('body[data-agy-steps-mode="enhanced"]', ':hover')} {
  background: rgba(255, 255, 255, 0.06) !important;
  border-color: rgba(255, 255, 255, 0.14) !important;
}`);
  } else if (config.stepsMode === 'minimal') {
    parts.push(`
${stepRules('body[data-agy-steps-mode="minimal"]')} {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  padding-top: 2px !important;
  padding-bottom: 2px !important;
  padding-left: 2px !important;
  min-height: 24px !important;
  font-size: 12.5px !important;
  opacity: 0.72 !important;
}
${stepRules('body[data-agy-steps-mode="minimal"]', ':hover')} {
  opacity: 1 !important;
}`);
  }

  // 4. Native Antigravity borrowed animations (Codex WebP sprites / Claude Flipbook / ZCode wf-face / Off)
  if (isNative && (config.nativeCodeAnim === 'codex-sprites' || config.nativeCodeAnim === 'claude-clawd' || config.nativeCodeAnim === 'zcode-wf')) {
    // Replace (never stack under) the official loader, and keep it hidden while the agent is talking.
    parts.push(`
body:has(#agy-native-code-activity) [data-testid="agent-loading"],
body[data-agy-talking] [data-testid="agent-loading"] {
  display: none !important;
}`);
  }
  if (isNative && config.nativeCodeAnim === 'codex-sprites') {
    parts.push(CODEX_SPRITES_CSS);
    parts.push(`
#agy-native-code-activity {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  margin-top: 8px;
  border-radius: 10px;
  font-size: 13px;
  color: var(--muted-foreground, #9ca3af);
}
#agy-native-code-activity .codex-sprite-icon {
  color: var(--foreground, #e5e7eb);
}
#agy-native-code-activity .codex-activity-text {
  background: linear-gradient(90deg, #8b93a2 25%, #f3f4f6 50%, #8b93a2 75%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: agy-native-shimmer 2s linear infinite;
}
@keyframes agy-native-shimmer {
  0% { background-position: 150% 0; }
  100% { background-position: -50% 0; }
}`);
  } else if (isNative && config.nativeCodeAnim === 'claude-clawd') {
    parts.push(`
#agy-native-code-activity {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  margin-top: 8px;
  font-size: 13px;
}
#agy-native-code-activity .agy-claude-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #d97757;
  animation: agy-native-clay 1.6s ease-in-out infinite;
}
#agy-native-code-activity .codex-activity-text {
  background: linear-gradient(90deg, #9c9a92 25%, #faf9f5 50%, #9c9a92 75%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: agy-native-shimmer 2.1s linear infinite;
}
@keyframes agy-native-clay {
  0%, 100% { opacity: 0.55; transform: scale(0.92); }
  50% { opacity: 1; transform: scale(1.12); }
}
@keyframes agy-native-shimmer {
  0% { background-position: 150% 0; }
  100% { background-position: -50% 0; }
}`);
  } else if (isNative && config.nativeCodeAnim === 'zcode-wf') {
    parts.push(`
#agy-native-code-activity {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  margin-top: 8px;
  font-size: 13px;
  --wf-face-body: #38bdf8;
  --wf-face-eye: #0f172a;
}
#agy-native-code-activity .agy-zc-wf-face { overflow: visible; flex-shrink: 0; }
#agy-native-code-activity .agy-zc-wf-face .wf-face-closed { opacity: 0; }
#agy-native-code-activity .agy-zc-wf-face[data-motion="float"] .wf-face-bounce {
  animation: agy-native-wf-float 0.85s ease-in-out infinite;
}
#agy-native-code-activity .codex-activity-text {
  background: linear-gradient(90deg, #7dd3fc 20%, #f8fafc 50%, #7dd3fc 80%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: agy-native-shimmer 1.9s linear infinite;
}
@keyframes agy-native-wf-float {
  0%, 100% { transform: translateY(0); }
  35% { transform: translateY(-0.9px); }
  70% { transform: translateY(0.7px); }
}
@keyframes agy-native-shimmer {
  0% { background-position: 150% 0; }
  100% { background-position: -50% 0; }
}`);
  } else if (isNative && config.nativeCodeAnim === 'off') {
    parts.push(`
body[data-agy-native-code-anim="off"] [data-testid="agent-loading"],
body[data-agy-native-code-anim="off"] [data-testid="agent-loading"] * {
  animation: none !important;
  transition: none !important;
}
body[data-agy-native-code-anim="off"] [data-testid="agent-loading"] svg {
  opacity: 0.45 !important;
}`);
  }

  // 5. Deep palette & geometry customization across ALL UIs (Default Antigravity, Codex, Claude, ZCode)
  if (config.paletteEnabled) {
    const p = config.palette;
    const rowPad = config.density === 'compact' ? '4px 8px' : config.density === 'spacious' ? '9px 12px' : '6px 10px';
    const rowH = config.density === 'compact' ? '26px' : config.density === 'spacious' ? '36px' : '30px';
    const stack = fontStack(config.fontFamily);
    if (isNative) {
      parts.push(`
/* ─── Antigravity Default Deep UI Studio Palette & Geometry ───────────── */
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) {
  --background: ${p.canvas} !important;
  --foreground: ${p.textPrimary} !important;
  --card: ${p.composer} !important;
  --card-border: ${p.border} !important;
  --secondary: ${p.composer} !important;
  --secondary-foreground: ${p.textPrimary} !important;
  --muted-foreground: ${p.textMuted} !important;
  --border: ${p.border} !important;
  --primary: ${p.accent} !important;
  --ring: ${p.accent} !important;
  background-color: ${p.canvas} !important;
  color: ${p.textPrimary} !important;
  ${stack ? `font-family: ${stack} !important;` : ''}
}
${stack ? `body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) :not(code):not(pre) { font-family: ${stack}; }` : ''}
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) main,
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) #root {
  background-color: ${p.canvas} !important;
  color: ${p.textPrimary} !important;
}
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) [role="navigation"][aria-label="Sidebar"] {
  background-color: ${p.sidebar} !important;
  border-right: 1px solid ${p.border} !important;
}
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) [id="antigravity.agentSidePanelInputBox"],
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) .surface-composer {
  background-color: ${p.composer} !important;
  border: 1px solid ${p.border} !important;
  border-radius: ${config.radiusComposer}px !important;
}
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) [data-testid="conversation-row-sidebar"],
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) [data-testid="project-header"] {
  border-radius: ${config.radiusRow}px !important;
  min-height: ${rowH} !important;
  padding: ${rowPad} !important;
}
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) [role="menu"],
body:not(.agy-theme-claude):not(.agy-theme-codex):not(.agy-theme-zcode) [role="dialog"] {
  border-color: ${p.border} !important;
  ${config.popoverBlur > 0 ? `backdrop-filter: blur(${config.popoverBlur}px) !important;` : ''}
}`);
    } else if (activeMode === 'codex') {
      parts.push(`
/* ─── Codex UI Studio Custom Palette Override ─────────────────────────── */
html.agy-theme-codex,
body.agy-theme-codex {
  --cx-bg-under: ${p.sidebar} !important;
  --cx-bg-main: ${p.canvas} !important;
  --cx-bg-rail: ${p.sidebar} !important;
  --cx-bg-sidebar: ${p.sidebar} !important;
  --cx-bg-surface: ${p.composer} !important;
  --cx-bg-drawer: ${p.sidebar} !important;
  --cx-bg-popover: ${p.composer} !important;
  --cx-border: ${p.border} !important;
  --cx-card-border: ${p.border} !important;
  --cx-text: ${p.textPrimary} !important;
  --cx-text-muted: ${p.textMuted} !important;
  --cx-accent: ${p.accent} !important;
  --color-token-bg-primary: ${p.canvas} !important;
  --color-token-side-bar-background: ${p.sidebar} !important;
  --color-token-bg-elevated: ${p.composer} !important;
  --color-token-text-primary: ${p.textPrimary} !important;
  --color-token-text-secondary: ${p.textMuted} !important;
  ${stack ? `--font-sans: ${stack} !important;` : ''}
}`);
    } else if (activeMode === 'claude') {
      parts.push(`
/* ─── Claude UI Studio Custom Palette Override ────────────────────────── */
body.agy-theme-claude {
  --cds-surface-0: ${p.sidebar} !important;
  --cds-surface-1: ${p.sidebar} !important;
  --cds-surface-2: ${p.canvas} !important;
  --cds-surface-3: ${p.composer} !important;
  --cds-surface-popover: ${p.composer} !important;
  --cds-text-primary: ${p.textPrimary} !important;
  --cds-text-secondary: ${p.textPrimary} !important;
  --cds-text-muted: ${p.textMuted} !important;
  --cds-border-default: ${p.border} !important;
  --cds-border-subtle: ${p.border} !important;
  --cds-accent-brand: ${p.accent} !important;
  ${stack ? `font-family: ${stack} !important;` : ''}
}`);
    } else if (activeMode === 'zcode') {
      parts.push(`
/* ─── ZCode UI Studio Custom Palette Override ─────────────────────────── */
html.agy-theme-zcode,
body.agy-theme-zcode {
  --zc-bg: ${p.canvas} !important;
  --zc-sidebar: ${p.sidebar} !important;
  --zc-card: ${p.composer} !important;
  --zc-input: ${p.composer} !important;
  --zc-composer-hdr: ${p.sidebar} !important;
  --zc-fg: ${p.textPrimary} !important;
  --zc-muted: ${p.textMuted} !important;
  --zc-fg-muted: ${p.textMuted} !important;
  --zc-border: ${p.border} !important;
  --zc-brand: ${p.accent} !important;
  ${stack ? `font-family: ${stack} !important;` : ''}
}`);
    }
  }

  return parts.join('\n');
}

export function applyUiStudioConfig(config: UiStudioConfig, activeMode: UiThemeMode): void {
  if (typeof document === 'undefined' || !document.body) return;
  document.body.dataset.agyAnimSpeed = config.animationSpeed;
  document.body.dataset.agyStepsAnim = config.stepsAnimated ? 'on' : 'off';
  document.body.dataset.agyStepsMode = config.stepsMode;
  document.body.dataset.agyNativeCodeAnim = config.nativeCodeAnim;
  document.body.dataset.agyClaudeClawd = config.claudeAnim.clawd ? 'on' : 'off';
  document.body.dataset.agyClaudeFade = config.claudeAnim.streamingFade ? 'on' : 'off';
  document.body.dataset.agyCodexSprites = config.codexAnim.sprites ? 'on' : 'off';

  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  const css = buildUiStudioCss(config, activeMode);
  if (!css.trim()) {
    style?.remove();
    return;
  }
  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ID;
    document.head.append(style);
  }
  if (style.textContent !== css) style.textContent = css;
}
