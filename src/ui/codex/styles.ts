import { CODEX_FONTS_CSS, CODEX_SPRITES_CSS } from './assets';
import { CODEX_TOKENS_CSS } from './tokens';
import { CODEX_POWER_SLIDER_CSS } from './powerSlider';
import { CODEX_RAIL_WIDGETS_CSS } from './railWidgets';

const CODEX_LAYOUT_CSS = `
/* ─── Antigravity Codex Desktop Built-in Mode (1:1 Codex Visual + OpenAISans & WebP Sprites) ─── */




body.agy-theme-codex,
body.agy-theme-codex[data-codex-preset="default"] {
  --cx-bg-under:#0d0d0d;
  --cx-bg-main:#111111; --cx-bg-rail:var(--color-token-side-bar-background); --cx-bg-sidebar:var(--color-token-side-bar-background);
  --cx-bg-surface:var(--color-token-bg-elevated); --cx-bg-drawer:var(--color-token-bg-primary); --cx-bg-code:#181818; --cx-bg-popover:var(--color-token-bg-primary);
  --cx-bg-elevated:rgba(255,255,255,0.07); --cx-border:rgba(255,255,255,0.06);
  --cx-card-border:var(--color-token-border-default); --cx-text:#fcfcfc; --cx-text-muted:#b4b4b4;
  --cx-text-dim:#767676; --cx-accent:#0285ff; --cx-accent-2:#17bb71; --cx-warn-orange:#e25507;
}
body.agy-theme-codex[data-codex-preset="light"] {
  --cx-bg-under:#f3f3f3;
  --cx-bg-main:#ffffff; --cx-bg-rail:#f9f9f9; --cx-bg-sidebar:#f9f9f9;
  --cx-bg-surface:#f3f3f3; --cx-bg-drawer:#f3f3f3; --cx-bg-code:#f7f7f8; --cx-bg-popover:#ffffff;
  --cx-bg-elevated:rgba(13,13,13,0.07); --cx-border:rgba(13,13,13,0.09);
  --cx-card-border:rgba(13,13,13,0.14); --cx-text:#0d0d0d; --cx-text-muted:#525252;
  --cx-text-dim:#737373; --cx-accent:#0285ff; --cx-accent-2:#10a37f;
}
body.agy-theme-codex[data-codex-preset="tokyo-night"] {
  --cx-bg-under:#13131a;
  --cx-bg-main:#16161e; --cx-bg-rail:#1a1b26; --cx-bg-sidebar:#1a1b26;
  --cx-bg-surface:#1f2335; --cx-bg-code:#1a1b26; --cx-bg-popover:#1f2335;
  --cx-bg-elevated:rgba(122,162,247,0.16); --cx-border:#2f3549;
  --cx-card-border:#3b4261; --cx-text:#c0caf5; --cx-text-muted:#9aa5ce;
  --cx-text-dim:#565f89; --cx-accent:#7aa2f7; --cx-accent-2:#bb9af7;
}
body.agy-theme-codex[data-codex-preset="catppuccin"] {
  --cx-bg-under:#11111b;
  --cx-bg-main:#181825; --cx-bg-rail:#1e1e2e; --cx-bg-sidebar:#1e1e2e;
  --cx-bg-surface:#24273a; --cx-bg-code:#1e1e2e; --cx-bg-popover:#24273a;
  --cx-bg-elevated:rgba(203,166,247,0.16); --cx-border:#313244;
  --cx-card-border:#45475a; --cx-text:#cdd6f4; --cx-text-muted:#a6adc8;
  --cx-text-dim:#7f849c; --cx-accent:#cba6f7; --cx-accent-2:#89b4fa;
}
body.agy-theme-codex[data-codex-preset="nord"] {
  --cx-bg-under:#1e222a;
  --cx-bg-main:#242933; --cx-bg-rail:#2e3440; --cx-bg-sidebar:#2e3440;
  --cx-bg-surface:#3b4252; --cx-bg-code:#2e3440; --cx-bg-popover:#3b4252;
  --cx-bg-elevated:rgba(136,192,208,0.16); --cx-border:#434c5e;
  --cx-card-border:#4c566a; --cx-text:#eceff4; --cx-text-muted:#d8dee9;
  --cx-text-dim:#81a1c1; --cx-accent:#88c0d0; --cx-accent-2:#a3be8c;
}
body.agy-theme-codex[data-codex-preset="dracula"] {
  --cx-bg-under:#191a21;
  --cx-bg-main:#21222c; --cx-bg-rail:#282a36; --cx-bg-sidebar:#282a36;
  --cx-bg-surface:#303341; --cx-bg-code:#282a36; --cx-bg-popover:#303341;
  --cx-bg-elevated:rgba(189,147,249,0.18); --cx-border:#383b4b;
  --cx-card-border:#44475a; --cx-text:#f8f8f2; --cx-text-muted:#bd93f9;
  --cx-text-dim:#6272a4; --cx-accent:#50fa7b; --cx-accent-2:#8be9fd;
}
body.agy-theme-codex[data-codex-preset="gruvbox"] {
  --cx-bg-under:#181818;
  --cx-bg-main:#1d2021; --cx-bg-rail:#282828; --cx-bg-sidebar:#282828;
  --cx-bg-surface:#32302f; --cx-bg-code:#282828; --cx-bg-popover:#32302f;
  --cx-bg-elevated:rgba(250,189,47,0.14); --cx-border:#3c3836;
  --cx-card-border:#504945; --cx-text:#ebdbb2; --cx-text-muted:#d5c4a1;
  --cx-text-dim:#928374; --cx-accent:#b8bb26; --cx-accent-2:#fabd2f;
}
body.agy-theme-codex[data-codex-preset="absolutely"] {
  --cx-bg-under:#000000;
  --cx-bg-main:#000000; --cx-bg-rail:#060606; --cx-bg-sidebar:#060606;
  --cx-bg-surface:#111111; --cx-bg-code:#0b0b0c; --cx-bg-popover:#161618;
  --cx-bg-elevated:rgba(255,255,255,0.10); --cx-border:#1e1e20;
  --cx-card-border:#2a2a2e; --cx-text:#fafafa; --cx-text-muted:#a1a1aa;
  --cx-text-dim:#71717a; --cx-accent:#0285ff; --cx-accent-2:#17bb71;
}

body.agy-theme-codex {
  --codex-bg-under:var(--cx-bg-under,#000000);
  --codex-bg-main:var(--cx-bg-main,#0d0d0d);
  --codex-bg-sidebar:var(--cx-bg-sidebar,#131313);
  --codex-bg-surface:var(--cx-bg-code,#181818);
  --codex-bg-popover:var(--cx-bg-popover,#1c1c1c);
  --codex-bg-card:var(--cx-bg-surface,var(--color-token-bg-primary));
  --codex-bg-elevated:var(--cx-bg-elevated,rgba(255,255,255,0.09));
  --codex-bg-hover:rgba(255,255,255,0.06);
  --codex-bg-selected:rgba(255,255,255,0.09);
  --codex-fg:var(--cx-text,#ededed);
  --codex-fg-secondary:var(--cx-text-muted,#afafaf);
  --codex-fg-muted:var(--cx-text-dim,#767676);
  --codex-accent-blue:var(--cx-accent,#0285ff);
  --codex-border:var(--cx-card-border,var(--color-token-border-heavy));
  --codex-border-subtle:var(--cx-border,rgba(255,255,255,0.07));
  --codex-hairline:1px;
  --codex-duration-moderate:220ms;
  --codex-ease-out:cubic-bezier(.22,1,.36,1);

  --background:var(--cx-bg-main) !important;
  --shell-canvas:var(--cx-bg-sidebar) !important;
  --sidebar:var(--cx-bg-sidebar) !important;
  --sidebar-secondary:var(--cx-bg-active,rgba(255,255,255,0.08)) !important;
  --sidebar-muted:var(--cx-bg-hover,rgba(255,255,255,0.05)) !important;
  --onyx-selected:var(--cx-bg-active,rgba(255,255,255,0.08)) !important;
  --agent-outcomes-surface:var(--cx-bg-surface) !important;
  --card:var(--cx-bg-surface) !important;
  --secondary:var(--cx-bg-surface) !important;
  --popover:var(--cx-bg-popover) !important;
  --border:var(--cx-card-border) !important;
  --foreground:var(--cx-text) !important;
  --muted-foreground:var(--cx-text-muted) !important;
  --primary:var(--cx-accent) !important;
  background:var(--cx-bg-main) !important;
  color:var(--cx-text) !important;
  font-family:'OpenAISans',system-ui,-apple-system,'Segoe UI',sans-serif !important;
  -webkit-font-smoothing:antialiased !important;
  -moz-osx-font-smoothing:grayscale !important;
}
body.agy-theme-codex *:not(code):not(pre):not(kbd):not(.codex-mono) {
  font-family:'OpenAISans',system-ui,-apple-system,'Segoe UI',sans-serif !important;
}
html.agy-theme-codex,
body.agy-theme-codex #root,
body.agy-theme-codex #root > div:not([role="navigation"]),
body.agy-theme-codex main,
body.agy-theme-codex [data-testid="conversation-view"] {
  background:var(--cx-bg-main) !important;
  color:var(--cx-text) !important;
}
html.agy-theme-codex[data-codex-preset="light"],
html.agy-theme-codex[data-codex-preset="light"] body.agy-theme-codex,
html.agy-theme-codex[data-codex-preset="light"] body.agy-theme-codex > #root,
body.agy-theme-codex[data-codex-preset="light"] #root > div {
  background:var(--cx-bg-sidebar,#f9f9f9) !important;
  color:#0d0d0d !important;
}
body.agy-theme-codex[data-codex-preset="light"] main,
body.agy-theme-codex[data-codex-preset="light"] [data-testid="conversation-view"] {
  background:#ffffff !important;
  color:#0d0d0d !important;
}
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"],
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"] span {
  color:#3f3f46 !important;
  opacity:1 !important;
}
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"][data-active="true"],
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"][data-selected="true"],
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [data-testid="conversation-row-sidebar"]:hover,
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [data-testid="project-header"],
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [data-testid="project-header"] span {
  color:#0d0d0d !important;
  opacity:1 !important;
}
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] .text-muted-foreground,
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [class*="text-white"],
body.agy-theme-codex[data-codex-preset="light"] [role="navigation"][aria-label="Sidebar"] [class*="opacity-"] {
  color:#525252 !important;
  opacity:1 !important;
}
body.agy-theme-codex > #root {
  margin-top:36px !important;
  height:calc(100vh - 36px) !important;
  padding-left:0 !important;
  box-sizing:border-box !important;
}
body.agy-theme-codex #root .h-screen {
  height:calc(100vh - 36px) !important;
  max-height:100% !important;
}

/* ─── Codex Full-Width Top Window Bar (36px, unified var(--color-token-side-bar-background) chrome) ─── */
body.agy-theme-codex,
body.agy-theme-codex > #root {
  background:var(--cx-bg-sidebar,var(--color-token-side-bar-background)) !important;
}
body.agy-theme-codex main {
  background:var(--cx-bg-main,#111111) !important;
  border-top-left-radius:12px !important;
  border-top:1px solid var(--cx-border) !important;
  border-left:1px solid var(--cx-border) !important;
  position:relative !important;
  overflow:hidden !important;
}
body.agy-theme-codex [data-agy-codex-hide="true"],
body.agy-theme-codex [data-testid="app-logo-menu-trigger"],
body.agy-theme-codex div.absolute.left-0.top-0:has([data-testid="app-logo-menu-trigger"]),
body.agy-theme-codex div.absolute.left-0.top-0:has([data-testid="sidebar-search-button"]),
body.agy-theme-codex div.absolute.left-0.top-0:has([data-testid="app-icon-new-conversation-button"]),
body.agy-theme-codex div:has(> [data-testid="title-menu-bar"]):not(:has([data-testid="virtuoso-item-list"])):not(:has([role="navigation"])),
body.agy-theme-codex [data-agy-native-navigation],
body.agy-theme-codex [data-agy-native-sidebar-toolbar],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] > div:has(button[aria-label*="Back" i]):not(#agy-codex-sidebar-brand),
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] > div:has([data-testid="sidebar-search-button"]):not(#agy-codex-sidebar-brand),
body.agy-theme-codex div:has(> [data-testid="pane-titlebar-toolbar"]):not(:has([data-testid="autoscroll-viewport"])):not(:has([id="antigravity.agentSidePanelInputBox"])),
body.agy-theme-codex div:has(> div > [data-testid="pane-titlebar-toolbar"]):not(:has([data-testid="autoscroll-viewport"])):not(:has([id="antigravity.agentSidePanelInputBox"])),
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-testid="sidebar-add-project-button"] {
  display:none !important;
}
#agy-codex-topbar {
  position:fixed; top:0; left:0; right:0; height:36px; z-index:120;
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  padding:0 8px 0 12px; border-bottom:none;
  background:var(--cx-bg-sidebar,var(--color-token-side-bar-background)); color:var(--cx-text-muted);
  font-size:12.5px; box-sizing:border-box; user-select:none;
  -webkit-app-region:drag;
}
.agy-cx-top-left, .agy-cx-top-center, .agy-cx-top-right {
  position:relative; z-index:1; display:flex; align-items:center; gap:4px; min-width:0; -webkit-app-region:no-drag;
}
.agy-cx-top-left { flex:0 0 auto; }
.agy-cx-top-center { flex:1 1 auto; justify-content:center; gap:6px; min-width:0; }
.agy-cx-top-right { flex:0 0 auto; gap:4px; }
#agy-codex-main-header {
  position:absolute; top:10px; left:0; right:0; height:36px; z-index:40;
  display:flex; align-items:center; justify-content:center;
  padding:0 16px; box-sizing:border-box; pointer-events:none; user-select:none;
}
.agy-cx-main-center {
  display:inline-flex; align-items:center; gap:0; pointer-events:auto;
  background:var(--cx-bg-drawer,var(--color-token-bg-primary)); border:1px solid var(--cx-border);
  border-radius:999px; padding:2px; height:34px; box-sizing:border-box;
}
.agy-cx-main-right {
  position:absolute; right:14px; top:0; height:36px;
  display:flex; align-items:center; gap:4px; pointer-events:auto;
}
#agy-cx-mode-switcher {
  display:inline-flex; align-items:center; gap:2px; padding:0;
  border-radius:999px; background:transparent;
  border:none; height:28px; box-sizing:border-box;
}
.agy-cx-mode-btn {
  height:28px; padding:0 20px; border-radius:999px; border:none;
  background:transparent; color:var(--cx-text-muted); font-size:13px; font-weight:500;
  cursor:pointer; display:inline-flex; align-items:center; justify-content:center;
  transition:background 0.14s, color 0.14s;
}
.agy-cx-mode-btn:hover { color:var(--cx-text); }
.agy-cx-mode-btn.active {
  background:var(--cx-bg-surface,var(--color-token-bg-elevated)); color:var(--cx-text);
  box-shadow:0 1px 2px rgba(0,0,0,0.28);
}
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-main-center { background:#ececec; border-color:rgba(0,0,0,0.08); }
.agy-cx-tb-badge { font-size:12.5px; font-weight:600; color:var(--cx-text); white-space:nowrap; letter-spacing:-0.01em; }
.agy-cx-tb-sep { color:var(--cx-text-dim); margin:0 1px; }
.agy-cx-tb-thread {
  border:none; background:transparent; color:var(--cx-text-muted); font-size:12px; font-weight:500;
  cursor:pointer; padding:3px 7px; border-radius:6px; display:inline-flex; align-items:center; gap:5px;
  max-width:170px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.agy-cx-tb-thread:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }
.agy-cx-pill {
  display:inline-flex; align-items:center; justify-content:center; gap:5px; height:26px; min-width:26px; padding:0 7px;
  border-radius:7px; border:none; background:transparent;
  color:var(--cx-text-muted); font-size:12px; font-weight:500; cursor:pointer;
}
.agy-cx-pill:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }
.agy-cx-pill.chip {
  background:transparent; border:none; height:26px; font-size:12px; padding:0 6px;
}
.agy-cx-win-ctrls { display:flex; align-items:center; gap:2px; margin-left:4px; }
body.agy-theme-codex [data-testid="custom-window-controls"],
body.agy-theme-codex [data-window-controls],
body.agy-theme-codex button[data-testid^="window-control-"],
body.agy-theme-codex [data-agy-native-update-ghost="true"],
body.agy-theme-codex [data-agy-native-right-ghost="true"],
body.agy-theme-codex div.absolute.right-0.top-0:has([data-testid="toggle-aux-sidebar"]),
body.agy-theme-codex div.absolute.right-0.top-0:has([data-testid="toggle-overview-panel"]),
body.agy-theme-codex div.absolute.right-0.top-0:has([data-testid="toggle-maximize-pane"]),
body.agy-theme-codex div.absolute.right-0.top-0:has([data-testid="custom-window-controls"]),
body.agy-theme-codex div.absolute.right-0.top-0:has([data-window-controls]),
body.agy-theme-codex div.absolute.right-0.top-0:has([data-agy-native-update-ghost="true"]),
body.agy-theme-codex div:has(> [data-testid="toggle-aux-sidebar"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-codex div:has(> [data-testid="toggle-overview-panel"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-codex div:has(> [data-testid="toggle-maximize-pane"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-codex div:has(> [data-testid="custom-window-controls"]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]),
body.agy-theme-codex div:has(> [data-window-controls]):not(#root):not(:has(main)):not(:has([role="navigation"])):not([id^="agy-"]) { display:none !important; visibility:hidden !important; opacity:0 !important; pointer-events:none !important; background:transparent !important; width:0 !important; height:0 !important; overflow:hidden !important; }
.agy-cx-win-btn {
  width:28px; height:26px; border:none; background:transparent; color:var(--cx-text-muted);
  border-radius:6px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0;
}
.agy-cx-win-btn:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }

/* ─── Codex Left Navigation Rail (52px, seamless with Sidebar) ──────────── */
#agy-codex-nav-rail {
  position:fixed; left:0; top:36px; bottom:0; width:52px; z-index:110;
  background:var(--cx-bg-rail,var(--color-token-side-bar-background)); border-right:none;
  display:flex; flex-direction:column; align-items:center; justify-content:space-between;
  padding:8px 0 12px; box-sizing:border-box;
}
.agy-cx-rail-group { display:flex; flex-direction:column; align-items:center; gap:4px; width:100%; }
.agy-cx-rail-btn {
  width:36px; height:36px; border-radius:10px; border:none; background:transparent;
  color:var(--cx-text-muted); display:inline-flex; align-items:center;
  justify-content:center; cursor:pointer; transition:background 0.14s, color 0.14s; padding:0;
}
.agy-cx-rail-btn:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }
.agy-cx-rail-btn.active { background:var(--cx-bg-elevated); color:var(--cx-text); }
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-rail-btn.active { background:rgba(0,0,0,0.08); }
.agy-cx-rail-btn svg { width:20px; height:20px; }
.agy-cx-avatar-btn {
  width:28px; height:28px; border-radius:999px; border:none !important;
  background:var(--cx-bg-elevated); color:var(--cx-text); font-size:11px; font-weight:700;
  display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0; overflow:hidden;
  box-shadow:none !important; outline:none !important;
}
.agy-cx-avatar-btn:has(img) {
  background:transparent !important; border:none !important;
}
.agy-cx-avatar-btn img {
  width:100%; height:100%; object-fit:cover; border-radius:999px; display:block; border:none !important;
}

/* The native panel owns the width and its single resize handle. */
body.agy-theme-codex:not(.agy-cx-sidebar-collapsed) div:has(> [role="navigation"][aria-label="Sidebar"]):not(#root):not(:has(main)) {
  min-width:0;
  flex-shrink:0;
}
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] {
  background:var(--cx-bg-sidebar,var(--color-token-side-bar-background)) !important;
  border-right:none !important;
  width:100%; min-width:0; max-width:100%;
  flex:1 1 auto;
  height:100% !important; max-height:100% !important; min-height:0 !important;
  display:flex !important; flex-direction:column !important; overflow:hidden !important;
  padding:2px 4px 12px 6px !important; box-sizing:border-box !important;
}
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] > div:has([data-sidebar-scroll-container]),
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] > div:has([data-testid="virtuoso-item-list"]) {
  flex:1 1 0% !important; min-height:0 !important; display:flex !important; flex-direction:column !important; overflow:hidden !important;
}
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-agy-cx-sb-noscroll="true"],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] .overflow-y-auto:not([data-agy-cx-sb-scroll="true"]):has([data-sidebar-scroll-container]) {
  overflow-y:hidden !important; overflow-x:hidden !important;
}
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-agy-cx-sb-scroll="true"],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-virtuoso-scroller],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-sidebar-scroll-container]:not([data-agy-cx-sb-noscroll="true"]) {
  flex:1 1 0% !important; min-height:0 !important;
  overflow-y:auto !important; overflow-x:hidden !important;
  scrollbar-gutter:auto !important; padding-right:2px !important; box-sizing:border-box !important;
  scrollbar-width:auto !important;
}
body.agy-theme-codex [data-agy-cx-sb-scroll="true"]::-webkit-scrollbar,
body.agy-theme-codex [data-sidebar-scroll-container]:not([data-agy-cx-sb-noscroll="true"])::-webkit-scrollbar,
body.agy-theme-codex [data-testid="autoscroll-viewport"]::-webkit-scrollbar {
  width:8px !important; height:8px !important;
}
body.agy-theme-codex [data-agy-cx-sb-scroll="true"]::-webkit-scrollbar-button,
body.agy-theme-codex [data-sidebar-scroll-container]::-webkit-scrollbar-button,
body.agy-theme-codex [data-testid="autoscroll-viewport"]::-webkit-scrollbar-button,
body.agy-theme-codex [data-agy-cx-sb-scroll="true"]::-webkit-scrollbar-corner,
body.agy-theme-codex [data-testid="autoscroll-viewport"]::-webkit-scrollbar-corner {
  display:none !important; width:0 !important; height:0 !important; background:transparent !important;
}
body.agy-theme-codex [data-agy-cx-sb-scroll="true"]::-webkit-scrollbar-track,
body.agy-theme-codex [data-sidebar-scroll-container]::-webkit-scrollbar-track,
body.agy-theme-codex [data-testid="autoscroll-viewport"]::-webkit-scrollbar-track {
  background:transparent !important;
}
body.agy-theme-codex [data-agy-cx-sb-scroll="true"]::-webkit-scrollbar-thumb,
body.agy-theme-codex [data-sidebar-scroll-container]::-webkit-scrollbar-thumb,
body.agy-theme-codex [data-testid="autoscroll-viewport"]::-webkit-scrollbar-thumb {
  border-radius:9999px !important;
  background-color:rgba(255,255,255,0.16) !important;
  border:2px solid transparent !important;
  background-clip:content-box !important;
}
body.agy-theme-codex [data-agy-cx-sb-scroll="true"]:hover::-webkit-scrollbar-thumb,
body.agy-theme-codex [data-sidebar-scroll-container]:hover::-webkit-scrollbar-thumb,
body.agy-theme-codex [data-testid="autoscroll-viewport"]:hover::-webkit-scrollbar-thumb {
  background-color:rgba(255,255,255,0.28) !important;
}
body.agy-theme-codex[data-codex-preset="light"] [data-agy-cx-sb-scroll="true"]::-webkit-scrollbar-thumb,
body.agy-theme-codex[data-codex-preset="light"] [data-sidebar-scroll-container]::-webkit-scrollbar-thumb,
body.agy-theme-codex[data-codex-preset="light"] [data-testid="autoscroll-viewport"]::-webkit-scrollbar-thumb {
  background-color:rgba(0,0,0,0.16) !important;
}
body.agy-theme-codex[data-codex-preset="light"] [data-agy-cx-sb-scroll="true"]:hover::-webkit-scrollbar-thumb,
body.agy-theme-codex[data-codex-preset="light"] [data-sidebar-scroll-container]:hover::-webkit-scrollbar-thumb,
body.agy-theme-codex[data-codex-preset="light"] [data-testid="autoscroll-viewport"]:hover::-webkit-scrollbar-thumb {
  background-color:rgba(0,0,0,0.30) !important;
}
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] .bg-sidebar {
  background:var(--cx-bg-sidebar,var(--color-token-side-bar-background)) !important;
}
#agy-codex-sidebar-brand {
  display:flex; align-items:center; justify-content:space-between;
  height:36px; padding:0 2px 0 4px; gap:6px; color:var(--cx-text); flex:none;
}
.agy-cx-brand-left {
  display:inline-flex; align-items:center; gap:5px; font-size:15.5px; font-weight:600;
  letter-spacing:-0.015em; cursor:pointer; background:transparent; border:none; color:var(--cx-text);
  padding:4px 8px; border-radius:8px;
}
.agy-cx-brand-left:hover { background:var(--cx-bg-elevated); }
.agy-cx-brand-left svg { width:12px; height:12px; color:var(--cx-text-muted); }
.agy-cx-brand-actions { display:flex; align-items:center; gap:2px; }
.agy-cx-icon-btn {
  width:28px; height:28px; border-radius:7px; border:none; background:transparent;
  color:var(--cx-text-muted); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0;
}
.agy-cx-icon-btn:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] > div.shrink-0.flex.items-center:not(#agy-codex-sidebar-brand),
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] > div:has(> [data-testid="sidebar-navigation-items"]) + div.shrink-0 {
  display:none !important;
}
body.agy-theme-codex [data-testid="sidebar-navigation-items"] {
  gap:2px !important; margin-top:2px !important;
}
body.agy-theme-codex [data-testid="new-conversation-button"] {
  display:flex !important; align-items:center !important; gap:9px !important;
  border:none !important; box-shadow:none !important; --tw-ring-shadow:0 0 #0000 !important; --tw-shadow:0 0 #0000 !important;
  background:transparent !important; color:var(--cx-text) !important;
  border-radius:8px !important; min-height:32px !important; padding:5px 8px !important;
  font-size:13.5px !important; font-weight:400 !important; margin-bottom:2px !important;
}
body.agy-theme-codex [data-testid="new-conversation-button"]:hover {
  background:var(--cx-bg-elevated) !important; box-shadow:none !important;
}
body.agy-theme-codex [data-testid="new-conversation-button"] > span:not(.agy-cx-newconv-icon):not(.truncate):has(svg),
body.agy-theme-codex [data-testid="new-conversation-button"] > svg:not(.agy-cx-newconv-icon svg) {
  display:none !important;
}
.agy-cx-newconv-icon {
  display:inline-flex; align-items:center; justify-content:center;
  color:var(--cx-text-muted); flex:none;
}
#agy-codex-sidebar-nav {
  display:flex; flex-direction:column; gap:2px;
  width:100%; flex:0 0 auto; box-sizing:border-box;
  padding:0 0 4px; margin:0;
}
.agy-cx-sidebar-nav-btn {
  display:flex; align-items:center; gap:9px; width:100%;
  min-height:32px; padding:5px 8px; border:none; border-radius:8px;
  background:transparent; color:var(--cx-text); font-size:13.5px; font-weight:400;
  font-family:inherit; text-align:left; cursor:pointer; box-sizing:border-box;
  transition:background-color 120ms ease, color 120ms ease;
}
.agy-cx-sidebar-nav-btn[hidden] { display:none !important; }
.agy-cx-sidebar-nav-btn:hover,
.agy-cx-sidebar-nav-btn.active {
  background:var(--cx-bg-elevated); color:var(--cx-text);
}
.agy-cx-snav-ico {
  display:inline-flex; align-items:center; justify-content:center;
  width:16px; height:16px; color:var(--cx-text-muted); flex:none;
}
.agy-cx-sidebar-nav-btn:hover .agy-cx-snav-ico,
.agy-cx-sidebar-nav-btn.active .agy-cx-snav-ico {
  color:var(--cx-text);
}
#agy-cx-sidebar-more-pop {
  position:fixed; z-index:999999; min-width:228px; padding:6px;
  border-radius:16px;
  background:var(--cx-bg-popover, #242424);
  border:1px solid var(--cx-border, rgba(255,255,255,0.09));
  box-shadow:0 16px 40px rgba(0,0,0,0.48), 0 0 0 1px rgba(255,255,255,0.03);
  color:var(--cx-text, #f5f5f5);
  display:flex; flex-direction:column; gap:2px;
  animation:codex-motion-fade-in 140ms cubic-bezier(0.22,1,0.36,1) both;
}
.agy-cx-smore-item {
  display:flex; align-items:center; gap:10px; width:100%;
  padding:8px 10px; border:none; border-radius:10px;
  background:transparent; color:var(--cx-text, #f5f5f5);
  font-size:13px; font-weight:400; font-family:inherit; text-align:left; cursor:pointer;
}
.agy-cx-smore-item:hover { background:var(--cx-bg-hover, rgba(255,255,255,0.08)); }
.agy-cx-smore-sep {
  height:1px; background:var(--cx-border, rgba(255,255,255,0.08)); margin:3px 6px;
}
.agy-cx-smore-hdr {
  padding:6px 10px 4px; font-size:11.5px; font-weight:600; color:var(--cx-text-muted, #9a9a9a);
}
.agy-cx-smore-toggle {
  display:flex; align-items:center; gap:9px; padding:7px 10px; border-radius:9px;
  font-size:13px; color:var(--cx-text, #f5f5f5); cursor:pointer; user-select:none;
}
.agy-cx-smore-toggle:hover { background:var(--cx-bg-hover, rgba(255,255,255,0.06)); }
.agy-cx-smore-toggle input[type="checkbox"] { accent-color:#0285ff; width:14px; height:14px; margin:0; }
.agy-cx-sidebar-section-label {
  display:flex; align-items:center; justify-content:space-between;
  width:100%; flex:0 0 auto; box-sizing:border-box;
  padding:10px 8px 4px; font-size:12px; font-weight:500; color:var(--cx-text-dim);
  user-select:none;
}
.agy-cx-sec-add-btn {
  width:20px; height:20px; border:none; border-radius:5px; background:transparent;
  color:var(--cx-text-dim); display:inline-flex; align-items:center; justify-content:center;
  cursor:pointer; opacity:0.65; padding:0;
}
.agy-cx-sidebar-section-label:hover .agy-cx-sec-add-btn { opacity:1; color:var(--cx-text-muted); }
.agy-cx-sec-add-btn:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }
body.agy-theme-codex [data-testid="project-header"] {
  background:transparent !important; min-height:30px !important; height:auto !important;
  padding:5px 8px !important; color:var(--cx-text) !important; border-radius:8px !important;
  display:flex !important; align-items:center !important; gap:8px !important;
}
body.agy-theme-codex [data-testid="project-header"]:hover {
  background:var(--cx-bg-elevated) !important;
}
body.agy-theme-codex [data-testid="project-header"] > div > div > div:first-child,
body.agy-theme-codex [data-testid="project-header"] [data-testid="project-header-icon"] { display:none !important; }
body.agy-theme-codex [data-testid="project-header"] span.truncate {
  font-size:13.5px !important; font-weight:500 !important; color:var(--cx-text) !important;
  text-transform:none !important; letter-spacing:0 !important;
}
.agy-cx-proj-icon {
  display:inline-flex; align-items:center; justify-content:center; width:16px; height:16px; flex:none;
}
body.agy-theme-codex [data-testid="conversation-row-sidebar"] {
  position:relative !important; border-radius:8px !important; color:var(--cx-text-muted) !important;
  min-height:30px !important; padding:4px 10px !important; font-size:13px !important;
  justify-content:flex-start !important; gap:6px !important; text-align:left !important;
}
body.agy-theme-codex [data-testid="conversation-row-sidebar"] span.truncate {
  display:block !important;
  width:100% !important;
  overflow:hidden !important;
  white-space:nowrap !important;
  -webkit-mask-image:linear-gradient(to left, transparent, #000 14px);
  mask-image:linear-gradient(to left, transparent, #000 14px);
  max-width:100% !important;
}
body.agy-theme-codex [data-testid="conversation-row-sidebar"]:hover,
body.agy-theme-codex [data-testid="conversation-row-sidebar"][data-active="true"],
body.agy-theme-codex [data-testid="conversation-row-sidebar"][data-selected="true"] {
  background:var(--cx-bg-elevated) !important; color:var(--cx-text) !important;
}
body.agy-theme-codex [data-testid="conversation-row-sidebar"] [data-screenshot-volatile],
body.agy-theme-codex [data-testid="conversation-row-sidebar"] [data-agy-row-status] {
  display:none !important;
}

/* ─── Codex Empty Chat Centering & Welcome Screen ──────────────────────── */
body.agy-theme-codex.agy-cx-empty-chat [data-testid="autoscroll-viewport"] {
  display:none !important;
}
body.agy-theme-codex.agy-cx-empty-chat main > div:has([id="antigravity.agentSidePanelInputBox"]) {
  justify-content:center !important;
  padding-top:0 !important;
  padding-bottom:13vh !important;
}
body.agy-theme-codex [data-testid="autoscroll-viewport"] {
  padding-top:54px !important;
}
#agy-codex-welcome {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  padding:0 16px 32px; text-align:center; margin:-38px 0 0;
}
#agy-codex-welcome > svg { display:none !important; }
#agy-codex-welcome h2 {
  margin:0; font-size:29px; font-weight:500; color:var(--cx-text,#fcfcfc);
  letter-spacing:-0.025em; line-height:1.25;
}

/* ─── Codex Composer Card (var(--color-token-bg-elevated)) + Indented Bottom Drawer (var(--color-token-bg-primary)) ─── */
body.agy-theme-codex main,
body.agy-theme-codex main > div,
body.agy-theme-codex [data-testid="conversation-view"],
body.agy-theme-codex [data-testid="conversation-view"] > div,
body.agy-theme-codex [data-testid="autoscroll-viewport"],
body.agy-theme-codex [data-testid="agent-input-box"],
body.agy-theme-codex [data-testid="agent-input-box"] > div,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] > div {
  min-width:0 !important; max-width:100% !important; box-sizing:border-box !important;
}
body.agy-theme-codex main > div:has([id="antigravity.agentSidePanelInputBox"]),
body.agy-theme-codex [data-testid="conversation-view"] > div:has([id="antigravity.agentSidePanelInputBox"]) {
  padding-inline:16px !important; width:100% !important; min-width:0 !important; box-sizing:border-box !important;
}
body.agy-theme-codex [data-testid="agent-input-box"] {
  max-width:min(680px, 100%) !important; width:100% !important; min-width:0 !important;
  margin-left:auto !important; margin-right:auto !important; box-sizing:border-box !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] {
  position:relative !important; z-index:2 !important;
  max-width:min(680px, 100%) !important; width:100% !important; min-width:0 !important;
  margin-left:auto !important; margin-right:auto !important;
  background:var(--cx-bg-surface,var(--color-token-bg-elevated)) !important; border:1px solid var(--cx-border) !important;
  border-radius:22px !important; padding:15px 16px 46px !important; min-height:102px !important;
  box-shadow:0 8px 28px rgba(0,0,0,0.34) !important; box-sizing:border-box !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] textarea,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"] {
  background:transparent !important; border:0 !important; color:var(--cx-text) !important;
  font-size:14.5px !important; line-height:1.5 !important; padding:0 !important; margin:0 !important; min-height:24px !important;
  outline:none !important; box-shadow:none !important; resize:none !important; width:100% !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"] > p {
  margin:0 !important; padding:0 !important; line-height:1.5 !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"] + p,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"] ~ [class*="pointer-events-none"] {
  top:0 !important; left:0 !important; right:0 !important;
  margin:0 !important; padding:0 !important;
  font-size:14.5px !important; line-height:1.5 !important;
  color:var(--cx-text-muted, #8e8e8e) !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] div.flex.w-full.items-center.justify-between {
  display:none !important;
}
#agy-codex-composer-footer {
  display:flex; align-items:center; justify-content:space-between; gap:8px;
  width:100% !important; max-width:644px !important; margin:-38px auto 0 !important; height:32px; padding:0 12px 0 14px !important;
  position:relative; z-index:10; box-sizing:border-box;
}
#agy-codex-bottom-drawer {
  width:calc(100% - 28px); max-width:616px; margin:-6px auto 0 !important;
  padding:14px 16px 9px; background:var(--cx-bg-drawer,var(--color-token-bg-primary));
  border:1px solid rgba(255,255,255,0.05); border-top:0;
  border-radius:0 0 16px 16px; position:relative; z-index:1;
  display:flex; align-items:center; gap:18px; flex-wrap:wrap; box-sizing:border-box;
}
body.agy-theme-codex[data-codex-preset="light"] #agy-codex-bottom-drawer {
  background:#efefef; border-color:rgba(0,0,0,0.07);
}
#agy-codex-project-pills {
  width:auto; max-width:none; margin:0; padding:0;
  background:transparent; border:0; border-radius:0;
  display:inline-flex; align-items:center; gap:8px;
  font-size:13px; color:var(--cx-text-muted); box-sizing:border-box;
}
.agy-cx-drawer-item {
  display:inline-flex; align-items:center; gap:6px; height:24px; padding:0 6px;
  border-radius:6px; border:none; background:transparent;
  color:var(--cx-text-muted); font-size:13px; font-weight:500; cursor:pointer;
}
.agy-cx-drawer-item:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }
body.agy-theme-codex #agy-project-folder-btn svg { color:var(--cx-text-muted) !important; flex:none; }
body.agy-theme-codex #agy-project-branch-btn { display:inline-flex !important; align-items:center; gap:5px; max-width:170px; }
body.agy-theme-codex #agy-project-branch-btn::before {
  content:'·'; color:var(--cx-text-dim); margin-right:3px; font-weight:700;
}
body.agy-theme-codex .agy-project-pill {
  display:inline-flex; align-items:center; gap:6px; height:24px; padding:0 6px;
  border-radius:6px; border:none; background:transparent;
  color:var(--cx-text-muted); font-size:13px; font-weight:500; cursor:pointer;
}
body.agy-theme-codex .agy-project-pill:hover { background:var(--cx-bg-elevated); color:var(--cx-text); }
.agy-cx-footer-group { display:flex; align-items:center; gap:6px; flex-wrap:nowrap; min-width:0; }
.agy-cx-footer-group:last-child { flex:0 1 auto; }
body.agy-theme-codex #agy-pill-attach,
body.agy-theme-codex #agy-btn-attach {
  width:28px; height:28px; border-radius:8px; padding:0; justify-content:center;
  background:transparent; color:var(--cx-text);
}
body.agy-theme-codex #agy-pill-attach:hover,
body.agy-theme-codex #agy-btn-attach:hover {
  background:var(--cx-bg-elevated); color:var(--cx-text);
}
body.agy-theme-codex #agy-pill-permissions {
  background:transparent !important; color:var(--cx-warn-orange,#e25507) !important;
  height:26px; padding:0 8px; border-radius:8px; font-size:13px; font-weight:500;
}
body.agy-theme-codex #agy-pill-permissions[data-perm="plan"],
body.agy-theme-codex #agy-pill-permissions[data-perm="ask"],
body.agy-theme-codex #agy-pill-permissions[data-perm="auto"] {
  color:var(--cx-text-muted) !important;
}
body.agy-theme-codex #agy-pill-permissions[data-perm="full"] {
  color:#fb6a22 !important;
}
body.agy-theme-codex[data-codex-preset="light"] #agy-pill-permissions[data-perm="full"] {
  color:#e25507 !important;
}
body.agy-theme-codex #agy-pill-permissions:hover {
  background:var(--cx-bg-elevated) !important;
}
body.agy-theme-codex #agy-pill-permissions::after {
  content:''; display:none;
}
.agy-cx-model-group {
  display:inline-flex; align-items:center; height:28px; padding:0 5px; gap:2px;
  border-radius:999px; background:rgba(255,255,255,0.065);
  border:1px solid rgba(255,255,255,0.06);
  transition:background-color 120ms ease, border-color 120ms ease;
}
.agy-cx-model-group:hover {
  background:rgba(255,255,255,0.10); border-color:rgba(255,255,255,0.10);
}
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-model-group {
  background:rgba(0,0,0,0.055); border-color:rgba(0,0,0,0.07);
}
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-model-group:hover {
  background:rgba(0,0,0,0.09); border-color:rgba(0,0,0,0.12);
}
body.agy-theme-codex .agy-cx-model-group #agy-pill-model {
  background:transparent !important; border-radius:999px; height:26px;
  padding:0 4px 0 6px; font-size:13px; font-weight:500; color:var(--cx-text);
}
body.agy-theme-codex .agy-cx-model-group #agy-pill-model:hover,
body.agy-theme-codex .agy-cx-model-group #agy-pill-effort:hover {
  background:transparent !important;
}
body.agy-theme-codex .agy-cx-model-group #agy-pill-model::after {
  content:''; display:none;
}
body.agy-theme-codex .agy-cx-model-group #agy-pill-effort {
  background:transparent !important; border-radius:999px; height:26px;
  padding:0 6px 0 2px; font-size:13px; font-weight:400; color:var(--cx-text-muted, #9a9a9a);
}
body.agy-theme-codex .agy-cx-model-group #agy-pill-effort::after {
  content:''; display:none;
}
body.agy-theme-codex #agy-claude-model-popover.agy-cx-model-popover {
  width:254px !important; max-height:min(320px, 76vh) !important;
  border-radius:14px !important; padding:6px 4px !important;
  background:var(--cx-bg-popover, #222222) !important;
  border:1px solid var(--cx-card-border, rgba(255,255,255,0.09)) !important;
  box-shadow:0 16px 40px rgba(0,0,0,0.52) !important;
}
body.agy-theme-codex #agy-claude-model-popover.agy-cx-model-popover .agy-model-hdr {
  padding:5px 8px 6px !important; font-size:12px !important; font-weight:500 !important;
  color:var(--cx-text-muted, #8e8e8e) !important;
}
body.agy-theme-codex .agy-cx-model-default-group {
  display:flex; flex-direction:column; gap:2px; padding:4px 8px 5px;
  color:var(--cx-text, #ececec); font-size:12px; line-height:1.25;
}
body.agy-theme-codex .agy-cx-model-default-group small {
  color:var(--cx-text-muted, #8e8e8e); font-size:11px;
}
body.agy-theme-codex #agy-claude-model-popover.agy-cx-model-popover .agy-model-opt {
  min-height:28px !important; padding:4px 8px !important; border-radius:8px !important;
}
body.agy-theme-codex .agy-cx-model-popover .agy-model-brand-icon,
body.agy-theme-codex .agy-cx-model-popover .agy-model-last-effort {
  display:none !important;
}
body.agy-theme-codex .agy-cx-model-popover .agy-model-opt-name {
  font-size:12.5px !important; font-weight:400 !important;
}

.agy-cx-send-btn {
  width:30px; height:30px; border-radius:50%; border:none;
  background:#8e8e8e; color:var(--color-token-side-bar-background);
  display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0;
  margin-left:2px; transition:background 0.12s, color 0.12s; flex:none;
}
.agy-cx-send-btn[data-has-text="true"],
.agy-cx-send-btn:hover { background:#fcfcfc; color:#111111; }
.agy-cx-send-btn[data-has-text="true"] svg,
.agy-cx-send-btn[data-has-text="true"] rect,
.agy-cx-send-btn[data-has-text="true"] path { color:#111111 !important; fill:#111111 !important; }
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-send-btn { background:#111111; color:#ffffff; }
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-send-btn svg,
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-send-btn rect,
body.agy-theme-codex[data-codex-preset="light"] .agy-cx-send-btn path { color:#ffffff !important; fill:#ffffff !important; }

/* ─── Codex Conversation Transcript & Popovers ─────────────────────────── */
body.agy-theme-codex [data-testid="autoscroll-viewport"] > .mx-auto {
  width:100% !important; max-width:min(846px, 100%) !important; margin:0 auto !important;
  padding:10px 20px !important; box-sizing:border-box !important;
}
body.agy-theme-codex [data-agy-cx-hide-dots="true"] {
  display:none !important;
}
body.agy-theme-codex [data-testid="user-input-step"] {
  width:100% !important; background:transparent !important; border:0 !important;
  padding:0 0 4px !important; margin:0 !important; align-items:flex-end !important;
}
body.agy-theme-codex [data-testid="user-input-step"] > .w-full {
  width:100% !important; max-width:100% !important; margin:0 !important;
  justify-content:flex-end !important; background:transparent !important; border:0 !important;
  padding:0 !important; box-shadow:none !important;
}
body.agy-theme-codex [data-testid="user-input-step"] > .w-full > * {
  width:auto !important; max-width:min(82%, 620px) !important; min-width:0 !important;
}
body.agy-theme-codex [data-testid="user-input-step"] .agy-user-bubble-frame,
body.agy-theme-codex [data-testid="user-input-step"] [data-testid="user-message-content"],
body.agy-theme-codex [data-testid="user-input-step"] > .w-full > .relative,
body.agy-theme-codex [data-testid="user-input-step"] div[class*="bg-"]:has(> [data-quotable]):not([data-testid="user-message-bubble"]),
body.agy-theme-codex [data-testid="user-message-bubble"] [data-quotable] {
  background:transparent !important; border:0 !important; border-radius:0 !important;
  box-shadow:none !important; padding:0 !important; margin:0 !important;
}
body.agy-theme-codex [data-testid="user-message-bubble"],
body.agy-theme-codex [data-testid="user-input-step"]:not(:has([data-testid="user-message-bubble"])) [data-quotable] {
  width:fit-content !important; max-width:100% !important; min-width:0 !important;
  background:color-mix(in srgb,var(--cx-text,#eee) 4%,var(--cx-bg-main,#101011)) !important;
  border:0!important; border-radius:24px!important; box-shadow:none!important;
  color:color-mix(in srgb,var(--cx-text,#eee) 89%,transparent)!important;
  font:400 15px/23px 'Inter','Segoe UI',sans-serif!important;
  padding:12px 18px!important; white-space:normal!important;
  overflow-wrap:break-word !important; word-break:normal !important;
}
body.agy-theme-codex [data-testid="user-message-bubble"] :is([data-quotable], p, span) {
  white-space:pre-wrap !important; overflow-wrap:break-word !important; word-break:normal !important;
}
body.agy-theme-codex [data-testid="user-input-step"] [data-testid="user-message-actions"] {
  opacity:0; transition:opacity 140ms ease; margin-top:2px;
}
body.agy-theme-codex [data-testid="user-input-step"]:hover [data-testid="user-message-actions"],
body.agy-theme-codex [data-testid="user-input-step"]:focus-within [data-testid="user-message-actions"] {
  opacity:1;
}
body.agy-theme-codex [data-testid="planner-response-text"],
body.agy-theme-codex [data-testid="planner-response-text"] > div {
  font-size:14.5px !important; line-height:1.65 !important; color:var(--cx-text) !important;
}
body.agy-theme-codex [data-testid="user-message-bubble"] :is([data-quotable],p,span) {font:inherit!important;color:inherit!important}
body.agy-theme-codex [data-testid="planner-response-text"] :is(p,li),
body.agy-theme-codex [data-testid="planner-response-text"] > div {
 font:400 15px/25px 'Inter','Segoe UI',sans-serif!important;
 color:color-mix(in srgb,var(--cx-text,#eee) 88%,transparent)!important;
}
body.agy-theme-codex #agy-codex-activity[data-thinking="true"] :is(.codex-activity-slot,.codex-activity-timer) {display:none!important}
body.agy-theme-codex #agy-codex-activity[data-thinking="true"] {padding-inline:8px 0!important;gap:0!important}
body.agy-theme-codex #agy-codex-activity[data-thinking="true"] .codex-activity-text {font:500 15px/23px 'Inter','Segoe UI',sans-serif!important}
body.agy-theme-codex [data-agy-cx-time] {display:none!important}
body.agy-theme-codex [data-agy-cx-actions] {position:relative;top:-22px;opacity:.8}
body.agy-theme-codex [data-agy-cx-actions]:focus-within,body.agy-theme-codex [data-agy-cx-actions]:hover {opacity:1}
body.agy-theme-codex div:has(> button[aria-label="Good response"]):has(> button[aria-label="Bad response"]) {
 gap:4px!important; margin-top:4px!important; color:var(--cx-text-muted)!important;
}
body.agy-theme-codex div:has(> button[aria-label="Bad response"]) > :is(span,time):last-child {display:none!important}
body.agy-theme-codex div:has(> button[aria-label="Bad response"]) > button {opacity:.72; width:26px;height:26px}
body.agy-theme-codex div:has(> button[aria-label="Bad response"]) > button:hover {opacity:1}
/* ─── Official OpenAI Codex Desktop v26.1209 Markdown: Code Blocks, Commands, Blockquotes & Citations ─── */
body.agy-theme-codex [data-testid="planner-response-text"] pre,
body.agy-theme-codex [data-agy-markdown] pre {
  border-radius:16px !important;
  background:var(--cx-bg-code,#181818) !important;
  border:1px solid var(--cx-border,rgba(255,255,255,0.08)) !important;
  padding:12px 16px !important;
  box-shadow:none !important;
  overflow:auto;
  font-family:var(--font-mono) !important;
  font-size:13px !important;
  line-height:1.55 !important;
  color:var(--cx-text,inherit) !important;
}
body.agy-theme-codex [data-agy-markdown] pre:has(>[data-agy-md-code-card]) {
  border:0 !important;
  background:transparent !important;
  padding:0 !important;
  border-radius:0 !important;
  overflow:visible !important;
  margin:12px 0 !important;
}
body.agy-theme-codex [data-agy-md-code-card] {
  background:var(--cx-bg-code,#181818) !important;
  border:1px solid var(--cx-border,rgba(255,255,255,0.08)) !important;
  border-radius:16px !important;
  overflow:hidden !important;
  box-shadow:none !important;
  margin:0 !important;
}
body.agy-theme-codex[data-codex-preset="light"] [data-agy-md-code-card] {
  background:#f7f7f8 !important;
  border-color:rgba(13,13,13,0.09) !important;
}
body.agy-theme-codex [data-agy-md-code-header] {
  display:flex !important;
  align-items:center !important;
  justify-content:space-between !important;
  gap:8px !important;
  min-height:40px !important;
  padding:6px 10px 4px 16px !important;
  background:transparent !important;
  border:0 !important;
  border-radius:0 !important;
  font-family:'OpenAISans',system-ui,-apple-system,sans-serif !important;
  font-size:12.5px !important;
  font-weight:500 !important;
  color:var(--cx-text-muted,#b4b4b4) !important;
  user-select:none !important;
}
body.agy-theme-codex [data-agy-md-code-header] > :first-child {
  display:inline-flex !important;
  align-items:center !important;
  gap:6px !important;
  font-family:'OpenAISans',system-ui,-apple-system,sans-serif !important;
  font-size:12.5px !important;
  font-weight:500 !important;
  color:var(--cx-text-muted,#b4b4b4) !important;
  text-transform:none !important;
}
body.agy-theme-codex [data-agy-md-code-header] > :first-child * {
  color:var(--cx-text-muted,#b4b4b4) !important;
  font-family:'OpenAISans',system-ui,-apple-system,sans-serif !important;
  font-weight:500 !important;
}
/* Codex CodeBlock header omits the decorative </> icon prefix next to language name */
body.agy-theme-codex [data-agy-md-code-header] > :first-child svg {
  display:none !important;
}
body.agy-theme-codex [data-agy-md-code-toolbar] {
  display:inline-flex !important;
  align-items:center !important;
  gap:2px !important;
  opacity:0.72;
  transition:opacity 140ms ease;
}
body.agy-theme-codex [data-agy-md-code-card]:hover [data-agy-md-code-toolbar],
body.agy-theme-codex [data-agy-md-code-card]:focus-within [data-agy-md-code-toolbar] {
  opacity:1;
}
body.agy-theme-codex [data-agy-md-code-toolbar] button {
  width:28px !important;
  height:28px !important;
  border-radius:8px !important;
  border:none !important;
  background:transparent !important;
  color:var(--cx-text-muted,#b4b4b4) !important;
  display:inline-flex !important;
  align-items:center !important;
  justify-content:center !important;
}
body.agy-theme-codex [data-agy-md-code-toolbar] button:hover {
  background:var(--cx-bg-elevated,rgba(255,255,255,0.08)) !important;
  color:var(--cx-text,#fcfcfc) !important;
}
body.agy-theme-codex [data-agy-md-code-body] {
  padding:2px 16px 14px !important;
  overflow-x:auto !important;
  background:transparent !important;
}
body.agy-theme-codex [data-agy-md-code-body] .code-block,
body.agy-theme-codex [data-agy-md-code-body] .code-block * {
  font-family:var(--font-mono) !important;
  font-size:13px !important;
  line-height:1.55 !important;
}
/* Official Codex InlineCode-uSVqUw */
body.agy-theme-codex [data-testid="planner-response-text"] :not(pre) > code,
body.agy-theme-codex [data-testid="assistant-message"] :not(pre) > code,
body.agy-theme-codex [data-agy-markdown] code:not(pre code) {
  background:rgba(255,255,255,0.10) !important;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,0.08) !important;
  color:inherit !important;
  border-radius:5px !important;
  padding:1px 5px !important;
  font-size:0.875em !important;
  font-weight:500 !important;
  font-family:var(--font-mono) !important;
}
body.agy-theme-codex[data-codex-preset="light"] [data-testid="planner-response-text"] :not(pre) > code,
body.agy-theme-codex[data-codex-preset="light"] [data-agy-markdown] code:not(pre code) {
  background:rgba(0,0,0,0.04) !important;
  box-shadow:inset 0 0 0 1px rgba(0,0,0,0.08) !important;
}
/* Official Codex Blockquote (19fe2813241d.css: neutral 4px rounded ::before bar, no blue rail) */
body.agy-theme-codex [data-testid="planner-response-text"] blockquote,
body.agy-theme-codex [data-agy-markdown] blockquote {
  position:relative !important;
  background:transparent !important;
  border:0 !important;
  border-radius:0 !important;
  padding:4px 0 4px 18px !important;
  margin:12px 0 !important;
  color:var(--cx-text-muted,#b4b4b4) !important;
  font-weight:400 !important;
  font-style:normal !important;
}
body.agy-theme-codex [data-testid="planner-response-text"] blockquote::before,
body.agy-theme-codex [data-agy-markdown] blockquote::before {
  content:"" !important;
  position:absolute !important;
  top:2px;
  bottom:2px;
  inset-inline-start:0;
  width:4px;
  border-radius:4px;
  background:rgba(255,255,255,0.20);
}
body.agy-theme-codex[data-codex-preset="light"] [data-testid="planner-response-text"] blockquote::before,
body.agy-theme-codex[data-codex-preset="light"] [data-agy-markdown] blockquote::before {
  background:rgba(0,0,0,0.15);
}
body.agy-theme-codex [data-testid="planner-response-text"] blockquote p:first-child,
body.agy-theme-codex [data-agy-markdown] blockquote p:first-child {
  margin-top:0 !important;
}
body.agy-theme-codex [data-testid="planner-response-text"] blockquote p:last-child,
body.agy-theme-codex [data-agy-markdown] blockquote p:last-child {
  margin-bottom:0 !important;
}
/* Official Codex Tables (borderless outer frame, subtle bottom hairline dividers) */
body.agy-theme-codex [data-testid="planner-response-text"] table,
body.agy-theme-codex [data-agy-markdown] table {
  border-collapse:separate !important;
  border-spacing:0 !important;
  border:0 !important;
  width:100% !important;
  margin:16px 0 !important;
  font-size:0.875em !important;
  line-height:1.65 !important;
  background:transparent !important;
}
body.agy-theme-codex [data-testid="planner-response-text"] th,
body.agy-theme-codex [data-agy-markdown] th {
  border:0 !important;
  border-bottom:1px solid var(--cx-card-border,rgba(255,255,255,0.16)) !important;
  padding:8px 10px !important;
  text-align:start !important;
  font-weight:600 !important;
  color:var(--cx-text) !important;
  background:transparent !important;
}
body.agy-theme-codex [data-testid="planner-response-text"] td,
body.agy-theme-codex [data-agy-markdown] td {
  border:0 !important;
  border-bottom:1px solid var(--cx-border,rgba(255,255,255,0.08)) !important;
  padding:9px 10px !important;
  background:transparent !important;
}
body.agy-theme-codex [data-testid="planner-response-text"] tbody tr:last-child td,
body.agy-theme-codex [data-agy-markdown] tbody tr:last-child td {
  border-bottom:0 !important;
}
/* Official Codex Citations & File Pills (filePill-w54qyB / badge-ShKopz) */
body.agy-theme-codex [data-testid="planner-response-text"] a,
body.agy-theme-codex [data-agy-markdown] a {
  color:#85b4fe !important;
  text-decoration:none !important;
  border-radius:6px;
  transition:color 120ms ease, background-color 120ms ease;
}
body.agy-theme-codex [data-testid="planner-response-text"] a:hover,
body.agy-theme-codex [data-agy-markdown] a:hover {
  text-decoration:underline !important;
  text-underline-offset:2px;
}
body.agy-theme-codex [data-testid="planner-response-text"] a[href^="file:"],
body.agy-theme-codex [data-agy-markdown] a[href^="file:"],
body.agy-theme-codex [data-testid="planner-response-text"] a:has(> code) {
  display:inline-flex;
  align-items:center;
  gap:4px;
  padding:1px 7px;
  border-radius:10px;
  background:#212121 !important;
  color:var(--cx-text-muted,#cdcdcd) !important;
  font-size:0.875em;
  text-decoration:none !important;
}
body.agy-theme-codex [data-testid="planner-response-text"] a[href^="file:"]:hover,
body.agy-theme-codex [data-agy-markdown] a[href^="file:"]:hover,
body.agy-theme-codex [data-testid="planner-response-text"] a:has(> code):hover {
  background:#303030 !important;
  color:var(--cx-text,#ffffff) !important;
  text-decoration:none !important;
}
body.agy-theme-codex[data-codex-preset="light"] [data-testid="planner-response-text"] a[href^="file:"],
body.agy-theme-codex[data-codex-preset="light"] [data-agy-markdown] a[href^="file:"],
body.agy-theme-codex[data-codex-preset="light"] [data-testid="planner-response-text"] a:has(> code) {
  background:#f4f4f4 !important;
  color:#5d5d5d !important;
}
body.agy-theme-codex[data-codex-preset="light"] [data-testid="planner-response-text"] a[href^="file:"]:hover,
body.agy-theme-codex[data-codex-preset="light"] [data-agy-markdown] a[href^="file:"]:hover {
  background:#e8e8e8 !important;
  color:#0d0d0d !important;
}
body.agy-theme-codex [data-testid="planner-response-text"] a:has(> code) > code {
  background:transparent !important;
  box-shadow:none !important;
  padding:0 !important;
  font-size:inherit !important;
}
/* Official Codex Command & Tool Step Rows (commandRow-hLcPKd / steps-SF26rj) */
body.agy-theme-codex [data-testid="worked-for-collapsible"],
body.agy-theme-codex [data-testid="tool-group-collapsible"] {
  background:transparent !important;
  color:var(--cx-text-muted) !important;
  box-shadow:none !important;
  border-color:var(--cx-border,rgba(255,255,255,0.07)) !important;
}
body.agy-theme-codex [data-testid="worked-for-collapsible"] {
  display:flex !important;
  border-bottom:1px solid var(--cx-border) !important;
  padding:8px 0 !important;
}
body.agy-theme-codex [data-testid="tool-group-collapsible"] pre,
body.agy-theme-codex [data-agy-transcript="tool"] pre {
  background:var(--cx-bg-code,#181818) !important;
  border:1px solid var(--cx-border,rgba(255,255,255,0.08)) !important;
  border-radius:12px !important;
  padding:10px 12px !important;
  font-family:var(--font-mono) !important;
  font-size:12.5px !important;
  line-height:1.5 !important;
}
body.agy-theme-codex [data-testid="diff-line-count"] > span:first-child { color:#17bb71 !important; }
body.agy-theme-codex [data-testid="diff-line-count"] > span:nth-child(2) { color:#f87171 !important; }

body.agy-theme-codex .agy-claude-popover {
  background:var(--cx-bg-popover,#1c1c1c) !important;
  border:1px solid var(--cx-card-border) !important;
  border-radius:16px !important; padding:10px !important; color:var(--cx-text) !important;
  box-shadow:0 12px 32px rgba(0,0,0,0.48) !important;
}
body.agy-theme-codex .agy-model-opt:hover { background:var(--cx-bg-elevated) !important; }
body.agy-theme-codex .agy-model-opt-check svg { color:var(--cx-accent) !important; }
body.agy-theme-codex .agy-effort-header strong { color:var(--cx-accent,#0285ff) !important; font-weight:600; }
body.agy-theme-codex .agy-effort-rail {
  height:24px !important; border-radius:16px !important;
  background:linear-gradient(90deg, var(--cx-accent,#0285ff) 0%, var(--cx-accent,#0285ff) var(--agy-effort-position,50%), var(--cx-bg-elevated) var(--agy-effort-position,50%)) !important;
}
body.agy-theme-codex .agy-effort-range { height:24px !important; background:transparent !important; }
body.agy-theme-codex .agy-effort-range::-webkit-slider-thumb {
  width:24px !important; height:24px !important; border-radius:50% !important;
  background:#ffffff !important; box-shadow:0 1px 4px rgba(0,0,0,0.45) !important;
}

#agy-codex-profile-menu {
  position:fixed; left:58px; bottom:12px; z-index:10055; width:284px;
  background:var(--cx-bg-popover,#1c1c1c); border:1px solid var(--cx-card-border);
  border-radius:14px; box-shadow:0 16px 40px rgba(0,0,0,0.55); padding:8px; color:var(--cx-text,#ededed);
}
body.agy-theme-codex #agy-codex-profile-menu .agy-ctx-item { color:var(--cx-text); }
.agy-cx-preset-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; padding:6px 4px; }
.agy-cx-preset-chip {
  padding:5px 4px; border-radius:7px; border:1px solid var(--cx-border); background:var(--cx-bg-elevated);
  color:var(--cx-text-muted); font-size:10.5px; text-align:center; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.agy-cx-preset-chip.active { border-color:var(--cx-accent); color:var(--cx-text); font-weight:600; }

/* Hide Native Conflicting Chrome */
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-testid="sidebar-toggle"],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-testid="history-button"],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-testid="automations-button"],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] a[href="/customizations"],
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] [data-testid="settings-button"],
body.agy-theme-codex button[data-testid="project-selector-trigger"],
body.agy-theme-codex button[data-testid="permissions-selector-trigger"],
body.agy-theme-codex button[data-testid="model-selector-trigger"],
body.agy-theme-codex button[data-testid="toggle-maximize-pane"],
body.agy-theme-codex button[data-testid="toggle-overview-panel"],
body.agy-theme-codex button[data-testid="toggle-aux-sidebar"],
body.agy-theme-codex [data-testid="pane-titlebar-toolbar"],
body.agy-theme-codex [data-testid="home-greeting"],
body.agy-theme-codex [data-agy-chat-titlebar-slot],
body.agy-theme-codex #agy-project-environment-btn,
body.agy-theme-codex [data-agy-row-volatile] {
  display:none !important;
}
body.agy-theme-codex #agy-settings-modal,
body.agy-theme-codex .agy-settings-panel {
  background:var(--cx-bg-surface) !important; color:var(--cx-text) !important; border-color:var(--cx-card-border) !important;
}
body.agy-theme-codex [data-testid="project-header"]:not([data-agy-hidden-project="true"]),
body.agy-theme-codex [data-testid="conversation-row-sidebar"]:not([data-agy-hidden-project="true"]) {
  display:flex !important; visibility:visible !important; opacity:1 !important;
}
body.agy-theme-codex [data-testid="virtuoso-item-list"] {
  visibility:visible !important; opacity:1 !important;
}


/* ─── Official OpenAI Codex Desktop v26.1120.6357.0 Refinements ───────── */
html:is(.light, [data-theme="light"]) body.agy-theme-codex[data-codex-preset="default"],
body.agy-theme-codex[data-theme="light"][data-codex-preset="default"] {
  --cx-bg-under:#f3f3f3;
  --cx-bg-main:#ffffff; --cx-bg-rail:#f9f9f9; --cx-bg-sidebar:#f9f9f9;
  --cx-bg-surface:#f3f3f3; --cx-bg-drawer:#f3f3f3; --cx-bg-code:#f7f7f8; --cx-bg-popover:#ffffff;
  --cx-bg-elevated:rgba(13,13,13,0.07); --cx-border:rgba(13,13,13,0.08);
  --cx-card-border:rgba(13,13,13,0.14); --cx-text:#0d0d0d; --cx-text-muted:#5d5d5d;
  --cx-text-dim:#8f8f8f; --cx-accent:#0285ff; --cx-accent-2:#10a37f;
}
body.agy-theme-codex.agy-cx-sidebar-collapsed [role="navigation"][aria-label="Sidebar"],
body.agy-theme-codex.agy-cx-sidebar-collapsed #root > div:has(> [role="navigation"][aria-label="Sidebar"]):not(:has(main)),
body.agy-theme-codex.agy-cx-sidebar-collapsed div:has(> [role="navigation"][aria-label="Sidebar"]):not(#root):not(:has(main)) {
  width: 0 !important;
  min-width: 0 !important;
  max-width: 0 !important;
  flex: 0 0 0px !important;
  flex-basis: 0px !important;
  padding: 0 !important;
  margin: 0 !important;
  overflow: hidden !important;
  border: none !important;
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
body.agy-theme-codex.agy-cx-sidebar-collapsed main {
  flex: 1 1 0% !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
body.agy-theme-codex > #root > div {
  min-width: 0 !important;
}
body.agy-theme-codex {
  font-family: var(--font-sans) !important;
  background-color: var(--cx-bg-sidebar, var(--color-token-side-bar-background)) !important;
  color: var(--cx-text, var(--color-token-text-primary)) !important;
}
body.agy-theme-codex main {
  background-color: var(--cx-bg-main, var(--color-token-bg-primary)) !important;
  border-top-left-radius: 14px !important;
  border-top: 1px solid var(--cx-border, rgba(255, 255, 255, 0.04)) !important;
  border-left: 1px solid var(--cx-border, rgba(255, 255, 255, 0.04)) !important;
  overflow-x: hidden !important;
  overflow-y: auto !important;
  flex: 1 1 0% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  box-sizing: border-box !important;
}
body.agy-theme-codex #agy-codex-topbar,
body.agy-theme-codex #agy-codex-nav-rail,
body.agy-theme-codex div[role="navigation"][aria-label="Sidebar"],
body.agy-theme-codex #root > div[role="navigation"][aria-label="Sidebar"] {
  background-color: var(--cx-bg-sidebar, var(--color-token-side-bar-background)) !important;
  background: var(--cx-bg-sidebar, var(--color-token-side-bar-background)) !important;
}
body.agy-theme-codex #agy-codex-nav-rail {
  background-color: var(--cx-bg-rail, var(--cx-bg-sidebar, var(--color-token-side-bar-background))) !important;
  background: var(--cx-bg-rail, var(--cx-bg-sidebar, var(--color-token-side-bar-background))) !important;
  border-right: 1px solid var(--cx-border, rgba(255, 255, 255, 0.06)) !important;
}
body.agy-theme-codex .agy-cx-brand-left {
  font-size: 16.5px !important;
  font-weight: 600 !important;
  color: var(--cx-text, #f5f5f5) !important;
}
body.agy-theme-codex [data-testid="new-conversation-button"] {
  color: var(--cx-text, #ececec) !important;
  font-size: 13.5px !important;
  font-weight: 400 !important;
}
body.agy-theme-codex [data-testid="project-header"] span.truncate,
body.agy-theme-codex [data-testid="conversation-row-sidebar"] {
  color: var(--cx-text, #e5e5e5) !important;
  font-size: 13.5px !important;
  font-weight: 400 !important;
}
body.agy-theme-codex .agy-cx-sidebar-section-label {
  color: var(--cx-text-muted, #8e8e8e) !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  padding: 12px 8px 4px !important;
}
body.agy-theme-codex #agy-cx-mode-switcher {
  background: var(--cx-bg-drawer, var(--cx-bg-surface, #212121)) !important;
  border: 1px solid var(--cx-border, var(--color-token-border-light)) !important;
  border-radius: 999px !important;
  padding: 3px !important;
  height: 38px !important;
  box-sizing: border-box !important;
}
body.agy-theme-codex .agy-cx-mode-btn {
  height: 30px !important;
  min-width: 108px !important;
  border-radius: 999px !important;
  padding: 0 26px !important;
  font-size: 13.5px !important;
  font-weight: 500 !important;
  color: var(--cx-text-muted, #e5e5e5) !important;
}
body.agy-theme-codex .agy-cx-mode-btn.active {
  background: var(--cx-bg-main, var(--app-color-background-control-opaque, #262626)) !important;
  border: 1px solid var(--cx-card-border, var(--color-token-border-default)) !important;
  color: var(--cx-text, #ffffff) !important;
  box-shadow: var(--shadow-md) !important;
}
body.agy-theme-codex #agy-codex-welcome {
  padding: 0 16px 22px !important;
}
body.agy-theme-codex #agy-codex-welcome h2 {
  font-family: var(--font-sans) !important;
  font-size: 31px !important;
  font-weight: 400 !important;
  letter-spacing: -0.02em !important;
  color: var(--cx-text, #f5f5f5) !important;
}
body.agy-theme-codex [data-testid="conversation-row-sidebar"],
body.agy-theme-codex [data-testid="project-header"] {
  border-radius: var(--radius-token-row) !important;
}
body.agy-theme-codex .agy-cx-proj-icon {
  color: var(--cx-text-muted, var(--color-token-text-secondary)) !important;
}
body.agy-theme-codex [data-testid="project-header"]:has(.agy-project-badge) .agy-cx-proj-icon {
  display: none !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] {
  width: 100% !important;
  max-width: min(680px, 100%) !important;
  min-width: 0 !important;
  min-height: 58px !important;
  margin: 0 auto !important;
  padding: 16px 18px 8px !important;
  background: var(--cx-bg-surface, var(--color-token-bg-elevated)) !important;
  border: 1px solid var(--cx-card-border, rgba(255, 255, 255, 0.05)) !important;
  border-bottom: none !important;
  border-radius: 24px 24px 0 0 !important;
  box-shadow: none !important;
  box-sizing: border-box !important;
}
body.agy-theme-codex #agy-codex-composer-footer {
  width: 100% !important;
  max-width: min(680px, 100%) !important;
  min-width: 0 !important;
  margin: 0 auto !important;
  height: auto !important;
  min-height: 44px !important;
  background: var(--cx-bg-surface, var(--color-token-bg-elevated)) !important;
  border: 1px solid var(--cx-card-border, rgba(255, 255, 255, 0.05)) !important;
  border-top: none !important;
  border-radius: 0 0 24px 24px !important;
  padding: 4px 14px 10px !important;
  box-shadow: none !important;
  box-sizing: border-box !important;
}
/* Only the wrappers around the editor itself: attachment chips, image previews and mentions keep their own surface. */
body.agy-theme-codex [data-testid="agent-input-box"],
body.agy-theme-codex [data-testid="agent-input-box"]:focus,
body.agy-theme-codex [data-testid="agent-input-box"]:focus-within,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"],
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"]:focus,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"]:focus-visible,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"]:focus-within {
  outline: none !important;
  box-shadow: none !important;
  --tw-ring-color: transparent !important;
  --tw-ring-shadow: 0 0 #0000 !important;
  --tw-ring-offset-shadow: 0 0 #0000 !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] div:has(textarea, [contenteditable="true"]):not([role="menu"]):not([role="listbox"]):not([role="dialog"]),
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] div:has(textarea, [contenteditable="true"]):focus-within,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] textarea,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] textarea:focus,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"],
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"]:focus,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] [contenteditable="true"]:focus-visible {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  --tw-ring-color: transparent !important;
  --tw-ring-shadow: 0 0 #0000 !important;
  border-radius: 0 !important;
  color: var(--cx-text, var(--color-token-text-primary)) !important;
}
body.agy-theme-codex #agy-codex-bottom-drawer {
  width: calc(100% - 28px) !important;
  max-width: 652px !important;
  max-height: 64px !important;
  min-height: 40px !important;
  margin: 0 auto !important;
  background: var(--cx-bg-drawer, var(--cx-bg-surface, #212121)) !important;
  border: 1px solid var(--cx-border, var(--color-token-border-light)) !important;
  border-top: none !important;
  border-radius: 0 0 18px 18px !important;
  padding: 10px 18px !important;
  overflow: hidden !important;
  opacity: 1 !important;
  transition: max-height 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease, padding 180ms cubic-bezier(0.22, 1, 0.36, 1) !important;
}
body.agy-theme-codex #agy-codex-bottom-drawer[data-collapsed="true"] {
  max-height: 0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  border-width: 0 !important;
  opacity: 0 !important;
  pointer-events: none !important;
}
body.agy-theme-codex #agy-codex-bottom-drawer .agy-cx-drawer-item,
body.agy-theme-codex #agy-codex-bottom-drawer .agy-project-pill {
  color: var(--cx-text, #e5e5e5) !important;
  font-size: 13px !important;
  font-weight: 400 !important;
}
body.agy-theme-codex .agy-cx-pill {
  height: 28px !important;
  padding: 0 8px !important;
  border-radius: 8px !important;
  border: none !important;
  background: transparent !important;
  color: var(--cx-text-muted, var(--color-token-text-secondary)) !important;
  font-size: 13px !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
}
body.agy-theme-codex .agy-cx-pill:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.06)) !important;
  color: var(--cx-text, var(--color-token-text-primary)) !important;
}
body.agy-theme-codex #agy-pill-permissions {
  font-weight: 500 !important;
}
body.agy-theme-codex #agy-pill-permissions[data-perm="full"] {
  color: #fb6a22 !important;
}
body.agy-theme-codex[data-codex-preset="light"] #agy-pill-permissions[data-perm="full"] {
  color: #e25507 !important;
}
body.agy-theme-codex #agy-pill-permissions:not([data-perm="full"]) {
  color: var(--cx-text-muted, var(--color-token-text-secondary)) !important;
}
body.agy-theme-codex #agy-pill-model {
  color: var(--cx-text, var(--color-token-text-primary)) !important;
  font-weight: 500 !important;
}
body.agy-theme-codex #agy-pill-effort {
  color: var(--cx-text-muted, var(--color-token-text-secondary)) !important;
}
/* User bubble styling is unified above under Transcript & Popovers */
body.agy-theme-codex #agy-codex-activity .codex-sprite-icon {
  color: var(--cx-text-muted, var(--color-token-text-secondary)) !important;
}
body.agy-theme-codex #agy-codex-profile-menu {
  background: var(--cx-bg-popover, var(--gray-150)) !important;
  border: 1px solid var(--cx-card-border, var(--color-token-border-heavy)) !important;
  border-radius: var(--radius-2xl) !important;
  box-shadow: var(--shadow-xl-spread) !important;
  color: var(--cx-text, var(--color-token-text-primary)) !important;
  animation: codex-motion-fade-in var(--transition-duration-basic) var(--ease-enter-snappy) both;
  transform-origin: bottom left;
}

/* ─── Official OpenAI Codex Micro-Animations (v26.1120) ───────────────── */
@keyframes codex-motion-fade-in {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes codex-loading-shimmer {
  0% { background-position: 150% 0; }
  100% { background-position: -50% 0; }
}
@keyframes codex-token-pulsing-dot {
  0%, 100% { opacity: 0.45; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.1); }
}
body.agy-theme-codex [data-testid="conversation-row-sidebar"][data-active="true"] [data-agy-row-status] {
  animation: codex-token-pulsing-dot 1.6s ease-in-out infinite;
}
body.agy-theme-codex .agy-project-badge {
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-right: 4px;
}
body.agy-theme-codex .agy-project-badge svg {
  width: 16px !important;
  height: 16px !important;
  display: block;
}
body.agy-theme-codex .agy-cx-rail-btn,
body.agy-theme-codex .agy-cx-icon-btn,
body.agy-theme-codex .agy-cx-mode-btn,
body.agy-theme-codex .agy-cx-pill,
body.agy-theme-codex .agy-cx-drawer-item,
body.agy-theme-codex [data-testid="conversation-row-sidebar"],
body.agy-theme-codex [data-testid="project-header"] {
  transition: background-color var(--transition-duration-basic) var(--ease-enter-snappy), color var(--transition-duration-basic) var(--ease-enter-snappy), border-color var(--transition-duration-basic) var(--ease-enter-snappy), transform 120ms var(--ease-spring-snappy) !important;
}
body.agy-theme-codex .agy-cx-rail-btn:active,
body.agy-theme-codex .agy-cx-mode-btn:active,
body.agy-theme-codex .agy-cx-pill:active,
body.agy-theme-codex .agy-cx-drawer-item:active {
  transform: scale(0.97) !important;
}
body.agy-theme-codex .agy-cx-send-btn {
  transition: background-color var(--transition-duration-basic) var(--ease-enter-snappy), opacity var(--transition-duration-basic) var(--ease-enter-snappy), transform var(--transition-duration-moderate) var(--ease-spring-snappy) !important;
}
body.agy-theme-codex .agy-cx-send-btn:active {
  transform: scale(0.92) !important;
}
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"] {
  transition: border-color var(--transition-duration-basic) var(--ease-enter-snappy), box-shadow var(--transition-duration-basic) var(--ease-enter-snappy) !important;
}
/* Never show a blue focus ring or blue border when clicking inside the Codex composer */
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"]:focus-within,
body.agy-theme-codex div[id="antigravity.agentSidePanelInputBox"]:focus {
  border-color: var(--cx-card-border, rgba(255, 255, 255, 0.08)) !important;
  outline: none !important;
  box-shadow: none !important;
  --tw-ring-color: transparent !important;
  --tw-ring-shadow: 0 0 #0000 !important;
}
body.agy-theme-codex #agy-codex-activity span.codex-activity-text {
  background: linear-gradient(90deg, var(--cx-text-dim, var(--color-token-text-tertiary)) 25%, var(--cx-text, var(--color-token-text-primary)) 50%, var(--cx-text-dim, var(--color-token-text-tertiary)) 75%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: codex-loading-shimmer 2s linear infinite;
}
/* Codex does not show an inline context window pill in the composer footer (Photo 13) */
body.agy-theme-codex #agy-pill-context {
  display: none !important;
}
/* Codex New Chat Attached Top Bar ("Этот компьютер" + "Выбрать проект", Photo 14) */
#agy-codex-newchat-bar {
  width: calc(100% - 28px);
  max-width: 652px;
  margin: 0 auto -6px;
  padding: 9px 16px 13px;
  background: var(--cx-bg-drawer, var(--color-token-bg-secondary, #212121));
  border: 1px solid var(--cx-border, rgba(255, 255, 255, 0.06));
  border-bottom: none;
  border-radius: 16px 16px 0 0;
  display: flex;
  align-items: center;
  gap: 18px;
  position: relative;
  z-index: 1;
  box-sizing: border-box;
}
body.agy-theme-codex[data-codex-preset="light"] #agy-codex-newchat-bar {
  background: #f0f0f0;
  border-color: rgba(13, 13, 13, 0.08);
}
.agy-cx-nc-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: none;
  background: transparent;
  padding: 2px 6px;
  border-radius: 7px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--cx-text, #f3f3f3);
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}
.agy-cx-nc-item[data-muted="true"] {
  color: var(--cx-text-muted, #9b9b9b);
  font-weight: 400;
}
.agy-cx-nc-item:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.07));
  color: var(--cx-text, #ffffff);
}
.agy-cx-nc-item svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  opacity: 0.82;
}
/* Codex Brand UI Switcher Menu ("Codex ▾" -> Antigravity / Codex / Claude / ZCode) */
#agy-cx-ui-switcher-menu {
  position: fixed;
  z-index: 10065;
  width: 224px;
  background: var(--cx-bg-popover, #1f1f1f);
  border: 1px solid var(--cx-card-border, rgba(255, 255, 255, 0.12));
  border-radius: 14px;
  padding: 6px;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.52);
  color: var(--cx-text, #f3f3f3);
  font-family: 'OpenAISans', system-ui, -apple-system, sans-serif;
  box-sizing: border-box;
  animation: codex-motion-fade-in 130ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
body.agy-theme-codex[data-codex-preset="light"] #agy-cx-ui-switcher-menu {
  background: #ffffff;
  border-color: rgba(13, 13, 13, 0.12);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.14);
}
.agy-cx-ui-sw-hdr {
  padding: 5px 10px 4px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--cx-text-dim, #8f8f8f);
}
.agy-cx-ui-sw-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: var(--cx-text, #f3f3f3);
  font-size: 13px;
  font-weight: 450;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  transition: background-color 120ms ease;
}
.agy-cx-ui-sw-item:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.08));
}
.agy-cx-ui-sw-item[data-active="true"] {
  font-weight: 600;
}
.agy-cx-ui-sw-sep {
  height: 1px;
  margin: 5px 4px;
  background: var(--cx-border, rgba(255, 255, 255, 0.08));
}
.agy-cx-dd-divider {
  height: 1px;
  margin: 6px 4px;
  background: var(--cx-border, rgba(255, 255, 255, 0.08));
}
.agy-cx-dd-check {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  color: var(--cx-text, #f3f3f3);
}
.agy-cx-dd-check svg { width: 15px; height: 15px; }
body.agy-theme-codex #agy-codex-activity .codex-activity-timer {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  color: var(--cx-text-dim, var(--color-token-text-tertiary));
  background: none !important;
  -webkit-text-fill-color: var(--cx-text-dim, var(--color-token-text-tertiary)) !important;
  animation: none !important;
  margin-left: 4px;
}
body.agy-theme-codex #agy-cx-top-diff .agy-cx-diff-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}
body.agy-theme-codex #agy-cx-top-diff .agy-cx-diff-add { color: #34d399; }
body.agy-theme-codex #agy-cx-top-diff .agy-cx-diff-del { color: #f87171; }

/* Codex 26.1123 interactive blossom logo + selection + inline code pills + permissions popover */
body.agy-theme-codex ::selection {
  background-color: rgba(2, 133, 255, 0.28) !important;
  color: inherit !important;
}
/* Inline code styles are unified in the Codex Markdown block above */
body.agy-theme-codex #agy-codex-welcome {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  gap: 26px !important;
  margin-top: -38px !important;
  margin-bottom: max(0px, calc(50dvh - 178px)) !important;
  padding: 0 16px 34px !important;
  text-align: center !important;
}
body.agy-theme-codex #agy-codex-welcome h2 {
  max-width: min(760px, 92vw);
  font: 500 clamp(22px, 3.2vw, 28px)/1.25 'Inter','Segoe UI',sans-serif !important;
  letter-spacing: -0.018em !important;
  color: color-mix(in srgb,var(--cx-text,#eee) 89%, transparent) !important;
  text-wrap: balance;
}
body.agy-theme-codex #agy-cx-blossom-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  padding: 0;
  border: none;
  border-radius: 16px;
  background: transparent;
  color: var(--cx-text, #fcfcfc);
  opacity: 0.32;
  cursor: pointer;
  user-select: none;
  transform-origin: center center;
  transition: opacity 160ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform, opacity;
}
body.agy-theme-codex #agy-cx-blossom-btn svg {
  width: 56px;
  height: 56px;
  display: block;
  overflow: visible;
}
body.agy-theme-codex #agy-cx-blossom-btn:hover,
body.agy-theme-codex #agy-cx-blossom-btn:focus-visible {
  opacity: 0.48;
  outline: none;
}
body.agy-theme-codex #agy-cx-blossom-btn .agy-cx-logo-ring {
  transform-origin: 358px 358px;
  will-change: transform;
}
body.agy-theme-codex #agy-cx-blossom-btn .agy-cx-logo-chevron {
  transform-origin: 290px 359.5px;
}
body.agy-theme-codex #agy-cx-blossom-btn .agy-cx-logo-cursor {
  transform-origin: 403.4px 408.7px;
}
body.agy-theme-codex #agy-cx-blossom-btn.is-anim-hello .agy-cx-logo-ring {
  animation: agy-cx-hello-ring 2.6s cubic-bezier(0.29, 0.83, 0.25, 1) 1;
}
body.agy-theme-codex #agy-cx-blossom-btn.is-anim-hello .agy-cx-logo-cursor {
  animation: agy-cx-hello-cursor 2.6s linear 1;
}
body.agy-theme-codex #agy-cx-blossom-btn.is-anim-hello .agy-cx-logo-chevron {
  animation: agy-cx-hello-chevron 2.6s ease-in-out 1;
}
body.agy-theme-codex #agy-cx-blossom-btn.is-anim-loader .agy-cx-logo-ring {
  animation: agy-cx-loader-ring 2.4s cubic-bezier(0.75, 0, 0.25, 1) 1;
}
body.agy-theme-codex #agy-cx-blossom-btn.is-pop {
  animation: agy-cx-blossom-pop 550ms cubic-bezier(0.22, 1.22, 0.36, 1);
}
@keyframes agy-cx-hello-ring {
  0% { transform: rotate(0deg); }
  22% { transform: rotate(-92deg); }
  46% { transform: rotate(-182deg); }
  70% { transform: rotate(-272deg); }
  94%, 100% { transform: rotate(-360deg); }
}
@keyframes agy-cx-hello-cursor {
  0%, 24% { opacity: 1; }
  30% { opacity: 0.08; }
  38% { opacity: 1; }
  46% { opacity: 0.08; }
  54% { opacity: 1; }
  62% { opacity: 0.08; }
  70%, 100% { opacity: 1; }
}
@keyframes agy-cx-hello-chevron {
  0%, 20%, 74%, 100% { transform: translateX(0) scale(1); }
  38% { transform: translateX(8px) scale(1.06, 0.92); }
  56% { transform: translateX(4px) scale(1.03); }
}
@keyframes agy-cx-loader-ring {
  0% { transform: rotate(0deg); }
  50% { transform: rotate(-180deg); }
  100% { transform: rotate(-360deg); }
}
@keyframes agy-cx-blossom-pop {
  0% { transform: scale(1) rotate(0deg); }
  32% { transform: scale(1.18) rotate(-180deg); }
  100% { transform: scale(1) rotate(-360deg); }
}
body.agy-theme-codex #agy-cx-hero-project-btn {
  appearance: none;
  background: transparent;
  border: 0;
  padding: 0;
  margin: 0;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  line-height: inherit;
  display: inline;
  max-width: 100%;
  vertical-align: baseline;
  white-space: normal;
  word-break: break-word;
  cursor: pointer;
  text-decoration-line: underline;
  text-decoration-style: dotted;
  text-decoration-thickness: 1px;
  text-underline-offset: 5px;
  text-decoration-color: rgba(255, 255, 255, 0.42);
  transition: color 140ms ease, text-decoration-color 140ms ease;
}
body.agy-theme-codex #agy-cx-hero-project-btn:hover,
body.agy-theme-codex #agy-cx-hero-project-btn:focus-visible {
  color: var(--cx-text-muted, rgba(255, 255, 255, 0.72));
  text-decoration-color: currentColor;
  outline: none;
}
body.agy-theme-codex[data-codex-preset="light"] #agy-cx-hero-project-btn {
  text-decoration-color: rgba(0, 0, 0, 0.36);
}
@media (prefers-reduced-motion: reduce) {
  body.agy-theme-codex #agy-cx-blossom-btn,
  body.agy-theme-codex #agy-cx-blossom-btn.is-pop,
  body.agy-theme-codex #agy-cx-blossom-btn .agy-cx-logo-ring,
  body.agy-theme-codex #agy-cx-blossom-btn .agy-cx-logo-cursor,
  body.agy-theme-codex #agy-cx-blossom-btn .agy-cx-logo-chevron {
    animation: none !important;
    transition: opacity 120ms ease !important;
  }
}

/* Official OpenAI Codex Desktop v26.1209 Permissions Popover (Photo 1) */
body.agy-theme-codex[data-agy-perm-dispatching="true"] [data-agy-permissions-menu],
body.agy-theme-codex[data-agy-perm-dispatching="true"] [role="menu"]:has([data-testid^="permissions-preset-option-"]) {
  opacity: 0 !important;
  pointer-events: none !important;
  visibility: hidden !important;
}
#agy-codex-permissions-popover {
  position: fixed !important;
  z-index: 9600 !important;
  width: min(600px, calc(100vw - 24px)) !important;
  background: var(--cx-bg-popover, #1f1f1f) !important;
  border: 1px solid var(--cx-card-border, rgba(255, 255, 255, 0.11)) !important;
  border-radius: 16px !important;
  padding: 8px 6px 6px !important;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(255, 255, 255, 0.03) inset !important;
  color: var(--cx-text, #f3f3f3) !important;
  font-family: 'OpenAISans', system-ui, -apple-system, sans-serif !important;
  box-sizing: border-box !important;
  animation: codex-motion-fade-in 140ms var(--ease-enter-snappy, cubic-bezier(0.22, 1, 0.36, 1)) both;
  transform-origin: bottom left;
}
body.agy-theme-codex[data-codex-preset="light"] #agy-codex-permissions-popover {
  background: #ffffff !important;
  border-color: rgba(13, 13, 13, 0.12) !important;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.14) !important;
}
.agy-cx-perm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 2px 8px 6px;
}
.agy-cx-perm-title {
  font-size: 12px;
  font-weight: 400;
  color: var(--cx-text-muted, #9b9b9b);
  line-height: 1.3;
}
.agy-cx-perm-learn {
  appearance: none;
  border: none;
  background: transparent;
  padding: 0;
  margin: 0;
  font-family: inherit;
  font-size: 12px;
  font-weight: 400;
  color: var(--cx-text-muted, #9b9b9b);
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
  flex-shrink: 0;
}
.agy-cx-perm-learn:hover {
  color: var(--cx-text, #ffffff);
}
.agy-cx-perm-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.agy-cx-perm-opt {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 7px 8px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--cx-text, #f3f3f3);
  text-align: left;
  cursor: pointer;
  box-sizing: border-box;
  font-family: inherit;
  transition: background-color 120ms ease;
}
.agy-cx-perm-opt:hover,
.agy-cx-perm-opt:focus-visible {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.06));
  outline: none;
}
.agy-cx-perm-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: var(--cx-text-muted, #cfcfcf);
}
.agy-cx-perm-icon svg {
  width: 15px;
  height: 15px;
  display: block;
}
.agy-cx-perm-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
.agy-cx-perm-name {
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.25;
  color: var(--cx-text, #f5f5f5);
}
.agy-cx-perm-desc {
  font-size: 11.5px;
  font-weight: 400;
  line-height: 1.3;
  color: var(--cx-text-muted, #9b9b9b);
}
.agy-cx-perm-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--cx-text, #f5f5f5);
}
.agy-cx-perm-check svg {
  width: 14px;
  height: 14px;
}
/* Official Codex Warning Orange (--orange-500 / --orange-400) for Full access / Turbo */
.agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-icon,
.agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-name,
.agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-desc,
.agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-check {
  color: #e25507 !important;
}
body.agy-theme-codex:not([data-codex-preset="light"]) .agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-icon,
body.agy-theme-codex:not([data-codex-preset="light"]) .agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-name,
body.agy-theme-codex:not([data-codex-preset="light"]) .agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-check {
  color: #fb6a22 !important;
}
body.agy-theme-codex:not([data-codex-preset="light"]) .agy-cx-perm-opt[data-tone="warning"] .agy-cx-perm-desc {
  color: #e25507 !important;
}
/* Fallback positioning if native permissions menu opens outside Codex */
body.agy-theme-codex [data-agy-permissions-menu] {
  position: fixed !important;
  left: var(--agy-mode-left) !important;
  bottom: var(--agy-mode-bottom) !important;
  top: auto !important;
  transform: none !important;
  z-index: 9500 !important;
}
/* Status alert (retrying / unavailable) must stand out cleanly, never masked */
body.agy-theme-codex #agy-codex-activity[data-status-alert="true"] .codex-activity-text {
  background: none !important;
  -webkit-text-fill-color: #f59e0b !important;
  color: #f59e0b !important;
  animation: none !important;
}
/* Orchestrator / Swarm safe rendering in Codex UI */
body.agy-theme-codex main:has([data-aux-pane-open="true"]),
body.agy-theme-codex main:has([data-testid*="orchestrat" i]),
body.agy-theme-codex main:has([data-testid*="swarm" i]) {
  overflow: auto !important;
}
body.agy-theme-codex :is([data-aux-pane-open="true"], [data-testid*="orchestrat" i], [data-testid*="swarm" i]) [data-testid="pane-titlebar-toolbar"] {
  display: flex !important;
}
body.agy-theme-codex :is([data-aux-pane-open="true"], [data-testid*="orchestrat" i], [data-testid*="swarm" i]) :is(svg, canvas) {
  overflow: visible;
}
body.agy-theme-codex #agy-pill-effort[hidden] {
  display: none !important;
}
@media (prefers-reduced-motion: reduce) {
  body.agy-theme-codex *,
  body.agy-theme-codex *::before,
  body.agy-theme-codex *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}

`;

