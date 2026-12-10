#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (shading.glsl, tonemap.glsl, post.glsl),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 33_wet_slate_reed_bank.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

in vec2 vUV;
in vec3 vWorldPos;
in vec3 vNormal;
in float vHeightFrac;
in vec2 vPartLocal;
in float vPartType;
in float vIsBasal;
in float vWetness;
in float vSeed;
in float vSubmerged;
in float vAO;
in float vDistCam;

uniform sampler2D uAerialTex;

uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uExposure;
uniform int uFrame;
uniform int uDebugMode;

out vec4 fragColor;

void main() {
    vec3 N = safeNormalize(gl_FrontFacing ? vNormal : -vNormal);
    if (uDebugMode == 2) {
        fragColor = vec4(N * 0.5 + 0.5, 1.0);
        return;
    }

    vec3 V = safeNormalize(uCameraPos - vWorldPos);
    vec3 sunDir = safeNormalize(uSunDir);

    // Richer darker coastal palette: deep olive shoots, warm ochre/amber cordgrass, tawny straw & russet tips
    vec3 aerialCol = srgbToLinear(texture(uAerialTex, vUV).rgb);
    float ageSeed = hash12(vec2(vSeed * 193.0, 7.0));
    float tipVar = hash12(vec2(vSeed * 379.0, 23.0));

    vec3 youngRoot = vec3(0.028, 0.052, 0.012);
    vec3 youngMid  = vec3(0.095, 0.152, 0.032);
    vec3 youngTip  = vec3(0.205, 0.240, 0.058);

    vec3 ochreRoot = vec3(0.048, 0.054, 0.016);
    vec3 ochreMid  = mix(vec3(0.26, 0.175, 0.042), vec3(0.35, 0.225, 0.058), tipVar);
    vec3 ochreTip  = mix(vec3(0.44, 0.31, 0.095), vec3(0.35, 0.165, 0.052), smoothstep(0.42, 0.94, tipVar));

    vec3 strawRoot = vec3(0.058, 0.048, 0.022);
    vec3 strawMid  = vec3(0.34, 0.26, 0.110);
    vec3 strawTip  = vec3(0.47, 0.365, 0.170);

    float wYoung = 1.0 - smoothstep(0.16, 0.44, ageSeed);
    float wStraw = smoothstep(0.64, 0.90, ageSeed);
    float wOchre = max(1.0 - wYoung - wStraw, 0.0);

    vec3 rootCol = youngRoot * wYoung + ochreRoot * wOchre + strawRoot * wStraw;
    vec3 midCol  = youngMid  * wYoung + ochreMid  * wOchre + strawMid  * wStraw;
    vec3 tipCol  = youngTip  * wYoung + ochreTip  * wOchre + strawTip  * wStraw;

    vec3 reedCol = mix(rootCol, midCol, smoothstep(0.05, 0.50, vHeightFrac));
    reedCol = mix(reedCol, tipCol, smoothstep(0.55, 0.96, vHeightFrac));

    if (vIsBasal > 0.5) {
        // Stratum 1 basal thatch & mud-stained skirt: darker umber, dead straw litter & olive-brown
        vec3 thatchDark = mix(vec3(0.055, 0.042, 0.022), vec3(0.078, 0.068, 0.025), tipVar);
        vec3 thatchStraw = mix(vec3(0.21, 0.145, 0.052), vec3(0.16, 0.125, 0.042), ageSeed);
        reedCol = mix(thatchDark, thatchStraw, smoothstep(0.15, 0.85, vHeightFrac));
    } else if (vPartType > 0.5 && vPartType < 1.5) {
        // Upright culms / stems: waxy olive-amber with subtle node rings
        float nodeBand = smoothstep(0.88, 1.0, abs(cos(vHeightFrac * 22.0 + vSeed * 6.0)));
        reedCol = mix(reedCol, vec3(0.32, 0.24, 0.095), 0.35);
        reedCol *= mix(1.0, 0.68, nodeBand * 0.48);
    } else if (vPartType >= 1.5) {
        // Stratum 3 nodding seed plumes: warm tawny-amber chaff & bronze spikelets (never pale cream)
        float localY = vPartLocal.y;
        float localX = abs(vPartLocal.x);
        float spikeNoise = valueNoise(vec2(vPartLocal.x * 10.0 + vSeed * 31.0, localY * 28.0));
        float floret = 0.5 + 0.5 * cos((localY * 18.0 - localX * 4.5) * TAU + vSeed * 14.0);
        float chaffMask = saturate(0.55 * floret + 0.45 * spikeNoise);

        vec3 chaffDark = vec3(0.15, 0.088, 0.032);
        vec3 plumeAmber = mix(vec3(0.42, 0.28, 0.095), vec3(0.52, 0.37, 0.135), tipVar);
        reedCol = mix(chaffDark, plumeAmber, smoothstep(0.18, 0.85, chaffMask));
        float spine = 1.0 - smoothstep(0.0, 0.32, localX);
        reedCol *= mix(1.0, 0.72, spine * 0.55);
    } else {
        // Leaf blade midrib shading & subtle edge translucency
        float midrib = 1.0 - smoothstep(0.0, 0.22, abs(vPartLocal.x));
        float bladeEdge = smoothstep(0.55, 1.0, abs(vPartLocal.x));
        reedCol *= mix(1.0, 0.80, midrib * 0.38);
        reedCol *= mix(1.0, 1.10, bladeEdge * 0.32);
    }

    // Distance color stabilization: blend smoothly toward underlying aerial marsh sward at far distances
    float distBlend = smoothstep(70.0, 185.0, vDistCam);
    reedCol = mix(reedCol, aerialCol * 0.96, mix(0.10, 0.66, distBlend));

    // Dark wet mud-soaked bases from tidal wetness & capillary moisture
    float baseWet = smoothstep(0.42, 0.0, vHeightFrac) * saturate(vWetness + 0.32 * vSubmerged + 0.22);
    if (vIsBasal > 0.5) baseWet = max(baseWet, smoothstep(0.90, 0.15, vHeightFrac) * 0.48);
    reedCol = mix(reedCol, vec3(0.028, 0.024, 0.016), baseWet * 0.72);

    // Deepened basal sheath & interior tussock AO (0.16..1.0)
    float rootAO = mix(0.16, 1.0, smoothstep(0.0, 0.52, vHeightFrac)) * mix(0.32, 1.0, vAO);
    if (vIsBasal > 0.5) rootAO *= mix(0.62, 0.92, vHeightFrac);

    vec3 sunCol = sunColorLinear(sunDir);
    vec3 skyAmb = physicalSky(vec3(0.0, 1.0, 0.0), sunDir, uTime, false);
    float wrap = saturate((dot(N, sunDir) + 0.38) / 1.38);
    vec3 diff = reedCol * (skyAmb * (0.44 + 0.56 * max(N.y, 0.0)) + sunCol * wrap * 0.88) * rootAO;

    // Smooth anti-shimmer attenuation past 65..165m
    float shimmerDamp = 1.0 - smoothstep(65.0, 165.0, vDistCam);

    // Warm backlit golden-amber translucency (kept tawny on plumes so they never blow out pale)
    float viewSun = saturate(dot(-V, sunDir));
    float sssBoost = vPartType >= 1.5 ? 0.85 : (vIsBasal > 0.5 ? 0.42 : (vPartType < 0.5 ? 1.05 : 0.62));
    vec3 sssTint = vPartType >= 1.5 ? vec3(1.38, 0.98, 0.36) : vec3(1.45, 1.12, 0.40);
    vec3 sss = reedCol * sssTint * safePow(viewSun, 2.3) * 0.88 * sssBoost * (0.25 + 0.75 * vHeightFrac) * shimmerDamp * rootAO;

    // Grazing rim + wet base sheen
    vec3 rim = sunCol * safePow(1.0 - abs(dot(V, N)), 2.5) * safePow(viewSun, 1.5) * 0.26 * shimmerDamp * rootAO;
    vec3 wetSheen = sunCol * safePow(max(dot(N, safeNormalize(sunDir + V)), 0.0), 36.0) * baseWet * 0.28 * shimmerDamp;

    vec3 color = diff + sss + rim + wetSheen;
    if (uDebugMode == 7) {
        color = vec3(0.42) * (skyAmb * 0.5 + sunCol * wrap * 0.85) * rootAO;
    }

    vec3 rd = safeNormalize(vWorldPos - uCameraPos);
    color = aerialPerspective(color, rd, vDistCam, sunDir, uTime);
    color = tonemapAgX(color * uExposure);
    color = linearToSrgb(clamp(color, 0.0, 1.0));
    color += ditherTPDF(gl_FragCoord.xy, uFrame);

    fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
