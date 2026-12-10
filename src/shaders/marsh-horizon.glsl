// Extend the photographed marsh past the editable square. Edge features cross the
// join in world space; the distant tidal flats and wooded bluffs are procedural.
vec2 outerMarshUV(vec2 xz) {
    vec2 uv = xz / uWorldSize + 0.5;
    float outside = max(max(abs(uv.x - 0.5), abs(uv.y - 0.5)) - 0.5, 0.0);
    float warp = smoothstep(0.0, 0.5, outside);
    vec2 meander = vec2(fbmMarsh2(uv * 1.24 + 8.3), fbmMarsh2(uv * 1.41 - 3.7)) - 0.5;
    uv += warp * (0.48 * meander + vec2(0.16 * sin(3.4 * uv.y + 1.3 * uv.x),
                                        0.14 * sin(3.2 * uv.x - 1.4 * uv.y)));
    return 1.0 - abs(mod(uv, 2.0) - 1.0);
}

// Rolling pasture gradually rises beyond the saltmarsh. Trace the same height
// field from every camera position so the silhouettes overlap and recede in 3D.
float hinterlandHeight(vec2 p) {
    float inland = length(p);
    float rise = smoothstep(570.0, 1450.0, inland);
    float farRise = smoothstep(1250.0, 3200.0, inland);
    float broad = valueNoise(p * 0.00092 + 17.3);
    float folds = valueNoise(p * 0.0029 - 3.1);
    float canopy = smoothstep(0.46, 0.70, valueNoise(p * 0.0095));
    vec2 ridgeUV = vec2(dot(p, vec2(0.00081, 0.00054)), dot(p, vec2(-0.00023, 0.00036)));
    float spurs = 1.0 - abs(2.0 * valueNoise(ridgeUV + folds * 0.48) - 1.0);
    float woodedEdge = canopy * (0.45 + 0.55 * valueNoise(p * 0.062));
    float coastalRise = smoothstep(650.0, 1070.0, inland) * (1.0 - smoothstep(1120.0, 1670.0, inland));
    float distantRise = smoothstep(2150.0, 3850.0, inland);
    return uTideLevel * uHeightScale + coastalRise * (8.0 + 19.0 * folds + 6.0 * woodedEdge)
           + rise * ((22.0 + 116.0 * farRise) * broad * broad + 27.0 * folds + 10.0 * woodedEdge)
           + (43.0 * farRise + 65.0 * distantRise) * spurs * spurs;
}

vec3 bluffs(vec3 sky, vec3 rd, vec3 sunDir) {
    vec2 dir = safeNormalize2(rd.xz);
    float slope = rd.y / max(length(rd.xz), 0.001);
    float halfPixel = 0.58 / max(uResolution.y, 1.0);
    float previous = 380.0;
    float t = previous;
    float clearance = 1.0;
    float bestAngle = 10.0;
    float bestDist = t;
    for (int i = 0; i < 29; ++i) {
        vec2 p = uCameraPos.xz + t * dir;
        clearance = (uCameraPos.y - hinterlandHeight(p)) / t + slope;
        if (clearance < bestAngle) { bestAngle = clearance; bestDist = t; }
        if (clearance <= 0.0) break;
        previous = t;
        t = t * 1.102 + 12.0;
    }
    if (bestAngle >= halfPixel) return sky;
    if (clearance <= 0.0) {
        for (int i = 0; i < 5; ++i) {
            float mid = 0.5 * (previous + t);
            float h = hinterlandHeight(uCameraPos.xz + mid * dir);
            if (uCameraPos.y + slope * mid > h) previous = mid;
            else t = mid;
        }
        bestDist = t;
    }

    vec2 p = uCameraPos.xz + dir * bestDist;
    float span = max(4.0, bestDist / uResolution.y * 1.8);
    float h = hinterlandHeight(p);
    vec3 normal = normalize(vec3(h - hinterlandHeight(p + vec2(span, 0.0)), span,
                                 h - hinterlandHeight(p + vec2(0.0, span))));
    float wood = smoothstep(0.45, 0.70, valueNoise(p * 0.0095));
    float pasture = valueNoise(p * 0.013) * 0.65 + valueNoise(p * 0.036) * 0.35;
    vec3 field = mix(vec3(0.10, 0.113, 0.057), vec3(0.20, 0.16, 0.083), pasture);
    vec3 woodland = mix(vec3(0.034, 0.054, 0.041), vec3(0.083, 0.097, 0.053), pasture);
    vec3 col = mix(field, woodland, wood) * (vec3(0.34, 0.41, 0.48)
             + sunColorLinear(sunDir) * max(0.0, dot(normal, sunDir)));
    col = aerialPerspective(col, rd, bestDist, sunDir, uTime);
    return mix(col, sky, smoothstep(0.0, halfPixel, bestAngle));
}