export const CODEX_DESKTOP_CSS = [
  CODEX_FONTS_CSS,
  CODEX_TOKENS_CSS,
  CODEX_LAYOUT_CSS,
  CODEX_POWER_SLIDER_CSS,
  CODEX_RAIL_WIDGETS_CSS,
  CODEX_SPRITES_CSS,
  `
body.agy-theme-codex.agy-cx-empty-chat :is([data-testid="agent-input-box"],div[id="antigravity.agentSidePanelInputBox"],#agy-codex-composer-footer) {
  max-width:min(736px,100%)!important;
}
body.agy-theme-codex #agy-codex-newchat-bar {
  max-width:710px; width:calc(100% - 26px); padding:10px 10px 15px; border:0;
  background:color-mix(in srgb,var(--cx-bg-surface,#29292b) 60%,var(--cx-bg-main,#101011));
}
body.agy-theme-codex.agy-cx-empty-chat :is(#agy-codex-newchat-bar,#agy-codex-composer-footer) button,
body.agy-theme-codex.agy-cx-empty-chat :is(#agy-codex-newchat-bar,#agy-codex-composer-footer) button span {
  font:400 13px/20px 'Inter','Segoe UI',sans-serif!important;
}
body.agy-theme-codex.agy-cx-empty-chat div[id="antigravity.agentSidePanelInputBox"] {padding:13px 12px 8px!important}
body.agy-theme-codex.agy-cx-empty-chat div[id="antigravity.agentSidePanelInputBox"] :is(textarea,[contenteditable="true"],[contenteditable="true"] p) {font:400 14px/21px 'Inter','Segoe UI',sans-serif!important}
body.agy-theme-codex.agy-cx-empty-chat #agy-codex-composer-footer {padding:4px 8px 8px!important}
body.agy-theme-codex.agy-cx-empty-chat #agy-cx-blossom-btn,body.agy-theme-codex.agy-cx-empty-chat #agy-cx-blossom-btn svg {width:60px;height:60px}
  `,
  `
body.agy-theme-codex #agy-codex-nav-rail {
  position:fixed!important; top:auto; bottom:0; left:0; width:var(--agy-sidebar-edge,240px)!important; height:48px!important;
  padding:0 14px!important; border:none!important; background:var(--cx-bg-sidebar,var(--color-token-side-bar-background))!important; justify-content:center;
}
body.agy-cx-sidebar-collapsed #agy-codex-nav-rail, #agy-codex-nav-rail > .agy-cx-rail-group:first-child {display:none}
#agy-codex-nav-rail > .agy-cx-rail-group:last-child {flex-direction:row; gap:8px}
#agy-codex-nav-rail #agy-cx-rail-profile {order:-1; width:20px; height:20px; flex:none; position:relative; overflow:visible; font-size:10px}
#agy-cx-rail-profile::after {content:attr(data-name); position:absolute; left:28px; top:0; line-height:20px; width:max-content; max-width:calc(var(--agy-sidebar-edge,240px) - 116px); overflow:hidden; white-space:nowrap; text-overflow:ellipsis; color:var(--cx-text-muted); font:500 13px/20px 'Segoe UI',sans-serif}
#agy-codex-nav-rail #agy-cx-usage-btn {margin:0 0 0 auto}
body.agy-theme-codex .agy-cx-model-group, body.agy-theme-codex .agy-cx-model-group button {
 background:transparent!important; border:none!important; box-shadow:none!important; border-radius:0!important; font:400 13px/20px 'Segoe UI',sans-serif!important;
}
body.agy-theme-codex .agy-cx-model-group button {padding:0 1px!important}
body.agy-theme-codex .agy-cx-model-group img,body.agy-theme-codex .agy-cx-model-group svg {display:none!important}
body.agy-theme-codex #agy-claude-effort-popover.agy-cx-power-popover {width:254px!important; box-sizing:border-box}
body.agy-theme-codex [role="navigation"][aria-label="Sidebar"] {padding:6px 10px 48px!important}
body.agy-theme-codex [role="navigation"] :is(a,.agy-cx-sidebar-nav-btn) {font:400 14px/20px 'Segoe UI',sans-serif!important;min-height:30px}
body.agy-theme-codex [role="navigation"] :is(a,.agy-cx-sidebar-nav-btn) span {font-size:inherit!important}
  `,
].join('\n');
