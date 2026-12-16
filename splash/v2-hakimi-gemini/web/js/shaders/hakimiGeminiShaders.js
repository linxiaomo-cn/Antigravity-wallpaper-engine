// V2 Centerpiece VFX Shaders:
// 1. Hakimi Celestial Catgirl Living Sprite Shader (zero-gravity silk/hair wave, astral materialization,
//    katana charge gleam, and directional sword-wind stardust dissolve)
// 2. Dual-Axis HDR Volumetric Cross-Slash Shader (vertical + horizontal katana energy arcs + impact shockwave)
// 3. Seamless Cross-Slash -> 3D Crystalline GEMINI 4-Pointed Star Emblem + Twin Sparkle + Engraved Astrolabe Halo
// 4. 18,000 GPU-Choreographed Convergence / Slash-Burst / Stellar-Halo Particles!

// =========================================================================
// 1. HAKIMI LIVING CELESTIAL SPRITE SHADER
// =========================================================================
export const hakimiVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const hakimiFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uSpriteMap;
  uniform float uTime;
  uniform float uAppear;       // 0 -> 1 astral starlight materialization
  uniform float uCharge;       // 0 -> 1 katana energy gather & specular sweep
  uniform float uDissolve;     // 0 -> 1 directional sword-wind stardust scatter
  uniform float uOpacity;

  varying vec2 vUv;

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
      p = p * 2.04 + vec2(11.3, 6.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (uOpacity <= 0.001 || uAppear <= 0.001 || uDissolve >= 0.999) discard;

    // Keep Candidate A's delicate face & jewel eyes (uv ~ 0.49, 0.81) rock-steady while hair & ribbons billow!
    vec2 facePos = vec2(0.49, 0.81);
    float faceDist = length((vUv - facePos) * vec2(1.15, 1.45));
    float swayMask = smoothstep(0.14, 0.42, faceDist);
    float waveX = sin(vUv.y * 10.5 - uTime * 2.4 + vUv.x * 3.0) * 0.0038 * swayMask;
    float waveY = cos(vUv.x * 8.0 - uTime * 1.8) * 0.0022 * swayMask;

    // Directional katana wind pull right as she unleashes the Cross-Slash!
    vec2 slashPull = vec2(0.028, -0.022) * (uDissolve * uDissolve) * (0.5 + 0.5 * noise(vUv * 12.0));
    vec2 uv = vUv + vec2(waveX, waveY) + slashPull;

    if (uv.x < 0.002 || uv.x > 0.998 || uv.y < 0.002 || uv.y > 0.998) discard;

    vec4 tex = texture2D(uSpriteMap, uv);
    if (tex.a < 0.01) discard;

    // Convert sRGB illustration to clean linear HDR space
    vec3 col = pow(max(tex.rgb, vec3(0.0)), vec3(2.05));
    float alpha = tex.a;

    // 1. Astral Materialization Dissolve (bottom-up + radial constellation swirl)
    float nAppear = fbm(uv * 7.5 + vec2(0.0, -uTime * 0.35));
    float appearCoord = (1.0 - uv.y) * 0.42 + length(uv - vec2(0.5, 0.55)) * 0.38 + nAppear * 0.42;
    float appearCut = uAppear * 1.38;
    float appearMask = smoothstep(appearCut - 0.16, appearCut - 0.01, appearCoord);
    float appearKeep = 1.0 - appearMask;
    float appearEdge = exp(-sq((appearCoord - (appearCut - 0.08)) * 18.0))
                     * smoothstep(0.02, 0.15, uAppear) * smoothstep(1.0, 0.82, uAppear);

    // 2. Directional Sword-Wind Starlight Scatter Dissolve (during Cross-Slash!)
    float nDiss = fbm(uv * 11.0 + vec2(uTime * 0.7, -uTime * 0.5));
    float dissCoord = (uv.x * 0.35 + (1.0 - uv.y) * 0.30) + nDiss * 0.55;
    float dissCut = uDissolve * 1.35;
    float dissKeep = smoothstep(dissCut - 0.14, dissCut + 0.04, dissCoord);
    float dissEdge = exp(-sq((dissCoord - dissCut) * 16.0))
                   * smoothstep(0.02, 0.12, uDissolve) * smoothstep(1.0, 0.84, uDissolve);

    float finalMask = appearKeep * dissKeep;
    if (finalMask < 0.005) discard;

    // 3. Subtle iridescent anime rim & specular sweep across her hair, ears & blade
    float sheenCoord = uv.x * 0.72 + uv.y * 0.68;
    float sheenPos = mix(-0.1, 1.45, uCharge);
    float specBand = exp(-sq((sheenCoord - sheenPos) * 10.5)) * smoothstep(0.02, 0.25, uCharge);

    // Subtle natural directional anime rim light (only grazing luminous strands/blade, NO sticker outline!)
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    float softRim = smoothstep(0.92, 0.45, alpha) * smoothstep(0.18, 0.72, luma);
    vec3 rimCol = mix(vec3(0.42, 0.80, 1.0), vec3(1.0, 0.84, 0.54), smoothstep(0.32, 0.72, uv.x));

    // 4. Dazzling anime "SHING!" 4-pointed star glint aligned right on Candidate A's crystal katana blade (uv ~ 0.48, 0.67)
    vec2 bladePos = vec2(0.48, 0.67);
    vec2 bd = uv - bladePos;
    float bDist = length(bd);
    float glintPulse = sin(clamp((uCharge - 0.28) / 0.72, 0.0, 1.0) * 3.14159);
    float glintCore = exp(-bDist * bDist * 1150.0) * 4.4;
    float glintH = exp(-abs(bd.y) * 135.0) * exp(-abs(bd.x) * 9.5) * 2.1;
    float glintV = exp(-abs(bd.x) * 135.0) * exp(-abs(bd.y) * 9.5) * 1.8;
    vec3 bladeGlint = (vec3(1.0, 0.99, 1.0) * glintCore + vec3(0.52, 0.86, 1.0) * glintH + vec3(0.80, 0.58, 1.0) * glintV)
                    * pow(max(0.0, glintPulse), 1.4);

    // Rich anime illustration tone with subtle bloom-safe specular sweep
    col *= (1.02 + 0.12 * uCharge);
    col += rimCol * softRim * (0.22 + 0.28 * uCharge);
    col += mix(vec3(0.56, 0.88, 1.0), vec3(1.0, 0.92, 0.76), 0.45) * specBand * 0.46;
    col += vec3(0.42, 0.82, 1.0) * appearEdge * 2.8;
    col += mix(vec3(0.48, 0.84, 1.0), vec3(0.76, 0.48, 1.0), nDiss) * dissEdge * 3.2;

    float outAlpha = clamp(alpha * finalMask * uOpacity, 0.0, 1.0);
    vec3 finalCol = col + bladeGlint * uOpacity * dissKeep;

    gl_FragColor = vec4(finalCol, outAlpha);
  }
