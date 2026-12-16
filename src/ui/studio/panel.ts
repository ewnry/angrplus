import { CLAUDE_ACTIVITY_SPRITES } from '../claude/assets';
import { CODEX_SPRITES_CSS } from '../codex/assets';
import { renderZcodeWfFace } from '../zcode/icons';
import { BUILTIN_UI_PRESETS, createDefaultUiStudioConfig } from './presets';
import type {
  NativeCodeAnimMode,
  StepsDisplayMode,
  UiAnimSpeed,
  UiDensity,
  UiFontChoice,
  UiStudioConfig,
  UiStudioPalette,
  UiStudioPreset,
  UiThemeMode,
} from './types';

export interface UiStudioPanelDeps {
  getThemeMode: () => UiThemeMode;
  setThemeMode: (mode: UiThemeMode) => Promise<void>;
  getConfig: () => UiStudioConfig;
  updateConfig: (next: UiStudioConfig) => void;
  showToast: (msg: string) => void;
  buildCustomCssSection?: () => HTMLElement;
}

const STUDIO_PANEL_STYLE_ID = 'agy-ui-studio-panel-css';

function clampHex(hex: string, fallback: string): string {
  const clean = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    const [, r, g, b] = clean;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function adjustHex(hex: string, delta: number): string {
  const h = clampHex(hex, '#141518').slice(1);
  const ch = (i: number) => Math.max(0, Math.min(255, parseInt(h.slice(i, i + 2), 16) + delta));
  return '#' + [ch(0), ch(2), ch(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function ensurePanelStyles(): void {
  const existing = document.getElementById(STUDIO_PANEL_STYLE_ID);
  if (existing) existing.remove();
  const style = document.createElement('style');
  style.id = STUDIO_PANEL_STYLE_ID;
  style.textContent = CODEX_SPRITES_CSS + `
#agy-ui-plus-panel {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif;
  color: var(--foreground, #f0f1f4);
  background: var(--background, #121316);
  -webkit-font-smoothing: antialiased;
}
#agy-ui-plus-panel * { box-sizing: border-box; }
#agy-ui-plus-panel .uis-wrap {
  max-width: 740px;
  margin: 0 auto;
  padding: 26px 28px 64px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
#agy-ui-plus-panel .uis-head h2 {
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.015em;
  margin: 0 0 4px;
}
#agy-ui-plus-panel .uis-head p {
  font-size: 12.5px;
  color: var(--muted-foreground, #8e939e);
  margin: 0;
}
#agy-ui-plus-panel .uis-sec {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
#agy-ui-plus-panel .uis-sec-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 2px;
}
#agy-ui-plus-panel .uis-sec-title {
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted-foreground, #8e939e);
}
#agy-ui-plus-panel .uis-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
#agy-ui-plus-panel .uis-ghost-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px;
  border-radius: 7px;
  border: 1px solid rgba(255,255,255,0.09);
  background: rgba(255,255,255,0.03);
  color: #c7cbd4;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease, transform 100ms ease;
}
#agy-ui-plus-panel .uis-ghost-btn:hover {
  background: rgba(255,255,255,0.08);
  border-color: rgba(255,255,255,0.16);
  color: #ffffff;
}
#agy-ui-plus-panel .uis-ghost-btn:active { transform: scale(0.97); }
#agy-ui-plus-panel .uis-ghost-btn.solid {
  background: #f0f1f4;
  border-color: transparent;
  color: #111215;
}
#agy-ui-plus-panel .uis-ghost-btn.solid:hover { background: #ffffff; color: #0a0b0d; }

#agy-ui-plus-panel .uis-card {
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 12px;
  background: rgba(255,255,255,0.02);
  overflow: hidden;
}
#agy-ui-plus-panel .uis-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 11px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
#agy-ui-plus-panel .uis-row:last-child { border-bottom: none; }
#agy-ui-plus-panel .uis-row-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
#agy-ui-plus-panel .uis-row-title { font-size: 13px; font-weight: 500; color: var(--foreground, #f0f1f4); }
#agy-ui-plus-panel .uis-row-desc { font-size: 12px; color: var(--muted-foreground, #8e939e); }

/* Native-restrained select */
#agy-ui-plus-panel .uis-select {
  background: rgba(255,255,255,0.045);
  border: 1px solid rgba(255,255,255,0.11);
  border-radius: 8px;
  color: var(--foreground, #f0f1f4);
  font-size: 12.5px;
  padding: 5px 10px;
  outline: none;
  cursor: pointer;
}
#agy-ui-plus-panel .uis-select:hover { border-color: rgba(255,255,255,0.2); }
#agy-ui-plus-panel .uis-select option { background: #18191d; color: #f0f1f4; }

/* Restrained monochrome switch */
#agy-ui-plus-panel .uis-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}
#agy-ui-plus-panel .uis-switch input {
  width: 34px;
  height: 19px;
  appearance: none;
  background: rgba(255,255,255,0.14);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 999px;
  position: relative;
  cursor: pointer;
  transition: background-color 150ms cubic-bezier(0.23, 1, 0.32, 1);
}
#agy-ui-plus-panel .uis-switch input::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: #d1d5db;
  transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1), background-color 150ms ease;
}
#agy-ui-plus-panel .uis-switch input:checked {
  background: #e5e7eb;
  border-color: transparent;
}
#agy-ui-plus-panel .uis-switch input:checked::after {
  transform: translateX(15px);
  background: #111215;
}

/* Custom precision slider (no default Chrome blue!) */
#agy-ui-plus-panel .uis-range {
  display: flex;
  align-items: center;
  gap: 10px;
}
#agy-ui-plus-panel .uis-range input[type="range"] {
  -webkit-appearance: none;
  appearance: none;
  width: 136px;
  height: 4px;
  border-radius: 999px;
  background: rgba(255,255,255,0.14);
  outline: none;
  cursor: pointer;
}
#agy-ui-plus-panel .uis-range input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: #f3f4f6;
  border: 1px solid rgba(0,0,0,0.35);
  box-shadow: 0 1px 3px rgba(0,0,0,0.45);
  transition: transform 100ms ease;
}
#agy-ui-plus-panel .uis-range input[type="range"]::-webkit-slider-thumb:hover { transform: scale(1.12); }
#agy-ui-plus-panel .uis-range-val {
  min-width: 34px;
  text-align: right;
  font-size: 11.5px;
  font-family: ui-monospace, Consolas, monospace;
  color: var(--muted-foreground, #8e939e);
}

/* Visual Theme Preset Thumbnail Cards */
#agy-ui-plus-panel .uis-preset-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
#agy-ui-plus-panel .uis-preset-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.08);
  background: rgba(255,255,255,0.02);
  color: inherit;
  cursor: pointer;
  text-align: left;
  transition: border-color 140ms ease, background-color 140ms ease, transform 120ms ease;
}
#agy-ui-plus-panel .uis-preset-card:hover {
  border-color: rgba(255,255,255,0.2);
  background: rgba(255,255,255,0.04);
}
#agy-ui-plus-panel .uis-preset-card.active {
  border-color: rgba(255,255,255,0.55);
  background: rgba(255,255,255,0.055);
}
#agy-ui-plus-panel .uis-thumb {
  height: 54px;
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  border: 1px solid rgba(255,255,255,0.08);
}
#agy-ui-plus-panel .uis-thumb-sb {
  width: 28%;
  padding: 6px 5px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
#agy-ui-plus-panel .uis-thumb-line {
  height: 3px;
  border-radius: 99px;
  opacity: 0.45;
}
#agy-ui-plus-panel .uis-thumb-main {
  flex: 1;
  padding: 6px 7px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
#agy-ui-plus-panel .uis-thumb-comp {
  height: 15px;
  border-radius: 4px;
  padding: 2px 4px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
#agy-ui-plus-panel .uis-thumb-dot {
  width: 7px;
  height: 7px;
  border-radius: 99px;
}
#agy-ui-plus-panel .uis-preset-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 500;
  padding: 0 2px;
}
#agy-ui-plus-panel .uis-preset-del {
  opacity: 0.55;
  font-size: 13px;
  line-height: 1;
  padding: 0 3px;
}
#agy-ui-plus-panel .uis-preset-del:hover { opacity: 1; color: #ff6159; }

/* Token Color Swatch + Hex Input Matrix (Zero ugly browser color boxes!) */
#agy-ui-plus-panel .uis-tokens-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
#agy-ui-plus-panel .uis-token-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  border-right: 1px solid rgba(255,255,255,0.05);
}
#agy-ui-plus-panel .uis-token-cell:nth-child(2n) { border-right: none; }
#agy-ui-plus-panel .uis-token-cell:nth-last-child(-n+2) { border-bottom: none; }
#agy-ui-plus-panel .uis-token-name { font-size: 12.5px; color: #d5d8df; }
#agy-ui-plus-panel .uis-token-ctrl {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 3px 7px 3px 4px;
  border-radius: 7px;
  border: 1px solid rgba(255,255,255,0.09);
  background: rgba(0,0,0,0.22);
}
#agy-ui-plus-panel .uis-swatch-btn {
  position: relative;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  border: 1px solid rgba(255,255,255,0.22);
  overflow: hidden;
  cursor: pointer;
  flex: none;
}
#agy-ui-plus-panel .uis-swatch-btn input[type="color"] {
  position: absolute;
  inset: -4px;
  width: 28px;
  height: 28px;
  opacity: 0;
  cursor: pointer;
}
#agy-ui-plus-panel .uis-hex-input {
  width: 62px;
  background: transparent;
  border: none;
  color: #c7cbd4;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 11.5px;
  outline: none;
  text-transform: uppercase;
}
#agy-ui-plus-panel .uis-hex-input:focus { color: #ffffff; }

/* Live Demo Boxes */
#agy-ui-plus-panel .uis-demo {
  margin: 12px 14px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.08);
  background: rgba(0,0,0,0.26);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
#agy-ui-plus-panel .uis-demo-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted-foreground, #8e939e);
}
#agy-ui-plus-panel .uis-shimmer {
  font-size: 13px;
  font-weight: 500;
  background: linear-gradient(90deg, #8b93a2 20%, #ffffff 50%, #8b93a2 80%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: uis-shimmer 2s linear infinite;
}
#agy-ui-plus-panel .uis-shimmer.off { animation: none; background: none; color: #8e939e; }
@keyframes uis-shimmer {
  0% { background-position: 150% 0; }
  100% { background-position: -50% 0; }
}
#agy-ui-plus-panel .uis-dot {
  width: 8px;
  height: 8px;
  border-radius: 99px;
  display: inline-block;
  animation: uis-pulse 1.5s ease-in-out infinite;
}
#agy-ui-plus-panel .uis-dot.off { animation: none; opacity: 0.5; }
@keyframes uis-pulse {
  0%, 100% { opacity: 0.45; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.15); }
}
#agy-ui-plus-panel .uis-step-demo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 11px;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.08);
  background: rgba(255,255,255,0.03);
  font-size: 12.5px;
  color: #d5d8df;
}
#agy-ui-plus-panel .uis-step-demo.codex { background: #1c1c1c; border-color: rgba(255,255,255,0.08); }
#agy-ui-plus-panel .uis-step-demo.claude { background: #20201f; border-color: hsla(51, 16.5%, 84.5%, 0.14); border-radius: 8px; }

/* Rich Visual Animation Gallery Cards */
#agy-ui-plus-panel .uis-anim-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
#agy-ui-plus-panel .uis-anim-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.08);
  background: rgba(0,0,0,0.22);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}
#agy-ui-plus-panel .uis-anim-card:hover { border-color: rgba(255,255,255,0.2); background: rgba(255,255,255,0.035); }
#agy-ui-plus-panel .uis-anim-card.active { border-color: rgba(255,255,255,0.55); background: rgba(255,255,255,0.055); }
#agy-ui-plus-panel .uis-anim-card.full-span { grid-column: 1 / -1; }
#agy-ui-plus-panel .uis-anim-stage {
  height: 46px;
  border-radius: 8px;
  background: rgba(255,255,255,0.025);
  border: 1px solid rgba(255,255,255,0.06);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  overflow: hidden;
  --wf-face-body: #38bdf8;
  --wf-face-eye: #0f172a;
}
#agy-ui-plus-panel .agy-zc-wf-face { overflow: visible; flex-shrink: 0; }
#agy-ui-plus-panel .agy-zc-wf-face .wf-face-closed { opacity: 0; }
#agy-ui-plus-panel .agy-zc-wf-face[data-motion="float"] .wf-face-bounce {
  animation: uis-wf-float 0.85s ease-in-out infinite;
}
@keyframes uis-wf-float {
  0%, 100% { transform: translateY(0); }
  35% { transform: translateY(-0.9px); }
  70% { transform: translateY(0.7px); }
}
#agy-ui-plus-panel .uis-anim-card-title { font-size: 12.5px; font-weight: 500; color: #f0f1f4; }
#agy-ui-plus-panel .uis-anim-card-sub { font-size: 11px; color: #8e939e; }
#agy-ui-plus-panel .uis-native-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 3px;
  height: 16px;
}
#agy-ui-plus-panel .uis-native-bars i {
  display: block;
  width: 3px;
  border-radius: 99px;
  background: #e5e7eb;
  animation: uis-bar-wave 1.1s ease-in-out infinite;
}
#agy-ui-plus-panel .uis-native-bars i:nth-child(2) { animation-delay: 0.18s; }
#agy-ui-plus-panel .uis-native-bars i:nth-child(3) { animation-delay: 0.36s; }
@keyframes uis-bar-wave {
  0%, 100% { height: 5px; opacity: 0.45; }
  50% { height: 16px; opacity: 1; }
}
#agy-ui-plus-panel .uis-claude-flipbook {
  width: 22px;
  height: 22px;
  flex: none;
  overflow: hidden;
  display: inline-flex;
  color: #d97757;
}
#agy-ui-plus-panel .uis-claude-flipbook > span {
  display: block;
  width: 22px;
  height: calc(22px * var(--frames, 15));
  will-change: transform;
  animation: uis-claude-strip calc(var(--frames, 15) * var(--speed, 100ms)) steps(var(--frames, 15), end) infinite;
}
#agy-ui-plus-panel .uis-claude-flipbook.off > span { animation: none; opacity: 0.45; }
#agy-ui-plus-panel .uis-claude-flipbook svg {
  display: block;
  width: 22px;
  height: calc(22px * var(--frames, 15));
  fill: currentColor;
}
@keyframes uis-claude-strip {
  from { transform: translateY(0); }
  to { transform: translateY(-100%); }
}
#agy-ui-plus-panel .uis-steps-timeline {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
#agy-ui-plus-panel .uis-step-line {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.07);
  background: rgba(255,255,255,0.025);
  font-size: 12px;
  color: #d5d8df;
}
#agy-ui-plus-panel .uis-step-line.codex { background: #1c1c1c; border-radius: 10px; }
#agy-ui-plus-panel .uis-step-line.claude { background: #20201f; border-color: hsla(51, 16.5%, 84.5%, 0.14); }
#agy-ui-plus-panel .uis-step-line.minimal { background: transparent; border-color: transparent; padding: 3px 4px; }
#agy-ui-plus-panel .uis-step-spin {
  width: 12px;
  height: 12px;
  border-radius: 99px;
  border: 1.8px solid rgba(255,255,255,0.18);
  border-top-color: #f0f1f4;
  flex: none;
  animation: uis-spin 0.85s linear infinite;
}
#agy-ui-plus-panel .uis-step-spin.off { animation: none; border-top-color: rgba(255,255,255,0.4); }
@keyframes uis-spin { to { transform: rotate(360deg); } }
#agy-ui-plus-panel .uis-step-line.entering {
  animation: uis-step-fade 2.4s ease-in-out infinite;
}
#agy-ui-plus-panel .uis-step-line.entering.off { animation: none; }
@keyframes uis-step-fade {
  0%, 100% { opacity: 0.45; transform: translateY(2px); }
  35%, 75% { opacity: 1; transform: translateY(0); }
}
`;
  document.head.append(style);
}

function makeToggle(checked: boolean, onChange: (v: boolean) => void): HTMLElement {
  const label = document.createElement('label');
  label.className = 'uis-switch';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  label.append(input);
  return label;
}

function makeSelect<T extends string>(
  options: Array<{ value: T; label: string }>,
  current: T,
  onChange: (v: T) => void,
): HTMLSelectElement {
  const sel = document.createElement('select');
  sel.className = 'uis-select';
  for (const opt of options) {
    const o = document.createElement('option');
    o.value = opt.value;
    o.textContent = opt.label;
    o.selected = opt.value === current;
    sel.append(o);
  }
  sel.addEventListener('change', () => onChange(sel.value as T));
  return sel;
}

function makeRow(title: string, desc: string, control: HTMLElement): HTMLElement {
  const row = document.createElement('div');
  row.className = 'uis-row';
  const info = document.createElement('div');
  info.className = 'uis-row-info';
  const t = document.createElement('div');
  t.className = 'uis-row-title';
  t.textContent = title;
  const d = document.createElement('div');
  d.className = 'uis-row-desc';
  d.textContent = desc;
  info.append(t, d);
  row.append(info, control);
  return row;
}

function makeRange(value: number, min: number, max: number, unit: string, onChange: (v: number) => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'uis-range';
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.value = String(value);
  const out = document.createElement('span');
  out.className = 'uis-range-val';
  out.textContent = `${value}${unit}`;
  input.addEventListener('input', () => {
    const n = Number(input.value);
    out.textContent = `${n}${unit}`;
    onChange(n);
  });
  wrap.append(input, out);
  return wrap;
}

export function renderUiStudioPanel(panel: HTMLElement, deps: UiStudioPanelDeps): void {
  ensurePanelStyles();
  const mode = deps.getThemeMode();
  const cfg = deps.getConfig();
  const isClaude = mode === 'claude';
  const isCodex = mode === 'codex';
  const isZcode = mode === 'zcode';
  const isNative = !isClaude && !isCodex && !isZcode;

  panel.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'uis-wrap';

  const header = document.createElement('div');
  header.className = 'uis-head';
  header.innerHTML = `<h2>UI Studio</h2><p>Темы, палитры и пресеты дефолтного Antigravity, анимации работы кода и Steps.</p>`;
  wrap.append(header);

  const rerender = () => renderUiStudioPanel(panel, deps);
  const patch = (updater: (draft: UiStudioConfig) => void, refreshUi = true) => {
    const next: UiStudioConfig = {
      ...deps.getConfig(),
      palette: { ...deps.getConfig().palette },
      claudeAnim: { ...deps.getConfig().claudeAnim },
      codexAnim: { ...deps.getConfig().codexAnim },
      customPresets: [...deps.getConfig().customPresets],
    };
    updater(next);
    deps.updateConfig(next);
    if (refreshUi) rerender();
  };

  // ─── 1. Base Interface & Motion Speed ──────────────────────────────────
  const baseSec = document.createElement('div');
  baseSec.className = 'uis-sec';
  baseSec.innerHTML = `<div class="uis-sec-bar"><span class="uis-sec-title">Базовый интерфейс</span></div>`;
  const baseCard = document.createElement('div');
  baseCard.className = 'uis-card';
  baseCard.append(
    makeRow(
      'Интерфейс (UI)',
      'Оригинальный Antigravity или реверснутые 1:1 Claude Desktop 4.29 / Codex Desktop 26.1120 / ZCode 3.16.',
      makeSelect<UiThemeMode>(
        [
          { value: 'antigravity', label: 'Antigravity (Original)' },
          { value: 'antigravity-flatnew', label: 'Antigravity FlatNew' },
          { value: 'claude', label: 'Claude Desktop (CDS v2)' },
          { value: 'codex', label: 'Codex Desktop (v26.1120)' },
          { value: 'zcode', label: 'ZCode Desktop (v3.16.3)' },
        ],
        mode === 'antigravity-old' ? 'antigravity' : mode,
        async (val) => {
          await deps.setThemeMode(val);
          rerender();
        },
      ),
    ),
    makeRow(
      'Скорость анимаций',
      'Темп переходов и микроанимаций интерфейса.',
      makeSelect<UiAnimSpeed>(
        [
          { value: 'reduced', label: 'Reduced' },
          { value: 'normal', label: 'Normal (оригинал)' },
          { value: 'snappy', label: 'Snappy' },
        ],
        cfg.animationSpeed,
        (v) => patch((d) => { d.animationSpeed = v; }),
      ),
    ),
  );
  baseSec.append(baseCard);
  wrap.append(baseSec);

  // ─── 2. Default Antigravity Palette & Visual Presets ───────────────────
  const palSec = document.createElement('div');
  palSec.className = 'uis-sec';
  const palBar = document.createElement('div');
  palBar.className = 'uis-sec-bar';
  const palTitle = document.createElement('span');
  palTitle.className = 'uis-sec-title';
  palTitle.textContent = 'Палитра и пресеты · Antigravity';
  const palActions = document.createElement('div');
  palActions.className = 'uis-actions';

  const makeActionBtn = (text: string, onClick: () => void, solid = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `uis-ghost-btn ${solid ? 'solid' : ''}`;
    b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  };

  palActions.append(
    makeActionBtn('Авто-гармония', () => {
      patch((d) => {
        d.paletteEnabled = true;
        d.activePresetId = 'custom';
        d.palette.sidebar = adjustHex(d.palette.canvas, -7);
        d.palette.composer = adjustHex(d.palette.canvas, 11);
        d.palette.border = adjustHex(d.palette.canvas, 24);
      });
      deps.showToast('Поверхности выровнены от базового фона');
    }),
    makeActionBtn('Импорт', async () => {
      const raw = await askText('Вставьте JSON пресета:');
      if (!raw) return;
      try {
        const data = JSON.parse(raw);
        patch((d) => {
          d.paletteEnabled = true;
          d.activePresetId = 'imported';
          if (data.palette) d.palette = { ...d.palette, ...data.palette };
          if (typeof data.radiusComposer === 'number') d.radiusComposer = data.radiusComposer;
          if (typeof data.radiusRow === 'number') d.radiusRow = data.radiusRow;
          if (data.density) d.density = data.density;
          if (data.fontFamily) d.fontFamily = data.fontFamily;
          if (typeof data.popoverBlur === 'number') d.popoverBlur = data.popoverBlur;
        });
        deps.showToast('Пресет импортирован');
      } catch {
        deps.showToast('Некорректный JSON');
      }
    }),
    makeActionBtn('Экспорт', async () => {
      const json = JSON.stringify({ palette: cfg.palette, radiusComposer: cfg.radiusComposer, radiusRow: cfg.radiusRow, density: cfg.density, fontFamily: cfg.fontFamily, popoverBlur: cfg.popoverBlur }, null, 2);
      try {
        await navigator.clipboard.writeText(json);
        deps.showToast('JSON пресета скопирован');
      } catch {
        void askText('Скопируйте JSON пресета:', json);
      }
    }),
    makeActionBtn('Сброс', () => {
      const def = createDefaultUiStudioConfig();
      def.customPresets = cfg.customPresets;
      deps.updateConfig(def);
      rerender();
      deps.showToast('Сброшено к оригиналу Antigravity');
    }),
    makeActionBtn('+ Пресет', async () => {
      const name = (await askText('Название пресета:', 'My Theme'))?.trim();
      if (!name) return;
      const id = 'custom-' + Date.now();
      patch((d) => {
        d.customPresets.push({
          id,
          name,
          paletteEnabled: true,
          palette: { ...d.palette },
          radiusComposer: d.radiusComposer,
          radiusRow: d.radiusRow,
          density: d.density,
          fontFamily: d.fontFamily,
          popoverBlur: d.popoverBlur,
        });
        d.activePresetId = id;
        d.paletteEnabled = true;
      });
      deps.showToast(`Пресет «${name}» сохранён`);
    }, true),
  );
  palBar.append(palTitle, palActions);
  palSec.append(palBar);

  const palCard = document.createElement('div');
  palCard.className = 'uis-card';

  palCard.append(
    makeRow(
      'Кастомная палитра и геометрия',
      isNative
        ? 'Применяется сразу к дефолтному Antigravity без затрагивания Claude / Codex.'
        : 'Выбран кастомный UI — пресет применится при переключении на Antigravity.',
      makeToggle(cfg.paletteEnabled, (v) => patch((d) => { d.paletteEnabled = v; })),
    ),
  );

  // Visual thumbnail preset cards (3-column grid)
  const presetGrid = document.createElement('div');
  presetGrid.className = 'uis-preset-grid';
  const allPresets: UiStudioPreset[] = [...BUILTIN_UI_PRESETS, ...cfg.customPresets];
  for (const preset of allPresets) {
    const p = preset.palette;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `uis-preset-card ${cfg.activePresetId === preset.id ? 'active' : ''}`;
    card.innerHTML = `
      <div class="uis-thumb" style="background:${p.canvas};border-color:${p.border};">
        <div class="uis-thumb-sb" style="background:${p.sidebar};border-right:1px solid ${p.border};">
          <div class="uis-thumb-line" style="width:70%;background:${p.textPrimary};"></div>
          <div class="uis-thumb-line" style="width:90%;background:${p.textMuted};"></div>
          <div class="uis-thumb-line" style="width:55%;background:${p.textMuted};"></div>
        </div>
        <div class="uis-thumb-main">
          <div class="uis-thumb-line" style="width:62%;background:${p.textPrimary};"></div>
          <div class="uis-thumb-comp" style="background:${p.composer};border:1px solid ${p.border};">
            <span class="uis-thumb-dot" style="background:${p.accent};"></span>
          </div>
        </div>
      </div>
      <div class="uis-preset-meta"><span>${escapeHtmlText(preset.name)}</span></div>
    `;
    card.addEventListener('click', () => {
      patch((d) => {
        d.activePresetId = preset.id;
        d.paletteEnabled = preset.paletteEnabled;
        d.palette = { ...preset.palette };
        d.radiusComposer = preset.radiusComposer;
        d.radiusRow = preset.radiusRow;
        d.density = preset.density;
        d.fontFamily = preset.fontFamily;
        d.popoverBlur = preset.popoverBlur;
      });
      deps.showToast(`Пресет «${preset.name}»`);
    });
    if (!preset.builtin) {
      const del = document.createElement('span');
      del.className = 'uis-preset-del';
      del.textContent = '×';
      del.title = 'Удалить пресет';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        patch((d) => {
          d.customPresets = d.customPresets.filter((item) => item.id !== preset.id);
          if (d.activePresetId === preset.id) d.activePresetId = 'custom';
        });
      });
      card.querySelector('.uis-preset-meta')?.append(del);
    }
    presetGrid.append(card);
  }
  palCard.append(presetGrid);

  // Clean 2-column Swatch + Editable HEX token matrix
  const tokenFields: Array<{ key: keyof UiStudioPalette; label: string }> = [
    { key: 'canvas', label: 'Фон (Canvas)' },
    { key: 'sidebar', label: 'Сайдбар' },
    { key: 'composer', label: 'Композитор' },
    { key: 'accent', label: 'Акцент' },
    { key: 'textPrimary', label: 'Основной текст' },
    { key: 'textMuted', label: 'Вторичный текст' },
    { key: 'border', label: 'Бордеры' },
  ];
  const tokenGrid = document.createElement('div');
  tokenGrid.className = 'uis-tokens-grid';
  for (const field of tokenFields) {
    const cell = document.createElement('div');
    cell.className = 'uis-token-cell';
    const name = document.createElement('span');
    name.className = 'uis-token-name';
    name.textContent = field.label;

    const ctrl = document.createElement('div');
    ctrl.className = 'uis-token-ctrl';

    const swatch = document.createElement('label');
    swatch.className = 'uis-swatch-btn';
    swatch.style.backgroundColor = cfg.palette[field.key];
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = cfg.palette[field.key];
    swatch.append(picker);

    const hexInput = document.createElement('input');
    hexInput.type = 'text';
    hexInput.className = 'uis-hex-input';
    hexInput.maxLength = 7;
    hexInput.value = cfg.palette[field.key];

    const applyColor = (raw: string) => {
      const valid = clampHex(raw, cfg.palette[field.key]);
      swatch.style.backgroundColor = valid;
      picker.value = valid;
      hexInput.value = valid;
      patch((d) => {
        d.paletteEnabled = true;
        d.activePresetId = 'custom';
        d.palette[field.key] = valid;
      }, false);
    };
    picker.addEventListener('input', () => applyColor(picker.value));
    hexInput.addEventListener('change', () => applyColor(hexInput.value));

    ctrl.append(swatch, hexInput);
    cell.append(name, ctrl);
    tokenGrid.append(cell);
  }
  palCard.append(tokenGrid);

  palCard.append(
    makeRow('Радиус композитора', 'Скругление поля ввода (0–28px).', makeRange(cfg.radiusComposer, 0, 28, 'px', (v) => patch((d) => { d.paletteEnabled = true; d.radiusComposer = v; }, false))),
    makeRow('Радиус строк сайдбара', 'Скругление тредов и проектов (0–16px).', makeRange(cfg.radiusRow, 0, 16, 'px', (v) => patch((d) => { d.paletteEnabled = true; d.radiusRow = v; }, false))),
    makeRow('Размытие поповеров (Blur)', 'Backdrop blur для меню и диалогов (0–20px).', makeRange(cfg.popoverBlur, 0, 20, 'px', (v) => patch((d) => { d.paletteEnabled = true; d.popoverBlur = v; }, false))),
    makeRow(
      'Плотность и шрифт',
      'Высота строк списка чатов и гарнитура дефолтного UI.',
      (() => {
        const g = document.createElement('div');
        g.style.cssText = 'display:flex;gap:8px;';
        g.append(
          makeSelect<UiDensity>(
            [
              { value: 'compact', label: 'Compact' },
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'spacious', label: 'Spacious' },
            ],
            cfg.density,
            (v) => patch((d) => { d.paletteEnabled = true; d.density = v; }),
          ),
          makeSelect<UiFontChoice>(
            [
              { value: 'native', label: 'Native Font' },
              { value: 'anthropic', label: 'AnthropicSans' },
              { value: 'openai', label: 'OpenAISans' },
              { value: 'system', label: 'System UI' },
              { value: 'mono', label: 'Monospace' },
            ],
            cfg.fontFamily,
            (v) => patch((d) => { d.paletteEnabled = true; d.fontFamily = v; }),
          ),
        );
        return g;
      })(),
    ),
  );
  palSec.append(palCard);
  wrap.append(palSec);

  // ─── 3. Code Work Animations (Adapted per UI + Live Preview) ───────────
  const animSec = document.createElement('div');
  animSec.className = 'uis-sec';
  const uiLabel = isClaude ? 'Claude Desktop' : isCodex ? 'Codex Desktop' : isZcode ? 'ZCode Desktop' : mode === 'antigravity-flatnew' ? 'Antigravity FlatNew' : 'Antigravity';
  animSec.innerHTML = `<div class="uis-sec-bar"><span class="uis-sec-title">Анимации работы кода · ${uiLabel}</span></div>`;
  const animCard = document.createElement('div');
  animCard.className = 'uis-card';

  const claudeSprite = CLAUDE_ACTIVITY_SPRITES.shimmer;
  const claudeFlipbookHtml = (off = false) =>
    `<span class="uis-claude-flipbook ${off ? 'off' : ''}" style="--frames:${claudeSprite.frameCount};--speed:${claudeSprite.speed}ms;" aria-hidden="true"><span>${claudeSprite.svg}</span></span>`;

  const demoBox = document.createElement('div');
  demoBox.className = 'uis-demo';
  if (isClaude) {
    demoBox.innerHTML = `
      <div class="uis-demo-top"><span>Live Preview · Claude CDS v2</span><span style="color:#d97757;">Original 15-frame Flipbook</span></div>
      <div style="display:flex;align-items:center;gap:12px;padding:4px 0;">
        ${claudeFlipbookHtml(!cfg.claudeAnim.shimmer)}
        <span class="uis-shimmer ${cfg.claudeAnim.shimmer ? '' : 'off'}">Working on it…</span>
      </div>`;
    animCard.append(
      demoBox,
      makeRow('Анимация лого Claude + шиммер (во время работы)', 'Фирменный флипбук звёздочки Claude (cds-flipbook) и шиммер текста статуса.', makeToggle(cfg.claudeAnim.shimmer, (v) => patch((d) => { d.claudeAnim.shimmer = v; }))),
      makeRow('Маскот Clawd на окне композитора (idle)', 'Пиксельный Clawd над полем ввода в простое; прячется при наборе текста.', makeToggle(cfg.claudeAnim.clawd, (v) => patch((d) => { d.claudeAnim.clawd = v; }))),
      makeRow('Плавный Fade-In стриминга текста', 'Мягкое проявление новых абзацев ответа.', makeToggle(cfg.claudeAnim.streamingFade, (v) => patch((d) => { d.claudeAnim.streamingFade = v; }))),
      makeRow('CDS v2 микроанимации', 'Выезд меню cds-reveal-in и тактильное сжатие кнопок.', makeToggle(cfg.claudeAnim.microMotion, (v) => patch((d) => { d.claudeAnim.microMotion = v; }))),
    );
  } else if (isCodex) {
    let activeSprite = 'code-thinking';
    const sprites = [
      { id: 'code-thinking', label: 'Thinking' },
      { id: 'code-searching', label: 'Searching' },
      { id: 'computer', label: 'Terminal' },
      { id: 'reading', label: 'Reading' },
      { id: 'web-search', label: 'Web' },
    ];
    const renderCodexDemo = () => {
      demoBox.innerHTML = `
        <div class="uis-demo-top"><span>Live Preview · Codex WebP Sprites</span><span>${activeSprite}</span></div>
        <div style="display:flex;align-items:center;gap:12px;padding:4px 0;">
          ${cfg.codexAnim.sprites ? `<span class="codex-sprite-icon codex-sprite-${activeSprite}" style="width:26px;height:26px;display:inline-flex;flex:none;"><span class="codex-sprite-viewport"><span class="codex-sprite-rows"><span class="codex-sprite-frames"></span></span></span></span>` : `<span class="uis-dot ${cfg.codexAnim.pulsingDot ? '' : 'off'}" style="background:#fff;"></span>`}
          <span class="uis-shimmer ${cfg.codexAnim.shimmer ? '' : 'off'}">Running command &amp; verifying diff…</span>
        </div>`;
      const chips = document.createElement('div');
      chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;';
      for (const s of sprites) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `uis-ghost-btn ${s.id === activeSprite ? 'solid' : ''}`;
        b.textContent = s.label;
        b.addEventListener('click', () => { activeSprite = s.id; renderCodexDemo(); });
        chips.append(b);
      }
      demoBox.append(chips);
    };
    renderCodexDemo();
    animCard.append(
      demoBox,
      makeRow('WebP-спрайты работы кода (5 видов)', 'Анимированные иконки thinking / searching / terminal / reading / web-search.', makeToggle(cfg.codexAnim.sprites, (v) => patch((d) => { d.codexAnim.sprites = v; }))),
      makeRow('Шиммер статуса (codex-loading-shimmer)', 'Бегущий градиент по тексту текущего действия.', makeToggle(cfg.codexAnim.shimmer, (v) => patch((d) => { d.codexAnim.shimmer = v; }))),
      makeRow('Пульсирующая точка активного треда', 'Индикатор token-pulsing-dot на запущенном чате.', makeToggle(cfg.codexAnim.pulsingDot, (v) => patch((d) => { d.codexAnim.pulsingDot = v; }))),
      makeRow('Пружинные микроанимации (--ease-spring-snappy)', 'Выезд меню и физическая пружина Codex.', makeToggle(cfg.codexAnim.springMotion, (v) => patch((d) => { d.codexAnim.springMotion = v; }))),
    );
  } else if (isZcode) {
    demoBox.innerHTML = `
      <div class="uis-demo-top"><span>Live Preview · ZCode 3.16.3</span><span style="color:#38bdf8;">wf-face + Thought Bubbles</span></div>
      <div style="display:flex;align-items:center;gap:10px;padding:4px 0;">
        ${cfg.codexAnim.sprites ? renderZcodeWfFace('focused', 4, 'float', 22) : `<span class="uis-dot ${cfg.codexAnim.shimmer ? '' : 'off'}" style="background:#38bdf8;"></span>`}
        <span class="uis-shimmer ${cfg.codexAnim.shimmer ? '' : 'off'}">Editing files &amp; running verification…</span>
      </div>`;
    animCard.append(
      demoBox,
      makeRow('Маскот субагента wf-face', 'Оригинальный 20×20 анимированный аватар ZCode во время работы агента.', makeToggle(cfg.codexAnim.sprites, (v) => patch((d) => { d.codexAnim.sprites = v; }))),
      makeRow('Шиммер и прогресс инструментов', 'Плавный градиент текста и полоса tool-call-progress-indeterminate.', makeToggle(cfg.codexAnim.shimmer, (v) => patch((d) => { d.codexAnim.shimmer = v; }))),
    );
  } else {
    // Top full-width card (2 columns) for Antigravity Native + 2x2 grid below (Codex, Claude, ZCode, Off)
    const gallery = document.createElement('div');
    gallery.className = 'uis-anim-grid';
    const cards: Array<{ id: NativeCodeAnimMode; title: string; sub: string; stage: string; fullSpan?: boolean }> = [
      {
        id: 'native',
        title: 'Antigravity Native',
        sub: 'Родная анимация (по умолчанию)',
        fullSpan: true,
        stage: `<span class="uis-native-bars"><i></i><i></i><i></i></span><span class="uis-shimmer">Generating response…</span>`,
      },
      {
        id: 'codex-sprites',
        title: 'Codex Desktop',
        sub: '9 WebP-спрайтов + shimmer',
        stage: `<span class="codex-sprite-icon codex-sprite-code-thinking" style="width:24px;height:24px;display:inline-flex;flex:none;color:#f0f1f4;"><span class="codex-sprite-viewport"><span class="codex-sprite-rows"><span class="codex-sprite-frames"></span></span></span></span><span class="uis-shimmer">Writing code…</span>`,
      },
      {
        id: 'claude-clawd',
        title: 'Claude Desktop',
        sub: 'Оригинальный 15-кадровый флипбук + shimmer',
        stage: `${claudeFlipbookHtml(false)}<span class="uis-shimmer" style="background:linear-gradient(90deg,#9c9a92 20%,#faf9f5 50%,#9c9a92 80%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;">Working on it…</span>`,
      },
      {
        id: 'zcode-wf',
        title: 'ZCode Desktop',
        sub: 'Маскот wf-face + shimmer',
        stage: `${renderZcodeWfFace('focused', 4, 'float', 22)}<span class="uis-shimmer" style="background:linear-gradient(90deg,#7dd3fc 20%,#f8fafc 50%,#7dd3fc 80%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;">Editing files…</span>`,
      },
      {
        id: 'off',
        title: 'Без анимации',
        sub: 'Статичный минимализм',
        stage: `<span style="width:7px;height:7px;border-radius:99px;background:#6b7280;"></span><span style="font-size:12.5px;color:#8e939e;">Working…</span>`,
      },
    ];
    for (const item of cards) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `uis-anim-card${item.fullSpan ? ' full-span' : ''}${cfg.nativeCodeAnim === item.id ? ' active' : ''}`;
      card.dataset.animMode = item.id;
      card.innerHTML = `<div class="uis-anim-stage">${item.stage}</div><div><div class="uis-anim-card-title">${item.title}</div><div class="uis-anim-card-sub">${item.sub}</div></div>`;
      card.addEventListener('click', () => patch((d) => { d.nativeCodeAnim = item.id; }));
      gallery.append(card);
    }
    animCard.append(gallery);
  }
  animSec.append(animCard);
  wrap.append(animSec);

  // ─── 4. Universal STEPS Section ────────────────────────────────────────
  const stepsSec = document.createElement('div');
  stepsSec.className = 'uis-sec';
  stepsSec.innerHTML = `<div class="uis-sec-bar"><span class="uis-sec-title">Steps (шаги агента) · Все UI</span></div>`;
  const stepsCard = document.createElement('div');
  stepsCard.className = 'uis-card';

  const stepsDemo = document.createElement('div');
  stepsDemo.className = 'uis-demo';
  const stepThemeCls = [isCodex ? 'codex' : isClaude ? 'claude' : '', cfg.stepsMode === 'minimal' ? 'minimal' : ''].filter(Boolean).join(' ');
  const offCls = cfg.stepsAnimated ? '' : 'off';
  // Mirror real Antigravity step triggers from the live transcript if available; otherwise show authentic Antigravity 2.40 disclosure rows
  const liveStepLabels = Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-testid="thinking-collapsible-trigger"], [data-testid="tool-group-collapsible"], [data-testid="worked-for-collapsible"]',
    ),
  )
    .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((txt) => txt.length > 0 && txt.length < 110)
    .slice(-3);
  const previewRows = liveStepLabels.length > 0
    ? liveStepLabels.map((txt, idx) => ({ text: txt, running: idx === liveStepLabels.length - 1 }))
    : [
        { text: 'Thought for 3s', running: false },
        { text: 'Analyzed workspace files', running: true },
        { text: 'Worked for 12s', running: false },
      ];
  const chevSvg = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:.55;margin-left:auto;flex:none;"><path d="M6 4l4 4-4 4"/></svg>';
  stepsDemo.innerHTML = `
    <div class="uis-demo-top"><span>Live Preview · Antigravity Steps (${uiLabel})</span><span>${cfg.stepsAnimated ? 'Animated' : 'Static'} · ${cfg.stepsMode}</span></div>
    <div class="uis-steps-timeline">
      ${previewRows.map((row, idx) => `
        <div class="uis-step-line ${stepThemeCls}${idx === 2 && cfg.stepsMode === 'enhanced' ? ` entering ${offCls}` : ''}">
          ${row.running ? `<span class="uis-step-spin ${offCls}"></span><span class="${cfg.stepsAnimated ? 'uis-shimmer' : ''}">${escapeHtmlText(row.text)}</span>` : `<span>${escapeHtmlText(row.text)}</span>`}
          ${chevSvg}
        </div>
      `).join('')}
    </div>`;
  stepsCard.append(
    stepsDemo,
    makeRow(
      'Анимация Steps',
      'По умолчанию включена как в оригинальном Antigravity независимо от UI. В Codex адаптирована под стиль Codex Desktop.',
      makeToggle(cfg.stepsAnimated, (v) => patch((d) => { d.stepsAnimated = v; })),
    ),
    makeRow(
      'Стиль отображения Steps',
      'Native Default — оригинал Antigravity; Enhanced — плавный выезд; Minimal — компактный.',
      makeSelect<StepsDisplayMode>(
        [
          { value: 'native', label: 'Native Default (ориг. Antigravity)' },
          { value: 'enhanced', label: 'Enhanced Motion' },
          { value: 'minimal', label: 'Minimal' },
        ],
        cfg.stepsMode,
        (v) => patch((d) => { d.stepsMode = v; }),
      ),
    ),
  );
  stepsSec.append(stepsCard);
  wrap.append(stepsSec);

  if (deps.buildCustomCssSection) wrap.append(deps.buildCustomCssSection());
  panel.append(wrap);
}

