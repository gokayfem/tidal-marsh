// Stranded limbs follow the high-water contour. The same site anchors the low camera.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function strandSite(hydro, v, side) {
  const n = hydro.N;
  const row = Math.round(v * (n - 1)) * n;
  let longest = 0,
    start = 0,
    best = 0,
    length = 0;
  for (let x = Math.floor(n * 0.16); x < Math.ceil(n * 0.68); x++) {
    if (hydro.waterMask[row + x] > 0.5) {
      if (length++ === 0) start = x;
      if (length > longest) {
        longest = length;
        best = start;
      }
    } else length = 0;
  }
  if (!longest) return null;
  const center = best + Math.floor(longest * 0.5);
  const strandHeight = 0.245;
  let x = center;
  while (x > 2 && x < n - 3 && hydro.height[row + x] < strandHeight) x += side;
  const u = x / (n - 1);
  const d = 3 / (n - 1);
  let gx = hydro.sampleHeight(u + d, v) - hydro.sampleHeight(u - d, v);
  let gz = hydro.sampleHeight(u, v + d) - hydro.sampleHeight(u, v - d);
  const len = Math.hypot(gx, gz);
  if (len > 0.002) {
    gx /= len;
    gz /= len;
  } else {
    gx = side;
    gz = 0;
  }
  return { u, v, gx, gz };
}

export function wrackView(hydro) {
  const site = strandSite(hydro, 0.56, 1);
  if (!site) return null;
  const { u, v, gx, gz } = site,
    size = hydro.meta.worldSizeM,
    hs = hydro.meta.heightScaleM;
  const x = (u - 0.5) * size,
    z = (v - 0.5) * size;
  const eX = x + gx * 1.2 + gz * 4.5,
    eZ = z + gz * 1.2 - gx * 4.5;
  const bed = hydro.sampleHeight(u, v) * hs;
  const eyeY = Math.max(bed + 0.8, hydro.sampleHeight(eX / size + 0.5, eZ / size + 0.5) * hs + 1.20);
  const target = [x - gx * 1.2 - gz * 0.35, bed + 0.19, z - gz * 1.2 + gx * 0.35];
  const dx = eX - target[0],
    dy = eyeY - target[1],
    dz = eZ - target[2],
    distance = Math.hypot(dx, dy, dz);
  return { target, distance, yaw: Math.atan2(dx, dz), pitch: Math.asin(dy / distance), fovDeg: 53 };
}

