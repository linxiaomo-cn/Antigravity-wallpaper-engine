// V2 Dual-Shell Atmospheric Limb Scattering (Rayleigh Cobalt-Cyan + Sunrise Mie Gold)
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
  uniform float uTime;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float sq(float x) {
    return x * x;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);

    float viewDot = dot(N, V);
    float rim = clamp(uShellBias - viewDot, 0.0, 1.0);
    float scatter = pow(rim, uPower);

    float NdotL = dot(N, L);
    float sunLit = smoothstep(-0.32, 0.35, NdotL);

    float viewSun = max(0.0, dot(-V, L));
    float mieForward = pow(viewSun, 5.5) * smoothstep(-0.22, 0.38, NdotL);
    float terminatorGlow = exp(-sq((NdotL - 0.05) * 4.0));

    vec3 rayleighOuter = vec3(0.06, 0.32, 0.98);
    vec3 rayleighCore  = vec3(0.28, 0.76, 1.00);
    vec3 sunriseGold   = vec3(1.00, 0.72, 0.30);
    vec3 sunriseWhite  = vec3(1.00, 0.94, 0.78);

    vec3 col = mix(rayleighOuter, rayleighCore, pow(rim, 1.9));
    float sunWarmth = clamp(pow(viewSun, 3.5) * 0.85 + terminatorGlow * 0.22 * pow(viewSun, 1.5), 0.0, 0.92);
    col = mix(col, sunriseGold, sunWarmth);
    col += sunriseWhite * pow(viewSun, 16.0) * pow(rim, 1.6) * 1.35 * sunLit;

    float totalGlow = scatter * (0.14 + 0.92 * sunLit + 0.72 * mieForward) * uIntensity;

    // Whisper-delicate Orbital Aurora Borealis dancing along Earth's northern-left twilight limb!
    float northLeftMask = smoothstep(-0.08, -0.42, N.x) * smoothstep(0.45, 0.86, N.y) * smoothstep(0.22, -0.18, NdotL);
    float curtain = sin(N.x * 26.0 + uTime * 0.55 + sin(N.z * 14.0 - uTime * 0.35) * 1.4) * 0.5 + 0.5;
    curtain = pow(curtain, 2.6) * (0.65 + 0.35 * sin(N.x * 58.0 - uTime * 0.9));
    float auroraBand = exp(-sq((rim - 0.44) * 5.2)) * northLeftMask * curtain;
    vec3 auroraCol = mix(vec3(0.14, 0.92, 0.68), vec3(0.56, 0.42, 1.0), smoothstep(0.32, 0.62, rim));

    vec3 outCol = col * totalGlow + auroraCol * auroraBand * 0.38 * uIntensity;
    gl_FragColor = vec4(outCol, clamp(totalGlow + auroraBand * 0.28, 0.0, 1.0));
  }
`;
