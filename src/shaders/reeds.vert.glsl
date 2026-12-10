#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (foliage.glsl, hash.glsl),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 33_wet_slate_reed_bank.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

// Per-vertex 3-strata clump template attributes (interleaved stride 6)
layout(location = 0) in vec3 aLocalPos;    // x: side [-1,1], y: heightFrac [0,1], z: partType (0=blade/thatch, 1=stem, 2=panicle)
layout(location = 1) in vec3 aBladeParam;  // x: azimuthRad, y: archAmount (>0.72 = basal thatch skirt), z: bladeSeed [0,1]

// Per-instance clump attributes
layout(location = 2) in vec4 aInstanceData; // xy: uv in [0,1], z: seed [0,1], w: baseScale (<0.50 = shoreline wrack/sedge micro-tuft)

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uHabitatTex;

uniform vec3 uCameraPos;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform vec2 uWindDir;
uniform mat4 uViewProj;
uniform int uDebugMode;

out vec2 vUV;
out vec3 vWorldPos;
out vec3 vNormal;
out float vHeightFrac;
out vec2 vPartLocal;
out float vPartType;
out float vIsBasal;
out float vWetness;
out float vSeed;
out float vSubmerged;
out float vAO;
out float vDistCam;

void main() {
    // Hide reeds on diagnostic map views (Elevation, Connected Water, Wetness, Wear/Dep/Flow, Macro Aerial)
    if (uDebugMode == 1 || uDebugMode == 3 || uDebugMode == 4 || uDebugMode == 5 || uDebugMode == 6) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    vec2 uv = aInstanceData.xy;
    float seed = aInstanceData.z;
    float baseScale = aInstanceData.w;
    bool isMicroTuft = baseScale < 0.50;

    vec2 hc = sampleHeightAndCut16(uHeightTex, uv);
    float hNorm = hc.x;
    float cutMask = hc.y;
    vec4 hydro = texture(uHydroTex, uv);
    float floodDepthM = hydro.r * 0.25 * uHeightScale;
    float wetness = hydro.g;
    float conn = hydro.b;
    vec4 habitat = texture(uHabitatTex, uv);
    float reedMask = habitat.r;
    float ao = habitat.b;

    float minHabitat = isMicroTuft ? 0.05 : 0.24;
    if (cutMask > 0.22 || reedMask < minHabitat || (conn > 0.25 && floodDepthM > 0.95)) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    vec3 rootWorld = vec3(
        (uv.x - 0.5) * uWorldSize,
        hNorm * uHeightScale - 0.03,
        (uv.y - 0.5) * uWorldSize
    );

    float distToCam = length(uCameraPos - rootWorld);

    // Smooth distance LOD culling (anti-shimmer): thin 78% of clumps gracefully over 110..195m
    float lodRand = hash12(vec2(seed * 419.2, baseScale * 83.7));
    float cullStart = isMicroTuft ? 32.0 : mix(110.0, 175.0, lodRand);
    float cullEnd = isMicroTuft ? 58.0 : (cullStart + 25.0);
    float lodScale = (!isMicroTuft && lodRand < 0.22)
        ? (1.0 - smoothstep(190.0, 245.0, distToCam))
        : (1.0 - smoothstep(cullStart, cullEnd, distToCam));
    float liveRange = 22.0 + 85.0 * seed * seed * seed;
    lodScale *= 1.0 - smoothstep(liveRange - 7.0, liveRange, distToCam);

    // Near-camera lens keep-out: never allow blades to stab the camera lens in any view
    vec2 camDeltaXZ = rootWorld.xz - uCameraPos.xz;
    float camDistXZ = length(camDeltaXZ);
    float lowCamMask = 1.0 - smoothstep(2.2, 4.5, abs(uCameraPos.y - rootWorld.y));
    float camClear = mix(1.0, smoothstep(1.30, 2.05, camDistXZ), lowCamMask);
    lodScale *= camClear;

    if (lodScale <= 0.01) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float partType = aLocalPos.z;
    float hFrac = clamp(aLocalPos.y, 0.0, 1.0);
    float bladeSeed = aBladeParam.z;
    float archParam = aBladeParam.y;
    bool isBasal = (partType < 0.5 && archParam > 0.72);

    // Selective seed plumes: only ~34% of normal clumps carry nodding panicles (never on micro-tufts)
    float plumeKeep = hash12(vec2(seed * 503.1, bladeSeed * 17.7));
    bool showPlume = (!isMicroTuft) && (plumeKeep < 0.34);
    if (partType >= 1.5 && !showPlume) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float rRand1 = hash12(vec2(seed * 127.1, 11.3));
    float rRand2 = hash12(vec2(seed * 311.7, 29.9));

    float effScale = isMicroTuft ? clamp(baseScale * 1.15, 0.30, 0.55) : clamp(baseScale, 0.68, 1.24);
    float habGrow = isMicroTuft ? 1.0 : smoothstep(0.22, 0.58, reedMask);
    float clumpH = mix(0.76, 1.24, rRand1)
                 * effScale
                 * habGrow
                 * (1.0 - smoothstep(0.08, 0.22, cutMask))
                 * lodScale;

    float az = aBladeParam.x + seed * TAU;
    vec2 bladeDir = vec2(cos(az), sin(az));
    vec2 sideDir = vec2(-bladeDir.y, bladeDir.x);

    // Tussock root spread: dense overlapping core (~0.04..0.14m radius)
    float radialSeed = hash12(vec2(seed * 89.3, bladeSeed * 137.1));
    float tangSeed = hash12(vec2(seed * 251.7, bladeSeed * 67.9)) - 0.5;
    float rootSpread = (partType > 0.5 ? 0.045 : (isBasal ? 0.095 : 0.085)) * (0.20 + 0.80 * radialSeed);
    vec2 rootXZ = bladeDir * rootSpread + sideDir * (tangSeed * 0.065);

    // Sub-pixel distance width stabilizer for surviving mid/far clumps
    float pxStabilize = 1.0 + smoothstep(28.0, 145.0, distToCam) * 0.85;

    float plantHFrac = hFrac;
    float localH = 0.0;
    float arch = 0.0;
    float droop = 0.0;
    float windFlex = 1.0;
    vec2 crossXZ = vec2(0.0);
    vec3 geomNormalHint = vec3(0.0);

    if (partType < 0.5 && isBasal) {
        // Stratum 1: Basal thatch & mud-stained skirt (0.14-0.40m, splayed 50-80 deg across the mud)
        float thatchTone = hash12(vec2(seed * 61.7, bladeSeed * 37.3));
        float thatchH = mix(0.14, 0.40, thatchTone) * clamp(effScale, 0.65, 1.15) * lodScale;
        float halfW = mix(0.007, 0.012, hash12(vec2(seed * 179.3, bladeSeed * 47.1)))
                    * clamp(effScale, 0.80, 1.15) * pxStabilize;
        float widthProfile = (1.0 - smoothstep(0.25, 1.0, hFrac)) * (0.65 + 0.35 * sin(min(hFrac * PI + 0.4, PI)));
        halfW *= max(widthProfile, 0.06);

        crossXZ = sideDir * (aLocalPos.x * halfW);
        localH = thatchH * hFrac * 0.68;
        arch = archParam * thatchH * safePow(hFrac, 1.28) * (isMicroTuft ? 1.25 : 1.0);
        droop = -0.34 * thatchH * safePow(hFrac, 1.85);
        windFlex = 0.24;
        geomNormalHint = vec3(sideDir.x * aLocalPos.x * 0.18, 0.25, sideDir.y * aLocalPos.x * 0.18);
    } else if (partType < 0.5) {
        // Stratum 2: Curved arching cordgrass blades (0.011-0.022m width, 0.45-1.05m height)
        float bladeTone = hash12(vec2(seed * 73.1, bladeSeed * 41.7));
        float bladeH = clumpH * mix(0.52, 0.96, bladeTone);
        float halfW = mix(0.0055, 0.011, hash12(vec2(seed * 197.3, bladeSeed * 53.1)))
                    * clamp(effScale, 0.78, 1.12) * pxStabilize;
        float widthProfile = (1.0 - smoothstep(0.18, 1.0, hFrac))
                           * (0.52 + 0.48 * sin(min(hFrac * PI + 0.35, PI)));
        halfW *= max(widthProfile, 0.04);

        crossXZ = sideDir * (aLocalPos.x * halfW);
        localH = bladeH * hFrac;
        float effArch = archParam * (isMicroTuft ? 1.35 : 1.0);
        arch = effArch * bladeH * safePow(hFrac, 1.65);
        droop = -0.18 * bladeH * safePow(hFrac, 2.70);
        windFlex = 1.0;
        geomNormalHint = vec3(sideDir.x * aLocalPos.x * 0.24, 0.0, sideDir.y * aLocalPos.x * 0.24);
    } else if (partType < 1.5) {
        // Slender culm / stem
        float stemScale = hash12(vec2(seed * 149.7, bladeSeed * 29.3));
        float stemH = clumpH * mix(0.76, 1.02, stemScale) * (showPlume ? 1.0 : 0.78);
        float halfW = mix(0.0038, 0.0055, hash12(vec2(seed * 211.9, bladeSeed * 17.3)))
                    * clamp(effScale, 0.80, 1.12) * pxStabilize;
        halfW *= mix(1.0, 0.45, hFrac);

        crossXZ = sideDir * (aLocalPos.x * halfW);
        localH = stemH * hFrac;
        arch = archParam * stemH * safePow(hFrac, 1.55);
        droop = -0.05 * stemH * safePow(hFrac, 2.4);
        windFlex = 0.58;
    } else {
        // Stratum 3: Slender, tapering, slightly nodding golden-amber seed plume (0.013-0.023m max width)
        float stemScale = hash12(vec2(seed * 149.7, bladeSeed * 29.3));
        float stemH = clumpH * mix(0.76, 1.02, stemScale);
        plantHFrac = mix(0.79, 1.03, hFrac);

        // Slender lanceolate plume profile (widest near lower-third, fine tapered wisp at apex)
        float plumeProfile = sin(safePow(hFrac, 0.62) * PI) * mix(1.0, 0.45, hFrac);
        float spikeSerration = 0.70 + 0.30 * cos(hFrac * 24.0 + bladeSeed * TAU);
        float halfW = mix(0.0065, 0.0115, rRand2)
                    * clamp(effScale, 0.80, 1.10)
                    * max(plumeProfile * spikeSerration, 0.05)
                    * pxStabilize;

        float twist = hFrac * 2.2 + bladeSeed * TAU;
        vec2 panSideDir = bladeDir * cos(twist) + sideDir * sin(twist);
        vec2 panDepthDir = vec2(-panSideDir.y, panSideDir.x);

        crossXZ = panSideDir * (aLocalPos.x * halfW)
                + panDepthDir * ((1.0 - abs(aLocalPos.x)) * halfW * 0.65);

        // Nodding arch & gentle downward droop along the plume
        float nodOut = 0.095 * clumpH * safePow(hFrac, 1.75);
        float nodDrop = -0.075 * clumpH * safePow(hFrac, 2.05);
        localH = stemH * plantHFrac;
        arch = archParam * stemH * safePow(plantHFrac, 1.55) + nodOut;
        droop = -0.05 * stemH * safePow(plantHFrac, 2.4) + nodDrop;
        windFlex = 0.58 + 0.28 * hFrac;
        geomNormalHint = vec3(
            panSideDir.x * aLocalPos.x * 0.40 + panDepthDir.x * (1.0 - abs(aLocalPos.x)) * 0.32,
            0.0,
            panSideDir.y * aLocalPos.x * 0.40 + panDepthDir.y * (1.0 - abs(aLocalPos.x)) * 0.32
        );
    }

    // Coherent traveling wind gust waves synced with uWindStrength / uWindDir
    vec2 windDir = safeNormalize2(uWindDir);
    float windAmp = clamp(uWindStrength, 0.0, 1.0);
    float gustWarp = (valueNoise(rootWorld.xz * 0.045) - 0.5) * 1.4;
    float wavePhase = dot(rootWorld.xz, windDir) * 0.072 + dot(rootWorld.xz, vec2(-windDir.y, windDir.x)) * 0.022 + gustWarp;
    float gustSec = uTime - wavePhase * 1.55;
    vec3 gust = foliageWindGust(gustSec, 4.6, windAmp, seed * TAU);

    // High-frequency tip flutter attenuates with distance to eliminate far shimmer
    float nearDetailFade = 1.0 - smoothstep(42.0, 115.0, distToCam);
    float microFlutter = sin(uTime * 5.6 + seed * 19.0 + bladeSeed * 8.3 + rootWorld.x * 0.65)
                       * (partType > 1.5 ? 0.070 : 0.040) * windAmp * nearDetailFade;

    vec2 bendDir = windDir * gust.x + vec2(-windDir.y, windDir.x) * (0.26 * gust.y + microFlutter);

    // Subtle outward camera parting in 1.30..2.10m ring
    if (lowCamMask > 0.01 && camDistXZ < 2.15 && camDistXZ > 0.01) {
        vec2 awayCam = safeNormalize2(camDeltaXZ);
        bendDir += awayCam * (1.0 - smoothstep(1.30, 2.15, camDistXZ)) * lowCamMask * 0.55;
    }

    float bendFactor = plantHFrac * plantHFrac * windFlex;
    vec2 windXZ = bendDir * (0.42 * clumpH) * bendFactor;
    float windDrop = -0.15 * dot(windXZ, windXZ) / max(clumpH, 0.25);

    vec3 localOffset = vec3(
        rootXZ.x + bladeDir.x * arch + crossXZ.x + windXZ.x,
        localH + droop + windDrop,
        rootXZ.y + bladeDir.y * arch + crossXZ.y + windXZ.y
    );

    vec3 worldPos = rootWorld + localOffset;

    vec3 upTangent = safeNormalize(vec3(
        bladeDir.x * archParam * 1.45 + bendDir.x * 0.85 * plantHFrac * windFlex,
        1.0,
        bladeDir.y * archParam * 1.45 + bendDir.y * 0.85 * plantHFrac * windFlex
    ));
    vec3 sideTangent = vec3(sideDir.x, 0.0, sideDir.y);
    vec3 n = safeNormalize(cross(sideTangent, upTangent) + geomNormalHint);
    if (n.y < 0.0) n = -n;

    vUV = uv;
    vWorldPos = worldPos;
    vNormal = n;
    vHeightFrac = clamp(plantHFrac, 0.0, 1.0);
    vPartLocal = vec2(aLocalPos.x, hFrac);
    vPartType = partType;
    vIsBasal = isBasal ? 1.0 : 0.0;
    vWetness = wetness;
    vSeed = seed + bladeSeed * 0.31;
    vSubmerged = (conn > 0.15 && worldPos.y < uTideLevel * uHeightScale) ? 1.0 : 0.0;
    vAO = ao;
    vDistCam = distToCam;

    gl_Position = uViewProj * vec4(worldPos, 1.0);
}
