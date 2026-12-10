// Broken grass culms, shell fragments and burrows have a directional edge and
// a contact shadow. Coordinates stay attached to the terrain as the tide moves.
uniform sampler2D uStrandTex;

vec3 strandedMaterial(vec3 substrate, vec2 p, float footprint, vec2 dpdx, vec2 dpdy, float vegetation,
                      float wetness, float elevation, float slope, vec2 sunXZ) {
    float lod = 1.0 - smoothstep(0.03, 0.22, footprint);
    if (lod <= 0.0) return substrate;
    float sward = clamp(max(vegetation, smoothstep(0.28, 0.45, elevation)), 0.0, 1.0);
    float mat = valueNoise(p * 0.96 + vec2(33.1, 1.0));
    float pockets = valueNoise(p * 3.1 + 7.4);
    // One square metre of bank material supplies details below the ortho map's
    // resolution. Switch between rotated samples in irregular overlapping patches.
    vec2 uv = p * 0.82;
    vec3 a = textureGrad(uStrandTex,uv,dpdx*0.82,dpdy*0.82).rgb;
    vec3 b = textureGrad(uStrandTex,OCTAVE_ROT*uv*0.83+0.37,
                         OCTAVE_ROT*dpdx*0.681,OCTAVE_ROT*dpdy*0.681).rgb;
    vec3 cover = srgbToLinear(mix(a,b,smoothstep(0.37,0.65,mat)));
    float relief = dot(cover,vec3(0.213,0.715,0.072));
    float exposed = smoothstep(0.12,0.26,elevation) * (1.0-smoothstep(0.4,0.79,slope));
    vec3 tinted = substrate * clamp(pow(max(0.018,relief)/0.12,0.74),0.22,3.0);
    vec3 color = mix(tinted,cover,0.48 * exposed + 0.14) * (0.92 + 0.12 * pockets);
    float angle = (mat - 0.5) * 2.3 + 0.33;
    vec2 flow = vec2(cos(angle), sin(angle));
    vec2 across = vec2(-flow.y, flow.x);
    // Each grid layer has a fixed world-space rotation. The current direction
    // changes individual stems without stretching cells around patch boundaries.
    for (int layer = 0; layer < 3; ++layer) {
        float scale = 2.9 + 2.0 * float(layer);
        vec2 grid = (OCTAVE_ROT * p + vec2(17.31, 3.79) * float(layer)) * scale;
        vec2 id = floor(grid);
        vec3 seed = hash33(vec3(id, 11.0 + float(layer)));
        vec2 local = (fract(grid) - (0.28 + 0.44 * seed.xy)) / scale;
        local = transpose(OCTAVE_ROT) * local;
        float jitter = (seed.z - 0.5) * (1.8 + mat);
        vec2 axis = flow * cos(jitter) + across * sin(jitter);
        vec2 side = vec2(-axis.y, axis.x);
        float lengthHalf = (0.14 + seed.x * 0.23) / scale;
        float t = dot(local, axis) / lengthHalf;
        float arc = 0.009 * (seed.y - 0.5) * (1.0 - min(t*t, 1.0));
        float crossStem = dot(local, side) - arc;
        float width = (0.003 + 0.004 * seed.y) * (0.7 + 0.3 * (1.0 - min(t*t,1.0)));
        float aa = max(0.0012, footprint * 0.58);
        float tip = 1.0 - smoothstep(0.87, 1.0, abs(t));
        float shadow = (1.0 - smoothstep(width, width + aa + 0.006, abs(crossStem + 0.008*dot(sunXZ,side)))) * tip;
        float lo = mix(0.72, 0.20, sward) - 0.18 * mat;
        float density = smoothstep(lo, lo + 0.20, seed.y);
        float stem = (1.0 - smoothstep(max(0.0, width-aa), width+aa, abs(crossStem))) * tip * density * 0.37;
        vec3 straw = mix(vec3(0.125,0.082,0.041), vec3(0.39,0.31,0.16), seed.x);
        straw *= (1.0 - wetness * 0.42) * (0.83 + 0.23 * smoothstep(-width,width,crossStem));
        color = mix(color * (1.0 - density * shadow * 0.30), straw, stem);
    }
    // Small dark burrow mouths and curved, off-white bivalve chips on bare mud.
    vec2 cell = p * 3.7 + vec2(6.1, 11.3);
    vec3 seed = hash33(vec3(floor(cell), 47.0));
    vec2 d = (fract(cell) - (0.20 + 0.60 * seed.xy)) / 3.7;
    float bearing = seed.z * TAU;
    d = mat2(cos(bearing),sin(bearing),-sin(bearing),cos(bearing)) * d;
    float radius = length(d * vec2(0.86,1.3));
    float aa = max(footprint*0.64,0.001);
    float size = 0.009 + 0.017 * seed.x;
    float disc = 1.0 - smoothstep(size-aa, size+aa, radius);
    float openMud = (1.0 - 0.80*sward) * (1.0 - smoothstep(0.35,0.76,slope));
    if (seed.z > 0.69) {
        float crescent = smoothstep(size*0.62-aa,size*0.86+aa,length((d-vec2(0.004,0.008))*vec2(1.0,1.35)));
        color = mix(color, vec3(0.36,0.31,0.23) * (0.62+0.38*seed.x), disc*crescent*openMud*0.72);
    } else if (seed.z < 0.17) {
        color *= 1.0 - disc * openMud * 0.74;
    }
    return mix(substrate,color,lod);
}
