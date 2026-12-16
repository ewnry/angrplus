/**
 * Authentic OpenAI Codex Desktop v26.1120.6357.0 Rail Widgets:
 *  1. Update Available blue circle indicator + pill tooltip (arrow-down-open-base-light-16)
 *  2. Ambient Usage 2-arc ring gauge + center diamond (212106.32063c9bdb.js + 4140b33c407a.css)
 *     - Low-limit warning (<15% orange, <5% red) with expanding shockwave pulse
 *     - Refill sweep animation (emerald glow when quota increases/resets)
 *     - Hover/click popover with live Antigravity quota rows + Manage usage
 */

import { CODEX_OFFICIAL_ICONS } from './icons';

export interface CodexQuotaRow {
  label: string;
  remainingPct: number; // 0..100
  resetHint?: string;
}

export interface CodexUsageSnapshot {
  sourceLabel: string;
  primaryPct: number;   // 0..100 (upper arc)
  secondaryPct: number; // 0..100 (lower arc)
  gemini5h: number | null;
  geminiWeekly: number | null;
  claudeGpt5h: number | null;
  claudeGptWeekly: number | null;
  gemini5hReset?: string;
  geminiWeeklyReset?: string;
  claudeGpt5hReset?: string;
  claudeGptWeeklyReset?: string;
  rows: CodexQuotaRow[];
}

export function renderCodexUsageGaugeMarkup(primaryPct: number, secondaryPct: number): string {
  const p = Math.max(0, Math.min(100, Math.round(primaryPct)));
  const s = Math.max(0, Math.min(100, Math.round(secondaryPct)));
  const pCls = p < 5 ? 'agy-cx-arc-critical' : (p < 15 ? 'agy-cx-arc-low' : '');
  const sCls = s < 5 ? 'agy-cx-arc-critical' : (s < 15 ? 'agy-cx-arc-low' : '');
  const showWave = p < 15 || s < 15;
  return `
    <span class="agy-cx-gauge-wrap" data-low="${showWave ? 'true' : 'false'}">
      <svg class="agy-cx-gauge-wave" viewBox="-4 -4 40 40" aria-hidden="true">
        <circle cx="16" cy="16" r="12.5" />
      </svg>
      <svg class="agy-cx-gauge-svg" viewBox="2.5 2.5 27 27" fill="none" stroke-width="2" aria-hidden="true">
        <g class="agy-cx-gauge-seg" data-seg="primary">
          <path d="M6.4244 7.9652 A12.5 12.5 0 0 1 25.5756 7.9652" stroke="rgba(255,255,255,0.16)" stroke-linecap="round" />
          <path class="agy-cx-gauge-arc ${pCls}" d="M6.4244 7.9652 A12.5 12.5 0 0 1 25.5756 7.9652" stroke="currentColor" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - p}" style="opacity:${p > 0 ? 1 : 0}" />
        </g>
        <g class="agy-cx-gauge-seg" data-seg="secondary">
          <path d="M3.6899 13.8294 A12.5 12.5 0 1 0 28.3101 13.8294" stroke="rgba(255,255,255,0.16)" stroke-linecap="round" />
          <path class="agy-cx-gauge-arc ${sCls}" d="M3.6899 13.8294 A12.5 12.5 0 1 0 28.3101 13.8294" stroke="currentColor" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - s}" style="opacity:${s > 0 ? 1 : 0}" />
        </g>
        <path class="agy-cx-gauge-mark" d="M16 11 21 16 16 21 11 16Z" fill="currentColor" opacity=".65"/>
      </svg>
    </span>
  `;
}

