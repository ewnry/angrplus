/**
 * Pixel-accurate ZCode Desktop 3.16.3 stylesheet for Antigravity+.
 * Matches live ZCode 3.16.3 layout:
 * - Outer shell & sidebar: #212121
 * - Inset rounded main canvas card: #141414 (12px radius, 1px subtle border)
 * - Huge subtle wireframe Z watermark behind time-of-day greeting
 * - Two-tier composer: attached "Select project v" strip + #1F1F1F input box
 * - Orange "Full access v" shield, model picker + ComposerThoughtSlider, 4 prompt chips below
 */

import { ZCODE_TOKENS as Z } from './tokens';

export const ZCODE_DESKTOP_CSS = `
/* ═══ ZCode Desktop 3.16.3 Exact Surface Ramp ═══ */
html.agy-theme-zcode,
body.agy-theme-zcode {
  --zc-sidebar: ${Z.sidebar};
  --zc-bg: ${Z.background};
  --zc-card: ${Z.card};
  --zc-border: ${Z.border};
  --zc-border-hover: ${Z.borderHover};
  --zc-surface: ${Z.surface};
  --zc-surface-hover: ${Z.surfaceHover};
  --zc-fg: ${Z.fg};
  --zc-muted: ${Z.fgMuted};
  --zc-subtle: ${Z.fgSubtle};
  --zc-brand: ${Z.brand};
  --zc-success: ${Z.success};
  --zc-highspeed: ${Z.highspeedAccent};

  --background: ${Z.background} !important;
  --shell-canvas: var(--zc-sidebar, ${Z.sidebar}) !important;
  --sidebar: var(--zc-sidebar, ${Z.sidebar}) !important;
  --sidebar-secondary: ${Z.cardSelected} !important;
  --sidebar-muted: rgba(255, 255, 255, 0.06) !important;
  --foreground: ${Z.fg} !important;
  --card: ${Z.card} !important;
  --card-border: ${Z.border} !important;
  --popover: ${Z.popover} !important;
  --muted: ${Z.card} !important;
  --muted-foreground: ${Z.fgMuted} !important;
  --secondary: ${Z.card} !important;
  --secondary-foreground: ${Z.fg} !important;
  --primary: ${Z.fgStrong} !important;
  --primary-foreground: ${Z.background} !important;
  --border: ${Z.border} !important;
  --onyx-selected: rgba(255, 255, 255, 0.08) !important;
  --agent-outcomes-surface: var(--zc-card, ${Z.card}) !important;
  --ring: ${Z.brand} !important;

  background-color: ${Z.sidebar} !important;
  color: ${Z.fg} !important;
  font-family: ${Z.fontSans} !important;
  -webkit-font-smoothing: antialiased;
}

body.agy-theme-zcode #root {
  background-color: ${Z.sidebar} !important;
  box-sizing: border-box !important;
}

/* Completely hide conflicting native Antigravity chrome in ZCode mode */
body.agy-theme-zcode [data-agy-zcode-hide="true"],
body.agy-theme-zcode #agy-pool-pill,
body.agy-theme-zcode div:has(> [data-testid="title-menu-bar"]):not(:has([data-testid="virtuoso-item-list"])):not(:has([role="navigation"])),
body.agy-theme-zcode div:has(> [data-testid="pane-titlebar-toolbar"]):not(:has([data-testid="autoscroll-viewport"])):not(:has([id="antigravity.agentSidePanelInputBox"])),
body.agy-theme-zcode [data-agy-native-navigation],
body.agy-theme-zcode [data-agy-native-sidebar-toolbar],
body.agy-theme-zcode [data-testid="home-greeting"],
body.agy-theme-zcode [data-testid="app-icon-new-conversation-button"],
body.agy-theme-zcode [data-testid="app-logo-menu-trigger"],
body.agy-theme-zcode div.absolute.left-0.top-0:has([data-testid="app-logo-menu-trigger"]),
body.agy-theme-zcode div.absolute.left-0.top-0:has([data-testid="sidebar-search-button"]),
body.agy-theme-zcode div.absolute.left-0.top-0:has([data-testid="app-icon-new-conversation-button"]),
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="new-conversation-button"],
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="automations-button"],
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="customizations-button"],
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="plugins-button"],
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="plugin-nav-items"],
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="settings-button"],
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] > div:has(button[aria-label*="Back" i]):not(#agy-zcode-sidebar-top),
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] > div:has([data-testid="sidebar-search-button"]):not(#agy-zcode-sidebar-top),
body.agy-theme-zcode button[data-testid="model-selector-trigger"],
body.agy-theme-zcode button[data-testid="permissions-selector-trigger"],
body.agy-theme-zcode button[data-testid="project-selector-trigger"],
body.agy-theme-zcode button[data-testid="sidebar-toggle"],
body.agy-theme-zcode button[data-testid="history-button"],
body.agy-theme-zcode button[data-testid="sidebar-add-project-button"],
body.agy-theme-zcode button[aria-label="Select Environment"],
body.agy-theme-zcode button[aria-label="Select Default Branch"],
body.agy-theme-zcode div[id="antigravity.agentSidePanelInputBox"] div.flex.w-full.items-center.justify-between,
body.agy-theme-zcode div[id="antigravity.agentSidePanelInputBox"] button[data-tooltip-id="input-send-button-cancel-tooltip"],
body.agy-theme-zcode div[id="antigravity.agentSidePanelInputBox"] button[data-tooltip-id="input-send-button-send-tooltip"] {
  display: none !important;
}

/* Remove native blue/purple outline around inner contenteditable in ZCode composer */
body.agy-theme-zcode div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"],
body.agy-theme-zcode div[id="antigravity.agentSidePanelInputBox"] textarea {
  outline: none !important;
  box-shadow: none !important;
  border: none !important;
  background: transparent !important;
  color: var(--zc-fg, ${Z.fg}) !important;
}

/* Left Sidebar -> clean borderless flex column frame */
body.agy-theme-zcode:not(.agy-zcode-sidebar-collapsed) div:has(> [role="navigation"][aria-label="Sidebar"]):not(#root):not(:has(main)) {
  width: var(--agy-zc-sidebar-w, auto);
  min-width: 180px;
  max-width: min(560px, 60vw);
  flex-shrink: 0;
}
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"],
body.agy-theme-zcode aside[aria-label*="Sidebar" i] {
  background-color: var(--zc-sidebar, ${Z.sidebar}) !important;
  border-right: none !important;
  width: var(--agy-zc-sidebar-w, 248px);
  min-width: 180px;
  max-width: min(560px, 60vw);
  flex-shrink: 0;
  display: flex !important;
  flex-direction: column !important;
  height: 100vh !important;
  overflow: hidden !important;
}
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-sidebar-scroll-container] {
  flex: 1 1 auto !important;
  min-height: 0 !important;
  overflow-y: auto !important;
  padding: 4px 8px 12px !important;
}

/* Right Main Canvas -> Inset rounded #141414 card */
body.agy-theme-zcode main {
  background-color: var(--zc-bg, ${Z.background}) !important;
  border: 1px solid var(--zc-border-subtle, ${Z.borderSubtle}) !important;
  border-radius: 12px !important;
  margin: 6px 6px 6px 0 !important;
  height: calc(100vh - 12px) !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  position: relative !important;
  overflow-x: hidden !important;
  overflow-y: auto !important;
  box-sizing: border-box !important;
}
body.agy-theme-zcode [data-testid="autoscroll-viewport"] {
  flex: 1 1 auto !important;
  min-height: 0 !important;
  padding-top: 46px !important;
}
body.agy-theme-zcode [data-testid="autoscroll-viewport"] > .mx-auto {
  max-width: 780px !important;
  margin: 0 auto !important;
  padding: 16px 20px 24px !important;
}
body.agy-theme-zcode.agy-zcode-sidebar-collapsed main {
  margin-left: 6px !important;
}

/* ═══ 1. Sidebar Top Bar (Z logo + <- -> + green update circle) ═══ */
#agy-zcode-sidebar-top {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 12px 10px;
  -webkit-app-region: drag;
  user-select: none;
}

#agy-zcode-sidebar-top > * { -webkit-app-region: no-drag; }

#agy-zcode-sidebar-top .agy-zc-logo-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 5px;
  background: #0d0d0d;
  color: #ffffff;
  margin-right: 4px;
}
#agy-zcode-sidebar-top .agy-zc-logo-mark svg {
  width: 13px;
  height: 11px;
}

#agy-zcode-sidebar-top .agy-zc-nav-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: ${Z.fgSubtle};
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
#agy-zcode-sidebar-top .agy-zc-nav-arrow:hover {
  background: ${Z.surfaceHover};
  color: ${Z.fg};
}

/* Green circular update/sync indicator (top-left beside arrows) */
#agy-zc-update-circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: none;
  background: ${Z.updateGreen};
  color: #0b2917;
  cursor: pointer;
  margin-left: 2px;
  position: relative;
  overflow: hidden;
  transition: transform 120ms ease, filter 140ms ease;
}
#agy-zc-update-circle:hover { filter: brightness(1.1); transform: scale(1.06); }
#agy-zc-update-circle[data-visible="false"] { display: none; }

/* ═══ 2. Sidebar Primary Actions (New task Ctrl+N, Automations, Plugin Marketplace) ═══ */
#agy-zcode-sidebar-header {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 8px 10px;
  border-bottom: 1px solid ${Z.borderSubtle};
}

#agy-zcode-sidebar-header .agy-zc-nav-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 33px;
  padding: 0 8px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: ${Z.fg};
  font-size: 13px;
  font-weight: 450;
  cursor: pointer;
  text-align: left;
  transition: background-color 120ms ease;
}
#agy-zcode-sidebar-header .agy-zc-nav-btn:hover {
  background: ${Z.surfaceHover};
}
#agy-zcode-sidebar-header .agy-zc-nav-left {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: ${Z.fg};
}
#agy-zcode-sidebar-header .agy-zc-nav-left svg {
  color: ${Z.fgMuted};
}
#agy-zcode-sidebar-header .agy-zc-shortcut {
  font-size: 11px;
  color: ${Z.fgSubtle};
}

/* Sidebar Bottom User Footer (Avatar + Name + Remote/Limits + Settings) */
#agy-zcode-sidebar-footer {
  margin-top: auto;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: ${Z.sidebar};
}

#agy-zcode-sidebar-footer .agy-zc-user-btn {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  border: none;
  background: transparent;
  color: ${Z.fg};
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  padding: 3px 6px 3px 2px;
  border-radius: 8px;
  min-width: 0;
  transition: background-color 120ms ease;
}
#agy-zcode-sidebar-footer .agy-zc-user-btn:hover { background: ${Z.surfaceHover}; }

#agy-zcode-sidebar-footer .agy-zc-avatar {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}

#agy-zcode-sidebar-footer .agy-zc-footer-icons {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

#agy-zcode-sidebar-footer .agy-zc-foot-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: ${Z.fgMuted};
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
#agy-zcode-sidebar-footer .agy-zc-foot-icon:hover {
  background: ${Z.surfaceHover};
  color: ${Z.fg};
}

/* ═══ 3. Main Canvas Top-Right Floating Controls (? >_ Sidebar - □ ×) ═══ */
#agy-zcode-main-controls {
  position: absolute;
  top: 10px;
  right: 12px;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 4px;
  -webkit-app-region: no-drag;
}
body.agy-theme-zcode [data-testid="custom-window-controls"],
body.agy-theme-zcode [data-window-controls],
body.agy-theme-zcode button[data-testid^="window-control-"],
body.agy-theme-zcode button[data-testid="toggle-maximize-pane"],
body.agy-theme-zcode button[data-testid="toggle-overview-panel"],
body.agy-theme-zcode button[data-testid="toggle-aux-sidebar"],
body.agy-theme-zcode [data-agy-native-update-ghost="true"],
body.agy-theme-zcode [data-agy-native-right-ghost="true"],
body.agy-theme-zcode div.absolute.right-0.top-0:has([data-testid="toggle-aux-sidebar"]),
body.agy-theme-zcode div.absolute.right-0.top-0:has([data-testid="toggle-overview-panel"]),
body.agy-theme-zcode div.absolute.right-0.top-0:has([data-testid="toggle-maximize-pane"]),
body.agy-theme-zcode div.absolute.right-0.top-0:has([data-testid="custom-window-controls"]),
body.agy-theme-zcode div.absolute.right-0.top-0:has([data-window-controls]),
body.agy-theme-zcode div.absolute.right-0.top-0:has([data-agy-native-update-ghost="true"]),
body.agy-theme-zcode div:has(> [data-testid="toggle-aux-sidebar"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-zcode div:has(> [data-testid="toggle-overview-panel"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-zcode div:has(> [data-testid="toggle-maximize-pane"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-zcode div:has(> [data-testid="custom-window-controls"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-zcode div:has(> [data-window-controls]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]) {
  display: none !important;
  visibility: hidden !important;
  opacity: 0 !important;
  pointer-events: none !important;
  background: transparent !important;
  width: 0 !important;
  height: 0 !important;
  overflow: hidden !important;
}

#agy-zcode-main-controls .agy-zc-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: ${Z.fgMuted};
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
#agy-zcode-main-controls .agy-zc-icon-btn:hover {
  background: ${Z.surfaceHover};
  color: ${Z.fg};
}
#agy-zcode-main-controls .agy-zc-win-btn[data-agy-window-action="close"]:hover {
  background: #dc2626;
  color: #ffffff;
}

/* ═══ 4. Huge Subtle Wireframe Z Watermark + Greeting ═══ */
#agy-zcode-watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -86%);
  width: 340px;
  height: 290px;
  pointer-events: none;
  z-index: 0;
  color: rgba(255, 255, 255, 0.045);
}

#agy-zcode-welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 22px;
  position: relative;
  z-index: 2;
}

#agy-zcode-welcome h2 {
  margin: 0;
  font-size: 27px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: ${Z.fgStrong};
}

/* ═══ 5. Two-Tier Composer ("Select project v" strip + #1F1F1F input card) ═══ */
#agy-zcode-project-strip {
  width: 100%;
  max-width: 660px;
  height: 38px;
  margin: 0 auto;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--zc-composer-hdr, ${Z.composerHeader});
  border: 1px solid var(--zc-border, ${Z.border});
  border-bottom: none;
  border-radius: 14px 14px 0 0;
  position: relative;
  z-index: 2;
  box-sizing: border-box;
}

#agy-zcode-project-strip .agy-zc-proj-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: none;
  background: transparent;
  color: ${Z.fgMuted};
  font-size: 13px;
  font-weight: 450;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
  transition: color 120ms ease, background-color 120ms ease;
}
#agy-zcode-project-strip .agy-zc-proj-btn:hover {
  color: ${Z.fg};
  background: ${Z.surfaceHover};
}

body.agy-theme-zcode [data-testid="agent-input-box"] {
  width: 100% !important;
  max-width: 660px !important;
  margin-left: auto !important;
  margin-right: auto !important;
  overflow: visible !important;
  box-sizing: border-box !important;
}
body.agy-theme-zcode #antigravity\\.agentSidePanelInputBox {
  width: 100% !important;
  max-width: 660px !important;
  margin: 0 auto !important;
  background: var(--zc-input, ${Z.input}) !important;
  border: 1px solid var(--zc-border, ${Z.border}) !important;
  border-radius: 0 0 14px 14px !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28) !important;
  transition: border-color 150ms ease !important;
  position: relative !important;
  z-index: 2 !important;
  box-sizing: border-box !important;
}

body.agy-theme-zcode #antigravity\\.agentSidePanelInputBox:focus-within {
  border-color: rgba(255, 255, 255, 0.22) !important;
  outline: none !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28) !important;
  --tw-ring-color: transparent !important;
  --tw-ring-shadow: 0 0 #0000 !important;
}
body.agy-theme-zcode #antigravity\\.agentSidePanelInputBox div:has(textarea, [contenteditable="true"]) {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}

#agy-zcode-composer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px 10px;
}

#agy-zcode-composer-footer .agy-zc-footer-left,
#agy-zcode-composer-footer .agy-zc-footer-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

#agy-zcode-composer-footer .agy-zc-text-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 6px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: ${Z.fgMuted};
  font-size: 12.5px;
  font-weight: 450;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
#agy-zcode-composer-footer .agy-zc-text-btn:hover {
  background: ${Z.surfaceHover};
  color: ${Z.fg};
}

/* Signature orange "Full access v" shield control */
#agy-zcode-composer-footer .agy-zc-access-btn {
  color: ${Z.fullAccessOrange};
}
#agy-zcode-composer-footer .agy-zc-access-btn:hover {
  background: rgba(229, 142, 53, 0.12);
  color: #f4a450;
}

/* High-Speed sweep when enabled */
#agy-zcode-composer-footer .agy-zc-text-btn.is-highspeed .agy-zc-hs-label {
  background-image: linear-gradient(90deg, #a78bfa 0%, #ffffff 50%, #6041ff 100%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: agy-zc-hs-sweep 1.8s cubic-bezier(0.23, 1, 0.32, 1) infinite;
}

@keyframes agy-zc-hs-sweep {
  0% { background-position: 120% 0; }
  100% { background-position: -120% 0; }
}

#agy-zc-send-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  border: none;
  background: #d4d4d4;
  color: #141414;
  cursor: pointer;
  transition: transform 110ms ease, opacity 120ms ease, background-color 120ms ease;
}
#agy-zc-send-btn:hover { background: #ffffff; }
#agy-zc-send-btn:active { transform: scale(0.95); }
#agy-zc-send-btn[data-has-text="false"] {
  background: #8a8a8a;
  color: #171717;
}

/* ═══ 6. Four Prompt Chips Below Composer (Weekly Summary, Error Fix, PPT Creation, Idle-time task) ═══ */
#agy-zcode-quick-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 16px;
  position: relative;
  z-index: 2;
}

#agy-zcode-quick-chips .agy-zc-quick-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid ${Z.border};
  background: #191919;
  color: ${Z.fgMuted};
  font-size: 12.5px;
  font-weight: 450;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}
#agy-zcode-quick-chips .agy-zc-quick-chip:hover {
  background: #232323;
  border-color: ${Z.borderHover};
  color: ${Z.fg};
}

/* ═══ 7. ComposerThoughtSlider (exact ZCode 3.16.3 popover slider) ═══ */
.agy-zc-thought-wrap {
  padding: 10px 12px;
  min-width: 228px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.agy-zc-thought-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}
.agy-zc-thought-label { color: ${Z.fgMuted}; font-weight: 500; }
.agy-zc-thought-value { color: ${Z.fg}; font-weight: 600; }

.agy-zc-thought-slider {
  position: relative;
  height: 32px;
  width: 100%;
  border-radius: 999px;
}

.agy-zc-thought-track {
  position: absolute;
  left: 0;
  right: 0;
  top: 4px;
  height: 24px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(250, 250, 250, 0.10);
  border: 1px solid rgba(250, 250, 250, 0.10);
  pointer-events: none;
}

.agy-zc-thought-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  border-radius: 999px;
  overflow: hidden;
  background: ${Z.success};
  transition: width 120ms ease-out;
}
.agy-zc-thought-fill[data-highspeed="true"] { background: ${Z.blue500}; }
.agy-zc-thought-fill::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  opacity: 0;
  background: linear-gradient(270deg, ${Z.blue500} 0%, ${Z.success} 100%);
  transition: opacity 200ms ease-out;
}
.agy-zc-thought-fill[data-highspeed="true"]::before {
  background: linear-gradient(90deg, ${Z.blue500} 0%, ${Z.purple500} 100%);
}
.agy-zc-thought-fill[data-max="true"]::before { opacity: 1; }

.agy-zc-thought-bubbles { position: absolute; inset: 0; pointer-events: none; }
.agy-zc-thought-bubble {
  position: absolute;
  left: 0;
  right: 0;
  opacity: 0;
  animation: agy-zc-thought-bubble-flow linear infinite;
}
.agy-zc-thought-bubble > span {
  display: block;
  border-radius: 999px;
  background: #ffffff;
}
@keyframes agy-zc-thought-bubble-flow {
  0% { opacity: 0; transform: translateX(104%); }
  15%, 80% { opacity: 0.42; }
  100% { opacity: 0; transform: translateX(-4%); }
}

.agy-zc-thought-stops {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}
.agy-zc-thought-stop {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: ${Z.fgSubtlest};
  transition: transform 120ms ease-out, opacity 120ms ease-out;
}
.agy-zc-thought-stop[data-filled="true"] { background: #ffffff; opacity: 0.35; }

.agy-zc-thought-thumb {
  position: absolute;
  top: 2px;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  pointer-events: none;
  transition: left 120ms ease-out;
}

.agy-zc-thought-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  margin: 0;
}

/* ZCode Popover shell */
.agy-zc-popover {
  position: fixed;
  z-index: 10040;
  background: ${Z.popover};
  border: 1px solid ${Z.border};
  border-radius: 12px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.52);
  color: ${Z.fg};
  font-family: ${Z.fontSans};
  overflow: hidden;
  min-width: 248px;
}

.agy-zc-pop-section-title {
  padding: 8px 12px 4px;
  font-size: 11px;
  font-weight: 500;
  color: ${Z.fgSubtle};
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.agy-zc-pop-list {
  max-height: 210px;
  overflow-y: auto;
  padding: 4px 6px 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.agy-zc-pop-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: ${Z.fg};
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
  transition: background-color 110ms ease;
}
.agy-zc-pop-item:hover { background: ${Z.surfaceHover}; }
.agy-zc-pop-item[data-active="true"] {
  background: ${Z.selected};
  color: ${Z.fgStrong};
  font-weight: 500;
}

.agy-zc-pop-divider {
  height: 1px;
  background: ${Z.border};
  margin: 0;
}
.agy-zc-pop-locked-hdr {
  padding: 6px 12px 3px;
  font-size: 11px;
  line-height: 1.35;
  color: ${Z.fgSubtle};
}
.agy-zc-pop-item.is-locked {
  color: ${Z.fgMuted};
}
.agy-zc-pop-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: ${Z.fgSubtle};
  flex-shrink: 0;
}
.agy-zc-plan-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  background: transparent;
  color: ${Z.fg};
  cursor: pointer;
  text-align: left;
}
.agy-zc-plan-footer:hover { background: ${Z.surfaceHover}; }
.agy-zc-plan-btn {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid ${Z.border};
  font-size: 11.5px;
  font-weight: 500;
  color: ${Z.fgStrong};
  flex-shrink: 0;
}

/* ═══ 8. ZCode Live Code Activity Animations (wf-face + shimmer + tool-call progress + stream-in + waterfall + caret + spine-march) ═══ */
body.agy-theme-zcode #agy-native-insights-controls { display: none !important; }

/* ZCode Update Charge Sweep on green update circle */
#agy-zc-update-circle::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.55) 50%, transparent 80%);
  transform: translateX(-130%);
  animation: agy-zc-charge-sweep 2.4s ease-in-out infinite;
  pointer-events: none;
}
@keyframes agy-zc-charge-sweep {
  0% { transform: translateX(-130%); }
  100% { transform: translateX(130%); }
}

/* ZCode 4-color context breakdown + token counter pill in composer footer */
#agy-zc-context-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 7px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: ${Z.fgMuted};
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
#agy-zc-context-btn:hover { background: ${Z.surfaceHover}; color: ${Z.fg}; }
#agy-zc-context-btn .agy-zc-ctx-bar {
  display: inline-flex;
  width: 34px;
  height: 5px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.10);
}
#agy-zc-context-btn .agy-zc-ctx-seg {
  height: 100%;
  transition: width 220ms ease;
}

/* ZCode draft prompt waterfall entrance for quick chips */
#agy-zcode-quick-chips .agy-zc-quick-chip {
  animation: agy-zc-waterfall 0.26s cubic-bezier(0.22, 1, 0.36, 1) var(--zc-wf-delay, 0s) both;
}
#agy-zcode-quick-chips .agy-zc-quick-chip:active {
  animation: agy-zc-reaction-pop 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes agy-zc-waterfall {
  0% { opacity: 0; clip-path: inset(0 0 100%); transform: translateY(-10px); }
  100% { opacity: 1; clip-path: inset(0); transform: translateY(0); }
}
@keyframes agy-zc-reaction-pop {
  0% { transform: scale(1); }
  45% { transform: scale(0.94); }
  100% { transform: scale(1); }
}

/* ZCode live activity with wf-spine-march amber rail & live timer */
#agy-zcode-activity {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 0 6px 12px;
  animation: agy-zc-stream-in 180ms ease-out both;
}
#agy-zcode-activity::before {
  content: "";
  position: absolute;
  left: 2px;
  top: 6px;
  bottom: 6px;
  width: 2px;
  border-radius: 999px;
  background: linear-gradient(180deg, transparent, rgba(245, 158, 11, 0.85), transparent);
  background-size: 100% 200%;
  animation: agy-zc-spine-march 1.5s ease-in-out infinite;
}
@keyframes agy-zc-spine-march {
  0% { background-position: 0% 0%; opacity: 0.45; }
  50% { background-position: 0% 100%; opacity: 1; }
  100% { background-position: 0% 0%; opacity: 0.45; }
}

#agy-zcode-activity .agy-zc-act-row {
  display: flex;
  align-items: center;
  gap: 9px;
}

#agy-zcode-activity .agy-zc-act-timer {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: ${Z.fgSubtle};
  margin-left: 2px;
}

/* ZCode wf-caret on streaming assistant output */
body.agy-theme-zcode[data-agy-running="true"] [data-turn-content="latest"] [data-testid="planner-response-text"] > :last-child::after {
  content: "";
  display: inline-block;
  width: 6px;
  height: 0.9em;
  margin-left: 4px;
  vertical-align: -0.1em;
  border-radius: 2px;
  background: ${Z.brandLight};
  animation: agy-zc-caret 0.9s steps(2, start) infinite;
}
@keyframes agy-zc-caret {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
/* ZCode 3.16.3 authentic ::selection, inline code pills & status alert passthrough */
body.agy-theme-zcode ::selection {
  background-color: rgba(0, 165, 239, 0.26) !important;
  color: #fafafa !important;
}
body.agy-theme-zcode [data-testid="planner-response-text"] :not(pre) > code,
body.agy-theme-zcode [data-testid="assistant-message"] :not(pre) > code {
  background: rgba(255, 255, 255, 0.08) !important;
  color: #ececec !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  border-radius: 5px !important;
  padding: 1px 5px !important;
  font-size: 0.87em !important;
  font-family: ${Z.fontMono} !important;
}
body.agy-theme-zcode #agy-zcode-activity[data-status-alert="true"] .agy-zc-act-text {
  background: none !important;
  -webkit-text-fill-color: #f59e0b !important;
  color: #f59e0b !important;
  animation: none !important;
}
/* Orchestrator / Swarm safe rendering in ZCode UI */
body.agy-theme-zcode main:has([data-aux-pane-open="true"]),
body.agy-theme-zcode main:has([data-testid*="orchestrat" i]),
body.agy-theme-zcode main:has([data-testid*="swarm" i]) {
  overflow: auto !important;
}
body.agy-theme-zcode :is([data-aux-pane-open="true"], [data-testid*="orchestrat" i], [data-testid*="swarm" i]) [data-testid="pane-titlebar-toolbar"] {
  display: flex !important;
}
body.agy-theme-zcode :is([data-aux-pane-open="true"], [data-testid*="orchestrat" i], [data-testid*="swarm" i]) :is(svg, canvas) {
  overflow: visible;
}

#agy-zcode-activity .agy-zc-act-text {
  font-size: 13px;
  font-weight: 500;
  background: linear-gradient(90deg, rgba(255,255,255,0.45) 0%, #ffffff 50%, rgba(255,255,255,0.45) 100%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: agy-zc-shimmer 1.8s linear infinite;
}

#agy-zcode-activity .agy-zc-act-bar {
  position: relative;
  height: 2px;
  width: 160px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  margin-left: 29px;
}
#agy-zcode-activity .agy-zc-act-bar::after {
  content: "";
  position: absolute;
  inset: 0;
  width: 45%;
  border-radius: inherit;
  background: linear-gradient(90deg, transparent, ${Z.brandLight}, transparent);
  animation: agy-zc-tool-progress 1.25s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

/* Prevent blanket opacity fade flicker on streamed blocks during re-renders */
body.agy-theme-zcode[data-agy-zcode-new-chat="true"] [data-testid="autoscroll-viewport"] {
  display: none !important;
}
body.agy-theme-zcode[data-agy-zcode-new-chat="true"] main > div:has([id="antigravity.agentSidePanelInputBox"]) {
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  flex: 1 1 auto !important;
  min-height: 100% !important;
  padding-top: 0 !important;
  padding-bottom: 48px !important;
  width: 100% !important;
  box-sizing: border-box !important;
}
body.agy-theme-zcode[data-agy-zcode-new-chat="true"] [class*="pt-[30vh]"] {
  padding-top: 0 !important;
}
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="project-header"] {
  border-radius: 7px !important;
  color: var(--zc-fg, ${Z.fg}) !important;
}
body.agy-theme-zcode [data-testid="project-header"]:has(.agy-project-badge) [data-testid="project-header-icon"] {
  display: none !important;
}
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"] {
  border-radius: 7px !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  color: var(--zc-fg-muted, ${Z.fgMuted}) !important;
  --row-bg: var(--zc-sidebar, ${Z.sidebar}) !important;
}
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"]:hover,
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"][data-active="true"],
body.agy-theme-zcode [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"][data-selected="true"] {
  background: rgba(255, 255, 255, 0.07) !important;
  box-shadow: none !important;
  color: var(--zc-fg, ${Z.fg}) !important;
  --row-bg: ${Z.cardSelected} !important;
}
body.agy-theme-zcode [data-testid="conversation-row-history"] {
  background: transparent !important;
  border: 1px solid transparent !important;
  border-radius: 10px !important;
  box-shadow: none !important;
  color: var(--zc-fg, ${Z.fg}) !important;
}
body.agy-theme-zcode [data-testid="conversation-row-history"]:hover,
body.agy-theme-zcode [data-testid="conversation-row-history"][data-selected="true"] {
  background: rgba(255, 255, 255, 0.06) !important;
  border-color: var(--zc-border, ${Z.border}) !important;
}
body.agy-theme-zcode [data-testid="user-input-step"] .agy-user-bubble-frame,
body.agy-theme-zcode [data-testid="user-input-step"] [data-testid="user-message-content"],
body.agy-theme-zcode [data-testid="user-message-bubble"] [data-quotable] {
  background: transparent !important;
  border: 0 !important;
  border-radius: 0 !important;
  padding: 0 !important;
  box-shadow: none !important;
}
body.agy-theme-zcode [data-testid="user-message-bubble"],
body.agy-theme-zcode [data-testid="user-input-step"]:not(:has([data-testid="user-message-bubble"])) [data-quotable] {
  background: var(--zc-composer-hdr, ${Z.composerHeader}) !important;
  border: 1px solid var(--zc-border, ${Z.border}) !important;
  border-radius: 12px !important;
  color: var(--zc-fg, ${Z.fg}) !important;
  padding: 9px 14px !important;
  white-space: normal !important;
  overflow-wrap: break-word !important;
  word-break: normal !important;
}
body.agy-theme-zcode [data-testid="planner-response-text"],
body.agy-theme-zcode [role="article"][aria-label="Agent response"] {
  color: var(--zc-fg, ${Z.fg}) !important;
}
body.agy-theme-zcode [data-agy-permissions-menu="true"] {
  position: fixed !important;
  inset: auto !important;
  left: var(--agy-mode-left) !important;
  bottom: var(--agy-mode-bottom) !important;
  transform: none !important;
  z-index: 999999 !important;
}
body.agy-theme-zcode [data-agy-permissions-menu="true"] [role="menu"] {
  background: ${Z.popover} !important;
  border: 1px solid ${Z.border} !important;
  border-radius: 10px !important;
  color: ${Z.fg} !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45) !important;
  padding: 4px !important;
}

/* Replace (never stack under) the official loader; hidden while the agent is talking */
body.agy-theme-zcode:has(#agy-zcode-activity) [data-testid="agent-loading"],
body.agy-theme-zcode[data-agy-talking] [data-testid="agent-loading"] {
  display: none !important;
}

/* ZCode Light Mode Support */
html:is(.light, [data-theme="light"]) body.agy-theme-zcode,
body.agy-theme-zcode[data-theme="light"] {
  --zc-bg: #ffffff;
  --zc-sidebar: #f4f4f6;
  --zc-fg: #18181b;
  --zc-fg-muted: #52525b;
  --zc-input: #ffffff;
  --zc-composer-hdr: #f4f4f6;
  --zc-border: rgba(0, 0, 0, 0.12);
  --zc-border-subtle: rgba(0, 0, 0, 0.08);
  --background: #ffffff !important;
  --foreground: #18181b !important;
  --card: #ffffff !important;
  --card-border: rgba(0, 0, 0, 0.12) !important;
  --popover: #ffffff !important;
  --muted: #f4f4f6 !important;
  --muted-foreground: #52525b !important;
  --secondary: #f4f4f6 !important;
  --secondary-foreground: #18181b !important;
  --primary: #18181b !important;
  --primary-foreground: #ffffff !important;
  --border: rgba(0, 0, 0, 0.12) !important;
  background-color: var(--zc-sidebar) !important;
  color: var(--zc-fg) !important;
}
:is(html.light body.agy-theme-zcode, html[data-theme="light"] body.agy-theme-zcode, body.agy-theme-zcode[data-theme="light"]) :is(#agy-zcode-sidebar-header .agy-zc-nav-btn, #agy-zcode-sidebar-footer .agy-zc-user-btn, #agy-zcode-welcome h2, #agy-zc-profile-popover [data-agy-account-name]) {
  color: #18181b !important;
}
:is(html.light body.agy-theme-zcode, html[data-theme="light"] body.agy-theme-zcode, body.agy-theme-zcode[data-theme="light"]) :is(#agy-zcode-main-controls .agy-zc-icon-btn, #agy-zcode-sidebar-top .agy-zc-nav-arrow, #agy-zcode-quick-chips .agy-zc-quick-chip, #agy-zcode-composer-footer .agy-zc-text-btn, #agy-zcode-project-strip .agy-zc-proj-btn) {
  color: #52525b !important;
}
:is(html.light body.agy-theme-zcode, html[data-theme="light"] body.agy-theme-zcode, body.agy-theme-zcode[data-theme="light"]) :is(#agy-zcode-quick-chips .agy-zc-quick-chip, #agy-zcode-main-controls .agy-zc-icon-btn, .agy-zc-popover, [data-agy-permissions-menu="true"] [role="menu"]) {
  background: #ffffff !important;
  border-color: rgba(0, 0, 0, 0.12) !important;
  color: #18181b !important;
}
:is(html.light body.agy-theme-zcode, html[data-theme="light"] body.agy-theme-zcode, body.agy-theme-zcode[data-theme="light"]) #agy-zcode-sidebar-footer {
  background: #f4f4f6 !important;
  border-top-color: rgba(0, 0, 0, 0.08) !important;
}
:is(html.light body.agy-theme-zcode, html[data-theme="light"] body.agy-theme-zcode, body.agy-theme-zcode[data-theme="light"]) :is(#agy-zcode-disclaimer, #agy-zc-context-btn) {
  color: #71717a !important;
}

.agy-zc-wf-face { overflow: visible; flex-shrink: 0; }
.agy-zc-wf-face .wf-face-closed { opacity: 0; }
.agy-zc-wf-face[data-motion="blink"] .wf-face-lids {
  transform-box: fill-box;
  transform-origin: center;
  animation: agy-zc-wf-blink 3.4s ease-in-out infinite;
}
.agy-zc-wf-face[data-motion="blink"] .wf-face-closed {
  animation: agy-zc-wf-closed-blink 3.4s ease-in-out infinite;
}
.agy-zc-wf-face[data-motion="float"] .wf-face-bounce {
  animation: agy-zc-wf-float 0.85s ease-in-out infinite;
}

@keyframes agy-zc-stream-in {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes agy-zc-shimmer {
  0% { background-position: 120% 0; }
  100% { background-position: -120% 0; }
}
@keyframes agy-zc-tool-progress {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(260%); }
}
@keyframes agy-zc-wf-blink {
  0%, 84%, 100% { opacity: 1; transform: scaleY(1); }
  91% { opacity: 0; transform: scaleY(0.33); }
}
@keyframes agy-zc-wf-closed-blink {
  0%, 84%, 100% { opacity: 0; }
  91% { opacity: 1; }
}
@keyframes agy-zc-wf-float {
  0%, 100% { transform: translateY(0); }
  35% { transform: translateY(-0.9px); }
  70% { transform: translateY(0.7px); }
}
`;
