/**
 * Authentic OpenAI Codex Desktop Power Slider & ULTRA / xhigh MaxEffects
 * Extracted directly from OpenAI.Codex v26.1120.6357.0:
 *  - WebGL 12-center fluid plasma shader: webview/assets/async/769183.dab2ca0419.js
 *  - 16-particle radial thumb burst:      webview/assets/async/208387.224958edd0.js + 007f3d08d701.css
 *  - 14 floating track particles:         webview/assets/async/88509.a27a717a2f.js  + 007f3d08d701.css
 *  - PowerSlider track/tick/thumb CSS:    webview/assets/async/e4144c6c2d93.css
 */

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;

  const vec3 COLOR_1  = vec3(0.592, 0.388, 0.945);
  const vec3 COLOR_2  = vec3(0.831, 0.710, 0.953);
  const vec3 COLOR_3  = vec3(0.286, 0.000, 0.404);
  const vec3 COLOR_4  = vec3(0.145, 0.055, 0.478);
  const vec3 COLOR_5  = vec3(0.592, 0.000, 0.996);
  const vec3 COLOR_6  = vec3(0.780, 0.459, 0.914);
  const vec3 COLOR_7  = vec3(0.725, 0.576, 1.000);
  const vec3 COLOR_8  = vec3(0.400, 0.212, 0.820);
  const vec3 COLOR_9  = vec3(0.882, 0.690, 1.000);
  const vec3 COLOR_10 = vec3(0.498, 0.345, 0.957);
  const vec3 COLOR_11 = vec3(0.659, 0.275, 0.910);
  const vec3 COLOR_12 = vec3(0.212, 0.063, 0.400);

  float grain(vec2 uv) {
    vec2 grainUv = uv * uResolution * 0.5;
    return fract(sin(dot(grainUv + uTime, vec2(12.9898, 78.233))) * 43758.5453) * 2.0 - 1.0;
  }

  float fieldWeight(vec2 point, vec2 center) {
    return exp(-dot(point - center, point - center) * 12.0);
  }

  vec3 fieldColor(vec2 rawUv) {
    const float speed = 1.25;
    vec2 uv = vec2(rawUv.x, 0.40 + rawUv.y * 0.18);
    vec2 spatialScale = vec2(1.55, 1.0);
    vec2 point = uv * spatialScale;
    vec2 center1  = vec2(0.18 + sin(uTime * speed * 0.42) * 0.18, 0.36 + cos(uTime * speed * 0.50) * 0.42) * spatialScale;
    vec2 center2  = vec2(0.34 + cos(uTime * speed * 0.62) * 0.24, 0.62 + sin(uTime * speed * 0.47) * 0.38) * spatialScale;
    vec2 center3  = vec2(0.52 + sin(uTime * speed * 0.38) * 0.28, 0.30 + cos(uTime * speed * 0.58) * 0.36) * spatialScale;
    vec2 center4  = vec2(0.70 + cos(uTime * speed * 0.54) * 0.24, 0.68 + sin(uTime * speed * 0.41) * 0.36) * spatialScale;
    vec2 center5  = vec2(0.88 + sin(uTime * speed * 0.74) * 0.16, 0.36 + cos(uTime * speed * 0.64) * 0.40) * spatialScale;
    vec2 center6  = vec2(0.12 + cos(uTime * speed * 0.48) * 0.20, 0.72 + sin(uTime * speed * 0.70) * 0.30) * spatialScale;
    vec2 center7  = vec2(0.30 + sin(uTime * speed * 0.58) * 0.22, 0.44 + cos(uTime * speed * 0.52) * 0.42) * spatialScale;
    vec2 center8  = vec2(0.46 + cos(uTime * speed * 0.68) * 0.26, 0.72 + sin(uTime * speed * 0.56) * 0.32) * spatialScale;
    vec2 center9  = vec2(0.60 + sin(uTime * speed * 0.44) * 0.28, 0.26 + cos(uTime * speed * 0.60) * 0.38) * spatialScale;
    vec2 center10 = vec2(0.76 + cos(uTime * speed * 0.50) * 0.22, 0.54 + sin(uTime * speed * 0.66) * 0.40) * spatialScale;
    vec2 center11 = vec2(0.92 + sin(uTime * speed * 0.70) * 0.15, 0.66 + cos(uTime * speed * 0.46) * 0.30) * spatialScale;
    vec2 center12 = vec2(0.06 + cos(uTime * speed * 0.40) * 0.14, 0.32 + sin(uTime * speed * 0.60) * 0.40) * spatialScale;

    float weight1  = fieldWeight(point, center1)  * (0.7 + 0.3 * sin(uTime * 0.91));
    float weight2  = fieldWeight(point, center2)  * (0.7 + 0.3 * cos(uTime * 1.07));
    float weight3  = fieldWeight(point, center3)  * (0.7 + 0.3 * sin(uTime * 0.76));
    float weight4  = fieldWeight(point, center4)  * (0.7 + 0.3 * cos(uTime * 1.18));
    float weight5  = fieldWeight(point, center5)  * (0.7 + 0.3 * sin(uTime * 1.03));
    float weight6  = fieldWeight(point, center6)  * (0.7 + 0.3 * cos(uTime * 0.83));
    float weight7  = fieldWeight(point, center7)  * (0.7 + 0.3 * sin(uTime * 1.24));
    float weight8  = fieldWeight(point, center8)  * (0.7 + 0.3 * cos(uTime * 0.96));
    float weight9  = fieldWeight(point, center9)  * (0.7 + 0.3 * sin(uTime * 1.11));
    float weight10 = fieldWeight(point, center10) * (0.7 + 0.3 * cos(uTime * 0.72));
    float weight11 = fieldWeight(point, center11) * (0.7 + 0.3 * sin(uTime * 1.29));
    float weight12 = fieldWeight(point, center12) * (0.7 + 0.3 * cos(uTime * 0.88));

    float totalWeight = max(
      weight1 + weight2 + weight3 + weight4 + weight5 + weight6 +
      weight7 + weight8 + weight9 + weight10 + weight11 + weight12,
      0.0001
    );
    vec3 color = (
      COLOR_1 * weight1 + COLOR_2 * weight2 + COLOR_3 * weight3 +
      COLOR_4 * weight4 + COLOR_5 * weight5 + COLOR_6 * weight6 +
      COLOR_7 * weight7 + COLOR_8 * weight8 + COLOR_9 * weight9 +
      COLOR_10 * weight10 + COLOR_11 * weight11 + COLOR_12 * weight12
    ) / totalWeight;
    color = mix(COLOR_4, color, 0.96);
    return pow(clamp(color, vec3(0.0), vec3(1.0)), vec3(0.9));
  }

  void main() {
    vec3 color = fieldColor(vUv);
    color += grain(vUv) * 0.012;
    color.r += sin(uTime * 0.5) * 0.02;
    color.g += cos(uTime * 0.7) * 0.02;
    color.b += sin(uTime * 0.6) * 0.02;
    color = pow(color, vec3(0.92));
    gl_FragColor = vec4(color, 1.0);
  }
