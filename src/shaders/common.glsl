// ============================================================================
// common.glsl — Shared GLSL ES 3.00 Math, Noise, Sky, Optics, & Marsh Palettes
// ============================================================================
// Credits & Adapted Sources:
// 1. Shader Art Coding Library (MIT) — https://github.com/gokayfem/shader-skills
//    - Integer PCG hashes (pcgHash, pcg3d, hash12, hash22, hash33; after Jarzynski & Olano, JCGT 2020)
//    - Exact sRGB/Linear EOTF & OETF, AgX tonemapping (Sobotka / Wrensch), TPDF dither
//    - Water dispersion & analytic wave derivatives (waterDispersion, waterWaveD, shorelineWaveMask)
//    - Exact dielectric Fresnel & Beer-Lambert transmittance (fresnelDielectric, beerTransmittance)
//    - Atmospheric Rayleigh/Mie/Ozone constants & sunDisk (after Hillaire EGSR 2020; Neckel 1996)
//    - Foliage spring-harmonic wind gust model (foliageSpringHarmonic, foliageWindGust)
// 2. GLSL Terrain Studies — https://github.com/gokayfem/glsl-studies/tree/main/terrain/lib
//    - 08_tidal_marsh.glsl: golden Spartina sward & glossy intertidal mud palettes, backlit grass glow
//    - 33_wet_slate_reed_bank.glsl: cleaved slate slabs, bedding micro-grain, wet mineral sheen
//    - 35_marsh_creek_fork.glsl: intertidal mud ripples/runnels/desiccation, wrack line, capillary wetness
//    - 36_marsh_blocked_levee.glsl: compacted ochre-earth levee crown, shell-hash grit, fescue turf, riprap toe
//    (All sine hashes replaced with integer PCG hashes for cross-GPU determinism.)
// ============================================================================

const float PI  = 3.14159265358979;
const float TAU = 6.28318530717959;
const mat2 OCTAVE_ROT = mat2(0.8, 0.6, -0.6, 0.8);

float saturate(float x) { return clamp(x, 0.0, 1.0); }
vec3 saturate(vec3 x) { return clamp(x, 0.0, 1.0); }
float band(float a, float b, float x) { return smoothstep(a, b, x); }

