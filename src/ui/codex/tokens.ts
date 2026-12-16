/**
 * Authentic OpenAI Codex Desktop design tokens
 * extracted directly from OpenAI.Codex v26.1120.6357.0
 * (webview/assets/async/4ff0598cbb79.css).
 */
export const CODEX_TOKENS_CSS = `
/* ─── OpenAI Codex Desktop Official Tokens (Dark) ─────────────────────── */
body.agy-theme-codex,
body.agy-codex-plus {
  color-scheme: dark;

  /* Official Codex dark gray ramp (--gray-0 .. --gray-1000) */
  --gray-0: #0d0d0d;
  --gray-25: #101010;
  --gray-50: #131313;
  --gray-75: #161616;
  --gray-100: #181818;
  --gray-150: #1c1c1c;
  --gray-200: #212121;
  --gray-300: #303030;
  --gray-400: #414141;
  --gray-500: #5d5d5d;
  --gray-600: #8f8f8f;
  --gray-700: #afafaf;
  --gray-750: #b9b9b9;
  --gray-800: #cdcdcd;
  --gray-850: #dcdcdc;
  --gray-900: #ededed;
  --gray-950: #f3f3f3;
  --gray-1000: #ffffff;

  /* Official Codex surface & semantic tokens (derived directly from qBrZ engine in OpenAI.Codex 26.1120) */
  --app-color-background-surface-under: #181818;          /* #181818 — topbar, rail, sidebar */
  --app-color-background-surface: #111111;                /* #111111 — main workspace canvas */
  --app-color-background-elevated-primary: #2f2f2f;       /* #2f2f2f — composer card (elevatedPrimaryOpaque) */
  --app-color-background-elevated-primary-opaque: #2f2f2f;
  --app-color-background-drawer: #212121;                 /* #212121 — bottom drawer & toggle track (elevatedSecondaryOpaque) */
  --app-color-background-control-opaque: #262626;         /* #262626 — mode toggle selected (controlBackgroundOpaque) */
  --app-color-text-foreground: #fcfcfc;
  --cx-orange-accent: #f06b24;

  --color-token-side-bar-background: var(--app-color-background-surface-under);
  --color-token-bg-primary: var(--app-color-background-surface);
  --color-token-bg-secondary: var(--app-color-background-drawer);
  --color-token-bg-elevated: var(--app-color-background-elevated-primary-opaque);
  --color-token-foreground: var(--app-color-text-foreground);
  --color-token-text-primary: var(--color-token-foreground);
  --color-token-text-secondary: rgba(252, 252, 252, 0.71);
  --color-token-text-tertiary: rgba(252, 252, 252, 0.50);

  /* Official Codex qBrZ borders (contrast=60 -> light 4.2%, default 8.4%, heavy 15.6%) */
  --color-token-border-light: rgba(252, 252, 252, 0.042);
  --color-token-border-default: rgba(252, 252, 252, 0.084);
  --color-token-border-heavy: rgba(252, 252, 252, 0.156);

  /* Official Codex radii */
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 12px;
  --radius-2xl: 16px;
  --radius-3xl: 20px;
  --radius-4xl: 24px;
  --radius-full: 9999px;
  --radius-token-row: 10px;
  --radius-token-composer-single-line: 22px;
  --radius-suggestion-menu: 20px;

  /* Official Codex shadows */
  --shadow-sm: 0px 1px 2px -1px #00000021;
  --shadow-md: 0px 2px 4px -1px #00000028;
  --shadow-lg: 0px 4px 8px -2px #00000033;
  --shadow-xl: 0px 8px 16px -4px #00000040;
  --shadow-xl-spread: 0px 0px 0px 0.5px var(--color-token-border-heavy), var(--shadow-xl);

  /* Official Codex typography & control scale */
  --font-sans: 'OpenAISans', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --control-size-sm: 28px;
  --control-size-md: 32px;
  --control-size-lg: 36px;

  /* Official Codex motion curves & physics spring (OpenAI.Codex 26.1120) */
  --transition-duration-basic: 0.15s;
  --transition-duration-moderate: 0.2s;
  --transition-duration-relaxed: 0.3s;
  --ease-enter-snappy: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-spring-snappy: linear(0, 0.086, 0.2539, 0.428, 0.5786, 0.698, 0.7879, 0.8534, 0.8998, 0.9323, 0.9546, 0.9697, 0.98, 0.9868, 0.9913, 0.9943, 0.9963, 0.9976, 0.9985, 1);

  /* Back-compat aliases */
  --cx-bg-window: var(--color-token-side-bar-background);
  --cx-bg-canvas: var(--color-token-bg-primary);
  --cx-bg-composer: var(--color-token-bg-elevated);
  --cx-bg-hover: color-mix(in oklab, var(--color-token-foreground) 6%, transparent);
  --cx-bg-active: color-mix(in oklab, var(--color-token-foreground) 10%, transparent);
  --cx-text-primary: var(--color-token-text-primary);
  --cx-text-secondary: var(--color-token-text-secondary);
  --cx-text-muted: var(--color-token-text-tertiary);
  --cx-border-subtle: var(--color-token-border-default);
  --cx-border-strong: var(--color-token-border-heavy);
  --color-text-git-added: #32d74b;
  --color-text-git-removed: #ff2c56;
  --color-text-git-modified: #ffd014;
}

/* ─── OpenAI Codex Desktop Official Light Mode (v26.1120) ─────────────── */
html:is(.light, [data-theme="light"]) body.agy-theme-codex:not([data-codex-preset]),
html:is(.light, [data-theme="light"]) body.agy-theme-codex[data-codex-preset="default"],
html:is(.light, [data-theme="light"]) body.agy-theme-codex[data-codex-preset="light"],
body.agy-theme-codex[data-theme="light"]:not([data-codex-preset]),
body.agy-theme-codex[data-theme="light"][data-codex-preset="default"],
body.agy-theme-codex[data-codex-preset="light"],
html:is(.light, [data-theme="light"]) body.agy-codex-plus,
body.agy-codex-plus[data-theme="light"] {
  color-scheme: light;
  --gray-0: #ffffff;
  --gray-25: #fcfcfc;
  --gray-50: #f9f9f9;
  --gray-75: #f3f3f3;
  --gray-100: #ededed;
  --gray-150: #dfdfdf;
  --gray-200: #cdcdcd;
  --gray-300: #afafaf;
  --gray-600: #5d5d5d;
  --gray-900: #181818;
  --gray-950: #131313;
  --gray-1000: #0d0d0d;
  --color-token-bg-primary: #ffffff;
  --color-token-side-bar-background: #f9f9f9;
  --color-token-bg-elevated: #f3f3f3;
  --color-token-foreground: #0d0d0d;
  --color-token-text-primary: #0d0d0d;
  --color-token-text-secondary: #5d5d5d;
  --color-token-text-tertiary: #8f8f8f;
  --color-token-border-light: rgba(13, 13, 13, 0.07);
  --color-token-border-default: rgba(13, 13, 13, 0.13);
  --color-token-border-heavy: rgba(13, 13, 13, 0.22);
  --app-color-background-surface-under: var(--gray-50);
  --app-color-background-surface: var(--gray-0);
  --app-color-background-elevated-primary-opaque: var(--gray-0);
  --app-color-background-control-opaque: #ffffff;
  --app-color-background-drawer: #f3f3f3;
  --app-color-text-foreground: #1a1c1f;
  --shadow-xl-spread: 0px 0px 0px 0.5px var(--color-token-border-heavy), 0px 8px 16px -4px #0000001f;
}

/* Native inactive window chrome dimming */
:root[data-window-active="false"] body.agy-theme-codex #agy-codex-topbar,
:root[data-window-active="false"] body.agy-theme-codex #agy-codex-nav-rail,
:root[data-window-active="false"] body.agy-theme-codex div[role="navigation"][aria-label="Sidebar"] {
  opacity: 0.92;
}
`;