function escapeHtmlText(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Electron has no window.prompt(); inline modal replacement. */
function askText(message: string, initial = ''): Promise<string | null> {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;-webkit-app-region:no-drag';
    const box = document.createElement('div');
    box.style.cssText = 'background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:10px;padding:16px;width:420px;max-width:90vw;display:flex;flex-direction:column;gap:10px;font:13px system-ui,sans-serif';
    const label = document.createElement('div'); label.textContent = message;
    const input = document.createElement('textarea'); input.value = initial; input.rows = initial.length > 80 ? 8 : 1;
    input.style.cssText = 'width:100%;resize:vertical;background:#111;color:#eee;border:1px solid #555;border-radius:6px;padding:6px;font:12px ui-monospace,monospace';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
    const done = (v: string | null) => { overlay.remove(); resolve(v); };
    const mk = (txt: string, cb: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.style.cssText = 'padding:5px 14px;border-radius:6px;border:1px solid #555;background:#2a2a2a;color:#eee;cursor:pointer'; b.onclick = cb; return b; };
    row.append(mk('Cancel', () => done(null)), mk('OK', () => done(input.value)));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(null); else if (e.key === 'Enter' && !e.shiftKey && input.rows === 1) { e.preventDefault(); done(input.value); } });
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) done(null); });
    box.append(label, input, row); overlay.append(box); document.body.append(overlay); input.focus(); input.select();
  });
}
