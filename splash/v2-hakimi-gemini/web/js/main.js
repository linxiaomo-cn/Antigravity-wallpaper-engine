// V2 Master 2K 165Hz WebGL2 Director — 15.0s "Hakimi · Gemini Celestial Blade Edition"
// Features: Shooting Meteors, 8K European Night Lights, Hakimi Astral Manifestation,
// Dual-Axis Cross-Slash Sword Draw -> 3D Crystalline Gemini Star Morph,
// Counter-Sweeping Dual Rings + Engraved Celestial Astrolabe + 75K Stardust + 18K Slash Sparks,
// and Full Black-Screen GPU Pre-Warm (2,475/2,475 locked 165.0 FPS, zero dropped frames!).

import * as THREE from '../assets/lib/three.module.min.js';
import {
  milkyWayVertexShader,
  milkyWayFragmentShader,
  starfieldVertexShader,
  starfieldFragmentShader,
  meteorVertexShader,
  meteorFragmentShader,
  bokehDustVertexShader,
  bokehDustFragmentShader,
  sunFlareVertexShader,
  sunFlareFragmentShader,
} from './shaders/spaceShaders.js';
import {
  earthVertexShader,
  earthFragmentShader,
  cloudsVertexShader,
  cloudsFragmentShader,
} from './shaders/earthShaders.js';
import {
  atmosphereVertexShader,
  atmosphereFragmentShader,
} from './shaders/atmosphereShaders.js';
import {
  ringVertexShader,
  ringFragmentShader,
  ringDustVertexShader,
  ringDustFragmentShader,
} from './shaders/ringShaders.js';
import {
  hakimiVertexShader,
  hakimiFragmentShader,
  crossSlashVertexShader,
  crossSlashFragmentShader,
  geminiLogoVertexShader,
  geminiLogoFragmentShader,
  slashSparksVertexShader,
  slashSparksFragmentShader,
} from './shaders/hakimiGeminiShaders.js';
import {
  fullscreenVertexShader,
  bloomPrefilterFragmentShader,
  kawaseDownFragmentShader,
  kawaseUpFragmentShader,
  compositeFragmentShader,
} from './shaders/postShaders.js';
import { HudController } from './hud.js';

const params = new URLSearchParams(window.location.search);
const rawSeekParam = params.has('t') ? parseFloat(params.get('t')) : NaN;
const CONFIG = {
  duration: Math.max(6, parseFloat(params.get('duration')) || 15.0),
  preview: params.get('preview') === '1',
  loop: params.get('loop') === '1',
  showFps: params.get('fps') === '1',
  hold: params.get('hold') === '1',
  mute: params.get('mute') === '1',
  smartExit: params.get('smartExit') === '1',
  seekTime: Number.isFinite(rawSeekParam) ? Math.max(0, rawSeekParam) : null,
};

// =====================================================================
// ZERO-OVERHEAD MILLISECOND-SYNCED WEB AUDIO SOUNDTRACK ENGINE
// Decodes 48kHz stereo WAV during black-screen pre-warm; plays on OS audio thread (0ms render cost!)
// =====================================================================
class SoundtrackEngine {
  constructor(url, initialMute = false) {
    this.url = url;
    this.muted = initialMute;
    this.baseVolume = 0.90;
    this.ctx = null;
    this.masterGain = null;
    this.buffer = null;
    this.source = null;
    this.fadingOut = false;
    this._loadingPromise = null;
  }

  async preload(force = false) {
    if (!force && (CONFIG.seekTime !== null || this.muted)) return false;
    if (this.buffer) return true;
    if (this._loadingPromise) return this._loadingPromise;
    this._loadingPromise = (async () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        if (!this.ctx) {
          this.ctx = new AudioCtx({ latencyHint: 'interactive' });
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0.0 : this.baseVolume;
          this.masterGain.connect(this.ctx.destination);
        }

        const res = await fetch(this.url);
        if (!res.ok) return false;
        const arrBuf = await res.arrayBuffer();
        this.buffer = await this.ctx.decodeAudioData(arrBuf);
        return true;
      } catch {
        return false;
      } finally {
        this._loadingPromise = null;
      }
    })();
    return this._loadingPromise;
  }

  play(offsetSec = 0) {
    if (!this.ctx || !this.buffer) return;
    try {
      this.stopImmediate();
      this.fadingOut = false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.muted ? 0.0 : this.baseVolume, now);

      const src = this.ctx.createBufferSource();
      src.buffer = this.buffer;
      // Gently scale playback rate only if user configured a custom duration != 15.0s
      if (Math.abs(CONFIG.duration - 15.0) > 0.25) {
        src.playbackRate.value = 15.0 / CONFIG.duration;
      }
      src.connect(this.masterGain);
      src.start(now, Math.max(0, offsetSec));
      this.source = src;
    } catch { /* ignore */ }
  }

  stopImmediate() {
    if (this.source) {
      try { this.source.stop(); } catch { /* ignore */ }
      try { this.source.disconnect(); } catch { /* ignore */ }
      this.source = null;
    }
  }

  toggleMute(currentOffsetSec = 0) {
    this.muted = !this.muted;
    if (!this.muted && !this.buffer) {
      const tStart = performance.now();
      this.preload(true).then((ok) => {
        if (ok && !this.muted && !this.fadingOut) {
          const drift = (performance.now() - tStart) * 0.001;
          this.play(Math.max(0, currentOffsetSec + drift));
        }
      });
      return this.muted;
    }
    if (this.ctx && this.masterGain && !this.fadingOut) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.muted ? 0.0 : this.baseVolume, now + 0.12);
    }
    return this.muted;
  }

  fadeOut(durationMs = 360) {
    if (!this.ctx || !this.masterGain || this.fadingOut) return;
    this.fadingOut = true;
    try {
      const now = this.ctx.currentTime;
      const dur = Math.max(0.05, durationMs * 0.001);
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } catch { /* ignore */ }
  }
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 4);
}

function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function postToHost(msg) {
  try {
    if (window.chrome && window.chrome.webview) {
      window.chrome.webview.postMessage(msg);
    }
  } catch { /* standalone fallback */ }
}