`;

// =========================================================================
// 2. DUAL-AXIS HDR VOLUMETRIC CROSS-SLASH SHADER (十字拔剑剑气)
// =========================================================================
export const crossSlashVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const crossSlashFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uCenter;        // Intersection focal point in screen UV
  uniform float uSlashV;       // 0..1 vertical slash progress (5.38s -> 6.45s)
  uniform float uSlashH;       // 0..1 horizontal slash progress (5.76s -> 6.72s)
  uniform float uImpact;       // 0..1 cross-intersection ignition shockwave (5.96s -> 7.15s)

  varying vec2 vUv;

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

  vec2 rot2(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  }

  // Renders a curved, razor-sharp anime katana plasma cleave sweeping along local Y axis
  vec3 renderKatanaSlash(vec2 p, float prog, float tiltStart, float curveAmt, vec3 colA, vec3 colB) {
    if (prog <= 0.001 || prog >= 0.999) return vec3(0.0);

    // Slight heroic katana slant smoothly aligns straight to exact cross axis as slash crystallizes!
    float curAngle = mix(tiltStart, 0.0, smoothstep(0.18, 0.78, prog));
    vec2 q = rot2(p, curAngle);

    // Crescent curvature flattens cleanly toward the straight Gemini star axis!
    float bend = curveAmt * (1.0 - smoothstep(0.25, 0.80, prog));
    float curvedX = q.x - bend * q.y * q.y;

    // Sweeping tip races across [-0.62 -> +0.62] along the slash axis
    float sweepHead = mix(0.62, -0.62, smoothstep(0.0, 0.42, prog));
    float sweepMask = smoothstep(sweepHead - 0.16, sweepHead + 0.06, q.y);

    // Longitudinal taper (razor sharp needle points at both ends!)
    float maxLen = mix(0.64, 0.24, smoothstep(0.55, 1.0, prog));
    float lenEnv = smoothstep(maxLen, 0.0, abs(q.y));
    float lenCore = pow(lenEnv, 1.15);

    // Turbulent ink-plasma energy wisps streaming off the blade wake
    float turb = noise(vec2(q.y * 14.0, q.x * 26.0 - uTime * 9.0)) * 0.65
               + noise(vec2(q.y * 32.0 + 3.1, q.x * 52.0 + uTime * 14.0)) * 0.35;

    float thickness = mix(0.015, 0.0038, smoothstep(0.15, 0.95, prog)) * (0.45 + 0.95 * lenCore);
    float dist = abs(curvedX);

    // Razor-sharp ufotable dual-layer blade edge + vivid sapphire/gold/violet ink-plasma trails!
    float bladeCore = exp(-sq(dist / max(thickness * 0.34, 0.001))) * 3.9;
    float innerPlasma = exp(-dist / max(thickness * 1.70, 0.002)) * 2.15 * (0.72 + 0.55 * turb);
    // Secondary trailing blade ribbon slightly offset along the slash wake for layered anime depth!
    float wakeDist = abs(curvedX - thickness * 2.4 * (0.5 + 0.5 * turb));
    float secondaryEdge = exp(-sq(wakeDist / max(thickness * 0.55, 0.0015))) * 0.92 * lenCore;
    float outerFlame = exp(-dist / max(thickness * 5.2, 0.005)) * 0.56 * (0.50 + 0.88 * turb);

    float tipDist = length(vec2(curvedX * 2.2, q.y - sweepHead));
    float tipFlash = exp(-tipDist * 42.0) * 3.2 * smoothstep(0.45, 0.05, prog);

    float env = smoothstep(0.0, 0.07, prog) * smoothstep(1.0, 0.56, prog);

    vec3 plasmaCol = mix(colA, colB, smoothstep(-0.35, 0.35, q.y) * 0.7 + turb * 0.3);
    vec3 res = vec3(0.96, 0.98, 1.0) * (bladeCore + tipFlash)
             + plasmaCol * (innerPlasma + outerFlame)
             + mix(colB, vec3(1.0, 0.92, 0.76), 0.35) * secondaryEdge;
    return res * sweepMask * lenEnv * env;
  }

  void main() {
    if (uSlashV <= 0.001 && uSlashH <= 0.001 && uImpact <= 0.001) discard;

    vec2 p = (vUv - uCenter) * vec2(uAspect, 1.0);
    vec3 col = vec3(0.0);

    // 1. Vertical Celestial Cleave (deep Gemini sapphire-blue -> luminous violet)
    col += renderKatanaSlash(
      p, uSlashV, -0.14, 0.24,
      vec3(0.18, 0.56, 1.00), vec3(0.62, 0.34, 1.00)
    );

    // 2. Horizontal Counter-Cleave (champagne-gold -> electric cyan)
    vec2 pHoriz = vec2(-p.y, p.x);
    col += renderKatanaSlash(
      pHoriz, uSlashH, 0.12, -0.20,
      vec3(1.00, 0.76, 0.38), vec3(0.28, 0.80, 1.00)
    );

    // 3. Cross-Intersection Ignition Shockwave & Prismatic Radial Rays!
    if (uImpact > 0.001 && uImpact < 0.999) {
      float r = length(p);
      float ang = atan(p.y, p.x);

      // Tight focused diamond ignition at exact cross intersection (preserves crisp cross silhouette!)
      float burst = exp(-r * r * 310.0) * 3.6 * smoothstep(0.0, 0.10, uImpact) * smoothstep(0.58, 0.08, uImpact);

      // Crisp ethereal crystalline shockwave rings (delicate jewel refraction, never chunky white!)
      float ringR1 = mix(0.02, 0.80, pow(uImpact, 0.62));
      float ringR2 = mix(0.01, 0.58, pow(uImpact, 0.72));
      float shock1 = exp(-sq((r - ringR1) * 76.0)) * smoothstep(1.0, 0.12, uImpact) * 1.15;
      float shock2 = exp(-sq((r - ringR2) * 58.0)) * smoothstep(0.92, 0.18, uImpact) * 0.62;

      float crossRays = pow(max(0.0, cos(ang * 4.0)), 22.0) * exp(-r * 4.2) * 1.35;
      float diagRays  = pow(max(0.0, cos(ang * 8.0 + 0.39)), 28.0) * exp(-r * 7.2) * 0.45;
      float rayEnv = smoothstep(0.0, 0.12, uImpact) * smoothstep(0.88, 0.18, uImpact);

      vec3 ringCol1 = mix(vec3(0.32, 0.76, 1.0), vec3(0.72, 0.42, 1.0), sin(ang * 2.0 + uTime * 3.0) * 0.5 + 0.5);
      vec3 ringCol2 = mix(vec3(1.0, 0.78, 0.42), vec3(0.92, 0.42, 0.64), cos(ang * 3.0) * 0.5 + 0.5);

      col += vec3(0.98, 0.99, 1.0) * burst;
      col += ringCol1 * shock1 + ringCol2 * shock2;
      col += mix(vec3(0.48, 0.84, 1.0), vec3(0.95, 0.78, 0.52), 0.32) * (crossRays + diagRays) * rayEnv;
    }

    if (max(col.r, max(col.g, col.b)) < 0.001) discard;
    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// 3. SEAMLESS CROSS-SLASH -> 3D CRYSTALLINE GEMINI 4-POINTED STAR EMBLEM
// =========================================================================
export const geminiLogoVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const geminiLogoFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uCenter;        // Current emblem screen UV (glides 0.62 -> 0.735)
  uniform float uScale;        // Current emblem visual scale
  uniform float uMorph;        // 0.0 = raw stretched cross-slash axes -> 1.0 = exact Gemini 4-point star!
  uniform float uOpacity;
  uniform float uPulse;        // Final harmonic resonance pulse (13.4s -> 15.0s)

  varying vec2 vUv;

  float sq(float x) {
    return x * x;
  }

  // Exact Superellipse / Astroid Gemini 4-Pointed Star implicit field
  // p = 0.24 -> long razor-thin cross-slash arms; p = 0.51 -> exact iconic Google Gemini star!
  float geminiField(vec2 p, float rad, float pExp) {
    vec2 ap = abs(p) / max(rad, 0.0001);
    return pow(pow(ap.x, pExp) + pow(ap.y, pExp), 1.0 / pExp);
  }

  vec3 geminiAuroraPalette(vec2 p, float t) {
    float ang = atan(p.y, p.x);
    float diag = clamp((p.x - p.y) * 5.6 + 0.5, 0.0, 1.0);
    // Rich, jewel-saturated Google Gemini spectrum: Deep Sapphire Blue -> Electric Cyan -> Amethyst Violet -> Rose-Coral!
    vec3 gBlue   = vec3(0.14, 0.44, 1.00);
    vec3 gCyan   = vec3(0.18, 0.78, 1.00);
    vec3 gViolet = vec3(0.56, 0.28, 0.96);
    vec3 gRose   = vec3(0.92, 0.34, 0.52);

    float wave = sin(ang * 2.0 - t * 1.05) * 0.5 + 0.5;
    return mix(mix(gBlue, gCyan, wave * 0.78), mix(gViolet, gRose, smoothstep(0.32, 0.92, diag)), smoothstep(0.18, 0.86, diag));
  }

  void main() {
    if (uOpacity <= 0.001) discard;

    vec2 p = (vUv - uCenter) * vec2(uAspect, 1.0);
    float r = length(p);
    if (r > 0.42 * uScale + 0.12) discard;

    // 1. Main GEMINI 4-Pointed Star Morph (Cross-Slash -> 8-Facet Real 3D Crystal-Normal Jewel Star!)
    float pExp = mix(0.24, 0.52, uMorph);
    float starRad = mix(0.24, 0.096, uMorph) * uScale;
    float breathe = 1.0 + 0.018 * sin(uTime * 1.9);
    float f = geminiField(p, starRad * breathe, pExp);

    float body = smoothstep(1.030, 0.970, f);
    float bevel = exp(-sq((f - 0.955) * 18.0));

    // Analytic 8-facet luxury diamond cut: divides the 4-point star along X=0, Y=0, and X=±Y diagonals!
    vec2 sp = p / max(starRad, 0.0001);
    float sx = sp.x >= 0.0 ? 1.0 : -1.0;
    float sy = sp.y >= 0.0 ? 1.0 : -1.0;
    float diagSide = abs(sp.x) >= abs(sp.y) ? 1.0 : -1.0;
    // Construct true tilted 3D crystal plane normal for each of the 8 triangular jewel facets!
    vec3 facetN = normalize(vec3(
      sx * (diagSide > 0.0 ? 0.54 : 0.28),
      sy * (diagSide > 0.0 ? 0.28 : 0.54),
      0.84
    ));
    // Animated virtual key light + opposing rim specular light sweeping across the 8 crystal facets!
    vec3 keyL = normalize(vec3(cos(uTime * 0.65) * 0.62, sin(uTime * 0.45) * 0.48 + 0.35, 0.82));
    vec3 rimL = normalize(vec3(-0.68, -0.35, 0.65));
    vec3 viewV = vec3(0.0, 0.0, 1.0);
    float diff = 0.52 + 0.68 * max(0.0, dot(facetN, keyL));
    float spec1 = pow(max(0.0, dot(facetN, normalize(keyL + viewV))), 28.0) * 0.85;
    float spec2 = pow(max(0.0, dot(facetN, normalize(rimL + viewV))), 18.0) * 0.42;

    // Razor-crisp diamond keel ridges along the 4 axes and 4 diagonals
    float axisRidge = exp(-abs(sp.x) * 18.0) + exp(-abs(sp.y) * 18.0);
    float diagRidge = exp(-abs(abs(sp.x) - abs(sp.y)) * 22.0) * 0.55;
    float ridges = (axisRidge + diagRidge) * smoothstep(1.02, 0.12, f);
    float coreHot = exp(-f * f * 7.5);

    // Rich jewel-toned Google Gemini spectrum shaded by the 8 3D crystal facets!
    vec3 starPalette = geminiAuroraPalette(p / max(uScale, 0.01), uTime);
    vec3 starBodyCol = starPalette * (diff * 1.08);
    starBodyCol += mix(vec3(0.88, 0.96, 1.0), starPalette, 0.25) * (spec1 + ridges * 0.42);
    starBodyCol += vec3(1.0, 0.78, 0.92) * spec2;
    starBodyCol += vec3(0.96, 0.99, 1.0) * (coreHot * 0.48);
    starBodyCol += mix(vec3(0.96, 0.99, 1.0), starPalette, 0.45) * bevel * 1.15;

    float outerHalo = exp(-max(0.0, f - 0.92) * 4.4) * 0.44;
    float wideAura  = exp(-r * 9.2 / uScale) * 0.24;
    float tipRays = (exp(-abs(p.y) * 235.0) * exp(-abs(p.x) * 8.6 / uScale)
                  +  exp(-abs(p.x) * 235.0) * exp(-abs(p.y) * 8.6 / uScale)) * 0.70 * uMorph;

    vec3 col = starBodyCol * body
             + starPalette * (outerHalo + wideAura)
             + mix(vec3(0.80, 0.92, 1.0), starPalette, 0.45) * tipRays;

    // 2. Cute Orbiting Twin Companion Micro-Sparkle (Gemini Dual-Sparkle signature!)
    float twinReveal = smoothstep(0.55, 1.0, uMorph);
    if (twinReveal > 0.001) {
      float twinAng = 0.68 + sin(uTime * 0.75) * 0.10;
      vec2 twinPos = vec2(cos(twinAng), sin(twinAng)) * (0.096 * uScale);
      vec2 tp = p - twinPos;
      float tf = geminiField(tp, 0.024 * uScale * (0.94 + 0.08 * sin(uTime * 3.2)), 0.50);
      float tBody = smoothstep(1.08, 0.90, tf);
      float tGlow = exp(-max(0.0, tf - 0.85) * 4.8) * 0.52;
      vec3 twinCol = mix(vec3(0.28, 0.74, 1.0), vec3(0.86, 0.54, 1.0), 0.48) * (tBody * 1.55 + tGlow);
      col += twinCol * twinReveal;
    }

    // 3. Exquisite Multi-Ring Engraved Celestial Astrolabe Reticle around the Gemini Star!
    float haloReveal = smoothstep(0.45, 1.0, uMorph);
    if (haloReveal > 0.001) {
      float ang = atan(p.y, p.x);
      float ringR1 = 0.118 * uScale;
      float ringR2 = 0.146 * uScale;
      float ringR3 = 0.162 * uScale;
      float c1 = exp(-sq((r - ringR1) * 540.0)) * 0.50;
      float c2 = exp(-sq((r - ringR2) * 460.0)) * 0.34;
      float c3 = exp(-sq((r - ringR3) * 520.0)) * 0.22;

      float dashMask2 = smoothstep(0.15, 0.35, abs(sin((ang + uTime * 0.12) * 2.0)));
      float dashMask3 = smoothstep(0.42, 0.62, cos((ang - uTime * 0.09) * 4.0));
      c2 *= dashMask2;
      c3 *= dashMask3;

      float rotAng = ang - uTime * 0.16;
      float ticks = smoothstep(0.95, 0.995, cos(rotAng * 48.0))
                  * smoothstep(ringR1 + 0.002, ringR1 + 0.005, r)
                  * smoothstep(ringR2 - 0.002, ringR2 - 0.006, r) * 0.48;

      float cardPins = pow(max(0.0, cos((ang + uTime * 0.08) * 4.0)), 140.0)
                     * exp(-sq((r - ringR1) * 140.0)) * 1.25;
      float outerDots = pow(max(0.0, cos((ang - uTime * 0.07) * 8.0 + 0.39)), 180.0)
                      * exp(-sq((r - ringR2) * 160.0)) * 0.85;

      vec3 astroCol = mix(vec3(0.42, 0.78, 1.0), vec3(1.0, 0.84, 0.54), sin(ang * 2.0 - uTime * 0.4) * 0.5 + 0.5);
      col += astroCol * (c1 + c2 + c3 + ticks + cardPins + outerDots) * haloReveal;
    }

    // 4. Delicate Razor-Thin Final Harmonic Resonance Ripple (13.45s -> 15.0s, zero fat white donut!)
    if (uPulse > 0.001 && uPulse < 0.999) {
      float pr = mix(0.12, 0.34, pow(uPulse, 0.65)) * uScale;
      float pRing = exp(-sq((r - pr) * 145.0)) * smoothstep(0.0, 0.14, uPulse) * smoothstep(1.0, 0.22, uPulse);
      col += mix(vec3(0.32, 0.78, 1.0), vec3(0.76, 0.48, 1.0), 0.50) * pRing * 0.72;
    }

    col *= uOpacity;
    if (max(col.r, max(col.g, col.b)) < 0.001) discard;
    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// 4. 18,000 GPU-CHOREOGRAPHED CONVERGENCE / CROSS-SLASH BURST / HALO PARTICLES
// =========================================================================
export const slashSparksVertexShader = /* glsl */ `
  attribute vec3 aSeed;     // x: angle/axis, y: radius/speed, z: phase
  attribute float aSize;
  attribute float aGroup;   // 0..0.33 = converge/petals, 0.33..0.67 = V-slash spray, 0.67..1.0 = H-slash spray
  attribute float aTint;

  uniform float uTime;
  uniform float uGather;    // 0..1 starlight gather around Hakimi (3.4s -> 5.35s)
  uniform float uBurstV;    // 0..1 vertical slash explosion + Hakimi scatter (5.38s -> 9.0s)
  uniform float uBurstH;    // 0..1 horizontal slash explosion (5.76s -> 9.4s)
  uniform float uHalo;      // 0..1 tranquil lingering cosmic stardust halo (7.4s -> 15.0s)
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float ang = aSeed.x * 6.2831853;
    float rad = aSeed.y;
    float ph  = aSeed.z;

    vec3 pos = vec3(0.0, 0.0, 0.0);
    float alpha = 0.0;
    float sizeMul = 1.0;

    if (aGroup < 0.34) {
      // Phase A: Swirling starlight petals gathering into Hakimi's blade, then scattering on slash, then tranquil halo!
      float spiralR = mix(7.2 * rad + 1.2, 0.45 * rad + 0.15, pow(uGather, 0.85));
      float spiralAng = ang + uTime * (0.45 + ph * 0.55) + uGather * 2.6;
      vec3 gatherPos = vec3(
        cos(spiralAng) * spiralR * 1.25,
        sin(spiralAng) * spiralR * 0.95 + (ph - 0.5) * 1.6,
        sin(spiralAng * 1.7 + ph * 6.28) * 1.8
      );

      // Scatter gently outward on slash burst, then settle into wide calm orbital halo around Gemini Emblem!
      float burstT = clamp(uBurstV, 0.0, 1.0);
      vec3 scatterDir = normalize(vec3(cos(ang) * 1.35, sin(ang) * 0.92, (ph - 0.5) * 0.8));
      vec3 scatterPos = gatherPos + scatterDir * pow(burstT, 0.55) * (3.8 + rad * 5.2)
                      + vec3(0.0, burstT * 1.15, 0.0);

      pos = mix(gatherPos, scatterPos, smoothstep(0.0, 0.18, burstT));
      // Gentle tranquil drift in final halo phase
      pos.x += sin(uTime * 0.45 + ph * 12.0) * 0.35 * uHalo;
      pos.y += cos(uTime * 0.38 + ang * 2.0) * 0.25 * uHalo;

      float gatherVis = smoothstep(0.0, 0.22, uGather) * (1.0 - smoothstep(0.65, 1.0, burstT) * 0.52);
      alpha = max(gatherVis * 0.85, uHalo * 0.42 * (0.5 + 0.5 * sin(uTime * 2.2 + ph * 20.0)));
      sizeMul = 0.9 + 0.45 * smoothstep(0.55, 1.0, uGather) * (1.0 - burstT);
    } else if (aGroup < 0.67) {
      // Phase B: Vertical Cross-Slash Spray & Hakimi Starlight Dissipation Embers
      float t = clamp(uBurstV, 0.0, 1.0);
      float along = (rad - 0.5) * 11.5;
      float spread = (ph - 0.5) * 2.0;
      float expand = pow(t, 0.48);
      pos = vec3(
        spread * (0.18 + expand * (2.6 + abs(sin(ang)) * 3.8)) + sin(along * 0.6 + uTime * 1.6) * expand * 0.55,
        along * (0.35 + expand * 0.95) - expand * 0.65,
        cos(ang) * expand * 2.4
      );
      alpha = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.22, t) * 1.05;
      sizeMul = mix(1.45, 0.55, t);
    } else {
      // Phase C: Horizontal Cross-Slash Spark Burst & Prismatic Shards
      float t = clamp(uBurstH, 0.0, 1.0);
      float along = (rad - 0.5) * 15.5;
      float spread = (ph - 0.5) * 2.0;
      float expand = pow(t, 0.46);
      pos = vec3(
        along * (0.30 + expand * 0.95) + expand * 0.75,
        spread * (0.16 + expand * (2.2 + abs(cos(ang)) * 3.4)) + cos(along * 0.5 + uTime * 1.8) * expand * 0.48,
        sin(ang) * expand * 2.4
      );
      alpha = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.22, t) * 1.05;
      sizeMul = mix(1.45, 0.55, t);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(2.0, -mvPos.z);

    float sparkle = 0.55 + 0.45 * sin(uTime * (4.0 + ph * 6.0) + ang * 9.0);
    vec3 cBlue = vec3(0.36, 0.72, 1.00);
    vec3 cCyan = vec3(0.62, 0.94, 1.00);
    vec3 cVio  = vec3(0.78, 0.56, 1.00);
    vec3 cGold = vec3(1.00, 0.86, 0.54);
    vec3 col;
    if (aTint < 0.35) col = mix(cBlue, cCyan, aTint / 0.35);
    else if (aTint < 0.70) col = mix(cCyan, cVio, (aTint - 0.35) / 0.35);
    else col = mix(cVio, cGold, (aTint - 0.70) / 0.30);

    vColor = col * (1.1 + 1.15 * pow(sparkle, 3.0));
    vAlpha = alpha * (0.45 + 0.55 * sparkle);
    if (vAlpha <= 0.005) {
      gl_PointSize = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    gl_PointSize = clamp(aSize * sizeMul * uPixelRatio * (26.0 / dist), 1.0, 14.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const slashSparksFragmentShader = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.005) discard;
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    // Crisp tiny 4-pointed diamond sparkle glint!
    float core = exp(-r * r * 11.0);
    float star = (exp(-abs(p.x) * 10.0) * exp(-abs(p.y) * 2.6)
               +  exp(-abs(p.y) * 10.0) * exp(-abs(p.x) * 2.6)) * 0.45;
    float glow = core + star;
    gl_FragColor = vec4(vColor * glow * vAlpha * 1.75, clamp(glow * vAlpha, 0.0, 1.0));
  }
`;
