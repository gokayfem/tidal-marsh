#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (water.glsl, water-quality.md, tonemap.glsl, post.glsl),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 33_wet_slate_reed_bank.glsl, 35_marsh_creek_fork.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

in vec2 vUV;
in vec3 vWorldPos;
in float vDepthM;

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uSwashTex;
uniform sampler2D uAerialTex;
uniform sampler2D uDerivedTex;
uniform sampler2D uHabitatTex;

uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform float uExposure;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform int uFrame;
uniform int uDebugMode;

out vec4 fragColor;

const vec2 COASTAL_WIND_DIR = vec2(0.86, 0.51);

// Fast single-tap height decode for coarse ray-march steps (4x faster than bilinear sampleHeight16)
float fastHeight16(vec2 uv, ivec2 texDim) {
    ivec2 c = clamp(ivec2(clamp(uv, 0.0, 1.0) * vec2(texDim)), ivec2(0), texDim - 1);
    return decodeHeight16(texelFetch(uHeightTex, c, 0));
}

float waterShadow(vec3 worldPos, vec3 sunDir) {
    if (sunDir.y <= 0.015) return 0.0;
    float vis = 1.0;
    float reach = 0.9;
    float invWorld = 1.0 / max(uWorldSize, 1.0);
    ivec2 hDim = textureSize(uHeightTex, 0);
    for (int i = 0; i < 10; i++) {
        vec3 p = worldPos + sunDir * reach;
        vec2 ruv = p.xz * invWorld + 0.5;
        if (ruv.x < 0.0 || ruv.x > 1.0 || ruv.y < 0.0 || ruv.y > 1.0) break;
        if (p.y > uHeightScale * 1.08) break;
        float h = fastHeight16(ruv, hDim) * uHeightScale;
        float g = p.y - h;
        vis = min(vis, saturate(0.5 + g / (0.14 + reach * 0.06)));
        if (vis < 0.005) break;
        reach += clamp(max(g * 0.65, 0.0), reach * 0.28 + 0.80, 22.0);
    }
    return saturate(vis);
}

// Compute smooth unsigned channel tangent from terrain contour gradient (perpendicular to slope)
vec2 computeChannelAxis(vec2 uv) {
    ivec2 dim = textureSize(uHeightTex, 0);
    vec2 stepUV = 3.0 / max(vec2(dim), vec2(1.0));
    float hL = sampleHeight16(uHeightTex, uv - vec2(stepUV.x, 0.0));
    float hR = sampleHeight16(uHeightTex, uv + vec2(stepUV.x, 0.0));
    float hD = sampleHeight16(uHeightTex, uv - vec2(0.0, stepUV.y));
    float hU = sampleHeight16(uHeightTex, uv + vec2(0.0, stepUV.y));
    vec2 grad = vec2(hR - hL, hU - hD);
    float gLen2 = dot(grad, grad);
    if (gLen2 < 1e-8) {
        return vec2(0.18, 0.9836);
    }
    return vec2(-grad.y, grad.x) * inversesqrt(gLen2);
}

// Evaluate one directionally footprint-filtered wavelet and track unresolved slope variance
void addBrackishWavelet(
    vec2 xz,
    float time,
    vec2 dir,
    float wavelength,
    float amplitude,
    float depth,
    vec2 dxzX,
    vec2 dxzY,
    inout vec4 waveSum,
    inout float lostSlopeVar
) {
    vec2 d = safeNormalize2(dir);
    float wl = max(wavelength, 0.04);
    float k = TAU / wl;
    // Directional pixel footprint along the wave propagation axis (preserves cross-view ripples at grazing angles)
    float fpX = dot(d, dxzX);
    float fpY = dot(d, dxzY);
    float dirFootprint = max(sqrt(max(fpX * fpX + fpY * fpY, 0.0)), 0.002);
    float keep = smoothstep(2.0, 6.0, wl / dirFootprint);
    vec4 w = waterWaveD(xz, time, d, wl, amplitude, depth, dirFootprint);
    waveSum += w;
    float maxSlope = k * amplitude;
    float lost = (1.0 - keep) * maxSlope;
    lostSlopeVar += 0.5 * lost * lost;
}

