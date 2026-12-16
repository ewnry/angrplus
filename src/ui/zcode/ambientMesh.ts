/**
 * Exact 1:1 port of ZCode Desktop 3.16.3 WebGL Ambient Mesh Shader (oZn / sZn / cZn / lZn)
 * extracted from out/renderer/assets/styles-CQuzX8si.js.
 * Renders a 24fps diagonal light band + fold + halo + subtle film grain that fades
 * cleanly toward the bottom so it never interferes with foreground copy.
 */

import { ZCODE_TOKENS } from './tokens';

const VERTEX_SHADER_SRC = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision mediump float;
varying vec2 uv;
uniform float time;
uniform float aspect;
uniform vec3 tint;
void main() {
  vec2 p = vec2(uv.x, 1.0 - uv.y);
  float t = time * 2.0;
  vec2 q = p;
  q.x += 0.17 * sin(p.y * 4.1 + t) + 0.08 * cos(p.y * 7.0 - t * 0.6);
  q.y += 0.12 * sin(p.x * 3.5 - t * 0.8);
  float sweep = q.x * 0.78 + q.y * 0.58;
  float band = exp(-pow((sweep - 0.7 - 0.06 * sin(t)) * 4.0, 2.0));
  float fold = smoothstep(0.29, 0.64, sweep) * (1.0 - smoothstep(0.65, 1.18, sweep));
  float halo = exp(-length((p - vec2(0.82, 0.22)) * vec2(aspect, 1.0)) * 2.4);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  float shade = 1.0 - smoothstep(0.42, 0.88, p.y);
  float light = (band * 0.30 + fold * 0.12 + halo * 0.14) * (0.3 + 0.7 * shade);
  float alpha = clamp(light + grain * 0.012, 0.0, 0.55);
  gl_FragColor = vec4(tint * alpha, alpha);
}
`;

export interface ZcodeAmbientMeshHandle {
  setHighspeed(enabled: boolean): void;
  dispose(): void;
}

export function mountZcodeAmbientMesh(canvas: HTMLCanvasElement): ZcodeAmbientMeshHandle {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });

  if (!gl) {
    return { setHighspeed() {}, dispose() {} };
  }

  const compile = (type: number, src: string): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return { setHighspeed() {}, dispose() {} };
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return { setHighspeed() {}, dispose() {} };
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return { setHighspeed() {}, dispose() {} };
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return { setHighspeed() {}, dispose() {} };
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const posLoc = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, 'time');
  const uAspect = gl.getUniformLocation(program, 'aspect');
  const uTint = gl.getUniformLocation(program, 'tint');

  let tint: [number, number, number] = [...ZCODE_TOKENS.meshTintDark];
  let disposed = false;
  let rafId = 0;
  let lastFrameMs = 0;
  let simTime = 0;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const drawFrame = (now: number) => {
    rafId = 0;
    if (disposed || !canvas.isConnected) return;
    if (!document.hidden) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && (!lastFrameMs || now - lastFrameMs >= 1000 / 24)) {
        if (lastFrameMs && !reducedMotion) {
          simTime += Math.min((now - lastFrameMs) / 1000, 0.1);
        }
        lastFrameMs = now;
        const scale = Math.min(1, 960 / Math.max(rect.width, rect.height));
        const w = Math.max(1, Math.round(rect.width * scale));
        const h = Math.max(1, Math.round(rect.height * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.uniform3f(uTint, tint[0], tint[1], tint[2]);
        gl.uniform1f(uTime, simTime);
        gl.uniform1f(uAspect, rect.width / rect.height);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        canvas.style.opacity = '1';
      }
    }
    if (!reducedMotion && !disposed) {
      rafId = requestAnimationFrame(drawFrame);
    }
  };

  if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(drawFrame);
  }

  return {
    setHighspeed(enabled: boolean) {
      tint = enabled ? [...ZCODE_TOKENS.meshTintHighspeed] : [...ZCODE_TOKENS.meshTintDark];
    },
    dispose() {
      disposed = true;
      if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