function randomSeries(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function createShorelineWood(gl, hydro) {
  const size = hydro.meta.worldSizeM,
    scale = hydro.meta.heightScaleM,
    vertices = [],
    indices = [];
  const terrain = (x, z) => hydro.sampleHeight(x / size + 0.5, z / size + 0.5) * scale;

  // Swept branches use a continuous angular coordinate across each seam for
  // longitudinal grain. The end cap has its own normal and ring coordinates.
  function limb(points, sides, anchor, seed) {
    const rings = [];
    let along = 0;
    for (let k = 0; k < points.length; k++) {
      const [x, y, z, r] = points[k],
        prev = points[Math.max(0, k - 1)],
        next = points[Math.min(points.length - 1, k + 1)];
      const dx = next[0] - prev[0],
        dy = next[1] - prev[1],
        dz = next[2] - prev[2];
      const ell = Math.max(1e-6, Math.hypot(dx, dy, dz)),
        flat = Math.max(1e-6, Math.hypot(dx, dz));
      const nx = -dz / flat,
        nz = dx / flat,
        tx = (dy / ell) * nz,
        ty = -flat / ell,
        tz = (-dy / ell) * nx;
      if (k) along += Math.hypot(x - prev[0], y - prev[1], z - prev[2]);
      const offset = vertices.length / 14;
      rings.push(offset);
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a);
        const rx = nx * c + tx * s,
          ry = ty * s,
          rz = nz * c + tz * s;
        const rr =
          r *
          (1 + 0.075 * Math.sin(3 * a + seed + along * 0.6) + 0.052 * Math.sin(7 * a + 0.33 * seed));
        // Weathered ends tear at different depths around the grain.
        const end = k === 0 ? -1 : k === points.length - 1 ? 1 : 0;
        const tear = end * r * (0.54 * Math.sin(3 * a + seed) + 0.26 * Math.sin(6 * a - seed));
        vertices.push(
          x + rr * rx + tear * dx / ell,
          y + rr * ry + tear * dy / ell,
          z + rr * rz + tear * dz / ell,
          rx,
          ry,
          rz,
          along,
          a,
          r,
          seed,
          0,
          ...anchor,
        );
        if (k && j) {
          const a0 = offset + j - 1,
            b0 = offset + j,
            c0 = rings[k - 1] + j - 1,
            d0 = rings[k - 1] + j;
          indices.push(a0, c0, d0, a0, d0, b0);
        }
      }
      if (k === 0 || k === points.length - 1) {
        const sign = k === 0 ? -1 : 1;
        const cap = vertices.length / 14;
        for (let j = 0; j <= sides; j++) {
          const idx = (offset + j) * 14;
          vertices.push(
            vertices[idx],
            vertices[idx + 1],
            vertices[idx + 2],
            (sign * dx) / ell,
            (sign * dy) / ell,
            (sign * dz) / ell,
            along,
            (2 * Math.PI * j) / sides,
            r,
            seed,
            1,
            ...anchor,
          );
        }
        const center = vertices.length / 14;
        vertices.push(
          x,
          y,
          z,
          (sign * dx) / ell,
          (sign * dy) / ell,
          (sign * dz) / ell,
          along,
          0,
          0,
          seed,
          1,
          ...anchor,
        );
        for (let j = 0; j < sides; j++) indices.push(center, cap + j, cap + j + 1);
      }
    }
  }

  function addLog(site, len, r, seed, roots) {
    const rand = randomSeries(seed);
    const phase = rand() * 6.28,
      yaw = (rand() - 0.5) * 0.52;
    const bx = site.gz * Math.cos(yaw) + site.gx * Math.sin(yaw),
      bz = -site.gx * Math.cos(yaw) + site.gz * Math.sin(yaw);
    const x = (site.u - 0.5) * size,
      z = (site.v - 0.5) * size,
      anchor = [site.u, site.v, hydro.sampleHeight(site.u, site.v)];
    const endA = terrain(x - bx * len * 0.5, z - bz * len * 0.5),
      endB = terrain(x + bx * len * 0.5, z + bz * len * 0.5);
    const path = [];
    for (let i = 0; i < 8; i++) {
      const t = i / 7,
        d = (t - 0.5) * len,
        curve = Math.sin(t * 3.8 + phase) * r * 1.3;
      const px = x + bx * d - bz * curve,
        pz = z + bz * d + bx * curve;
      const rad = r * (1.13 - 0.7 * t) * (1 + 0.09 * Math.sin(t * 8 + phase));
      const py =
        Math.max(terrain(px, pz) - rad * 0.5,
          Math.min(terrain(px, pz) + rad * 0.21, endA * (1 - t) + endB * t)) +
        rad * (0.55 + 0.27 * Math.sin(t * Math.PI));
      path.push([px, py, pz, rad]);
    }
    limb(path, 14, anchor, seed % 93);
    for (let j = 0; j < (roots ? 9 : 4); j++) {
      const root = roots && j < 5,
        k = root ? 0 : 1 + Math.floor(rand() * 5);
      const [px, py, pz, pr] = path[k],
        a = (root ? Math.atan2(-bz, -bx) : Math.atan2(bz, bx)) + (rand() - 0.5) * (root ? 2.3 : 3.1);
      const reach = len * (root ? 0.12 + 0.15 * rand() : 0.1 + 0.16 * rand()),
        lift = r * (0.3 + rand() * 2.5);
      const tx = Math.cos(a),
        tz = Math.sin(a),
        bend = (rand() - 0.5) * reach * 0.65;
      const taper = root ? 0.46 : 0.31;
      const branch = [
        [px, py, pz, pr * taper],
        [px + tx * reach * 0.29, py + lift * 0.65, pz + tz * reach * 0.29, pr * taper * 0.75],
        [
          px + tx * reach * 0.67 - tz * bend * 0.5,
          py + lift,
          pz + tz * reach * 0.67 + tx * bend * 0.5,
          pr * taper * 0.43,
        ],
        [
          px + tx * reach - tz * bend,
          py + lift * (root ? 0.2 : 1.24),
          pz + tz * reach + tx * bend,
          pr * taper * (root ? 0.1 : 0.23),
        ],
      ];
      limb(branch, 8, anchor, (seed % 93) + 0.27 * j);
    }
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const seed = 4211 + k * 173 + (side > 0 ? 937 : 0),
        rand = randomSeries(seed);
      const v = clamp(0.31 + k * 0.067 + (rand() - 0.5) * 0.039, 0.1, 0.94),
        site = strandSite(hydro, v, side);
      if (site) addLog(site, 1.2 + rand() * 2.2, 0.042 + rand() * 0.089, seed, k % 3 === 0);
    }
  }
  const featured = strandSite(hydro, 0.56, 1);
  if (featured) addLog(featured, 4.2, 0.168, 1053, true);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  for (const [location, count, offset] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 4, 6],
    [3, 1, 10],
    [4, 3, 11],
  ]) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, count, gl.FLOAT, false, 56, offset * 4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, indexCount: indices.length };
}