// Sample continuous terrain through the near field before widening the steps across the creek.
vec4 traceBankAndReedReflection(
    vec3 startPos,
    vec3 reflDir,
    vec3 sunDir,
    vec3 sunCol,
    vec3 skyAmb,
    float tideH,
    float invWorld,
    float distToCam
) {
    if (reflDir.y > 0.36 || distToCam > 180.0) {
        return vec4(0.0);
    }

    vec3 rDir = reflDir;
    if (rDir.y < 0.003) {
        rDir.y = 0.003 + abs(rDir.y) * 0.30;
        rDir = safeNormalize(rDir);
    }

    float t = 0.24;
    float dt = 0.52;
    float tPrev = 0.0;
    bool hit = false;
    vec2 hitUV = vec2(0.0);
    float hitTerrainH = 0.0;
    float hitCut = 0.0;
    float hitReedMask = 0.0;
    float bankCoverage = 0.0;

    for (int i = 0; i < 24; i++) {
        vec3 p = startPos + rDir * t;
        vec2 ruv = p.xz * invWorld + 0.5;
        if (ruv.x <= 0.002 || ruv.x >= 0.998 || ruv.y <= 0.002 || ruv.y >= 0.998) {
            break;
        }
        if (p.y > uHeightScale * 1.05 + 1.8) {
            break;
        }

        float terrainH = sampleHeight16(uHeightTex, ruv) * uHeightScale;
        float rMask = texture(uHabitatTex, ruv).r;
        float emergent = smoothstep(tideH - 0.06, tideH + 0.22, terrainH);
        float reedH = rMask * emergent * 0.82;
        float surfaceH = terrainH + reedH;

        if (p.y <= surfaceH && surfaceH > tideH + 0.012) {
            vec3 ahead = p + rDir * min(dt * 0.50 + 0.35, 2.2);
            vec2 aheadUV = clamp(ahead.xz * invWorld + 0.5, 0.0, 1.0);
            float aheadH = sampleHeight16(uHeightTex, aheadUV) * uHeightScale;
            aheadH += texture(uHabitatTex, aheadUV).r * 0.82 * smoothstep(tideH - 0.06, tideH + 0.22, aheadH);
            bankCoverage = smoothstep(0.0, 0.16 + 0.0035 * t, max(surfaceH - p.y, aheadH - ahead.y));
            hit = true;
            hitUV = ruv;
            hitTerrainH = terrainH;
            hitReedMask = rMask;
            break;
        }
        tPrev = t;
        dt = min(dt * 1.47, clamp(0.70 + (p.y - surfaceH) * 1.85, 0.70, 6.0));
        t += dt;
        if (t > 48.0) break;
    }

    if (!hit) {
        return vec4(0.0);
    }

    // Refine the contact toward the nearest visible bank.
    float lo = tPrev;
    float hi = t;
    for (int j = 0; j < 4; j++) {
        float mid = 0.5 * (lo + hi);
        vec3 pm = startPos + rDir * mid;
        vec2 muv = clamp(pm.xz * invWorld + 0.5, 0.001, 0.999);
        vec2 hc = sampleHeightAndCut16(uHeightTex, muv);
        float th = hc.x * uHeightScale;
        float cm = hc.y;
        float rm = texture(uHabitatTex, muv).r;
        float em = smoothstep(tideH - 0.06, tideH + 0.22, th);
        float cmMod = 0.72 + 0.45 * fbmMarsh2(pm.xz * 0.55);
        float rh = rm * (1.0 - smoothstep(0.05, 0.45, cm)) * em * 0.84 * cmMod;
        if (pm.y <= th + rh && (th + rh) > tideH + 0.012) {
            hi = mid;
            hitUV = muv;
            hitTerrainH = th;
            hitCut = cm;
            hitReedMask = rm;
        } else {
            lo = mid;
        }
    }

    vec3 hitPos = startPos + rDir * hi;
    vec3 hitN = computeTerrainNormal(uHeightTex, hitUV, uWorldSize, uHeightScale);
    vec4 hitHab = texture(uHabitatTex, hitUV);
    float leveeMask = hitHab.g;
    float bakedAO = hitHab.b;

    vec3 hitAerial = srgbToLinear(texture(uAerialTex, hitUV).rgb);
    float reedHeightAbove = max(hitPos.y - hitTerrainH, 0.0);
    float stalkTex = fbmMarsh2(vec2(hitPos.x * 1.65 + hitPos.z * 1.25, reedHeightAbove * 2.4));

    // Separate ochre reed-stand bounce from dark wet mud scarp & grassy levee slope
    float isReedHit = smoothstep(0.015, 0.14, reedHeightAbove) * smoothstep(0.20, 0.52, hitReedMask);
    float bankWet = 1.0 - smoothstep(tideH + 0.01, tideH + 0.48, hitTerrainH);
    vec3 darkScarp = vec3(0.042, 0.034, 0.025);
    vec3 dryBank = hitAerial * mix(vec3(0.55, 0.48, 0.36), vec3(0.84, 0.74, 0.56), smoothstep(tideH + 0.08, tideH + 0.65, hitTerrainH));
    vec3 mudScarpCol = mix(dryBank, darkScarp, bankWet * 0.78);

    // Rich vertical ochre/amber/olive reed gradient (dark rooted base -> warm straw/ochre tips)
    vec3 reedBase = vec3(0.065, 0.072, 0.028);
    vec3 reedTop = mix(vec3(0.36, 0.27, 0.085), vec3(0.54, 0.40, 0.135), stalkTex);
    vec3 reedStandCol = mix(reedBase, reedTop, smoothstep(0.0, 0.42, reedHeightAbove));
    reedStandCol = mix(reedStandCol, hitAerial * 1.15, 0.24);

    vec3 leveeSlopeCol = mix(mudScarpCol, hitAerial * vec3(0.95, 0.88, 0.70), leveeMask * 0.78);
    vec3 bankAlbedo = mix(leveeSlopeCol, reedStandCol, isReedHit);
    if (hitCut > 0.05) {
        bankAlbedo = mix(bankAlbedo, vec3(0.058, 0.046, 0.034), smoothstep(0.05, 0.45, hitCut));
    }

    // Fast 4-step sun visibility using single-tap height lookups
    float hitVis = 1.0;
    if (sunDir.y > 0.02) {
        float sr = 1.1;
        for (int s = 0; s < 4; s++) {
            vec3 sp = hitPos + sunDir * sr;
            vec2 suv = sp.xz * invWorld + 0.5;
            if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) break;
            float sh = sampleHeight16(uHeightTex, suv) * uHeightScale;
            float g = sp.y - sh;
            hitVis = min(hitVis, saturate(0.5 + g / (0.18 + sr * 0.08)));
            sr *= 2.2;
        }
    } else {
        hitVis = 0.0;
    }

    float occ = mix(0.22, 1.0, bakedAO);
    float ndl = isReedHit > 0.5
        ? saturate((dot(hitN, sunDir) + 0.45) / 1.45)
        : max(dot(hitN, sunDir), 0.0);
    vec3 hitLit = bankAlbedo * (skyAmb * (0.42 + 0.58 * max(hitN.y, 0.0)) * occ + sunCol * ndl * hitVis);

    // Subtle golden translucency when reflected reed stand is backlit toward sun
    float reedBacklit = isReedHit * safePow(saturate(dot(rDir, sunDir)), 2.2) * hitVis;
    hitLit += reedStandCol * vec3(1.35, 1.05, 0.40) * reedBacklit * 0.40;

    float distFade = 1.0 - smoothstep(28.0, 48.0, hi);
    float rayFade = 1.0 - smoothstep(0.22, 0.36, rDir.y);
    float camDistFade = 1.0 - smoothstep(135.0, 180.0, distToCam);
    return vec4(hitLit, bankCoverage * distFade * rayFade * camDistFade * 0.90);
}

