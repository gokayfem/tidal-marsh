// ReedGeometry.js — 3-strata Spartina tussock clump geometry & asymmetric foreground/clustered placement

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 0x51a7c9e3;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x, y) {
  const rx = 0.8 * x - 0.6 * y;
  const ry = 0.6 * x + 0.8 * y;
  return (
    0.55 * valueNoise2D(x, y) +
    0.30 * valueNoise2D(rx * 2.07 + 13.7, ry * 2.07 + 5.3) +
    0.15 * valueNoise2D(x * 4.19 - 7.1, y * 4.19 + 19.4)
  );
}

/**
 * Build a grounded 3-strata Spartina cordgrass tussock clump:
 * - Stratum 1: 9 basal thatch & mud-stained shoots (3 segs, archAmount 0.85..1.45, partType=0.0)
 * - Stratum 2: 16 slender arching cordgrass blades (4 segs, archAmount 0.18..0.64, partType=0.0)
 * - Stratum 3: 2 upright culms (3 segs, partType=1.0) + 2 slender nodding 3D V-ribbed panicles (4 segs, partType=2.0)
 *
 * Interleaved strideFloats = 6:
 *   loc 0 aLocalPos   (vec3): [side (-1..1), heightFrac (0..1), partType (0|1|2)]
 *   loc 1 aBladeParam (vec3): [azimuthRad, archAmount, bladeSeed (0..1)]
 */
