import { wrackView } from './ShorelineWood.js';
// CameraRig.js — Smooth damped orbital camera & landmark-derived presets for Tidal Marsh

export function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / Math.max(aspect, 1e-4);
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function mat4LookAt(eye, target, up = [0, 1, 0]) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz);
  if (len < 1e-6) {
    // Fallback up vector when looking near-vertical
    const altUp = [0, 0, -1];
    xx = altUp[1] * zz - altUp[2] * zy;
    xy = altUp[2] * zx - altUp[0] * zz;
    xz = altUp[0] * zy - altUp[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
  }
  xx /= len; xy /= len; xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const out = new Float32Array(16);
  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

export function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const c4 = c * 4;
    const b0 = b[c4], b1 = b[c4 + 1], b2 = b[c4 + 2], b3 = b[c4 + 3];
    out[c4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

export function mat4Invert(m) {
  const out = new Float32Array(16);
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) return out;
  det = 1.0 / det;

  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

function unprojectPoint(ndcX, ndcY, ndcZ, invViewProj) {
  const x = invViewProj[0] * ndcX + invViewProj[4] * ndcY + invViewProj[8] * ndcZ + invViewProj[12];
  const y = invViewProj[1] * ndcX + invViewProj[5] * ndcY + invViewProj[9] * ndcZ + invViewProj[13];
  const z = invViewProj[2] * ndcX + invViewProj[6] * ndcY + invViewProj[10] * ndcZ + invViewProj[14];
  const w = invViewProj[3] * ndcX + invViewProj[7] * ndcY + invViewProj[11] * ndcZ + invViewProj[15];
  const invW = Math.abs(w) > 1e-8 ? 1 / w : 1;
  return [x * invW, y * invW, z * invW];
}

function normalizeUV(uv, fallback) {
  if (!uv) return fallback;
  if (Array.isArray(uv)) return [uv[0], uv[1]];
  if (typeof uv.u === 'number' && typeof uv.v === 'number') return [uv.u, uv.v];
  return fallback;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class CameraRig {
  constructor(hydrology) {
    this.hydro = hydrology;
    this.worldSize = hydrology.meta?.worldSizeM ?? 450;
    this.heightScale = hydrology.meta?.heightScaleM ?? 14;

    this.presets = this._buildPresets();
    this.presets.strand = wrackView(hydrology) || this.presets.reed;
    this.activePreset = 'vista';

    const p = this.presets.vista;
    this.target = [...p.target];
    this.yaw = p.yaw;
    this.pitch = p.pitch;
    this.distance = p.distance;
    this.fovDeg = p.fovDeg;

    this.goalTarget = [...p.target];
    this.goalYaw = p.yaw;
    this.goalPitch = p.pitch;
    this.goalDistance = p.distance;
    this.goalFovDeg = p.fovDeg;
  }

  _uvToWorld(uv, extraY = 0) {
    const [u, v] = uv;
    const h = this.hydro.sampleHeight(u, v) * this.heightScale;
    return [(u - 0.5) * this.worldSize, h + extraY, (v - 0.5) * this.worldSize];
  }

  _buildPresets() {
    const meta = this.hydro.meta || {};
    const ws = this.worldSize;
    const forkUV = normalizeUV(meta.creekForkUV, [0.44, 0.50]);
    const mouthUV = normalizeUV(meta.tidalMouthUV, [0.38, 0.92]);
    const leveeUV = normalizeUV(meta.leveeCutUV, [0.59, 0.58]);
    const lowFieldUV = normalizeUV(meta.lowFieldProbeUV, [0.74, 0.60]);
    const reedUV = normalizeUV(meta.reedViewTargetUV, [0.33, 0.51]);

    // 1. Vista: elevated establishing view from SSW across tidal mouth, creek fork & levee
    const vistaCenterUV = [
      (forkUV[0] * 0.55 + leveeUV[0] * 0.45),
      (forkUV[1] * 0.65 + mouthUV[1] * 0.35),
    ];
    const vistaTarget = this._uvToWorld(vistaCenterUV, 0.5);

    const highTideY = (meta.recommendedHighTide ?? 0.36) * this.heightScale;

    // 2. Reed: standing right on the NW fork muddy bank lip shoulder looking ESE across the
    //    jutting foreground reed headland, tidal wrack shoreline, sunlit creek fork & opposite bank.
    const reedEyeUV = [0.356, 0.500];
    const reedGroundPos = this._uvToWorld(reedEyeUV, 0);
    const reedEyeWorld = [
      reedGroundPos[0],
      Math.max(reedGroundPos[1] + 0.90, highTideY + 1.44),
      reedGroundPos[2],
    ];
    const reedDirXZ = [0.976, -0.218];
    const reedSpan = 26.0;
    const forkWorld = [
      reedEyeWorld[0] + reedDirXZ[0] * reedSpan,
      highTideY + 0.16,
      reedEyeWorld[2] + reedDirXZ[1] * reedSpan,
    ];
    const dxR = reedEyeWorld[0] - forkWorld[0];
    const dyR = reedEyeWorld[1] - forkWorld[1];
    const dzR = reedEyeWorld[2] - forkWorld[2];
    const distR = Math.hypot(dxR, dyR, dzR);
    const yawR = Math.atan2(dxR, dzR);
    const pitchR = Math.max(0.035, Math.min(0.12, Math.asin(Math.max(0.025, dyR / Math.max(distR, 1)))));

    // 2b. Hero (Bank Bend): standing right on the muddy bank lip (~4m from waterline, +1.50m above water)
    //     angled slightly down & right toward the glistening muddy lip, waterline & wide creek fork
    //     while asymmetric dense 3-strata reed tussocks frame the left grassy shoulder.
    const heroEyeUV = [0.398, 0.556];
    const heroGroundPos = this._uvToWorld(heroEyeUV, 0);
    const heroEyeWorld = [
      heroGroundPos[0],
      Math.max(heroGroundPos[1] + 0.95, highTideY + 1.50),
      heroGroundPos[2],
    ];
    const heroDirXZ = [0.425, -0.905];
    const heroSpan = 26.0;
    const heroTarget = [
      heroEyeWorld[0] + heroDirXZ[0] * heroSpan,
      highTideY + 0.04,
      heroEyeWorld[2] + heroDirXZ[1] * heroSpan,
    ];
    const dxH = heroEyeWorld[0] - heroTarget[0];
    const dyH = heroEyeWorld[1] - heroTarget[1];
    const dzH = heroEyeWorld[2] - heroTarget[2];
    const distH = Math.hypot(dxH, dyH, dzH);
    const yawH = Math.atan2(dxH, dzH);
    const pitchH = Math.max(0.045, Math.min(0.13, Math.asin(Math.max(0.03, dyH / Math.max(distH, 1)))));

    // 3. Levee: close oblique view focused on leveeCutUV & low field to the East
    const leveeCenterUV = [
      leveeUV[0] * 0.6 + lowFieldUV[0] * 0.4,
      leveeUV[1] * 0.7 + lowFieldUV[1] * 0.3,
    ];
    const leveeTarget = this._uvToWorld(leveeCenterUV, 0.8);

    // 4. Aerial: nadir overview centered on terrain
    const aerialTarget = this._uvToWorld([0.5, 0.5], 0.0);

    return {
      vista: {
        target: vistaTarget,
        yaw: -0.32,
        pitch: 0.36,
        distance: ws * 0.56,
        fovDeg: 46,
      },
      reed: {
        target: forkWorld,
        yaw: yawR,
        pitch: pitchR,
        distance: distR,
        fovDeg: 46,
      },
      hero: {
        target: heroTarget,
        yaw: yawH,
        pitch: pitchH,
        distance: distH,
        fovDeg: 45,
      },
      levee: {
        target: leveeTarget,
        yaw: -0.52,
        pitch: 0.64,
        distance: ws * 0.25,
        fovDeg: 44,
      },
      aerial: {
        target: aerialTarget,
        yaw: 0.0,
        pitch: 1.49,
        distance: ws * 1.15,
        fovDeg: 44,
      },
    };
  }

  setPreset(name, instant = false) {
    const p = this.presets[name];
    if (!p) return false;
    this.activePreset = name;
    this.goalTarget = [...p.target];
    this.goalYaw = p.yaw;
    this.goalPitch = p.pitch;
    this.goalDistance = p.distance;
    this.goalFovDeg = p.fovDeg;

    if (instant) {
      this.target = [...p.target];
      this.yaw = p.yaw;
      this.pitch = p.pitch;
      this.distance = p.distance;
      this.fovDeg = p.fovDeg;
    }
    return true;
  }

  orbit(deltaYaw, deltaPitch) {
    this.activePreset = 'custom';
    this.goalYaw += deltaYaw;
    this.goalPitch = Math.max(0.035, Math.min(1.50, this.goalPitch + deltaPitch));
  }

  pan(deltaRight, deltaForward) {
    this.activePreset = 'custom';
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const rx = cosY;
    const rz = -sinY;
    const fx = -sinY;
    const fz = -cosY;
    const scale = this.distance * 0.0014;
    const half = this.worldSize * 0.52;

    this.goalTarget[0] = Math.max(-half, Math.min(half, this.goalTarget[0] + (rx * deltaRight + fx * deltaForward) * scale));
    this.goalTarget[2] = Math.max(-half, Math.min(half, this.goalTarget[2] + (rz * deltaRight + fz * deltaForward) * scale));
  }

  zoom(deltaFactor) {
    this.activePreset = 'custom';
    this.goalDistance = Math.max(8, Math.min(this.worldSize * 1.75, this.goalDistance * deltaFactor));
  }

  update(dt) {
    const alpha = 1 - Math.exp(-Math.max(dt, 0) * 10.0);
    for (let i = 0; i < 3; i++) {
      this.target[i] = lerp(this.target[i], this.goalTarget[i], alpha);
    }
    this.yaw = lerpAngle(this.yaw, this.goalYaw, alpha);
    this.pitch = lerp(this.pitch, this.goalPitch, alpha);
    this.distance = lerp(this.distance, this.goalDistance, alpha);
    this.fovDeg = lerp(this.fovDeg, this.goalFovDeg, alpha);
  }

  getEyePosition() {
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    let x = this.target[0] + this.distance * cosP * sinY;
    let y = this.target[1] + this.distance * sinP;
    let z = this.target[2] + this.distance * cosP * cosY;

    // Enforce strict runtime clamp above BOTH terrain surface and current water level
    // so the camera lens never dips underwater or clips into mud at any tide level.
    const tideNorm = this.hydro._lastTide ?? this.hydro.meta?.recommendedHighTide ?? 0.36;
    const tideY = tideNorm * this.heightScale;
    let minY = tideY + 0.65;

    const u = x / this.worldSize + 0.5;
    const v = z / this.worldSize + 0.5;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      minY = Math.max(minY, this.hydro.sampleHeight(u, v) * this.heightScale + 0.60);
    } else {
      minY = Math.max(minY, 0.65);
    }
    if (y < minY) y = minY;

    return [x, y, z];
  }

  getMatrices(aspect) {
    const eye = this.getEyePosition();
    const fovRad = (this.fovDeg * Math.PI) / 180;
    const near = Math.max(0.25, Math.min(2.0, this.distance * 0.01));
    const far = Math.max(1800, this.worldSize * 5.0);
    const proj = mat4Perspective(fovRad, aspect, near, far);
    const view = mat4LookAt(eye, this.target, [0, 1, 0]);
    const viewProj = mat4Multiply(proj, view);
    const invViewProj = mat4Invert(viewProj);
    return { eye, target: this.target, proj, view, viewProj, invViewProj };
  }

  screenRay(ndcX, ndcY, aspect) {
    const { eye, invViewProj } = this.getMatrices(aspect);
    const farPt = unprojectPoint(ndcX, ndcY, 1.0, invViewProj);
    const dx = farPt[0] - eye[0];
    const dy = farPt[1] - eye[1];
    const dz = farPt[2] - eye[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    return { origin: eye, dir: [dx / len, dy / len, dz / len] };
  }
}