void main() {
    // Derivatives MUST be outside branches/discards
    vec2 dxzX = dFdx(vWorldPos.xz);
    vec2 dxzY = dFdy(vWorldPos.xz);
    float footprint = max(max(length(dxzX), length(dxzY)), 0.002);
    float areaFootprint = max(sqrt(max(abs(dxzX.x * dxzY.y - dxzX.y * dxzY.x), 1e-6)), 0.002);

    vec4 hydro = texture(uHydroTex, vUV);
    float conn = hydro.b;
    float bedH = sampleHeight16(uHeightTex, vUV) * uHeightScale;
    float tideH = uTideLevel * uHeightScale;
    float meanDepth = tideH - bedH;
    float depthM = vWorldPos.y - bedH;
    float reach = uDebugMode == 0 ? texture(uSwashTex, vUV).r : conn;
    float pixelDepth = min(0.12, fwidth(depthM));
    // The terrain pass supplies the actual visible bed under millimetres of
    // water. Build opacity with optical depth, including at grazing angles.
    float shoreAlpha = reach * smoothstep(0.001, 0.046 + pixelDepth, depthM);
    if (uDebugMode != 0) shoreAlpha = smoothstep(0.02,0.13,conn) * smoothstep(0.002,0.036,meanDepth);
    if (shoreAlpha < 0.001) discard;
    if (uDebugMode == 1 || uDebugMode == 4 || uDebugMode == 5 || uDebugMode == 6) {
        if (uDebugMode == 6) discard;
        vec3 diagCol = (uDebugMode == 1) ? vec3(0.08, 0.55, 0.85) : vec3(0.10, 0.45, 0.65);
        fragColor = vec4(linearToSrgb(diagCol), shoreAlpha * 0.35);
        return;
    }

    vec3 V = safeNormalize(uCameraPos - vWorldPos);
    vec3 sunDir = safeNormalize(uSunDir);
    float distToCam = length(uCameraPos - vWorldPos);
    float invWorld = 1.0 / max(uWorldSize, 1.0);

    // Channel flow tangent & smooth downstream advection (no seams on bends)
    float flowMag = texture(uDerivedTex, vUV).b;
    vec2 flowAxis = computeChannelAxis(vUV);
    vec2 mouthDir = safeNormalize2(vec2(0.38, 0.94) - vUV);
    float dAlign = dot(flowAxis, mouthDir) * 3.5;
    float alignSign = dAlign / (1.0 + abs(dAlign));
    vec2 advectDir = safeNormalize2(mix(mouthDir, flowAxis * alignSign, 0.65));
    float advectSpeed = 0.07 + 0.24 * flowMag;
    // Only the wind drift may accumulate over time. Bound the local current
    // offset so adjacent depths and bends cannot tear wave fronts into lines.
    vec2 qFlow = vWorldPos.xz - COASTAL_WIND_DIR * (uTime * 0.085)
               + advectDir * advectSpeed * sin(uTime * 0.43 + dot(vWorldPos.xz,vec2(0.11,0.064)));

    // Multi-octave eddy domain warp to eliminate parallel straight rows
    vec2 eddy1 = vec2(
        fbmMarsh2(qFlow * 0.36 + vec2(3.1, 7.4) + uTime * vec2(0.025, 0.018)),
        fbmMarsh2(qFlow * 0.36 + vec2(11.7, 2.9) - uTime * vec2(0.020, 0.026))
    ) - 0.5;
    vec2 eddy2 = vec2(
        fbmMarsh2(qFlow * 1.15 + eddy1 * 1.35 - vec2(uTime * 0.055, uTime * 0.032)),
        fbmMarsh2(qFlow * 1.15 + eddy1 * 1.35 + vec2(5.2, 8.8) + uTime * vec2(0.042, -0.048))
    ) - 0.5;
    vec2 qWarped = qFlow + eddy1 * 1.50 + eddy2 * 0.42;

    // Organic wind-gust patches (catspaws): sheltered mirror pockets vs ruffled wind tongues
    float windAmp = 0.22 + 0.78 * clamp(uWindStrength, 0.0, 1.0);
    float shoalDamp = smoothstep(0.010, 0.30, depthM);
    // Short wind ripples share a phase clock. The long bank waves above
    // supply the local change in propagation speed through the shallows.
    float dEff = 0.85;

    vec2 windPerp = vec2(-COASTAL_WIND_DIR.y, COASTAL_WIND_DIR.x);
    vec2 qGust = vec2(dot(vWorldPos.xz, COASTAL_WIND_DIR) * 0.042, dot(vWorldPos.xz, windPerp) * 0.088);
    float gustMacro = fbmMarsh(qGust - vec2(uTime * 0.032, 0.0) + eddy1 * 0.32);
    float gustDetail = fbmMarsh2(vWorldPos.xz * 0.19 - COASTAL_WIND_DIR * (uTime * 0.38));
    float exposure = smoothstep(0.04, 0.52, depthM) * (0.45 + 0.55 * smoothstep(0.0, 0.32, flowMag + 0.22));
    float catspaw = smoothstep(0.32, 0.72, gustMacro * 0.72 + gustDetail * 0.28) * exposure;
    // Lee pockets stay calm (0.15) for crisp bank reflections while breaking up sun streak; catspaws reach 1.0
    float rippleMod = windAmp * shoalDamp * mix(0.15, 1.0, catspaw);

    // 6 non-collinear short-fetch brackish wavelets (0.19m .. 1.75m), directionally footprint-filtered
    vec4 waves = vec4(0.0);
    float lostSlopeVar = 0.0;
    addBrackishWavelet(qWarped, uTime,        vec2(0.91, 0.41),  1.75, 0.0028 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.04, vec2(-0.48, 0.88), 1.18, 0.0021 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.09, vec2(0.26, -0.97), 0.78, 0.0015 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.15, vec2(-0.87, -0.49),0.48, 0.0010 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.21, vec2(0.64, -0.77), 0.31, 0.00065 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.28, vec2(-0.18, 0.98), 0.19, 0.00042 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);

    // Irregular capillary noise perturbation (3-tap forward difference for speed)
    float capFoot = mix(areaFootprint, footprint, 0.35);
    float capKeep = smoothstep(2.0, 6.0, 0.26 / capFoot);
    float capEps = max(0.030, capFoot * 0.65);
    vec2 qCap = qWarped * 3.5 + vec2(uTime * 0.14, -uTime * 0.11);
    vec2 capSlope = vec2(0.0);
    if (capKeep > 0.005) {
        float capC = fbmMarsh2(qCap);
        float capX = (fbmMarsh2(qCap + vec2(capEps, 0.0)) - capC) / capEps;
        float capZ = (fbmMarsh2(qCap + vec2(0.0, capEps)) - capC) / capEps;
        capSlope = vec2(capX, capZ) * 0.015 * rippleMod * capKeep;
    }
    lostSlopeVar += (1.0 - capKeep) * 0.00045 * rippleMod * rippleMod;

    vec2 slopeXZ = waves.yz + capSlope;
    if (meanDepth < 2.0 && uDebugMode == 0) {
        vec3 bedNormal = computeTerrainNormal(uHeightTex, vUV, uWorldSize, uHeightScale);
        vec2 bedSlope = -bedNormal.xz / max(bedNormal.y, 0.28);
        float e = 0.13;
        float h = bankSwash(vWorldPos.xz, meanDepth, uTime, uWindStrength);
        slopeXZ += (vec2(bankSwash(vWorldPos.xz + vec2(e,0), meanDepth-e*bedSlope.x, uTime, uWindStrength),
                         bankSwash(vWorldPos.xz + vec2(0,e), meanDepth-e*bedSlope.y, uTime, uWindStrength)) - h) / e;
    }
    vec3 Nw = safeNormalize(vec3(-slopeXZ.x, 1.0, -slopeXZ.y));

    if (uDebugMode == 2) {
        fragColor = vec4(Nw * 0.5 + 0.5, shoreAlpha);
        return;
    }

    if (uDebugMode == 3) {
        vec3 cConn = mix(vec3(0.06, 0.62, 0.88), vec3(0.18, 0.94, 0.98), saturate(depthM * 1.4));
        fragColor = vec4(linearToSrgb(cConn), shoreAlpha * 0.82);
        return;
    }

    float vis = waterShadow(vWorldPos, sunDir);
    vec3 sunCol = sunColorLinear(sunDir);
    vec3 skyZenith = physicalSky(vec3(0.0, 1.0, 0.0), sunDir, uTime, false);
    vec3 skyHorizon = physicalSky(safeNormalize(vec3(-V.x, 0.12, -V.z)), sunDir, uTime, false);
    vec3 skyAmb = mix(skyHorizon, skyZenith, 0.45);

    // Exact unpolarized air-water Fresnel (1.0 -> 1.333)
    float NoV = clamp(dot(Nw, V), 0.001, 1.0);
    float F = fresnelDielectric(NoV, 1.0, 1.333);

    // Sky + true heightfield bank & reed reflection ray-march
    vec3 reflDir = reflect(-V, Nw);
    vec3 skyRefl = physicalSky(vec3(reflDir.x, max(reflDir.y, 0.004), reflDir.z), sunDir, uTime, true);
    skyRefl *= (0.84 + 0.16 * vis);

    vec4 bankRefl = traceBankAndReedReflection(
        vWorldPos + vec3(0.0, 0.015, 0.0),
        reflDir,
        sunDir,
        sunCol,
        skyAmb,
        tideH,
        invWorld,
        distToCam
    );
    float unresolvedRough = clamp(sqrt(max(lostSlopeVar, 0.0)) * 4.5 + areaFootprint * 0.12, 0.0, 0.45);
    float reflCrispness = 1.0 - smoothstep(0.14, 0.44, unresolvedRough);
    vec3 reflectedLight = mix(skyRefl, bankRefl.rgb, bankRefl.a * (0.68 + 0.32 * reflCrispness));

    // Dual-lobe sun glitter path across grazing water: crisp wavelet sparkles + subtle catspaw sheen
    vec3 H = safeNormalize(sunDir + V);
    float NoH = max(dot(Nw, H), 0.0);
    float roughMix = saturate(unresolvedRough * 1.15 + areaFootprint * 0.12);
    float coreExp = mix(1350.0, 230.0, roughMix);
    float sheenExp = mix(140.0, 36.0, roughMix);
    float coreGlint = safePow(NoH, coreExp) * mix(2.4, 0.42, roughMix);
    float catspawSheen = safePow(NoH, sheenExp) * mix(0.15, 0.09, roughMix) * (0.25 + 0.75 * catspaw);
    float spec = (coreGlint + catspawSheen) * (0.35 + 0.65 * saturate(F * 3.5)) * vis;

    // Refracted path to submerged marsh bed + brackish optical depth contrast
    float cosThetaT = sqrt(max(1.0 - (1.0 / (1.333 * 1.333)) * (1.0 - NoV * NoV), 0.05));
    float refractedPath = max(depthM, 0.0) / max(cosThetaT, 0.25);

    // Clear tea-brown/olive shallows (depthM < 0.35m) transitioning to deep cool blue-slate-teal
    const vec3 EXTINCTION = vec3(2.90, 1.85, 1.55);
    vec3 T = beerTransmittance(EXTINCTION, refractedPath);

    vec2 refractUV = clamp(vUV - Nw.xz * clamp(depthM * 0.025, 0.0, 0.012), 0.0, 1.0);
    vec3 bedAerial = srgbToLinear(texture(uAerialTex, refractUV).rgb);
    float bedFade = 1.0 - band(0.06, 0.45, capFoot);
    float siltDetail = 0.78 + 0.44 * (0.65 * fbmMarsh(vWorldPos.xz * 3.8) + 0.35 * valueNoise(vWorldPos.xz * 14.0));
    float siltDark = mix(0.66, 0.38, smoothstep(0.02, 0.30, depthM));
    vec3 bedLit = bedAerial * mix(1.0, siltDetail, bedFade) * vec3(0.48, 0.43, 0.31) * siltDark
                * (skyAmb * 0.50 + sunCol * max(sunDir.y, 0.12) * vis);

    // Organic shallow caustic shimmer (footprint-filtered, no periodic stripes)
    float caustPattern = ridgeNoise(qWarped * 2.1 - vec2(uTime * 0.22, uTime * 0.16));
    float caust = smoothstep(0.55, 0.92, caustPattern) * exp(-depthM * 4.2) * capKeep * vis;
    bedLit *= 1.0 + 0.26 * caust;

    vec3 shallowScatter = vec3(0.052, 0.058, 0.034) * (skyAmb * 0.48 + sunCol * 0.22 * (0.35 + 0.65 * vis));
    vec3 deepScatter    = vec3(0.029, 0.102, 0.168) * (skyAmb * 0.61 + sunCol * 0.19 * (0.35 + 0.65 * vis));
    vec3 scatterColor   = mix(shallowScatter, deepScatter, smoothstep(0.08, 0.58, depthM));

    vec3 transmittedLight = bedLit * T + scatterColor * (1.0 - T);
    vec3 waterCol = reflectedLight * F + transmittedLight * (1.0 - F) + sunCol * spec;

    // Occasional flecks on the incoming shoulder, broken up along each crest.
    float crest = smoothstep(0.034, 0.090, vWorldPos.y - tideH);
    float flecks = smoothstep(0.68, 0.82, fbmMarsh2(vWorldPos.xz * 1.75 - COASTAL_WIND_DIR * uTime * 0.19));
    float shoreFoam = crest * flecks * (1.0 - smoothstep(0.12, 0.38, depthM)) * 0.22;

    // Subtle wind-streaked micro-foam only in active flow/gusts
    vec2 streakCoord = vec2(dot(vWorldPos.xz, COASTAL_WIND_DIR) * 0.55 - uTime * 0.18,
                            dot(vWorldPos.xz, windPerp) * 2.8);
    float streakNoise = fbmMarsh2(streakCoord + eddy1 * 0.6);
    float activeGust = smoothstep(0.50, 0.92, uWindStrength) * smoothstep(0.48, 0.85, catspaw + flowMag * 0.45) * smoothstep(0.16, 0.45, depthM);
    float windStreakFoam = activeGust * smoothstep(0.69, 0.88, streakNoise) * 0.032;

    float foamMask = saturate(shoreFoam + windStreakFoam);
    vec3 foamCol = vec3(0.76, 0.72, 0.64) * (skyAmb * 0.58 + sunCol * max(sunDir.y, 0.15) * vis);
    waterCol = mix(waterCol, foamCol, foamMask);

    // Aerial perspective
    vec3 rd = safeNormalize(vWorldPos - uCameraPos);
    waterCol = aerialPerspective(waterCol, rd, distToCam, sunDir, uTime);

    if (uDebugMode == 7) {
        waterCol = vec3(0.18) * (skyAmb * 0.5 + sunCol * 0.4 * vis) + sunCol * spec * 0.5;
    }

    waterCol = tonemapAgX(waterCol * uExposure);
    waterCol = linearToSrgb(clamp(waterCol, 0.0, 1.0));
    waterCol += ditherTPDF(gl_FragCoord.xy, uFrame);

    fragColor = vec4(clamp(waterCol, 0.0, 1.0), shoreAlpha);
}