`;

const QUAD_VERTS = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);

function hashRand(index: number, seed: number): number {
  const v = 43758.5453 * Math.sin((index + 1) * 12.9898 + 78.233 * seed);
  return v - Math.floor(v);
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/**
 * Mounts the authentic OpenAI Codex 12-center WebGL fluid plasma shader on a <canvas>.
 * Returns a cleanup callback that cancels RAF and frees WebGL resources.
 */
export function attachCodexUltraWebGL(canvas: HTMLCanvasElement): () => void {
  if (typeof WebGLRenderingContext === 'undefined') return () => {};
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
  } catch {
    return () => {};
  }
  if (!gl) return () => {};

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return () => {};
  }

  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return () => {};
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return () => {};
  }

  const buf = gl.createBuffer();
  if (!buf) {
    gl.deleteProgram(prog);
    return () => {};
  }

  const aPos = gl.getAttribLocation(prog, 'aPosition');
  const uRes = gl.getUniformLocation(prog, 'uResolution');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const start = performance.now();
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let rafId = 0;

  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, QUAD_VERTS, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const draw = (tSec: number) => {
    if (!gl) return;
    gl.uniform1f(uTime, tSec);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const resize = () => {
    if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(Math.round(rect.width || 220), 1);
    const h = Math.max(Math.round(rect.height || 24), 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, w, h);
    draw(reduced ? 0 : (performance.now() - start) / 1000);
  };

  const loop = (now: number) => {
    rafId = 0;
    draw((now - start) / 1000);
    if (canvas.isConnected) rafId = window.requestAnimationFrame(loop);
  };

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(resize);
    ro.observe(canvas);
  }
  resize();
  if (!reduced && typeof window.requestAnimationFrame === 'function') {
    rafId = window.requestAnimationFrame(loop);
  }

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    ro?.disconnect();
    try {
      gl?.deleteBuffer(buf);
      gl?.deleteProgram(prog);
    } catch {}
  };
}

/**
 * Mounts the 14 drifting luminous track particles from OpenAI.Codex (88509.a27a717a2f.js).
 */
export function mountCodexTrackParticles(container: HTMLElement): () => void {
  container.innerHTML = '';
  const timers: number[] = [];
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  for (let i = 0; i < 14; i++) {
    const dot = document.createElement('span');
    dot.className = 'agy-cx-track-particle';
    const leftPct = Math.round(4 + 92 * hashRand(i, 14));
    const opacity = 0.4 + 0.6 * hashRand(i, 11);
    const scale = 0.5 + 0.45 * hashRand(i, 12);
    const durScale = 0.8 + 1.2 * hashRand(i, 3);
    const xOff = Math.round((hashRand(i, 1) - 0.5) * 8);
    const yOff = Math.round(12 + (hashRand(i, 2) - 0.5) * 14);

    dot.style.left = `${leftPct}%`;
    dot.style.opacity = String(opacity);
    dot.style.transform = `translate(-50%, -50%) scale(${scale})`;
    dot.style.translate = `${xOff}px ${yOff}px`;
    dot.style.transitionDuration = `${(1.6 * durScale).toFixed(2)}s`;
    container.appendChild(dot);

    if (!reduced) {
      const step = () => {
        if (!dot.isConnected) return;
        const nx = Math.round((Math.random() - 0.5) * 8);
        const ny = Math.round(12 + (Math.random() - 0.5) * 14);
        const nd = 0.8 + 1.2 * Math.random();
        dot.style.transitionDuration = `${(1.6 * nd).toFixed(2)}s`;
        dot.style.translate = `${nx}px ${ny}px`;
        timers.push(window.setTimeout(step, Math.round(1600 * nd)));
      };
      timers.push(window.setTimeout(step, 60 + i * 50));
    }
  }

  return () => {
    timers.forEach((id) => window.clearTimeout(id));
    container.innerHTML = '';
  };
}

/**
 * Mounts the 14 right-to-left streaming Fast Mode particles from OpenAI.Codex (59700.72a8beea36.js).
 */
export function mountCodexFastParticles(container: HTMLElement, speedMultiplier = 1): () => void {
  container.innerHTML = '';
  const stepDelay = 1.9 / 14;
  for (let i = 0; i < 14; i++) {
    const pathEl = document.createElement('span');
    pathEl.className = 'agy-cx-fast-particle-path';
    const dur = 1.9 / (speedMultiplier * (1 + (hashRand(i, 21) - 0.5) * 2 * 0.2));
    const opacity = 0.4 + 0.6 * hashRand(i, 11);
    const scale = 0.5 + 0.45 * hashRand(i, 12);
    pathEl.style.animationDelay = `${((i * stepDelay) / speedMultiplier - dur).toFixed(3)}s`;
    pathEl.style.animationDuration = `${dur.toFixed(3)}s`;
    pathEl.style.top = `${(12 + 76 * hashRand(i, 23)).toFixed(1)}%`;
    const dot = document.createElement('span');
    dot.className = 'agy-cx-track-particle';
    dot.style.opacity = String(opacity);
    dot.style.transform = `translate(-50%, -50%) scale(${scale})`;
    pathEl.appendChild(dot);
    container.appendChild(pathEl);
  }
  return () => { container.innerHTML = ''; };
}

/**
 * Triggers the 16-particle radial purple/blue burst around the slider thumb (208387.224958edd0.js).
 */
export function triggerCodexMaxBurst(anchor: HTMLElement): void {
  anchor.querySelector('.agy-cx-max-burst')?.remove();
  const burst = document.createElement('span');
  burst.className = 'agy-cx-max-burst';
  burst.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 16; i++) {
    burst.appendChild(document.createElement('span'));
  }
  anchor.appendChild(burst);
  window.setTimeout(() => burst.remove(), 750);
}

export const CODEX_POWER_SLIDER_CSS = `
/* ─── Codex Desktop Power Slider + ULTRA / xhigh MaxEffects ───────────── */
body.agy-theme-codex #agy-claude-effort-popover.agy-cx-power-popover {
  width: 268px !important;
  padding: 14px 16px 16px !important;
  background: var(--cx-bg-popover, #212121) !important;
  border: 1px solid var(--cx-card-border, rgba(252, 252, 252, 0.084)) !important;
  border-radius: 18px !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55) !important;
  color: var(--cx-text, #fcfcfc) !important;
}
.agy-cx-ps-header {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
  min-height: 36px;
}
.agy-cx-ps-effort-label {
  font-size: 14.5px;
  font-weight: 600;
  color: #60a5fa;
  line-height: 1.25;
  transition: color 0.18s ease;
}
.agy-cx-power-popover[data-max-power="true"] .agy-cx-ps-effort-label {
  color: #c084fc;
}
.agy-cx-ps-model-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-top: 2px;
  padding: 2px 6px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--cx-text-muted, rgba(252, 252, 252, 0.72));
  font-size: 12.5px;
  font-weight: 400;
  cursor: pointer;
}
.agy-cx-ps-model-btn:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.06));
  color: var(--cx-text, #fcfcfc);
}
.agy-cx-ps-reset-btn {
  position: absolute;
  top: 0;
  right: 0;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--cx-text-muted, rgba(252, 252, 252, 0.55));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
}
.agy-cx-ps-reset-btn:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.08));
  color: var(--cx-text, #fcfcfc);
}
.agy-cx-ps-fast-btn {
  position: absolute;
  top: 0;
  left: 0;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--cx-text-dim, rgba(252, 252, 252, 0.48));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: background-color 0.14s ease, color 0.14s ease;
}
.agy-cx-ps-fast-btn:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.08));
  color: var(--cx-text, #fcfcfc);
}
.agy-cx-ps-fast-btn[aria-pressed="true"] {
  color: #60a5fa;
  background: rgba(96, 165, 250, 0.14);
}
.agy-cx-power-popover[data-max-power="true"] .agy-cx-ps-fast-btn[aria-pressed="true"] {
  color: #c084fc;
  background: rgba(192, 132, 252, 0.16);
}
.agy-cx-fast-particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 3;
}
.agy-cx-fast-particle-path {
  position: absolute;
  inset-inline: 0;
  height: 0;
  opacity: 0;
  will-change: transform, opacity;
  animation-name: agy-cx-fast-travel;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.agy-cx-fast-particle-path .agy-cx-track-particle {
  top: 0;
  left: 0;
}
@keyframes agy-cx-fast-travel {
  0%   { opacity: 0; transform: translateX(100%); }
  8%   { opacity: 1; transform: translateX(92%); }
  92%  { opacity: 1; transform: translateX(8%); }
  100% { opacity: 0; transform: translateX(0); }
}
.agy-cx-ps-root {
  position: relative;
  width: 100%;
  height: 28px;
  display: flex;
  align-items: center;
  user-select: none;
  touch-action: none;
}
.agy-cx-ps-track {
  position: relative;
  width: 100%;
  height: 24px;
  border-radius: 12px;
  background: rgba(252, 252, 252, 0.10);
  box-shadow: inset 0 0 0 0.5px rgba(252, 252, 252, 0.084);
  overflow: hidden;
}
.agy-cx-ps-fill {
  position: absolute;
  inset: 0;
  width: var(--ps-pct, 50%);
  min-width: 24px;
  border-radius: 12px;
  background: #0285ff;
  overflow: hidden;
  transition: width 0.18s cubic-bezier(0.23, 1, 0.32, 1), background-color 0.2s ease;
}
.agy-cx-power-popover[data-max-power="true"] .agy-cx-ps-fill {
  width: 100% !important;
  background: linear-gradient(90deg, #250e7a 0%, #9700fe 50%, #c775e9 100%);
}
.agy-cx-ps-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  transition: opacity 0.28s ease;
  pointer-events: none;
}
.agy-cx-power-popover[data-max-power="true"] .agy-cx-ps-canvas {
  opacity: 1;
}
.agy-cx-track-particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  opacity: 0;
  transition: opacity 0.28s ease;
}
.agy-cx-power-popover[data-max-power="true"] .agy-cx-track-particles {
  opacity: 1;
}
.agy-cx-track-particle {
  position: absolute;
  top: 0;
  width: 3px;
  height: 3px;
  border-radius: 999px;
  background: #ffffffb8;
  box-shadow: 0 0 5px #ffffff57;
  transition-property: translate;
  transition-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
  will-change: translate, opacity;
}
.agy-cx-ps-ticks {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}
.agy-cx-ps-tick {
  position: absolute;
  top: 50%;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.28);
  transform: translate(-50%, -50%);
  transition: transform 0.14s ease, opacity 0.2s ease;
}
.agy-cx-power-popover[data-max-power="true"] .agy-cx-ps-tick {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.75);
}
.agy-cx-ps-thumb-wrap {
  position: absolute;
  top: 50%;
  left: var(--ps-thumb-left, 50%);
  width: 28px;
  height: 28px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 4;
  transition: left 0.18s cubic-bezier(0.23, 1, 0.32, 1);
}
.agy-cx-ps-thumb {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: #ffffff;
  border: 0.5px solid rgba(0, 0, 0, 0.18);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.42);
  transition: transform 0.16s cubic-bezier(0.23, 1, 0.32, 1);
}
.agy-cx-ps-root:active .agy-cx-ps-thumb {
  transform: scale(1.08);
}
.agy-cx-ps-range {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
  z-index: 5;
}
/* 16-particle radial burst (exact Codex 208387 + 007f3d08d701.css) */
.agy-cx-max-burst {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 76px;
  height: 76px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 3;
}
.agy-cx-max-burst > span {
  --particle-color: #a855f7;
  --particle-end: -50%, calc(-50% - 36px);
  position: absolute;
  top: 50%;
  left: 50%;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--particle-color);
  transform: translate(-50%, -50%) scale(0.2);
  animation: 0.62s cubic-bezier(0.25, 1, 0.5, 1) both agy-cx-particle-burst;
}
.agy-cx-max-burst > span:nth-child(4n+3) { --particle-color: #9666f7; }
.agy-cx-max-burst > span:nth-child(4n+1):not(:first-child) { --particle-color: #7c7cf7; }
.agy-cx-max-burst > span:nth-child(1)  { --particle-end: calc(-50% - 3px),  calc(-50% - 34px); }
.agy-cx-max-burst > span:nth-child(2)  { --particle-end: calc(-50% + 15px), calc(-50% - 29px); animation-delay: 8ms; }
.agy-cx-max-burst > span:nth-child(3)  { --particle-end: calc(-50% + 30px), calc(-50% - 19px); }
.agy-cx-max-burst > span:nth-child(4)  { --particle-end: calc(-50% + 34px), calc(-50% - 2px);  animation-delay: 12ms; }
.agy-cx-max-burst > span:nth-child(5)  { --particle-end: calc(-50% + 26px), calc(-50% + 20px); }
.agy-cx-max-burst > span:nth-child(6)  { --particle-end: calc(-50% + 12px), calc(-50% + 31px); animation-delay: 10ms; }
.agy-cx-max-burst > span:nth-child(7)  { --particle-end: calc(-50% - 6px),  calc(-50% + 34px); }
.agy-cx-max-burst > span:nth-child(8)  { --particle-end: calc(-50% - 22px), calc(-50% + 26px); animation-delay: 14ms; }
.agy-cx-max-burst > span:nth-child(9)  { --particle-end: calc(-50% - 32px), calc(-50% + 9px); }
.agy-cx-max-burst > span:nth-child(10) { --particle-end: calc(-50% - 32px), calc(-50% - 10px); animation-delay: 8ms; }
.agy-cx-max-burst > span:nth-child(11) { --particle-end: calc(-50% - 21px), calc(-50% - 26px); }
.agy-cx-max-burst > span:nth-child(12) { --particle-end: calc(-50% + 7px),  calc(-50% - 24px); animation-delay: 6ms; }
.agy-cx-max-burst > span:nth-child(13) { --particle-end: calc(-50% + 24px), calc(-50% - 9px); }
.agy-cx-max-burst > span:nth-child(14) { --particle-end: calc(-50% + 20px), calc(-50% + 10px); animation-delay: 10ms; }
.agy-cx-max-burst > span:nth-child(15) { --particle-end: calc(-50% - 9px),  calc(-50% + 21px); }
.agy-cx-max-burst > span:nth-child(16) { --particle-end: calc(-50% - 25px), calc(-50% - 5px);  animation-delay: 12ms; }
@keyframes agy-cx-particle-burst {
  0%   { opacity: 0; transform: translate(-50%, -50%) scale(0.25); }
  22%  { opacity: 1; transform: translate(-50%, -50%) scale(1.28); }
  100% { opacity: 0; transform: translate(var(--particle-end)) scale(0.55); }
}

/* ─── Codex Rail "More" Floating Popover (Image 2) ────────────────────── */
#agy-cx-more-menu {
  position: fixed;
  left: 58px;
  z-index: 10060;
  width: 224px;
  padding: 6px;
  background: var(--cx-bg-popover, #212121);
  border: 1px solid var(--cx-card-border, rgba(252, 252, 252, 0.084));
  border-radius: 16px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42);
  color: var(--cx-text, #fcfcfc);
  animation: codex-motion-fade-in 0.15s cubic-bezier(0.23, 1, 0.32, 1) both;
}
.agy-cx-more-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--cx-text, #fcfcfc);
  font-size: 13.5px;
  font-weight: 400;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.12s ease;
}
.agy-cx-more-item:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.08));
}
.agy-cx-more-item svg {
  width: 16px;
  height: 16px;
  color: var(--cx-text-muted, rgba(252, 252, 252, 0.72));
  flex: none;
}