vec3 marshHorizon(vec3 sky, vec3 rd, vec3 sunDir) {
    if (rd.y > 0.12) return sky;
    if (rd.y >= -0.001) return bluffs(sky, rd, sunDir);

    float highWater = uTideLevel * uHeightScale;
    float distanceAlongRay = (uCameraPos.y - highWater) / -rd.y;
    // Refine the ray intersection at the edge where an oblique view can see
    // several metres of relief above the tide. Distant relief merges into haze.
    for (int i = 0; i < 3; ++i) {
        vec2 xz = uCameraPos.xz + rd.xz * distanceAlongRay;
        float elevation = sampleHeight16(uHeightTex, outerMarshUV(xz)) * uHeightScale;
        distanceAlongRay = max(1.0, (uCameraPos.y - max(highWater, elevation)) / -rd.y);
    }
    vec2 xz = uCameraPos.xz + rd.xz * distanceAlongRay;
    float dist = distance(uCameraPos.xz, xz);
    vec2 uv = outerMarshUV(xz);
    float lod = max(0.0, log2(max(1.0, distanceAlongRay * 2048.0 /
                      (max(1.0, uResolution.y) * uWorldSize))));
    vec3 ortho = srgbToLinear(textureLod(uAerialTex, uv, lod).rgb);
    float variation = valueNoise(xz * 0.014) + 0.44 * valueNoise(xz * 0.047);
    vec3 habitat = textureLod(uHabitatTex, uv, 0.0).rgb;
    vec3 hydro = textureLod(uHydroTex, uv, 0.0).rgb;
    vec3 silt = vec3(0.105, 0.087, 0.066);
    vec3 grass = vec3(0.22, 0.17, 0.068);
    vec3 cover = mix(silt, grass, max(habitat.r, habitat.g)) * (0.68 + variation * 0.52);
    vec3 dry = mix(ortho, cover, 0.27);
    dry *= mix(1.0, 0.60, hydro.g * (1.0 - 0.58 * habitat.r));
    float relief = sampleHeight16(uHeightTex, uv);
    float water = smoothstep(0.20, 0.78, hydro.b)
                * (1.0 - smoothstep(uTideLevel, uTideLevel + 0.025, relief));
    vec3 normal = computeTerrainNormal(uHeightTex, uv, uWorldSize, uHeightScale);
    vec3 irradiance = sunColorLinear(sunDir) * max(dot(normal, sunDir), 0.0)
                    + vec3(0.34, 0.40, 0.48) * mix(0.42, 1.0, habitat.b);
    vec3 reflected = physicalSky(reflect(rd, vec3(0, 1, 0)), sunDir, uTime, false);
    vec3 estuary = mix(vec3(0.035, 0.061, 0.056), reflected, 0.12 + 0.40 * pow(1.0 + rd.y, 5.0));
    vec3 land = aerialPerspective(mix(dry * irradiance, estuary, water), rd, dist, sunDir, uTime);
    float horizonBlend = smoothstep(575.0, 1220.0, dist);
    if (horizonBlend <= 0.0) return land;
    return mix(land, bluffs(sky, rd, sunDir), horizonBlend);
}
