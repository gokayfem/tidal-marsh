#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (atmosphere.glsl, tonemap.glsl, post.glsl),
//          https://github.com/gokayfem/glsl-studies/blob/main/terrain/lib/08_tidal_marsh.glsl
precision highp float;
precision highp int;

//#include "common.glsl"

in vec3 vRayDir;
in vec2 vFragUV;

uniform vec3 uSunDir;
uniform float uTime;
uniform float uExposure;
uniform int uFrame;
uniform int uDebugMode;
uniform vec2 uResolution;
uniform vec3 uCameraPos;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform sampler2D uAerialTex;
uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uHabitatTex;

//#include "marsh-horizon.glsl"

out vec4 fragColor;

void main() {
    vec3 rd = safeNormalize(vRayDir);
    vec3 sunDir = safeNormalize(uSunDir);

    vec3 col;
    if (uDebugMode == 1 || uDebugMode == 2 || uDebugMode == 3 || uDebugMode == 4 || uDebugMode == 5) {
        // Clean neutral gradient backdrop for diagnostic views
        float g = mix(0.24, 0.08, saturate(max(rd.y, 0.0) * 1.4));
        col = vec3(g);
    } else if (uDebugMode == 7) {
        // Lighting debug mode: neutral sky hemisphere gradient
        col = mix(vec3(0.26, 0.30, 0.36), vec3(0.10, 0.16, 0.28), saturate(max(rd.y, 0.0) * 1.2));
    } else {
        col = physicalSky(rd, sunDir, uTime, true);
        float pixelAngle = max(length(dFdx(rd)), length(dFdy(rd)));
        vec3 disc = sunDisk(rd, sunDir, 0.0047, pixelAngle);
        col += sunColorLinear(sunDir) * disc * 6.5;
        if (uDebugMode == 0) col = marshHorizon(col, rd, sunDir);
        col *= uExposure;
        col = tonemapAgX(col);
    }

    col = linearToSrgb(clamp(col, 0.0, 1.0));
    col += ditherTPDF(gl_FragCoord.xy, uFrame);
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