export const CODEX_RAIL_WIDGETS_CSS = `
/* ─── Codex Rail: Update Available Indicator (Image 1) ────────────────── */
#agy-cx-update-wrap {
  position: relative;
  display: none;
  align-items: center;
  justify-content: center;
}
#agy-cx-update-wrap[data-visible="true"] {
  display: inline-flex;
}
#agy-cx-update-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  background: #262626;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: transform 0.14s cubic-bezier(0.23, 1, 0.32, 1), background-color 0.14s ease;
}
#agy-cx-update-btn:hover {
  background: #2f2f2f;
}
#agy-cx-update-btn:active {
  transform: scale(0.94);
}
.agy-cx-update-circle {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: #0285ff;
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(2, 133, 255, 0.35);
}
.agy-cx-update-pill {
  position: absolute;
  left: 44px;
  top: 50%;
  transform: translateY(-50%) translateX(-4px);
  padding: 6px 12px;
  border-radius: 999px;
  background: #212121;
  border: 1px solid rgba(252, 252, 252, 0.084);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
  color: #fcfcfc;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.14s ease, transform 0.14s cubic-bezier(0.23, 1, 0.32, 1);
  z-index: 10070;
}
#agy-cx-update-wrap:hover .agy-cx-update-pill {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}

/* ─── Codex Rail: Ambient Usage 2-Arc Ring Gauge (Image 2 + 4140b33c) ─── */
#agy-cx-usage-btn {
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  background: transparent;
  color: #d4d4d4;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  margin-inline: auto;
  transition: background-color 0.14s ease, transform 0.12s ease;
}
#agy-cx-usage-btn:hover,
#agy-cx-usage-btn[aria-expanded="true"] {
  background: #262626;
}
.agy-cx-gauge-wrap {
  position: relative;
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.agy-cx-gauge-svg {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 24px;
  height: 24px;
  transform: translate(-50%, -50%);
  overflow: visible;
}
.agy-cx-gauge-seg {
  transform-box: view-box;
  transform-origin: 16px 16px;
  transition: transform 0.16s cubic-bezier(0.23, 1, 0.32, 1);
}
#agy-cx-usage-btn:hover .agy-cx-gauge-seg {
  transform: scale(1.06);
}
.agy-cx-gauge-arc {
  color: var(--cx-text-muted, #d4d4d4);
  transition: stroke-dashoffset 0.65s cubic-bezier(0.23, 1, 0.32, 1), color 0.25s ease, opacity 0.25s ease;
}
.agy-cx-gauge-arc.agy-cx-arc-low {
  color: #f06b24;
}
.agy-cx-gauge-arc.agy-cx-arc-critical {
  color: #ef4444;
}
.agy-cx-gauge-wrap[data-refilling="true"] .agy-cx-gauge-arc {
  color: #17bb71 !important;
  filter: drop-shadow(0 0 4px rgba(23, 187, 113, 0.55));
}
.agy-cx-gauge-diamond {
  position: relative;
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cx-text-dim, rgba(252, 252, 252, 0.42));
  transition: color 0.25s ease, transform 0.25s ease;
}
.agy-cx-gauge-wrap[data-low="true"] .agy-cx-gauge-diamond {
  color: #f06b24;
}
.agy-cx-gauge-wrap[data-refilling="true"] .agy-cx-gauge-diamond {
  color: #17bb71;
  transform: scale(1.18);
}
.agy-cx-gauge-wave {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 38px;
  height: 38px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  overflow: visible;
}
.agy-cx-gauge-wave > circle {
  fill: none;
  stroke: #f06b24;
  stroke-width: 1px;
  opacity: 0;
}
.agy-cx-gauge-wrap[data-low="true"] .agy-cx-gauge-wave > circle {
  animation: agy-cx-warn-r 2s cubic-bezier(0.25, 0, 0.35, 1) 3 both, agy-cx-warn-o 2s ease-in-out 3 both;
}
.agy-cx-gauge-wrap[data-refilling="true"] .agy-cx-gauge-wave > circle {
  stroke: #17bb71;
  animation: agy-cx-warn-r 1.2s cubic-bezier(0.23, 1, 0.32, 1) 1 both, agy-cx-warn-o 1.2s ease-out 1 both;
}
@keyframes agy-cx-warn-r {
  0%   { r: 12.5px; }
  100% { r: 19.5px; }
}
@keyframes agy-cx-warn-o {
  0%, 80%, 100% { opacity: 0; }
  22% { opacity: 0.42; }
}

/* ─── Codex Ambient Usage Popover (Image 2) ───────────────────────────── */
#agy-cx-usage-popover {
  position: fixed;
  left: 58px;
  bottom: 52px;
  z-index: 10065;
  width: 276px;
  background: var(--cx-bg-popover, #212121);
  border: 1px solid var(--cx-card-border, rgba(252, 252, 252, 0.084));
  border-radius: 16px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.42);
  color: var(--cx-text, #fcfcfc);
  overflow: hidden;
  animation: codex-motion-fade-in 0.14s cubic-bezier(0.23, 1, 0.32, 1) both;
}
.agy-cx-usage-hdr {
  padding: 11px 14px;
  font-size: 12.5px;
  color: var(--cx-text-dim, rgba(252, 252, 252, 0.52));
  border-bottom: 1px solid var(--cx-border, rgba(252, 252, 252, 0.07));
}
.agy-cx-usage-rows {
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.agy-cx-usage-section {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 0;
}
.agy-cx-usage-divider {
  height: 1px;
  margin: 4px 8px;
  background: var(--cx-border, rgba(252, 252, 252, 0.08));
}
.agy-cx-usage-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 8px;
  border-radius: 8px;
  font-size: 13px;
  transition: background-color 0.12s ease;
}
.agy-cx-usage-row:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.06));
}
.agy-cx-usage-row::after {
  content: attr(data-group-tip);
  position: absolute;
  left: calc(100% + 10px);
  top: 50%;
  transform: translateY(-50%) translateX(-4px);
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--cx-bg-popover, #212121);
  border: 1px solid var(--cx-card-border, rgba(252, 252, 252, 0.10));
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.42);
  color: var(--cx-text, #fcfcfc);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.14s ease, transform 0.14s cubic-bezier(0.23, 1, 0.32, 1);
  z-index: 10075;
}
.agy-cx-usage-row[data-group-tip]:hover::after {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}
#agy-cx-usage-popover {
  overflow: visible !important;
}
.agy-cx-usage-row-lbl {
  color: var(--cx-text, #ececec);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cx-usage-row-val {
  color: var(--cx-text, #ececec);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex: none;
}
.agy-cx-usage-row-val[data-level="low"] {
  color: #f06b24;
  font-weight: 500;
}
.agy-cx-usage-row-val[data-level="critical"] {
  color: #ef4444;
  font-weight: 600;
}
.agy-cx-usage-row-val[data-refilling="true"] {
  color: #17bb71;
  transition: color 0.35s ease;
}
.agy-cx-usage-footer {
  padding: 6px;
  border-top: 1px solid rgba(252, 252, 252, 0.07);
}
.agy-cx-usage-manage {
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: #ececec;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}
.agy-cx-usage-manage:hover {
  background: rgba(255, 255, 255, 0.08);
}
`;
