// Deep Space Sky Dome (8K Milky Way), 3D Parallax Blackbody Starfield,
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

  void main() {
    vec3 tex = texture2D(uMilkyWayMap, vUv).rgb;
    // Dramatic Hubble/ESO Milky Way contrast: velvety OLED space blacks + luminous billowing galactic core!
    vec3 lin = pow(max(tex, vec3(0.0)), vec3(1.42));

    float luma = dot(lin, vec3(0.2126, 0.7152, 0.0722));
    float dustMask = smoothstep(0.018, 0.24, luma);
    float coreHighlight = smoothstep(0.10, 0.48, luma);

    // Rich astronomical color grading: creamy warm-gold galactic core + icy silver-blue outer star clouds
    vec3 graded = lin * mix(vec3(0.76, 0.86, 1.18), vec3(1.26, 1.08, 0.86), coreHighlight);
    graded = mix(vec3(0.0004, 0.0009, 0.0022), graded * 3.45, dustMask);

    // Subtle micro-shimmer along dense galactic star clouds
    float microShimmer = 0.96 + 0.04 * noise(vUv * vec2(180.0, 90.0) + vec2(uTime * 0.03, -uTime * 0.02));
    graded *= microShimmer;

    // Crisp pinpoint stars baked in the 8K sky map
    float pinpoint = smoothstep(0.30, 0.82, luma);
    graded += lin * pinpoint * 1.35;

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

  // Approximate blackbody star tint (0 = cool amber K/M, 0.5 = white A/F, 1 = blue-white O/B)
  vec3 starColor(float t) {
    vec3 warm = vec3(1.00, 0.78, 0.54);
    vec3 mid  = vec3(0.98, 0.97, 1.00);
    vec3 cool = vec3(0.66, 0.84, 1.00);
    return t < 0.5 ? mix(warm, mid, t * 2.0) : mix(mid, cool, (t - 0.5) * 2.0);
  }

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float tw1 = sin(uTime * (1.2 + fract(aPhase * 7.13) * 2.8) + aPhase * 6.28318);
    float tw2 = sin(uTime * (0.45 + fract(aPhase * 3.71) * 1.4) + aPhase * 19.4);
    float twinkle = 0.78 + 0.22 * (0.65 * tw1 + 0.35 * tw2);

    vColor = starColor(aTemp) * aBright;
    vTwinkle = twinkle;
    vHero = smoothstep(2.6, 4.6, aSize);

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

    // Crisp Airy-disk core + silky halo
    float core = exp(-r * r * 14.0);
    float halo = exp(-r * 3.8) * 0.42;

    // Subtle 4-point optical diffraction spikes only on brightest hero stars
    float spikeX = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 3.2);
    float spikeY = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 3.2);
    float spikes = (spikeX + spikeY) * 0.45 * vHero;

    float intensity = (core * 1.55 + halo + spikes) * vTwinkle;
    vec3 col = vColor * intensity;
    // Slight hot white core on bright stars
    col += vec3(core * core * 0.65 * vHero);

    gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0));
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
  uniform vec2 uSunScreen;       // Sun NDC [0..1]
  uniform float uVisibility;     // Analytic limb emergence visibility [0..1]
  uniform float uAspect;
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    if (uVisibility <= 0.001 || uIntensity <= 0.001) discard;

    vec2 d = vUv - uSunScreen;
    vec2 da = vec2(d.x * uAspect, d.y);
    float dist = length(da);

    // 1. Tight blazing HDR solar core + crisp concentrated orbital sunrise corona
    // Keeps upper deep-space sky pure velvet black so Milky Way, rings & ANTIGRAVITY pop with cinema contrast!
    float core = exp(-dist * dist * 680.0) * 6.2;
    float innerCorona = exp(-dist * 19.0) * 1.65;
    float outerMie = exp(-dist * 7.8) * 0.42;
    float horizonSpill = exp(-dist * 3.8) * smoothstep(0.65, 0.15, vUv.y) * 0.14;

    // 2. Delicate tight solar diffraction rays right around the rising sun
    float ang = atan(da.y, da.x);
    float ray1 = pow(max(0.0, cos(ang * 6.0 + 0.28 + uTime * 0.03)), 22.0);
    float ray2 = pow(max(0.0, cos(ang * 12.0 - 0.52 - uTime * 0.02)), 30.0);
    float rays = (ray1 * 0.48 + ray2 * 0.22) * exp(-dist * 10.5) * 0.72;

    // 3. Sleek cinema horizontal anamorphic streak hugging the orbital horizon
    float horizNarrow = exp(-abs(da.y) * 155.0) * exp(-abs(da.x) * 2.55);
    float horizSoft   = exp(-abs(da.y) * 42.0)  * exp(-abs(da.x) * 2.40);
    float horizTint   = smoothstep(0.06, 0.55, abs(da.x));
    vec3 anamorphicCol = mix(vec3(1.0, 0.90, 0.68), vec3(0.42, 0.78, 1.0), horizTint);
    vec3 anamorphic = anamorphicCol * (horizNarrow * 0.92 + horizSoft * 0.15);

    // 4. Ultra-subtle pinpoint optical sparkle along axis (NO big distracting donut ring!)
    vec2 axis = vec2(0.5, 0.5) - uSunScreen;
    vec2 g1 = (vUv - (uSunScreen + axis * 0.42)); g1.x *= uAspect;
    vec2 g3 = (vUv - (uSunScreen + axis * 1.38)); g3.x *= uAspect;
    vec3 ghosts = vec3(1.0, 0.84, 0.54) * exp(-length(g1) * 58.0) * 0.06
                + vec3(0.65, 0.88, 1.0) * exp(-length(g3) * 72.0) * 0.05;

    // Combine solar palette: creamy-white blazing core -> rich champagne gold -> focused amber halo
    vec3 col = vec3(0.0);
    col += vec3(1.00, 0.98, 0.92) * core;
    col += vec3(1.00, 0.84, 0.50) * (innerCorona + rays);
    col += vec3(0.98, 0.64, 0.24) * (outerMie + horizonSpill);
    col += anamorphic;
    col += ghosts;

    // Gentle optical breathing shimmer
    float shimmer = 0.97 + 0.03 * sin(uTime * 2.1) * cos(uTime * 0.83);
    col *= uVisibility * uIntensity * shimmer;

    gl_FragColor = vec4(col, 1.0);
  }
`;
