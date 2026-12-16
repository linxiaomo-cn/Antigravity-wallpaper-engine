// V2 Dual-Filter Kawase HDR Bloom + ACES Filmic Composite with Cross-Slash Impact Chromatic Shockwave

export const fullscreenVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const bloomPrefilterFragmentShader = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uTexelSize;
  uniform float uThreshold;
  uniform float uKnee;
  varying vec2 vUv;

  vec3 prefilter(vec3 c) {
    float br = max(c.r, max(c.g, c.b));
    float soft = br - uThreshold + uKnee;
    soft = clamp(soft, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 0.00001);
    float contrib = max(soft, br - uThreshold) / max(br, 0.00001);
    return min(c * contrib, vec3(14.0));
  }

  void main() {
    vec2 h = uTexelSize * 0.5;
    vec3 c0 = prefilter(texture2D(uTex, vUv + vec2(-h.x, -h.y)).rgb);
    vec3 c1 = prefilter(texture2D(uTex, vUv + vec2( h.x, -h.y)).rgb);
    vec3 c2 = prefilter(texture2D(uTex, vUv + vec2(-h.x,  h.y)).rgb);
    vec3 c3 = prefilter(texture2D(uTex, vUv + vec2( h.x,  h.y)).rgb);
    gl_FragColor = vec4((c0 + c1 + c2 + c3) * 0.25, 1.0);
  }
`;

export const kawaseDownFragmentShader = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uHalfPixel;
  varying vec2 vUv;

  void main() {
    vec3 sum = texture2D(uTex, vUv).rgb * 4.0;
    sum += texture2D(uTex, vUv - uHalfPixel).rgb;
    sum += texture2D(uTex, vUv + uHalfPixel).rgb;
    sum += texture2D(uTex, vUv + vec2(uHalfPixel.x, -uHalfPixel.y)).rgb;
    sum += texture2D(uTex, vUv - vec2(uHalfPixel.x, -uHalfPixel.y)).rgb;
    gl_FragColor = vec4(sum / 8.0, 1.0);
  }
`;

export const kawaseUpFragmentShader = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform sampler2D uHighTex;
  uniform vec2 uHalfPixel;
  uniform float uScatter;
  varying vec2 vUv;

  void main() {
    vec2 hp = uHalfPixel;
    vec3 sum = vec3(0.0);
    sum += texture2D(uTex, vUv + vec2(-hp.x * 2.0, 0.0)).rgb;
    sum += texture2D(uTex, vUv + vec2(-hp.x,  hp.y)).rgb * 2.0;
    sum += texture2D(uTex, vUv + vec2(0.0,  hp.y * 2.0)).rgb;
    sum += texture2D(uTex, vUv + vec2( hp.x,  hp.y)).rgb * 2.0;
    sum += texture2D(uTex, vUv + vec2( hp.x * 2.0, 0.0)).rgb;
    sum += texture2D(uTex, vUv + vec2( hp.x, -hp.y)).rgb * 2.0;
    sum += texture2D(uTex, vUv + vec2(0.0, -hp.y * 2.0)).rgb;
    sum += texture2D(uTex, vUv + vec2(-hp.x, -hp.y)).rgb * 2.0;
    vec3 blurred = sum / 12.0;
    vec3 high = texture2D(uHighTex, vUv).rgb;
    gl_FragColor = vec4(high + blurred * uScatter, 1.0);
  }
`;

export const compositeFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uSceneTex;
  uniform sampler2D uBloomTex;
  uniform float uBloomStrength;
  uniform float uExposure;
  uniform float uChromatic;
  uniform float uImpactPulse;     // 0..1 brief anime cross-slash spatial shockwave distortion & CA
  uniform vec2 uImpactCenter;     // screen UV of cross-slash focal point
  uniform float uFade;
  uniform float uTime;
  uniform vec2 uResolution;

  varying vec2 vUv;

  vec3 acesFilmic(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float ign(vec2 p) {
    vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
    return fract(magic.z * fract(dot(p, magic.xy)));
  }

  void main() {
    vec2 uv = vUv;
    vec2 centered = uv - 0.5;
    float r2 = dot(centered, centered);

    // Subtle spatial ripple wave during cross-slash ignition!
    float rippleRing = 0.0;
    if (uImpactPulse > 0.001 && uImpactPulse < 0.999) {
      vec2 fromImpact = uv - uImpactCenter;
      float impDist = length(vec2(fromImpact.x * (uResolution.x / max(uResolution.y, 1.0)), fromImpact.y));
      float dRip = (impDist - uImpactPulse * 0.95) * 14.0;
      rippleRing = exp(-(dRip * dRip))
                 * smoothstep(0.0, 0.12, uImpactPulse) * smoothstep(1.0, 0.15, uImpactPulse);
      uv += normalize(fromImpact + vec2(0.0001)) * rippleRing * 0.0065;
    }

    vec2 caOffset = (uv - 0.5) * (r2 * uChromatic + rippleRing * 0.016);
    float rCol = texture2D(uSceneTex, uv + caOffset).r;
    float gCol = texture2D(uSceneTex, uv).g;
    float bCol = texture2D(uSceneTex, uv - caOffset).b;
    vec3 hdr = vec3(rCol, gCol, bCol);

    vec3 bloom = texture2D(uBloomTex, uv).rgb;
    hdr += bloom * (uBloomStrength + rippleRing * 0.16);

    vec3 col = acesFilmic(hdr * uExposure);
    col = pow(col, vec3(1.0 / 2.2));

    float vig = smoothstep(1.18, 0.32, length(centered * vec2(1.05, 1.22)));
    col *= mix(0.84, 1.0, vig);

    col *= uFade;

    vec2 px = gl_FragCoord.xy + fract(uTime * 17.3) * 19.0;
    float dither = (ign(px) + ign(px + 17.0) - 1.0) / 255.0;
    col = clamp(col + dither, 0.0, 1.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;
