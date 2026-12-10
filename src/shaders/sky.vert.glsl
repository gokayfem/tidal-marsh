#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (atmosphere.glsl), https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl)
precision highp float;
precision highp int;

layout(location = 0) in vec2 aPos;

uniform mat4 uInvViewProj;

out vec3 vRayDir;
out vec2 vFragUV;

void main() {
    // Fullscreen triangle/quad at far plane (z = 1.0 in NDC)
    vec4 nearPt = uInvViewProj * vec4(aPos, -1.0, 1.0);
    vec4 farPt  = uInvViewProj * vec4(aPos,  1.0, 1.0);
    vec3 pNear = nearPt.xyz / max(abs(nearPt.w), 1e-6) * sign(nearPt.w);
    vec3 pFar  = farPt.xyz / max(abs(farPt.w), 1e-6) * sign(farPt.w);
    vRayDir = pFar - pNear;
    vFragUV = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.99999, 1.0);
}
