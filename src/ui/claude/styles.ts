import { CLAUDE_FONTS_CSS } from './assets';
import { CLAUDE_CDS_TOKENS_CSS } from './tokens';
import { CLAUDE_ULTRACODE_SLIDER_CSS } from './ultracodeSlider';
import { CLAUDE_ANTHROPICONS_CSS } from './icons';
import { CLAUDE_PROJECT_MODAL_CSS } from './projectModal';

const CLAUDE_LAYOUT_CSS = `
/* ─── Embedded Anthropic Sans & Clean Typography ─────────────────────── */


body.agy-theme-claude,
body.agy-theme-claude *:not(.agy-cds-icon) {
  font-family: 'AnthropicSans', 'Google Sans', 'Google Sans Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
  -webkit-font-smoothing: antialiased !important;
  -moz-osx-font-smoothing: grayscale !important;
  text-rendering: optimizeLegibility !important;
}

/* Clean flat baseline; popovers & composer get official CDS v2 elevation */
body.agy-theme-claude,
body.agy-theme-claude * {
  box-shadow: none;
}
body.agy-theme-claude .agy-claude-popover,
body.agy-theme-claude #agy-claude-user-menu {
  box-shadow: var(--cds-shadow-popover) !important;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] {
  box-shadow: var(--cds-shadow-composer) !important;
}

/* Root color tokens provided by CLAUDE_CDS_TOKENS_CSS (Anthropic CDS v2) */

/* Completely hide native conflicting elements in Claude mode */
body.agy-theme-claude #agy-pool-pill,
body.agy-theme-claude [data-testid="app-icon-new-conversation-button"],
body.agy-theme-claude [data-testid="app-logo-menu-trigger"],
body.agy-theme-claude div.absolute.left-0.top-0:has([data-testid="app-logo-menu-trigger"]),
body.agy-theme-claude div.absolute.left-0.top-0:has([data-testid="sidebar-search-button"]),
body.agy-theme-claude div.absolute.left-0.top-0:has([data-testid="app-icon-new-conversation-button"]),
body.agy-theme-claude button[data-testid="model-selector-trigger"],
body.agy-theme-claude button[data-testid="project-selector-trigger"],
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] div.flex.w-full.items-center.justify-between,
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] button[data-tooltip-id="input-send-button-cancel-tooltip"],
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] button[data-tooltip-id="input-send-button-send-tooltip"] {
  display: none !important;
}
body.agy-theme-claude div:has(> [data-testid="title-menu-bar"]):not(:has([data-testid="virtuoso-item-list"])):not(:has([role="navigation"])),
body.agy-theme-claude [data-agy-native-navigation],
body.agy-theme-claude [data-agy-native-sidebar-toolbar],
body.agy-theme-claude #agy-claude-sidebar-header + div:empty {
  display: none !important;
}
body.agy-theme-claude button[data-testid="project-selector-trigger"][data-agy-project-anchor] {
  display: inline-flex !important;
  position: fixed !important;
  left: var(--agy-project-left) !important;
  top: var(--agy-project-top) !important;
  width: var(--agy-project-width) !important;
  height: var(--agy-project-height) !important;
  min-width: 0 !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 0 !important;
  transform: none !important;
  opacity: 0 !important;
  pointer-events: none !important;
}

/* Top Padding for Claude Chrome Bar */
body.agy-theme-claude #root {
  position: relative !important;
  margin-top: 36px !important;
  width: 100% !important;
  height: calc(100vh - 36px) !important;
  overflow: visible !important;
}
body.agy-theme-claude #root div.h-screen.w-screen.flex.flex-col {
  height: calc(100vh - 36px) !important;
  padding-top: 0 !important;
  box-sizing: border-box !important;
}
body.agy-theme-claude #root > * { max-height:100%!important; }
body.agy-theme-claude #root .h-screen { height:100%!important; max-height:100%!important; }

/* ─── Claude Desktop Top Chrome Bar ──────────────────────────────────── */
#agy-claude-chrome-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 36px;
  background-color: var(--cds-surface-2);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  padding: 0 10px;
  gap: 4px;
  z-index: 9999;
  user-select: none;
  -webkit-app-region: drag;
}
#agy-claude-chrome-bar::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: var(--agy-sidebar-edge, 228px);
  background: var(--cds-surface-1);
  border-right: 1px solid var(--cds-border-subtle);
  pointer-events: none;
  z-index: 0;
}
body.agy-claude-sidebar-collapsed #agy-claude-chrome-bar::before {
  display: none;
}
#agy-claude-chrome-bar > * {
  position: relative;
  z-index: 1;
}

.agy-chrome-btn {
  -webkit-app-region: no-drag;
  background: transparent;
  border: none;
  color: var(--cds-text-muted);
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.12s ease;
  padding: 0;
}
.agy-chrome-btn:hover {
  background: var(--cds-fill-ghost-hover);
  color: var(--cds-text-primary);
}
.agy-chrome-btn.active {
  color: #58a6ff;
}

.agy-chrome-title-wrap {
  -webkit-app-region: no-drag;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: none;
  background: transparent;
  border-radius: 6px;
  color: var(--cds-text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  margin-left: 6px;
  transition: background 0.12s ease, color 0.12s ease;
}
.agy-chrome-title-wrap:hover {
  background: var(--cds-fill-ghost-hover);
  color: var(--cds-text-primary);
}
.agy-folder-pill {
  font-size: 11.5px;
  color: var(--cds-text-muted);
  background: var(--cds-fill-ghost-hover);
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.agy-chrome-trailing {
  -webkit-app-region: no-drag;
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 2px;
}
/* Hide Antigravity's own duplicate custom-window-controls & native topbar update pill so Claude's chrome bar owns the top-right cleanly */
body.agy-theme-claude [data-testid="custom-window-controls"],
body.agy-theme-claude [data-window-controls],
body.agy-theme-claude button[data-testid^="window-control-"],
body.agy-theme-claude [data-agy-native-update-ghost="true"],
body.agy-theme-claude [data-agy-native-right-ghost="true"],
body.agy-theme-claude div.absolute.right-0.top-0:has([data-testid="custom-window-controls"]),
body.agy-theme-claude div.absolute.right-0.top-0:has([data-window-controls]),
body.agy-theme-claude div.absolute.right-0.top-0:has([data-agy-native-update-ghost="true"]),
body.agy-theme-claude div.absolute.right-0.top-0:has([data-testid="toggle-overview-panel"]),
body.agy-theme-claude div.absolute.right-0.top-0:has([data-testid="toggle-maximize-pane"]),
body.agy-theme-claude div:has(> [data-testid="custom-window-controls"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-claude div:has(> [data-window-controls]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]) {
  display: none !important;
  visibility: hidden !important;
  opacity: 0 !important;
  pointer-events: none !important;
  background: transparent !important;
  width: 0 !important;
  height: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  border: 0 !important;
  overflow: hidden !important;
}

/* ─── Authentic Sidebar Styling ──────────────────────────────────────── */
body.agy-theme-claude div[role="navigation"][aria-label="Sidebar"] {
  background: var(--cds-surface-1) !important;
  border-right: 1px solid var(--cds-border-subtle) !important;
  display: flex !important;
  flex-direction: column !important;
  padding-top: 0 !important;
}

#agy-claude-sidebar-header {
  padding: 12px 8px 8px 8px;
  margin-top: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  margin-bottom: 4px;
}

.agy-claude-mode-pills {
  display: flex;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--cds-border-subtle);
  border-radius: 8px;
  padding: 2px;
  gap: 2px;
}

.agy-mode-pill {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 0;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--cds-text-muted);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.agy-mode-pill:hover {
  color: var(--cds-text-secondary);
}
.agy-mode-pill.active {
  background: #242321;
  color: var(--cds-text-primary);
}

.agy-sidebar-row-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--cds-text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  width: 100%;
  text-align: left;
  transition: all 0.12s ease;
}
.agy-sidebar-row-btn:hover {
  background: rgba(255, 255, 255, 0.06);
  color: var(--cds-text-primary);
}

.agy-new-btn {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--cds-border-subtle);
  color: var(--cds-text-primary);
  font-weight: 500;
  margin-top: 2px;
}
.agy-new-btn:hover {
  background: var(--cds-border-subtle);
}
.agy-new-plus-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cds-text-secondary);
}

#agy-sidebar-nav-items {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

/* User Card at Sidebar Bottom */
#agy-claude-user-card {
  margin-top: auto;
  position:fixed;
  left:0;
  bottom:0;
  z-index:100;
  padding: 10px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  gap: 8px;
  background: transparent;
  border-left: none;
  border-right: none;
  border-bottom: none;
  cursor: pointer;
  width:var(--agy-sidebar-edge,250px);
  text-align: left;
  font-size: 13px;
  transition: background 0.12s ease;
}
#agy-claude-user-card:hover {
  background: var(--cds-fill-ghost-hover);
}

/* ─── Mode Conditional Layouts (Cowork vs Code) ─────────────────────── */
body.agy-mode-code div.flex-1.flex.flex-col.min-w-0.h-full {
  background-color: var(--cds-surface-2) !important;
}

/* ─── Center / Welcome Screen & Project Pills ────────────────────────── */
.agy-project-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  user-select: none;
}

.agy-project-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--cds-surface-1);
  border: 1px solid var(--cds-border-default);
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--cds-text-primary);
  cursor: pointer;
  transition: all 0.12s ease;
}
.agy-project-pill:hover {
  background: var(--cds-surface-3);
  border-color: var(--cds-border-strong);
}
.agy-pill-chevron {
  color: var(--cds-text-muted);
  margin-left: 2px;
}
.agy-pill-add {
  padding: 5px 8px;
  color: var(--cds-text-muted);
}
.agy-pill-add:hover {
  color: var(--cds-text-primary);
}

/* ─── Composer Outer & Inner ─────────────────────────────────────────── */
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] {
  background-color: var(--cds-surface-3) !important;
  border: 1px solid var(--cds-border-default) !important;
  border-radius: 16px !important;
  position: relative !important;
  transition: border-color 0.15s ease !important;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"]:focus-within {
  border-color: var(--cds-border-strong) !important;
}

body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] textarea,
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"] {
  color: var(--cds-text-primary) !important;
  font-size: 14.5px !important;
  line-height: 1.5 !important;
  caret-color: #d97757 !important;
}

/* Circular Enter / Stop Button Inside Composer */
.agy-enter-btn {
  position: absolute;
  right: 10px;
  bottom: 8px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: var(--cds-border-subtle);
  color: #b4b2a9;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 15;
  padding: 0;
}
.agy-enter-btn:hover {
  background: rgba(255, 255, 255, 0.14);
  color: var(--cds-text-primary);
}
.agy-enter-btn.active {
  background: #d97757;
  color: #ffffff;
}
.agy-enter-btn.active:hover {
  background: #e08365;
}
.agy-enter-btn.is-generating {
  background: #d97757;
  color: #ffffff;
}

/* ─── Composer Footer Controls (Inline inside #30302e card bottom row) ── */
.agy-composer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 50px 0 10px;
  user-select: none;
}

.agy-composer-footer-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.agy-btn-plus-big {
  width: 28px !important;
  height: 28px !important;
  border-radius: 7px !important;
  border: 0 !important;
  background: transparent !important;
  color: var(--cds-text-secondary) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  transition: all 0.12s ease !important;
  padding: 0 !important;
}
.agy-btn-plus-big:hover {
  background: rgba(255, 255, 255, 0.07) !important;
  color: var(--cds-text-primary) !important;
}
body.agy-theme-claude #agy-btn-attach > svg {
  display: block;
  flex: none;
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
}
body.agy-theme-claude .agy-new-plus-icon > svg {
  display: block;
  flex: none;
  width: 12px;
  height: 12px;
  fill: none;
  stroke: currentColor;
}
body.agy-theme-claude :is(.agy-chrome-btn, .agy-sidebar-row-btn, .agy-mode-pill, .agy-ctrl-pill, .agy-project-pill, .agy-enter-btn, .agy-menu-item, .agy-message-actions button) svg {
  flex-shrink: 0;
}

.agy-composer-footer-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.agy-ctrl-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 500;
  color: var(--cds-text-primary);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.12s ease;
}
.agy-ctrl-pill:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: var(--cds-border-subtle);
}

.agy-claude-disclaimer {
  text-align: center;
  font-size: 11px;
  color: var(--cds-text-muted);
  margin-top: 8px;
  user-select: none;
}

/* ─── Model Picker Popover Styling (Checkmark & Numbers) ──────────────── */
.agy-model-opt {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 7px 10px !important;
  border-radius: 6px !important;
  border: none !important;
  background: transparent !important;
  color: var(--cds-text-primary) !important;
  font-size: 13px !important;
  cursor: pointer !important;
  width: 100% !important;
  text-align: left !important;
  transition: background 0.12s ease !important;
  box-sizing: border-box !important;
}
.agy-model-opt:hover {
  background: rgba(255, 255, 255, 0.06) !important;
}
.agy-model-opt-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.agy-model-opt-name {
  font-weight: 500;
  color: var(--cds-text-primary);
  font-size: 13px;
}
.agy-model-opt-desc {
  font-size: 11.5px;
  color: var(--cds-text-muted);
}
.agy-model-opt-key {
  font-size: 11.5px;
  color: var(--cds-text-muted);
  font-weight: 500;
  margin-left: 12px;
  flex-shrink: 0;
}
.agy-model-opt-check {
  color: #58a6ff;
  display: inline-flex;
  align-items: center;
  margin-left: 12px;
  flex-shrink: 0;
}

/* ─── Effort Popover Slider Styling ──────────────────────────────────── */
.agy-effort-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: var(--cds-text-primary);
  margin-bottom: 6px;
}
.agy-effort-header strong {
  color: #ffffff;
}
.agy-effort-sub {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--cds-text-muted);
  margin-bottom: 8px;
}
.agy-effort-track {
  height: 22px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 11px;
  position: relative;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.agy-effort-stop {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
}
.agy-effort-thumb {
  position: absolute;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  transition: left 0.15s ease;
}
.agy-effort-rec {
  text-align: right;
  font-size: 10px;
  color: var(--cds-text-muted);
  margin-top: 4px;
}

/* ─── Context Usage Tabs ─────────────────────────────────────────────── */
.agy-context-tabs {
  display: flex;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 6px;
  padding: 2px;
  gap: 2px;
  margin-bottom: 10px;
}
.agy-context-tab-btn {
  flex: 1;
  padding: 4px 8px;
  font-size: 11.5px;
  font-weight: 500;
  border-radius: 4px;
  background: transparent;
  border: none;
  color: var(--cds-text-muted);
  cursor: pointer;
  transition: all 0.12s ease;
}
.agy-context-tab-btn.active {
  background: #272624;
  color: #ffffff;
}
.agy-context-bar {
  height: 6px;
  background: #272624;
  border-radius: 3px;
  display: flex;
  overflow: hidden;
  margin: 10px 0 12px 0;
}
.agy-context-seg {
  height: 100%;
}
.agy-context-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--cds-text-secondary);
  padding: 3px 0;
}
.agy-context-dot {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  margin-right: 8px;
  display: inline-block;
}
.agy-quota-progress-bar {
  height: 4px;
  background: var(--cds-border-subtle);
  border-radius: 2px;
  overflow: hidden;
  margin-top: 2px;
  margin-bottom: 6px;
}
.agy-quota-progress-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s ease;
}

/* ─── Popover Universal Flat Design (STRICT FIXED POSITIONING & ZERO SHADOWS) ─── */
.agy-claude-popover {
  position: fixed !important;
  background: #1e1e1d !important;
  border: 1px solid var(--cds-border-default) !important;
  border-radius: 10px !important;
  padding: 6px !important;
  box-shadow: var(--cds-shadow-popover) !important;
  z-index: 999999 !important;
  user-select: none !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
  box-sizing: border-box !important;
}

.agy-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--cds-text-primary);
  font-size: 13px;
  cursor: pointer;
  width: 100%;
  text-align: left;
  transition: background 0.12s ease;
  box-sizing: border-box;
}
.agy-menu-item:hover {
  background: rgba(255, 255, 255, 0.06);
}
.agy-menu-shortcut {
  margin-left: auto;
  font-size: 11px;
  color: var(--cds-text-muted);
}
.agy-menu-divider {
  height: 1px;
  background: var(--cds-border-subtle);
  margin: 4px 0;
}
/* Claude Desktop surfaces; native React nodes and actions stay mounted. */
body.agy-theme-claude {
 --background-color: var(--cds-surface-2)!important; --foreground: var(--cds-text-primary)!important; --card: var(--cds-surface-3)!important;
 --card-border: var(--cds-border-default)!important; --popover: var(--cds-surface-popover)!important; --popover-foreground: var(--cds-text-primary)!important;
 --secondary: var(--cds-surface-3)!important; --secondary-foreground: var(--cds-text-secondary)!important;
 --muted: var(--cds-surface-1)!important; --muted-foreground: var(--cds-text-muted)!important; --border: var(--cds-border-default)!important;
 --sidebar: var(--cds-surface-1)!important; --sidebar-muted: var(--cds-surface-1)!important; --sidebar-secondary: var(--cds-surface-3)!important;
 --primary: var(--cds-accent-primary)!important; --primary-foreground: #fff!important; --accent: var(--cds-surface-3)!important; --accent-foreground: var(--cds-text-primary)!important;
 --color-background-color: var(--cds-surface-2)!important; --color-foreground: var(--cds-text-primary)!important; --color-card: var(--cds-surface-3)!important;
 --color-card-border: var(--cds-border-default)!important; --color-popover: var(--cds-surface-popover)!important; --color-popover-foreground: var(--cds-text-primary)!important;
 --color-secondary: var(--cds-surface-3)!important; --color-secondary-foreground: var(--cds-text-secondary)!important;
 --color-muted: var(--cds-surface-1)!important; --color-muted-foreground: var(--cds-text-muted)!important; --color-border: var(--cds-border-default)!important;
 --color-sidebar: var(--cds-surface-1)!important; --color-sidebar-muted: var(--cds-surface-1)!important; --color-sidebar-secondary: var(--cds-surface-3)!important;
 --color-primary: var(--cds-accent-primary)!important; --color-primary-foreground: #fff!important; --color-accent: var(--cds-surface-3)!important; --color-accent-foreground: var(--cds-text-primary)!important;
}
html.agy-theme-claude,
body.agy-theme-claude,
body.agy-theme-claude #root,
body.agy-theme-claude #root > div,
body.agy-theme-claude main,
body.agy-theme-claude .agy-shell,
body.agy-theme-claude .agy-inset-shell,
body.agy-theme-claude [data-agy-new-chat] { background-color: var(--cds-surface-2)!important; color: var(--cds-text-primary)!important; }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] { box-sizing:border-box; min-width:0; max-width:100%; background:var(--cds-surface-1)!important; border-right:1px solid var(--cds-border-subtle)!important; }
body.agy-theme-claude #agy-claude-sidebar-header { flex:0 0 auto!important; margin-top:0!important; margin-bottom:0!important; padding:8px 8px 6px!important; gap:4px; border-bottom:1px solid var(--cds-border-subtle); }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-sidebar-scroll-container] { padding-top:4px!important; margin-top:0!important; flex:1 1 auto!important; min-height:0!important; }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] > div:has([data-sidebar-scroll-container]) { padding-top:0!important; margin-top:0!important; flex:1 1 auto!important; min-height:0!important; display:flex!important; flex-direction:column!important; }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] > div:not(#agy-claude-sidebar-header):not(#agy-claude-user-card):not(#agy-cl-update-pill):not(#agy-cowork-chats):not([role="separator"]):not([data-panel-resize-handle-id]):not([class*="cursor-"]):not(:has([data-sidebar-scroll-container])):not(:has([data-testid="virtuoso-item-list"])):not(:has([data-testid="project-header"])) { display:none!important; }
body.agy-theme-claude .agy-claude-mode-pills { border:1px solid var(--cds-border-subtle); padding:2px; border-radius:8px; background: var(--cds-surface-0); height:30px; margin-bottom:8px; }
body.agy-theme-claude .agy-mode-pill { font-size:12px; padding:3px 6px; border-radius:6px; gap:4px; }
body.agy-theme-claude .agy-mode-pill.active { background-color: var(--cds-surface-3); color: var(--cds-text-primary); box-shadow:inset 0 0 0 1px var(--cds-border-subtle); }
body.agy-theme-claude .agy-sidebar-row-btn { min-height:27px; padding:4px 7px; gap:9px; font-size:14px; font-weight:400; }
body.agy-theme-claude .agy-new-btn { border:0; background:transparent; margin:0; }
body.agy-theme-claude .agy-new-plus-icon { background: var(--cds-surface-3); border-radius:50%; width:17px; height:17px; }
body.agy-theme-claude #agy-sidebar-more summary { cursor:pointer; list-style:none; color: var(--cds-text-muted); padding:4px 7px; font-size:14px; }
body.agy-theme-claude #agy-sidebar-more summary::before { content:'›'; margin-right:12px; }
body.agy-theme-claude #agy-sidebar-more[open] summary::before { content:'⌄'; }
body.agy-theme-claude [data-testid="project-header"] { background:transparent!important; height:30px!important; padding-left:8px!important; margin-top:6px; color: var(--cds-text-muted)!important; text-transform:none!important; letter-spacing:0!important; position:relative!important; }
body.agy-theme-claude [data-testid="project-header"]:has(.agy-project-badge) > div > div > div:first-child,
body.agy-theme-claude [data-testid="project-header"]:has(.agy-project-badge) [data-testid="project-header-icon"] { display:none !important; }
body.agy-theme-claude [data-testid="project-header"] span.truncate { font-size:0!important; }
body.agy-theme-claude [data-testid="project-header"] span.truncate::after { content:attr(data-agy-folder-name); font-size:12px; }
body.agy-theme-claude [data-testid="conversation-row-sidebar"] { min-height:27px; padding:4px 8px 4px 30px!important; border-radius:6px!important; background:transparent!important; border:none!important; box-shadow:none!important; color: var(--cds-text-secondary)!important; --row-bg: var(--cds-surface-1)!important; }
body.agy-theme-claude [data-testid="conversation-row-sidebar"]::before { content:''; position:absolute; left:12px; top:50%; width:5px; height:5px; border:1px solid var(--cds-text-muted); border-radius:50%; transform:translateY(-50%); pointer-events:none; }
body.agy-theme-claude [data-testid="conversation-row-sidebar"][data-selected="true"] { background-color: var(--cds-surface-3)!important; box-shadow:none!important; --row-bg: var(--cds-surface-3)!important; }
body.agy-theme-claude [data-testid="conversation-row-sidebar"][data-selected="true"]::before { background: var(--cds-text-muted); }
body.agy-theme-claude [data-testid="conversation-row-sidebar"]:hover { background: var(--cds-fill-ghost-hover)!important; --row-bg: var(--cds-surface-2)!important; }
body.agy-theme-claude [data-testid="conversation-row-history"] { background:transparent!important; border:1px solid transparent!important; border-radius:10px!important; box-shadow:none!important; color: var(--cds-text-primary)!important; }
body.agy-theme-claude [data-testid="conversation-row-history"]:hover,
body.agy-theme-claude [data-testid="conversation-row-history"][data-selected="true"] { background: var(--cds-surface-3)!important; border-color: var(--cds-border-subtle)!important; }
body.agy-theme-claude [data-testid="conversation-row-sidebar"] .text-sm { font-size:14px!important; line-height:19px!important; font-weight:400!important; }
body.agy-theme-claude [data-testid="conversation-row-sidebar"] [data-screenshot-volatile] { display:none; }
body.agy-theme-claude #agy-claude-user-card { padding:10px 14px; min-height:40px; font-size:13px; gap:6px; }
body.agy-theme-claude #agy-claude-user-menu { width:272px!important; max-width:calc(100vw - 16px); padding:8px!important; gap:0!important; }
body.agy-theme-claude #agy-claude-user-menu .agy-menu-item { min-height:27px; padding:4px 5px; font-size:13px; gap:8px; }
body.agy-theme-claude #agy-claude-user-menu .agy-menu-user-header { padding:0 4px 6px!important; }
body.agy-theme-claude #agy-claude-user-menu .agy-menu-divider { margin:5px 3px; }
body.agy-theme-claude [data-testid="conversation-view"] { background-color: var(--cds-surface-2)!important; }
body.agy-theme-claude [data-testid="autoscroll-viewport"] > .mx-auto { max-width:48rem!important; padding:44px 12px 20px; }
body.agy-theme-claude [role="article"][aria-label="User message"] { position:static!important; margin:18px 0 22px!important; }
body.agy-theme-claude .md-sticky-message-body { background:transparent!important; }
body.agy-theme-claude [data-testid="user-input-step"] { width:100%!important; display:flex!important; flex-direction:column!important; align-items:flex-end!important; padding:8px 0 4px!important; margin:0!important; background:transparent!important; border:0!important; border-radius:0!important; }
body.agy-theme-claude [data-testid="user-input-step"] > .w-full { width:100%!important; max-width:100%!important; margin:0!important; display:flex!important; justify-content:flex-end!important; background:transparent!important; border:0!important; padding:0!important; box-shadow:none!important; }
body.agy-theme-claude [data-testid="user-input-step"] > .w-full > * { width:auto!important; max-width:min(85%, 640px)!important; min-width:0!important; }
/* One single authentic Claude bubble (CDS v2 4.29.0.0): outer/inner wrappers stay transparent so boxes never nest. */
body.agy-theme-claude [data-testid="user-input-step"] .agy-user-bubble-frame,
body.agy-theme-claude [data-testid="user-input-step"] [data-testid="user-message-content"],
body.agy-theme-claude [data-testid="user-input-step"] > .w-full > .relative,
body.agy-theme-claude [data-testid="user-input-step"] div[class*="bg-"]:has(> [data-quotable]):not([data-testid="user-message-bubble"]),
body.agy-theme-claude [data-testid="user-input-step"] :is(.bg-card,.bg-card-border):has([data-quotable]):not([data-testid="user-message-bubble"]):not(.user-input-buttons-container),
body.agy-theme-claude [data-testid="user-message-bubble"] [data-quotable] { background:transparent!important; border:0!important; border-radius:0!important; padding:0!important; margin:0!important; box-shadow:none!important; }
body.agy-theme-claude [data-testid="user-message-bubble"],
body.agy-theme-claude [data-testid="user-input-step"]:not(:has([data-testid="user-message-bubble"])) [data-quotable] { width:fit-content!important; max-width:100%!important; min-width:0!important; background:var(--cds-surface-0, #141413)!important; border:1px solid var(--cds-border-subtle)!important; border-radius:var(--cds-message-bubble-radius, 14px)!important; padding:10px 14px!important; box-shadow:none!important; color:var(--cds-text-primary, #faf9f5)!important; font-family:'AnthropicSans', system-ui, sans-serif!important; font-size:15px!important; line-height:1.55!important; white-space:normal!important; overflow-wrap:anywhere!important; word-break:normal!important; }
body.agy-theme-claude [data-testid="user-message-bubble"] :is([data-quotable], p, span) { font-family:'AnthropicSans', system-ui, sans-serif!important; font-size:15px!important; line-height:1.55!important; color:var(--cds-text-primary, #faf9f5)!important; white-space:pre-wrap!important; overflow-wrap:anywhere!important; word-break:normal!important; }
body.agy-theme-claude [data-testid="user-input-step"]:has(.agy-message-actions) :is(.user-input-buttons-container, [data-testid="user-message-actions"]) { display:none!important; }
body.agy-theme-claude [role="article"][aria-label="User message"] :is(button[aria-label="Copy"],button[aria-label="Undo to this point"]) { display:none!important; }

body.agy-theme-claude [data-testid="user-input-step"] [data-quotable] { font-size:15px!important; line-height:1.55!important; color: var(--cds-text-primary)!important; }
body.agy-theme-claude [data-testid="user-input-step"] .max-h-\\\\[10vh\\\\] { max-height:none!important; }
body.agy-theme-claude [data-testid="planner-response-text"] { padding:0 4px!important; color: var(--cds-text-primary)!important; }
body.agy-theme-claude [data-testid="planner-response-text"] > div { font-size:16px!important; line-height:1.6!important; gap:12px!important; }
body.agy-theme-claude [data-testid="planner-response-text"] :is(p,li,blockquote) { font-family:AnthropicSerif,Georgia,serif!important; }
body.agy-theme-claude [data-testid="planner-response-text"] :is(h1,h2,h3,h4) { color: var(--cds-text-primary)!important; font-weight:600!important; margin:16px 0 4px; line-height:1.4!important; }
body.agy-theme-claude [data-testid="planner-response-text"] h1 { font-size:25px!important; }
body.agy-theme-claude [data-testid="planner-response-text"] h2 { font-size:21px!important; }
body.agy-theme-claude [data-testid="planner-response-text"] h3 { font-size:18px!important; }
body.agy-theme-claude [data-testid="planner-response-text"] :is(code,pre,code *,pre *) { font-family:Consolas,'Courier New',monospace!important; font-size:13px!important; line-height:1.6!important; }
body.agy-theme-claude [data-testid="planner-response-text"] pre { border:1px solid var(--cds-border-default); border-radius:9px; background: var(--cds-surface-0)!important; padding:14px; overflow-x:auto; }
body.agy-theme-claude [data-testid="planner-response-text"] :not(pre) > code { background: var(--cds-gray-800); padding:2px 4px; border-radius:4px; }
body.agy-theme-claude [data-testid="planner-response-text"] blockquote { border-left:2px solid var(--cds-border-strong); padding-left:16px; color: var(--cds-text-secondary); }
body.agy-theme-claude [data-testid="planner-response-text"] table { display:block; overflow-x:auto; border-collapse:collapse; }
body.agy-theme-claude [data-testid="planner-response-text"] :is(th,td) { padding:9px 12px; border:1px solid var(--cds-border-default); }
body.agy-theme-claude [data-testid="cascade-system-message-toolbar"] { color: var(--cds-text-muted)!important; margin:10px 0 18px; }
body.agy-theme-claude #agy-claude-effort-popover { padding:12px!important; gap:0!important; border-radius:11px!important; }
body.agy-theme-claude .agy-effort-header { color: var(--cds-text-muted); font-size:13px; margin-bottom:20px; }
body.agy-theme-claude .agy-effort-header strong { margin-left:5px; font-weight:500; color: var(--cds-text-primary); }
body.agy-theme-claude .agy-effort-sub { font-size:12px; margin-bottom:9px; }
body.agy-theme-claude .agy-effort-range { appearance:none; -webkit-appearance:none; width:100%; height:20px; margin:0; border:0; border-radius:6px; cursor:pointer; background:linear-gradient(90deg, var(--cds-text-muted) 0%, var(--cds-text-muted) var(--agy-effort-position,50%), var(--cds-surface-1) var(--agy-effort-position,50%)); }
body.agy-theme-claude .agy-effort-range::-webkit-slider-thumb { appearance:none; -webkit-appearance:none; width:16px; height:20px; border-radius:6px; background:#fff; border:0; box-shadow:0 0 0 1px #0002; }
body.agy-theme-claude .agy-effort-range:focus-visible { outline:2px solid var(--cds-text-secondary); outline-offset:3px; }
body.agy-theme-claude .agy-effort-range:disabled { cursor:wait; opacity:.6; }
body.agy-theme-claude .agy-effort-rec { text-align:center; font-size:12px; min-height:18px; margin-top:8px; }
@media(max-width:720px) {
 body.agy-theme-claude [data-testid="autoscroll-viewport"] > .mx-auto { padding-inline:4px; }
 body.agy-theme-claude [data-testid="user-input-step"] > .w-full { max-width:96%; }
}





body.agy-theme-claude #agy-claude-chrome-bar { border:0; background-color: var(--cds-surface-2)!important; pointer-events:auto!important; }
body.agy-theme-claude [data-agy-chat-titlebar-slot] { height:0!important; min-height:0!important; overflow:hidden!important; }
body.agy-theme-claude.agy-cowork-active [data-agy-chat-titlebar] { display:none!important; }
body.agy-theme-claude [data-agy-chat-titlebar] { position:fixed; left:var(--agy-sidebar-edge,256px); right:138px; top:0; height:36px!important; min-height:36px!important; width:auto!important; z-index:10000; background:transparent!important; pointer-events:none; -webkit-app-region:drag; }
body.agy-theme-claude [data-agy-chat-titlebar] > div:first-child { display:none!important; }
body.agy-theme-claude [data-agy-chat-titlebar] [data-testid="pane-titlebar-toolbar"] { padding-right:4px!important; height:36px!important; background:transparent!important; }
/* Keep native auxiliary-pane triggers mounted invisibly without spawning a duplicate second bar below Chrome Bar. */
body.agy-theme-claude div.absolute.right-0.top-0:has([data-testid="toggle-aux-sidebar"]),
body.agy-theme-claude div.absolute.right-0.top-0.z-50:has([data-testid="toggle-aux-sidebar"]),
body.agy-theme-claude button[data-testid="toggle-overview-panel"] {
  position:fixed!important; top:0!important; right:96px!important; height:0!important; width:0!important;
  margin:0!important; padding:0!important; border:0!important; overflow:hidden!important;
  opacity:0!important; pointer-events:none!important; background:transparent!important;
}
body.agy-theme-claude :is(button[data-testid="toggle-aux-sidebar"],button[data-testid="toggle-maximize-pane"]) { opacity:0!important; pointer-events:none!important; }
body.agy-theme-claude #agy-aux-actions { position:static!important; top:auto!important; right:auto!important; display:inline-flex; align-items:center; gap:2px; background:transparent!important; margin-right:2px; -webkit-app-region:no-drag; }
body.agy-theme-claude #agy-aux-actions button { width:28px; height:28px; display:flex; align-items:center; justify-content:center; color: var(--cds-text-muted); background:transparent; border:0; border-radius:6px; cursor:pointer; }
body.agy-theme-claude #agy-aux-actions button:hover { background: var(--cds-fill-ghost-hover); color: var(--cds-text-primary); }
body.agy-theme-claude [data-aux-pane-open] [data-active-tab-id] {
  padding-right:80px!important;
}

body.agy-theme-claude #agy-claude-chrome-bar > button, body.agy-theme-claude .agy-chrome-trailing { pointer-events:auto; }
body.agy-theme-claude [data-agy-window-gap] { margin-right:var(--agy-window-gap, 0px)!important; }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-testid="settings-button"] { display:none; }
body.agy-theme-claude #agy-sidebar-more summary { display:flex; align-items:center; gap:9px; }
body.agy-theme-claude #agy-sidebar-more summary::before { content:none!important; }
body.agy-theme-claude #agy-sidebar-more summary svg { width:16px; height:16px; transition:transform .12s; }
body.agy-theme-claude #agy-sidebar-more[open] summary svg { transform:rotate(90deg); }
body.agy-theme-claude [data-testid="conversation-row-sidebar"]:has([data-agy-row-status])::before { content:none!important; }
body.agy-theme-claude [data-agy-row-volatile] { display:none!important; }
body.agy-theme-claude [data-agy-row-actions], body.agy-theme-claude [data-agy-row-action-inner] {
  position:static!important; background:transparent!important; background-image:none!important; box-shadow:none!important;
}
body.agy-theme-claude [data-agy-row-actions]::before, body.agy-theme-claude [data-agy-row-actions]::after,
body.agy-theme-claude [data-agy-row-action-inner]::before, body.agy-theme-claude [data-agy-row-action-inner]::after {
  background:transparent!important; background-image:none!important; box-shadow:none!important;
}
body.agy-theme-claude [data-agy-row-actions] *, body.agy-theme-claude [data-agy-row-action-inner] * { background-image:none!important; }
body.agy-theme-claude [data-agy-row-status] { position:absolute!important; left:8px; top:50%; transform:translateY(-50%); opacity:1!important; pointer-events:none; width:16px; justify-content:center; }
body.agy-theme-claude [data-testid="project-header"] { margin-top:4px; height:30px!important; }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] > .overflow-y-auto { overflow-anchor:none; scrollbar-gutter:stable; }
body.agy-theme-claude #agy-claude-sidebar-header, body.agy-theme-claude #agy-claude-user-card { flex-shrink:0; }
body.agy-theme-claude [data-testid="section-header"], body.agy-theme-claude [data-testid="pinned-section-header"] { background:transparent!important; color: var(--cds-text-muted)!important; }
body.agy-theme-claude [data-agy-new-chat] { padding:24px 0 12px!important; gap:20px!important; animation:none!important; }
body.agy-theme-claude [data-agy-new-chat] > :not(#agy-new-chat-welcome) { margin-top:auto; max-width:50rem; }
body.agy-theme-claude #agy-new-chat-welcome { display:flex; align-items:center; justify-content:center!important; gap:11px; width:100%; max-width:48rem; padding:0 16px; margin:0 auto!important; box-sizing:border-box; }
body.agy-theme-claude #agy-new-chat-welcome > svg { color:#d97757; width:28px; height:28px; flex-shrink:0; }
body.agy-theme-claude #agy-new-chat-welcome h1 { font-family:AnthropicSerif,Georgia,serif!important; font-size:28px!important; line-height:1.3!important; font-weight:400!important; letter-spacing:-0.01em!important; margin:0; color: var(--cds-text-primary)!important; }
body.agy-theme-claude #root { margin-top:36px!important; height:calc(100vh - 36px)!important; }
body.agy-theme-claude #root div.h-screen.w-screen.flex.flex-col { height:calc(100vh - 36px)!important; padding-top:0!important; }
body.agy-theme-claude #agy-pill-permissions::after,
body.agy-theme-claude #agy-pill-model::after,
body.agy-theme-claude #agy-pill-effort::after { content:' ▾'; font-size:10px; opacity:0.7; }
body.agy-theme-claude [data-agy-new-chat] { padding-top:14px!important; }
body.agy-theme-claude [data-testid="agent-input-box"] { width:min(768px,calc(100% - 32px))!important; max-width:768px!important; margin-left:auto!important; margin-right:auto!important; overflow:visible!important; }
body.agy-theme-claude #agy-claude-composer-footer { width:min(768px,calc(100% - 32px))!important; max-width:768px!important; position:relative!important; z-index:12!important; box-sizing:border-box!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] { width:100%!important; min-height:44px!important; position:relative!important; overflow:visible!important; background-color: var(--cds-surface-3)!important; border:1px solid var(--cds-border-default)!important; outline:none!important; box-sizing:border-box!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"]:focus-within { border-color: var(--cds-border-strong)!important; outline:none!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] > div { background:transparent!important; border-radius:0!important; padding:0!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"],
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] textarea { min-height:42px!important; padding:10px 52px 9px 42px!important; line-height:22px!important; font-size:14px!important; font-weight:400!important; border:0!important; box-shadow:none!important; outline:none!important; color: var(--cds-text-primary)!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"] + p { left:42px!important; top:10px!important; right:52px!important; font-size:14px!important; font-weight:400!important; line-height:22px!important; opacity:1!important; color: var(--cds-text-muted)!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] .agy-enter-btn { right:10px!important; bottom:8px!important; width:28px!important; height:28px!important; background: var(--cds-fill-ghost-selected)!important; border:0!important; border-radius:50%!important; color: var(--cds-text-muted)!important; box-shadow:none!important; z-index:15!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] .agy-enter-btn.active,
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] .agy-enter-btn.is-generating { background:#d97757!important; color:#ffffff!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] .agy-enter-btn:hover { background:var(--cds-border-strong)!important; color: var(--cds-text-primary)!important; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] .agy-enter-btn.active:hover,
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] .agy-enter-btn.is-generating:hover { background:#e08365!important; color:#ffffff!important; }
body.agy-theme-claude #agy-project-environment-btn,
body.agy-theme-claude #agy-project-branch-btn { display:none!important; }
body.agy-theme-claude #agy-btn-attach { border:0!important; background:transparent!important; width:26px!important; height:26px!important; }
body.agy-theme-claude .agy-pill { font-size:13px!important; font-weight:500!important; }
body.agy-theme-claude .agy-claude-disclaimer { margin-top:14px!important; }

body.agy-theme-claude [data-sidebar-scroll-container] { overflow-anchor:none; scrollbar-gutter:stable; padding-bottom:12px!important; box-sizing:border-box!important; }
body.agy-theme-claude #agy-claude-user-card { background: var(--cds-surface-1)!important; }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] { min-height:0!important; height:100%!important; }
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] > .overflow-y-auto { overflow-y:auto!important; min-height:0!important; flex:1 1 0!important; }

body.agy-theme-claude [data-agy-new-chat] > :not(#agy-new-chat-welcome) { margin-top:0; }
body.agy-theme-claude [data-agy-new-chat] > :has([data-testid="agent-input-box"]) { margin-top:auto; flex-shrink:0; }
body.agy-theme-claude [data-agy-new-chat] > :empty { display:none; }

body.agy-theme-claude #agy-chat-location-icon { display:inline-flex; align-items:center; margin-right:3px; }
body.agy-theme-claude #agy-chat-history-overview { width:calc(100% - 32px); max-width:36rem; align-self:center; box-sizing:border-box; padding:12px; border-radius:9px; background-color: var(--cds-surface-1); color: var(--cds-text-muted); font-size:12px; flex-shrink:0; }
body.agy-theme-claude .agy-history-controls { display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; }
body.agy-theme-claude .agy-history-controls button { border:0; background:transparent; border-radius:4px; padding:3px 6px; font-size:12px; color: var(--cds-text-muted); cursor:pointer; }
body.agy-theme-claude .agy-history-controls button[aria-selected="true"], body.agy-theme-claude .agy-history-controls button[aria-pressed="true"] { background: var(--cds-surface-3); color: var(--cds-text-primary); }
body.agy-theme-claude .agy-history-controls button:focus-visible { outline:1px solid var(--cds-text-secondary); outline-offset:2px; }
body.agy-theme-claude .agy-history-cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
body.agy-theme-claude .agy-history-cards > div { background-color: var(--cds-surface-3); border-radius:6px; padding:6px 8px; display:flex; flex-direction:column; gap:2px; }
body.agy-theme-claude .agy-history-cards strong { color: var(--cds-text-primary); font-size:14px; font-weight:600; }
body.agy-theme-claude .agy-history-heatmap { display:grid; grid-template-columns:repeat(26,minmax(0,1fr)); grid-template-rows:repeat(7,1fr); grid-auto-flow:column; gap:4px; margin-top:8px; }
body.agy-theme-claude .agy-history-heatmap span { aspect-ratio:1; border-radius:2px; background: var(--cds-surface-3); }
body.agy-theme-claude .agy-history-heatmap [data-level="1"] { background:#315680; }
body.agy-theme-claude .agy-history-heatmap [data-level="2"] { background:#2b68b3; }
body.agy-theme-claude .agy-history-heatmap [data-level="3"] { background:#3c85df; }
body.agy-theme-claude .agy-history-note { font-size:10px; margin:8px 0 0; color:#92918a; }
body.agy-theme-claude .agy-history-empty { min-height:160px; display:flex; align-items:flex-end; margin:0; }
@media(max-height:640px) { body.agy-theme-claude #agy-chat-history-overview { max-width:28rem; } body.agy-theme-claude .agy-history-heatmap { gap:2px; } }

body.agy-theme-claude [data-agy-new-chat] > :has([data-testid="agent-input-box"]) { margin-top:auto!important; margin-inline:auto!important; width:100%; }
body.agy-theme-claude [data-agy-new-chat] > .px-4:has(> div:only-child:empty) { display:none; }
body.agy-theme-claude [data-agy-new-chat="v229"] [data-testid="home-greeting"] { display:none!important; }
body.agy-theme-claude [data-agy-new-chat="v229"] { align-items:stretch!important; }
body.agy-theme-claude [data-agy-new-chat="v229"] #agy-chat-history-overview { margin-top:0!important; }
body.agy-theme-claude #agy-chat-history-overview { max-width:36rem!important; align-self:center!important; margin-left:auto!important; margin-right:auto!important; }
body.agy-theme-claude .agy-history-models { min-height:170px; max-height:250px; overflow-y:auto; margin-top:10px; }
body.agy-theme-claude .agy-history-models > div { display:flex; justify-content:space-between; align-items:baseline; gap:12px; padding:7px 2px; border-bottom:1px solid #ffffff08; }
body.agy-theme-claude .agy-history-models strong { color:#d2d1c7; font-size:12px; font-weight:500; }
body.agy-theme-claude .agy-history-models span { text-align:right; font-size:11px; }

body.agy-theme-claude .agy-effort-rail { position:relative; height:20px; border-radius:6px; background:linear-gradient(90deg,#777 0%,#777 var(--agy-effort-position,50%),#393938 var(--agy-effort-position,50%)); }
body.agy-theme-claude .agy-effort-rail .agy-effort-range { position:absolute; inset:0; z-index:2; background:transparent; }
body.agy-theme-claude .agy-effort-ticks { position:absolute; inset:0; pointer-events:none; }
body.agy-theme-claude .agy-effort-ticks span { position:absolute; top:50%; transform:translate(-50%,-50%); width:3px; height:3px; border-radius:50%; background:#b0afab; }
body.agy-theme-claude .agy-effort-ticks [data-effort="Medium"] { height:8px; width:3px; border-radius:1px; }
body.agy-theme-claude .agy-model-opt-check { font-size:12px; color:#92918a; font-weight:400; }
body.agy-theme-claude .agy-model-opt-check svg { color:#58a6ff; }


body.agy-theme-claude .agy-activity-label { border:0; background:transparent; color:inherit; padding:0; font:inherit; text-align:left; max-width:min(100%,640px); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
body.agy-theme-claude .agy-activity-label:enabled { cursor:pointer; }
body.agy-theme-claude .agy-activity-label:focus-visible { outline:1px solid #a5a299; outline-offset:4px; }
body.agy-theme-claude [data-turn-content="latest"]:has(#agy-response-activity[data-reasoning-preview]) [data-testid="thinking-collapsible-trigger"] { display:none!important; }
body.agy-theme-claude #agy-clawd { position:absolute; right:12px; bottom:100%; z-index:15; width:96px; height:72px; padding:0; border:0; background:transparent; cursor:default; user-select:none; color:#d97757; opacity:1; transform:translateY(0) scale(1); transform-origin:bottom center; transition:opacity 140ms cubic-bezier(.165,.84,.44,1), transform 180ms cubic-bezier(.22,1,.36,1), visibility 0s linear 0s; }
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"]:has(.agy-enter-btn.active) #agy-clawd,
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"]:has([data-lexical-text="true"]) #agy-clawd,
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"]:has(textarea:not(:placeholder-shown)) #agy-clawd,
body.agy-theme-claude [data-testid="agent-input-box"]:has([data-lexical-text="true"]) #agy-clawd,
body.agy-theme-claude #agy-clawd[data-typing="true"] { opacity:0!important; transform:translateY(8px) scale(0.92)!important; pointer-events:none!important; visibility:hidden!important; transition:opacity 120ms cubic-bezier(.165,.84,.44,1), transform 150ms cubic-bezier(.22,1,.36,1), visibility 0s linear 120ms; }
body.agy-theme-claude [data-testid="agent-input-box"]:has([data-agy-native-error-card="true"], [role="alert"]) #agy-clawd { opacity:0!important; visibility:hidden!important; pointer-events:none!important; }
body.agy-theme-claude #agy-clawd canvas { display:block; width:100%; height:100%; image-rendering:pixelated; }
body.agy-theme-claude #agy-clawd:focus-visible { outline:1px solid #a5a299; border-radius:4px; }

body.agy-theme-claude #agy-pill-permissions[hidden] { display:none!important; }
body.agy-theme-claude [data-agy-permissions-menu] { position:fixed!important; left:var(--agy-mode-left)!important; bottom:var(--agy-mode-bottom)!important; top:auto!important; transform:none!important; z-index:6000; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menu"] { width:254px; max-width:calc(100vw - 16px); max-height:calc(100vh - 100px); overflow:auto; background-color: var(--cds-surface-1); border:1px solid #383836; color:#e1e0d9; border-radius:12px; }
body.agy-theme-claude #agy-pill-permissions { color:#92918a!important; font-weight:400; padding:2px 5px; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menu"] { padding:5px; box-shadow:0 6px 22px #0004; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menu"]::before { content:"Mode"; display:block; padding:0 5px 4px; font-size:12px; line-height:18px; color:#92918a; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menuitem"] { position:relative; border-radius:5px; padding:4px 5px!important; min-height:36px; gap:0!important; font-size:13px; line-height:17px; color:#e1e0d9; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menuitem"] > [data-icon] { display:none!important; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menuitem"] > span:nth-child(2) > span:first-child { font-weight:500; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menuitem"] > span:nth-child(2) > span:nth-child(2) { color:#92918a; font-size:12px; line-height:16px; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menuitem"] > span:last-child { margin-right:16px; color:#2f8fff; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menuitem"]::after { position:absolute; right:5px; top:5px; color:#92918a; font-size:12px; }
body.agy-theme-claude [data-testid="permissions-preset-option-request_review"]::after { content:"1"; }
body.agy-theme-claude [data-testid="permissions-preset-option-default"]::after,
body.agy-theme-claude [data-testid="permissions-preset-option-auto"]::after { content:"2"; }
body.agy-theme-claude [data-testid="permissions-preset-option-turbo"]::after { content:"3"; }
body.agy-theme-claude [data-agy-permissions-menu] [role="menuitem"][data-highlighted] { background:#ffffff0a; }


/* Transcript actions retain the vendor components and their handlers. */
body.agy-theme-claude [data-agy-transcript] { --muted-foreground:#92918a; --secondary-foreground:#b8b5ad; --border:#30302e; --muted:#242423; --background-color: var(--cds-surface-2); --foreground:#e1e0d9; }
body.agy-theme-claude [data-agy-transcript="group"]>button,
body.agy-theme-claude [data-agy-transcript="thinking"]>button { width:100%; min-height:28px!important; padding:3px 8px!important; gap:4px!important; border-radius:5px!important; background:transparent; color:#92918a!important; font-size:14px!important; font-weight:400; }
body.agy-theme-claude [data-agy-transcript="group"]>button:hover,
body.agy-theme-claude [data-agy-transcript="thinking"]>button:hover { background:#ffffff04!important; }
body.agy-theme-claude [data-agy-transcript="group"]>button:focus-visible,
body.agy-theme-claude [data-agy-transcript="thinking"]>button:focus-visible,
body.agy-theme-claude [data-agy-transcript="tool-trigger"]:focus-visible { outline:1px solid #3486eb!important; outline-offset:1px; }
body.agy-theme-claude [data-agy-transcript-native] { display:none!important; }
body.agy-theme-claude .agy-transcript-summary { display:inline-flex; align-items:center; min-width:0; max-width:calc(100% - 20px); gap:5px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
body.agy-theme-claude [data-agy-transcript-prefix] { font-size:0!important; }
body.agy-theme-claude [data-agy-transcript-prefix]::after { content:attr(data-agy-transcript-prefix); font-size:14px; }
body.agy-theme-claude .agy-tool-verb { color:#92918a; }
body.agy-theme-claude .agy-tool-file { color:#e1e0d9; min-width:0; overflow:hidden; text-overflow:ellipsis; }
body.agy-theme-claude .agy-thought-preview { color:#92918a; overflow:hidden; text-overflow:ellipsis; font-weight:400; }
body.agy-theme-claude .agy-transcript-duration { color:#77766f; font-size:12px; flex:none; }
body.agy-theme-claude .agy-tool-diff { display:inline-flex; gap:1px; flex:none; font:11px/16px AnthropicSans,Arial,sans-serif; }
body.agy-theme-claude .agy-tool-added { color:#51ce69; background:#17321d; border-radius:3px 0 0 3px; padding:0 3px; }
body.agy-theme-claude .agy-tool-removed { color:#f06c79; background:#391b20; border-radius:0 3px 3px 0; padding:0 3px; }
body.agy-theme-claude [data-agy-transcript="group"]>button+div,
body.agy-theme-claude [data-agy-transcript="thinking"]>button+div { border:1px solid #30302e!important; border-radius:9px!important; background:transparent!important; padding:0!important; margin:3px 0 9px; box-shadow:none!important; }
body.agy-theme-claude [data-agy-transcript="thinking"]>button+div { padding:8px 10px!important; color:#a5a299!important; font-size:14px; }
body.agy-theme-claude [data-agy-transcript="group"] [data-agy-transcript="group"]>button+div { margin:0 6px 6px; }
body.agy-theme-claude [data-agy-transcript="tool"] { background:transparent!important; color:#e1e0d9; box-shadow:none!important; border-radius:8px; }
body.agy-theme-claude [data-agy-transcript="tool-trigger"] { min-height:30px!important; padding:4px 8px!important; border-radius:5px!important; font-size:14px!important; background:transparent!important; color:#92918a!important; }
body.agy-theme-claude [data-agy-transcript="tool-trigger"] [class*="text-sm"] { font-size:14px!important; }
body.agy-theme-claude [data-agy-transcript="tool-trigger"]:hover { background:#ffffff04!important; }
body.agy-theme-claude [data-agy-tool-detail] { padding:0!important; margin:0 0 5px; }
body.agy-theme-claude [data-agy-tool-detail] pre { background:#232322!important; border-radius:6px; border:0; font-size:12px; line-height:1.55; }
body.agy-theme-claude [data-agy-tool-detail] [class*="shadow"] { box-shadow:none!important; }
body.agy-theme-claude [data-agy-tool-detail] [class*="rounded"] { border-radius:7px; }
body.agy-theme-claude [data-agy-tool-detail] [class*="border"] { border-color:#30302e!important; }
body.agy-theme-claude [data-agy-transcript="group"]>button+div>div>div>[data-agy-transcript="tool"]+* { border-top:1px solid #30302e; }
body.agy-theme-claude [data-testid="diff-line-count"] { gap:1px!important; font-size:11px!important; line-height:16px!important; }
body.agy-theme-claude [data-testid="diff-line-count"]>span { padding:0 3px!important; border-radius:3px; }
body.agy-theme-claude [data-testid="diff-line-count"]>span:first-child { background:#17321d!important; color:#51ce69!important; }
body.agy-theme-claude [data-testid="diff-line-count"]>span:nth-child(2) { background:#391b20!important; color:#f06c79!important; }
body.agy-theme-claude .agy-transcript-tasks { list-style:none; border:1px solid #30302e; border-radius:9px; padding:12px 16px; margin:6px 0 12px; display:flex; flex-direction:column; gap:6px; font-size:14px; line-height:20px; }
body.agy-theme-claude .agy-transcript-tasks li { display:flex; gap:8px; align-items:baseline; }
body.agy-theme-claude .agy-task-status { display:inline-flex; width:12px; height:12px; border:1px solid #77766f; border-radius:50%; flex:none; align-self:center; align-items:center; justify-content:center; font-size:9px; }
body.agy-theme-claude .agy-transcript-tasks [data-status="running"] .agy-task-status { border-style:dashed; border-color:#b3afa5; animation:agy-task-spin 1.8s linear infinite; }
body.agy-theme-claude .agy-transcript-tasks [data-status="done"] .agy-task-status { border-color:#92918a; color: var(--cds-text-secondary); }
body.agy-theme-claude .agy-transcript-tasks [data-status="done"]>span:last-child { color:#92918a; }
body.agy-theme-claude [data-testid="planner-response-text"] .contains-task-list { border:1px solid #30302e; border-radius:9px; padding:12px 16px!important; list-style:none!important; }
body.agy-theme-claude [data-testid="planner-response-text"] .task-list-item { display:flex; gap:8px; align-items:baseline; padding:2px 0; }
body.agy-theme-claude [data-testid="planner-response-text"] .task-list-item input { appearance:none; width:12px; height:12px; border:1px solid #77766f; border-radius:50%; flex:none; }
body.agy-theme-claude [data-testid="planner-response-text"] .task-list-item input:checked { background:#92918a; box-shadow:inset 0 0 0 2px #262624; }
@keyframes agy-task-spin { to { transform:rotate(360deg); } }
@media(prefers-reduced-motion:reduce) { body.agy-theme-claude .agy-transcript-tasks [data-status="running"] .agy-task-status { animation:none; } }


body.agy-theme-claude .agy-inline-file-toggle{display:inline-flex;align-items:center;justify-content:center;width:20px;height:22px;padding:0;margin-left:3px;border:0;border-radius:4px;background:transparent;color:#92918a;cursor:pointer;font:14px/1 Arial,sans-serif;transition:transform 120ms ease}
body.agy-theme-claude .agy-inline-file-toggle[aria-expanded="true"]{transform:rotate(90deg)}
body.agy-theme-claude .agy-inline-file-toggle:hover{color:#e1e0d9;background:#ffffff08}
body.agy-theme-claude .agy-inline-file-toggle:focus-visible{outline:1px solid #3486eb;outline-offset:1px}
body.agy-theme-claude .agy-inline-file-preview{padding:3px 8px 8px!important;min-width:0;color:#e1e0d9}
body.agy-theme-claude .agy-inline-file-preview[hidden]{display:none!important}
body.agy-theme-claude .agy-inline-file-path{font-size:12px;color:#b8b5ad;overflow-wrap:anywhere;padding:5px 0 8px}
body.agy-theme-claude .agy-inline-file-code{max-height:300px;overflow:auto;background:#232322;border-radius:6px;font:12px/20px Consolas,'Courier New',monospace;tab-size:4;padding:3px 0}
body.agy-theme-claude .agy-inline-file-line{display:grid;grid-template-columns:16px 28px minmax(max-content,1fr);min-height:20px;padding:0 6px}
body.agy-theme-claude .agy-inline-file-line code{font:inherit!important;white-space:pre;background:transparent!important;border:0!important;padding:0 4px!important;color:#e1e0d9!important}
body.agy-theme-claude .agy-inline-file-number,body.agy-theme-claude .agy-inline-file-sign{color:#92918a;text-align:right;user-select:none;padding-right:5px}
body.agy-theme-claude .agy-inline-file-line[data-type="added"]{background:#23452a}
body.agy-theme-claude .agy-inline-file-line[data-type="removed"]{background:#48242b}
body.agy-theme-claude .agy-inline-file-note{color:#92918a;font-size:11px;line-height:1.45;margin-top:6px}
body.agy-theme-claude [data-agy-transcript-redundant]>button{display:none!important}
body.agy-theme-claude [data-agy-transcript-redundant]>button+div{border:0!important;background:transparent!important;margin:0!important;padding:0!important;border-radius:0!important}
body.agy-theme-claude [data-agy-transcript-redundant] [data-agy-transcript="group"]>button+div{margin:3px 0 9px}

/* Claude Markdown: native parsing and actions, separate transcript typography. */
body.agy-theme-claude [data-agy-markdown]{font-family:AnthropicSerif,Georgia,serif!important;font-size:16px!important;line-height:1.6!important;color:#e1e0d9!important;--muted:#242423;--border:#30302e;--foreground:#e1e0d9;--muted-foreground:#92918a;gap:10px!important}
body.agy-theme-claude [data-agy-markdown] :is(p,ul,ol,blockquote,table,pre){margin-top:0;margin-bottom:10px}
body.agy-theme-claude [data-agy-markdown] :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,th,td){font-family:AnthropicSerif,Georgia,serif!important}
body.agy-theme-claude [data-agy-markdown] :is(h1,h2,h3,h4,h5,h6){font-weight:650!important;line-height:1.4!important;margin:16px 0 5px!important;color:#e1e0d9!important}
body.agy-theme-claude [data-agy-markdown] h1{font-size:1.2em!important}body.agy-theme-claude [data-agy-markdown] h2{font-size:1.12em!important}body.agy-theme-claude [data-agy-markdown] h3{font-size:1.06em!important}body.agy-theme-claude [data-agy-markdown] h4{font-size:1em!important}body.agy-theme-claude [data-agy-markdown] h5{font-size:.96em!important}body.agy-theme-claude [data-agy-markdown] h6{font-size:.92em!important;color:#92918a!important}
body.agy-theme-claude [data-agy-markdown] :is(strong,b){font-weight:650!important}body.agy-theme-claude [data-agy-markdown] :is(em,i){font-style:italic}body.agy-theme-claude [data-agy-markdown] :is(del,s){color:#b8b5ad}
body.agy-theme-claude [data-agy-markdown] :is(ul,ol){padding-left:24px!important;list-style-position:outside!important}
body.agy-theme-claude [data-agy-markdown] ul{list-style-type:disc!important}body.agy-theme-claude [data-agy-markdown] ul ul{list-style-type:circle!important}body.agy-theme-claude [data-agy-markdown] ul ul ul{list-style-type:square!important}
body.agy-theme-claude [data-agy-markdown] ol{list-style-type:decimal!important}body.agy-theme-claude [data-agy-markdown] ol ol{list-style-type:lower-alpha!important}body.agy-theme-claude [data-agy-markdown] ol ol ol{list-style-type:lower-roman!important}
body.agy-theme-claude [data-agy-markdown] li{padding-left:1px;margin:2px 0}body.agy-theme-claude [data-agy-markdown] li>:is(ul,ol){margin:2px 0}body.agy-theme-claude [data-agy-markdown] li>p{margin:0 0 4px}
body.agy-theme-claude [data-agy-markdown] .contains-task-list{border:0!important;border-radius:0!important;padding:0!important;margin:7px 0!important;list-style:none!important}
body.agy-theme-claude [data-agy-markdown] .task-list-item{display:list-item!important;list-style:none!important;padding:1px 0!important}
body.agy-theme-claude [data-agy-markdown] .task-list-item input{appearance:auto!important;accent-color:#676761;width:12px!important;height:12px!important;border-radius:2px!important;box-shadow:none!important;margin-right:7px;vertical-align:baseline}
body.agy-theme-claude [data-agy-markdown] .task-checked-content,body.agy-theme-claude [data-agy-markdown] .task-list-item:has(input:checked){color:var(--cds-text-muted);text-decoration:line-through}
body.agy-theme-claude [data-agy-markdown] a{color:#73b5e4!important;text-decoration:underline!important;text-decoration-thickness:1px;text-underline-offset:2px;overflow-wrap:anywhere}
body.agy-theme-claude [data-agy-markdown] blockquote{background:transparent!important;border:0!important;border-left:2px solid var(--cds-border-default)!important;color:var(--cds-text-muted)!important;padding:0 0 0 14px!important;margin:5px 0 12px!important;border-radius:0!important}
body.agy-theme-claude [data-agy-markdown] blockquote blockquote{margin:6px 0!important}
body.agy-theme-claude [data-agy-markdown] code:not(pre code){font-family:Consolas,'Courier New',monospace!important;font-size:.85em!important;background:var(--cds-gray-800)!important;color:var(--cds-text-primary)!important;padding:1px 4px!important;border-radius:3px!important;font-weight:500}
body.agy-theme-claude [data-agy-markdown] pre{background-color: var(--cds-surface-0)!important;border:1px solid var(--cds-border-subtle)!important;border-radius:10px!important;box-shadow:none!important;padding:12px!important;overflow:auto;font:13px/1.65 Consolas,'Courier New',monospace!important}
body.agy-theme-claude [data-agy-markdown] pre:has(>[data-agy-md-code-card]){border:0!important;background:transparent!important;padding:0!important;overflow:visible}
body.agy-theme-claude [data-agy-md-code-card]{background-color: var(--cds-surface-0)!important;border:1px solid var(--cds-border-subtle)!important;border-radius:10px!important;overflow:hidden;box-shadow:none!important;margin:0!important}
body.agy-theme-claude [data-agy-md-code-header]{background:transparent!important;border:0!important;padding:9px 12px 3px!important;min-height:26px!important;border-radius:0!important;font:11px/16px AnthropicSans,Arial,sans-serif!important;color:var(--cds-text-muted)!important}
body.agy-theme-claude [data-agy-md-code-header]>:first-child{font:inherit!important;color:inherit!important}
body.agy-theme-claude [data-agy-md-code-toolbar]{opacity:0;transition:opacity 120ms ease}
body.agy-theme-claude [data-agy-md-code-card]:hover [data-agy-md-code-toolbar],body.agy-theme-claude [data-agy-md-code-card]:focus-within [data-agy-md-code-toolbar]{opacity:1}
body.agy-theme-claude [data-agy-md-code-body]{padding:4px 12px 12px!important;overflow-x:auto}
body.agy-theme-claude [data-agy-md-code-body] .code-block,body.agy-theme-claude [data-agy-md-code-body] .code-block *{font-family:Consolas,'Courier New',monospace!important;font-size:13px!important;line-height:1.65!important}
body.agy-theme-claude [data-agy-md-code-body] .line-content{white-space:pre!important;word-break:normal!important}
body.agy-theme-claude [data-agy-markdown] :is(table,th,td){border-left:0!important;border-right:0!important;border-top:0!important;border-radius:0!important;background:transparent!important}
body.agy-theme-claude [data-agy-markdown] table{display:table!important;width:100%!important;border-collapse:collapse!important;font-size:14px!important}
body.agy-theme-claude [data-agy-markdown] :is(th,td){padding:7px 3px!important;border-bottom:1px solid var(--cds-border-subtle)!important;line-height:1.55;vertical-align:top}
body.agy-theme-claude [data-agy-markdown] th{font-weight:650!important}body.agy-theme-claude [data-agy-markdown] tbody tr:last-child td{border-bottom:0!important}
body.agy-theme-claude [data-agy-markdown] hr{border:0!important;border-top:1px solid var(--cds-border-subtle)!important;margin:18px 0!important;height:0!important}
body.agy-theme-claude [data-agy-markdown] img{max-width:100%;height:auto;border-radius:6px}
body.agy-theme-claude [data-agy-markdown] kbd{font:12px Consolas,'Courier New',monospace;background:var(--cds-gray-800);border:1px solid var(--cds-border-default);border-radius:4px;padding:1px 4px}
body.agy-theme-claude [data-agy-markdown] :is(sup,sub){font-size:.75em;line-height:0}
body.agy-theme-claude [data-agy-markdown] details>summary{cursor:pointer}body.agy-theme-claude [data-agy-markdown] :is(.katex-display,.mermaid){max-width:100%;overflow-x:auto}
@media(prefers-reduced-motion:reduce){body.agy-theme-claude [data-agy-md-code-toolbar]{transition:none}}


body.agy-theme-claude [data-agy-single-file]>button{display:none!important}
body.agy-theme-claude [data-agy-single-file]>button+div{border:0!important;background:transparent!important;margin:0!important;padding:0!important}
body.agy-theme-claude [data-agy-single-file] [data-agy-transcript="tool"]:has(>.agy-inline-file-preview:not([hidden])){border:1px solid var(--cds-border-default);border-radius:9px}
body.agy-theme-claude [data-agy-transcript="group"]>button+div>div>div>.flex.flex-row+.flex.flex-row{border-top:1px solid var(--cds-border-default)}

/* Claude settings */
body.agy-theme-claude [role="dialog"][aria-label="Settings"] { width:86vw!important; max-width:1440px!important; height:calc(100vh - 80px)!important; max-height:calc(100vh - 80px)!important; border-radius:12px!important; border:1px solid var(--cds-border-default)!important; background: var(--cds-surface-2)!important; color:var(--cds-text-primary); box-shadow:none!important; font-size:14px; }
body.agy-theme-claude [data-agy-settings-sidebar] { width:208px!important; min-width:208px!important; flex:0 0 208px!important; border-right:1px solid var(--cds-border-subtle); background: var(--cds-surface-1)!important; }
body.agy-theme-claude [data-agy-settings-sidebar] .bg-sidebar { background: var(--cds-surface-1)!important; }
body.agy-theme-claude [data-agy-settings-sidebar] [data-testid^="settings-nav-item-"] { min-height:30px; padding:5px 8px!important; margin:0 12px!important; gap:10px!important; border-radius:6px!important; color:var(--cds-text-secondary); font-size:14px; }
body.agy-theme-claude [data-agy-settings-sidebar] .bg-sidebar-secondary, body.agy-theme-claude [data-agy-settings-sidebar] .agy-active-tab { background: var(--cds-fill-ghost-selected)!important; color:var(--cds-text-primary); }
body.agy-theme-claude [data-agy-settings-sidebar]:has(#agy-tab-general-plus.agy-active-tab) [data-testid^="settings-nav-item-"]:not(#agy-tab-general-plus) { background:transparent!important; }
body.agy-theme-claude [data-agy-settings-sidebar] h1 { font-size:12px; font-weight:400; color:var(--cds-text-muted); margin:10px 3px 6px; }
body.agy-theme-claude .agy-settings-nav-icon { width:17px; height:17px; flex-shrink:0; color:var(--cds-text-secondary); }
body.agy-theme-claude #agy-settings-search-wrap { display:flex; align-items:center; gap:8px; height:32px; margin:12px 12px 8px; padding:0 8px; color:var(--cds-text-muted); background-color: var(--cds-surface-1); border:1px solid var(--cds-border-default); border-radius:7px; }
body.agy-theme-claude #agy-settings-search-wrap svg { width:16px; height:16px; flex-shrink:0; }
body.agy-theme-claude #agy-settings-search { width:100%; min-width:0; padding:0; border:0; outline:none; background:transparent; color:var(--cds-text-primary); font:inherit; font-size:13px; }
body.agy-theme-claude #agy-settings-search-wrap:focus-within { border-color:var(--cds-border-strong); }
/* Fix native Antigravity 2.40 settings search icon alignment so icon never overlaps text (Photo 7) */
body.agy-theme-claude [data-agy-settings-sidebar] input[type="search"]:not(#agy-settings-search),
body.agy-theme-claude [data-agy-settings-sidebar] input[placeholder*="Search" i]:not(#agy-settings-search) {
  height:32px !important;
  padding-left:32px !important;
  padding-right:10px !important;
  border-radius:8px !important;
  border:1px solid var(--cds-border-default) !important;
  background:var(--cds-surface-0) !important;
  color:var(--cds-text-primary) !important;
  font-size:13px !important;
  line-height:32px !important;
  box-shadow:none !important;
}
body.agy-theme-claude [data-agy-settings-sidebar] div:has(> input[placeholder*="Search" i]) > svg {
  top:50% !important;
  transform:translateY(-50%) !important;
  left:10px !important;
  width:15px !important;
  height:15px !important;
  color:var(--cds-text-muted) !important;
  pointer-events:none !important;
}
body.agy-theme-claude [data-agy-settings-filtered] { display:none!important; }
body.agy-theme-claude [data-agy-settings-content], body.agy-theme-claude #agy-general-plus-panel { background: var(--cds-surface-2)!important; color:var(--cds-text-primary)!important; max-width:none!important; min-width:0; scrollbar-color:var(--cds-text-muted) transparent; scrollbar-width:thin; }
body.agy-theme-claude [data-agy-settings-content] .bg-background, body.agy-theme-claude [data-agy-settings-content] .bg-card { background: var(--cds-surface-2)!important; }
body.agy-theme-claude [data-agy-settings-content] [class~="p-6"] { padding:64px 26px 28px!important; }
body.agy-theme-claude [data-agy-settings-content] .max-w-2xl, body.agy-theme-claude [data-agy-settings-content] .max-w-3xl, body.agy-theme-claude [data-agy-settings-content] .max-w-4xl { max-width:none!important; margin-left:0!important; margin-right:0!important; }
body.agy-theme-claude #agy-general-plus-panel { padding:0!important; }

body.agy-theme-claude [data-agy-settings-content] [class~="py-2"][class~="justify-between"] { padding:12px 0!important; min-height:52px; gap:24px; border-bottom:1px solid var(--cds-border-subtle); }
body.agy-theme-claude [data-agy-settings-content] [class~="rounded-xl"][class~="border"] { border:0!important; border-radius:0!important; background:transparent!important; }
body.agy-theme-claude [data-agy-settings-content] [class*="divide-y"] > * + * { border-top:0!important; }
body.agy-theme-claude [data-agy-settings-content] h2 { font-size:15px!important; font-weight:600!important; color:var(--cds-text-primary)!important; }
body.agy-theme-claude [data-agy-settings-content] h3 { font-size:14px!important; font-weight:600!important; }
body.agy-theme-claude [data-agy-settings-content] .text-muted-foreground { color:var(--cds-text-muted)!important; }
body.agy-theme-claude [data-agy-settings-content] button:not([role="switch"]), body.agy-theme-claude [data-agy-settings-content] select, body.agy-theme-claude [data-agy-settings-content] input:not([type="checkbox"]):not([type="range"]), body.agy-theme-claude [data-agy-settings-content] textarea { border-radius:6px!important; font-size:13px; }
body.agy-theme-claude [data-agy-settings-content] .bg-secondary, body.agy-theme-claude [data-agy-settings-content] .bg-muted { background: var(--cds-surface-3)!important; }
body.agy-theme-claude [data-agy-settings-content] [role="switch"] { width:36px!important; height:20px!important; border:0!important; }
body.agy-theme-claude [data-agy-settings-content] [role="switch"][aria-checked="true"] { background:#2c7ad6!important; }
body.agy-theme-claude [data-agy-settings-content] [role="switch"][aria-checked="false"] { background: var(--cds-border-default)!important; }
body.agy-theme-claude [data-agy-settings-content] [role="switch"] > span { width:16px!important; height:16px!important; background:#fff!important; }
body.agy-theme-claude [data-agy-settings-content] [role="switch"][aria-checked="true"] > span { transform:translateX(18px)!important; }
body.agy-theme-claude [data-agy-settings-content] [role="switch"][aria-checked="false"] > span { transform:translateX(2px)!important; }
@media(max-width:800px) { body.agy-theme-claude [role="dialog"][aria-label="Settings"] { width:calc(100vw - 20px)!important; height:calc(100vh - 40px)!important; max-height:calc(100vh - 40px)!important; } body.agy-theme-claude [data-agy-settings-sidebar] { width:168px!important; min-width:168px!important; flex-basis:168px!important; } body.agy-theme-claude [data-agy-settings-content] [class~="p-6"] { padding:24px 18px!important; } }
/* End Claude settings */

body.agy-theme-claude #agy-response-activity { display:flex; align-items:center; gap:12px; padding:14px 4px 20px; color:var(--cds-text-muted); font-size:14px; line-height:24px; min-height:24px; }
body.agy-theme-claude .agy-activity-spark { position:relative; display:inline-block; width:28px; height:28px; overflow:hidden; color:#d97757; flex-shrink:0; user-select:none; }
body.agy-theme-claude .agy-activity-spark > span { position:absolute; top:0; left:0; right:0; display:block; }
body.agy-theme-claude .agy-activity-spark svg { display:block; width:100%; height:auto; fill:currentColor; }
body.agy-theme-claude .agy-visually-hidden { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
body.agy-theme-claude #agy-stream-overlay { position:fixed; inset:0; pointer-events:none; user-select:none; z-index:500; }
::highlight(agy-stream-incoming) { color:transparent; text-shadow:none; }
@media(prefers-reduced-motion:reduce) { body.agy-theme-claude .agy-activity-spark > span { animation:none!important; } }

body.agy-theme-claude:has(#agy-response-activity) [data-testid="agent-loading"],
body.agy-theme-claude[data-agy-talking] [data-testid="agent-loading"] { display:none!important; }
body.agy-theme-claude [data-testid="planner-response-text"] span[style*="fade-in"] { animation:none!important; }

body.agy-theme-claude [role="article"][aria-label="User message"]:has(.agy-message-actions) .user-input-buttons-container { display:none!important; }
body.agy-theme-claude [data-testid="user-input-step"] .agy-message-actions { display:flex; align-items:center; justify-content:flex-end; align-self:flex-end; gap:4px; color:var(--cds-text-muted); min-height:24px; margin-top:4px; opacity:0; transition:opacity .12s; }
body.agy-theme-claude [data-testid="user-input-step"]:hover .agy-message-actions, body.agy-theme-claude [data-testid="user-input-step"]:focus-within .agy-message-actions { opacity:1; }
body.agy-theme-claude .agy-message-actions > span { font-size:11px; margin-right:5px; max-width:380px; }
body.agy-theme-claude .agy-message-actions button { display:flex; align-items:center; justify-content:center; width:25px; height:25px; padding:4px; color:var(--cds-text-muted); background:transparent; border:0; border-radius:5px; cursor:pointer; }
body.agy-theme-claude .agy-message-actions button[hidden] { display:none; }
body.agy-theme-claude .agy-message-actions button:hover { color:var(--cds-text-primary); background:var(--cds-fill-ghost-hover); }
body.agy-theme-claude .agy-message-actions button:focus-visible { outline:1px solid var(--cds-text-secondary); }
body.agy-theme-claude [data-agy-editing] > :not(.agy-message-editor), body.agy-theme-claude [data-agy-editing] > .agy-message-actions { display:none!important; }
body.agy-theme-claude .agy-message-editor { align-self:flex-end; width:min(100%,42rem); background:var(--cds-surface-3); border:1px solid var(--cds-border-strong); border-radius:16px; padding:12px; box-sizing:border-box; }
body.agy-theme-claude .agy-message-editor textarea { display:block; width:100%; min-height:90px; max-height:360px; resize:vertical; background:transparent; color:var(--cds-text-primary); border:0; outline:none; font-size:15px; line-height:1.55; }
body.agy-theme-claude .agy-message-edit-actions { display:flex; align-items:center; justify-content:flex-end; gap:8px; margin-top:10px; }
body.agy-theme-claude .agy-message-edit-actions > span { margin-right:auto; font-size:12px; color:var(--cds-text-secondary); }
body.agy-theme-claude .agy-message-edit-actions button { font-size:13px; border:1px solid var(--cds-border-default); background:transparent; color:var(--cds-text-primary); border-radius:7px; padding:5px 12px; cursor:pointer; }
body.agy-theme-claude .agy-message-edit-actions .agy-message-edit-send { background:var(--cds-text-primary); color:var(--cds-surface-0); }
body.agy-theme-claude .agy-message-edit-actions button:disabled { opacity:.5; cursor:wait; }
body.agy-theme-claude [data-agy-message-revision] [data-quotable], body.agy-theme-claude [data-agy-replaced-turn] { display:none!important; }
body.agy-theme-claude .agy-revised-message-text { font-size:15px; line-height:1.55; white-space:pre-wrap; overflow-wrap:anywhere; color:var(--cds-text-primary); }

/* ─── Official Claude Desktop v4.29.0.0 CDS v2 Refinements ────────────── */
body.agy-theme-claude #agy-claude-chrome-bar {
  height: var(--df-chrome-bar-height);
  background: var(--cds-surface-2);
  border-bottom: 1px solid var(--cds-border-subtle);
}
body.agy-theme-claude div[role="navigation"][aria-label="Sidebar"] {
  background: var(--cds-surface-1) !important;
  border-right: 1px solid var(--cds-border-subtle) !important;
}
body.agy-theme-claude #agy-new-chat-welcome h1 {
  font-family: 'AnthropicSerif', Georgia, serif !important;
  font-size: 34px !important;
  line-height: 1.25 !important;
  font-weight: 400 !important;
  letter-spacing: -0.02em !important;
  color: var(--cds-text-primary) !important;
}
body.agy-theme-claude [data-testid="conversation-row-sidebar"] {
  min-height: var(--df-row-h);
  font-size: var(--df-row-font);
  border-radius: 8px;
}
body.agy-theme-claude [data-testid="planner-response-text"] {
  color: var(--cds-text-primary) !important;
}
body.agy-theme-claude [data-testid="planner-response-text"] pre {
  background: var(--cds-surface-0) !important;
  border: 1px solid var(--cds-border-subtle) !important;
  border-radius: 10px !important;
}
body.agy-theme-claude [data-testid="planner-response-text"] :not(pre) > code {
  background: var(--cds-gray-750) !important;
  border: 1px solid var(--cds-border-subtle);
  border-radius: 5px;
  padding: 1px 5px;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] {
  width: 100% !important;
  max-width: 768px !important;
  min-height: 44px !important;
  padding: 0 !important;
  margin: 0 auto !important;
  background: var(--cds-surface-3) !important;
  border: 1px solid var(--cds-border-default) !important;
  border-radius: 14px !important;
  box-shadow: none !important;
}
/* Keep the native editor flat inside its own input field. */
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] > div,
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] > div > div {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  border-radius: 0 !important;
}
/* Reserve right padding so text NEVER collides with the send button */
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"],
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] textarea {
  min-height: 42px !important;
  padding: 10px 52px 9px 42px !important;
  box-sizing: border-box !important;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"] + p {
  left: 42px !important;
  top: 10px !important;
  right: 52px !important;
}
body.agy-theme-claude #agy-claude-composer-footer {
  width: 100% !important;
  max-width: 768px !important;
  margin: 0 auto !important;
  min-height: 32px !important;
  background: transparent !important;
  border: 0 !important;
  border-radius: 0 !important;
  padding: 4px 0 0 !important;
  box-shadow: none !important;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] #agy-btn-attach {
  position: absolute !important;
  left: 8px !important;
  top: 7px !important;
  width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  z-index: 15 !important;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] .agy-enter-btn:not(.active):not(.is-generating) {
  opacity: 0 !important;
  pointer-events: none !important;
}
body.agy-theme-claude #agy-claude-composer-footer .agy-composer-footer-left,
body.agy-theme-claude #agy-claude-composer-footer .agy-composer-footer-right {
  min-width: 0;
}
body.agy-theme-claude #agy-claude-composer-footer #agy-claude-project-pills {
  width: auto !important;
  margin: 0 !important;
  gap: 4px !important;
}
body.agy-theme-claude #agy-claude-composer-footer .agy-project-pill,
body.agy-theme-claude #agy-claude-composer-footer .agy-ctrl-pill {
  height: 28px !important;
  padding: 0 6px !important;
  border: 0 !important;
  border-radius: 6px !important;
  background: transparent !important;
  box-shadow: none !important;
}
/* Kill black native scroll-fade gradient bar above composer */
body.agy-theme-claude main [class*="bg-gradient-to-t"],
body.agy-theme-claude main [class*="bg-gradient-to-b"][class*="from-background"] {
  background-image: none !important;
  background-color: transparent !important;
}
/* Warm Claude 4.29 sidebar color fidelity: ONE flat #1f1e1d surface with zero dark intersecting boxes */
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] div:not(#agy-claude-user-card):not(#agy-cl-update-pill):not(.agy-project-badge),
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-testid="project-header"],
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-testid="project-header"] > *,
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] .bg-sidebar-secondary,
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] .bg-card {
  background-color: transparent !important;
}
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-testid="project-header"]:hover,
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"]:hover {
  background-color: var(--cds-fill-ghost-hover) !important;
}
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"][data-active="true"],
body.agy-theme-claude [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"][aria-current="page"] {
  background-color: var(--cds-fill-ghost-selected) !important;
}
body.agy-theme-claude main {
  background-color: var(--cds-surface-2) !important;
}
body.agy-theme-claude #agy-cl-update-pill {
  height: 28px !important;
  margin: 4px 10px 6px !important;
  padding: 0 10px !important;
  border-radius: 7px !important;
  background: rgba(217, 119, 87, 0.14) !important;
  border: 1px solid rgba(217, 119, 87, 0.30) !important;
  color: #e89b80 !important;
  font-size: 12px !important;
}
body.agy-theme-claude .agy-ctrl-pill,
body.agy-theme-claude .agy-btn-plus-big {
  height: 28px !important;
  padding: 0 10px !important;
  border-radius: 8px !important;
  border: 1px solid var(--cds-border-subtle) !important;
  background: transparent !important;
  color: var(--cds-text-secondary) !important;
  font-size: 12.5px !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
}
body.agy-theme-claude .agy-ctrl-pill:hover,
body.agy-theme-claude .agy-btn-plus-big:hover {
  background: var(--cds-fill-ghost-hover) !important;
  border-color: var(--cds-border-default) !important;
  color: var(--cds-text-primary) !important;
}
body.agy-theme-claude .agy-new-btn .agy-new-plus-icon {
  width: 20px !important;
  height: 20px !important;
  border-radius: 999px !important;
  background: #d97757 !important;
  color: #ffffff !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}
body.agy-theme-claude #agy-claude-user-card {
  position: static !important;
  width: calc(100% - 16px) !important;
  margin: 6px 8px 10px !important;
  padding: 8px 10px !important;
  min-height: 48px !important;
  height: auto !important;
  box-sizing: border-box !important;
  border-radius: 10px !important;
  border: 1px solid var(--cds-border-subtle) !important;
  background: var(--cds-surface-2) !important;
  display: flex !important;
  align-items: center !important;
  gap: 10px !important;
  font-size: 13px !important;
  text-align: left !important;
  flex-shrink: 0 !important;
  overflow: visible !important;
}
body.agy-theme-claude #agy-claude-user-card .agy-cl-user-avatar {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: #3a3936;
  color: #faf9f5;
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}
body.agy-theme-claude #agy-claude-user-card .agy-cl-user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
body.agy-theme-claude #agy-claude-user-card .agy-cl-user-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
body.agy-theme-claude #agy-claude-user-card .agy-cl-user-name {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.25;
  color: var(--cds-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
body.agy-theme-claude #agy-claude-user-card .agy-cl-user-plan {
  font-size: 11.5px;
  line-height: 1.2;
  color: var(--cds-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
body.agy-theme-claude #agy-cl-update-pill {
  width: calc(100% - 16px) !important;
  margin: 4px 8px 2px !important;
  flex-shrink: 0 !important;
  box-sizing: border-box !important;
}
body.agy-theme-claude [data-testid="project-header"] span.truncate:is(:not([data-agy-folder-name]), [data-agy-folder-name=""]) {
  font-size: 13.5px !important;
  color: var(--cds-text-secondary) !important;
}
body.agy-theme-claude .agy-claude-popover,
body.agy-theme-claude #agy-claude-user-menu,
body.agy-theme-claude #agy-claude-model-popover,
body.agy-theme-claude #agy-claude-effort-popover,
body.agy-theme-claude #agy-claude-plus-popover,
body.agy-theme-claude #agy-claude-hamburger-menu {
  background: var(--cds-surface-popover) !important;
  border: 1px solid var(--cds-border-default) !important;
  box-shadow: var(--cds-shadow-popover) !important;
  border-radius: 12px !important;
  animation: cds-reveal-in 160ms var(--cds-ease-out) both;
  transform-origin: bottom center;
}

/* ─── Official CDS v2 Micro-Animations (Claude 4.29.0.0) ──────────────── */
@keyframes cds-reveal-in {
  from { opacity: 0; transform: translateY(4px) scale(0.975); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes cds-shimmer-text-band {
  0% { background-position: 140% 0; }
  100% { background-position: -40% 0; }
}
@keyframes dframe-clay-breathe {
  0%, 100% { opacity: 0.72; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.06); }
}
@keyframes cds-working-dot-halo {
  0% { box-shadow: 0 0 0 0 hsla(var(--accent-brand) / 0.55); }
  70% { box-shadow: 0 0 0 5px hsla(var(--accent-brand) / 0); }
  100% { box-shadow: 0 0 0 0 hsla(var(--accent-brand) / 0); }
}
body.agy-theme-claude [data-testid="conversation-row-sidebar"][data-active="true"] [data-agy-row-status] {
  animation: cds-working-dot-halo 1.8s var(--cds-ease-out) infinite;
}
body.agy-theme-claude .agy-mode-pill,
body.agy-theme-claude .agy-sidebar-row-btn,
body.agy-theme-claude .agy-ctrl-pill,
body.agy-theme-claude .agy-project-pill,
body.agy-theme-claude .agy-chrome-btn,
body.agy-theme-claude [data-testid="conversation-row-sidebar"] {
  transition: background-color 140ms var(--cds-ease-out), color 140ms var(--cds-ease-out), border-color 140ms var(--cds-ease-out), transform 110ms var(--cds-ease-snap) !important;
}
body.agy-theme-claude .agy-mode-pill:active,
body.agy-theme-claude .agy-sidebar-row-btn:active,
body.agy-theme-claude .agy-ctrl-pill:active,
body.agy-theme-claude .agy-project-pill:active,
body.agy-theme-claude .agy-chrome-btn:active {
  transform: scale(0.975) !important;
}
body.agy-theme-claude .agy-enter-btn {
  transition: background-color 150ms var(--cds-ease-out), opacity 150ms var(--cds-ease-out), transform 120ms var(--cds-ease-overshoot) !important;
}
body.agy-theme-claude .agy-enter-btn:active {
  transform: scale(0.92) !important;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"] {
  transition: border-color 180ms var(--cds-ease-out), box-shadow 180ms var(--cds-ease-out) !important;
}
body.agy-theme-claude div[id="antigravity.agentSidePanelInputBox"]:focus-within {
  border-color: var(--cds-border-strong) !important;
}
body.agy-theme-claude #agy-response-activity .agy-activity-label {
  background: linear-gradient(90deg, var(--cds-text-muted) 25%, var(--cds-text-primary) 50%, var(--cds-text-muted) 75%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent !important;
  animation: cds-shimmer-text-band 2.2s linear infinite;
}
/* Claude 4.29 inline context token counter, warning pulse, live turn timer & streaming caret */
body.agy-theme-claude #agy-pill-context {
  width: auto !important;
  min-width: 24px !important;
  padding: 0 7px !important;
  gap: 5px !important;
}
body.agy-theme-claude #agy-pill-context[data-tok]::after {
  content: attr(data-tok);
  font-size: 11px !important;
  font-variant-numeric: tabular-nums !important;
  color: var(--cds-text-muted, #92918a) !important;
  white-space: nowrap !important;
}
body.agy-theme-claude #agy-pill-context[data-level="warning"] {
  animation: agy-cl-ctx-pulse 2.2s ease-in-out infinite;
}
body.agy-theme-claude #agy-pill-context[data-level="critical"] {
  animation: agy-cl-ctx-pulse 1.3s ease-in-out infinite;
}
body.agy-theme-claude #agy-response-activity .agy-turn-timer {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  color: #7d7b74;
  margin-left: 4px;
}
/* Official Claude Desktop animated live token counter beside activity timer (Photo 9) */
body.agy-theme-claude #agy-response-activity .agy-turn-tokens {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  color: #9c9a92;
  margin-left: 2px;
  animation: agy-cl-tok-breathe 1.8s ease-in-out infinite;
}
body.agy-theme-claude #agy-response-activity .agy-turn-tokens:empty {
  display: none;
}
body.agy-theme-claude #agy-response-activity .agy-turn-tokens::before {
  content: "·";
  margin-right: 3px;
  opacity: 0.55;
}
@keyframes agy-cl-tok-breathe {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}
body.agy-theme-claude[data-agy-running="true"] [data-turn-content="latest"] [data-testid="planner-response-text"] > :last-child::after {
  content: "";
  display: inline-block;
  width: 2px;
  height: 0.95em;
  margin-left: 3px;
  vertical-align: -0.12em;
  border-radius: 1px;
  background: #d97757;
  animation: agy-cl-caret-blink 0.95s steps(2, start) infinite;
}
@keyframes agy-cl-ctx-pulse {
  0%, 100% { filter: drop-shadow(0 0 0 rgba(217, 119, 87, 0)); }
  50% { filter: drop-shadow(0 0 5px rgba(217, 119, 87, 0.55)); }
}
@keyframes agy-cl-caret-blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
/* Claude 4.29 authentic ::selection & status alert passthrough */
body.agy-theme-claude ::selection {
  background-color: rgba(217, 119, 87, 0.28) !important;
  color: inherit !important;
}
body.agy-theme-claude #agy-response-activity[data-status-alert="true"] .agy-activity-label {
  background: none !important;
  -webkit-text-fill-color: #e89b80 !important;
  color: #e89b80 !important;
  animation: none !important;
}
/* Orchestrator / Swarm safe rendering in Claude UI */
body.agy-theme-claude :is([data-aux-pane-open="true"], [data-testid*="orchestrat" i], [data-testid*="swarm" i], [class*="react-flow"]) {
  overflow: visible;
  min-width: 0;
}
body.agy-theme-claude :is([data-testid*="orchestrat" i], [data-testid*="swarm" i]) :is(svg, canvas) {
  max-width: none;
  overflow: visible;
}
body.agy-theme-claude #agy-pill-effort[hidden] {
  display: none !important;
}
@media (prefers-reduced-motion: reduce) {
  body.agy-theme-claude *,
  body.agy-theme-claude *::before,
  body.agy-theme-claude *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}

`;

export const CLAUDE_DESKTOP_CSS = [
  CLAUDE_FONTS_CSS,
  CLAUDE_ANTHROPICONS_CSS,
  CLAUDE_CDS_TOKENS_CSS,
  CLAUDE_LAYOUT_CSS,
  CLAUDE_ULTRACODE_SLIDER_CSS,
  CLAUDE_PROJECT_MODAL_CSS,
].join('\n');
