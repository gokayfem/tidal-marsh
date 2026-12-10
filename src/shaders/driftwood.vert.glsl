#version 300 es
precision highp float;
precision highp int;
//#include "common.glsl"
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aGrain;
layout(location=3) in float aCap;
layout(location=4) in vec3 aAnchor;
uniform mat4 uViewProj;
uniform sampler2D uHeightTex;
uniform float uHeightScale;
out vec3 vWoodPos;
out vec3 vWoodNormal;
out vec4 vGrain;
out float vCap;
void main() {
    float dy = (sampleHeight16(uHeightTex, aAnchor.xy) - aAnchor.z) * uHeightScale;
    vWoodPos = aPosition + vec3(0.0, dy, 0.0);
    vWoodNormal = aNormal;
    vGrain = aGrain;
    vCap = aCap;
    gl_Position = uViewProj * vec4(vWoodPos, 1.0);
}