export function buildReedClumpMesh() {
  const strideFloats = 6;
  const verts = [];
  const indices = [];
  let vertCount = 0;

  const pushVertex = (side, heightFrac, partType, az, arch, seed) => {
    verts.push(side, heightFrac, partType, az, arch, seed);
    return vertCount++;
  };

  const pushRibbon = (segs, partType, az, arch, seed) => {
    const baseV = vertCount;
    for (let s = 0; s <= segs; s++) {
      const h = s / segs;
      pushVertex(-1.0, h, partType, az, arch, seed);
      pushVertex(1.0, h, partType, az, arch, seed);
    }
    for (let s = 0; s < segs; s++) {
      const i0 = baseV + s * 2;
      const i1 = i0 + 1;
      const i2 = i0 + 2;
      const i3 = i0 + 3;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  };

  const rng = mulberry32(0x2f6e2b1);
  const goldenAngle = 2.399963229728653;

  // Stratum 1: 9 basal thatch & mud-stained skirt shoots (splayed 50-80 deg outward, archAmount > 0.72)
  const basalCount = 9;
  for (let b = 0; b < basalCount; b++) {
    const az = (((b / basalCount) * Math.PI * 2 + (rng() - 0.5) * 0.42) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const arch = 0.85 + 0.60 * rng(); // signals isBasal in vertex shader (>0.72)
    const bladeSeed = (b + 0.25 + 0.5 * rng()) / basalCount;
    pushRibbon(3, 0.0, az, arch, bladeSeed);
  }

  // Stratum 2: 16 slender arching cordgrass blades (4 vertical segments each, varied S-curves)
  const bladeCount = 16;
  for (let b = 0; b < bladeCount; b++) {
    const az = ((b * goldenAngle + 0.5 + (rng() - 0.5) * 0.32) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const isInnerShoot = b < 5;
    const arch = isInnerShoot ? 0.18 + 0.14 * rng() : 0.30 + 0.34 * rng();
    const bladeSeed = (b + 0.2 + 0.6 * rng()) / bladeCount;
    pushRibbon(4, 0.0, az, arch, bladeSeed);
  }

  // Stratum 3: 2 upright culms (partType=1.0) + 2 slender nodding feathery plumes (partType=2.0)
  const stemCount = 2;
  const panicleSegs = 4;
  for (let k = 0; k < stemCount; k++) {
    const stemAz = ((k * Math.PI + 0.65 + (rng() - 0.5) * 0.55) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const stemArch = 0.07 + 0.11 * rng();
    const stemSeed = 0.18 + k * 0.48 + 0.16 * rng();

    pushRibbon(3, 1.0, stemAz, stemArch, stemSeed);

    const panBaseV = vertCount;
    for (let s = 0; s <= panicleSegs; s++) {
      const h = s / panicleSegs;
      pushVertex(-1.0, h, 2.0, stemAz, stemArch, stemSeed);
      pushVertex(0.0, h, 2.0, stemAz, stemArch, stemSeed);
      pushVertex(1.0, h, 2.0, stemAz, stemArch, stemSeed);
    }
    for (let s = 0; s < panicleSegs; s++) {
      const l0 = panBaseV + s * 3;
      const c0 = l0 + 1;
      const r0 = l0 + 2;
      const l1 = l0 + 3;
      const c1 = l0 + 4;
      const r1 = l0 + 5;
      indices.push(l0, l1, c0, c0, l1, c1);
      indices.push(c0, c1, r0, r0, c1, r1);
    }
  }

  return {
    vertexData: new Float32Array(verts),
    indices: new Uint16Array(indices),
    strideFloats,
  };
}

function normalizeUV(uv, fallback) {
  if (!uv) return fallback;
  if (Array.isArray(uv) && uv.length >= 2) return [uv[0], uv[1]];
  if (typeof uv.u === 'number' && typeof uv.v === 'number') return [uv.u, uv.v];
  return fallback;
}

/**
 * Generate organic 2-level clustered reed tussock stands + asymmetric muddy-lip framing:
 * - Dense overlapping rooted tussocks along hero & reed framing shoulders (2.2..14m ahead)
 * - Open creek-lip & water corridor with sparse low shoreline sedge/wrack micro-tufts (baseScale < 0.50)
 * - >= 2.2m clearance around camera eyes
 *
 * Returns { instanceData: Float32Array, count: number } with 4 floats per instance:
 *   [u, v, seed, baseScale]
 */
export function generateReedInstances(hydro, targetCount = 34000) {
  const N = hydro.N;
  const worldSizeM = hydro.meta?.worldSizeM ?? 450;
  const rng = mulberry32(0x51a7c9e3);

  const forkUV = normalizeUV(hydro.meta?.creekForkUV, [0.44, 0.50]);
  const heroEyeUV = [0.398, 0.556];
  const reedEyeUV = [0.364, 0.486];
  const metaReedUV = normalizeUV(hydro.meta?.reedViewTargetUV, [0.32, 0.48]);

  const keepoutMeters = 2.25;
  const keepoutUV = keepoutMeters / worldSizeM;
  const keepouts = [heroEyeUV, reedEyeUV, metaReedUV];
  if (Array.isArray(hydro.meta?.cameraKeepouts)) {
    for (const k of hydro.meta.cameraKeepouts) {
      keepouts.push(normalizeUV(k, reedEyeUV));
    }
  }

  const isNearKeepout = (u, v) => {
    for (let i = 0; i < keepouts.length; i++) {
      if (Math.hypot(u - keepouts[i][0], v - keepouts[i][1]) < keepoutUV) return true;
    }
    return false;
  };

  // Keep the immediate creek-lip corridor in front-right of hero eye open for mud/water visibility
  const inHeroOpenCreekLip = (u, v) => {
    if (u > 0.402 && u < 0.432 && v > 0.485 && v < 0.562) return true;
    return false;
  };

  const sampleGrid = (arr, u, v) => {
    const ix = Math.max(0, Math.min(N - 1, Math.round(u * (N - 1))));
    const iy = Math.max(0, Math.min(N - 1, Math.round(v * (N - 1))));
    return arr[iy * N + ix];
  };

  // Precompute creek-bank proximity via 8-direction ring checks at 3px and 7px
  const bankProx = new Float32Array(N * N);
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707],
  ];

  const standIndices = [];
  const standWeights = [];
  const bankBenchIndices = [];
  const mudEdgeIndices = [];

  for (let y = 2; y < N - 2; y++) {
    const v = y / (N - 1);
    const row = y * N;
    for (let x = 2; x < N - 2; x++) {
      const idx = row + x;
      const rm = hydro.reedMask[idx];
      const wm = hydro.waterMask[idx];
      const lm = hydro.leveeMask[idx];
      const h = hydro.height[idx];
      if (wm > 0.22 || lm > 0.74) continue;

      let nearWaterHits = 0;
      for (let d = 0; d < 8; d++) {
        const dx3 = Math.max(0, Math.min(N - 1, Math.round(x + dirs[d][0] * 3)));
        const dy3 = Math.max(0, Math.min(N - 1, Math.round(y + dirs[d][1] * 3)));
        const idx3 = dy3 * N + dx3;
        if (hydro.waterMask[idx3] > 0.35 || hydro.height[idx3] < 0.25) nearWaterHits += 1.0;

        const dx7 = Math.max(0, Math.min(N - 1, Math.round(x + dirs[d][0] * 7)));
        const dy7 = Math.max(0, Math.min(N - 1, Math.round(y + dirs[d][1] * 7)));
        const idx7 = dy7 * N + dx7;
        if (hydro.waterMask[idx7] > 0.35 || hydro.height[idx7] < 0.25) nearWaterHits += 0.5;
      }

      const prox = Math.min(1, nearWaterHits / 5.5);
      bankProx[idx] = prox;

      // Low mud-edge shoreline sprigs (between water and dense upper reed bench)
      if (prox > 0.45 && rm >= 0.05 && rm <= 0.54 && h >= 0.209 && h <= 0.41) {
        mudEdgeIndices.push(idx);
      }

      if (rm < 0.28) continue;

      const u = x / (N - 1);
      const pMacro = fbm2D(u * 17.5 + 3.1, v * 17.5 + 7.4);
      const pMeso = fbm2D(u * 54.0 + 11.7, v * 54.0 + 2.3);
      const patch = 0.64 * pMacro + 0.36 * pMeso;

      const threshold = 0.50 - 0.19 * prox;
      if (patch < threshold) continue;

      const patchStrength = Math.min(1, (patch - threshold) / 0.24);
      const forkDist = Math.hypot(u - forkUV[0], v - forkUV[1]);
      const forkBoost = forkDist < 0.24 ? 1.0 + 1.4 * (1.0 - forkDist / 0.24) : 1.0;
      const leveeTaper = 1.0 - Math.max(0, (lm - 0.35) / 0.40) * 0.72;
      const w = (0.30 + 1.75 * prox + 0.85 * rm) * (0.35 + 0.65 * patchStrength) * forkBoost * leveeTaper;

      if (w > 0.08) {
        standIndices.push(idx);
        standWeights.push(w);
        if (prox > 0.35 && forkDist < 0.28) {
          bankBenchIndices.push(idx);
        }
      }
    }
  }

  if (standIndices.length < 150) {
    for (let y = 2; y < N - 2; y++) {
      const row = y * N;
      for (let x = 2; x < N - 2; x++) {
        const idx = row + x;
        if (hydro.reedMask[idx] > 0.16 && hydro.waterMask[idx] < 0.32) {
          standIndices.push(idx);
          standWeights.push(1.0);
        }
      }
    }
  }

  if (standIndices.length === 0) {
    return { instanceData: new Float32Array(0), count: 0 };
  }

  const cdf = new Float64Array(standWeights.length);
  let totalW = 0;
  for (let i = 0; i < standWeights.length; i++) {
    totalW += standWeights[i];
    cdf[i] = totalW;
  }

  const pickStandIndex = () => {
    const r = rng() * totalW;
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    return standIndices[lo];
  };

  const instances = [];
  const pushClump = (u, v, scaleBias = 1.0, forceMicro = false) => {
    if (u < 0.003 || u > 0.997 || v < 0.003 || v > 0.997) return false;
    if (isNearKeepout(u, v)) return false;
    if (!forceMicro && inHeroOpenCreekLip(u, v)) return false;

    const wm = sampleGrid(hydro.waterMask, u, v);
    const rm = sampleGrid(hydro.reedMask, u, v);
    const lm = sampleGrid(hydro.leveeMask, u, v);
    const minRm = forceMicro ? 0.05 : 0.24;
    if (wm > 0.24 || rm < minRm || lm > 0.78) return false;

    const seed = rng();
    let baseScale;
    if (forceMicro) {
      // < 0.50 signals low shoreline sedge/wrack micro-tuft in vertex shader
      baseScale = 0.28 + 0.17 * rng();
    } else {
      const prox = sampleGrid(bankProx, u, v);
      const heightVariation = 0.72 + 0.42 * rng();
      const envMod = (0.82 + 0.24 * prox) * (1.0 - Math.max(0, lm - 0.4) * 0.35);
      baseScale = Math.max(0.56, Math.min(1.22, heightVariation * envMod * scaleBias));
    }

    instances.push(u, v, seed, baseScale);
    return true;
  };

  // 1. Dense asymmetric foreground framing shoulders for Hero (`Bank Bend`) & Reed (`Reed Eye`)
  // Hero Bank Bend shoulder: u in [0.372, 0.402], v in [0.515, 0.556] (2.2..14m ahead-left, creek lip open!)
  const heroShoulderCandidates = [];
  for (let y = Math.floor(0.514 * (N - 1)); y <= Math.ceil(0.556 * (N - 1)); y++) {
    for (let x = Math.floor(0.372 * (N - 1)); x <= Math.ceil(0.401 * (N - 1)); x++) {
      const u = x / (N - 1);
      const v = y / (N - 1);
      if (isNearKeepout(u, v)) continue;
      // Keep the immediate right-hand sightline toward creek open
      const dx = u - heroEyeUV[0];
      const dy = v - heroEyeUV[1];
      const lookProj = dx * 0.308 + dy * -0.951;
      const sideProj = dx * 0.951 + dy * 0.308; // >0 is right toward creek, <0 is left bank shoulder
      if (lookProj > -0.002 && sideProj < 0.003) {
        const idx = y * N + x;
        if (hydro.reedMask[idx] > 0.28 && hydro.waterMask[idx] < 0.20) {
          heroShoulderCandidates.push([u, v]);
        }
      }
    }
  }

  for (let s = 0; s < 160 && heroShoulderCandidates.length > 0; s++) {
    const [su, sv] = heroShoulderCandidates[Math.floor(rng() * heroShoulderCandidates.length)];
    const clumps = 5 + Math.floor(rng() * 4);
    const radM = 0.22 + 0.48 * rng();
    for (let c = 0; c < clumps; c++) {
      const ang = rng() * Math.PI * 2;
      const rM = radM * Math.sqrt(rng());
      pushClump(su + (Math.cos(ang) * rM) / worldSizeM, sv + (Math.sin(ang) * rM) / worldSizeM, 0.96);
    }
  }

  // Reed Eye framing shoulders: NW bank u in [0.345, 0.374], v in [0.455, 0.485] and S bank u in [0.368, 0.396], v in [0.495, 0.530]
  const reedShoulderCandidates = [];
  const reedBoxes = [
    [0.345, 0.374, 0.455, 0.485],
    [0.368, 0.396, 0.495, 0.530],
  ];
  for (const [u0, u1, v0, v1] of reedBoxes) {
    for (let y = Math.floor(v0 * (N - 1)); y <= Math.ceil(v1 * (N - 1)); y++) {
      for (let x = Math.floor(u0 * (N - 1)); x <= Math.ceil(u1 * (N - 1)); x++) {
        const u = x / (N - 1);
        const v = y / (N - 1);
        if (isNearKeepout(u, v)) continue;
        const idx = y * N + x;
        if (hydro.reedMask[idx] > 0.28 && hydro.waterMask[idx] < 0.20) {
          reedShoulderCandidates.push([u, v]);
        }
      }
    }
  }

  for (let s = 0; s < 150 && reedShoulderCandidates.length > 0; s++) {
    const [su, sv] = reedShoulderCandidates[Math.floor(rng() * reedShoulderCandidates.length)];
    const clumps = 5 + Math.floor(rng() * 4);
    const radM = 0.22 + 0.52 * rng();
    for (let c = 0; c < clumps; c++) {
      const ang = rng() * Math.PI * 2;
      const rM = radM * Math.sqrt(rng());
      pushClump(su + (Math.cos(ang) * rM) / worldSizeM, sv + (Math.sin(ang) * rM) / worldSizeM, 0.95);
    }
  }

  // 2. Sparse low shoreline sedge & wrack micro-tufts along open muddy creek edges
  const microTarget = Math.min(2700, mudEdgeIndices.length * 3);
  for (let m = 0; m < microTarget && mudEdgeIndices.length > 0; m++) {
    const idx = mudEdgeIndices[Math.floor(rng() * mudEdgeIndices.length)];
    const gx = idx % N;
    const gy = (idx / N) | 0;
    const u = (gx + rng()) / (N - 1);
    const v = (gy + rng()) / (N - 1);
    pushClump(u, v, 0.4, true);
  }

  // 3. Main 2-level clustered tussock stands across marsh benches & creek bends
  const maxClumps = Math.max(29000, Math.min(40000, targetCount));
  let guard = 0;
  while (instances.length / 4 < maxClumps && guard < maxClumps * 3) {
    guard++;
    const useBankPool = bankBenchIndices.length > 40 && rng() < 0.24;
    const cIdx = useBankPool
      ? bankBenchIndices[Math.floor(rng() * bankBenchIndices.length)]
      : pickStandIndex();

    const gx = cIdx % N;
    const gy = (cIdx / N) | 0;
    const su = (gx + 0.15 + 0.7 * rng()) / (N - 1);
    const sv = (gy + 0.15 + 0.7 * rng()) / (N - 1);

    const clumpsInStand = 4 + Math.floor(rng() * 5); // 4..8 tight overlapping clumps per tussock stand
    const standRadiusM = 0.30 + 0.72 * rng();
    const standScaleBias = 0.86 + 0.24 * rng();

    for (let c = 0; c < clumpsInStand && instances.length / 4 < maxClumps; c++) {
      const ang = rng() * Math.PI * 2;
      const rM = standRadiusM * Math.sqrt(rng());
      const cu = su + (Math.cos(ang) * rM) / worldSizeM;
      const cv = sv + (Math.sin(ang) * rM) / worldSizeM;
      pushClump(cu, cv, standScaleBias, false);
    }
  }

  return {
    instanceData: new Float32Array(instances),
    count: instances.length / 4,
  };
}
