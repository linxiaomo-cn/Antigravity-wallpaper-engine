// V2 Ornate Multi-Layer Sweeping Orbital Rings:
// Variant 0: Champagne-gold & pearl-ivory Saturnian silk hero ribbons
// Variant 1: Counter-inclined Gemini Sapphire-Cyan-Amethyst prism orbital band
// Variant 2: Engraved 2K Celestial Astrolabe degree-tick filigree ring
// Plus 75,000 Keplerian Stardust Stream Particles!

export const ringVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const ringFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uUnfurl;
  uniform float uOpacity;
  uniform float uPulse;
  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform float uVariant;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  float sq(float x) {
    return x * x;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (uOpacity <= 0.001 || uUnfurl <= 0.001) discard;

    float r = vUv.x;
    float theta = vUv.y;

    float arcTheta = theta < 0.25 ? theta + 1.0 : theta;
    // Variant 0 sweeps right->left, Variant 1 counter-sweeps left->right for dramatic dual weave!
    float sweepCoord = uVariant > 0.5 && uVariant < 1.5
      ? clamp((arcTheta - 0.52) / 0.44, 0.0, 1.0)
      : clamp((0.96 - arcTheta) / 0.44, 0.0, 1.0);

    float head = uUnfurl * 1.24;
    float unfurlMask = smoothstep(head, head - 0.24, sweepCoord);
    if (unfurlMask <= 0.001) discard;
    float waveFront = exp(-sq((sweepCoord - (head - 0.06)) * 16.0))
                    * smoothstep(0.02, 0.14, uUnfurl) * smoothstep(1.0, 0.80, uUnfurl);

    // Variant 2: Razor-crisp engraved Celestial Astrolabe filigree & polar degree ticks!
    if (uVariant > 1.5) {
      float hair1 = exp(-sq((r - 0.18) * 180.0));
      float hair2 = exp(-sq((r - 0.82) * 180.0));
      float hairMid = exp(-sq((r - 0.50) * 210.0)) * 0.45;

      float rotTheta = fract(theta + uTime * 0.006);
      float majorTick = smoothstep(0.94, 0.995, cos(rotTheta * 6.2831853 * 48.0));
      float minorTick = smoothstep(0.92, 0.995, cos(rotTheta * 6.2831853 * 192.0));
      float tickMask = majorTick * smoothstep(0.18, 0.24, r) * smoothstep(0.76, 0.68, r) * 0.85
                     + minorTick * smoothstep(0.20, 0.24, r) * smoothstep(0.42, 0.38, r) * 0.45;

      // Tiny glowing orbital node diamonds along the astrolabe equator
      float nodePulse = pow(max(0.0, cos(rotTheta * 6.2831853 * 12.0)), 64.0) * exp(-sq((r - 0.50) * 32.0));

      float val = (hair1 + hair2 + hairMid + tickMask) * 0.55 + nodePulse * 1.8;
      vec3 astroCol = mix(vec3(0.42, 0.78, 1.0), vec3(1.0, 0.84, 0.52), sin(theta * 18.85 + uTime * 0.5) * 0.5 + 0.5);
      astroCol += vec3(0.78, 0.64, 1.0) * nodePulse;
      float alpha = clamp(val * unfurlMask * uOpacity * 0.85, 0.0, 0.9);
      if (alpha < 0.003) discard;
      gl_FragColor = vec4(astroCol * val * unfurlMask * uOpacity * 1.35, alpha);
      return;
    }

    float radialEnv = smoothstep(0.0, 0.14, r) * smoothstep(1.0, 0.80, r);

    float band1 = exp(-sq((r - 0.22) * 12.0)) * 0.98;
    float band2 = exp(-sq((r - 0.46) * 7.2))  * 1.32;
    float band3 = exp(-sq((r - 0.74) * 9.0))  * 0.95;
    float fineGrooves = 0.66 + 0.34 * sin(r * 130.0 + sin(r * 24.0) * 1.6);
    float microGrooves = 0.80 + 0.20 * sin(r * 340.0 - theta * 12.566);

    float cassiniGap = 1.0 - 0.86 * exp(-sq((r - 0.59) * 34.0));
    float enckeGap   = 1.0 - 0.62 * exp(-sq((r - 0.33) * 44.0));

    float flowSpeed = mix(0.060, 0.028, r);
    float flowA = fbm(vec2(r * 16.0, fract(theta - uTime * flowSpeed) * 14.0));
    float flowB = fbm(vec2(r * 32.0 + 4.1, fract(theta - uTime * flowSpeed * 1.45) * 24.0));
    float silkStream = (0.64 + 0.58 * flowA) * (0.78 + 0.34 * flowB);

    float coreFilament = exp(-sq((r - 0.45) * 46.0)) * (0.85 + 0.35 * sin(theta * 18.849 - uTime * 2.2));
    float outerFilament = exp(-sq((r - 0.73) * 42.0)) * (0.75 + 0.30 * cos(theta * 25.132 - uTime * 1.6));

    float density = (band1 + band2 + band3) * fineGrooves * microGrooves * cassiniGap * enckeGap * silkStream;
    density += (coreFilament * 1.05 + outerFilament * 0.72);
    density *= radialEnv;

    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 N = normalize(vWorldNormal);
    float grazing = clamp(1.0 - abs(dot(N, V)), 0.0, 1.0);
    float sheen = 0.78 + 0.62 * pow(grazing, 1.15);

    float sunAlign = dot(normalize(vWorldPos), normalize(uSunDir)) * 0.5 + 0.5;

    vec3 warmGold   = vec3(1.00, 0.84, 0.52);
    vec3 ivorySilk  = vec3(1.00, 0.96, 0.88);
    vec3 geminiBlue = vec3(0.32, 0.66, 1.00);
    vec3 geminiCyan = vec3(0.46, 0.88, 1.00);
    vec3 geminiVio  = vec3(0.68, 0.46, 1.00);

    vec3 col;
    if (uVariant < 0.5) {
      col = mix(warmGold, ivorySilk, clamp(band2 * 0.65 + coreFilament * 0.75, 0.0, 1.0));
      col = mix(col, mix(geminiCyan, geminiVio, r), smoothstep(0.74, 0.96, r) * 0.34 + smoothstep(0.24, 0.05, r) * 0.24);
      col *= mix(0.84, 1.38, smoothstep(0.18, 0.85, sunAlign));
    } else {
      // Counter-sweeping iridescent Gemini prism orbital ribbon!
      float prism = sin(theta * 12.566 + r * 6.0 - uTime * 0.9) * 0.5 + 0.5;
      col = mix(mix(geminiBlue, geminiCyan, prism), geminiVio, smoothstep(0.28, 0.82, r));
      col += vec3(1.0, 0.86, 0.64) * coreFilament * 0.35;
      density *= 0.62;
    }

    vec3 waveCol = uVariant < 0.5 ? vec3(1.0, 0.95, 0.82) : vec3(0.62, 0.92, 1.0);
    col += waveCol * waveFront * 2.3;
    float readyPulse = exp(-sq((r - uPulse) * 14.0)) * smoothstep(0.0, 0.15, uPulse) * smoothstep(1.0, 0.75, uPulse);
    col += mix(geminiCyan, geminiVio, 0.45) * readyPulse * 1.45;

    float alpha = clamp(density * sheen * unfurlMask * uOpacity * 0.78, 0.0, 0.86);
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(col * (density * sheen * 0.68 + waveFront * 1.45 + readyPulse * 0.85) * unfurlMask * uOpacity, alpha);
  }
