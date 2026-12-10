#version 300 es
// Credits: https://github.com/gokayfem/shader-skills, https://github.com/gokayfem/glsl-studies
precision highp float;
precision highp int;

//#include "common.glsl"

layout(location = 0) in vec2 aUV;

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uHabitatTex;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform vec3 uCameraPos;
uniform mat4 uViewProj;

out vec2 vUV;
out vec3 vWorldPos;
out vec3 vNormal;
out float vHeightNorm;
out float vCutMask;

void main() {
    vec2 hc = sampleHeightAndCut16(uHeightTex, aUV);
    float hNorm = hc.x;
    float cutMask = hc.y;

    vec2 xz = (aUV - 0.5) * uWorldSize;
    float baseY = hNorm * uHeightScale;
    float camDist = length(vec3(xz.x, baseY, xz.y) - uCameraPos);
    float nearFade = 1.0 - smoothstep(18.0, 75.0, camDist);

    vec4 hydro = texture(uHydroTex, aUV);
    vec4 hab = texture(uHabitatTex, aUV);
    float conn = hydro.b;
    float wetness = hydro.g;
    float reedMask = hab.r;
    float leveeMask = hab.g;

    // Subtle close-range geometric micro-relief (bank tussocks & mud rills)
    // damped cleanly underwater and at distance
    float aboveWater = smoothstep(uTideLevel - 0.02, uTideLevel + 0.05, hNorm) * (1.0 - smoothstep(0.15, 0.65, conn));
    float tussock = (fbmMarsh2(xz * 0.58 + vec2(1.7, 4.3)) - 0.48) * 0.09 * saturate(reedMask + leveeMask * 0.7);
    float mudRill = microMudHeight(xz, wetness) * 0.055 * (1.0 - saturate(reedMask + leveeMask));
    float microDisp = nearFade * aboveWater * (tussock + mudRill) * (1.0 - cutMask * 0.5);

    vec3 worldPos = vec3(xz.x, baseY + microDisp, xz.y);

    vUV = aUV;
    vWorldPos = worldPos;
    vNormal = computeTerrainNormal(uHeightTex, aUV, uWorldSize, uHeightScale);
    vHeightNorm = hNorm;
    vCutMask = cutMask;

    gl_Position = uViewProj * vec4(worldPos, 1.0);
}
