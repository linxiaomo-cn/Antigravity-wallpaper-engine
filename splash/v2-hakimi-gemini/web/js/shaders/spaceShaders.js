// V2 Enhanced Deep Space Sky Dome (4K Milky Way + subtle Gemini aurora shimmer),
// 24,000 Blackbody Twinkling Parallax Stars, Shooting Cosmic Meteors,
// and Analytic-Occluded HDR Orbital Sunrise Corona + Anamorphic Lens Flare.

export const milkyWayVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const milkyWayFragmentShader = /* glsl */ `
  precision highp float;
  uniform sampler2D uMilkyWayMap;
  uniform float uTime;
  uniform float uExposure;
  uniform float uAuroraBoost;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec2(9.2, 5.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 tex = texture2D(uMilkyWayMap, vUv).rgb;
    vec3 lin = pow(max(tex, vec3(0.0)), vec3(1.40));

    float luma = dot(lin, vec3(0.2126, 0.7152, 0.0722));
    float dustMask = smoothstep(0.016, 0.24, luma);
    float coreHighlight = smoothstep(0.10, 0.48, luma);

    // Rich astronomical color grading + ethereal Gemini sapphire-violet deep nebula resonance
    vec3 graded = lin * mix(vec3(0.74, 0.86, 1.22), vec3(1.26, 1.06, 0.88), coreHighlight);
    graded = mix(vec3(0.0004, 0.0009, 0.0024), graded * 3.55, dustMask);

    // Delicate flowing astral nebula aurora veil awakening as Hakimi & Gemini manifest
    float nebFlow = fbm(vUv * vec2(10.0, 6.0) + vec2(uTime * 0.018, -uTime * 0.012));
    float nebBand = smoothstep(0.42, 0.85, nebFlow) * smoothstep(0.02, 0.22, luma);
    vec3 geminiAurora = mix(vec3(0.18, 0.48, 1.00), vec3(0.64, 0.36, 0.96), sin(vUv.x * 12.0 + uTime * 0.35) * 0.5 + 0.5);
    graded += geminiAurora * nebBand * (0.08 + 0.22 * uAuroraBoost);

    float microShimmer = 0.96 + 0.04 * noise(vUv * vec2(180.0, 90.0) + vec2(uTime * 0.03, -uTime * 0.02));
    graded *= microShimmer;

    float pinpoint = smoothstep(0.30, 0.82, luma);
    graded += lin * pinpoint * 1.40;

    gl_FragColor = vec4(graded * uExposure, 1.0);
  }
`;

export const starfieldVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aTemp;
  attribute float aBright;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vHero;

  vec3 starColor(float t) {
    vec3 warm = vec3(1.00, 0.80, 0.56);
    vec3 mid  = vec3(0.98, 0.97, 1.00);
    vec3 cool = vec3(0.62, 0.84, 1.00);
    vec3 vio  = vec3(0.78, 0.72, 1.00);
    if (t < 0.35) return mix(warm, mid, t / 0.35);
    if (t < 0.82) return mix(mid, cool, (t - 0.35) / 0.47);
    return mix(cool, vio, (t - 0.82) / 0.18);
  }

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float tw1 = sin(uTime * (1.2 + fract(aPhase * 7.13) * 3.0) + aPhase * 6.28318);
    float tw2 = sin(uTime * (0.45 + fract(aPhase * 3.71) * 1.4) + aPhase * 19.4);
    float twinkle = 0.76 + 0.24 * (0.65 * tw1 + 0.35 * tw2);

    vColor = starColor(aTemp) * aBright;
    vTwinkle = twinkle;
    vHero = smoothstep(2.5, 4.5, aSize);

    float dist = max(10.0, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * uScale * (145.0 / dist) * (0.9 + 0.1 * twinkle), 1.0, 26.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const starfieldFragmentShader = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vHero;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float core = exp(-r * r * 14.0);
    float halo = exp(-r * 3.8) * 0.42;

    float spikeX = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 3.2);
    float spikeY = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 3.2);
    float spikes = (spikeX + spikeY) * 0.48 * vHero;

    float intensity = (core * 1.55 + halo + spikes) * vTwinkle;
    vec3 col = vColor * intensity;
    col += vec3(core * core * 0.65 * vHero);

    gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0));
  }