float smoother(float a, float b, float x) {
    float t = clamp((x - a) / max(b - a, 1e-6), 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

vec3 safeNormalize(vec3 v) {
    float l2 = dot(v, v);
    return l2 > 1e-12 ? v * inversesqrt(l2) : vec3(0.0, 1.0, 0.0);
}

vec2 safeNormalize2(vec2 v) {
    float l2 = dot(v, v);
    return l2 > 1e-12 ? v * inversesqrt(l2) : vec2(1.0, 0.0);
}

float safePow(float b, float e) {
    return pow(max(b, 0.0), e);
}

// ----------------------------------------------------------------------------
// Integer PCG Hashes (Jarzynski & Olano, JCGT 2020) — zero sine hashes
// ----------------------------------------------------------------------------
uint pcgHash(uint v) {
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

uvec3 pcg3d(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return v;
}

float uintToUnit(uint h) { return float(h >> 8u) * (1.0 / 16777216.0); }
vec2 uintToUnit(uvec2 h) { return vec2(h >> 8u) * (1.0 / 16777216.0); }
vec3 uintToUnit(uvec3 h) { return vec3(h >> 8u) * (1.0 / 16777216.0); }

float hash11(float p) {
    return uintToUnit(pcgHash(uint(int(floor(p)))));
}

float hash12(vec2 p) {
    uvec2 q = uvec2(ivec2(floor(p)));
    return uintToUnit(pcgHash(q.x + pcgHash(q.y)));
}

vec2 hash22(vec2 p) {
    ivec2 q = ivec2(floor(p));
    return uintToUnit(pcg3d(uvec3(q.x, q.y, 0x2545u))).xy;
}

vec3 hash33(vec3 p) {
    return uintToUnit(pcg3d(uvec3(ivec3(floor(p)))));
}

// ----------------------------------------------------------------------------
// Noise & fBm (PCG-backed value noise & rotated octaves)
// ----------------------------------------------------------------------------
float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = p - i;
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbmMarsh(vec2 p) {
    return 0.54 * valueNoise(p)
         + 0.27 * valueNoise(OCTAVE_ROT * p * 2.03 + vec2(17.0, 5.1))
         + 0.13 * valueNoise(p * 4.19 - vec2(8.0, 3.4))
         + 0.06 * valueNoise(OCTAVE_ROT * p * 8.37 + vec2(2.7, 11.3));
}

float fbmMarsh2(vec2 p) {
    return 0.67 * valueNoise(p)
         + 0.33 * valueNoise(OCTAVE_ROT * p * 2.07 + vec2(13.0, 7.0));
}

float ridgeNoise(vec2 p) {
    return 1.0 - abs(2.0 * fbmMarsh2(p) - 1.0);
}

// ----------------------------------------------------------------------------
// Color Space, Tonemapping & Dithering
// ----------------------------------------------------------------------------
vec3 srgbToLinear(vec3 c) {
    c = max(c, 0.0);
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

vec3 linearToSrgb(vec3 c) {
    c = max(c, 0.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 tonemapAgX(vec3 c) {
    const mat3 inset = mat3(
        0.842479062253094, 0.0423282422610123, 0.0423756549057051,
        0.0784335999999992, 0.878468636469772, 0.0784336,
        0.0792237451477643, 0.0791661274605434, 0.879142973793104
    );
    const mat3 outset = mat3(
        1.19687900512017, -0.0528968517574562, -0.0529716355144438,
        -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
        -0.0990297440797205, -0.0989611768448433, 1.15107367264116
    );
    const float minEv = -12.47393;
    const float maxEv = 4.026069;
    c = inset * max(c, 0.0);
    c = clamp((log2(max(c, 1e-10)) - minEv) / (maxEv - minEv), 0.0, 1.0);
    vec3 x2 = c * c;
    vec3 x4 = x2 * x2;
    c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
    c = outset * c;
    return pow(max(c, 0.0), vec3(2.2));
}

vec3 ditherTPDF(vec2 fragCoord, int frame) {
    vec2 r = hash22(floor(fragCoord) + 7919.0 * float(frame % 1024));
    return vec3((r.x + r.y - 1.0) / 255.0);
}

// ----------------------------------------------------------------------------
// 16-bit Height Texture Sampling (manual bilinear on R=hHi, G=hLo, B=cutMask)
// ----------------------------------------------------------------------------
float decodeHeight16(vec4 texel) {
    return (texel.r * 256.0 + texel.g) / 257.0;
}

vec2 sampleHeightAndCut16(sampler2D heightTex, vec2 uv) {
    ivec2 dim = textureSize(heightTex, 0);
    vec2 fDim = vec2(dim);
    vec2 p = clamp(uv, 0.0, 1.0) * fDim - 0.5;
    vec2 ip = floor(p);
    vec2 f = clamp(p - ip, 0.0, 1.0);
    ivec2 maxC = dim - 1;
    ivec2 c00 = clamp(ivec2(ip), ivec2(0), maxC);
    ivec2 c10 = clamp(ivec2(ip) + ivec2(1, 0), ivec2(0), maxC);
    ivec2 c01 = clamp(ivec2(ip) + ivec2(0, 1), ivec2(0), maxC);
    ivec2 c11 = clamp(ivec2(ip) + ivec2(1, 1), ivec2(0), maxC);

    vec4 s00 = texelFetch(heightTex, c00, 0);
    vec4 s10 = texelFetch(heightTex, c10, 0);
    vec4 s01 = texelFetch(heightTex, c01, 0);
    vec4 s11 = texelFetch(heightTex, c11, 0);

    float h0 = mix(decodeHeight16(s00), decodeHeight16(s10), f.x);
    float h1 = mix(decodeHeight16(s01), decodeHeight16(s11), f.x);
    float h = mix(h0, h1, f.y);

    float m0 = mix(s00.b, s10.b, f.x);
    float m1 = mix(s01.b, s11.b, f.x);
    float cutMask = mix(m0, m1, f.y);

    return vec2(h, cutMask);
}

float sampleHeight16(sampler2D heightTex, vec2 uv) {
    return sampleHeightAndCut16(heightTex, uv).x;
}

// Fast single-tap 16-bit height lookup for shadow/reflection marching (4x faster than bilinear)
float sampleHeight16Fast(sampler2D heightTex, vec2 uv) {
    ivec2 dim = textureSize(heightTex, 0);
    ivec2 c = clamp(ivec2(clamp(uv, 0.0, 1.0) * vec2(dim - 1)), ivec2(0), dim - 1);
    return decodeHeight16(texelFetch(heightTex, c, 0));
}

vec3 computeTerrainNormal(sampler2D heightTex, vec2 uv, float worldSizeM, float heightScaleM) {
    vec2 dim = vec2(textureSize(heightTex, 0));
    vec2 texel = 1.0 / max(dim, vec2(1.0));
    float hL = sampleHeight16(heightTex, uv - vec2(texel.x, 0.0)) * heightScaleM;
    float hR = sampleHeight16(heightTex, uv + vec2(texel.x, 0.0)) * heightScaleM;
    float hD = sampleHeight16(heightTex, uv - vec2(0.0, texel.y)) * heightScaleM;
    float hU = sampleHeight16(heightTex, uv + vec2(0.0, texel.y)) * heightScaleM;
    float spanX = 2.0 * texel.x * worldSizeM;
    float spanZ = 2.0 * texel.y * worldSizeM;
    return safeNormalize(vec3(-(hR - hL) / max(spanX, 1e-4), 1.0, -(hU - hD) / max(spanZ, 1e-4)));
}

// ----------------------------------------------------------------------------
// Physical Rayleigh + Mie Sky, Sun Disc, & Coastal Clouds
// Adapted from shader-art-coding/atmosphere.glsl & glsl-studies/08_tidal_marsh.glsl
// ----------------------------------------------------------------------------
float phaseRayleigh(float mu) {
    return 3.0 / (16.0 * PI) * (1.0 + mu * mu);
}

float phaseCornetteShanks(float mu, float g) {
    float g2 = g * g;
    return 3.0 / (8.0 * PI) * (1.0 - g2) * (1.0 + mu * mu)
         / ((2.0 + g2) * safePow(max(1.0 + g2 - 2.0 * g * mu, 1e-5), 1.5));
}

vec3 sunTransmittance(vec3 sunDir) {
    // Analytic single-scattering optical depth through Rayleigh + Mie + Ozone for sun elevation
    float sinEl = max(sunDir.y, 0.015);
    float airMass = 1.0 / (sinEl + 0.15 * safePow(max(sunDir.y * 57.2958 + 3.885, 0.1), -1.253));
    const vec3 rayleigh = vec3(5.802, 13.558, 33.1) * 1e-3;
    const float mie = 3.996e-3;
    const vec3 ozone = vec3(0.650, 1.881, 0.085) * 1e-3;
    vec3 optDepth = (rayleigh * 8.0 + mie * 1.4 + ozone * 12.0) * airMass * 0.45;
    return exp(-optDepth);
}

vec3 sunColorLinear(vec3 sunDir) {
    vec3 T = sunTransmittance(sunDir);
    return T * 3.1;
}

vec3 sunDisk(vec3 rd, vec3 sunDir, float angularRadius, float pixelAngle) {
    float ang = acos(clamp(dot(rd, sunDir), -1.0, 1.0));
    float edge = 1.0 - smoothstep(angularRadius - pixelAngle, angularRadius + pixelAngle, ang);
    float r = clamp(ang / max(angularRadius, 1e-5), 0.0, 1.0);
    float muLimb = sqrt(max(1.0 - r * r, 0.0));
    vec3 limb = pow(max(vec3(muLimb), 1e-4), vec3(0.397, 0.503, 0.652));
    return edge * limb;
}

vec3 physicalSky(vec3 rd, vec3 sunDir, float time, bool withClouds) {
    vec3 d = safeNormalize(rd);
    vec3 sDir = safeNormalize(sunDir);
    float y = max(0.002, d.y);
    float mu = dot(d, sDir);
    float s = max(mu, 0.0);

    float sunElev = saturate(sDir.y * 1.8);
    vec3 sunT = sunTransmittance(sDir);

    // Rayleigh zenith & Mie-warmed coastal horizon
    vec3 zenithBase = mix(vec3(0.05, 0.12, 0.28), vec3(0.11, 0.28, 0.58), sunElev);
    vec3 coolHorizon = mix(vec3(0.38, 0.48, 0.60), vec3(0.56, 0.70, 0.84), sunElev);
    vec3 warmHorizon = sunT * vec3(1.15, 0.78, 0.48) + vec3(0.22, 0.16, 0.12);
    vec3 horizon = mix(coolHorizon, warmHorizon, safePow(s, 2.2) * (1.0 - 0.35 * sunElev));

    float pR = phaseRayleigh(mu);
    float pM = phaseCornetteShanks(mu, 0.76);
    vec3 col = mix(horizon, zenithBase * (0.75 + 0.5 * pR), safePow(saturate(y), 0.46));

    // Mie forward halo around sun
    col += sunT * vec3(0.45, 0.32, 0.18) * min(pM * 0.65, 2.8) * (1.0 - 0.5 * saturate(y));
    float sunAngle2 = max(0.0, 2.0 * (1.0 - mu));
    col += sunT * (0.92 * exp(-sunAngle2 / 0.00032) + 0.34 * exp(-sunAngle2 / 0.0032));

    // Coastal North Atlantic stratocumulus wisps
    if (withClouds && d.y > 0.004) {
        vec2 q = d.xz / (y + 0.065);
        q = OCTAVE_ROT * q * vec2(0.68, 1.32) + vec2(time * 0.008 + 18.0, time * 0.003 + 9.0);
        float cloud = 0.66 * fbmMarsh(q * 0.62) + 0.24 * fbmMarsh(q * 2.35 + vec2(4.2, 1.7)) + 0.10 * valueNoise(q * 7.5);
        float vapor = band(0.47, 0.72, cloud) * band(0.008, 0.18, y);
        vec3 cDark = mix(vec3(0.28, 0.34, 0.44), vec3(0.58, 0.50, 0.44), safePow(s, 2.0));
        vec3 cLit = mix(vec3(0.85, 0.90, 0.96), sunT * 1.45, 0.65);
        vec3 cloudCol = mix(cDark, cLit, band(0.45, 0.72, cloud) * (0.45 + 0.55 * s));
        col = mix(col, cloudCol, vapor * 0.78);
    }

    // Below-horizon reflection fallback
    if (d.y < 0.0) {
        vec3 groundFade = mix(horizon * 0.72, vec3(0.06, 0.08, 0.07), saturate(-d.y * 4.0));
        col = mix(col, groundFade, saturate(-d.y * 12.0));
    }

    return max(col, 0.0);
}

vec3 aerialPerspective(vec3 col, vec3 rd, float distM, vec3 sunDir, float time) {
    // A low salt-air layer adds extinction to long, near-horizontal sight lines.
    float dEff = max(distM - 65.0, 0.0);
    float lowLayer = exp(-max(0.0, rd.y) * dEff / 90.0);
    float haze = 1.0 - exp(-dEff * (0.00017 + 0.00016 * lowLayer * smoothstep(350.0, 2300.0, dEff)));
    vec3 fogCol = physicalSky(safeNormalize(vec3(rd.x, max(rd.y, 0.035), rd.z)), sunDir, time, false) * 0.88;
    return mix(col, fogCol, saturate(haze));
}

// ----------------------------------------------------------------------------
// Water Dispersion, Analytic Waves, Fresnel & Beer-Lambert
// Adapted from shader-art-coding/glsl/water.glsl
// ----------------------------------------------------------------------------
// Long crests over a shallow tidal beach. The phase gradient increases in
// shoal water, so fronts shorten and slow as they run onto the bank.
float bankSwash(vec2 p, float meanDepth, float t, float wind) {
    float travel = sqrt(max(meanDepth + 0.36, 0.045));
    float bend = 0.6 * sin(dot(p, vec2(0.062, -0.106))) + 0.33 * sin(dot(p, vec2(0.21, 0.08)));
    float a = 1.52 * t + dot(p, vec2(0.24, 0.14)) + 1.85 * travel + bend;
    float b = 1.02 * t + dot(p, vec2(-0.16, 0.20)) + 1.38 * travel - 0.6 * bend;
    float group = 0.8 + 0.2 * sin(0.45 * t + dot(p, vec2(0.032, -0.038)));
    float amplitude = mix(0.38, 1.0, clamp(wind, 0.0, 1.0)) * group;
    return (0.084 * sin(a) + 0.037 * sin(b) + 0.011 * sin(2.0 * a - 0.65))
         * amplitude * (1.0 - smoothstep(0.45, 2.0, meanDepth));
}

float waterDispersion(float k, float depth, float gravity) {
    k = max(k, 0.0);
    float e = exp(-2.0 * k * max(depth, 0.0));
    return sqrt(max(gravity, 0.0) * k * (1.0 - e) / max(1.0 + e, 1e-6));
}

vec4 waterWaveD(vec2 xz, float time, vec2 direction, float wavelength, float amplitude, float depth, float footprint) {
    vec2 dir = safeNormalize2(direction);
    float lengthM = max(wavelength, 0.0001);
    float k = TAU / lengthM;
    float keep = smoothstep(2.0, 6.0, lengthM / max(footprint, 1e-5));
    float phase = k * dot(dir, xz) - waterDispersion(k, depth, 9.81) * time;
    float h = amplitude * keep * sin(phase);
    return vec4(h, amplitude * keep * k * cos(phase) * dir, -k * k * h);
}

float fresnelDielectric(float cosIncident, float etaIncident, float etaTransmitted) {
    float ci = clamp(abs(cosIncident), 0.0, 1.0);
    float ei = max(etaIncident, 1e-5);
    float et = max(etaTransmitted, 1e-5);
    if (abs(ei - et) < 1e-6) return 0.0;
    float sinT2 = (ei * ei) / (et * et) * max(0.0, 1.0 - ci * ci);
    if (sinT2 >= 1.0) return 1.0;
    float ct = sqrt(max(0.0, 1.0 - sinT2));
    float rs = (ei * ci - et * ct) / max(ei * ci + et * ct, 1e-6);
    float rp = (et * ci - ei * ct) / max(et * ci + ei * ct, 1e-6);
    return clamp(0.5 * (rs * rs + rp * rp), 0.0, 1.0);
}

vec3 fresnelSchlick(float u, vec3 f0) {
    float m = clamp(1.0 - u, 0.0, 1.0);
    float m2 = m * m;
    return f0 + (1.0 - f0) * (m2 * m2 * m);
}

vec3 beerTransmittance(vec3 extinction, float pathLength) {
    return exp(-max(extinction, vec3(0.0)) * max(pathLength, 0.0));
}

vec2 shorelineWaveMask(float shoreDist, float waterDepth, float time, float wavelength, float footprint) {
    if (waterDepth <= 0.0) return vec2(0.0);
    float wl = max(wavelength, 0.05);
    float dist = max(shoreDist, 0.0);
    float keep = smoothstep(2.0, 6.0, wl / max(footprint, 1e-5));
    float shoreBand = exp(-dist / (2.5 * wl)) * smoothstep(0.0, 0.06, waterDepth);
    float phase = TAU * dist / wl + time * waterDispersion(TAU / wl, max(waterDepth, 0.05), 9.81);
    float ripple = 0.018 * shoreBand * keep * sin(phase);
    float crest = smoothstep(0.25, 0.92, 0.5 + 0.5 * sin(phase));
    float shallow = 1.0 - smoothstep(0.02, 0.34, waterDepth);
    float foam = clamp(shoreBand * (0.45 * shallow + 0.55 * crest * keep * exp(-dist / (1.4 * wl))), 0.0, 1.0);
    return vec2(ripple, foam);
}

// ----------------------------------------------------------------------------
// Foliage Spring-Harmonic Wind Gust (foliage.glsl & 33_wet_slate_reed_bank.glsl)
// ----------------------------------------------------------------------------
float foliageSpringHarmonic(float phase, float n) {
    float ratio = n / 3.35;
    float realPart = 1.0 - ratio * ratio;
    float loss = 2.0 * 0.24 * ratio;
    return (realPart * cos(n * phase) + loss * sin(n * phase))
         / max(realPart * realPart + loss * loss, 1e-5);
}

vec3 foliageWindGust(float seconds, float period, float intensity, float flutterPhase) {
    float strength = clamp(intensity, 0.0, 1.0);
    if (strength <= 0.0 || period <= 0.0) return vec3(0.0);
    float phase = TAU * (mod(seconds, period) / period);
    float gust = 0.5 - 0.5 * cos(phase);
    gust *= gust;
    gust *= gust;
    float bend = (35.0 - 56.0 * foliageSpringHarmonic(phase, 1.0)
                + 28.0 * foliageSpringHarmonic(phase, 2.0)
                - 8.0 * foliageSpringHarmonic(phase, 3.0)
                + foliageSpringHarmonic(phase, 4.0)) / 128.0;
    float load = strength * gust;
    float flutter = smoothstep(0.18, 0.76, load + 0.22 * strength);
    return vec3(strength * (0.18 + 0.92 * bend),
                0.16 * load + 0.43 * flutter * sin(8.0 * phase + flutterPhase - 0.55),
                flutter * sin(8.0 * phase + flutterPhase - 1.18));
}

// ----------------------------------------------------------------------------
// Adapted GLSL-Studies Geomorphology & Material Helpers
// (08_tidal_marsh, 33_wet_slate_reed_bank, 35_marsh_creek_fork, 36_marsh_blocked_levee)
// ----------------------------------------------------------------------------

// From 33_wet_slate_reed_bank.glsl: flat-topped tilted angular cleaved slate slabs (PCG-hashed)
float slateSlabs(vec2 p, float scale) {
    vec2 g = OCTAVE_ROT * p / max(scale, 1e-4);
    vec2 id = floor(g);
    vec2 f = g - id;
    float d1 = 8.0, d2 = 8.0, h = 0.0;
    vec2 bestR = vec2(0.0), bestId = id;
    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 o = vec2(float(i), float(j));
            vec2 cid = id + o;
            vec2 r = o + 0.18 + 0.64 * hash22(cid) - f;
            float d = dot(r, r);
            if (d < d1) {
                d2 = d1;
                d1 = d;
                bestR = r;
                bestId = cid;
                h = hash12(cid + vec2(7.0, 3.0));
            } else if (d < d2) {
                d2 = d;
            }
        }
    }
    float edge = sqrt(max(d2, 0.0)) - sqrt(max(d1, 0.0));
    vec2 tilt = (hash22(bestId + vec2(19.0, 1.0)) - 0.5) * 0.24 + vec2(0.14, -0.07);
    float planeH = (0.22 + 0.78 * h) + dot(-bestR, tilt);
    float jointBevel = clamp(edge * 4.8, 0.0, 1.0);
    return planeH * (0.76 + 0.24 * jointBevel);
}

// From 35_marsh_creek_fork.glsl: organic non-periodic intertidal mud runnels & desiccation cracks
// (uses multi-angle warped fBm/ridgeNoise rather than periodic sine stripes)
float microMudHeight(vec2 q, float wetness) {
    vec2 w = vec2(fbmMarsh2(q * 0.28 + vec2(2.1, 7.3)), fbmMarsh2(q * 0.28 + vec2(9.4, 3.8)));
    vec2 p = q + 1.35 * (w - 0.5);
    float silt = (fbmMarsh2(p * 1.15) - 0.5) * 0.65;
    float runnel = (ridgeNoise(p * vec2(1.45, 1.85) + vec2(4.0, 2.0)) - 0.5) * 0.55;
    float dryMask = 1.0 - smoothstep(0.20, 0.60, wetness);
    float desic = (ridgeNoise(q * 3.6 + vec2(1.3, 6.7)) - 0.62) * dryMask * 0.38;
    return silt + runnel + desic;
}

// From 36_marsh_blocked_levee.glsl: levee shell-grit, rain-wash rills & riprap toe relief
float microLeveeHeight(vec2 q, float leveeMask) {
    float gravel = (valueNoise(q * 14.0) * 0.55 + valueNoise(OCTAVE_ROT * q * 28.0 + 4.0) * 0.45 - 0.5) * 0.65;
    float rills = (ridgeNoise(vec2(q.x * 2.4 + 0.4 * fbmMarsh2(q * 0.9), q.y * 0.65)) - 0.5) * 0.85;
    float cobbles = (ridgeNoise(q * 3.4 + vec2(2.0, 5.0)) - 0.5) * 0.72;
    return mix(rills * 0.5 + cobbles * 0.5, gravel, smoothstep(0.45, 0.88, leveeMask));
}

// From 08_tidal_marsh.glsl & 35_marsh_creek_fork.glsl: Spartina tuft blade contrast
float swardBlades(vec2 q, float footprint) {
    float clump = fbmMarsh(q * 1.4);
    float fineFade = 1.0 - band(0.02, 0.28, footprint);
    vec2 b1 = vec2(q.x + 0.38 * q.y, q.y - 0.18 * q.x) * vec2(20.0, 7.5);
    vec2 b2 = (OCTAVE_ROT * q) * vec2(14.0, 18.0);
    float tuft = (valueNoise(b1 + 2.4 * clump) - 0.5) * 0.55 + (valueNoise(b2 + 1.8 * clump) - 0.5) * 0.45;
    return tuft * (0.45 + 0.9 * clump) * fineFade;
}

// Close-range matted fallen straw thatch & dead marsh litter (crisp multi-angle blades)
float litterThatch(vec2 q, float footprint) {
    float fade = 1.0 - band(0.015, 0.16, footprint);
    if (fade <= 0.001) return 0.0;
    vec2 p1 = vec2(q.x * 22.0 + q.y * 8.5, -q.x * 1.4 + q.y * 3.8);
    vec2 p2 = vec2(q.x * 7.2 - q.y * 21.0, q.x * 4.2 + q.y * 1.9);
    vec2 p3 = (OCTAVE_ROT * q) * vec2(29.0, 5.4);
    float s1 = smoothstep(0.56, 0.84, valueNoise(p1));
    float s2 = smoothstep(0.58, 0.86, valueNoise(p2 + vec2(13.7, 5.2)));
    float s3 = smoothstep(0.60, 0.88, valueNoise(p3 + vec2(4.1, 19.3)));
    return saturate(s1 * 0.44 + s2 * 0.40 + s3 * 0.36) * fade;
}
