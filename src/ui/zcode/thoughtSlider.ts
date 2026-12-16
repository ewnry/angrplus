/**
 * Exact 1:1 port of ZCode Desktop 3.16.3 ComposerThoughtSlider (composer-thought-slider)
 * extracted from out/renderer/assets/styles-CQuzX8si.js & styles-9Z13W0KP.css.
 * - Normal fill: --color-success (#10B981)
 * - Max stop (data-max="true"): oklch gradient (#3B82F6 -> #10B981) + 12 floating thought bubbles (RJ)
 * - High-Speed mode (data-highspeed="true"): oklab gradient (#3B82F6 -> #A855F7) + 32 fast bubbles (iZt)
 */

interface ThoughtBubbleSpec {
  top: number;
  size: number;
  duration: number;
  delay: number;
}

// Exact RJ bubble array from styles-CQuzX8si.js
const NORMAL_BUBBLES: ReadonlyArray<ThoughtBubbleSpec> = [
  { top: 4, size: 2, duration: 2.6, delay: -0.4 },
  { top: 14, size: 3, duration: 3.2, delay: -2.1 },
  { top: 8, size: 4, duration: 2.8, delay: -1.1 },
  { top: 18, size: 2, duration: 3.6, delay: -0.8 },
  { top: 3, size: 3, duration: 3.0, delay: -2.5 },
  { top: 12, size: 2, duration: 3.4, delay: -1.7 },
  { top: 6, size: 3, duration: 3.1, delay: -0.9 },
  { top: 17, size: 4, duration: 2.9, delay: -2.3 },
  { top: 10, size: 2, duration: 3.5, delay: -0.2 },
  { top: 2, size: 2, duration: 2.7, delay: -1.8 },
  { top: 15, size: 3, duration: 3.3, delay: -1.2 },
  { top: 7, size: 4, duration: 3.6, delay: -3.1 },
];

// Exact iZt 32-bubble fast array from styles-CQuzX8si.js
const HIGHSPEED_BUBBLES: ReadonlyArray<ThoughtBubbleSpec> = Array.from({ length: 32 }, (_, idx) => ({
  ...NORMAL_BUBBLES[idx % NORMAL_BUBBLES.length],
  duration: (8 + (idx % 5)) / 10,
  delay: -idx * 0.137,
}));

export interface ZcodeThoughtSliderOptions {
  levels: string[];
  activeLevel: string;
  highspeed?: boolean;
  onChange: (level: string) => void;
}

export function createZcodeThoughtSlider(opts: ZcodeThoughtSliderOptions): HTMLElement {
  const levels = opts.levels.length > 0 ? opts.levels : ['Low', 'Medium', 'High'];
  let activeIdx = Math.max(0, levels.findIndex((l) => l.toLowerCase() === opts.activeLevel.toLowerCase()));
  let isHighspeed = Boolean(opts.highspeed);

  const wrap = document.createElement('div');
  wrap.className = 'agy-zc-thought-wrap';

  const header = document.createElement('div');
  header.className = 'agy-zc-thought-header';
  const titleEl = document.createElement('span');
  titleEl.className = 'agy-zc-thought-label';
  titleEl.textContent = 'Reasoning effort';
  const valEl = document.createElement('span');
  valEl.className = 'agy-zc-thought-value';
  header.append(titleEl, valEl);

  const slider = document.createElement('div');
  slider.className = 'agy-zc-thought-slider';

  const track = document.createElement('div');
  track.className = 'agy-zc-thought-track';
  const fill = document.createElement('div');
  fill.className = 'agy-zc-thought-fill';
  const bubblesHost = document.createElement('div');
  bubblesHost.className = 'agy-zc-thought-bubbles';
  fill.append(bubblesHost);
  track.append(fill);

  const stopsRow = document.createElement('div');
  stopsRow.className = 'agy-zc-thought-stops';
  const stopEls: HTMLSpanElement[] = levels.map(() => {
    const dot = document.createElement('span');
    dot.className = 'agy-zc-thought-stop';
    stopsRow.append(dot);
    return dot;
  });

  const thumb = document.createElement('div');
  thumb.className = 'agy-zc-thought-thumb';

  const input = document.createElement('input');
  input.type = 'range';
  input.className = 'agy-zc-thought-input';
  input.min = '0';
  input.max = String(Math.max(0, levels.length - 1));
  input.step = '1';
  input.value = String(activeIdx);

  slider.append(track, stopsRow, thumb, input);
  wrap.append(header, slider);

  const renderBubbles = (show: boolean) => {
    bubblesHost.replaceChildren();
    if (!show) return;
    const list = isHighspeed ? HIGHSPEED_BUBBLES : NORMAL_BUBBLES;
    for (const b of list) {
      const lane = document.createElement('span');
      lane.className = 'agy-zc-thought-bubble';
      lane.style.top = `${b.top}px`;
      lane.style.animationDuration = `${b.duration}s`;
      lane.style.animationDelay = `${b.delay}s`;
      const dot = document.createElement('span');
      dot.style.width = `${b.size}px`;
      dot.style.height = `${b.size}px`;
      lane.append(dot);
      bubblesHost.append(lane);
    }
  };

  const sync = () => {
    const maxIdx = Math.max(1, levels.length - 1);
    const pct = levels.length <= 1 ? 100 : (activeIdx / maxIdx) * 100;
    const isMax = activeIdx === levels.length - 1 && levels.length > 1;
    valEl.textContent = levels[activeIdx] || 'Medium';
    fill.style.width = `calc(14px + (100% - 28px) * ${pct / 100})`;
    fill.setAttribute('data-max', isMax ? 'true' : 'false');
    fill.setAttribute('data-highspeed', isHighspeed ? 'true' : 'false');
    thumb.style.left = `calc((100% - 28px) * ${pct / 100})`;
    stopEls.forEach((dot, idx) => {
      dot.setAttribute('data-filled', idx <= activeIdx ? 'true' : 'false');
    });
    renderBubbles(isMax);
  };

  input.addEventListener('input', () => {
    const nextIdx = Math.max(0, Math.min(levels.length - 1, Number(input.value) || 0));
    if (nextIdx !== activeIdx) {
      activeIdx = nextIdx;
      sync();
      opts.onChange(levels[activeIdx]);
    }
  });

  sync();
  return wrap;
}
