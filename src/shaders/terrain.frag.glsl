#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (hash.glsl, tonemap.glsl, post.glsl, shading.glsl, wetness.md),
//          https://github.com/gokayfem/glsl-studies/tree/main/terrain/lib (08, 33, 35, 36)
precision highp float;
precision highp int;

//#include "common.glsl"
//#include "strand-floor.glsl"

in vec2 vUV;
in vec3 vWorldPos;
in vec3 vNormal;
in float vHeightNorm;
in float vCutMask;

uniform sampler2D uHeightTex;   // R=hHi, G=hLo, B=cutMask, A=255
uniform sampler2D uHydroTex;    // R=floodDepth*4, G=wetness, B=connectedWater, A=255
uniform sampler2D uAerialTex;   // Macro ortho aerial RGB (sRGB)
uniform sampler2D uDerivedTex;  // R=wear, G=deposit, B=flow, A=255
uniform sampler2D uHabitatTex;  // R=reedMask, G=leveeMask, B=ao, A=255

uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform sampler2D uSwashTex;
uniform float uExposure;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform int uFrame;
uniform int uDebugMode;

// Interactive 3D brush ring uniforms
uniform float uBrushActive;   // 1.0 when brush cursor over terrain
uniform vec2 uBrushUV;
uniform float uBrushRadiusUV;
uniform int uBrushMode;       // 0 = cut, 1 = raise

out vec4 fragColor;

float computeSoftShadow(vec3 worldPos, vec3 sunDir) {
    if (sunDir.y <= 0.015) return 0.0;
    float vis = 1.0;
    float reach = 1.15;
    float invWorld = 1.0 / max(uWorldSize, 1.0);
    for (int i = 0; i < 14; i++) {
        vec3 p = worldPos + sunDir * reach;
        vec2 ruv = p.xz * invWorld + 0.5;
        if (ruv.x < 0.0 || ruv.x > 1.0 || ruv.y < 0.0 || ruv.y > 1.0) break;
        if (p.y > uHeightScale * 1.08) break;
        float h = sampleHeight16Fast(uHeightTex, ruv) * uHeightScale;
        float g = p.y - h;
        vis = min(vis, saturate(0.5 + g / (0.14 + reach * 0.06)));
        if (vis < 0.01) break;
        reach += clamp(max(g * 0.62, 0.0), reach * 0.22 + 0.75, 18.0);
    }
    return saturate(vis);
}

vec3 elevationColorRamp(float h) {
    vec3 c0 = vec3(0.05, 0.15, 0.34);
    vec3 c1 = vec3(0.14, 0.42, 0.46);
    vec3 c2 = vec3(0.62, 0.52, 0.28);
    vec3 c3 = vec3(0.32, 0.52, 0.24);
    vec3 c4 = vec3(0.84, 0.62, 0.22);
    vec3 col = mix(c0, c1, smoothstep(0.0, 0.22, h));
    col = mix(col, c2, smoothstep(0.22, 0.42, h));
    col = mix(col, c3, smoothstep(0.42, 0.62, h));
    col = mix(col, c4, smoothstep(0.62, 0.92, h));
    return col;
}

