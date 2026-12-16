import * as THREE from '../assets/lib/three.module.min.js';
import {
  milkyWayVertexShader,
  milkyWayFragmentShader,
  starfieldVertexShader,
  starfieldFragmentShader,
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
  fullscreenVertexShader,
  bloomPrefilterFragmentShader,
  kawaseDownFragmentShader,
  kawaseUpFragmentShader,
  compositeFragmentShader,
} from './shaders/postShaders.js';
import { HudController } from './hud.js';

// =====================================================================
// CONFIGURATION & URL PARAMETERS
// =====================================================================
const params = new URLSearchParams(window.location.search);
const rawSeekParam = params.has('t') ? parseFloat(params.get('t')) : NaN;
const CONFIG = {
  duration: Math.max(4, parseFloat(params.get('duration')) || 12.2),
  preview: params.get('preview') === '1',
  loop: params.get('loop') === '1',
  showFps: params.get('fps') === '1',
  hold: params.get('hold') === '1',
  seekTime: Number.isFinite(rawSeekParam) ? Math.max(0, rawSeekParam) : null,
};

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

// =====================================================================
// HOST BRIDGE (Native C# WebView2 IPC)
// =====================================================================
function postToHost(msg) {
  try {
    if (window.chrome && window.chrome.webview) {
      window.chrome.webview.postMessage(msg);
    }
  } catch {
    // Standalone browser fallback
  }
}

// =====================================================================
// HELPER GEOMETRIES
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

