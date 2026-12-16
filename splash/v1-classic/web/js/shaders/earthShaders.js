// 8K Photorealistic Orbital Earth Surface + Elevated Volumetric Cloud Layer Shaders
// Features: day/night terminator scattering, ocean sun-glint specular, mountain relief,
// projected cloud shadows, atmospheric limb tinting, and sparkling Black Marble city lights.

export const earthVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vTangent;
  varying vec3 vBitangent;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);

    // Compute spherical tangent frame for crisp normal-map bump lighting
    vec3 up = abs(vWorldNormal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vTangent = normalize(cross(up, vWorldNormal));
    vBitangent = normalize(cross(vWorldNormal, vTangent));

    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const earthFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uSpecMap;
  uniform sampler2D uNormalMap;
  uniform sampler2D uCloudsMap;

  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform float uCloudOffset;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vTangent;
  varying vec3 vBitangent;

  float sq(float x) {
    return x * x;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Sample 8K Day, 8K Night, Specular water mask, and Normal relief
    vec3 dayTex = pow(max(texture2D(uDayMap, vUv).rgb, vec3(0.0)), vec3(2.2));
    vec3 nightTex = pow(max(texture2D(uNightMap, vUv).rgb, vec3(0.0)), vec3(2.1));
    float waterMask = texture2D(uSpecMap, vUv).r;
    vec3 nmap = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;

    // Perturb normal slightly on landmasses for grazing terminator relief
    float landMask = 1.0 - smoothstep(0.15, 0.55, waterMask);
    vec3 bumpN = normalize(N + (vTangent * nmap.x + vBitangent * nmap.y) * (0.28 * landMask));

    // Diffuse illumination with sculpted grazing sunrise wrap across the right hemisphere
    float NdotL = dot(N, L);
    float bumpNdotL = dot(bumpN, L);
    float dayFactor = smoothstep(-0.14, 0.24, NdotL);
    float diffuse = max(0.0, bumpNdotL * 0.88 + 0.12);
    float grazingWarmth = exp(-sq((NdotL - 0.04) * 4.2));

    // Sample drifting clouds to project soft volumetric cloud shadows onto Earth surface
    vec2 cloudUv = vec2(vUv.x + uCloudOffset, vUv.y);
    vec2 shadowUv = vec2(cloudUv.x - 0.0020, clamp(cloudUv.y + 0.0008, 0.001, 0.999));
    float cloudShadow = texture2D(uCloudsMap, shadowUv).r;
    float cloudCover = texture2D(uCloudsMap, cloudUv).r;
    float shadowAtten = 1.0 - cloudShadow * 0.52 * smoothstep(-0.04, 0.32, NdotL);

    // Rich deep sapphire ocean + warm natural land albedo
    vec3 richOcean = dayTex * vec3(0.55, 0.86, 1.32);
    vec3 richLand  = dayTex * vec3(1.18, 1.08, 0.94);
    vec3 albedo = mix(richLand, richOcean, smoothstep(0.25, 0.65, waterMask));

    // Warm golden-amber sunrise tint near terminator, bright golden-white toward sunlit east
    vec3 sunColor = mix(vec3(1.0, 0.95, 0.84), vec3(1.0, 0.62, 0.24), smoothstep(0.46, -0.02, NdotL));
    vec3 litDay = albedo * sunColor * (pow(diffuse, 0.78) * 1.85 + grazingWarmth * 0.26) * shadowAtten;

    // Blazing golden ocean sun-glint specular reflection (Blinn-Phong + grazing Fresnel!)
    vec3 H = normalize(L + V);
    float NdotH = max(0.0, dot(N, H));
    float NdotV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - NdotV, 4.6);

    float specTight = pow(NdotH, 85.0) * 2.4;
    float specBroad = pow(NdotH, 14.0) * 0.62;
    vec3 specColor = mix(vec3(1.0, 0.94, 0.76), vec3(1.0, 0.68, 0.28), smoothstep(0.38, -0.02, NdotL));
    vec3 oceanSpec = specColor * (specTight + specBroad) * waterMask * smoothstep(-0.10, 0.16, NdotL) * shadowAtten;

    // Sleek atmospheric Rayleigh blue veil over surface at grazing view angles (kept crisp, not milky!)
    vec3 atmoBlue = mix(vec3(0.10, 0.46, 1.00), vec3(1.00, 0.66, 0.28), grazingWarmth * smoothstep(-0.12, 0.22, NdotL));
    float limbMix = fresnel * (0.18 + 0.62 * smoothstep(-0.22, 0.28, NdotL));
    vec3 surfaceDay = litDay + oceanSpec;

    // Night & twilight hemisphere: sparkling 8K NASA Black Marble golden-amber city lights!
    float nightMask = smoothstep(0.26, -0.06, NdotL);
    float twinkle = 0.88 + 0.12 * sin(uTime * 3.8 + hash(floor(vUv * vec2(1800.0, 900.0))) * 62.83);
    // Boost city-light contrast & warm amber radiance so European/Mediterranean coastlines sparkle vividly!
    vec3 cityLifted = pow(max(nightTex, vec3(0.0)), vec3(0.76));
    vec3 cityBase = cityLifted * vec3(1.75, 1.10, 0.42) * 4.65;
    float cloudDiffuse = mix(1.0, 0.48, smoothstep(0.32, 0.90, cloudCover));
    vec3 cityLights = cityBase * nightMask * cloudDiffuse * twinkle;

    // Subtle deep twilight-blue earthshine on dark hemisphere
    vec3 nightAmbient = dayTex * vec3(0.015, 0.032, 0.072) * (1.0 - dayFactor);

    vec3 finalCol = surfaceDay * dayFactor + nightAmbient + cityLights;
    finalCol = mix(finalCol, atmoBlue * (0.42 + 0.88 * max(0.0, NdotL + 0.15)), clamp(limbMix * 0.62, 0.0, 0.76));

    // Crisp illuminated electric cyan-gold horizon rim line right on the planetary edge
    float rimEdge = pow(1.0 - NdotV, 7.2);
    vec3 rimTint = mix(vec3(0.18, 0.66, 1.0), vec3(1.0, 0.82, 0.44), smoothstep(0.25, 0.85, dot(-V, L) * 0.5 + 0.5) * smoothstep(-0.1, 0.35, NdotL));
    finalCol += rimTint * rimEdge * (0.24 + 1.15 * smoothstep(-0.20, 0.32, NdotL));

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export const cloudsVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const cloudsFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uCloudsMap;
  uniform sampler2D uNightMap;
  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform float uCloudOffset;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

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

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);

    vec2 uvMain = vec2(vUv.x + uCloudOffset, vUv.y);
    float c1 = texture2D(uCloudsMap, uvMain).r;
    if (c1 < 0.08) discard;
    // Fine procedural wispy micro-detail so clouds stay crisp at native 2K zoom
    float micro = noise(uvMain * vec2(140.0, 70.0) + vec2(uTime * 0.015, 0.0)) * 0.65
                + noise(uvMain * vec2(290.0, 145.0) - vec2(0.0, uTime * 0.01)) * 0.35;
    float cloud = smoothstep(0.14, 0.88, c1 * (0.86 + 0.28 * micro));
    if (cloud < 0.01) discard;

    float NdotL = dot(N, L);
    float NdotV = clamp(dot(N, V), 0.0, 1.0);

    // Luminous bright white sunlit clouds turning golden-champagne along the sunrise horizon!
    float dayLit = smoothstep(-0.15, 0.24, NdotL);
    float sunsetBand = exp(-sq((NdotL - 0.03) * 4.8));

    // Forward Mie sun-scattering through high-altitude clouds near the sun direction
    float sunAlign = max(0.0, dot(-V, L));
    float forwardScatter = pow(sunAlign, 5.0) * smoothstep(-0.18, 0.30, NdotL);

    vec3 dayCloudCol = mix(vec3(0.98, 0.98, 1.00), vec3(1.00, 0.78, 0.42), sunsetBand * 0.82);
    dayCloudCol += vec3(1.00, 0.84, 0.48) * forwardScatter * 1.25;

    // Subtle twilight indigo on night clouds + warm diffused up-glow from big cities below!
    vec3 cityBelow = pow(texture2D(uNightMap, vUv).rgb, vec3(1.6));
    vec3 nightCloudCol = vec3(0.014, 0.028, 0.068) + cityBelow * vec3(0.88, 0.52, 0.18) * 0.85;

    vec3 col = mix(nightCloudCol, dayCloudCol * (0.48 + 1.42 * pow(max(0.0, NdotL + 0.16), 0.72)), dayLit);

    // Subtle blue atmospheric scatter on cloud edges near limb
    float limb = pow(1.0 - NdotV, 4.0);
    col = mix(col, vec3(0.36, 0.74, 1.0) * (0.35 + 0.85 * dayLit), limb * 0.32);

    float alpha = cloud * (0.22 + 0.72 * dayLit + 0.16 * sunsetBand);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
  }
`;