void main() {
    // Compute derivatives outside any branches (hard WebGL2 rule)
    vec2 dxzX = dFdx(vWorldPos.xz);
    vec2 dxzY = dFdy(vWorldPos.xz);
    float footprint = max(max(length(dxzX), length(dxzY)), 0.001);

    vec3 V = safeNormalize(uCameraPos - vWorldPos);
    vec3 sunDir = safeNormalize(uSunDir);
    float distToCam = length(uCameraPos - vWorldPos);

    // Sample terrain textures
    vec2 hc = sampleHeightAndCut16(uHeightTex, vUV);
    float hNorm = hc.x;
    float cutMask = hc.y;
    vec4 hydro = texture(uHydroTex, vUV);
    float floodDepthNorm = hydro.r * 0.25; // unpacked from clamp(floodDepth*4,0,1)
    float wetness = hydro.g;
    float connectedWater = hydro.b;
    float meanDepth = (uTideLevel - hNorm) * uHeightScale;
    if (abs(meanDepth) < 0.55 && uDebugMode == 0) {
        float reach = texture(uSwashTex,vUV).r;
        float crest = bankSwash(vWorldPos.xz,meanDepth,uTime,uWindStrength);
        float previous = bankSwash(vWorldPos.xz,meanDepth,uTime-0.95,uWindStrength);
        float film = smoothstep(-0.10,0.085,meanDepth + max(crest,previous*0.85));
        wetness = max(wetness,reach*film*0.93);
    }

    vec3 aerialLinear = srgbToLinear(texture(uAerialTex, vUV).rgb);
    vec4 derived = texture(uDerivedTex, vUV);
    float wear = derived.r;
    float deposit = derived.g;
    float flow = derived.b;

    vec4 habitat = texture(uHabitatTex, vUV);
    float reedMask = habitat.r;
    float leveeMask = habitat.g;
    float bakedAO = habitat.b;

    // High-resolution terrain normal from 16-bit heightfield
    vec3 geomN = computeTerrainNormal(uHeightTex, vUV, uWorldSize, uHeightScale);
    vec2 q = vWorldPos.xz;

    // Close-up procedural micro-relief (fades cleanly at distance via footprint)
    float microFade = 1.0 - band(0.18, 1.25, footprint);
    float nearMask = 1.0 - smoothstep(14.0, 58.0, distToCam);
    float slope = 1.0 - clamp(geomN.y, 0.0, 1.0);
    float slateMask = saturate(wear * 1.45 + smoothstep(0.08, 0.34, slope) * 0.75) * (1.0 - reedMask * 0.55);
    float mudMask = saturate((1.0 - reedMask * 0.85) * (1.0 - leveeMask * 0.9) * (0.45 + 0.55 * deposit + 0.45 * wetness));

    float me = max(0.05, footprint * 0.80);
    float invTwoMe = 0.24 / max(2.0 * me, 0.07);
    // Mud ripples & runnels (35_marsh_creek_fork.glsl)
    float mudVal = microMudHeight(q, wetness);
    float mudHX = (microMudHeight(q + vec2(me, 0.0), wetness) - microMudHeight(q - vec2(me, 0.0), wetness)) * invTwoMe;
    float mudHZ = (microMudHeight(q + vec2(0.0, me), wetness) - microMudHeight(q - vec2(0.0, me), wetness)) * invTwoMe;
    // Cleaved wet slate bedding micro-grain (33_wet_slate_reed_bank.glsl)
    vec2 bSlate = vec2(dot(q, vec2(1.45, -0.52)) / 0.14 + vWorldPos.y * 1.1,
                       dot(q, vec2(0.52, 1.45)) / 0.38);
    float slateGX = fbmMarsh2(bSlate + vec2(0.08, 0.0)) - fbmMarsh2(bSlate - vec2(0.08, 0.0));
    float slateGZ = fbmMarsh2(bSlate + vec2(0.0, 0.08)) - fbmMarsh2(bSlate - vec2(0.0, 0.08));
    // Levee rills & cobbles (36_marsh_blocked_levee.glsl)
    float levHX = (microLeveeHeight(q + vec2(me, 0.0), leveeMask) - microLeveeHeight(q - vec2(me, 0.0), leveeMask)) * invTwoMe;
    float levHZ = (microLeveeHeight(q + vec2(0.0, me), leveeMask) - microLeveeHeight(q - vec2(0.0, me), leveeMask)) * invTwoMe;
    // Sward tussock, litter & high-frequency soil crumb micro-bump
    vec2 bSward = q * 3.8 + vec2(vWorldPos.y * 0.5, 0.0);
    float swX = valueNoise(bSward + vec2(0.10, 0.0)) - valueNoise(bSward - vec2(0.10, 0.0));
    float swZ = valueNoise(bSward + vec2(0.0, 0.10)) - valueNoise(bSward - vec2(0.0, 0.10));

    float fineFade = 1.0 - band(0.015, 0.14, footprint);
    float crStep = max(0.016, footprint * 0.42);
    float crumbX = valueNoise((q + vec2(crStep, 0.0)) * 28.0) - valueNoise((q - vec2(crStep, 0.0)) * 28.0);
    float crumbZ = valueNoise((q + vec2(0.0, crStep)) * 28.0) - valueNoise((q - vec2(0.0, crStep)) * 28.0);
    float litBase = litterThatch(q, footprint);
    float litX = (litterThatch(q + vec2(crStep, 0.0), footprint) - litBase) * saturate(reedMask + leveeMask * 0.7);
    float litZ = (litterThatch(q + vec2(0.0, crStep), footprint) - litBase) * saturate(reedMask + leveeMask * 0.7);

    // Tiny mirror puddles in damp mudflat hollows flatten normal sharply toward +Y
    float puddleMask = smoothstep(0.28, 0.72, wetness) * mudMask * (1.0 - smoothstep(-0.22, -0.04, mudVal)) * smoothstep(0.92, 0.99, geomN.y);

    vec3 microPerturb = mudMask * 0.22 * vec3(-mudHX, 0.0, -mudHZ)
                      + slateMask * 0.26 * vec3(slateGX * 0.9 + slateGZ * 0.3, 0.0, -slateGX * 0.35 + slateGZ * 0.85)
                      + leveeMask * 0.24 * vec3(-levHX, 0.0, -levHZ)
                      + reedMask * 0.34 * vec3(-swX, 0.0, -swZ)
                      + fineFade * (0.42 * vec3(-crumbX, 0.0, -crumbZ) + 0.55 * vec3(-litX, 0.0, -litZ));

    // Water film & mirror puddles flatten micro-bumps strongly toward upward normal
    float filmFlatten = saturate(smoothstep(0.45, 0.92, wetness) * 0.82 + puddleMask * 0.95) * saturate(geomN.y) * (1.0 - smoothstep(0.01, 0.05, floodDepthNorm));
    vec3 N = safeNormalize(geomN + microFade * (1.0 - 0.88 * filmFlatten) * microPerturb);
    N = safeNormalize(mix(N, vec3(0.0, 1.0, 0.0), puddleMask * 0.75 * microFade));

    // ------------------------------------------------------------------------
    // Close-Up Material Palettes (adapted from 08, 33, 35, 36 + aerial macro)
    // ------------------------------------------------------------------------
    float f = fbmMarsh(q * 0.42);
    float fFine = fbmMarsh(q * 2.8 + vec2(3.1, 8.2));
    float grain = valueNoise(q * 22.0 + vWorldPos.y * 4.0);
    float microSoil = valueNoise(OCTAVE_ROT * q * 46.0 + vec2(5.7, 1.9));
    float pockmark = smoothstep(0.62, 0.88, valueNoise(q * 15.5) * 0.6 + microSoil * 0.4);

    // 1. Dark stratified mudflat & wet silt (35_marsh_creek_fork.glsl)
    float mudBand = smoothstep(0.02, 0.28, wetness) * (0.55 + 0.45 * deposit);
    vec3 deepWetSilt = mix(vec3(0.024, 0.020, 0.015), vec3(0.068, 0.054, 0.036), f * 0.68 + 0.32 * fFine);
    vec3 dampMud     = mix(vec3(0.065, 0.052, 0.036), vec3(0.125, 0.100, 0.068), f * 0.65 + 0.35 * fFine);
    vec3 dryMud      = mix(vec3(0.132, 0.106, 0.072), vec3(0.215, 0.172, 0.114), f * 0.65 + 0.35 * fFine);
    vec3 mudCol = mix(dryMud, dampMud, saturate(mudBand * 0.75 + 0.25 * deposit));
    mudCol = mix(mudCol, deepWetSilt, smoothstep(0.38, 0.92, wetness));
    float algae = smoothstep(0.15, 0.65, flow) * band(0.35, 0.75, fbmMarsh(q * 0.85 + vec2(7.0, 3.0)));
    mudCol = mix(mudCol, vec3(0.034, 0.052, 0.024), algae * 0.48);

    // 2. Wet cleaved slate layering & mineral sparkle (33_wet_slate_reed_bank.glsl)
    float slabs = slateSlabs(q, 1.45);
    float strata = ridgeNoise(vec2(q.x * 1.15 - q.y * 0.45, vWorldPos.y * 2.2));
    vec3 slateCol = mix(vec3(0.032, 0.038, 0.050), vec3(0.108, 0.116, 0.132), 0.52 * slabs + 0.32 * strata + 0.16 * fFine);
    slateCol *= 0.82 + 0.36 * grain;

    // 3. Ochre reed-bed Spartina sward & glasswort understory (08 & 35)
    float tussock = fbmMarsh(q * 0.62 + vec2(1.7, 4.3));
    float hummock = fbmMarsh(q * 0.24 + vec2(5.2, 1.9));
    float wrackNoise = fbmMarsh(q * 0.055 + vec2(2.0, 5.0));
    vec3 deepCord = vec3(0.058, 0.098, 0.025);
    vec3 goldCord = vec3(0.36, 0.265, 0.072);
    vec3 cordgrass = mix(deepCord, goldCord, saturate(wrackNoise * 0.85 + 0.35 * (tussock - 0.45) + 0.14 * (fFine - 0.5)));
    vec3 glasswort = mix(vec3(0.21, 0.082, 0.038), vec3(0.30, 0.120, 0.048), fFine);
    vec3 swardCol = mix(cordgrass, glasswort, band(0.54, 0.80, fbmMarsh(q * 0.045 + 4.0)) * 0.45);
    swardCol *= 0.90 + 0.22 * hummock;
    swardCol *= 1.0 + 0.65 * swardBlades(q, footprint);

    // 4. Raised grassy levee turf & ochre earth crown with tussock relief (36_marsh_blocked_levee.glsl)
    float shellFleck = band(0.70, 0.89, valueNoise(q * 7.5) * 0.6 + valueNoise(OCTAVE_ROT * q * 14.0 + 3.0) * 0.4);
    vec3 clayBase = mix(vec3(0.22, 0.17, 0.105), vec3(0.36, 0.28, 0.180), f * 0.6 + 0.4 * fFine);
    vec3 dryTurf = mix(vec3(0.050, 0.138, 0.026), vec3(0.22, 0.285, 0.063), 0.65 * tussock + 0.35 * hummock);
    vec3 leveeCol = mix(clayBase, dryTurf, smoothstep(0.28, 0.72, fbmMarsh(q * 0.52 + vec2(3.0, 8.0))));
    leveeCol = mix(leveeCol, vec3(0.54, 0.48, 0.38), shellFleck * 0.34);

    // Blend procedural biome layers and push close-range foreground authority (0..35m)
    vec3 procAlbedo = mix(mudCol, slateCol, saturate(slateMask * 0.78));
    procAlbedo = mix(procAlbedo, swardCol, reedMask);
    procAlbedo = mix(procAlbedo, leveeCol, leveeMask * 0.92);

    // Matted fallen straw thatch & dead marsh litter across close-range reed/bank floors
    float litter = litBase * saturate(reedMask * 0.98 + leveeMask * 0.70);
    vec3 thatchCol = mix(vec3(0.088, 0.066, 0.028), vec3(0.39, 0.30, 0.13), fFine);
    procAlbedo = mix(procAlbedo, thatchCol, litter * 0.85);

    // High-frequency mud pockmarks, soil crumbs & dark humic flecks at close range (0..28m)
    float soilContrast = mix(1.0, 0.65 + 0.68 * (0.55 * grain + 0.45 * microSoil), fineFade);
    procAlbedo *= soilContrast * (1.0 - 0.28 * pockmark * fineFade * (1.0 - leveeMask * 0.5));

    // Tint-lock close-range procedural micro-detail to macro aerial chroma (zero blurry blobs up close)
    float aerialLum = max(dot(aerialLinear, vec3(0.2126, 0.7152, 0.0722)), 0.04);
    float procLum = max(dot(procAlbedo, vec3(0.2126, 0.7152, 0.0722)), 0.04);
    vec3 sourceChroma = aerialLinear / aerialLum;
    vec3 detailChroma = mix(procAlbedo / procLum, sourceChroma, 0.80);
    vec3 tintMatchedProc = detailChroma * mix(procLum, aerialLum, 0.42);
    float detailWeight = mix(0.27, 0.87, max(microFade * 0.75, nearMask * microFade));
    vec3 albedo = mix(aerialLinear, tintMatchedProc, detailWeight);
    albedo *= 0.86 + 0.28 * (0.42 * fFine + 0.34 * grain + 0.24 * microSoil);

    // 4b. Exposed dark fibrous peat & undercut roots along steep grass-to-mud scarps
    float bankEdge = smoothstep(0.05, 0.22, slope) * smoothstep(0.08, 0.45, reedMask + leveeMask * 0.85) * (1.0 - smoothstep(0.62, 0.92, leveeMask));
    float rootFibers = ridgeNoise(vec2(q.x * 5.4 + q.y * 4.8, vWorldPos.y * 8.2));
    vec3 peatRootCol = mix(vec3(0.024, 0.018, 0.012), vec3(0.064, 0.044, 0.028), rootFibers * 0.7 + 0.3 * fFine);
    float peatExposure = smoothstep(0.25, 0.77, 0.68 * hummock + 0.32 * rootFibers);
    albedo = mix(albedo, peatRootCol, bankEdge * (0.16 + 0.57 * peatExposure));

    // 4c. Dark tangled tidal wrack strandline (Atlantic kelp & weathered straw along high-tide shoulder)
    float highTideShoulder = max(uTideLevel, 0.33);
    float wrackBand = 1.0 - smoothstep(0.008, 0.045, abs(hNorm - highTideShoulder + 0.014 * (f - 0.5)));
    float wrackClump = smoothstep(0.44, 0.76, fbmMarsh(q * 0.72 + vec2(11.0, 3.0)) + 0.22 * (fFine - 0.5));
    float wrackMask = wrackBand * wrackClump * (1.0 - leveeMask * 0.65) * (1.0 - smoothstep(0.02, 0.18, connectedWater));
    vec3 wrackCol = mix(vec3(0.036, 0.028, 0.016), vec3(0.24, 0.185, 0.095), fFine);
    albedo = mix(albedo, wrackCol, saturate(wrackMask * 0.78));

    // 4d. Pale crushed shell grit along lower gravel/mud seams & bank toes
    float shellSeam = smoothstep(0.10, 0.28, hNorm) * (1.0 - smoothstep(0.32, 0.46, hNorm)) * (1.0 - reedMask * 0.65);
    float shellClusters = smoothstep(0.64, 0.86, valueNoise(q * 11.0) * 0.55 + fbmMarsh2(q * 2.6) * 0.45);
    albedo = mix(albedo, vec3(0.39, 0.35, 0.27), shellSeam * shellClusters * mix(0.13, 0.42, fineFade));

    albedo = strandedMaterial(albedo, q, footprint, dxzX, dxzY, max(reedMask, leveeMask * 0.8),
                              wetness, hNorm, slope, safeNormalize2(sunDir.xz));

    // 5. Freshly cut bank earth, stratified peat & exposed root edge when cutMask > 0
    if (cutMask > 0.01) {
        float cutStrata = ridgeNoise(vec2(q.x * 0.9 + q.y * 0.4, vWorldPos.y * 3.8));
        float upperPeat = smoothstep(0.28, 0.48, hNorm) * smoothstep(0.02, 0.28, slope);
        vec3 cutEarth = mix(vec3(0.044, 0.034, 0.024), vec3(0.095, 0.080, 0.062), 0.55 * cutStrata + 0.45 * fFine);
        cutEarth = mix(cutEarth, peatRootCol, upperPeat * 0.75);
        cutEarth *= 0.85 + 0.30 * grain;
        albedo = mix(albedo, cutEarth, smoothstep(0.01, 0.35, cutMask));
    }

    // ------------------------------------------------------------------------
    // Physical Wetness & Real-Time Relighting
    // ------------------------------------------------------------------------
    float effectiveWet = saturate(wetness + smoothstep(0.01, 0.35, cutMask) * 0.55);
    float porosity = mix(0.78, 0.42, slateMask); // Mud/earth more porous than slate
    porosity = mix(porosity, 0.55, reedMask);

    // Pores filling darkens albedo (Lekner & Dorf 1988 / Lagarde 2013)
    vec3 wetAlbedo = mix(albedo, pow(max(albedo, vec3(1e-4)), vec3(1.0 + 0.62 * porosity)), effectiveWet * 0.92);
    wetAlbedo *= mix(1.0, 0.64, saturate(effectiveWet * (0.45 + 0.55 * mudMask) + puddleMask * 0.35));

    // Heightfield soft sun shadow (skip march on back-facing slopes) + sky hemisphere + deepened AO & reedContactAO
    float nd = max(dot(N, sunDir), 0.0);
    float vis = (nd > 0.01) ? computeSoftShadow(vWorldPos, sunDir) : 0.0;
    vec3 sunCol = sunColorLinear(sunDir);
    vec3 skyZenith = physicalSky(vec3(0.0, 1.0, 0.0), sunDir, uTime, false);
    vec3 skyHorizon = physicalSky(safeNormalize(vec3(N.x, 0.12, N.z)), sunDir, uTime, false);
    vec3 skyAmb = mix(skyHorizon, skyZenith, 0.45);
    vec3 groundBounce = vec3(0.075, 0.062, 0.042) * (0.35 + 0.65 * max(sunDir.y, 0.0));
    float reedContactAO = mix(1.0, 0.38, smoothstep(0.28, 0.82, reedMask) * (1.0 - leveeMask * 0.45) * (1.0 - cutMask));
    float occ = mix(0.20, 1.0, bakedAO) * reedContactAO;

    vec3 illum = mix(groundBounce, skyAmb, 0.40 + 0.60 * max(N.y, 0.0)) * occ + sunCol * nd * vis;
    vec3 color = wetAlbedo * illum;

    // Wet surface water-film & mirror puddle specular + Fresnel sky reflection
    float aboveWaterFade = 1.0 - smoothstep(0.015,0.22,meanDepth) * connectedWater;
    float filmStrength = saturate(smoothstep(0.18, 0.95, effectiveWet) + puddleMask * 0.85) * aboveWaterFade;
    float baseRoughness = mix(0.86, 0.58, slateMask);
    float roughness = mix(baseRoughness, 0.065, filmStrength);
    float mineralSparkle = mix(0.45, 1.0, grain) * (0.55 + 0.45 * slateMask);

    vec3 H = safeNormalize(sunDir + V);
    float NoH = max(dot(N, H), 0.0);
    float NoV = max(dot(N, V), 1e-4);
    float specExp = mix(18.0, 150.0, filmStrength);
    float wetSpec = safePow(NoH, specExp) * mix(0.04, 0.95, filmStrength) * mix(mineralSparkle, 1.0, puddleMask) * vis;
    float fres = mix(0.02, 0.05, filmStrength) + mix(0.06, 0.65, filmStrength) * safePow(1.0 - NoV, 4.5);
    vec3 skyRefl = physicalSky(reflect(-V, N), sunDir, uTime, false);

    color += sunCol * wetSpec * (0.35 + 0.65 * (1.0 - reedMask * 0.7));
    color = mix(color, skyRefl * (0.45 + 0.55 * occ), fres * filmStrength * (1.0 - reedMask * 0.72));

    // Subtle sunlit shell/mineral sparkle on dry levee crown & dry slate
    float drySparkle = smoothstep(0.86, 0.98, valueNoise(q * 18.0)) * (1.0 - filmStrength) * (leveeMask + slateMask * 0.6);
    color += sunCol * safePow(NoH, 36.0) * drySparkle * vis * 0.25;

    // Backlit golden Spartina sward glow (08_tidal_marsh.glsl)
    float swardBack = reedMask * (1.0 - cutMask) * safePow(saturate(dot(-V, sunDir)), 3.2) * vis;
    color += wetAlbedo * vec3(1.45, 1.25, 0.48) * swardBack * 0.45;

    // Aerial perspective
    vec3 rd = safeNormalize(vWorldPos - uCameraPos);
    color = aerialPerspective(color, rd, distToCam, sunDir, uTime);

    // ------------------------------------------------------------------------
    // Debug Views (0..7)
    // ------------------------------------------------------------------------
    if (uDebugMode == 1) {
        // Elevation + contour lines + tide watermark
        vec3 eCol = elevationColorRamp(hNorm);
        float contour = abs(fract(hNorm * uHeightScale * 2.0 + 0.5) - 0.5);
        eCol *= 0.82 + 0.18 * smoothstep(0.04, 0.12, contour);
        float tideLine = 1.0 - smoothstep(0.002, 0.008, abs(hNorm - uTideLevel));
        eCol = mix(eCol, vec3(0.20, 0.92, 1.0), tideLine * 0.85);
        color = eCol * (0.65 + 0.35 * max(dot(N, sunDir), 0.0));
    } else if (uDebugMode == 2) {
        // World normals
        color = N * 0.5 + 0.5;
    } else if (uDebugMode == 3) {
        // Connected Water diagnostic: connected flooded in cyan-blue, blocked low terrain below tide in amber-orange
        vec3 dryBase = mix(vec3(0.16, 0.19, 0.15), vec3(0.34, 0.38, 0.26), hNorm) * (0.7 + 0.3 * max(N.y, 0.0));
        float belowTideBlocked = (hNorm < uTideLevel && connectedWater < 0.05) ? 1.0 : 0.0;
        dryBase = mix(dryBase, vec3(0.85, 0.42, 0.10), belowTideBlocked * 0.72);
        vec3 connCol = mix(vec3(0.06, 0.55, 0.82), vec3(0.12, 0.92, 0.98), saturate(floodDepthNorm * 3.0));
        color = mix(dryBase, connCol, smoothstep(0.02, 0.25, connectedWater));
    } else if (uDebugMode == 4) {
        // Wetness diagnostic
        vec3 dryW = vec3(0.11, 0.11, 0.13);
        vec3 dampW = vec3(0.55, 0.38, 0.14);
        vec3 soakW = vec3(0.12, 0.78, 0.95);
        vec3 wCol = mix(dryW, dampW, smoothstep(0.02, 0.45, wetness));
        wCol = mix(wCol, soakW, smoothstep(0.45, 0.95, wetness));
        color = wCol * (0.75 + 0.25 * occ);
    } else if (uDebugMode == 5) {
        // Wear (R), Deposit (G), Flow (B)
        color = vec3(wear, deposit, flow);
    } else if (uDebugMode == 6) {
        // Macro Aerial (public/assets/aerial.jpg)
        color = aerialLinear * (0.85 + 0.15 * max(dot(geomN, sunDir), 0.0));
        color = tonemapAgX(color * uExposure);
    } else if (uDebugMode == 7) {
        // Pure Lighting (neutral 0.42 grey + soft shadows + hemisphere + AO)
        vec3 greyIllum = mix(vec3(0.08), skyAmb, 0.45 + 0.55 * max(N.y, 0.0)) * occ + sunCol * nd * vis;
        color = tonemapAgX(vec3(0.42) * greyIllum * uExposure);
    } else {
        // Final (0): AgX tonemap
        color = tonemapAgX(color * uExposure);
    }

    // Interactive 3D brush ring overlay (projected onto terrain in UV space)
    if (uBrushActive > 0.5) {
        float dUV = length(vUV - uBrushUV);
        float ringDist = abs(dUV - uBrushRadiusUV);
        float ringWidth = max(uBrushRadiusUV * 0.10, 0.0022);
        float ring = 1.0 - smoothstep(ringWidth * 0.45, ringWidth, ringDist);
        float innerFill = (1.0 - smoothstep(uBrushRadiusUV * 0.85, uBrushRadiusUV, dUV)) * 0.18;
        float centerDot = 1.0 - smoothstep(0.0015, 0.0032, dUV);
        vec3 brushCol = (uBrushMode == 0) ? vec3(0.98, 0.56, 0.16) : vec3(0.22, 0.92, 0.58);
        color = mix(color, brushCol, saturate(ring * 0.92 + innerFill + centerDot * 0.85));
    }

    color = linearToSrgb(clamp(color, 0.0, 1.0));
    color += ditherTPDF(gl_FragCoord.xy, uFrame);
    fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