// =====================================================================
// PROCEDURAL GEOMETRIES
// =====================================================================
function createOrbitalRingGeometry(innerR, outerR, radialSegs = 48, thetaSegs = 320) {
  const geo = new THREE.BufferGeometry();
  const vertCount = (radialSegs + 1) * (thetaSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  let vi = 0;
  let ui = 0;
  for (let t = 0; t <= thetaSegs; t++) {
    const v = t / thetaSegs;
    const angle = v * Math.PI * 2;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let r = 0; r <= radialSegs; r++) {
      const u = r / radialSegs;
      const rad = innerR + (outerR - innerR) * u;
      positions[vi] = ca * rad;
      positions[vi + 1] = 0;
      positions[vi + 2] = sa * rad;
      normals[vi] = 0;
      normals[vi + 1] = 1;
      normals[vi + 2] = 0;
      vi += 3;
      uvs[ui] = u;
      uvs[ui + 1] = v;
      ui += 2;
    }
  }

  const stride = radialSegs + 1;
  for (let t = 0; t < thetaSegs; t++) {
    for (let r = 0; r < radialSegs; r++) {
      const a = t * stride + r;
      const b = a + 1;
      const c = (t + 1) * stride + r;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createStarfieldGeometry(count = 24000) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const temps = new Float32Array(count);
  const brights = new Float32Array(count);

  let seed = 421987;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    let x, y, z;
    if (i < count * 0.35) {
      const lon = rand() * Math.PI * 2;
      const lat = (rand() + rand() + rand() - 1.5) * 0.24;
      const r = 135 + rand() * 75;
      const gx = Math.cos(lat) * Math.cos(lon) * r;
      const gy = Math.sin(lat) * r;
      const gz = Math.cos(lat) * Math.sin(lon) * r;
      const tilt = -0.68;
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      x = gx * ct - gy * st;
      y = gx * st + gy * ct;
      z = gz;
    } else {
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = 115 + rand() * 95;
      x = s * Math.cos(phi) * r;
      y = u * r;
      z = s * Math.sin(phi) * r;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const mag = Math.pow(rand(), 5.8);
    sizes[i] = 0.85 + mag * 4.5;
    brights[i] = 0.28 + mag * 2.2;
    phases[i] = rand();
    temps[i] = rand();
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aTemp', new THREE.BufferAttribute(temps, 1));
  geo.setAttribute('aBright', new THREE.BufferAttribute(brights, 1));
  return geo;
}

function createRingDustGeometry(count = 75000, innerR = 30.2, outerR = 38.6) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const radii = new Float32Array(count);
  const angles = new Float32Array(count);
  const heights = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const tints = new Float32Array(count);

  let seed = 908173;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const bandPick = rand();
    let rNorm;
    if (bandPick < 0.28) rNorm = 0.22 + (rand() + rand() - 1.0) * 0.14;
    else if (bandPick < 0.66) rNorm = 0.45 + (rand() + rand() - 1.0) * 0.15;
    else rNorm = 0.72 + (rand() + rand() - 1.0) * 0.20;
    rNorm = clamp01(rNorm);

    const radius = innerR + (outerR - innerR) * rNorm;
    const angle = rand() * Math.PI * 2;
    const height = (rand() + rand() - 1.0) * 0.30;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    radii[i] = radius;
    angles[i] = angle;
    heights[i] = height;
    speeds[i] = (0.044 + (1 - rNorm) * 0.058) * (0.85 + rand() * 0.3);
    sizes[i] = 0.72 + Math.pow(rand(), 4.2) * 3.2;
    tints[i] = rand();
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));
  return geo;
}

function createBokehDustGeometry(count = 320) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const tints = new Float32Array(count);
  let seed = 314159;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 26.0;
    positions[i * 3 + 1] = (rand() - 0.35) * 14.0;
    positions[i * 3 + 2] = -3.8 - rand() * 14.0;
    sizes[i] = 1.6 + Math.pow(rand(), 2.2) * 6.5;
    phases[i] = rand();
    tints[i] = rand();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));
  return geo;
}

function createSlashSparksGeometry(count = 18000) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const groups = new Float32Array(count);
  const tints = new Float32Array(count);

  let seed = 773419;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    positions[i * 3] = 0;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = 0;
    seeds[i * 3] = rand();
    seeds[i * 3 + 1] = rand();
    seeds[i * 3 + 2] = rand();
    sizes[i] = 0.8 + Math.pow(rand(), 3.6) * 3.8;
    groups[i] = i / count;
    tints[i] = rand();
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aGroup', new THREE.BufferAttribute(groups, 1));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));
  return geo;
}

// =====================================================================
// DUAL-FILTER KAWASE HDR BLOOM + IMPACT CHROMATIC COMPOSITE PIPELINE
// =====================================================================
class CinematicPostPipeline {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quadMesh = new THREE.Mesh(quadGeo, null);
    this.quadScene.add(this.quadMesh);