`;

// Shooting Cosmic Meteors Shader (screen-space additive gliding streaks in deep sky)
export const meteorVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const meteorFragmentShader = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uAspect;
  varying vec2 vUv;

  vec3 drawMeteor(vec2 uv, float startTime, float dur, vec2 p0, vec2 p1, vec3 tint) {
    float p = (uTime - startTime) / dur;
    if (p < 0.0 || p > 1.25) return vec3(0.0);

    vec2 dir = p1 - p0;
    float len = length(dir);
    vec2 uDir = dir / max(len, 0.0001);

    // Head moves smoothly from p0 to p1, tail trails gracefully behind
    float headT = clamp(p, 0.0, 1.0);
    float tailT = clamp(p - 0.24, 0.0, 1.0);
    vec2 head = mix(p0, p1, headT);
    vec2 tail = mix(p0, p1, tailT);

    vec2 seg = head - tail;
    float segLen = length(seg);
    if (segLen < 0.0005) return vec3(0.0);

    vec2 rel = uv - tail;
    float proj = clamp(dot(rel, seg) / dot(seg, seg), 0.0, 1.0);
    vec2 closest = tail + seg * proj;
    vec2 d = (uv - closest) * vec2(uAspect, 1.0);
    float dist = length(d);

    float fadeEnv = smoothstep(0.0, 0.14, p) * smoothstep(1.22, 0.72, p);
    float tailGrad = pow(proj, 2.2);
    float coreLine = exp(-dist * 520.0) * 2.4 * tailGrad;
    float softGlow = exp(-dist * 95.0) * 0.45 * tailGrad;
    vec2 hd = (uv - head) * vec2(uAspect, 1.0);
    float headSpark = exp(-length(hd) * 180.0) * 2.8 * smoothstep(1.05, 0.85, p);

    return (vec3(1.0, 0.99, 1.0) * (coreLine + headSpark) + tint * softGlow) * fadeEnv;
  }

  void main() {
    vec3 col = vec3(0.0);
    // Meteor 1: Opening deep-space elegance (0.55s -> 1.85s)
    col += drawMeteor(vUv, 0.55, 1.25, vec2(0.18, 0.88), vec2(0.56, 0.62), vec3(0.54, 0.86, 1.0));
    // Meteor 2: Opposing warm starlight meteor before Hakimi arrives (2.05s -> 3.25s)
    col += drawMeteor(vUv, 2.05, 1.15, vec2(0.84, 0.84), vec2(0.48, 0.60), vec3(1.0, 0.84, 0.58));
    // Meteor 3: Ethereal violet-cyan comet in Act III high sky (9.10s -> 10.45s)
    col += drawMeteor(vUv, 9.10, 1.30, vec2(0.08, 0.92), vec2(0.42, 0.72), vec3(0.76, 0.64, 1.0));
    // Meteor 4: Serene champagne-cyan finale shooting star in Act IV (11.85s -> 13.10s)
    col += drawMeteor(vUv, 11.85, 1.25, vec2(0.92, 0.89), vec2(0.58, 0.71), vec3(0.52, 0.88, 1.0));

    if (max(col.r, max(col.g, col.b)) < 0.001) discard;
    gl_FragColor = vec4(col, 1.0);
  }
`;

