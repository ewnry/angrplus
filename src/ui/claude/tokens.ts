/**
 * Authentic Anthropic Claude Design System (CDS v2) tokens
 * extracted directly from Claude Desktop v4.29.0.0
 * (MainWindowPage.css & ion-dist shared-styles.css).
 */
export const CLAUDE_CDS_TOKENS_CSS = `
/* ─── Anthropic CDS v2 Official Tokens (Dark Desktop) ─────────────────── */
body.agy-theme-claude {
  /* Official Anthropic warm gray ramp */
  --cds-gray-0: #ffffff;
  --cds-gray-100: #e1e0d9;
  --cds-gray-200: #c3c2b7;
  --cds-gray-300: #a5a49a;
  --cds-gray-400: #898781;
  --cds-gray-500: #6d6b67;
  --cds-gray-600: #52514e;
  --cds-gray-700: #383835;
  --cds-gray-750: #2c2c2a;
  --cds-gray-800: #20201f;
  --cds-gray-830: #1a1a19;
  --cds-gray-850: #151515;
  --cds-gray-900: #141413;

  /* Official .darkTheme HSL palette (Claude 4.29.0.0) */
  --bg-000: 60 2.1% 18.4%;      /* #30302e — composer & elevated cards */
  --bg-100: 60 2.7% 14.5%;      /* #262624 — main canvas */
  --bg-200: 30 3.3% 11.8%;      /* #1f1e1d — sidebar surface */
  --bg-300: 60 2.6% 7.6%;       /* #141413 — code blocks & recessed wells */
  --bg-400: 0 0% 0%;
  --text-000: 48 33.3% 97.1%;   /* #faf9f5 — primary warm ivory */
  --text-100: 48 33.3% 97.1%;
  --text-200: 50 9% 73.7%;      /* #c2c0b6 — secondary warm ink */
  --text-300: 50 9% 73.7%;
  --text-400: 48 4.8% 59.2%;    /* #9c9a92 — muted metadata */
  --text-500: 48 4.8% 59.2%;
  --border-100: 51 16.5% 84.5%; /* warm parchment border base */
  --accent-brand: 15 63.1% 59.6%; /* #d97757 — Anthropic terracotta */
  --brand-000: 15 54.2% 51.2%;    /* #c6613f — hover terracotta */
  --accent-000: 210 65.5% 67.1%;  /* #70a9e0 — focus / info */
  --accent-pro-000: 251 84.6% 74.5%;

  /* Resolved semantic aliases used across Claude Desktop chrome & components */
  --cds-surface-0: hsl(var(--bg-300));
  --cds-surface-1: hsl(var(--bg-200));
  --cds-surface-2: hsl(var(--bg-100));
  --cds-surface-3: hsl(var(--bg-000));
  --cds-surface-popover: #2a2a28;
  --cds-text-primary: hsl(var(--text-100));
  --cds-text-secondary: hsl(var(--text-200));
  --cds-text-muted: hsl(var(--text-400));
  --cds-border-subtle: hsla(var(--border-100) / 0.09);
  --cds-border-default: hsla(var(--border-100) / 0.14);
  --cds-border-strong: hsla(var(--border-100) / 0.22);
  --cds-surface-4: var(--cds-surface-3);
  --cds-text-1: var(--cds-text-primary);
  --cds-text-2: var(--cds-text-secondary);
  --cds-text-3: var(--cds-text-muted);
  --cds-border-2: var(--cds-border-default);
  --cds-accent-primary: hsl(var(--accent-brand));
  --cds-fill-ghost-hover: hsla(var(--border-100) / 0.07);
  --cds-fill-ghost-selected: hsla(var(--border-100) / 0.12);
  --cds-shadow-popover: 0 8px 24px #00000052, 0 2px 6px #00000033;
  --cds-shadow-composer: 0 2px 12px rgba(0, 0, 0, 0.22), 0 0 0 0.5px hsla(var(--border-100) / 0.12);

  /* Desktop Frame (dframe) official geometry */
  --df-chrome-bar-height: 36px;
  --df-row-h: 30px;
  --df-row-font: 14px;
  --df-group-font: 13px;
  --df-group-pt: 14px;
  --cds-message-bubble-radius: 14px;
  --cds-composer-radius: 20px;

  /* Official CDS v2 motion curves & press physics (Claude 4.29.0.0) */
  --cds-ease-out: cubic-bezier(0.165, 0.84, 0.44, 1);
  --cds-ease-snap: cubic-bezier(0.32, 0.72, 0, 1);
  --cds-ease-overshoot: cubic-bezier(0.34, 1.3, 0.64, 1);
  --cds-card-press-sx: 0.99;
  --cds-card-press-sy: 0.99;

  /* Back-compat aliases for legacy selectors inside Antigravity+ */
  --bg-primary: var(--cds-surface-2) !important;
  --bg-secondary: var(--cds-surface-1) !important;
  --bg-tertiary: var(--cds-surface-0) !important;
  --bg-hover: var(--cds-fill-ghost-hover) !important;
  --text-primary: var(--cds-text-primary) !important;
  --text-secondary: var(--cds-text-secondary) !important;
  --text-muted: var(--cds-text-muted) !important;
  --border-subtle: var(--cds-border-subtle) !important;
  --border-strong: var(--cds-border-strong) !important;
  --accent-terracotta: hsl(var(--accent-brand)) !important;
  --accent-blue: hsl(var(--accent-000)) !important;

  /* Antigravity 2.39.0 Tailwind surface & sidebar tokens mapped to CDS v2 */
  --background: var(--cds-surface-2) !important;
  --shell-canvas: var(--cds-surface-2) !important;
  --foreground: var(--cds-text-primary) !important;
  --sidebar: var(--cds-surface-1) !important;
  --sidebar-secondary: var(--cds-surface-3) !important;
  --sidebar-muted: var(--cds-fill-ghost-hover) !important;
  --card: var(--cds-surface-3) !important;
  --card-border: var(--cds-border-subtle) !important;
  --popover: var(--cds-surface-popover) !important;
  --muted: var(--cds-surface-1) !important;
  --muted-foreground: var(--cds-text-muted) !important;
  --secondary: var(--cds-surface-3) !important;
  --secondary-foreground: var(--cds-text-secondary) !important;
  --border: var(--cds-border-subtle) !important;
  --onyx-selected: var(--cds-surface-3) !important;
  --agent-outcomes-surface: var(--cds-surface-3) !important;

  background-color: var(--cds-surface-2) !important;
  color: var(--cds-text-primary) !important;
}

/* ─── Anthropic CDS v2 Official Light Mode (Claude 4.29.0.0 :root) ────── */
html:is(.light, [data-theme="light"]) body.agy-theme-claude,
body.agy-theme-claude[data-theme="light"] {
  color-scheme: light;
  --cds-gray-0: #141413;
  --cds-gray-100: #262624;
  --cds-gray-200: #3d3d3a;
  --cds-gray-300: #5c5b57;
  --cds-gray-400: #73726c;
  --cds-gray-500: #8f8e88;
  --cds-gray-600: #b5b3ab;
  --cds-gray-700: #d8d6ce;
  --cds-gray-750: #e5e3db;
  --cds-gray-800: #efede6;
  --cds-gray-830: #f3f1ea;
  --cds-gray-850: #f5f4ee;
  --cds-gray-900: #faf9f5;
  --bg-000: 0 0% 100%;          /* #ffffff — composer & elevated cards */
  --bg-100: 48 33.3% 97.1%;     /* #faf9f5 — main warm parchment canvas */
  --bg-200: 53 28.6% 94.5%;     /* #f5f4ee — sidebar surface */
  --bg-300: 48 25% 92.2%;       /* #f0eee6 — code blocks & wells */
  --text-000: 60 2.6% 7.6%;     /* #141413 — primary ink */
  --text-100: 60 2.6% 7.6%;
  --text-200: 60 2.5% 23.3%;    /* #3d3d3a — secondary ink */
  --text-300: 60 2.5% 23.3%;
  --text-400: 51 3.1% 43.7%;    /* #73726c — muted metadata */
  --text-500: 51 3.1% 43.7%;
  --border-100: 30 3.3% 11.8%;
  --cds-surface-popover: #ffffff;
  --cds-border-subtle: hsla(var(--border-100) / 0.08);
  --cds-border-default: hsla(var(--border-100) / 0.14);
  --cds-border-strong: hsla(var(--border-100) / 0.24);
  --cds-fill-ghost-hover: hsla(var(--border-100) / 0.05);
  --cds-fill-ghost-selected: hsla(var(--border-100) / 0.09);
  --cds-shadow-popover: 0 8px 24px #0000001f, 0 2px 6px #00000014;
  --cds-shadow-composer: 0 2px 10px rgba(0, 0, 0, 0.06), 0 0 0 0.5px hsla(var(--border-100) / 0.12);
}

/* Native inactive window chrome dimming (from Claude ion-dist) */
:root[data-window-active="false"] body.agy-theme-claude #agy-claude-chrome-bar,
:root[data-window-active="false"] body.agy-theme-claude div[role="navigation"][aria-label="Sidebar"] {
  --cds-text-primary: var(--cds-text-muted);
  --cds-text-secondary: var(--cds-text-muted);
  opacity: 0.92;
}
`;