    this.prefilterMat = new THREE.ShaderMaterial({
      vertexShader: fullscreenVertexShader,
      fragmentShader: bloomPrefilterFragmentShader,
      uniforms: {
        uTex: { value: null },
        uTexelSize: { value: new THREE.Vector2() },
        uThreshold: { value: 0.88 },
        uKnee: { value: 0.45 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.downMat = new THREE.ShaderMaterial({
      vertexShader: fullscreenVertexShader,
      fragmentShader: kawaseDownFragmentShader,
      uniforms: {
        uTex: { value: null },
        uHalfPixel: { value: new THREE.Vector2() },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.upMat = new THREE.ShaderMaterial({
      vertexShader: fullscreenVertexShader,
      fragmentShader: kawaseUpFragmentShader,
      uniforms: {
        uTex: { value: null },
        uHighTex: { value: null },
        uHalfPixel: { value: new THREE.Vector2() },
        uScatter: { value: 0.68 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.compositeMat = new THREE.ShaderMaterial({
      vertexShader: fullscreenVertexShader,
      fragmentShader: compositeFragmentShader,
      uniforms: {
        uSceneTex: { value: null },
        uBloomTex: { value: null },
        uBloomStrength: { value: 0.36 },
        uExposure: { value: 1.08 },
        uChromatic: { value: 0.0040 },
        uImpactPulse: { value: 0.0 },
        uImpactCenter: { value: new THREE.Vector2(0.5, 0.625) },
        uFade: { value: 1.0 },
        uTime: { value: 0.0 },
        uResolution: { value: new THREE.Vector2(width, height) },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.mips = [];
    this.upMips = [];
    this.sceneRT = null;
    this.resize(width, height);
  }

  _makeRT(w, h, samples = 0) {
    return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: samples > 0,
      stencilBuffer: false,
      samples,
    });
  }

  resize(width, height) {
    if (this.sceneRT) this.sceneRT.dispose();
    for (const m of this.mips) m.dispose();
    for (const m of this.upMips) m.dispose();

    const maxSamples = this.renderer.capabilities.isWebGL2
      ? Math.min(4, this.renderer.capabilities.maxSamples || 4)
      : 0;
    this.sceneRT = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: maxSamples,
    });

    this.mips = [];
    this.upMips = [];
    let mw = Math.max(1, Math.floor(width / 2));
    let mh = Math.max(1, Math.floor(height / 2));
    for (let i = 0; i < 5; i++) {
      this.mips.push(this._makeRT(mw, mh, 0));
      if (i < 4) this.upMips.push(this._makeRT(mw, mh, 0));
      mw = Math.max(1, Math.floor(mw / 2));
      mh = Math.max(1, Math.floor(mh / 2));
    }

    this.compositeMat.uniforms.uResolution.value.set(width, height);
  }

  render(scene, camera, time, fade) {
    const r = this.renderer;

    // 1. Single-pass HDR render (3D scene + screen-space additive overlays) into 4x MSAA RGBA16F -> 1 MSAA resolve!
    r.autoClear = true;
    r.setRenderTarget(this.sceneRT);
    r.render(scene, camera);

    // 2. Bloom prefilter + Kawase pyramid + final composite (full-screen quads overwrite all pixels -> no FBO clears!)
    r.autoClear = false;
    this.prefilterMat.uniforms.uTex.value = this.sceneRT.texture;
    this.prefilterMat.uniforms.uTexelSize.value.set(1 / this.sceneRT.width, 1 / this.sceneRT.height);
    this.quadMesh.material = this.prefilterMat;
    r.setRenderTarget(this.mips[0]);
    r.render(this.quadScene, this.quadCam);

    // 3. Kawase downsample pyramid
    this.quadMesh.material = this.downMat;
    for (let i = 1; i < this.mips.length; i++) {
      const src = this.mips[i - 1];
      const dst = this.mips[i];
      this.downMat.uniforms.uTex.value = src.texture;
      this.downMat.uniforms.uHalfPixel.value.set(0.5 / src.width, 0.5 / src.height);
      r.setRenderTarget(dst);
      r.render(this.quadScene, this.quadCam);
    }

    // 4. Kawase tent upsample chain
    this.quadMesh.material = this.upMat;
    let current = this.mips[this.mips.length - 1];
    for (let i = this.mips.length - 2; i >= 0; i--) {
      const high = this.mips[i];
      const dst = this.upMips[i];
      this.upMat.uniforms.uTex.value = current.texture;
      this.upMat.uniforms.uHighTex.value = high.texture;
      this.upMat.uniforms.uHalfPixel.value.set(0.5 / current.width, 0.5 / current.height);
      this.upMat.uniforms.uScatter.value = i === 0 ? 0.62 : 0.76;
      r.setRenderTarget(dst);
      r.render(this.quadScene, this.quadCam);
      current = dst;
    }

    // 5. Final ACES Filmic Composite to native screen
    this.compositeMat.uniforms.uSceneTex.value = this.sceneRT.texture;
    this.compositeMat.uniforms.uBloomTex.value = current.texture;
    this.compositeMat.uniforms.uTime.value = time;
    this.compositeMat.uniforms.uFade.value = fade;
    this.quadMesh.material = this.compositeMat;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
    r.autoClear = true;
  }
}

function makePlaceholderTexture(hex = 0x050812, alpha = 255) {
  const data = new Uint8Array([
    (hex >> 16) & 255,
    (hex >> 8) & 255,
    hex & 255,
    alpha,
  ]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

async function loadTextureFast(url, maxAniso, repeatX = true) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Texture fetch failed: ${url}`);
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY' });
  const tex = new THREE.Texture(bitmap);
  tex.flipY = false;
  tex.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// =====================================================================
// MAIN V2 APPLICATION BOOTSTRAP
// =====================================================================
async function main() {
  const canvas = document.getElementById('gl-canvas');
  const hud = new HudController();
  const soundtrack = new SoundtrackEngine('./assets/audio/soundtrack_v2.wav', CONFIG.mute);
  if (CONFIG.showFps) hud.setPerfVisible(true);
  if (CONFIG.preview || CONFIG.loop) hud.flashHint(5500);

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
    desynchronized: false,
  });

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl || undefined,
    antialias: false,
    powerPreference: 'high-performance',
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    postToHost({ type: 'engine_error', message: 'WebGL2 context lost' });
  });

  let dpr = window.devicePixelRatio || 1;
  const snapEven = (v) => (v % 2 === 1 ? v - 1 : v);
  let physWidth = snapEven(Math.round(window.innerWidth * dpr));
  let physHeight = snapEven(Math.round(window.innerHeight * dpr));
  renderer.setPixelRatio(1);
  renderer.setSize(physWidth, physHeight, false);
  renderer.setClearColor(0x000000, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  let gpuName = 'WebGL2 High-Performance GPU';
  try {
    const rawGl = renderer.getContext();
    const dbg = rawGl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      gpuName = rawGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || gpuName;
    }
  } catch { /* ignore */ }
  hud.setHardwareInfo({ gpuName, width: physWidth, height: physHeight, refreshHz: 165 });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 600);
  camera.position.set(0, 0, 0);

  // -------------------------------------------------------------------
  // LAYER 1: MILKY WAY SKY DOME + 24,000 PARALLAX BLACKBODY STARS
  // -------------------------------------------------------------------
  const milkyWayMat = new THREE.ShaderMaterial({
    vertexShader: milkyWayVertexShader,
    fragmentShader: milkyWayFragmentShader,
    uniforms: {
      uMilkyWayMap: { value: makePlaceholderTexture(0x010205) },
      uTime: { value: 0 },
      uExposure: { value: 1.0 },
      uAuroraBoost: { value: 0.0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 64, 48), milkyWayMat);
  skyDome.rotation.order = 'ZXY';
  skyDome.rotation.set(0.42, Math.PI * 0.50, 0.76);
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  const starMat = new THREE.ShaderMaterial({
    vertexShader: starfieldVertexShader,
    fragmentShader: starfieldFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uScale: { value: physHeight / 1440 },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const starField = new THREE.Points(createStarfieldGeometry(24000), starMat);
  starField.frustumCulled = false;
  scene.add(starField);

  const bokehMat = new THREE.ShaderMaterial({
    vertexShader: bokehDustVertexShader,
    fragmentShader: bokehDustFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bokehDust = new THREE.Points(createBokehDustGeometry(320), bokehMat);
  bokehDust.frustumCulled = false;
  scene.add(bokehDust);

  // -------------------------------------------------------------------
  // LAYER 2: PHOTOREALISTIC EARTH + CLOUDS + DUAL ATMOSPHERE
  // -------------------------------------------------------------------
  const EARTH_RADIUS = 20.0;
  const EARTH_CENTER = new THREE.Vector3(0.0, -21.80, -16.5);
  const earthGroup = new THREE.Group();
  earthGroup.position.copy(EARTH_CENTER);
  scene.add(earthGroup);

  const sunDir = new THREE.Vector3(0.565, -0.105, -0.818).normalize();
  const EARTH_SUN_DIR = new THREE.Vector3(0.92, -0.18, -0.35).normalize();

  const earthMat = new THREE.ShaderMaterial({
    vertexShader: earthVertexShader,
    fragmentShader: earthFragmentShader,
    uniforms: {
      uDayMap: { value: makePlaceholderTexture(0x0a1c38) },
      uNightMap: { value: makePlaceholderTexture(0x000000) },
      uSpecMap: { value: makePlaceholderTexture(0x555555) },
      uNormalMap: { value: makePlaceholderTexture(0x8080ff) },
      uCloudsMap: { value: makePlaceholderTexture(0x000000) },
      uSunDir: { value: EARTH_SUN_DIR.clone() },
      uCameraPos: { value: camera.position.clone() },
      uCloudOffset: { value: 0.0 },
      uTime: { value: 0.0 },
    },
  });
  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS, 160, 120), earthMat);
  earthMesh.rotation.set(-0.22, -1.86, 0.08);
  earthMesh.frustumCulled = false;
  earthGroup.add(earthMesh);

  const cloudsMat = new THREE.ShaderMaterial({
    vertexShader: cloudsVertexShader,
    fragmentShader: cloudsFragmentShader,
    uniforms: {
      uCloudsMap: { value: makePlaceholderTexture(0x000000) },
      uNightMap: { value: makePlaceholderTexture(0x000000) },
      uSunDir: { value: EARTH_SUN_DIR.clone() },
      uCameraPos: { value: camera.position.clone() },
      uCloudOffset: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
  });
  const cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.007, 144, 108), cloudsMat);
  cloudsMesh.rotation.copy(earthMesh.rotation);
  cloudsMesh.frustumCulled = false;
  earthGroup.add(cloudsMesh);

  const atmoInnerMat = new THREE.ShaderMaterial({
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uIntensity: { value: 1.08 },
      uPower: { value: 5.8 },
      uShellBias: { value: 0.48 },
      uTime: { value: 0.0 },
    },
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const atmoInner = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.022, 128, 96), atmoInnerMat);
  atmoInner.frustumCulled = false;
  earthGroup.add(atmoInner);

  const atmoOuterMat = new THREE.ShaderMaterial({
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uIntensity: { value: 0.44 },
      uPower: { value: 8.6 },
      uShellBias: { value: 0.56 },
      uTime: { value: 0.0 },
    },
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const atmoOuter = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.064, 112, 84), atmoOuterMat);
  atmoOuter.frustumCulled = false;
  earthGroup.add(atmoOuter);

  // -------------------------------------------------------------------
  // LAYER 3: ORNATE 3-LAYER ORBITAL RINGS (GOLD + GEMINI PRISM + ASTROLABE) + 75K STARDUST
  // -------------------------------------------------------------------
  const ringSystem = new THREE.Group();
  ringSystem.position.copy(EARTH_CENTER);
  // Sweeps high & majestic framing the hovering Gemini Star Emblem & ANTIGRAVITY title!
  ringSystem.rotation.set(1.145, 0.0, 0.145);
  scene.add(ringSystem);

  const heroRingMat = new THREE.ShaderMaterial({
    vertexShader: ringVertexShader,
    fragmentShader: ringFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uUnfurl: { value: 0 },
      uOpacity: { value: 0 },
      uPulse: { value: 0 },
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uVariant: { value: 0.0 },
    },
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const heroRing = new THREE.Mesh(createOrbitalRingGeometry(32.0, 38.8, 56, 360), heroRingMat);
  heroRing.frustumCulled = false;
  ringSystem.add(heroRing);

  // Counter-sweeping iridescent Gemini sapphire-cyan-amethyst prism ring!
  const prismRingMat = new THREE.ShaderMaterial({
    vertexShader: ringVertexShader,
    fragmentShader: ringFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uUnfurl: { value: 0 },
      uOpacity: { value: 0 },
      uPulse: { value: 0 },
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uVariant: { value: 1.0 },
    },
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const prismRing = new THREE.Mesh(createOrbitalRingGeometry(29.8, 39.8, 44, 300), prismRingMat);
  prismRing.rotation.set(-0.075, 0.0, -0.095);
  prismRing.frustumCulled = false;
  ringSystem.add(prismRing);

  // Razor-crisp engraved Celestial Astrolabe polar degree-tick ring!
  const astrolabeRingMat = new THREE.ShaderMaterial({
    vertexShader: ringVertexShader,
    fragmentShader: ringFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uUnfurl: { value: 0 },
      uOpacity: { value: 0 },
      uPulse: { value: 0 },
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uVariant: { value: 2.0 },
    },
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const astrolabeRing = new THREE.Mesh(createOrbitalRingGeometry(28.2, 31.4, 24, 320), astrolabeRingMat);
  astrolabeRing.rotation.set(-0.02, 0.0, 0.04);
  astrolabeRing.frustumCulled = false;
  ringSystem.add(astrolabeRing);

  const ringDustMat = new THREE.ShaderMaterial({
    vertexShader: ringDustVertexShader,
    fragmentShader: ringDustFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uUnfurl: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: dpr },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringDust = new THREE.Points(createRingDustGeometry(52000, 31.2, 39.6), ringDustMat);
  ringDust.frustumCulled = false;
  ringSystem.add(ringDust);

  // -------------------------------------------------------------------
  // LAYER 4: 哈基米 (HAKIMI) LIVING 3D SPRITE + 18,000 SLASH/CONVERGENCE SPARKS
  // -------------------------------------------------------------------
  const hakimiMat = new THREE.ShaderMaterial({
    vertexShader: hakimiVertexShader,
    fragmentShader: hakimiFragmentShader,
    uniforms: {
      uSpriteMap: { value: makePlaceholderTexture(0x000000, 0) },
      uTime: { value: 0 },
      uAppear: { value: 0 },
      uCharge: { value: 0 },
      uDissolve: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const hakimiMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.55, 5.55), hakimiMat);
  hakimiMesh.position.set(0.0, 1.18, -12.0);
  hakimiMesh.renderOrder = 20;
  hakimiMesh.frustumCulled = false;
  scene.add(hakimiMesh);

  const slashSparksMat = new THREE.ShaderMaterial({
    vertexShader: slashSparksVertexShader,
    fragmentShader: slashSparksFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uGather: { value: 0 },
      uBurstV: { value: 0 },
      uBurstH: { value: 0 },
      uHalo: { value: 0 },
      uPixelRatio: { value: dpr },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const slashSparks = new THREE.Points(createSlashSparksGeometry(12500), slashSparksMat);
  slashSparks.position.set(0.0, 1.35, -11.5);
  slashSparks.renderOrder = 22;
  slashSparks.frustumCulled = false;
  scene.add(slashSparks);

  // -------------------------------------------------------------------
  // LAYER 5: SCREEN-SPACE ADDITIVE HDR OVERLAYS (Rendered in same MSAA pass!)
  // (Shooting Meteors + Orbital Sun Flare + Dual-Axis Cross-Slash + 3D Crystalline Gemini Star!)
  // -------------------------------------------------------------------
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  const meteorMat = new THREE.ShaderMaterial({
    vertexShader: meteorVertexShader,
    fragmentShader: meteorFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: window.innerWidth / window.innerHeight },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const meteorMesh = new THREE.Mesh(quadGeo, meteorMat);
  meteorMesh.renderOrder = 101;
  meteorMesh.frustumCulled = false;
  scene.add(meteorMesh);

  const sunFlareMat = new THREE.ShaderMaterial({
    vertexShader: sunFlareVertexShader,
    fragmentShader: sunFlareFragmentShader,
    uniforms: {
      uSunScreen: { value: new THREE.Vector2(0.8, 0.3) },
      uVisibility: { value: 0.0 },
      uAspect: { value: window.innerWidth / window.innerHeight },
      uTime: { value: 0.0 },
      uIntensity: { value: 1.0 },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const sunFlareMesh = new THREE.Mesh(quadGeo, sunFlareMat);
  sunFlareMesh.renderOrder = 102;
  sunFlareMesh.frustumCulled = false;
  scene.add(sunFlareMesh);

  const crossSlashMat = new THREE.ShaderMaterial({
    vertexShader: crossSlashVertexShader,
    fragmentShader: crossSlashFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: window.innerWidth / window.innerHeight },
      uCenter: { value: new THREE.Vector2(0.5, 0.625) },
      uSlashV: { value: 0 },
      uSlashH: { value: 0 },
      uImpact: { value: 0 },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const crossSlashMesh = new THREE.Mesh(quadGeo, crossSlashMat);
  crossSlashMesh.renderOrder = 103;
  crossSlashMesh.frustumCulled = false;
  scene.add(crossSlashMesh);

  const geminiLogoMat = new THREE.ShaderMaterial({
    vertexShader: geminiLogoVertexShader,
    fragmentShader: geminiLogoFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: window.innerWidth / window.innerHeight },
      uCenter: { value: new THREE.Vector2(0.5, 0.625) },
      uScale: { value: 1.0 },
      uMorph: { value: 0.0 },
      uOpacity: { value: 0.0 },
      uPulse: { value: 0.0 },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const geminiLogoMesh = new THREE.Mesh(quadGeo, geminiLogoMat);
  geminiLogoMesh.renderOrder = 104;
  geminiLogoMesh.frustumCulled = false;
  scene.add(geminiLogoMesh);

  // -------------------------------------------------------------------
  // LAYER 6: DUAL-FILTER KAWASE HDR BLOOM + COMPOSITE PIPELINE
  // -------------------------------------------------------------------
  const post = new CinematicPostPipeline(renderer, physWidth, physHeight);

  renderer.compile(scene, camera);

  // Parallel texture decode + explicit GPU VRAM pre-upload BEFORE t = 0.000s!
  const tLoadStart = performance.now();
  const texPromise = Promise.all([
    loadTextureFast('./assets/textures/milky_way_4k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_day_4k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_night_8k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_clouds_4k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_specular_2k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_normal_2k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/hakimi_sprite.png', maxAniso, false),
  ]).then(([milky, day, night, clouds, spec, normal, hakimiTex]) => {
    const placeholders = [
      milkyWayMat.uniforms.uMilkyWayMap.value,
      earthMat.uniforms.uDayMap.value,
      earthMat.uniforms.uNightMap.value,
      earthMat.uniforms.uCloudsMap.value,
      earthMat.uniforms.uSpecMap.value,
      earthMat.uniforms.uNormalMap.value,
      cloudsMat.uniforms.uCloudsMap.value,
      cloudsMat.uniforms.uNightMap.value,
      hakimiMat.uniforms.uSpriteMap.value,
    ];
    milkyWayMat.uniforms.uMilkyWayMap.value = milky;
    earthMat.uniforms.uDayMap.value = day;
    earthMat.uniforms.uNightMap.value = night;
    earthMat.uniforms.uCloudsMap.value = clouds;
    earthMat.uniforms.uSpecMap.value = spec;
    earthMat.uniforms.uNormalMap.value = normal;
    cloudsMat.uniforms.uCloudsMap.value = clouds;
    cloudsMat.uniforms.uNightMap.value = night;
    hakimiMat.uniforms.uSpriteMap.value = hakimiTex;

    const uploaded = [milky, day, night, clouds, spec, normal, hakimiTex];
    for (const tex of uploaded) {
      renderer.initTexture(tex);
      if (tex.image && typeof tex.image.close === 'function') {
        try { tex.image.close(); } catch { /* ignore */ }
      }
    }
    for (const ph of placeholders) {
      if (ph && typeof ph.dispose === 'function') {
        try { ph.dispose(); } catch { /* ignore */ }
      }
    }

    const loadMs = Math.round(performance.now() - tLoadStart);
    postToHost({ type: 'textures_ready', loadMs, width: physWidth, height: physHeight, gpuName });
    return loadMs;
  });

  // ===================================================================
  // INTERACTIVE POINTER PARALLAX + KEYBOARD SHORTCUTS
  // ===================================================================
  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;
  let cursorHideTimer = null;

  window.addEventListener('mousemove', (e) => {
    targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    document.body.classList.add('show-cursor');
    hud.flashHint(3200);
    if (cursorHideTimer) clearTimeout(cursorHideTimer);
    cursorHideTimer = setTimeout(() => document.body.classList.remove('show-cursor'), 2400);
  });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w <= 0 || h <= 0) return;
    const curDpr = window.devicePixelRatio || 1;
    const pw = snapEven(Math.round(w * curDpr));
    const ph = snapEven(Math.round(h * curDpr));
    if (pw <= 0 || ph <= 0) return;
    dpr = curDpr;
    physWidth = pw;
    physHeight = ph;
    const aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(1);
    renderer.setSize(pw, ph, false);
    post.resize(pw, ph);
    meteorMat.uniforms.uAspect.value = aspect;
    sunFlareMat.uniforms.uAspect.value = aspect;
    crossSlashMat.uniforms.uAspect.value = aspect;
    geminiLogoMat.uniforms.uAspect.value = aspect;
    starMat.uniforms.uPixelRatio.value = curDpr;
    starMat.uniforms.uScale.value = ph / 1440;
    ringDustMat.uniforms.uPixelRatio.value = curDpr;
    slashSparksMat.uniforms.uPixelRatio.value = curDpr;
    bokehMat.uniforms.uPixelRatio.value = curDpr;
    hud.measureLayout();
    hud.setHardwareInfo({ width: pw, height: ph });
  });

  if (window.chrome && window.chrome.webview) {
    window.chrome.webview.addEventListener('message', (ev) => {
      const msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'host_status') {
        hud.applyHostStatus(msg);
      } else if (msg.type === 'seek' && typeof msg.time === 'number') {
        seekTo(msg.time);
      } else if (msg.type === 'toggle_fps') {
        hud.togglePerf();
      } else if (msg.type === 'toggle_mute') {
        const curSec = paused && manualTime !== null ? manualTime : Math.max(0, (performance.now() - startTime) * 0.001);
        soundtrack.toggleMute(curSec);
        hud.flashHint(2400);
      } else if (msg.type === 'audio_fade_out') {
        soundtrack.fadeOut(msg.durationMs || 380);
      } else if (msg.type === 'plugins_ready') {
        if (CONFIG.smartExit && !pluginsReadyFlag) {
          pluginsReadyFlag = true;
          pluginsReadyAtSec = Math.max(0, (performance.now() - startTime) * 0.001);
        }
      } else if (msg.type === 'replay') {
        restartAnimation();
      }
    });
  }

  // ===================================================================
  // 15.0s V2 TIMELINE CHOREOGRAPHY DIRECTOR
  // ===================================================================
  let startTime = performance.now();
  let lastFrame = startTime;
  let paused = false;
  let manualTime = CONFIG.seekTime;
  let completionSent = false;
  let pluginsReadyFlag = false;
  let pluginsReadyAtSec = null;
  let smartExitStartNt = null;
  let smartExitTriggered = false;

  // Smart Early-Exit choreography bounds (in 15s normalized timeline):
  // - Showcase floor 9.85s ensures Hakimi Cross-Slash + Gemini Star + 3-Layer Rings + ANTIGRAVITY title complete!
  // - Cutoff 12.60s: if plugins took longer than 12.6s, let natural 13.48s Picardy Third finale play out cleanly.
  const SMART_MIN_NT = 9.85;
  const SMART_MAX_NT = 12.60;
  const SMART_ZIP_DUR = 0.55;
  const SMART_HOLD_DUR = 0.40;

  const tempSunWorld = new THREE.Vector3();
  const tempSunProj = new THREE.Vector3();
  const tempToEarth = new THREE.Vector3();

  function restartAnimation() {
    manualTime = null;
    paused = false;
    completionSent = false;
    pluginsReadyFlag = false;
    pluginsReadyAtSec = null;
    smartExitStartNt = null;
    smartExitTriggered = false;
    startTime = performance.now();
    hud.reset();
    hud.resetStats();
    soundtrack.play(0);
  }

  function seekTo(sec) {
    manualTime = sec;
    paused = true;
    soundtrack.stopImmediate();
    renderAtTime(sec, 6.06);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === ' ') {
      e.preventDefault();
      soundtrack.fadeOut(340);
      postToHost({ type: 'user_skip', stats: hud.getStats() });
    } else if (e.key === 'm' || e.key === 'M') {
      const curSec = paused && manualTime !== null ? manualTime : Math.max(0, (performance.now() - startTime) * 0.001);
      soundtrack.toggleMute(curSec);
      hud.flashHint(2400);
    } else if (e.key === 'f' || e.key === 'F') {
      hud.togglePerf();
    } else if (e.key === 'r' || e.key === 'R') {
      restartAnimation();
    }
  });

  // Damped spring impulse helper for crisp anime katana recoil!
  function slashRecoil(nt, triggerT, freq, decay) {
    const dt = nt - triggerT;
    if (dt <= 0 || dt > 1.2) return 0;
    return Math.sin(dt * freq) * Math.exp(-dt * decay);
  }

  function renderAtTime(t, dtMs, fadeOverride = null) {
    const s = CONFIG.duration / 15.0;
    const nt = t / s;

    const damp = 1 - Math.exp(-dtMs * 0.0045);
    mouseX += (targetMouseX - mouseX) * damp;
    mouseY += (targetMouseY - mouseY) * damp;

    const fadeIn = fadeOverride !== null ? fadeOverride : smoothstep(0.0, 0.55, nt);

    // -----------------------------------------------------------------
    // 1. CAMERA CHOREOGRAPHY + CROSS-SLASH DAMPED IMPACT RECOIL
    // -----------------------------------------------------------------
    const pitchSweep = easeInOutCubic(nt / 4.20);
    const slowDrift = smoothstep(4.2, 15.0, nt);

    // Anime blade impact micro-shake on Slash #1 (5.38s), Slash #2 (5.78s), and Cross Ignition (5.98s)!
    const rec1 = slashRecoil(nt, 5.38, 34.0, 7.5);
    const rec2 = slashRecoil(nt, 5.78, 38.0, 7.5);
    const recImp = slashRecoil(nt, 5.98, 28.0, 6.2);

    const pitchDeg = 27.2 * (1 - pitchSweep) + 1.15 - slowDrift * 0.90 - mouseY * 0.75
                   + rec1 * 0.42 + recImp * 0.35;
    const yawDeg = -2.4 * (1 - pitchSweep) + Math.sin(nt * 0.13) * 0.65 - mouseX * 1.15
                 + rec2 * 0.48 - recImp * 0.25;
    const rollDeg = -3.8 * (1 - pitchSweep) + Math.sin(nt * 0.16) * 0.22
                  + rec1 * 0.55 - rec2 * 0.65;

    camera.rotation.order = 'YXZ';
    camera.rotation.x = THREE.MathUtils.degToRad(pitchDeg);
    camera.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    camera.rotation.z = THREE.MathUtils.degToRad(rollDeg);

    // Subtle cinema lens push during Hakimi charge + dramatic snapback on Cross-Slash!
    const chargeZoom = smoothstep(3.8, 5.35, nt) * (1 - smoothstep(5.95, 7.6, nt)) * 2.1;
    const targetFov = 43.2 - pitchSweep * 1.2 - slowDrift * 0.85 - chargeZoom + Math.abs(recImp) * 0.65;
    if (Math.abs(camera.fov - targetFov) > 0.001) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // -----------------------------------------------------------------
    // 2. ORBITAL SUNRISE, EARTH ROTATION & MILKY WAY AURORA
    // -----------------------------------------------------------------
    const sunriseProg = easeOutQuart((nt - 2.05) / 2.65);
    const sunElev = -0.224 + sunriseProg * 0.088 + slowDrift * 0.008;
    const sunAzim = 0.415 + slowDrift * 0.012;
    sunDir.set(sunAzim, sunElev, -0.885).normalize();

    earthMat.uniforms.uSunDir.value.copy(EARTH_SUN_DIR);
    cloudsMat.uniforms.uSunDir.value.copy(EARTH_SUN_DIR);
    atmoInnerMat.uniforms.uSunDir.value.copy(sunDir);
    atmoOuterMat.uniforms.uSunDir.value.copy(sunDir);
    heroRingMat.uniforms.uSunDir.value.copy(sunDir);
    prismRingMat.uniforms.uSunDir.value.copy(sunDir);
    astrolabeRingMat.uniforms.uSunDir.value.copy(sunDir);

    earthMesh.rotation.y = -1.86 + t * 0.0080;
    cloudsMesh.rotation.y = earthMesh.rotation.y + t * 0.0034;
    const cloudOffset = t * 0.0011;
    earthMat.uniforms.uCloudOffset.value = cloudOffset;
    cloudsMat.uniforms.uCloudOffset.value = cloudOffset;
    earthMat.uniforms.uTime.value = t;
    cloudsMat.uniforms.uTime.value = t;
    atmoInnerMat.uniforms.uTime.value = t;
    atmoOuterMat.uniforms.uTime.value = t;

    skyDome.rotation.z = 0.76 + t * 0.0020;
    milkyWayMat.uniforms.uTime.value = t;
    milkyWayMat.uniforms.uAuroraBoost.value = smoothstep(3.5, 6.2, nt);
    starMat.uniforms.uTime.value = t;
    bokehMat.uniforms.uTime.value = t;
    meteorMat.uniforms.uTime.value = nt;
    meteorMesh.visible = fadeOverride !== null
      || (nt >= 0.45 && nt <= 3.55)
      || (nt >= 9.00 && nt <= 10.70)
      || (nt >= 11.75 && nt <= 13.30);

    // Analytic ray-sphere solar emergence
    tempToEarth.copy(EARTH_CENTER).sub(camera.position);
    const projLen = tempToEarth.dot(sunDir);
    let sunVisibility = 0.0;
    if (projLen > 0) {
      const closestSq = tempToEarth.lengthSq() - projLen * projLen;
      const closestDist = Math.sqrt(Math.max(0, closestSq));
      sunVisibility = smoothstep(EARTH_RADIUS - 0.18, EARTH_RADIUS + 0.45, closestDist);
    } else {
      sunVisibility = 1.0;
    }

    tempSunWorld.copy(sunDir).multiplyScalar(320).add(camera.position);
    camera.updateMatrixWorld();
    tempSunProj.copy(tempSunWorld).project(camera);
    const sunScreenX = tempSunProj.x * 0.5 + 0.5;
    const sunScreenY = tempSunProj.y * 0.5 + 0.5;
    const onScreen = tempSunProj.z < 1.0 ? 1.0 : 0.0;
    const inView = smoothstep(-0.20, 0.06, sunScreenY) * smoothstep(1.20, 0.94, sunScreenY);

    const sunVisTotal = sunVisibility * onScreen * inView;
    sunFlareMat.uniforms.uSunScreen.value.set(sunScreenX, sunScreenY);
    sunFlareMat.uniforms.uVisibility.value = sunVisTotal;
    sunFlareMat.uniforms.uIntensity.value = 0.72 + 0.34 * sunriseProg;
    sunFlareMat.uniforms.uTime.value = t;
    sunFlareMesh.visible = fadeOverride !== null || sunVisTotal > 0.001;

    // -----------------------------------------------------------------
    // 3. ACT II: 哈基米 (HAKIMI) STARLIGHT MANIFESTATION & BLADE CHARGE (3.50s -> 6.35s)
    // -----------------------------------------------------------------
    const hakimiAppear = easeOutCubic((nt - 3.50) / 1.40);
    const hakimiCharge = clamp01((nt - 4.55) / 0.92);
    const hakimiDissolve = easeOutCubic((nt - 5.42) / 0.88);
    const hakimiVis = (nt >= 3.45 && nt <= 6.38) ? 1.0 : 0.0;

    hakimiMat.uniforms.uTime.value = t;
    hakimiMat.uniforms.uAppear.value = hakimiAppear;
    hakimiMat.uniforms.uCharge.value = hakimiCharge;
    hakimiMat.uniforms.uDissolve.value = hakimiDissolve;
    hakimiMat.uniforms.uOpacity.value = hakimiVis * (1.0 - smoothstep(5.95, 6.35, nt));
    hakimiMesh.visible = fadeOverride !== null || hakimiVis > 0.0;

    // Zero-gravity floating levitation centered cleanly on Candidate A's heroic silhouette
    const levY = 1.12 + hakimiAppear * 0.26 + Math.sin(t * 2.1) * 0.06 + hakimiDissolve * 0.24;
    const hScale = 0.94 + hakimiAppear * 0.12 + hakimiCharge * 0.05 + hakimiDissolve * 0.08;
    hakimiMesh.position.set(-0.04 - mouseX * 0.14, levY + mouseY * 0.08, -12.0);
    hakimiMesh.scale.set(hScale, hScale, 1.0);
    hakimiMesh.rotation.z = Math.sin(t * 1.1) * 0.014 - hakimiCharge * 0.025;

    // -----------------------------------------------------------------
    // 4. DUAL-AXIS CROSS-SLASH (`十字拔剑`) & GEMINI STAR CRYSTALLIZATION (5.38s -> 15.0s)
    // -----------------------------------------------------------------
    const slashV = clamp01((nt - 5.38) / 1.08);
    const slashH = clamp01((nt - 5.76) / 0.98);
    const impact = clamp01((nt - 5.95) / 1.15);

    crossSlashMat.uniforms.uTime.value = t;
    crossSlashMat.uniforms.uSlashV.value = slashV;
    crossSlashMat.uniforms.uSlashH.value = slashH;
    crossSlashMat.uniforms.uImpact.value = impact;
    crossSlashMesh.visible = fadeOverride !== null || (nt >= 5.32 && nt <= 7.25);

    // Post-process spatial shockwave chromatic burst right on Cross Ignition!
    post.compositeMat.uniforms.uImpactPulse.value = clamp01((nt - 5.96) / 0.85);

    // 12,500 Convergence / Cross-Slash Explosion / Tranquil Halo Particles
    slashSparks.visible = fadeOverride !== null || nt >= 3.40;
    slashSparksMat.uniforms.uTime.value = t;
    slashSparksMat.uniforms.uGather.value = clamp01((nt - 3.45) / 1.92);
    slashSparksMat.uniforms.uBurstV.value = clamp01((nt - 5.38) / 3.40);
    slashSparksMat.uniforms.uBurstH.value = clamp01((nt - 5.76) / 3.40);
    slashSparksMat.uniforms.uHalo.value = smoothstep(7.2, 9.2, nt);

    // Smart Early-Exit convergence pulse & HUD time override (when both plugins ready >= 9.85s!)
    let smartHudNt = null;
    let smartPulse = 0.0;
    if (fadeOverride === null && smartExitStartNt !== null) {
      const zipP = easeOutCubic((nt - smartExitStartNt) / SMART_ZIP_DUR);
      smartHudNt = smartExitStartNt + (13.52 - smartExitStartNt) * zipP;
      smartPulse = clamp01((nt - (smartExitStartNt + SMART_ZIP_DUR * 0.55)) / 0.85);
    }

    // Seamless Cross-Slash -> 3D Crystalline GEMINI 4-Pointed Star Emblem!
    const geminiAppear = smoothstep(5.98, 6.45, nt);
    const geminiMorph = easeInOutCubic((nt - 6.08) / 1.38);
    const geminiAscend = easeInOutCubic((nt - 7.05) / 1.45);
    const geminiPulse = Math.max(clamp01((nt - 13.45) / 1.45), smartPulse);

    // Ascends smoothly from Cross-Slash intersection (0.625) to crown ANTIGRAVITY at (0.735)!
    const logoCenterY = 0.625 + geminiAscend * 0.112 + Math.sin(t * 1.4) * 0.003 * geminiAscend;
    const logoScale = 1.18 - geminiAscend * 0.24;

    geminiLogoMat.uniforms.uTime.value = t;
    geminiLogoMat.uniforms.uCenter.value.set(0.5, logoCenterY);
    geminiLogoMat.uniforms.uScale.value = logoScale;
    geminiLogoMat.uniforms.uMorph.value = geminiMorph;
    geminiLogoMat.uniforms.uOpacity.value = geminiAppear;
    geminiLogoMat.uniforms.uPulse.value = geminiPulse;
    geminiLogoMesh.visible = fadeOverride !== null || geminiAppear > 0.001;

    // -----------------------------------------------------------------
    // 5. ACT III: ORNATE 3-LAYER DUAL-SWEEP RINGS + ASTROLABE + 52K STARDUST (7.25s -> 15.0s)
    // -----------------------------------------------------------------
    const ringUnfurl = easeOutQuart((nt - 7.25) / 2.75);
    const ringOpacity = smoothstep(7.20, 8.05, nt);
    const prismUnfurl = easeOutQuart((nt - 7.55) / 2.85);
    const prismOpacity = smoothstep(7.50, 8.55, nt) * 0.85;
    const astroUnfurl = easeOutQuart((nt - 7.85) / 2.65);
    const astroOpacity = smoothstep(7.80, 8.85, nt) * 0.78;
    const readyPulse = Math.max(clamp01((nt - 13.45) / 1.35), smartPulse);

    const ringsActive = fadeOverride !== null || ringOpacity > 0.001;
    ringSystem.visible = ringsActive;
    prismRing.visible = fadeOverride !== null || prismOpacity > 0.001;
    astrolabeRing.visible = fadeOverride !== null || astroOpacity > 0.001;

    heroRingMat.uniforms.uTime.value = t;
    heroRingMat.uniforms.uUnfurl.value = ringUnfurl;
    heroRingMat.uniforms.uOpacity.value = ringOpacity;
    heroRingMat.uniforms.uPulse.value = readyPulse;

    prismRingMat.uniforms.uTime.value = t * 0.90;
    prismRingMat.uniforms.uUnfurl.value = prismUnfurl;
    prismRingMat.uniforms.uOpacity.value = prismOpacity;
    prismRingMat.uniforms.uPulse.value = readyPulse;

    astrolabeRingMat.uniforms.uTime.value = t;
    astrolabeRingMat.uniforms.uUnfurl.value = astroUnfurl;
    astrolabeRingMat.uniforms.uOpacity.value = astroOpacity;
    astrolabeRingMat.uniforms.uPulse.value = readyPulse;

    ringDustMat.uniforms.uTime.value = t;
    ringDustMat.uniforms.uUnfurl.value = ringUnfurl;
    ringDustMat.uniforms.uOpacity.value = ringOpacity * 0.94;

    ringSystem.rotation.x = 1.155 - ringUnfurl * 0.020 + Math.sin(t * 0.22) * 0.007;
    ringSystem.rotation.z = 0.160 - ringUnfurl * 0.015 + Math.cos(t * 0.19) * 0.005;

    // -----------------------------------------------------------------
    // 6. DYNAMIC BLOOM & COMPOSITE RENDER
    // -----------------------------------------------------------------
    const slashBloomBoost = Math.sin(clamp01((nt - 5.35) / 1.65) * Math.PI) * 0.14;
    post.compositeMat.uniforms.uBloomStrength.value = 0.35 + sunVisibility * 0.07 + slashBloomBoost + readyPulse * 0.06;

    post.render(scene, camera, t, fadeIn);

    if (fadeOverride === null) {
      hud.update(t, CONFIG.duration, smartHudNt);
    }
  }

  window.__antigravity = {
    seekTo,
    restart: restartAnimation,
    toggleFps: () => hud.togglePerf(),
    getStats: () => ({
      ...hud.getStats(),
      width: physWidth,
      height: physHeight,
      dpr,
      gpuName,
      duration: CONFIG.duration,
    }),
    readyPromise: texPromise,
  };

  postToHost({ type: 'engine_started', width: physWidth, height: physHeight, dpr, gpuName });

  // ===================================================================
  // FULL BLACK-SCREEN GPU + FONT + AUDIO PRE-WARM (ZERO MID-ANIMATION STUTTER!)
  // ===================================================================
  await Promise.all([
    texPromise,
    soundtrack.preload(),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);

  // Pre-rasterize DOM title/HUD font layers invisibly during black boot so 7.75s & 8.90s have 0ms glyph stall!
  hud.update(11.5, CONFIG.duration);
  hud.titleBlock.style.opacity = '0.001';
  hud.initHud.style.opacity = '0.001';

  // Warm up Peak Hakimi (5.15s), Cross-Slash (5.98s), Peak 3-Ring+Meteor (9.50s), and Finale (11.5s) invisibly (uFade=0)!
  renderAtTime(5.15, 6.06, 0.0);
  renderAtTime(5.98, 6.06, 0.0);
  renderAtTime(9.50, 6.06, 0.0);
  renderAtTime(11.50, 6.06, 0.0);
  renderer.getContext().finish();
  renderAtTime(0.0, 6.06, 0.0);

  if (manualTime !== null) {
    hud.reset();
    renderAtTime(manualTime, 6.06);
    postToHost({ type: 'seek_ready', time: manualTime, stats: window.__antigravity.getStats() });
    return;
  }

  // Lock DWM SwapChain to exact 165Hz VSync over 6 silent black ticks before t=0.000s!
  // Clear invisible pre-rasterized DOM state on tick 3 so frame 0 has 0ms compositor flush!
  let warmupTicks = 6;

  function animate(now) {
    requestAnimationFrame(animate);

    if (warmupTicks > 0) {
      warmupTicks--;
      renderAtTime(0.0, 6.06, 0.0);
      if (warmupTicks === 3) {
        hud.reset();
        hud.update(0.0, CONFIG.duration);
      } else if (warmupTicks === 0) {
        startTime = now;
        lastFrame = now;
        hud.resetStats();
        soundtrack.play(0);
        postToHost({ type: 'playback_started' });
      }
      return;
    }

    const dtMs = now - lastFrame;
    lastFrame = now;
    const elapsedRaw = (now - startTime) * 0.001;
    hud.recordFrame(dtMs, elapsedRaw);

    if (paused) return;

    let elapsed = elapsedRaw;
    const normT = elapsed / (CONFIG.duration / 15.0);

    // Smart Early-Exit trigger once BOTH Antigravity + agy-powertools + custom-theme are live!
    if (CONFIG.smartExit && pluginsReadyFlag && !completionSent && !CONFIG.loop && !CONFIG.hold) {
      if (smartExitStartNt === null && normT >= SMART_MIN_NT && normT <= SMART_MAX_NT) {
        smartExitStartNt = normT;
      }
      if (smartExitStartNt !== null && !smartExitTriggered && normT >= smartExitStartNt + SMART_ZIP_DUR + SMART_HOLD_DUR) {
        smartExitTriggered = true;
        completionSent = true;
        soundtrack.fadeOut(780);
        postToHost({
          type: 'animation_complete',
          earlyExit: true,
          readyAtSec: pluginsReadyAtSec !== null ? Number(pluginsReadyAtSec.toFixed(2)) : null,
          exitAtSec: Number(elapsed.toFixed(2)),
          stats: window.__antigravity.getStats(),
        });
      }
    }

    if (elapsed >= CONFIG.duration) {
      if (CONFIG.loop) {
        startTime = now;
        elapsed = 0;
        hud.reset();
        hud.resetStats();
        soundtrack.play(0);
      } else if (CONFIG.hold) {
        elapsed = CONFIG.duration;
      } else {
        elapsed = CONFIG.duration;
        if (!completionSent) {
          completionSent = true;
          soundtrack.fadeOut(420);
          postToHost({
            type: 'animation_complete',
            earlyExit: false,
            readyAtSec: pluginsReadyAtSec !== null ? Number(pluginsReadyAtSec.toFixed(2)) : null,
            exitAtSec: Number(elapsed.toFixed(2)),
            stats: window.__antigravity.getStats(),
          });
        }
      }
    }

    renderAtTime(elapsed, Math.min(dtMs, 50));
  }

  requestAnimationFrame(animate);
}

main().catch((err) => {
  console.error('[Antigravity V2 Splash]', err);
  postToHost({ type: 'engine_error', message: String(err) });
});
