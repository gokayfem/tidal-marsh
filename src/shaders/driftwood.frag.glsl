#version 300 es
precision highp float;
precision highp int;
//#include "common.glsl"
in vec3 vWoodPos;
in vec3 vWoodNormal;
in vec4 vGrain; // arc length in metres, angle, radius in metres, seed
in float vCap;
uniform vec3 uSunDir, uCameraPos;
uniform float uExposure, uWorldSize, uHeightScale, uTideLevel;
uniform sampler2D uHydroTex;
out vec4 fragColor;

void main() {
    vec3 n = safeNormalize(vWoodNormal);
    float seed = vGrain.w, s = vGrain.x, a = vGrain.y;
    // Runout and split fibres meander along the branch. Use a periodic domain
    // around each limb to avoid a longitudinal UV seam on stripped wood.
    vec2 around = vec2(cos(a), sin(a));
    float drift = valueNoise(around * 2.3 + vec2(0.64 * s,seed)) * 4.5;
    float line = 28.0 * a + drift + 1.2*sin(2.3 * s + seed + a);
    float fine = 101.0 * a + 3.0 * drift + 2.3 * sin(s * 3.0 + seed);
    float grooves = smoothstep(0.48,0.98,cos(line)) / (1.0 + fwidth(line)*0.65);
    float fibres = sin(fine) / (1.0 + 1.2*fwidth(fine));
    float weathering = valueNoise(s*1.4 + around*2.7 + seed);
    float split = grooves * smoothstep(0.23,0.75,weathering);
    float silver = smoothstep(0.06,0.82,0.55*n.y+0.55*weathering+0.10);
    vec2 longGrain = vec2(s * 2.7 + around.y * 1.8, 20.0 * around.x + 14.0 * around.y);
    float fissure = fbmMarsh(longGrain + 0.74 * sin(s * 1.35 + seed));
    float bark = smoothstep(0.43, 0.70, valueNoise(vec2(s * 2.4, 3.0 * around.y + seed))
                           + (0.4 - n.y) * 0.15);
    vec3 wood = mix(vec3(0.074,0.045,0.028),vec3(0.31,0.252,0.188),silver);
    wood = mix(wood,vec3(0.095,0.066,0.045) * (0.48 + 1.25 * fissure),bark * 0.76);
    wood *= (0.63 + 0.70 * fissure) * (1.0 - 0.68 * split + 0.075 * fibres);
    float rings = 0.5 + 0.5*sin(vGrain.z*425.0 + 3.2*around.x);
    wood = mix(wood,vec3(0.19,0.119,0.064)*(0.64 + rings*0.40),vCap);
    vec2 uv = vWoodPos.xz / uWorldSize + .5;
    float wet = texture(uHydroTex,uv).g * (1.0 - smoothstep(-0.10,0.42,vWoodPos.y-uTideLevel*uHeightScale));
    wood *= mix(vec3(1.0),vec3(0.43,0.46,0.49),wet);
    vec3 v = safeNormalize(uCameraPos-vWoodPos);
    float key = max(0.0,dot(n,uSunDir));
    float sky = 0.20 + 0.80*smoothstep(-0.95,0.82,n.y);
    vec3 col = wood*(vec3(0.32,0.38,0.41)*sky + sunColorLinear(uSunDir)*key);
    vec3 halfVector=safeNormalize(v+uSunDir);
    col+=sunColorLinear(uSunDir)*wet*0.15*pow(max(dot(halfVector,n),0.0),46.0);
    col=aerialPerspective(col,-v,length(uCameraPos-vWoodPos),uSunDir,0.0);
    fragColor=vec4(linearToSrgb(tonemapAgX(col*uExposure)),1.0);
}
