// Shared runtime terrain & hydrology engine for the tidal-marsh project.
// Works in both WebGL2 browser runtime (static async load) and Node.js unit tests.

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash2d(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2d(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
}

function organicNoise(u, v) {
  return (
    valueNoise2d(u * 24 + 2.3, v * 24 + 5.1) * 0.58 +
    valueNoise2d(u * 56 + 11.7, v * 56 + 8.4) * 0.28 +
    valueNoise2d(u * 112 + 4.9, v * 112 + 19.3) * 0.14
  );
}

function normalizeUV(uv, fallback) {
  if (!uv) return fallback;
  if (Array.isArray(uv)) return [uv[0], uv[1]];
  if (typeof uv.u === 'number' && typeof uv.v === 'number') return [uv.u, uv.v];
  return fallback;
}

async function loadImageRGBA(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  const blob = await res.blob();

  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const w = bmp.width;
    const h = bmp.height;
    let ctx;
    if (typeof OffscreenCanvas !== 'undefined') {
      const canvas = new OffscreenCanvas(w, h);
      ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0);
    } else {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0);
    }
    bmp.close();
    return { width: w, height: h, data: ctx.getImageData(0, 0, w, h).data };
  }

  const objUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = (e) => reject(e);
      el.src = objUrl;
    });
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    return { width: w, height: h, data: ctx.getImageData(0, 0, w, h).data };
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

export class TerrainHydrology {
  /**
   * @param {object} opts
   * @param {object} opts.meta
   * @param {Float32Array} opts.height       normalized 0..1 base heights (N*N)
   * @param {Float32Array} opts.waterMask    0..1 water mask (N*N)
   * @param {Float32Array} [opts.wear]       0..1 hydraulic wear (N*N)
   * @param {Float32Array} [opts.deposit]    0..1 deposit/mud (N*N)
   * @param {Float32Array} [opts.flow]       0..1 flow accumulation (N*N)
   * @param {Float32Array} [opts.reedMask]   0..1 reed habitat (N*N)
   * @param {Float32Array} [opts.leveeMask]  0..1 levee habitat (N*N)
   * @param {Float32Array} [opts.ao]         0..1 ambient occlusion (N*N)
   */
  constructor(opts) {
    const meta = opts.meta || {};
    this.meta = meta;
    this.N = meta.N || Math.round(Math.sqrt(opts.height.length));
    const count = this.N * this.N;

    this.baseHeight = Float32Array.from(opts.height);
    this.height = Float32Array.from(opts.height);
    this.waterMask = opts.waterMask ? Float32Array.from(opts.waterMask) : new Float32Array(count);
    this.wear = opts.wear ? Float32Array.from(opts.wear) : new Float32Array(count);
    this.deposit = opts.deposit ? Float32Array.from(opts.deposit) : new Float32Array(count);
    this.flow = opts.flow ? Float32Array.from(opts.flow) : new Float32Array(count);
    this.reedMask = opts.reedMask ? Float32Array.from(opts.reedMask) : new Float32Array(count);
    this.leveeMask = opts.leveeMask ? Float32Array.from(opts.leveeMask) : new Float32Array(count);
    this.ao = opts.ao ? Float32Array.from(opts.ao) : new Float32Array(count).fill(1);

    this.cutMask = new Float32Array(count);
    this.floodDepth = new Float32Array(count);
    this.connectedWater = new Float32Array(count);
    this.swashReach = new Uint8Array(count);
    this.floodRevision = 0;
    this.wetness = new Float32Array(count);
    this._capillaryTarget = new Float32Array(count);

    // Preallocated scratch buffers for zero-GC BFS
    this._queue = new Int32Array(count);
    this._visited = new Uint8Array(count);
    this._capQueue = new Int32Array(count);
    this._capDist = new Uint8Array(count);

    this._lastTide = meta.recommendedLowTide ?? 0.16;
    this._floodDirty = true;
    this._cutApplied = false;

    this.reset(this._lastTide);
  }

