import { UNIVERSAL_PROJECT_ICONS_CSS } from './projectIcons';
import { CLAUDE_ANTHROPICONS_CSS } from '../claude/icons';


/**
 * Shared project, chat row action, connector, and theme dialog styles.
 */
export const SHARED_THEME_UI_CSS = CLAUDE_ANTHROPICONS_CSS + UNIVERSAL_PROJECT_ICONS_CSS + `
body.agy-theme-codex [role="dialog"][aria-label="Settings"]:has([data-testid^="settings-nav-item-"]) {
  position:fixed!important; inset:36px 0 0!important; margin:0!important; transform:none!important; translate:none!important;
  width:100vw!important; height:calc(100dvh - 36px)!important; max-width:none!important; max-height:none!important;
  padding:0!important; border:0!important; border-radius:0!important; box-shadow:none!important; overflow:hidden!important;
  background:var(--cx-bg-main,var(--cds-surface-2,var(--background)))!important;
}
body.agy-theme-codex [role="dialog"] [data-agy-settings-layout] {height:100%!important; min-height:0; width:100%!important}
body.agy-theme-codex [role="dialog"] [data-agy-settings-sidebar] {
  --settings-width:clamp(175px,22vw,260px); width:var(--settings-width)!important; min-width:0!important; flex:0 0 var(--settings-width)!important;
  padding:0!important; box-sizing:border-box; overflow:hidden; scrollbar-width:thin;
}
[data-agy-settings-sidebar] .bg-sidebar {width:100%!important; min-width:0!important; flex:1 1 auto!important}
#agy-settings-back {display:flex; align-items:center; flex:none; height:40px; width:100%; white-space:pre; border:0; background:transparent; color:inherit; padding:0 9px; cursor:pointer; font:500 13px system-ui}
#agy-settings-back:hover {background:color-mix(in srgb,currentColor 7%,transparent); border-radius:8px}
body.agy-theme-codex [role="dialog"] [data-agy-settings-content] {
 min-width:0; flex:1 1 auto; overflow:auto; border:1px solid color-mix(in srgb,currentColor 8%,transparent); border-radius:12px 0 0 12px; scrollbar-width:thin;
}
body.agy-theme-codex [role="dialog"] [data-agy-settings-content] :is(.max-w-2xl,.max-w-3xl,.max-w-4xl,.max-w-5xl) {
 max-width:768px!important; margin-inline:auto!important;
}
body.agy-theme-codex [role="dialog"] [data-agy-settings-content] .p-6 {padding:28px clamp(16px,3vw,40px)!important}
body.agy-theme-codex [data-agy-settings-filtered] {display:none!important}
body.agy-theme-codex .agy-settings-nav-icon {width:16px;height:16px; flex:none}
body.agy-theme-codex [data-agy-settings-sidebar] [data-testid^="settings-nav-item-"] {min-height:30px; border-radius:8px; gap:9px; font-size:14px}


body.agy-theme-codex [role="dialog"][aria-label="Settings"] {
 --page-bg:var(--cx-bg-main,#101011); --page-line:color-mix(in srgb,currentColor 9%,transparent);
 --page-accent:#606acc;
}
body.agy-theme-codex [role="dialog"][aria-label="Settings"]:not(:where([data-light])) {background:var(--page-bg)!important}
body.agy-theme-codex:not([data-codex-preset="light"]) [role="dialog"][aria-label="Settings"] {--page-bg:#0f0f11;color:#e3e4e6}
body.agy-theme-codex [role="dialog"] :is([data-agy-settings-content],[data-agy-settings-sidebar],.bg-sidebar,.bg-background):where([data-agy-settings-sidebar], [data-agy-settings-content], [data-agy-settings-sidebar] *, [data-agy-settings-content] *) {background:var(--page-bg)!important}
body.agy-theme-codex [data-agy-settings-sidebar] h1 {margin:20px 8px 8px;font-size:14px;font-weight:600;color:var(--cx-text-muted)}
body.agy-theme-codex [data-agy-settings-sidebar] [data-agy-caption] {font-size:0!important}
body.agy-theme-codex [data-agy-caption]::after {content:attr(data-agy-caption);font:500 14px/20px 'Segoe UI',sans-serif}
body.agy-theme-codex [data-agy-settings-sidebar] input {border:1px solid color-mix(in srgb,currentColor 16%,transparent)!important;background:transparent!important;border-radius:18px!important;height:34px}
body.agy-theme-codex [data-agy-profile-source] {display:none!important}
#agy-settings-profile {position:relative;margin-top:30px;display:flex;align-items:center;gap:9px;width:100%;border:0;background:transparent;color:inherit;cursor:pointer;padding:10px 8px;font-size:14px}
#agy-settings-profile::before {content:attr(data-initial);background:#9853b2;color:white;display:grid;place-items:center;border-radius:50%;width:20px;height:20px;font-size:10px}
#agy-settings-profile::after {content:'↗';margin-left:auto;opacity:.55}
body.agy-theme-codex [data-agy-settings-sidebar] h1:has(+ #agy-settings-profile) {margin-top:0}
body.agy-theme-codex [data-agy-settings-content] :is(h1,.text-xl,.text-2xl) {font-size:24px!important;line-height:32px!important;font-weight:500!important}
body.agy-theme-codex [data-agy-settings-content] :is(.rounded-xl,.rounded-lg).border:has(.divide-y, .justify-between):not(button) {border:none!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}
body.agy-theme-codex [data-agy-settings-content] .divide-y > div {padding:14px 0!important;border-top:1px solid var(--page-line)!important}
body.agy-theme-codex [data-agy-settings-content] .text-muted-foreground {font-size:13px;line-height:19px}
body.agy-theme-codex [data-agy-settings-content] [role="switch"][aria-checked="true"] {background:var(--page-accent)!important}
body.agy-theme-codex [data-agy-settings-content] .grow.w-full:not(#agy-general-plus-panel) {margin-inline:auto;max-width:848px}
body.agy-theme-codex #agy-settings-back {padding-left:18px}
body.agy-theme-codex [data-agy-settings-sidebar] [data-testid^="settings-nav-item-"] {min-height:31px}
body.agy-theme-codex [data-agy-settings-sidebar] :is(.bg-sidebar-secondary,.agy-active-tab) {background:color-mix(in srgb,currentColor 8%,transparent)!important}
/* ─── Shared Project, Chat Row Actions, Connectors & Theme Dialogs ──────── */
.agy-mode-pill { display:inline-flex; align-items:center; gap:5px; }
[data-testid="conversation-row-sidebar"] { position:relative !important; }
.agy-chat-plus-btn {
  opacity:0; position:absolute; right:6px; top:50%; transform:translateY(-50%);
  width:22px; height:22px; border-radius:6px; border:none;
  background:transparent; color:inherit; display:inline-flex; align-items:center;
  justify-content:center; cursor:pointer; z-index:8; transition:opacity 0.12s ease, background 0.12s ease;
  padding:0; font-size:14px; line-height:1; box-shadow:none;
}
[data-testid="conversation-row-sidebar"]:hover .agy-chat-plus-btn,
.agy-chat-plus-btn:focus-visible { opacity:0.85; }
.agy-chat-plus-btn:hover { opacity:1; background:rgba(255,255,255,0.10); }
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) [data-agy-native-row-ui="true"],
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) [data-testid="conversation-row-sidebar"] button:not(.agy-chat-plus-btn),
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) [data-testid="conversation-row-sidebar"] > div:has(button:not(.agy-chat-plus-btn)) {
  display:none !important;
}
[data-agy-pinned="true"] [data-testid="conversation-row-sidebar"]::before,
[data-testid="conversation-row-sidebar"][data-agy-pinned="true"]::before {
  content:'★'; font-size:10px; color:#f0b44c; margin-right:5px; flex-shrink:0;
  width:auto !important; height:auto !important; background:transparent !important; border-radius:0 !important;
}
.agy-project-badge {
  display:inline-flex; align-items:center; justify-content:center;
  width:16px; height:16px; border-radius:4px; margin-right:6px; flex-shrink:0;
  font-size:10px; font-weight:700; color:#fff; vertical-align:middle;
}
.agy-claude-popover {
  position:fixed !important;
  z-index:999999 !important;
  display:flex !important;
  flex-direction:column !important;
  gap:2px !important;
  box-sizing:border-box !important;
  user-select:none !important;
  background:#1e1e1d;
  border:1px solid rgba(255,255,255,0.14);
  border-radius:10px;
  padding:6px;
  color:#eceef2;
  box-shadow:0 12px 32px rgba(0,0,0,0.48);
}
.agy-model-opt {
  display:flex !important;
  align-items:center !important;
  justify-content:space-between !important;
  width:100% !important;
  padding:7px 10px !important;
  border-radius:6px !important;
  border:none !important;
  background:transparent !important;
  color:inherit !important;
  font-size:13px !important;
  cursor:pointer !important;
  text-align:left !important;
  box-sizing:border-box !important;
  transition:background 0.12s ease !important;
}
.agy-model-opt:hover { background:rgba(255,255,255,0.06) !important; }
.agy-model-opt:disabled { opacity:0.5; cursor:not-allowed !important; }
.agy-model-opt-main { display:inline-flex; align-items:center; gap:9px; min-width:0; flex:1; }
.agy-model-opt-info { display:flex; flex-direction:column; gap:2px; min-width:0; }
.agy-model-brand-icon {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:14px;
  height:14px;
  flex-shrink:0;
  line-height:0;
}
.agy-model-brand-icon img,
.agy-model-brand-icon svg { display:block; width:14px; height:14px; object-fit:contain; }
.agy-model-brand-spacer { display:inline-block; visibility:hidden; }
#agy-pill-model,
#agy-zc-model-btn {
  display:inline-flex !important;
  align-items:center !important;
  gap:6px !important;
}
#agy-pill-model .agy-model-brand-icon,
#agy-zc-model-btn .agy-model-brand-icon {
  width:14px;
  height:14px;
}
#agy-pill-model .agy-model-brand-icon svg,
#agy-zc-model-btn .agy-model-brand-icon svg {
  width:14px;
  height:14px;
}
.agy-model-locked-main { display:inline-flex; align-items:center; gap:8px; min-width:0; flex:1; }
.agy-model-locked-item .agy-model-brand-icon,
.agy-zc-pop-item.is-locked .agy-model-brand-icon { opacity:0.65; }
.agy-model-opt-name { font-weight:500; font-size:13px; color:inherit; }
.agy-model-opt-desc { font-size:11.5px; color:rgba(255,255,255,0.58); }
.agy-model-opt-key { font-size:11.5px; font-weight:500; margin-left:12px; flex-shrink:0; opacity:0.7; }
.agy-model-opt-check { display:inline-flex; align-items:center; margin-left:12px; flex-shrink:0; font-size:12px; opacity:0.75; }
.agy-model-submenu-trigger[data-submenu-open="true"] { background:rgba(255,255,255,0.08) !important; }
.agy-model-submenu-right { display:inline-flex; align-items:center; gap:6px; margin-left:12px; flex-shrink:0; }
.agy-model-submenu-chevron { display:inline-flex; align-items:center; opacity:0.65; }
.agy-model-submenu {
  position:fixed !important;
  z-index:10055 !important;
  width:248px;
  max-height:min(360px, 65vh);
  overflow-y:auto;
  box-sizing:border-box;
  animation:agy-submenu-in 120ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes agy-submenu-in {
  from { opacity:0; transform:translateX(-4px) scale(0.98); }
  to { opacity:1; transform:translateX(0) scale(1); }
}

/* Official Claude-style Usage Limits Popover (loaded across ALL UIs — fixes Photo 10) */
.agy-limits-wrap {
  display:flex;
  flex-direction:column;
  gap:12px;
  padding:4px 2px;
}
.agy-limit-group {
  display:flex;
  flex-direction:column;
  gap:9px;
}
.agy-limit-group-title {
  font-size:11px;
  font-weight:600;
  letter-spacing:0.03em;
  text-transform:uppercase;
  opacity:0.55;
}
.agy-limit-item {
  display:flex;
  flex-direction:column;
  gap:5px;
}
.agy-limit-head {
  display:flex;
  align-items:baseline;
  justify-content:space-between;
  gap:12px;
  font-size:13px;
  line-height:1.35;
}
.agy-limit-label {
  font-weight:500;
  color:inherit;
  min-width:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.agy-limit-val {
  font-size:12.5px;
  font-weight:500;
  font-variant-numeric:tabular-nums;
  opacity:0.86;
  flex-shrink:0;
}
.agy-limit-val[data-level="low"] { color:#f59e0b; opacity:1; }
.agy-limit-val[data-level="critical"] { color:#ef4444; opacity:1; }
.agy-limit-bar {
  width:100%;
  height:6px;
  border-radius:999px;
  background:rgba(255,255,255,0.10);
  overflow:hidden;
}
html:is(.light, [data-theme="light"]) .agy-limit-bar,
body[data-codex-preset="light"] .agy-limit-bar {
  background:rgba(0,0,0,0.09);
}
.agy-limit-bar-fill {
  height:100%;
  border-radius:999px;
  background:#d97757;
  transition:width 240ms cubic-bezier(0.22, 1, 0.36, 1);
}
body.agy-theme-codex .agy-limit-bar-fill { background:#0285ff; }
body.agy-theme-zcode .agy-limit-bar-fill { background:#38bdf8; }
.agy-limit-bar-fill[data-level="low"] { background:#f59e0b !important; }
.agy-limit-bar-fill[data-level="critical"] { background:#ef4444 !important; }
.agy-limit-reset {
  font-size:11.5px;
  opacity:0.56;
  line-height:1.25;
}
.agy-limit-divider {
  height:1px;
  background:rgba(255,255,255,0.09);
  margin:2px 0;
}
html:is(.light, [data-theme="light"]) .agy-limit-divider,
body[data-codex-preset="light"] .agy-limit-divider {
  background:rgba(0,0,0,0.08);
}

/* Fix Windows Chromium white-on-white <select> popup glare (Photo 12) */
select.agy-native-select,
select.agy-pm-select,
#agy-general-plus-panel select,
#agy-ui-studio-panel select {
  color-scheme: dark;
}
select.agy-native-select option,
select.agy-pm-select option,
#agy-general-plus-panel select option,
#agy-ui-studio-panel select option {
  background-color: #1c1c22;
  color: #f3f3f3;
}
html:is(.light, [data-theme="light"]) :is(select.agy-native-select, select.agy-pm-select, #agy-general-plus-panel select, #agy-ui-studio-panel select),
body[data-codex-preset="light"] :is(select.agy-native-select, select.agy-pm-select, #agy-general-plus-panel select, #agy-ui-studio-panel select) {
  color-scheme: light;
}
html:is(.light, [data-theme="light"]) :is(select.agy-native-select option, select.agy-pm-select option, #agy-general-plus-panel select option, #agy-ui-studio-panel select option),
body[data-codex-preset="light"] :is(select.agy-native-select option, select.agy-pm-select option, #agy-general-plus-panel select option, #agy-ui-studio-panel select option) {
  background-color: #ffffff;
  color: #111111;
}
.agy-model-hdr { padding:4px 10px 4px; font-size:12px; font-weight:500; opacity:0.62; }
.agy-model-sep { height:1px; margin:5px 0; background:rgba(255,255,255,0.09); flex-shrink:0; }
.agy-model-locked-hdr { padding:4px 10px 4px; font-size:11.5px; line-height:1.35; opacity:0.65; }
.agy-model-locked-item {
  display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%;
  padding:6px 10px; border-radius:6px; border:none; background:transparent; color:inherit;
  font-size:13px; cursor:pointer; text-align:left; box-sizing:border-box;
  transition:background 0.12s ease;
}
.agy-model-locked-item:hover { background:rgba(255,255,255,0.06); }
.agy-model-locked-name { opacity:0.65; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; flex:1; }
.agy-model-locked-badge { display:inline-flex; align-items:center; gap:4px; font-size:11.5px; opacity:0.65; flex-shrink:0; }
.agy-model-upgrade-row {
  display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%;
  padding:7px 10px; border-radius:6px; border:none; background:transparent; color:inherit;
  font-size:13px; font-weight:500; cursor:pointer; text-align:left; box-sizing:border-box;
}
.agy-model-upgrade-row:hover { background:rgba(255,255,255,0.06); }
.agy-model-usage-row {
  display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%;
  padding:7px 10px; border-radius:6px; border:none; background:transparent; color:inherit;
  font-size:13px; cursor:pointer; text-align:left; box-sizing:border-box;
}
.agy-model-usage-row:hover { background:rgba(255,255,255,0.06); }
.agy-model-usage-left { display:inline-flex; align-items:center; gap:8px; }
.agy-model-plan-footer {
  display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%;
  padding:7px 10px; border-radius:8px; border:none; background:transparent; color:inherit;
  cursor:pointer; text-align:left; box-sizing:border-box;
}
.agy-model-plan-footer:hover { background:rgba(255,255,255,0.05); }
.agy-model-plan-meta { display:flex; flex-direction:column; gap:2px; min-width:0; flex:1; }
.agy-model-plan-name { font-size:13px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.agy-model-plan-sub { font-size:11.5px; opacity:0.65; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.agy-model-plan-btn {
  padding:5px 11px; border-radius:999px; border:1px solid rgba(255,255,255,0.18);
  font-size:12.5px; font-weight:500; line-height:1; flex-shrink:0;
}
html:is(.light, [data-theme="light"]) .agy-model-sep,
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-model-sep { background:rgba(0,0,0,0.09); }
html:is(.light, [data-theme="light"]) .agy-model-plan-btn,
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-model-plan-btn { border-color:rgba(0,0,0,0.18); }
#agy-chat-context-menu, #agy-connectors-popover {
  position:fixed; z-index:10050; min-width:210px; max-width:300px;
  background:#1c1d22; border:1px solid #30323a; border-radius:10px;
  box-shadow:0 14px 36px rgba(0,0,0,0.55); padding:5px; color:#eceef2;
  font-size:12.5px; font-family:inherit;
}
.agy-ctx-item {
  width:100%; display:flex; align-items:center; gap:9px; padding:7px 10px;
  border:none; background:transparent; color:#e5e7eb; border-radius:7px;
  cursor:pointer; text-align:left; font-size:12.5px;
}
.agy-ctx-item:hover { background:rgba(255,255,255,0.08); }
.agy-ctx-item.danger { color:#f87171; }
.agy-ctx-item.danger:hover { background:rgba(248,113,113,0.14); }
.agy-ctx-sep { height:1px; background:#2c2e36; margin:4px 6px; }
body.agy-theme-codex #agy-chat-context-menu,
body.agy-theme-codex #agy-connectors-popover {
  background:var(--cx-bg-popover, #1c1d22);
  border-color:var(--cx-border-strong, #30323a);
  color:var(--cx-text, #eceef2);
}
body.agy-theme-codex .agy-ctx-item { color:var(--cx-text, #e5e7eb); }
body.agy-theme-codex .agy-ctx-item:hover { background:var(--cx-hover, rgba(255,255,255,0.08)); }
body.agy-theme-codex .agy-ctx-sep { background:var(--cx-border, #2c2e36); }
body.agy-theme-claude #agy-chat-context-menu,
body.agy-theme-claude #agy-connectors-popover {
  background:var(--cds-surface-popover, #2a2a28);
  border-color:var(--cds-border-default, #30323a);
  color:var(--cds-text-primary, #faf9f5);
}
body.agy-theme-claude .agy-ctx-item { color:var(--cds-text-primary, #faf9f5); }
body.agy-theme-claude .agy-ctx-item:hover { background:var(--cds-fill-ghost-hover, rgba(255,255,255,0.08)); }
body.agy-theme-claude .agy-ctx-sep { background:var(--cds-border-subtle, #2c2e36); }
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-chat-plus-btn,
html:is(.light, [data-theme="light"]) .agy-chat-plus-btn {
  background:transparent; border:none; color:#4b5563;
}
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-chat-plus-btn:hover,
html:is(.light, [data-theme="light"]) .agy-chat-plus-btn:hover {
  background:rgba(0,0,0,0.08); color:#111827;
}
body:is([data-codex-preset="light"], [data-theme="light"]) #agy-project-modal,
html:is(.light, [data-theme="light"]) #agy-project-modal {
  background:#ffffff; color:#111827; border-color:rgba(0,0,0,0.14);
}
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-pm-tabs,
html:is(.light, [data-theme="light"]) .agy-pm-tabs { border-bottom-color:rgba(0,0,0,0.1); }
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-pm-tab,
html:is(.light, [data-theme="light"]) .agy-pm-tab {
  background:#f3f4f6; border-color:rgba(0,0,0,0.1); color:#4b5563;
}
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-pm-tab.active,
html:is(.light, [data-theme="light"]) .agy-pm-tab.active {
  background:#111827; color:#ffffff; border-color:#111827;
}
body:is([data-codex-preset="light"], [data-theme="light"]) :is(.agy-pm-input, .agy-pm-textarea, .agy-pm-select),
html:is(.light, [data-theme="light"]) :is(.agy-pm-input, .agy-pm-textarea, .agy-pm-select) {
  background:#f9fafb; border-color:rgba(0,0,0,0.16); color:#111827;
}
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-pm-btn:not(.primary),
html:is(.light, [data-theme="light"]) .agy-pm-btn:not(.primary) {
  background:#f3f4f6; border-color:rgba(0,0,0,0.14); color:#111827;
}
body:is([data-codex-preset="light"], [data-theme="light"]) :is(.agy-pm-field label, .agy-pm-status),
html:is(.light, [data-theme="light"]) :is(.agy-pm-field label, .agy-pm-status) {
  color:#6b7280;
}
#agy-project-modal-overlay {
  position:fixed; inset:0; z-index:10060; background:rgba(0,0,0,0.62);
  backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center;
  padding:20px; font-family:inherit;
}
#agy-project-modal {
  width:100%; max-width:560px; max-height:86vh; overflow:auto;
  background:#18191d; color:#f1f3f5; border:1px solid #2e3139;
  border-radius:14px; box-shadow:0 24px 64px rgba(0,0,0,0.65); padding:18px 20px;
}
#agy-project-modal h3 { margin:0 0 12px; font-size:15px; font-weight:600; display:flex; align-items:center; justify-content:space-between; }
.agy-pm-tabs { display:flex; gap:6px; margin-bottom:14px; border-bottom:1px solid #2b2d35; padding-bottom:10px; flex-wrap:wrap; }
.agy-pm-tab {
  padding:6px 11px; border-radius:7px; border:1px solid #2d3038; background:#202228;
  color:#adb3bf; font-size:12px; font-weight:500; cursor:pointer;
}
.agy-pm-tab.active { background:#2e323b; color:#fff; border-color:#4b5263; }
.agy-pm-field { display:flex; flex-direction:column; gap:5px; margin-bottom:11px; }
.agy-pm-field label { font-size:11.5px; color:#9da3b0; font-weight:500; }
.agy-pm-input, .agy-pm-textarea, .agy-pm-select {
  width:100%; box-sizing:border-box; padding:8px 10px; border-radius:8px;
  border:1px solid #30333d; background:#111216; color:#f3f4f6; font-size:12.5px; font-family:inherit;
}
.agy-pm-textarea { min-height:110px; resize:vertical; font-family:ui-monospace,Consolas,monospace; font-size:12px; }
.agy-pm-row { display:flex; gap:8px; align-items:center; }
.agy-pm-btn {
  padding:7px 13px; border-radius:8px; border:1px solid #373a45; background:#25272f;
  color:#f1f3f5; font-size:12px; font-weight:500; cursor:pointer; display:inline-flex; align-items:center; gap:6px;
}
.agy-pm-btn:hover { background:#2f323d; }
.agy-pm-btn.primary { background:#10a37f; border-color:#10a37f; color:#fff; }
body.agy-theme-claude .agy-pm-btn.primary { background:#d97757; border-color:#d97757; }
.agy-pm-btn.primary:hover { filter:brightness(1.08); }
.agy-pm-status { font-size:11.5px; color:#9da3b0; margin-top:8px; min-height:16px; }
.agy-pm-grid { display:flex; gap:8px; flex-wrap:wrap; margin-top:4px; }
.agy-color-dot { width:20px; height:20px; border-radius:999px; border:2px solid transparent; cursor:pointer; }
.agy-color-dot.active { border-color:#fff; transform:scale(1.1); }
.agy-conn-row {
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  padding:7px 9px; border-radius:7px; border-bottom:1px solid rgba(255,255,255,0.05);
}
.agy-conn-row:last-child { border-bottom:none; }

/* ─── Project 3-Dots Button, Context Menus (Claude Photo 4 & Codex Photo 5) & Project Editor ─── */
[data-testid="project-header"] {
  position:relative !important; display:flex !important; align-items:center !important; gap:6px !important;
  min-width:0 !important; max-width:100% !important; overflow:hidden !important;
}
[data-testid="project-header"] > div:not(:has(button:not(.agy-proj-more-btn))) {
  min-width:0 !important; flex:1 1 0% !important; overflow:hidden !important;
  display:flex !important; align-items:center !important; gap:6px !important;
}
[data-testid="project-header"] span.truncate {
  min-width:0 !important; flex:1 1 0% !important; overflow:hidden !important;
  text-overflow:ellipsis !important; white-space:nowrap !important;
}
html body [data-agy-hidden-project="true"],
html body [data-testid="project-header"][data-agy-hidden-project="true"],
html body [data-testid="conversation-row-sidebar"][data-agy-hidden-project="true"] {
  display:none !important;
}
[data-agy-has-pinned="true"] {
  display:flex !important; flex-direction:column !important;
}
/* Hide Antigravity native phantom hover buttons in Codex, Claude, and ZCode custom UIs */
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) [data-agy-native-proj-ui="true"],
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) [data-testid="project-header"] button:not(.agy-proj-more-btn),
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) div:has(> [data-testid="project-header"]) > button:not(.agy-proj-more-btn):not([data-testid="project-header"]),
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) div:has(> [data-testid="project-header"]) > div:not(:has([data-testid="project-header"])):not(:has([data-testid="conversation-row-sidebar"])) button:not(.agy-proj-more-btn) {
  display:none !important; pointer-events:none !important;
}
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) [data-testid="conversation-row-sidebar"] button:not(.agy-chat-plus-btn) {
  display:none !important; pointer-events:none !important;
}
.agy-proj-more-btn {
  opacity:0; position:static; flex:none; margin-left:auto;
  width:22px; height:22px; border-radius:6px; border:none; background:transparent;
  color:inherit; display:inline-flex; align-items:center; justify-content:center;
  cursor:pointer; z-index:6; padding:0; transition:opacity 0.12s ease, background 0.12s ease;
}
[data-testid="project-header"]:hover .agy-proj-more-btn,
.agy-proj-more-btn:focus-visible,
.agy-proj-more-btn[aria-expanded="true"] { opacity:0.85; }
.agy-proj-more-btn:hover { opacity:1; background:rgba(255,255,255,0.1); }
/* In Modified Default Antigravity, never show .agy-proj-more-btn alongside native ⋮ and + buttons */
body:not(.agy-theme-codex):not(.agy-theme-claude):not(.agy-theme-zcode) .agy-proj-more-btn {
  display:none !important;
}
/* Clean custom UI hover button styling on project headers (remove boxy native Antigravity artifacts) */
body:is(.agy-theme-codex, .agy-theme-claude, .agy-theme-zcode) [data-testid="project-header"] button:not(.agy-proj-more-btn) {
  border:none !important; box-shadow:none !important;
  border-radius:6px !important;
}
.agy-proj-pin-mark {
  display:inline-flex; align-items:center; margin-left:4px; opacity:0.65; flex-shrink:0;
}

#agy-project-context-menu {
  position:fixed; z-index:10060; min-width:224px; max-width:268px;
  background:#1f2023; border:1px solid rgba(255,255,255,0.12); border-radius:12px;
  padding:5px; box-shadow:0 16px 40px rgba(0,0,0,0.55); color:#eceef2;
  font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
  display:flex; flex-direction:column; gap:1px; box-sizing:border-box;
  animation:agy-submenu-in 110ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
#agy-project-context-menu.is-codex {
  background:var(--cx-bg-popover, #1e1e1e); border-color:var(--cx-card-border, rgba(255,255,255,0.12));
  border-radius:13px; padding:6px; min-width:236px;
}
#agy-project-context-menu.is-claude {
  background:var(--cds-surface-popover, #242321); border-color:var(--cds-border-default, rgba(222,220,209,0.14));
  border-radius:10px; padding:5px; min-width:214px; font-family:'AnthropicSans', system-ui, sans-serif;
}
#agy-project-context-menu.is-zcode {
  background:var(--zc-card, #1d1d20); border-color:var(--zc-border, rgba(255,255,255,0.12));
  border-radius:10px; padding:5px;
}
.agy-pctx-item {
  display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%;
  padding:7px 10px; border-radius:8px; border:none; background:transparent; color:inherit;
  font-size:13px; font-weight:400; text-align:left; cursor:pointer; box-sizing:border-box;
  transition:background 0.1s ease;
}
.agy-pctx-item:hover { background:rgba(255,255,255,0.08); }
.agy-pctx-item.is-danger { color:#f87171; }
.agy-pctx-item.is-danger:hover { background:rgba(248,113,113,0.12); }
.agy-pctx-left { display:inline-flex; align-items:center; gap:9px; min-width:0; flex:1; }
.agy-pctx-left svg { width:15px; height:15px; flex-shrink:0; opacity:0.86; }
.agy-pctx-shortcut { font-size:12px; opacity:0.5; font-weight:500; flex-shrink:0; margin-left:10px; }
.agy-pctx-sep { height:1px; background:rgba(255,255,255,0.08); margin:4px 6px; }

/* Scoped Project Editor Modal (Codex-style "Редактировать проект" for Modified AGY + Codex + Claude/ZCode) */
.agy-pe-modal {
  position:relative; width:min(454px, 94vw); background:#1e1f23; border:1px solid rgba(255,255,255,0.12);
  border-radius:18px; padding:20px 22px 18px; color:#f3f4f6; box-shadow:0 24px 64px rgba(0,0,0,0.68);
  box-sizing:border-box; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
}
body.agy-theme-claude .agy-pe-modal {
  background:var(--cds-surface-3, #262624); border-color:var(--cds-border-default, rgba(222,220,209,0.14));
  color:var(--cds-text-primary, #faf9f5); font-family:'AnthropicSans', system-ui, sans-serif;
}
body.agy-theme-codex .agy-pe-modal {
  background:var(--cx-bg-popover, #1f1f1f); border-color:var(--cx-card-border, rgba(255,255,255,0.11));
  color:var(--cx-text, #fcfcfc); font-family:'OpenAISans', system-ui, -apple-system, sans-serif;
}
body.agy-theme-zcode .agy-pe-modal {
  background:var(--zc-card, #1d1d20); border-color:var(--zc-border, rgba(255,255,255,0.12));
  color:var(--zc-fg, #f3f4f6);
}
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-pe-modal,
html:is(.light, [data-theme="light"]) .agy-pe-modal {
  background:#ffffff; color:#111827; border-color:rgba(0,0,0,0.12);
  box-shadow:0 20px 56px rgba(0,0,0,0.18);
}
.agy-pe-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; }
.agy-pe-hdr h3 { margin:0; font-size:18px; font-weight:600; letter-spacing:-0.015em; }
.agy-pe-close {
  width:28px; height:28px; border:none; background:transparent; color:inherit; opacity:0.62;
  border-radius:8px; cursor:pointer; font-size:14px; display:inline-flex; align-items:center; justify-content:center;
}
.agy-pe-close:hover { opacity:1; background:rgba(255,255,255,0.08); }
.agy-pe-name-row {
  display:flex; align-items:center; border-radius:12px; overflow:hidden;
  border:1px solid rgba(255,255,255,0.14); background:rgba(255,255,255,0.03);
  transition:border-color 0.14s ease, box-shadow 0.14s ease;
}
.agy-pe-name-row:focus-within {
  border-color:#0285ff; box-shadow:0 0 0 1px #0285ff;
}
body.agy-theme-claude .agy-pe-name-row:focus-within {
  border-color:var(--cds-accent-primary, #d97757); box-shadow:0 0 0 1px var(--cds-accent-primary, #d97757);
}
.agy-pe-icon-btn {
  width:42px; height:40px; border:none; border-right:1px solid rgba(255,255,255,0.10);
  background:transparent; color:inherit; display:inline-flex; align-items:center; justify-content:center;
  cursor:pointer; flex:none; padding:0;
}
.agy-pe-icon-btn:hover { background:rgba(255,255,255,0.06); }
.agy-pe-preview { display:inline-flex; align-items:center; justify-content:center; width:20px; height:20px; }
.agy-pe-input {
  flex:1 1 auto; min-width:0; height:40px; padding:0 12px; border:none; outline:none;
  background:transparent; color:inherit; font-size:14px; font-family:inherit;
}
.agy-pe-popover {
  position:absolute; left:18px; top:104px; z-index:20;
  width:min(332px, calc(100% - 36px)); background:#1d1e22;
  border:1px solid rgba(255,255,255,0.14); border-radius:16px;
  padding:11px; box-shadow:0 18px 48px rgba(0,0,0,0.72);
  box-sizing:border-box; animation:agy-submenu-in 120ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
body.agy-theme-codex .agy-pe-popover { background:var(--cx-bg-popover, #1f1f1f); border-color:var(--cx-card-border, rgba(255,255,255,0.14)); }
body.agy-theme-claude .agy-pe-popover { background:var(--cds-surface-3, #262624); border-color:var(--cds-border-default, rgba(222,220,209,0.14)); }
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-pe-popover,
html:is(.light, [data-theme="light"]) .agy-pe-popover {
  background:#ffffff; color:#111827; border-color:rgba(0,0,0,0.12); box-shadow:0 16px 40px rgba(0,0,0,0.16);
}
.agy-pe-pop-top { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:9px; }
.agy-pe-tabs { display:inline-flex; align-items:center; gap:3px; flex-wrap:wrap; }
.agy-pe-tab {
  height:27px; padding:0 11px; border-radius:999px; border:none; background:transparent;
  color:inherit; opacity:0.6; font-size:12.5px; font-weight:500; cursor:pointer; font-family:inherit;
}
.agy-pe-tab:hover { opacity:0.9; }
.agy-pe-tab.active { opacity:1; background:rgba(255,255,255,0.11); }
.agy-pe-clear-btn {
  height:27px; padding:0 11px; border-radius:999px; border:none; background:rgba(255,255,255,0.08);
  color:inherit; font-size:12.5px; font-weight:500; cursor:pointer; font-family:inherit; flex:none;
}
.agy-pe-clear-btn:hover { background:rgba(255,255,255,0.14); }
.agy-pe-search-wrap {
  position:relative; display:flex; align-items:center; margin-bottom:10px;
}
.agy-pe-search-ico {
  position:absolute; left:10px; display:inline-flex; opacity:0.5; pointer-events:none;
}
.agy-pe-search {
  width:100%; height:32px; padding:0 10px 0 30px; border-radius:10px;
  border:1px solid rgba(255,255,255,0.11); background:rgba(0,0,0,0.22);
  color:inherit; font-size:12.5px; font-family:inherit; outline:none; box-sizing:border-box;
}
.agy-pe-search:focus { border-color:rgba(255,255,255,0.28); }
.agy-pe-colors { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:10px; padding:0 2px; }
.agy-pe-swatch {
  width:22px; height:22px; border-radius:999px; border:2px solid transparent; cursor:pointer; padding:0;
  transition:transform 0.1s ease, box-shadow 0.1s ease;
}
.agy-pe-swatch:hover { transform:scale(1.1); }
.agy-pe-swatch.active { box-shadow:0 0 0 2px #1f1f1f, 0 0 0 3.5px #fcfcfc; transform:scale(1.06); }
.agy-pe-grid {
  display:grid; grid-template-columns:repeat(8, minmax(0, 1fr)); gap:4px;
  max-height:172px; overflow-y:auto; padding:2px 0;
}
.agy-pe-cell {
  height:34px; border:none; border-radius:8px; background:transparent;
  display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0; font-size:16px;
}
.agy-pe-cell:hover { background:rgba(255,255,255,0.08); }
.agy-pe-cell.active { background:rgba(255,255,255,0.14); box-shadow:inset 0 0 0 1px rgba(255,255,255,0.2); }
.agy-pe-sec-label { font-size:13px; font-weight:600; margin:16px 2px 8px; opacity:0.94; }
.agy-pe-folders-card {
  border:1px solid rgba(255,255,255,0.11); border-radius:13px; background:rgba(255,255,255,0.025);
  overflow:hidden;
}
.agy-pe-folder-row {
  display:flex; align-items:center; gap:9px; min-height:42px; padding:0 12px;
  border-bottom:1px solid rgba(255,255,255,0.08); font-size:13.5px;
}
.agy-pe-folder-ico { display:inline-flex; align-items:center; opacity:0.65; flex:none; }
.agy-pe-folder-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.agy-pe-folder-del {
  width:24px; height:24px; border:none; border-radius:6px; background:transparent; color:inherit;
  opacity:0.5; cursor:pointer; font-size:15px; display:inline-flex; align-items:center; justify-content:center;
}
.agy-pe-folder-del:hover { opacity:1; background:rgba(255,255,255,0.08); }
.agy-pe-folder-add {
  width:100%; height:42px; padding:0 12px; border:none; background:transparent; color:inherit;
  display:flex; align-items:center; gap:9px; font-size:13.5px; cursor:pointer; text-align:left; font-family:inherit;
}
.agy-pe-folder-add:hover { background:rgba(255,255,255,0.05); }
.agy-pe-footer {
  display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:18px;
}
.agy-pe-footer-right { display:flex; align-items:center; gap:8px; }
.agy-pe-btn-danger {
  height:36px; padding:0 14px; border-radius:999px; border:1px solid rgba(239, 68, 68, 0.22);
  background:rgba(239, 68, 68, 0.14); color:#f87171; font-size:13px; font-weight:500; cursor:pointer; font-family:inherit;
}
.agy-pe-btn-danger:hover { background:rgba(239, 68, 68, 0.22); }
.agy-pe-btn-ghost {
  height:36px; padding:0 14px; border-radius:999px; border:none; background:transparent;
  color:inherit; opacity:0.78; font-size:13.5px; font-weight:500; cursor:pointer; font-family:inherit;
}
.agy-pe-btn-ghost:hover { opacity:1; background:rgba(255,255,255,0.07); }
.agy-pe-btn-primary {
  height:36px; padding:0 18px; border-radius:999px; border:none; background:#fcfcfc; color:#111111;
  font-size:13.5px; font-weight:600; cursor:pointer; font-family:inherit;
}
body.agy-theme-claude .agy-pe-btn-primary { background:#d97757; color:#fff; }
.agy-pe-btn-primary:hover { filter:brightness(1.06); }
body:is([data-codex-preset="light"], [data-theme="light"]) :is(.agy-pe-name-row, .agy-pe-folders-card, .agy-pe-search),
html:is(.light, [data-theme="light"]) :is(.agy-pe-name-row, .agy-pe-folders-card, .agy-pe-search) {
  border-color:rgba(0,0,0,0.12); background:#f8fafc;
}
body:is([data-codex-preset="light"], [data-theme="light"]) .agy-pe-btn-primary,
html:is(.light, [data-theme="light"]) .agy-pe-btn-primary {
  background:#111827; color:#ffffff;
}
.agy-model-last-effort {
  display:inline-block; margin-left:6px; font-size:11.5px; font-weight:400;
  opacity:0.54; flex-shrink:0; white-space:nowrap;
}

/* ─── Native Antigravity Error Banner ("Agent terminated due to error") across non-Codex UIs ─── */
body:not(.agy-theme-codex) [data-testid="agent-input-box"] {
  overflow:visible !important;
}
body:not(.agy-theme-codex) [data-testid="agent-input-box"] > :not(#antigravity\\.agentSidePanelInputBox):not([id^="agy-"]) {
  position:relative;
  z-index:20;
  margin-bottom:10px;
  max-width:100%;
  box-sizing:border-box;
}
body:not(.agy-theme-codex) [data-agy-native-error-card="true"] {
  display:block !important;
  visibility:visible !important;
  opacity:1 !important;
  position:relative !important;
  z-index:25 !important;
  width:100% !important;
  box-sizing:border-box !important;
  margin-bottom:10px !important;
  background:var(--card, #1d1e23) !important;
  color:var(--foreground, #f3f4f6) !important;
  border:1px solid var(--card-border, var(--border, rgba(255, 255, 255, 0.14))) !important;
  border-radius:12px !important;
}
body:not(.agy-theme-codex) [data-agy-native-error-card="true"] a {
  text-decoration:underline;
  color:inherit;
}

/* ─── Draggable Sidebar-Chat Divider Handle across Custom UIs ─── */
#agy-sidebar-resizer {
  position:fixed;
  top:36px;
  bottom:0;
  width:8px;
  z-index:125;
  cursor:col-resize;
  user-select:none;
  touch-action:none;
  background:transparent;
  display:flex;
  align-items:stretch;
  justify-content:center;
}
body.agy-theme-zcode #agy-sidebar-resizer {
  top:0;
}
#agy-sidebar-resizer::after {
  content:'';
  width:2px;
  height:100%;
  background:transparent;
  transition:background-color 120ms ease;
}
#agy-sidebar-resizer:hover::after,
#agy-sidebar-resizer[data-dragging="true"]::after {
  background:rgba(255, 255, 255, 0.24);
}
body.agy-theme-codex #agy-sidebar-resizer:hover::after,
body.agy-theme-codex #agy-sidebar-resizer[data-dragging="true"]::after {
  background:var(--cx-accent, rgba(255, 255, 255, 0.28));
}
body.agy-theme-claude #agy-sidebar-resizer:hover::after,
body.agy-theme-claude #agy-sidebar-resizer[data-dragging="true"]::after {
  background:var(--cds-accent-primary, #d97757);
}
body.agy-theme-zcode #agy-sidebar-resizer:hover::after,
body.agy-theme-zcode #agy-sidebar-resizer[data-dragging="true"]::after {
  background:var(--zc-brand, rgba(255, 255, 255, 0.28));
}
body:is(.agy-cx-sidebar-collapsed, .agy-claude-sidebar-collapsed, .agy-zcode-sidebar-collapsed) #agy-sidebar-resizer,
body:not(.agy-theme-codex):not(.agy-theme-claude):not(.agy-theme-zcode) #agy-sidebar-resizer {
  display:none !important;
}
`;
