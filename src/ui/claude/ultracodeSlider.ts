/**
 * Authentic Claude Desktop v4.29.0.0 Cellular-Mosaic Effort Slider Shader
 * Extracted directly from ion-dist.asar (assets/v1/c227f4d5e-Cmyk-YGH.js).
 * Renders Anthropic's 4px rounded-cell Manhattan wavefront mosaic with 5-step
 * discrete energy ramp, breathing hot cells, and purple/blue/pink hue scatter.
 */

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
out vec2 v_uv;
uniform vec2 u_resolution;
void main() {
  v_uv = (a_position * 0.5 + 0.5) * u_resolution;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_fg;
uniform vec3 u_fg2;
uniform float u_seed;

const int MAX_BURSTS = 8;
uniform float u_burstTime[MAX_BURSTS];
uniform vec2  u_burstCenter[MAX_BURSTS];
uniform float u_burstGain[MAX_BURSTS];

uniform float u_fade;
uniform float u_pos;
uniform vec4 u_charge0;
uniform vec4 u_charge1;
uniform float u_bedFill;
uniform vec4 u_tintA;
uniform vec4 u_tintB;
uniform float u_chargeMax;
uniform float u_chargeRamp;
uniform float u_inkFloor;
uniform float u_inkCeil;
uniform float u_energyGain;

in vec2 v_uv;
out vec4 fragColor;

const float CELL_PITCH  = 4.0;
const float CELL_SIZE   = 3.0;
const float CELL_R      = 0.9;
const float SPEED_LO    = 20.0;
const float SPEED_HI    = 36.0;
const float RANGE_LO    = 10.0;
const float RANGE_HI    = 55.0;
const float DENSITY_LO  = 0.30;
const float DENSITY_HI  = 0.85;
const float JITTER      = 0.10;
const float HEAD_GAIN   = 1.25;
const float HEAD_DECAY  = 5.0;
const float BODY_GAIN   = 0.65;
const float BODY_LO     = 3.3;
const float BODY_HI     = 0.77;
const float AMP_LO      = 0.55;
const float MAX_AGE     = 5.0;
const float RAMP_POW    = 1.4;
const float BREATH_DIP  = 0.28;
const float BREATH_BASE = 2.4;
const float BREATH_VARY = 1.4;

float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  float pitch = u_resolution.y / max(round(u_resolution.y / CELL_PITCH), 1.0);
  float cellScale = pitch / CELL_PITCH;
  vec2 cell = floor(v_uv / pitch);
  vec2 cellCenter = (cell + 0.5) * pitch;

  float cellHalf = CELL_SIZE * 0.5 * cellScale;
  float cellR = CELL_R * cellScale;
  vec2 q = abs(v_uv - cellCenter) - vec2(cellHalf - cellR);
  float distC = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - cellR;
  float aa = min(fwidth(v_uv.x), 1.5);
  float cellMask = 1.0 - smoothstep(-aa, aa, distC);
  if (cellMask <= 0.0 && u_bedFill <= 0.0) {
    fragColor = vec4(0.0);
    return;
  }

  float jitter = (hash21(cell + 41.7 + u_seed) - 0.5) * 2.0 * JITTER;
  float vary   = 0.35 + 0.65 * hash21(cell + 13.7 + u_seed);

  float energy = 0.0;
  float charged = 0.0;
  for (int i = 0; i < MAX_BURSTS; i++) {
    float age = u_time - u_burstTime[i];
    if (age < 0.0 || age > MAX_AGE) continue;
    float k = clamp(u_burstGain[i], 0.0, 1.0);

    vec2 originCell = floor(u_burstCenter[i] / pitch);
    float manh = abs(cell.x - originCell.x) + abs(cell.y - originCell.y);

    float range   = mix(RANGE_LO, RANGE_HI, k);
    float falloff = exp(-manh / (range * 0.85));
    float reach   = exp(-max(manh - range, 0.0) * 0.12);
    float speed   = mix(SPEED_LO, SPEED_HI, k);
    float t = age - manh / speed - jitter;
    charged = max(charged, smoothstep(0.0, 0.15, t) * reach);
    if (t < 0.0) continue;

    float rank = hash21(cell + 7.3 + u_seed + u_burstTime[i]);
    if (rank > mix(DENSITY_LO, DENSITY_HI, k)) continue;

    float head = HEAD_GAIN * exp(-t * HEAD_DECAY);
    float body = BODY_GAIN * exp(-t * mix(BODY_LO, BODY_HI, k));
    energy += (head + body) * mix(AMP_LO, 1.0, k) * falloff * reach * vary;
  }

  float lumA = hash21(cell + 8.8 + u_seed);
  float lumB = hash21(cell + 88.8 + u_seed);
  float lumDrift = 0.5 + 0.5 * sin(u_time * 0.35 + lumA * 6.2832);
  float lum = pow(mix(lumA, lumB, lumDrift), 1.9);
  float stream = 0.9 + 0.16 * sin(u_time * 1.3 + cell.x * 0.45 + lumB * 2.0);
  float e = clamp(energy, 0.0, 1.0) * u_fade * mix(0.16, 1.0, lum) * stream * u_energyGain;

  float g = clamp(v_uv.x / max(u_pos * u_resolution.x, 1.0), 0.0, 1.0);
  vec3 chargeColor = mix(u_charge0.rgb, u_charge1.rgb, g);
  float bedMask = mix(u_bedFill, 1.0, cellMask);
  float chargeA = u_chargeMax * pow(g, u_chargeRamp) * charged * u_fade * bedMask * mix(u_charge0.a, u_charge1.a, g);

  float lv = step(0.04, e) + step(0.2, e) + step(0.4, e) + step(0.6, e) + step(0.8, e);
  float alpha = lv <= 0.0 ? 0.0 : mix(u_inkFloor, u_inkCeil, (lv - 1.0) / 4.0);

  if (lv >= 5.0) {
    float period = BREATH_BASE + BREATH_VARY * hash21(cell + 3.1 + u_seed);
    float phase = hash21(cell + 5.5 + u_seed) * 6.2832;
    alpha *= 1.0 - BREATH_DIP * 0.5 * (1.0 + sin(u_time * 6.2832 / period + phase));
  }

  vec3 ink = mix(u_fg2, u_fg, pow(lv / 5.0, RAMP_POW));
  float hueSel = hash21(cell + 27.9 + u_seed);
  ink = mix(ink, u_tintA.rgb, u_tintA.a * smoothstep(0.62, 0.95, hueSel));
  ink = mix(ink, u_tintB.rgb, u_tintB.a * (1.0 - smoothstep(0.05, 0.38, hueSel)));
  float eA = alpha * cellMask;
  vec3 col = ink * eA + chargeColor * chargeA * (1.0 - eA);
  float a = eA + chargeA * (1.0 - eA);
  if (a <= 0.0) {
    fragColor = vec4(0.0);
    return;
  }
  fragColor = vec4(col, a);
}
`;

const QUAD = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
const MAX_BURSTS = 8;

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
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
 * Mounts Claude Desktop 4.29's real WebGL2 cellular-mosaic wavefront shader on a <canvas>.
 * Returns a cleanup callback.
 */
export function attachClaudeMosaicWebGL(canvas: HTMLCanvasElement): () => void {
  if (typeof WebGL2RenderingContext === 'undefined') return () => {};
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
  } catch {
    return () => {};
  }
  if (!gl) return () => {};

  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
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

  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'a_position');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uRes = gl.getUniformLocation(prog, 'u_resolution');
  const uSeed = gl.getUniformLocation(prog, 'u_seed');
  const uPos = gl.getUniformLocation(prog, 'u_pos');
  const uCharge0 = gl.getUniformLocation(prog, 'u_charge0');
  const uCharge1 = gl.getUniformLocation(prog, 'u_charge1');
  const uBedFill = gl.getUniformLocation(prog, 'u_bedFill');
  const uChargeMax = gl.getUniformLocation(prog, 'u_chargeMax');
  const uChargeRamp = gl.getUniformLocation(prog, 'u_chargeRamp');
  const uInkFloor = gl.getUniformLocation(prog, 'u_inkFloor');
  const uInkCeil = gl.getUniformLocation(prog, 'u_inkCeil');
  const uEnergyGain = gl.getUniformLocation(prog, 'u_energyGain');
  const uTintA = gl.getUniformLocation(prog, 'u_tintA');
  const uTintB = gl.getUniformLocation(prog, 'u_tintB');
  const uFg = gl.getUniformLocation(prog, 'u_fg');
  const uFg2 = gl.getUniformLocation(prog, 'u_fg2');
  const uBurstTime = gl.getUniformLocation(prog, 'u_burstTime[0]');
  const uBurstCenter = gl.getUniformLocation(prog, 'u_burstCenter[0]');
  const uBurstGain = gl.getUniformLocation(prog, 'u_burstGain[0]');
  const uFade = gl.getUniformLocation(prog, 'u_fade');

  gl.clearColor(0, 0, 0, 0);
  // Exact yX.dark palette from Claude 4.29 (c227f4d5e-Cmyk-YGH.js)
  gl.uniform3fv(uFg, [0.76, 0.62, 1.0]);   // hot: --cds-text-pro
  gl.uniform3fv(uFg2, [1.0, 1.0, 1.0]);    // cool: #ffffff
  gl.uniform1f(uSeed, Math.random() * 512);
  gl.uniform1f(uPos, 1.0);
  gl.uniform4f(uCharge0, 0.62, 0.50, 0.92, 1.0); // chargedStart
  gl.uniform4f(uCharge1, 0.35, 0.25, 0.60, 1.0); // chargedEnd
  gl.uniform1f(uBedFill, 0.28);
  gl.uniform1f(uChargeMax, 0.95);
  gl.uniform1f(uChargeRamp, 0.72);
  gl.uniform1f(uInkFloor, 0.22);
  gl.uniform1f(uInkCeil, 1.0);
  gl.uniform1f(uEnergyGain, 1.45);
  gl.uniform4f(uTintA, 0.55, 0.72, 1.0, 0.22);
  gl.uniform4f(uTintB, 0.95, 0.55, 0.86, 0.18);

  const burstTimes = new Float32Array(MAX_BURSTS).fill(-1000);
  const burstCenters = new Float32Array(MAX_BURSTS * 2);
  const burstGains = new Float32Array(MAX_BURSTS);
  let burstIdx = 0;
  let cssW = 200;
  let cssH = 24;
  let elapsed = 1.6;
  let lastNow = -1;
  let lastBurstAt = 1.25;
  let nextGap = 0.36;
  let fade = 1.0;
  let rafId = 0;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const fireBurst = (gain: number, posFrac: number, atTime = elapsed) => {
    if (!gl) return;
    burstTimes[burstIdx] = atTime;
    burstCenters[burstIdx * 2] = posFrac * cssW;
    burstCenters[burstIdx * 2 + 1] = cssH * (0.35 + Math.random() * 0.3);
    burstGains[burstIdx] = gain;
    burstIdx = (burstIdx + 1) % MAX_BURSTS;
    gl.uniform1fv(uBurstTime, burstTimes);
    gl.uniform2fv(uBurstCenter, burstCenters);
    gl.uniform1fv(uBurstGain, burstGains);
    if (atTime > lastBurstAt) lastBurstAt = atTime;
  };

  const resize = () => {
    if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(Math.round(rect.width || 200), 1);
    cssH = Math.max(Math.round(rect.height || 24), 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, cssW, cssH);
  };

  const render = (now: number) => {
    if (!gl) return;
    const dt = lastNow < 0 ? 0.016 : Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
    lastNow = now;
    elapsed += dt;
    fade = Math.min(1, fade + dt / 0.45);
    if (elapsed - lastBurstAt > nextGap) {
      nextGap = 0.30 + Math.random() * 0.36;
      fireBurst(0.85 + Math.random() * 0.15, 0.94 + (Math.random() - 0.5) * 0.08);
    }
    const smoothFade = fade * fade * (3 - 2 * fade);
    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uFade, smoothFade);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (!reduced && canvas.isConnected) {
      rafId = window.requestAnimationFrame(render);
    }
  };

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(resize);
    ro.observe(canvas);
  }
  resize();
  // Pre-seed propagating wavefronts so the full bar glows immediately on snap
  fireBurst(1.0, 0.96, 0.35);
  fireBurst(0.95, 0.92, 0.95);
  fireBurst(0.95, 0.97, 1.42);
  if (typeof window.requestAnimationFrame === 'function') {
    rafId = window.requestAnimationFrame(render);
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

export const CLAUDE_ULTRACODE_SLIDER_CSS = `
/* ─── Claude Desktop v4.29 Effort Slider + Cellular Mosaic Max Overlay ─── */
body.agy-theme-claude #agy-claude-effort-popover[data-max-power="true"] #agy-effort-val {
  color: var(--cds-text-pro, #a78bfa) !important;
}
body.agy-theme-claude .agy-effort-rail {
  position: relative !important;
  overflow: hidden !important;
}
body.agy-theme-claude #agy-claude-effort-popover[data-max-power="true"] .agy-effort-rail {
  background: linear-gradient(90deg, #352768 0%, #6846e6 55%, #9d7bff 100%) !important;
  box-shadow: inset 0 0 0 1px rgba(185, 154, 255, 0.35), 0 0 14px rgba(139, 92, 246, 0.35) !important;
}
body.agy-theme-claude .agy-claude-mosaic-wrap {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  overflow: hidden;
  opacity: 0;
  transition: opacity 0.35s ease-out;
  -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 20%);
  mask-image: linear-gradient(to right, transparent 0%, #000 20%);
  mix-blend-mode: plus-lighter;
  z-index: 1;
}
body.agy-theme-claude #agy-claude-effort-popover[data-max-power="true"] .agy-claude-mosaic-wrap {
  opacity: 1;
}
body.agy-theme-claude .agy-claude-mosaic-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
body.agy-theme-claude #agy-effort-val.agy-effort-slide-up {
  display: inline-block;
  animation: agy-cds-effort-flip 0.2s cubic-bezier(0.215, 0.61, 0.355, 1) both;
}
@keyframes agy-cds-effort-flip {
  0% { opacity: 0; transform: translateY(0.45em); filter: blur(1.5px); }
  100% { opacity: 1; transform: translateY(0); filter: blur(0); }
}
`;