  /**
   * Load baked terrain assets from `baseUrl` (default './assets').
   * All packed PNGs use A=255 so 2D canvas readback is 100% lossless.
   */
  static async load(baseUrl = './assets') {
    const base = baseUrl.replace(/\/+$/, '');
    const metaRes = await fetch(`${base}/terrain-meta.json`);
    if (!metaRes.ok) {
      throw new Error(`Failed to fetch ${base}/terrain-meta.json: ${metaRes.status}`);
    }
    const meta = await metaRes.json();

    const [hwImg, derivedImg, habImg] = await Promise.all([
      loadImageRGBA(`${base}/height_water.png`),
      loadImageRGBA(`${base}/derived_maps.png`),
      loadImageRGBA(`${base}/habitat_ao.png`),
    ]);

    const N = meta.N || hwImg.width;
    const count = N * N;
    const height = new Float32Array(count);
    const waterMask = new Float32Array(count);
    const wear = new Float32Array(count);
    const deposit = new Float32Array(count);
    const flow = new Float32Array(count);
    const reedMask = new Float32Array(count);
    const leveeMask = new Float32Array(count);
    const ao = new Float32Array(count);

    const hw = hwImg.data;
    const dr = derivedImg.data;
    const hb = habImg.data;

    for (let i = 0; i < count; i++) {
      const o = i * 4;
      const u16 = (hw[o] << 8) | hw[o + 1];
      height[i] = u16 / 65535;
      waterMask[i] = hw[o + 2] / 255;

      wear[i] = dr[o] / 255;
      deposit[i] = dr[o + 1] / 255;
      flow[i] = dr[o + 2] / 255;

      reedMask[i] = hb[o] / 255;
      leveeMask[i] = hb[o + 1] / 255;
      ao[i] = hb[o + 2] / 255;
    }

    return new TerrainHydrology({
      meta,
      height,
      waterMask,
      wear,
      deposit,
      flow,
      reedMask,
      leveeMask,
      ao,
    });
  }