function createStarfieldGeometry(count = 18500) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const temps = new Float32Array(count);
  const brights = new Float32Array(count);

  // Deterministic PRNG for consistent museum-grade star composition
  let seed = 421987;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    // 32% concentrated near a tilted galactic plane band, 68% isotropic deep cosmos
    let x, y, z;
    if (i < count * 0.34) {
      const lon = rand() * Math.PI * 2;
      // Gaussian concentration along galactic belt
      const lat = (rand() + rand() + rand() - 1.5) * 0.24;
      const r = 135 + rand() * 75;
      let gx = Math.cos(lat) * Math.cos(lon) * r;
      let gy = Math.sin(lat) * r;
      let gz = Math.cos(lat) * Math.sin(lon) * r;
      // Tilt galactic plane diagonally matching Milky Way orientation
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

    // Power-law stellar magnitude distribution: abundant fine dust stars + rare luminous hero stars
    const mag = Math.pow(rand(), 5.8);
    sizes[i] = 0.85 + mag * 4.4;
    brights[i] = 0.28 + mag * 2.15;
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

function createRingDustGeometry(count = 56000, innerR = 26.8, outerR = 35.4) {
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
    // Cluster particles naturally into the 3 main luminous ring bands
    const bandPick = rand();
    let rNorm;
    if (bandPick < 0.30) {
      rNorm = 0.24 + (rand() + rand() - 1.0) * 0.14;
    } else if (bandPick < 0.68) {
      rNorm = 0.44 + (rand() + rand() - 1.0) * 0.15;
    } else {
      rNorm = 0.70 + (rand() + rand() - 1.0) * 0.20;
    }
    rNorm = clamp01(rNorm);
    const radius = innerR + (outerR - innerR) * rNorm;
    const angle = rand() * Math.PI * 2;
    const height = (rand() + rand() - 1.0) * 0.26;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    radii[i] = radius;
    angles[i] = angle;
    heights[i] = height;
    // Keplerian differential angular velocity (inner orbits faster!)
    speeds[i] = (0.042 + (1 - rNorm) * 0.055) * (0.85 + rand() * 0.3);
    sizes[i] = 0.75 + Math.pow(rand(), 4.2) * 3.1;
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

// =====================================================================
// DUAL-FILTER KAWASE HDR BLOOM + COMPOSITE PIPELINE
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
        uBloomStrength: { value: 0.42 },
        uExposure: { value: 1.08 },
        uChromatic: { value: 0.0042 },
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

    // 5 progressive bloom mip levels: 1/2 -> 1/4 -> 1/8 -> 1/16 -> 1/32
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

    // 1. Single-pass HDR render (3D scene + screen-space additive sun flare) into 4x MSAA RGBA16F -> 1 MSAA resolve!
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

    // 4. Kawase tent upsample chain (bottom-up)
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

// =====================================================================
// ASYNC ZERO-STUTTER 8K TEXTURE LOADER
// =====================================================================
function makePlaceholderTexture(hex = 0x050812) {
  const data = new Uint8Array([
    (hex >> 16) & 255,
    (hex >> 8) & 255,
    hex & 255,
    255,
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
// MAIN APPLICATION BOOTSTRAP
// =====================================================================
async function main() {
  const canvas = document.getElementById('gl-canvas');
  const hud = new HudController();
  if (CONFIG.showFps) hud.setPerfVisible(true);
  if (CONFIG.preview || CONFIG.loop) hud.flashHint(5500);

  // Create WebGL2 high-performance context targeting NVIDIA RTX 3080 Ti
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
  // Clamp fractional DPI rounding (e.g. 1707 * 1.5 = 2560.5 -> 2560) to exact monitor physical pixels
  const snapEven = (v) => (v % 2 === 1 ? v - 1 : v);
  let physWidth = snapEven(Math.round(window.innerWidth * dpr));
  let physHeight = snapEven(Math.round(window.innerHeight * dpr));
  renderer.setPixelRatio(1);
  renderer.setSize(physWidth, physHeight, false);
  renderer.setClearColor(0x000000, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // Handled explicitly in our ACES composite pass

  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  // Query exact active GPU renderer string via WEBGL_debug_renderer_info
  let gpuName = 'WebGL2 High-Performance GPU';
  try {
    const rawGl = renderer.getContext();
    const dbg = rawGl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      gpuName = rawGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || gpuName;
    }
  } catch { /* ignore */ }
  hud.setHardwareInfo({ gpuName, width: physWidth, height: physHeight, refreshHz: 165 });

  // Build Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 600);
  camera.position.set(0, 0, 0);

  // -------------------------------------------------------------------
  // LAYER 1: 8K MILKY WAY SKY DOME + 18,500 PARALLAX BLACKBODY STARS
  // -------------------------------------------------------------------
  const milkyWayMat = new THREE.ShaderMaterial({
    vertexShader: milkyWayVertexShader,
    fragmentShader: milkyWayFragmentShader,
    uniforms: {
      uMilkyWayMap: { value: makePlaceholderTexture(0x010205) },
      uTime: { value: 0 },
      uExposure: { value: 1.0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 64, 48), milkyWayMat);
  // Orient 8K/4K Milky Way galactic core high ahead (-Z) and diagonally lower-left -> upper-right!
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
  const starField = new THREE.Points(createStarfieldGeometry(18500), starMat);
  starField.frustumCulled = false;
  scene.add(starField);

  // -------------------------------------------------------------------
  // LAYER 2: 8K PHOTOREALISTIC EARTH + ELEVATED CLOUDS + DUAL ATMOSPHERE
  // -------------------------------------------------------------------
  const EARTH_RADIUS = 20.0;
  const EARTH_CENTER = new THREE.Vector3(0.0, -21.65, -16.5);
  const earthGroup = new THREE.Group();
  earthGroup.position.copy(EARTH_CENTER);
  scene.add(earthGroup);

  const sunDir = new THREE.Vector3(0.565, -0.105, -0.818).normalize();

  const earthMat = new THREE.ShaderMaterial({
    vertexShader: earthVertexShader,
    fragmentShader: earthFragmentShader,
    uniforms: {
      uDayMap: { value: makePlaceholderTexture(0x0a1c38) },
      uNightMap: { value: makePlaceholderTexture(0x000000) },
      uSpecMap: { value: makePlaceholderTexture(0x555555) },
      uNormalMap: { value: makePlaceholderTexture(0x8080ff) },
      uCloudsMap: { value: makePlaceholderTexture(0x000000) },
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uCloudOffset: { value: 0.0 },
      uTime: { value: 0.0 },
    },
  });
  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS, 160, 120), earthMat);
  // Tilt North Pole slightly away (-0.22) so 30N-48N (Europe, Italy, Mediterranean, Nile Delta)
  // fills the orbital horizon with rich golden amber Black Marble city lights on the left twilight side!
  earthMesh.rotation.set(-0.22, -1.86, 0.08);
  earthMesh.frustumCulled = false;
  earthGroup.add(earthMesh);

  const cloudsMat = new THREE.ShaderMaterial({
    vertexShader: cloudsVertexShader,
    fragmentShader: cloudsFragmentShader,
    uniforms: {
      uCloudsMap: { value: makePlaceholderTexture(0x000000) },
      uNightMap: { value: makePlaceholderTexture(0x000000) },
      uSunDir: { value: sunDir.clone() },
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

  // Inner sharp Rayleigh cyan-cobalt horizon limb shell
  const atmoInnerMat = new THREE.ShaderMaterial({
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uIntensity: { value: 1.08 },
      uPower: { value: 5.8 },
      uShellBias: { value: 0.48 },
    },
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const atmoInner = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.022, 128, 96), atmoInnerMat);
  atmoInner.frustumCulled = false;
  earthGroup.add(atmoInner);

  // Outer sleek silky cobalt exosphere halo
  const atmoOuterMat = new THREE.ShaderMaterial({
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uCameraPos: { value: camera.position.clone() },
      uIntensity: { value: 0.44 },
      uPower: { value: 8.6 },
      uShellBias: { value: 0.56 },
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
  // LAYER 3: SWEEPING 3D LUMINOUS ORBITAL GRAVITY RINGS + 56K STARDUST
  // -------------------------------------------------------------------
  const ringSystem = new THREE.Group();
  ringSystem.position.copy(EARTH_CENTER);
  // Arches majestically ABOVE ANTIGRAVITY (framing the title cleanly in its own dark cosmic pocket)
  // while sweeping diagonally upward from mid-left to upper-right!
  ringSystem.rotation.set(1.115, 0.0, 0.16);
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
  const heroRing = new THREE.Mesh(createOrbitalRingGeometry(30.6, 37.6, 56, 360), heroRingMat);
  heroRing.frustumCulled = false;
  ringSystem.add(heroRing);

  // Secondary delicate counter-inclined translucent luminous filament arc for extra 3D depth
  const accentRingMat = new THREE.ShaderMaterial({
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
  const accentRing = new THREE.Mesh(createOrbitalRingGeometry(28.8, 39.2, 40, 280), accentRingMat);
  accentRing.rotation.set(-0.055, 0.0, -0.065);
  accentRing.frustumCulled = false;
  ringSystem.add(accentRing);

  // 56,000 Keplerian stardust particles streaming swiftly inside the sweeping orbital rings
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
  const ringDust = new THREE.Points(createRingDustGeometry(56000, 30.2, 38.0), ringDustMat);
  ringDust.frustumCulled = false;
  ringSystem.add(ringDust);

  // -------------------------------------------------------------------
  // LAYER 4: ANALYTIC-OCCLUDED HDR SUNRISE CORONA & ANAMORPHIC FLARE (Same MSAA pass!)
  // -------------------------------------------------------------------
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
  const sunFlareMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sunFlareMat);
  sunFlareMesh.renderOrder = 101;
  sunFlareMesh.frustumCulled = false;
  scene.add(sunFlareMesh);

  // -------------------------------------------------------------------
  // LAYER 5: DUAL-FILTER KAWASE HDR BLOOM + ACES COMPOSITE PIPELINE
  // -------------------------------------------------------------------
  const post = new CinematicPostPipeline(renderer, physWidth, physHeight);

  // Pre-compile all shaders right away
  renderer.compile(scene, camera);

  // Parallel high-speed texture decode + synchronous VRAM upload + CPU ImageBitmap release!
  const tLoadStart = performance.now();
  const texPromise = Promise.all([
    loadTextureFast('./assets/textures/milky_way_4k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_day_4k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_night_8k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_clouds_4k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_specular_2k.jpg', maxAniso, true),
    loadTextureFast('./assets/textures/earth_normal_2k.jpg', maxAniso, true),
  ]).then(([milky, day, night, clouds, spec, normal]) => {
    const placeholders = [
      milkyWayMat.uniforms.uMilkyWayMap.value,
      earthMat.uniforms.uDayMap.value,
      earthMat.uniforms.uNightMap.value,
      earthMat.uniforms.uCloudsMap.value,
      earthMat.uniforms.uSpecMap.value,
      earthMat.uniforms.uNormalMap.value,
      cloudsMat.uniforms.uCloudsMap.value,
      cloudsMat.uniforms.uNightMap.value,
    ];
    milkyWayMat.uniforms.uMilkyWayMap.value = milky;
    earthMat.uniforms.uDayMap.value = day;
    earthMat.uniforms.uNightMap.value = night;
    earthMat.uniforms.uCloudsMap.value = clouds;
    earthMat.uniforms.uSpecMap.value = spec;
    earthMat.uniforms.uNormalMap.value = normal;
    cloudsMat.uniforms.uCloudsMap.value = clouds;
    cloudsMat.uniforms.uNightMap.value = night;

    const uploaded = [milky, day, night, clouds, spec, normal];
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
    sunFlareMat.uniforms.uAspect.value = aspect;
    starMat.uniforms.uPixelRatio.value = curDpr;
    starMat.uniforms.uScale.value = ph / 1440;
    ringDustMat.uniforms.uPixelRatio.value = curDpr;
    hud.measureLayout();
    hud.setHardwareInfo({ width: pw, height: ph });
  });

  // Listen for live telemetry from native C# WebView2 host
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
      } else if (msg.type === 'replay') {
        restartAnimation();
      }
    });
  }

  // ===================================================================
  // TIMELINE CHOREOGRAPHY DIRECTOR (12.2s DEFAULT, 165Hz CONTINUOUS)
  // ===================================================================
  let startTime = performance.now();
  let lastFrame = startTime;
  let paused = false;
  let manualTime = CONFIG.seekTime;
  let completionSent = false;

  const tempSunWorld = new THREE.Vector3();
  const tempSunProj = new THREE.Vector3();
  const tempToEarth = new THREE.Vector3();
  const EARTH_SUN_DIR = new THREE.Vector3(0.92, -0.18, -0.35).normalize();

  function restartAnimation() {
    manualTime = null;
    paused = false;
    completionSent = false;
    startTime = performance.now();
    hud.reset();
    hud.resetStats();
  }

  function seekTo(sec) {
    manualTime = sec;
    paused = true;
    renderAtTime(sec, 6.06);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === ' ') {
      e.preventDefault();
      postToHost({ type: 'user_skip', stats: hud.getStats() });
    } else if (e.key === 'f' || e.key === 'F') {
      hud.togglePerf();
    } else if (e.key === 'r' || e.key === 'R') {
      restartAnimation();
    }
  });

  function renderAtTime(t, dtMs, fadeOverride = null) {
    const s = CONFIG.duration / 12.2;
    const nt = t / s;

    // Smoothly damp subtle pointer parallax
    const damp = 1 - Math.exp(-dtMs * 0.0045);
    mouseX += (targetMouseX - mouseX) * damp;
    mouseY += (targetMouseY - mouseY) * damp;

    // 1. Master fade-in (0.0s -> 0.55s)
    const fadeIn = fadeOverride !== null ? fadeOverride : smoothstep(0.0, 0.55, nt);

    // 2. Cinema Camera Pitch-Down Reveal (0.0s -> 5.4s) + Graceful Orbital Drift (5.4s -> 12.2s)
    // Starts looking UP into the Milky Way & deep cosmos (+26.5 deg), sweeps smoothly down to reveal
    // Earth's curved blue atmospheric horizon & golden orbital sunrise (+0.85 deg)!
    const pitchSweep = easeInOutCubic(nt / 5.35);
    const slowDrift = smoothstep(5.0, 12.2, nt);

    const pitchDeg = 26.8 * (1 - pitchSweep) + 1.05 - slowDrift * 0.85 - mouseY * 0.75;
    const yawDeg = -2.2 * (1 - pitchSweep) + Math.sin(nt * 0.14) * 0.65 - mouseX * 1.15;
    const rollDeg = -3.6 * (1 - pitchSweep) + Math.sin(nt * 0.18) * 0.25;

    camera.rotation.order = 'YXZ';
    camera.rotation.x = THREE.MathUtils.degToRad(pitchDeg);
    camera.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    camera.rotation.z = THREE.MathUtils.degToRad(rollDeg);

    // Subtle dolly-in FOV compression for movie-lens grandeur
    const targetFov = 43.2 - pitchSweep * 1.3 - slowDrift * 0.9;
    if (Math.abs(camera.fov - targetFov) > 0.001) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // 3. Orbital Sunrise Emergence right on Earth's curved right limb (~screenX = 0.77, matching reference video!)
    const sunriseProg = easeOutQuart((nt - 2.65) / 2.75);
    const sunElev = -0.220 + sunriseProg * 0.086 + slowDrift * 0.008;
    const sunAzim = 0.415 + slowDrift * 0.012;
    sunDir.set(sunAzim, sunElev, -0.885).normalize();

    // Sculpted grazing terminator: right 55% of Earth gleams in golden sunlit clouds & ocean glint,
    // while left 45% falls into velvety twilight revealing sparkling 8K European/Mediterranean city lights!
    earthMat.uniforms.uSunDir.value.copy(EARTH_SUN_DIR);
    cloudsMat.uniforms.uSunDir.value.copy(EARTH_SUN_DIR);
    atmoInnerMat.uniforms.uSunDir.value.copy(sunDir);
    atmoOuterMat.uniforms.uSunDir.value.copy(sunDir);
    heroRingMat.uniforms.uSunDir.value.copy(sunDir);
    accentRingMat.uniforms.uSunDir.value.copy(sunDir);

    // 4. Slow Majestic Planetary Rotation & Independent Swirling Cloud Drift
    earthMesh.rotation.y = -1.86 + t * 0.0085;
    cloudsMesh.rotation.y = earthMesh.rotation.y + t * 0.0036;
    const cloudOffset = t * 0.0012;
    earthMat.uniforms.uCloudOffset.value = cloudOffset;
    cloudsMat.uniforms.uCloudOffset.value = cloudOffset;
    earthMat.uniforms.uTime.value = t;
    cloudsMat.uniforms.uTime.value = t;

    // Gentle celestial Milky Way drift
    skyDome.rotation.z = 0.76 + t * 0.0022;
    milkyWayMat.uniforms.uTime.value = t;
    starMat.uniforms.uTime.value = t;

    // 5. Analytic Ray-Sphere Solar Limb Emergence + Screen Projection for HDR Sun Flare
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

    // 6. Signature Sweeping 3D Luminous Orbital Gravity Rings (5.35s -> 8.05s dramatic sweep!)
    const ringUnfurl = easeOutQuart((nt - 5.35) / 2.70);
    const ringOpacity = smoothstep(5.30, 6.10, nt);
    const accentUnfurl = easeOutQuart((nt - 5.75) / 2.85);
    const accentOpacity = smoothstep(5.65, 6.75, nt) * 0.72;

    // Subtle gravitational readiness pulse wave sweeping across the rings at ANTIGRAVITY READY (10.65s)
    const readyPulse = clamp01((nt - 10.62) / 1.25);

    ringSystem.visible = fadeOverride !== null || ringOpacity > 0.001;
    accentRing.visible = fadeOverride !== null || accentOpacity > 0.001;

    heroRingMat.uniforms.uTime.value = t;
    heroRingMat.uniforms.uUnfurl.value = ringUnfurl;
    heroRingMat.uniforms.uOpacity.value = ringOpacity;
    heroRingMat.uniforms.uPulse.value = readyPulse;

    accentRingMat.uniforms.uTime.value = t * 0.85;
    accentRingMat.uniforms.uUnfurl.value = accentUnfurl;
    accentRingMat.uniforms.uOpacity.value = accentOpacity;
    accentRingMat.uniforms.uPulse.value = readyPulse;

    ringDustMat.uniforms.uTime.value = t;
    ringDustMat.uniforms.uUnfurl.value = ringUnfurl;
    ringDustMat.uniforms.uOpacity.value = ringOpacity * 0.92;

    // Subtle alive 3D orbital precession arching gracefully ABOVE ANTIGRAVITY
    ringSystem.rotation.x = 1.125 - ringUnfurl * 0.020 + Math.sin(t * 0.22) * 0.007;
    ringSystem.rotation.z = 0.175 - ringUnfurl * 0.016 + Math.cos(t * 0.19) * 0.005;

    // 7. Dynamic Bloom & Exposure Breathing
    post.compositeMat.uniforms.uBloomStrength.value = 0.34 + sunVisibility * 0.08 + readyPulse * 0.05;

    // 8. Render HDR 3D Scene + Kawase Bloom + ACES Composite!
    post.render(scene, camera, t, fadeIn);

    // 9. Synchronize Crisp HTML Typography & 4-Node HUD (skip DOM during black GPU warm-up)
    if (fadeOverride === null) {
      hud.update(t, CONFIG.duration);
    }
  }

  // Expose deterministic inspection API for automated visual verification & debugging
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

  // Notify native host immediately that WebGL context is live
  postToHost({ type: 'engine_started', width: physWidth, height: physHeight, dpr, gpuName });

  // ===================================================================
  // FULL BLACK-SCREEN GPU PRE-WARM (ZERO MID-ANIMATION STUTTER!)
  // ===================================================================
  // 1. Wait for parallel texture decode + VRAM upload (~250ms while screen stays sleek pure black)
  await texPromise;

  // 2. Render 3 hidden full-pipeline warm-up frames at t=8.5s (Earth + Clouds + Atmo + SunFlare
  //    + Hero/Accent Rings + 56K Stardust + 5-level Kawase Bloom ALL drawn together!) with uFade=0.0
  //    so EVERY D3D11 PSO, sampler state & MSAA buffer is 100% resident in RTX 3080 Ti VRAM!
  for (let w = 0; w < 3; w++) {
    renderAtTime(8.5, 6.06, 0.0);
  }
  // Wait for GPU to finish all texture uploads & PSO compilations BEFORE playback clock starts!
  renderer.getContext().finish();
  // Reset visual state cleanly to t=0.000s (black)
  renderAtTime(0.0, 6.06, 0.0);

  if (manualTime !== null) {
    renderAtTime(manualTime, 6.06);
    postToHost({ type: 'seek_ready', time: manualTime, stats: window.__antigravity.getStats() });
    return;
  }

  // 3. Let Chromium/DWM SwapChain lock onto exact 165Hz VSync cadence over 4 silent black ticks
  //    before starting the visible clock at t=0.000s!
  let warmupTicks = 4;

  function animate(now) {
    requestAnimationFrame(animate);

    if (warmupTicks > 0) {
      warmupTicks--;
      renderAtTime(0.0, 6.06, 0.0);
      if (warmupTicks === 0) {
        startTime = now;
        lastFrame = now;
        hud.resetStats();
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
    if (elapsed >= CONFIG.duration) {
      if (CONFIG.loop) {
        startTime = now;
        elapsed = 0;
        hud.reset();
        hud.resetStats();
      } else if (CONFIG.hold) {
        elapsed = CONFIG.duration;
      } else {
        elapsed = CONFIG.duration;
        if (!completionSent) {
          completionSent = true;
          postToHost({ type: 'animation_complete', stats: window.__antigravity.getStats() });
        }
      }
    }

    renderAtTime(elapsed, Math.min(dtMs, 50));
  }

  requestAnimationFrame(animate);
}

main().catch((err) => {
  console.error('[Antigravity Splash]', err);
  postToHost({ type: 'engine_error', message: String(err) });
});