/* ─── Codex Model Picker Popover (Image 3) ────────────────────────────── */
body.agy-theme-codex #agy-claude-model-popover {
  background: var(--cx-bg-popover, #212121) !important;
  border: 1px solid var(--cx-card-border, rgba(252, 252, 252, 0.084)) !important;
  border-radius: 18px !important;
  padding: 8px !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42) !important;
  color: var(--cx-text, #fcfcfc) !important;
}
body.agy-theme-codex #agy-claude-model-popover .agy-model-opt {
  border-radius: 10px !important;
  padding: 9px 12px !important;
  color: var(--cx-text, #fcfcfc) !important;
}
body.agy-theme-codex #agy-claude-model-popover .agy-model-opt-name {
  color: var(--cx-text, #fcfcfc) !important;
}
body.agy-theme-codex #agy-claude-model-popover .agy-model-opt-desc {
  color: var(--cx-text-muted, rgba(252, 252, 252, 0.58)) !important;
}
body.agy-theme-codex #agy-claude-model-popover .agy-model-opt-check {
  color: var(--cx-text-muted, rgba(252, 252, 252, 0.65)) !important;
}
body.agy-theme-codex #agy-claude-model-popover .agy-model-opt:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.07)) !important;
}
body.agy-theme-codex #agy-claude-model-popover .agy-model-opt-check svg {
  color: var(--cx-text, #fcfcfc) !important;
}