  /**
   * 4-neighbor BFS from South tidal mouth seed cells (y >= N-3 where height <= tideLevel
   * and within mouth span). Only cells reachable via connected height <= tideLevel flood.
   */
  updateFlood(tideLevel) {
    const N = this.N;
    const count = N * N;
    const h = this.height;
    const visited = this._visited;
    const queue = this._queue;
    visited.fill(0);

    const [mouthU] = normalizeUV(this.meta.tidalMouthUV, [0.38, 1.0]);
    const halfSpan = this.meta.tidalMouthHalfSpanU ?? 0.12;
    const xMin = Math.max(0, Math.floor((mouthU - halfSpan) * (N - 1)));
    const xMax = Math.min(N - 1, Math.ceil((mouthU + halfSpan) * (N - 1)));
    const yStart = Math.max(0, N - 3);

    let head = 0;
    let tail = 0;

    for (let y = yStart; y < N; y++) {
      const row = y * N;
      for (let x = xMin; x <= xMax; x++) {
        const idx = row + x;
        if (!visited[idx] && h[idx] <= tideLevel) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      }
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % N;
      const y = (idx / N) | 0;

      if (x > 0) {
        const nIdx = idx - 1;
        if (!visited[nIdx] && h[nIdx] <= tideLevel) {
          visited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
      if (x < N - 1) {
        const nIdx = idx + 1;
        if (!visited[nIdx] && h[nIdx] <= tideLevel) {
          visited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
      if (y > 0) {
        const nIdx = idx - N;
        if (!visited[nIdx] && h[nIdx] <= tideLevel) {
          visited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
      if (y < N - 1) {
        const nIdx = idx + N;
        if (!visited[nIdx] && h[nIdx] <= tideLevel) {
          visited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }

    const floodDepth = this.floodDepth;
    const connectedWater = this.connectedWater;
    for (let i = 0; i < count; i++) {
      if (visited[i]) {
        connectedWater[i] = 1;
        floodDepth[i] = Math.max(0, tideLevel - h[i]);
      } else {
        connectedWater[i] = 0;
        floodDepth[i] = 0;
      }
    }

    this._computeCapillaryTarget(tideLevel, tail);
    this._updateSwashReach(tideLevel, tail);
    this.floodRevision++;
    this._lastTide = tideLevel;
    this._floodDirty = false;
  }

  _computeCapillaryTarget(tideLevel, seedCount) {
    const N = this.N;
    const count = N * N;
    const capTarget = this._capillaryTarget;
    const capQueue = this._capQueue;
    const capDist = this._capDist;
    const visited = this._visited;
    const h = this.height;
    const deposit = this.deposit;
    const flow = this.flow;

    capTarget.fill(0);
    capDist.fill(255);

    let head = 0;
    let tail = 0;
    for (let k = 0; k < seedCount; k++) {
      const idx = this._queue[k];
      capDist[idx] = 0;
      capTarget[idx] = 1.0;
      capQueue[tail++] = idx;
    }

    const maxSteps = 4;
    const falloff = [1.0, 0.75, 0.56, 0.38, 0.22];

    while (head < tail) {
      const idx = capQueue[head++];
      const d = capDist[idx];
      if (d >= maxSteps) continue;
      const nd = d + 1;
      const x = idx % N;
      const y = (idx / N) | 0;

      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < N - 1 ? idx + 1 : -1,
        y > 0 ? idx - N : -1,
        y < N - 1 ? idx + N : -1,
      ];

      for (let k = 0; k < 4; k++) {
        const nIdx = neighbors[k];
        if (nIdx < 0 || visited[nIdx] || capDist[nIdx] <= nd) continue;
        // Capillary wicking climbs only slightly above tideLevel unless mud/flow is strong
        const dh = Math.max(0, h[nIdx] - tideLevel);
        const climbLimit = 0.055 + 0.03 * deposit[nIdx] + 0.025 * flow[nIdx];
        if (dh > climbLimit) continue;
        capDist[nIdx] = nd;
        const heightAtten = 1 - dh / Math.max(climbLimit, 1e-4);
        capTarget[nIdx] = Math.min(0.75, falloff[nd] * (0.65 + 0.35 * heightAtten));
        capQueue[tail++] = nIdx;
      }
    }
  }

  // Small waves can climb a connected beach between flood cells. Follow only
  // low, reachable neighbours, so a wave cannot appear behind an intact bank.
  _updateSwashReach(tide, seedCount) {
    const { N, height, swashReach: reach, _capQueue: queue } = this;
    const maxHeight = tide + 0.21 / (this.meta.heightScaleM || 14);
    const rings = Math.max(2, Math.ceil(3.2 * (N - 1) / (this.meta.worldSizeM || 450)));
    reach.fill(0);
    queue.set(this._queue.subarray(0, seedCount));
    for (let i = 0; i < seedCount; i++) reach[queue[i]] = 255;
    let head = 0, tail = seedCount;
    const offsets = [-1, 1, -N, N];
    for (let ring = 1; ring <= rings && head < tail; ring++) {
      const end = tail;
      const value = Math.round(255 * (1 - (ring - 1) / rings));
      for (; head < end; head++) {
        const idx = queue[head], x = idx % N;
        for (const offset of offsets) {
          if ((offset === -1 && x === 0) || (offset === 1 && x === N - 1)) continue;
          const next = idx + offset;
          if (next < 0 || next >= height.length || reach[next] || height[next] > maxHeight) continue;
          reach[next] = value;
          queue[tail++] = next;
        }
      }
    }
  }

  /**
   * Advance hydrology & lingering wetness simulation by dt seconds at tideLevel.
   * - Flooded cells saturate rapidly toward 1.0.
   * - Capillary margin around connected water rises toward 0.75.
   * - Dry cells decay slowly (tau ~= 32s, slower on mud/high deposit/flow) so wet dark ground lingers.
   */
  step(dt, tideLevel = this._lastTide) {
    if (this._floodDirty || Math.abs(tideLevel - this._lastTide) > 1e-6) {
      this.updateFlood(tideLevel);
    }
    if (!(dt > 0)) return;

    const count = this.N * this.N;
    const connected = this.connectedWater;
    const capTarget = this._capillaryTarget;
    const wetness = this.wetness;
    const deposit = this.deposit;
    const flow = this.flow;
    const waterMask = this.waterMask;

    const satAlpha = 1 - Math.exp(-dt / 0.35);
    const capAlpha = 1 - Math.exp(-dt / 1.4);

    for (let i = 0; i < count; i++) {
      if (connected[i] > 0.5) {
        wetness[i] += (1.0 - wetness[i]) * satAlpha;
      } else {
        const target = capTarget[i];
        if (target > wetness[i]) {
          wetness[i] += (target - wetness[i]) * capAlpha;
        } else if (wetness[i] > target) {
          const tau = 32.0 * (1.0 + 0.65 * deposit[i] + 0.45 * flow[i] + 0.35 * waterMask[i]);
          const decay = Math.exp(-dt / tau);
          wetness[i] = target + (wetness[i] - target) * decay;
        }
      }
    }
  }

  /**
   * Sculpt terrain at normalized (u, v) using organic noise-modulated slumped falloff.
   * mode: 'cut' | 'raise'
   */
  applyBrush(u, v, { radius = 0.035, strength = 0.5, mode = 'cut', dt = 0.2 } = {}) {
    const N = this.N;
    const cx = clamp01(u) * (N - 1);
    const cy = clamp01(v) * (N - 1);
    const rPx = Math.max(1, radius * (N - 1));
    const outerPx = rPx * 1.35;
    const rCeil = Math.ceil(outerPx);

    const x0 = Math.max(0, Math.floor(cx - rCeil));
    const x1 = Math.min(N - 1, Math.ceil(cx + rCeil));
    const y0 = Math.max(0, Math.floor(cy - rCeil));
    const y1 = Math.min(N - 1, Math.ceil(cy + rCeil));

    const sign = mode === 'raise' ? 1 : -1;
    const delta = strength * dt * sign;
    const h = this.height;
    const cutMask = this.cutMask;
    const wetness = this.wetness;
    let touched = false;

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const row = y * N;
      const nv = y / (N - 1);
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dist = Math.hypot(dx, dy);
        const nu = x / (N - 1);
        const nVal = organicNoise(nu, nv) - 0.5;
        const localOuter = outerPx * (1.0 + nVal * 0.32);
        if (dist >= localOuter) continue;

        // Slumped S-profile with wider scarp shoulder and soft muddy thalweg floor
        const t = clamp01(dist / localOuter);
        const falloff = 1 - t * t * (3 - 2 * t);
        const slumpShoulder = Math.pow(falloff, 1.35);
        const scarpMask = smoothstep(0.05, 0.72, falloff);

        const idx = row + x;
        if (sign < 0) {
          // Soft bed floor around 0.14 so repeated cuts carve natural tidal channels instead of 0.000 pits
          const bedEase = smoothstep(0.08, 0.22, h[idx]);
          h[idx] = clamp01(h[idx] + delta * slumpShoulder * (0.2 + 0.8 * bedEase));
          cutMask[idx] = Math.min(1, Math.max(cutMask[idx], scarpMask * (0.85 + 0.2 * nVal)));
          wetness[idx] = Math.max(wetness[idx], 0.42 * scarpMask);
          touched = true;
        } else {
          h[idx] = clamp01(h[idx] + delta * slumpShoulder);
          cutMask[idx] = Math.max(0, cutMask[idx] - scarpMask * 0.75);
        }
      }
    }

    if (touched) this._cutApplied = true;
    this._floodDirty = true;
    this.updateFlood(this._lastTide);
  }

  /**
   * Deterministically cuts a slightly meandering, organically flared tidal breach
   * across meta.leveeCutUV with slumped muddy side-slopes and creek/field aprons.
   */
  cutLeveeGap() {
    const N = this.N;
    const meta = this.meta;
    const lowTide = meta.recommendedLowTide ?? 0.14;
    const highTide = meta.recommendedHighTide ?? 0.36;
    const targetHeight = Math.min(Math.max(lowTide + 0.04, 0.18), highTide - 0.14);

    let p0;
    let p1;
    if (Array.isArray(meta.leveeCutSegmentUV) && meta.leveeCutSegmentUV.length === 2) {
      p0 = normalizeUV(meta.leveeCutSegmentUV[0], [0.46, 0.57]);
      p1 = normalizeUV(meta.leveeCutSegmentUV[1], [0.68, 0.60]);
    } else {
      const center = normalizeUV(meta.leveeCutUV, [0.595, 0.59]);
      p0 = [Math.max(0, center[0] - 0.07), center[1]];
      p1 = [Math.min(1, center[0] + 0.07), center[1]];
    }

    const segDx = p1[0] - p0[0];
    const segDy = p1[1] - p0[1];
    const segLen = Math.hypot(segDx, segDy) || 1;
    const perpU = -segDy / segLen;
    const perpV = segDx / segLen;

    // Sample meandering centerline across 24 sub-segments
    const SEGMENTS = 24;
    const pathPts = [];
    for (let k = 0; k <= SEGMENTS; k++) {
      const s = k / SEGMENTS;
      const meander =
        (Math.sin(s * Math.PI * 2.1 + 0.5) * 0.011 + (organicNoise(s * 0.35 + 0.2, 0.41) - 0.5) * 0.014) *
        Math.sin(s * Math.PI * 0.9 + 0.15);
      const u = p0[0] + segDx * s + perpU * meander;
      const v = p0[1] + segDy * s + perpV * meander;
      pathPts.push([u * (N - 1), v * (N - 1), s]);
    }

    const baseHalfWidthUV = meta.leveeCutHalfWidthUV ?? 0.028;
    const basePx = Math.max(3, baseHalfWidthUV * (N - 1));
    // Broad outer margin for flared aprons and wide slumped muddy shoulders
    const maxPad = basePx * 2.8 + 4;

    let minX = N - 1, maxX = 0, minY = N - 1, maxY = 0;
    for (const pt of pathPts) {
      minX = Math.min(minX, Math.floor(pt[0] - maxPad));
      maxX = Math.max(maxX, Math.ceil(pt[0] + maxPad));
      minY = Math.min(minY, Math.floor(pt[1] - maxPad));
      maxY = Math.max(maxY, Math.ceil(pt[1] + maxPad));
    }
    minX = Math.max(0, minX);
    maxX = Math.min(N - 1, maxX);
    minY = Math.max(0, minY);
    maxY = Math.min(N - 1, maxY);

    const h = this.height;
    const cutMask = this.cutMask;
    const wetness = this.wetness;

    for (let y = minY; y <= maxY; y++) {
      const row = y * N;
      const nv = y / (N - 1);
      for (let x = minX; x <= maxX; x++) {
        const nu = x / (N - 1);

        // Closest point on meandering centerline
        let bestDist = Infinity;
        let bestS = 0.5;
        for (let k = 0; k < SEGMENTS; k++) {
          const ax = pathPts[k][0], ay = pathPts[k][1], sa = pathPts[k][2];
          const bx = pathPts[k + 1][0], by = pathPts[k + 1][1], sb = pathPts[k + 1][2];
          const abx = bx - ax, aby = by - ay;
          const abLenSq = Math.max(abx * abx + aby * aby, 1e-6);
          const t = clamp01(((x - ax) * abx + (y - ay) * aby) / abLenSq);
          const cx = ax + t * abx;
          const cy = ay + t * aby;
          const d = Math.hypot(x - cx, y - cy);
          if (d < bestDist) {
            bestDist = d;
            bestS = sa + (sb - sa) * t;
          }
        }

        // Flared creek mouth (s->0) & low-field apron (s->1), narrower throat through crest
        const flare = 1.0 + 0.65 * Math.pow(2 * bestS - 1, 2);
        const bankNoise = organicNoise(nu * 1.1, nv * 1.1) - 0.5;
        const fineNoise = organicNoise(nu * 2.7 + 0.3, nv * 2.7 + 0.7) - 0.5;

        const rOuter = basePx * flare * (1.75 + bankNoise * 0.45);
        if (bestDist >= rOuter) continue;

        const t = clamp01(bestDist / rOuter);
        // Slumped side-slope: rounded bed + gentle intermediate slump bench + broad feathered upper lip
        const rawWeight = 1 - smoothstep(0.18, 1.0, t);
        const slumpBench = Math.sin(clamp01((t - 0.25) / 0.7) * Math.PI) * 0.08 * (0.5 + bankNoise);
        const carveWeight = clamp01(rawWeight + slumpBench * (1 - t));

        // Uneven muddy channel bed & upper scarp slumping
        const bedHeight = targetHeight + bankNoise * 0.032 + fineNoise * 0.016;
        const idx = row + x;
        const carved = h[idx] * (1 - carveWeight) + Math.min(h[idx], bedHeight) * carveWeight;

        // Spread cutMask across both the channel bed and the slumped upper scarp
        const scarpSpread = clamp01((1 - smoothstep(0.10, 1.0, t)) * (0.92 + bankNoise * 0.25));
        if (carved < h[idx] - 1e-4) {
          h[idx] = carved;
          cutMask[idx] = Math.min(1, Math.max(cutMask[idx], scarpSpread));
          wetness[idx] = Math.max(wetness[idx], 0.5 * scarpSpread);
        } else if (scarpSpread > 0.15) {
          cutMask[idx] = Math.min(1, Math.max(cutMask[idx], scarpSpread * 0.45));
        }
      }
    }

    this._cutApplied = true;
    this._floodDirty = true;
    this.updateFlood(this._lastTide);
    return this.getDiagnostics();
  }

  /**
   * Restore baseHeight, clear cutMask, reset wetness to default tide equilibrium, recompute flood.
   */
  reset(defaultTide = this.meta.initialTide ?? this.meta.recommendedLowTide ?? 0.16) {
    this.height.set(this.baseHeight);
    this.cutMask.fill(0);
    this._cutApplied = false;
    this._floodDirty = true;
    this.updateFlood(defaultTide);
    const count = this.N * this.N;
    for (let i = 0; i < count; i++) {
      this.wetness[i] = this.connectedWater[i] > 0.5 ? 1.0 : this._capillaryTarget[i];
    }
  }

  /** Bilinear height sample at normalized (u, v) in [0, 1]. */
  sampleHeight(u, v) {
    const N = this.N;
    const fx = clamp01(u) * (N - 1);
    const fy = clamp01(v) * (N - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(x0 + 1, N - 1);
    const y1 = Math.min(y0 + 1, N - 1);
    const tx = fx - x0;
    const ty = fy - y0;

    const h = this.height;
    const h00 = h[y0 * N + x0];
    const h10 = h[y0 * N + x1];
    const h01 = h[y1 * N + x0];
    const h11 = h[y1 * N + x1];

    const a = h00 * (1 - tx) + h10 * tx;
    const b = h01 * (1 - tx) + h11 * tx;
    return a * (1 - ty) + b * ty;
  }

  /**
   * Raycast against the heightfield in world coordinates:
   * worldX = (u - 0.5) * worldSize (East = +X)
   * worldZ = (v - 0.5) * worldSize (South = +Z)
   * worldY = normHeight * heightScale (+Y up)
   */
  raycast(rayOrigin, rayDir, worldSize = this.meta.worldSizeM ?? 450, heightScale = this.meta.heightScaleM ?? 14) {
    const ox = rayOrigin[0], oy = rayOrigin[1], oz = rayOrigin[2];
    const len = Math.hypot(rayDir[0], rayDir[1], rayDir[2]) || 1;
    const dx = rayDir[0] / len, dy = rayDir[1] / len, dz = rayDir[2] / len;

    const half = worldSize * 0.5;
    const boxMin = [-half, -0.5, -half];
    const boxMax = [half, heightScale + 0.5, half];
    const ro = [ox, oy, oz];
    const rd = [dx, dy, dz];

    let tMin = 0;
    let tMax = Infinity;
    for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(rd[axis]) < 1e-9) {
        if (ro[axis] < boxMin[axis] || ro[axis] > boxMax[axis]) {
          return { hit: false, u: 0, v: 0, worldPos: null };
        }
      } else {
        const inv = 1 / rd[axis];
        let t1 = (boxMin[axis] - ro[axis]) * inv;
        let t2 = (boxMax[axis] - ro[axis]) * inv;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return { hit: false, u: 0, v: 0, worldPos: null };
      }
    }

    if (tMax < 0) return { hit: false, u: 0, v: 0, worldPos: null };

    const step = worldSize / (this.N * 1.5);
    let tPrev = tMin;
    let tCurr = tMin;

    const evalDiff = (t) => {
      const wx = ox + t * dx;
      const wy = oy + t * dy;
      const wz = oz + t * dz;
      const u = wx / worldSize + 0.5;
      const v = wz / worldSize + 0.5;
      const ty = this.sampleHeight(u, v) * heightScale;
      return { diff: wy - ty, u, v, wx, ty, wz };
    };

    let prev = evalDiff(tPrev);
    if (prev.diff <= 0) {
      return {
        hit: true,
        u: clamp01(prev.u),
        v: clamp01(prev.v),
        worldPos: [prev.wx, prev.ty, prev.wz],
      };
    }

    while (tCurr < tMax) {
      tPrev = tCurr;
      tCurr = Math.min(tMax, tCurr + step);
      const curr = evalDiff(tCurr);
      if (curr.diff <= 0) {
        let lo = tPrev;
        let hi = tCurr;
        for (let it = 0; it < 10; it++) {
          const mid = 0.5 * (lo + hi);
          const m = evalDiff(mid);
          if (m.diff > 0) lo = mid;
          else hi = mid;
        }
        const hitPt = evalDiff(0.5 * (lo + hi));
        return {
          hit: true,
          u: clamp01(hitPt.u),
          v: clamp01(hitPt.v),
          worldPos: [hitPt.wx, hitPt.ty, hitPt.wz],
        };
      }
    }

    return { hit: false, u: 0, v: 0, worldPos: null };
  }

  /**
   * Pack height + cutMask into RGBA8 buffer:
   * R = hHi, G = hLo, B = cutMask, A = 255
   */
  packHeightTexture(outRGBA8) {
    const count = this.N * this.N;
    const out = outRGBA8 || new Uint8Array(count * 4);
    const h = this.height;
    const cut = this.cutMask;
    for (let i = 0; i < count; i++) {
      const u16 = Math.round(clamp01(h[i]) * 65535);
      const o = i * 4;
      out[o] = (u16 >> 8) & 255;
      out[o + 1] = u16 & 255;
      out[o + 2] = Math.round(clamp01(cut[i]) * 255);
      out[o + 3] = 255;
    }
    return out;
  }

  /**
   * Pack hydrology runtime state into RGBA8 buffer:
   * R = clamp(floodDepth * 4, 0, 1) * 255
   * G = wetness * 255
   * B = connectedWater * 255
   * A = 255
   */
  packHydroTexture(outRGBA8) {
    const count = this.N * this.N;
    const out = outRGBA8 || new Uint8Array(count * 4);
    const fd = this.floodDepth;
    const wet = this.wetness;
    const conn = this.connectedWater;
    for (let i = 0; i < count; i++) {
      const o = i * 4;
      out[o] = Math.round(clamp01(fd[i] * 4) * 255);
      out[o + 1] = Math.round(clamp01(wet[i]) * 255);
      out[o + 2] = Math.round(clamp01(conn[i]) * 255);
      out[o + 3] = 255;
    }
    return out;
  }

  _sampleDisk(arr, uv, radiusCells = 3, mode = 'mean') {
    const N = this.N;
    const cx = Math.round(clamp01(uv[0]) * (N - 1));
    const cy = Math.round(clamp01(uv[1]) * (N - 1));
    let sum = 0;
    let cnt = 0;
    let best = mode === 'min' ? Infinity : -Infinity;
    for (let dy = -radiusCells; dy <= radiusCells; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= N) continue;
      for (let dx = -radiusCells; dx <= radiusCells; dx++) {
        const x = cx + dx;
        if (x < 0 || x >= N || dx * dx + dy * dy > radiusCells * radiusCells) continue;
        const v = arr[y * N + x];
        sum += v;
        cnt++;
        if (mode === 'min') best = Math.min(best, v);
        else if (mode === 'max') best = Math.max(best, v);
      }
    }
    if (cnt === 0) return 0;
    if (mode === 'min' || mode === 'max') return best;
    return sum / cnt;
  }

  getDiagnostics() {
    const N = this.N;
    const count = N * N;
    let floodedCells = 0;
    let maxDryWetness = 0;
    let maxCut = 0;

    for (let i = 0; i < count; i++) {
      if (this.connectedWater[i] > 0.5) {
        floodedCells++;
      } else if (this.wetness[i] > maxDryWetness) {
        maxDryWetness = this.wetness[i];
      }
      if (this.cutMask[i] > maxCut) maxCut = this.cutMask[i];
    }

    const creekUV = normalizeUV(this.meta.creekForkUV, [0.44, 0.50]);
    const lowFieldUV = normalizeUV(this.meta.lowFieldProbeUV, [0.74, 0.60]);
    const leveeUV = normalizeUV(this.meta.leveeCutUV, [0.59, 0.58]);

    const creekWaterDepth = this._sampleDisk(this.floodDepth, creekUV, 4, 'max');
    const lowFieldWaterDepth = this._sampleDisk(this.floodDepth, lowFieldUV, 3, 'mean');
    const lowFieldConnected = this._sampleDisk(this.connectedWater, lowFieldUV, 3, 'mean');
    const lowFieldWetness = this._sampleDisk(this.wetness, lowFieldUV, 3, 'mean');

    let bankMinCrestHeight;
    if (Array.isArray(this.meta.leveeCrestSamplesUV) && this.meta.leveeCrestSamplesUV.length > 0) {
      bankMinCrestHeight = Infinity;
      for (const sampleUV of this.meta.leveeCrestSamplesUV) {
        const uv = normalizeUV(sampleUV, leveeUV);
        // Local peak across the ridge width at each sample along the levee ring
        const localCrest = this._sampleDisk(this.height, uv, 4, 'max');
        if (localCrest < bankMinCrestHeight) bankMinCrestHeight = localCrest;
      }
    } else {
      bankMinCrestHeight = this._sampleDisk(this.height, leveeUV, 4, 'max');
    }

    return {
      tideLevel: +this._lastTide.toFixed(4),
      floodedFraction: +(floodedCells / count).toFixed(5),
      creekWaterDepth: +creekWaterDepth.toFixed(4),
      lowFieldWaterDepth: +lowFieldWaterDepth.toFixed(4),
      lowFieldFlooded: lowFieldConnected > 0.5 && lowFieldWaterDepth > 0.005,
      lowFieldWetness: +lowFieldWetness.toFixed(4),
      maxDryWetness: +maxDryWetness.toFixed(4),
      bankMinCrestHeight: +bankMinCrestHeight.toFixed(4),
      cutApplied: this._cutApplied || maxCut > 0.05,
    };
  }
}