// 3D Foreground Cosmic Bokeh Stardust Motes (subtle IMAX 3D parallax depth!)
export const bokehDustVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aTint;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.28 + aPhase * 12.0) * 0.45;
    p.y += cos(uTime * 0.22 + aPhase * 9.0) * 0.32 + uTime * 0.035;
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float dist = max(2.5, -mvPos.z);

    float pulse = 0.45 + 0.55 * sin(uTime * 1.4 + aPhase * 19.0);
    vec3 c1 = vec3(0.56, 0.86, 1.0);
    vec3 c2 = vec3(0.84, 0.68, 1.0);
    vec3 c3 = vec3(1.0, 0.88, 0.64);
    vColor = aTint < 0.5 ? mix(c1, c2, aTint * 2.0) : mix(c2, c3, (aTint - 0.5) * 2.0);
    vAlpha = (0.14 + 0.22 * pulse) * smoothstep(2.5, 5.0, dist);

    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / dist), 2.0, 18.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const bokehDustFragmentShader = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    // Soft cinema lens bokeh disk with subtle bright optical rim
    float rd = (r - 0.72) * 5.0;
    float disk = smoothstep(1.0, 0.25, r) * 0.55 + exp(-(rd * rd)) * 0.35;
    gl_FragColor = vec4(vColor * disk * vAlpha, disk * vAlpha);
  }
`;

export const sunFlareVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const sunFlareFragmentShader = /* glsl */ `
  precision highp float;
  uniform vec2 uSunScreen;
  uniform float uVisibility;
  uniform float uAspect;
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    if (uVisibility <= 0.001 || uIntensity <= 0.001) discard;

    vec2 d = vUv - uSunScreen;
    vec2 da = vec2(d.x * uAspect, d.y);
    float dist = length(da);

    float core = exp(-dist * dist * 680.0) * 6.2;
    float innerCorona = exp(-dist * 19.0) * 1.65;
    float outerMie = exp(-dist * 7.8) * 0.42;
    float horizonSpill = exp(-dist * 3.8) * smoothstep(0.65, 0.15, vUv.y) * 0.14;

    float ang = atan(da.y, da.x);
    float ray1 = pow(max(0.0, cos(ang * 6.0 + 0.28 + uTime * 0.03)), 22.0);
    float ray2 = pow(max(0.0, cos(ang * 12.0 - 0.52 - uTime * 0.02)), 30.0);
    float rays = (ray1 * 0.48 + ray2 * 0.22) * exp(-dist * 10.5) * 0.72;

    float horizNarrow = exp(-abs(da.y) * 155.0) * exp(-abs(da.x) * 2.55);
    float horizSoft   = exp(-abs(da.y) * 42.0)  * exp(-abs(da.x) * 2.40);
    float horizTint   = smoothstep(0.06, 0.55, abs(da.x));
    vec3 anamorphicCol = mix(vec3(1.0, 0.90, 0.68), vec3(0.42, 0.78, 1.0), horizTint);
    vec3 anamorphic = anamorphicCol * (horizNarrow * 0.92 + horizSoft * 0.15);

    vec2 axis = vec2(0.5, 0.5) - uSunScreen;
    vec2 g1 = (vUv - (uSunScreen + axis * 0.42)); g1.x *= uAspect;
    vec2 g3 = (vUv - (uSunScreen + axis * 1.38)); g3.x *= uAspect;
    vec3 ghosts = vec3(1.0, 0.84, 0.54) * exp(-length(g1) * 58.0) * 0.06
                + vec3(0.65, 0.88, 1.0) * exp(-length(g3) * 72.0) * 0.05;

    vec3 col = vec3(0.0);
    col += vec3(1.00, 0.98, 0.92) * core;
    col += vec3(1.00, 0.84, 0.50) * (innerCorona + rays);
    col += vec3(0.98, 0.64, 0.24) * (outerMie + horizonSpill);
    col += anamorphic;
    col += ghosts;

    float shimmer = 0.97 + 0.03 * sin(uTime * 2.1) * cos(uTime * 0.83);
    col *= uVisibility * uIntensity * shimmer;

    gl_FragColor = vec4(col, 1.0);
  }
`;