/* ─── Codex Searchable Drawer Dropdowns (Projects / Files / Plugins) ──── */
.agy-cx-dropdown {
  position: fixed;
  z-index: 10065;
  width: 264px;
  background: var(--cx-bg-popover, var(--zc-popover, #212121));
  border: 1px solid var(--cx-card-border, var(--zc-border, rgba(252, 252, 252, 0.084)));
  border-radius: 16px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
  color: var(--cx-text, var(--zc-fg, #fcfcfc));
  overflow: hidden;
  animation: codex-motion-fade-in 0.14s cubic-bezier(0.23, 1, 0.32, 1) both;
}
.agy-cx-dd-search-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--cx-border, var(--zc-border-subtle, rgba(252, 252, 252, 0.07)));
}
.agy-cx-dd-search-wrap svg {
  width: 14px;
  height: 14px;
  color: var(--cx-text-dim, var(--zc-fg-muted, rgba(252, 252, 252, 0.48)));
  flex: none;
}
.agy-cx-dd-search {
  flex: 1 1 auto;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--cx-text, var(--zc-fg, #fcfcfc));
  font-size: 13px;
  font-family: inherit;
}
.agy-cx-dd-search::placeholder {
  color: var(--cx-text-dim, var(--zc-fg-muted, rgba(252, 252, 252, 0.44)));
}
.agy-cx-dd-list {
  max-height: 248px;
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.agy-cx-dd-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--cx-text, var(--zc-fg, #f0f0f0));
  font-size: 13px;
  font-weight: 400;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.12s ease;
}
.agy-cx-dd-item:hover,
.agy-cx-dd-item[data-highlighted="true"] {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.08));
}
.agy-cx-dd-item-icon {
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--cx-text-muted, var(--zc-fg-muted, rgba(252, 252, 252, 0.72)));
}
.agy-cx-dd-item-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cx-dd-item-badge {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.08));
  color: var(--cx-text-muted, rgba(252, 252, 252, 0.62));
  flex: none;
}
.agy-cx-dd-item-badge[data-on="true"] {
  background: rgba(23, 187, 113, 0.18);
  color: #4ade80;
}
.agy-cx-dd-empty {
  padding: 14px 10px;
  text-align: center;
  font-size: 12.5px;
  color: var(--cx-text-dim, rgba(252, 252, 252, 0.45));
}
.agy-cx-dd-footer {
  padding: 6px;
  border-top: 1px solid var(--cx-border, var(--zc-border-subtle, rgba(252, 252, 252, 0.07)));
}
.agy-cx-dd-footer-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--cx-text, var(--zc-fg, #ececec));
  font-size: 13px;
  cursor: pointer;
}
.agy-cx-dd-footer-btn:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.08));
}
.agy-cx-stub-btn {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--cx-text-dim, rgba(252, 252, 252, 0.55));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: default;
  opacity: 0.72;
  padding: 0;
}
.agy-cx-stub-btn:hover {
  background: var(--cx-bg-elevated, rgba(255, 255, 255, 0.05));
  color: var(--cx-text-muted, rgba(252, 252, 252, 0.8));
}
.agy-cx-more-item[data-stub="true"] {
  opacity: 0.48;
  cursor: default;
}
.agy-cx-more-item[data-stub="true"]:hover {
  background: transparent;
}
`;
