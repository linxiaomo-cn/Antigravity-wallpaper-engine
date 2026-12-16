// Signature Sweeping 3D Luminous Orbital Gravity Rings + 60,000 Keplerian Stardust Stream Shaders
// Recreates and elevates the iconic sweeping Saturnian/Interstellar luminous arcs behind ANTIGRAVITY.

export const ringVertexShader = /* glsl */ `
  varying vec2 vUv;        // vUv.x = radial [0..1] (inner->outer), vUv.y = angular [0..1] around ring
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
  uniform float uUnfurl;       // 0.0 -> 1.0 progressive sweeping reveal across the sky
  uniform float uOpacity;      // master opacity envelope
  uniform float uPulse;        // subtle gravitational wave pulse at READY
  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform float uVariant;      // 0.0 = hero sweeping golden-ivory ring, 1.0 = subtle cyan-gold accent arc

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
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (uOpacity <= 0.001 || uUnfurl <= 0.001) discard;

    float r = vUv.x;         // 0 = inner edge, 1 = outer edge
    float theta = vUv.y;     // 0..1 around the full orbital circumference

    // Progressive sweeping unfurl strictly across the visible upper sky arc (right -> center -> left)
    // Early-discard un-unfurled fragments BEFORE running multi-octave fbm()!
    float arcTheta = theta < 0.25 ? theta + 1.0 : theta;
    float sweepCoord = clamp((0.96 - arcTheta) / 0.44, 0.0, 1.0);
    float head = uUnfurl * 1.24;
    float unfurlMask = smoothstep(head, head - 0.24, sweepCoord);
    if (unfurlMask <= 0.001) discard;

    // Smooth radial feather at inner & outer borders
    float radialEnv = smoothstep(0.0, 0.14, r) * smoothstep(1.0, 0.80, r);

    // Multi-layered concentric Saturnian/gravitational silk bands & crisp divisions
    float band1 = exp(-sq((r - 0.22) * 12.0)) * 0.98;
    float band2 = exp(-sq((r - 0.46) * 7.2))  * 1.32;
    float band3 = exp(-sq((r - 0.74) * 9.0))  * 0.95;
    float fineGrooves = 0.66 + 0.34 * sin(r * 130.0 + sin(r * 24.0) * 1.6);
    float microGrooves = 0.80 + 0.20 * sin(r * 340.0 - theta * 12.566);

    // Natural Cassini-like dark division carving crisp hierarchy between inner & outer ribbons
    float cassiniGap = 1.0 - 0.86 * exp(-sq((r - 0.59) * 34.0));
    float enckeGap   = 1.0 - 0.62 * exp(-sq((r - 0.33) * 44.0));

    // Flowing azimuthal plasma streaks moving swiftly along Keplerian streamlines
    float flowSpeed = mix(0.055, 0.025, r); // Inner orbits faster than outer!
    float flowA = fbm(vec2(r * 16.0, fract(theta - uTime * flowSpeed) * 14.0));
    float flowB = fbm(vec2(r * 32.0 + 4.1, fract(theta - uTime * flowSpeed * 1.45) * 24.0));
    float silkStream = (0.64 + 0.58 * flowA) * (0.78 + 0.34 * flowB);

    // Crisp luminous silk filament highlights
    float coreFilament = exp(-sq((r - 0.45) * 46.0)) * (0.85 + 0.35 * sin(theta * 18.849 - uTime * 2.2));
    float outerFilament = exp(-sq((r - 0.73) * 42.0)) * (0.75 + 0.30 * cos(theta * 25.132 - uTime * 1.6));

    float density = (band1 + band2 + band3) * fineGrooves * microGrooves * cassiniGap * enckeGap * silkStream;
    density += (coreFilament * 1.05 + outerFilament * 0.72);
    density *= radialEnv;

    // Radiant golden-white wavefront right at the leading edge of the sweeping ring!
    float waveFront = exp(-sq((sweepCoord - (head - 0.06)) * 16.0))
                    * smoothstep(0.02, 0.14, uUnfurl) * smoothstep(1.0, 0.80, uUnfurl);

    // Rich viewing-angle sheen (luminous silky sheen from orbital perspective!)
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 N = normalize(vWorldNormal);
    float grazing = clamp(1.0 - abs(dot(N, V)), 0.0, 1.0);
    float sheen = 0.78 + 0.62 * pow(grazing, 1.15);

    // Subtle sun-side luminous modulation (warm champagne-gold on sunlit right, pearlescent ivory-cyan on left!)
    float sunAlign = dot(normalize(vWorldPos), normalize(uSunDir)) * 0.5 + 0.5;

    // Color palette matching reference video's iconic champagne-gold / warm-ivory / pearl-cyan streams
    vec3 warmGold  = vec3(1.00, 0.84, 0.52);
    vec3 ivorySilk = vec3(1.00, 0.96, 0.88);
    vec3 paleCyan  = vec3(0.58, 0.86, 1.00);
    vec3 softViolet = vec3(0.76, 0.70, 1.00);

    vec3 col;
    if (uVariant < 0.5) {
      col = mix(warmGold, ivorySilk, clamp(band2 * 0.65 + coreFilament * 0.75, 0.0, 1.0));
      col = mix(col, mix(paleCyan, softViolet, r), smoothstep(0.74, 0.96, r) * 0.30 + smoothstep(0.24, 0.05, r) * 0.22);
      col *= mix(0.84, 1.38, smoothstep(0.18, 0.85, sunAlign));
    } else {
      // Secondary delicate translucent orbital accent arc
      col = mix(paleCyan, warmGold, 0.52 + 0.30 * sin(r * 9.0 + uTime * 0.4));
      density *= 0.45;
    }

    // Add luminous wavefront burst during reveal + gentle readiness gravity pulse
    col += vec3(1.0, 0.95, 0.82) * waveFront * 2.2;
    float readyPulse = exp(-sq((r - uPulse) * 14.0)) * smoothstep(0.0, 0.15, uPulse) * smoothstep(1.0, 0.75, uPulse);
    col += vec3(0.72, 0.94, 1.0) * readyPulse * 1.25;

    float alpha = clamp(density * sheen * unfurlMask * uOpacity * 0.78, 0.0, 0.84);
    if (alpha < 0.002) discard;

    // Silky luminous balance: radiant champagne-gold & pearl filaments without clipping to flat white
    gl_FragColor = vec4(col * (density * sheen * 0.68 + waveFront * 1.35 + readyPulse * 0.75) * unfurlMask * uOpacity, alpha);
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
    // Smooth Keplerian orbital motion
    float curAngle = aAngle + uTime * aSpeed;
    float normAngle = fract(curAngle / 6.2831853);

    // Match visible upper-arc sweeping unfurl timing (right -> center -> left)
    float arcTheta = normAngle < 0.25 ? normAngle + 1.0 : normAngle;
    float sweepCoord = clamp((0.96 - arcTheta) / 0.44, 0.0, 1.0);
    float head = uUnfurl * 1.24;
    float unfurlMask = smoothstep(head, head - 0.24, sweepCoord);

    // Subtle vertical wave ripple along the orbital plane
    float yOff = aHeight + sin(curAngle * 3.0 - uTime * 0.8) * 0.04;
    vec3 localPos = vec3(cos(curAngle) * aRadius, yOff, sin(curAngle) * aRadius);

    vec4 mvPos = modelViewMatrix * vec4(localPos, 1.0);
    float dist = max(3.0, -mvPos.z);

    // Diamond sparkle twinkle
    float sparkle = 0.55 + 0.45 * sin(uTime * (2.6 + aSpeed * 12.0) + aAngle * 17.0);

    vec3 goldTint = vec3(1.00, 0.86, 0.56);
    vec3 ivoryTint = vec3(1.00, 0.97, 0.92);
    vec3 cyanTint = vec3(0.62, 0.88, 1.00);
    vec3 col = aTint < 0.6 ? mix(goldTint, ivoryTint, aTint / 0.6) : mix(ivoryTint, cyanTint, (aTint - 0.6) / 0.4);

    vColor = col * (0.95 + 0.85 * pow(sparkle, 4.0));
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
