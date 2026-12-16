/**
 * Official ZCode Desktop 3.16.3 icons & animated wf-face mascot.
 * - ZCode Logo SVG extracted verbatim from out/renderer/index.html (viewBox 0 0 256 218)
 * - wf-face mascot SVG & 7 eye expressions extracted verbatim from out/renderer/assets/styles-CQuzX8si.js (R9t / z9t / AQ)
 * - Lucide 1.17.0 stroke icons matching ZCode's bundled icon library
 */

import { ZCODE_TOKENS } from './tokens';

export const ZCODE_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 218" fill="none" aria-hidden="true"><path fill="currentColor" d="M134.4 0.130152L116.48 25.6022C113.665 29.5699 109.054 32.0019 104.064 32.0019H6.3999V0C6.3999 0.130149 134.4 0.130152 134.4 0.130152Z"/><path fill="currentColor" d="M256 0.130127L102.401 217.732H0L153.599 0.130127H256Z"/><path fill="currentColor" d="M121.601 217.732L139.65 192.134C142.465 188.166 147.076 185.734 152.067 185.734H249.604V217.736H121.601V217.732Z"/></svg>`;

export const ZCODE_WATERMARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 218" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M134.4 0.13L116.48 25.6C113.665 29.57 109.054 32 104.064 32H6.4V0.13H134.4Z"/><path d="M256 0.13L102.4 217.73H0L153.6 0.13H256Z"/><path d="M121.6 217.73L139.65 192.13C142.465 188.17 147.076 185.73 152.067 185.73H249.6V217.73H121.6Z"/></svg>`;

export type WfFaceExpression = 'pill' | 'happy' | 'sleepy' | 'focused' | 'sad' | 'confused' | 'dots';
export type WfFaceMotion = 'idle' | 'float' | 'shake' | 'blink';

function wfEyesMarkup(expr: WfFaceExpression): string {
  if (expr === 'dots') {
    return [5, 10, 15].map((cx) => `<circle cx="${cx}" cy="10" r="1.5"/>`).join('');
  }
  if (expr === 'pill' || expr === 'confused') {
    return [7, 13]
      .map((x, idx) => {
        const short = expr === 'confused' && idx === 1;
        return `<rect x="${x}" y="${short ? 8 : 6}" width="4" height="${short ? 4 : 6}" rx="2"/>`;
      })
      .join('');
  }
  const paths: Record<Exclude<WfFaceExpression, 'pill' | 'confused' | 'dots'>, [string, string]> = {
    happy: ['M0 11 V8 A2 2 0 0 1 4 8 V11 Z', 'M0 11 V8 A2 2 0 0 1 4 8 V11 Z'],
    sleepy: ['M0 8 L4 7 V9 A2 2 0 0 1 0 9 Z', 'M0 7 L4 8 V9 A2 2 0 0 1 0 9 Z'],
    focused: ['M0 6 L4 8 V10 A2 2 0 0 1 0 10 Z', 'M0 8 L4 6 V10 A2 2 0 0 1 0 10 Z'],
    sad: ['M0 8 L4 6 V10 A2 2 0 0 1 0 10 Z', 'M0 6 L4 8 V10 A2 2 0 0 1 0 10 Z'],
  };
  return [7, 13]
    .map((x, idx) => `<path transform="translate(${x} 0)" d="${paths[expr][idx]}"/>`)
    .join('');
}

/**
 * Renders ZCode's official 20x20 animated wf-face mascot SVG (z9t / R9t).
 */
export function renderZcodeWfFace(
  expr: WfFaceExpression = 'pill',
  colorIndex = 4,
  motion: WfFaceMotion = 'blink',
  size = 22,
): string {
  const palette = ZCODE_TOKENS.wfFacePalette;
  const bodyColor = palette[((colorIndex % palette.length) + palette.length) % palette.length];
  return `<svg class="agy-zc-wf-face" data-expression="${expr}" data-motion="${motion}" width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true" style="--wf-face-body:${bodyColor};--wf-face-eye:#0A0A0A;">
    <rect class="wf-face-body" width="20" height="20" rx="7" fill="var(--wf-face-body)"/>
    <g class="wf-face-eyes">
      <g class="wf-face-bounce">
        <g class="wf-face-lids" fill="var(--wf-face-eye)">${wfEyesMarkup(expr)}</g>
        <g class="wf-face-closed" fill="var(--wf-face-eye)">
          <rect x="7" y="8" width="4" height="2" rx="1"/>
          <rect x="13" y="8" width="4" height="2" rx="1"/>
        </g>
      </g>
    </g>
  </svg>`;
}

const lucide = (body: string, size = 16): string =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ZCODE_ICONS = {
  logo: ZCODE_LOGO_SVG,
  sidebar: lucide('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>', 16),
  plus: lucide('<path d="M5 12h14"/><path d="M12 5v14"/>', 15),
  newThread: lucide('<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>', 15),
  folder: lucide('<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>', 15),
  folderPlus: lucide('<path d="M12 10v6"/><path d="M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>', 15),
  automations: lucide('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>', 15),
  plugins: lucide('<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>', 15),
  skills: lucide('<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>', 15),
  terminal: lucide('<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>', 15),
  gitBranch: lucide('<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>', 14),
  zap: lucide('<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>', 14),
  brain: lucide('<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>', 14),
  paperclip: lucide('<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>', 15),
  arrowUp: lucide('<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', 15),
  stop: lucide('<rect width="12" height="12" x="6" y="6" rx="2" fill="currentColor" stroke="none"/>', 14),
  chevronDown: lucide('<path d="m6 9 6 6 6-6"/>', 13),
  chevronLeft: lucide('<path d="m15 18-6-6 6-6"/>', 15),
  chevronRight: lucide('<path d="m9 18 6-6-6-6"/>', 15),
  download: lucide('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>', 14),
  gauge: lucide('<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>', 15),
  settings: lucide('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>', 15),
  plan: lucide('<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>', 14),
  agent: lucide('<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>', 14),
  plusCircle: lucide('<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/><path d="M12 8v8"/>', 15),
  calendarClock: lucide('<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><circle cx="16" cy="16" r="6"/><path d="M16 14v2.2l1.6 1"/>', 15),
  pluginGrid: lucide('<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>', 15),
  arrowLeft: lucide('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', 14),
  arrowRight: lucide('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 14),
  shieldAlert: lucide('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>', 14),
  helpCircle: lucide('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>', 15),
  smartphone: lucide('<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>', 14),
  alarmClock: lucide('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/>', 14),
  bug: lucide('<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>', 14),
  presentation: lucide('<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>', 14),
  moon: lucide('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', 14),
  refreshCw: lucide('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>', 12),
} as const;
