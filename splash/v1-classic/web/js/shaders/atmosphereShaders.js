// Physically-Inspired Dual-Shell Atmospheric Limb Scattering (Rayleigh Blue + Sunrise Mie Gold)
// Creates the iconic razor-crisp electric cerulean/cyan atmospheric arc over Earth's horizon
// transitioning seamlessly into blazing golden-amber solar scatter on the sunrise limb.

export const atmosphereVertexShader = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const atmosphereFragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform float uIntensity;
  uniform float uPower;
  uniform float uShellBias;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float sq(float x) {
    return x * x;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);

    // BackSide shell: normal points outward, V points toward camera -> dot(N, V) is negative on outer edge
    float viewDot = dot(N, V);
    float rim = clamp(uShellBias - viewDot, 0.0, 1.0);
    float scatter = pow(rim, uPower);

    // Day-to-night terminator modulation so dark limb fades gracefully while sunlit limb blazes!
    float NdotL = dot(N, L);
    float sunLit = smoothstep(-0.32, 0.35, NdotL);

    // Mie forward-scattering golden-champagne bloom near the sunrise point
    float viewSun = max(0.0, dot(-V, L));
    float mieForward = pow(viewSun, 5.5) * smoothstep(-0.22, 0.38, NdotL);
    float terminatorGlow = exp(-sq((NdotL - 0.05) * 4.0));

    // Multi-spectral atmospheric gradient: crisp cobalt outer -> luminous electric cyan -> warm sunrise gold ONLY near sun
    vec3 rayleighOuter = vec3(0.06, 0.32, 0.98);
    vec3 rayleighCore  = vec3(0.28, 0.76, 1.00);
    vec3 sunriseGold   = vec3(1.00, 0.72, 0.30);
    vec3 sunriseWhite  = vec3(1.00, 0.94, 0.78);

    vec3 col = mix(rayleighOuter, rayleighCore, pow(rim, 1.9));
    // Keep center & left horizon vividly cobalt-cyan; warm golden scatter focused on right sunrise limb!
    float sunWarmth = clamp(pow(viewSun, 3.5) * 0.85 + terminatorGlow * 0.22 * pow(viewSun, 1.5), 0.0, 0.92);
    col = mix(col, sunriseGold, sunWarmth);
    col += sunriseWhite * pow(viewSun, 16.0) * pow(rim, 1.6) * 1.35 * sunLit;

    // Sleek controlled limb intensity so atmosphere glows like sapphire-cyan crystal without blowing out white!
    float totalGlow = scatter * (0.14 + 0.92 * sunLit + 0.72 * mieForward) * uIntensity;

    gl_FragColor = vec4(col * totalGlow, clamp(totalGlow, 0.0, 1.0));
  }
`;
