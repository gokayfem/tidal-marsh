#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (water.glsl, water-quality.md),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 35_marsh_creek_fork.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

layout(location = 0) in vec2 aUV;

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform int uDebugMode;
uniform mat4 uViewProj;

out vec2 vUV;
out vec3 vWorldPos;
out float vDepthM;

void main() {
    float bedH = sampleHeight16(uHeightTex, aUV) * uHeightScale;
    float tideH = uTideLevel * uHeightScale;
    float depthM = tideH - bedH;
    vec4 hydro = texture(uHydroTex, aUV);
    float conn = hydro.b;

    vec2 xz = (aUV - 0.5) * uWorldSize;
    // Deep-channel motion gives way to a moving sheet of water at the bank.
    float shoal = smoothstep(0.10, 0.70, max(depthM, 0.0)) * smoothstep(0.08, 0.42, conn);
    float windAmp = 0.25 + 0.75 * clamp(uWindStrength, 0.0, 1.0);

    vec2 drift = vec2(uTime * 0.07, -uTime * 0.05);
    float eddyH = (fbmMarsh2(xz * 0.14 + drift) - 0.5) * 0.008
                + (fbmMarsh2(xz * 0.29 - drift * 1.4 + vec2(4.7, 9.2)) - 0.5) * 0.004;
    float waveY = uDebugMode == 0
        ? eddyH * windAmp * shoal + bankSwash(xz, depthM, uTime, uWindStrength) : 0.0;

    vec3 worldPos = vec3(xz.x, tideH + waveY, xz.y);
    vUV = aUV;
    vWorldPos = worldPos;
    vDepthM = depthM;

    gl_Position = uViewProj * vec4(worldPos, 1.0);
}
