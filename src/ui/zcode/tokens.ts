/**
 * Pixel-accurate ZCode Desktop 3.16.3 (@zcode/desktop) design tokens
 * verified directly against live ZCode 3.16.3 screenshot & styles-9Z13W0KP.css.
 */

export const ZCODE_TOKENS = {
  // Exact 2-layer island geometry (sidebar/shell #212121 + inset rounded main card #141414)
  sidebar: '#212121',         // Outer shell & left sidebar
  background: '#141414',      // Inset main canvas card (border-radius: 12px)
  header: '#212121',          // Top chrome
  panel: '#141414',
  composerHeader: '#1A1A1A',  // Attached "Select project v" strip
  card: '#1F1F1F',            // Composer body & popovers
  cardSelected: '#2C2C2C',
  popover: '#242424',
  popoverHeader: '#2C2C2C',
  input: '#1F1F1F',
  inputFocused: '#1A1A1A',

  // Interactive surfaces & borders
  surface: 'rgba(255, 255, 255, 0.04)',
  surfaceHover: 'rgba(255, 255, 255, 0.08)',
  selected: 'rgba(255, 255, 255, 0.09)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  borderHover: 'rgba(255, 255, 255, 0.18)',

  // Text hierarchy
  fg: '#ECECEC',
  fgStrong: '#FAFAFA',
  fgMuted: '#A3A3A3',
  fgSubtle: '#737373',
  fgSubtlest: '#525252',

  // Brand & semantic accents
  brand: '#0EA5E9',           // sky-500
  brandLight: '#38BDF8',      // sky-400
  brandAccentBg: 'rgba(5, 47, 74, 0.50)',
  fullAccessOrange: '#E58E35', // Exact amber/orange shield "Full access v"
  updateGreen: '#4ADE80',      // Green circular update/sync indicator in top-left sidebar
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  blue500: '#3B82F6',
  purple500: '#A855F7',

  // High-Speed model accent gradient
  highspeedAccent: '#6041FF',
  highspeedGradient: 'linear-gradient(90deg, #4830c8 0%, #6041ff 50%, #8955db 100%)',

  // Ambient WebGL mesh tint (kept for optional onboarding/highspeed use)
  meshTintDark: [0.22, 0.74, 0.97] as [number, number, number],
  meshTintHighspeed: [0.376, 0.255, 1.0] as [number, number, number],

  // Official wf-face mascot body palette (subagent avatars)
  wfFacePalette: [
    '#54B9A6', '#F19D38', '#6464EF', '#885CF5', '#3C82F6',
    '#ED712E', '#EB4699', '#5BC67A', '#EA4045',
  ] as const,

  fontSans: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontMono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
} as const;