`;

export const ringDustVertexShader = /* glsl */ `
  attribute float aRadius;
  attribute float aAngle;
  attribute float aHeight;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aTint;

  uniform float uTime;
  uniform float uUnfurl;
  uniform float uOpacity;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float curAngle = aAngle + uTime * aSpeed;
    float normAngle = fract(curAngle / 6.2831853);

    float arcTheta = normAngle < 0.25 ? normAngle + 1.0 : normAngle;
    float sweepCoord = clamp((0.96 - arcTheta) / 0.44, 0.0, 1.0);
    float head = uUnfurl * 1.24;
    float unfurlMask = smoothstep(head, head - 0.24, sweepCoord);

    float yOff = aHeight + sin(curAngle * 3.0 - uTime * 0.8) * 0.04;
    vec3 localPos = vec3(cos(curAngle) * aRadius, yOff, sin(curAngle) * aRadius);

    vec4 mvPos = modelViewMatrix * vec4(localPos, 1.0);
    float dist = max(3.0, -mvPos.z);

    float sparkle = 0.52 + 0.48 * sin(uTime * (2.6 + aSpeed * 12.0) + aAngle * 17.0);

    vec3 goldTint  = vec3(1.00, 0.86, 0.56);
    vec3 ivoryTint = vec3(1.00, 0.97, 0.92);
    vec3 cyanTint  = vec3(0.48, 0.88, 1.00);
    vec3 vioTint   = vec3(0.76, 0.58, 1.00);
    vec3 col;
    if (aTint < 0.45) col = mix(goldTint, ivoryTint, aTint / 0.45);
    else if (aTint < 0.78) col = mix(ivoryTint, cyanTint, (aTint - 0.45) / 0.33);
    else col = mix(cyanTint, vioTint, (aTint - 0.78) / 0.22);

    vColor = col * (0.95 + 0.95 * pow(sparkle, 4.0));
    vAlpha = unfurlMask * uOpacity * (0.35 + 0.65 * sparkle);
    if (vAlpha <= 0.004) {
      gl_PointSize = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist) * (0.8 + 0.35 * sparkle), 1.0, 11.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const ringDustFragmentShader = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float glow = exp(-r * r * 7.5);
    gl_FragColor = vec4(vColor * glow * vAlpha * 1.45, glow * vAlpha);
  }
`;
