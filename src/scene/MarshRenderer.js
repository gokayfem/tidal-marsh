// MarshRenderer.js — WebGL2 Multi-Pass Terrain, Water, Reeds & Physical Sky Engine
import commonSrc from '../shaders/common.glsl?raw';
import skyVertSrc from '../shaders/sky.vert.glsl?raw';
import skyFragSrc from '../shaders/sky.frag.glsl?raw';
import horizonSrc from '../shaders/marsh-horizon.glsl?raw';
import strandFloorSrc from '../shaders/strand-floor.glsl?raw';
import driftwoodVertSrc from '../shaders/driftwood.vert.glsl?raw';
import driftwoodFragSrc from '../shaders/driftwood.frag.glsl?raw';
import { createShorelineWood } from './ShorelineWood.js';
import terrainVertSrc from '../shaders/terrain.vert.glsl?raw';
import terrainFragSrc from '../shaders/terrain.frag.glsl?raw';
import waterVertSrc from '../shaders/water.vert.glsl?raw';
import waterFragSrc from '../shaders/water.frag.glsl?raw';
import reedsVertSrc from '../shaders/reeds.vert.glsl?raw';
import reedsFragSrc from '../shaders/reeds.frag.glsl?raw';
import { buildReedClumpMesh, generateReedInstances } from './ReedGeometry.js';

function expandShader(src) {
  return src.replace('//#include "common.glsl"', commonSrc)
    .replace('//#include "marsh-horizon.glsl"', horizonSrc)
    .replace('//#include "strand-floor.glsl"', strandFloorSrc);
}

function loadHTMLImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error(`Failed to load image ${url}: ${e?.message || 'load error'}`));
    img.src = url;
  });
}

function buildGridBuffers(gl, cells) {
  const vertsPerSide = cells + 1;
  const vertCount = vertsPerSide * vertsPerSide;
  const uvs = new Float32Array(vertCount * 2);
  let k = 0;
  for (let y = 0; y < vertsPerSide; y++) {
    const v = y / cells;
    for (let x = 0; x < vertsPerSide; x++) {
      uvs[k++] = x / cells;
      uvs[k++] = v;
    }
  }

  const indexCount = cells * cells * 6;
  const indices = new Uint32Array(indexCount);
  let idx = 0;
  for (let y = 0; y < cells; y++) {
    const row0 = y * vertsPerSide;
    const row1 = (y + 1) * vertsPerSide;
    for (let x = 0; x < cells; x++) {
      const a = row0 + x;
      const b = a + 1;
      const c = row1 + x;
      const d = c + 1;
      indices[idx++] = a;
      indices[idx++] = c;
      indices[idx++] = b;
      indices[idx++] = b;
      indices[idx++] = c;
      indices[idx++] = d;
    }
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  return { vao, vbo, ibo, indexCount };
}

export class MarshRenderer {
  constructor(canvas, hydrology, cameraRig, opts = {}) {
    this.canvas = canvas;
    this.hydro = hydrology;
    this.camera = cameraRig;
    this.errors = [];

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      const msg = 'WebGL2 context unavailable';
      this.errors.push(msg);
      throw new Error(msg);
    }
    this.gl = gl;

    this.worldSize = hydrology.meta?.worldSizeM ?? 450;
    this.heightScale = hydrology.meta?.heightScaleM ?? 14;
    this.tideLevel = hydrology.meta?.recommendedLowTide ?? 0.14;
    this.sunAzimuthDeg = 124;
    this.sunElevationDeg = 18;
    this.windStrength = 0.55;
    this.windDir = [0.86, 0.51];
    this.exposure = 1.22;
    this.pixelBudget = 1152000;
    this.debugMode = 0;
    this.frameCount = 0;

    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    this.gpuRenderer = dbgInfo
      ? gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);

    this.brushState = {
      active: false,
      u: 0.5,
      v: 0.5,
      radius: 0.036,
      mode: 0, // 0=cut, 1=raise
    };

    const N = hydrology.N;
    this._heightRGBA = new Uint8Array(N * N * 4);
    this._hydroRGBA = new Uint8Array(N * N * 4);
    this._derivedRGBA = new Uint8Array(N * N * 4);
    this._habitatRGBA = new Uint8Array(N * N * 4);

    this.programs = {};
    this.uniforms = {};
    this.textures = {};
    this.meshes = {};
    this.ready = false;
    this._aerialUrl = opts.aerialUrl || './assets/aerial.jpg';
  }

  async init() {
    const gl = this.gl;

    // Compile shaders
    this.programs.sky = this._createProgram('sky', skyVertSrc, expandShader(skyFragSrc));
    this.programs.driftwood = this._createProgram('driftwood', expandShader(driftwoodVertSrc), expandShader(driftwoodFragSrc));
    this.programs.terrain = this._createProgram('terrain', expandShader(terrainVertSrc), expandShader(terrainFragSrc));
    this.programs.water = this._createProgram('water', expandShader(waterVertSrc), expandShader(waterFragSrc));
    this.programs.reeds = this._createProgram('reeds', expandShader(reedsVertSrc), expandShader(reedsFragSrc));

    // Cache uniform locations
    for (const [name, prog] of Object.entries(this.programs)) {
      if (!prog) continue;
      const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
      const map = {};
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(prog, i);
        if (info) map[info.name] = gl.getUniformLocation(prog, info.name);
      }
      this.uniforms[name] = map;
    }

    // Identical terrain and water vertices keep the swash intersection on the same bank slope.
    this._buildSkyQuad();
    this.meshes.driftwood = createShorelineWood(gl, this.hydro);
    this.meshes.terrain = buildGridBuffers(gl, 256);
    this.meshes.water = this.meshes.terrain;
    this._buildReedsMesh();

    // Build textures
    this._initTextures();
    await Promise.all([
      this._loadImageTexture(this._aerialUrl, this.textures.aerial, gl.CLAMP_TO_EDGE),
      this._loadImageTexture('./assets/strand-surface.jpg', this.textures.strand, gl.MIRRORED_REPEAT),
    ]);

    // Initial sync
    this.syncHeightAndHydro();
    this.ready = true;
  }

  _compileShader(label, type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
      const err = `[${label}] ${log}`;
      this.errors.push(err);
      console.error(err);
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  _createProgram(name, vertSource, fragSource) {
    const gl = this.gl;
    const vs = this._compileShader(`${name}.vert`, gl.VERTEX_SHADER, vertSource);
    const fs = this._compileShader(`${name}.frag`, gl.FRAGMENT_SHADER, fragSource);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) || 'Unknown link error';
      const err = `[${name}.program] ${log}`;
      this.errors.push(err);
      console.error(err);
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  _buildSkyQuad() {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.meshes.sky = { vao, vbo };
  }

  _buildReedsMesh() {
    const gl = this.gl;
    const mesh = buildReedClumpMesh();
    const { instanceData, count: instanceCount } = generateReedInstances(this.hydro);
    const strideBytes = (mesh.strideFloats || 6) * 4;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const vertVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertVbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertexData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, strideBytes, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, strideBytes, 12);

    const instVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instVbo);
    gl.bufferData(gl.ARRAY_BUFFER, instanceData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    const roots = new Float32Array(instanceCount * 3);
    for (let i = 0; i < instanceCount; i++) {
      const u = instanceData[i * 4], v = instanceData[i * 4 + 1];
      roots.set([(u - 0.5) * this.worldSize, this.hydro.sampleHeight(u,v) * this.heightScale,
        (v - 0.5) * this.worldSize], i * 3);
    }
    this.meshes.reeds = {
      vao,
      vertVbo,
      instVbo,
      ibo,
      indexCount: mesh.indices.length,
      instanceCount,
      roots, instanceData, visibleData: new Float32Array(instanceData.length), visibleCount: 0,
      lastMatrix: new Float32Array(16),
    };
  }

  _updateVisibleReeds(matrix, eye) {
    const mesh = this.meshes.reeds;
    if (matrix.every((value, i) => Math.abs(value - mesh.lastMatrix[i]) < 0.00005)) return;
    mesh.lastMatrix.set(matrix);
    let count = 0;
    const src = mesh.instanceData, dst = mesh.visibleData, root = mesh.roots;
    for (let i = 0; i < mesh.instanceCount; i++) {
      const x = root[i*3], y = root[i*3+1], z = root[i*3+2], j = i*4;
      const range = 22 + 85 * src[j+2] ** 3;
      if ((x-eye[0])**2 + (y-eye[1])**2 + (z-eye[2])**2 > range*range) continue;
      const w = matrix[3]*x + matrix[7]*y + matrix[11]*z + matrix[15];
      const clipX = matrix[0]*x + matrix[4]*y + matrix[8]*z + matrix[12];
      const clipY = matrix[1]*x + matrix[5]*y + matrix[9]*z + matrix[13];
      if (w < -2 || Math.abs(clipX) > w + 4 || Math.abs(clipY) > w + 5) continue;
      const k = count++ * 4;
      dst[k] = src[j]; dst[k+1] = src[j+1]; dst[k+2] = src[j+2]; dst[k+3] = src[j+3];
    }
    mesh.visibleCount = count;
    if (count) {
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, mesh.instVbo);
      this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, dst, 0, count * 4);
    }
  }

  _createDataTexture(N, filter, data = null, singleChannel = false) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, singleChannel ? gl.R8 : gl.RGBA8, N, N, 0,
      singleChannel ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, data);
    return tex;
  }

  _initTextures() {
    const N = this.hydro.N;
    const count = N * N;

    for (let i = 0; i < count; i++) {
      const o = i * 4;
      this._derivedRGBA[o] = Math.round(Math.min(1, Math.max(0, this.hydro.wear[i])) * 255);
      this._derivedRGBA[o + 1] = Math.round(Math.min(1, Math.max(0, this.hydro.deposit[i])) * 255);
      this._derivedRGBA[o + 2] = Math.round(Math.min(1, Math.max(0, this.hydro.flow[i])) * 255);
      this._derivedRGBA[o + 3] = 255;

      this._habitatRGBA[o] = Math.round(Math.min(1, Math.max(0, this.hydro.reedMask[i])) * 255);
      this._habitatRGBA[o + 1] = Math.round(Math.min(1, Math.max(0, this.hydro.leveeMask[i])) * 255);
      this._habitatRGBA[o + 2] = Math.round(Math.min(1, Math.max(0, this.hydro.ao[i])) * 255);
      this._habitatRGBA[o + 3] = 255;
    }

    const gl = this.gl;
    // CRITICAL: uHeightTex uses NEAREST so 16-bit (hHi, hLo) never blends across byte wrap!
    this.textures.height = this._createDataTexture(N, gl.NEAREST, null);
    this.textures.hydro = this._createDataTexture(N, gl.LINEAR, null);
    this.textures.swash = this._createDataTexture(N, gl.LINEAR, null, true);
    this.textures.derived = this._createDataTexture(N, gl.LINEAR, this._derivedRGBA);
    this.textures.habitat = this._createDataTexture(N, gl.LINEAR, this._habitatRGBA);
    this.textures.strand = gl.createTexture();
    this.textures.aerial = this._createDataTexture(2, gl.LINEAR, new Uint8Array([
      128, 128, 100, 255, 128, 128, 100, 255,
      128, 128, 100, 255, 128, 128, 100, 255,
    ]));
  }

  async _loadImageTexture(url, texture, wrapMode) {
    const gl = this.gl;
    try {
      const img = await loadHTMLImage(url);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode);

      const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      if (aniso) {
        const maxAniso = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
        gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxAniso));
      }
    } catch (err) {
      const msg = `Texture load failed for ${url}: ${err.message}`;
      this.errors.push(msg);
      console.error(msg);
    }
  }

  syncHeightAndHydro() {
    const gl = this.gl;
    const N = this.hydro.N;
    this.hydro.packHeightTexture(this._heightRGBA);

    gl.bindTexture(gl.TEXTURE_2D, this.textures.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, this._heightRGBA);
    this.syncHydro();
  }

  syncHydro() {
    const gl = this.gl;
    const N = this.hydro.N;
    this.hydro.packHydroTexture(this._hydroRGBA);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.hydro);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, this._hydroRGBA);
    if (this._swashRevision !== this.hydro.floodRevision) {
      gl.bindTexture(gl.TEXTURE_2D, this.textures.swash);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RED, gl.UNSIGNED_BYTE, this.hydro.swashReach);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      this._swashRevision = this.hydro.floodRevision;
    }
  }

  setTide(v) {
    this.tideLevel = Math.max(0, Math.min(1, Number(v) || 0));
    this.hydro.updateFlood(this.tideLevel);
    this.syncHydro();
  }

  setSun(azimuthDeg, elevationDeg) {
    this.sunAzimuthDeg = ((Number(azimuthDeg) || 0) % 360 + 360) % 360;
    this.sunElevationDeg = Math.max(2, Math.min(88, Number(elevationDeg) || 18));
  }

  setWind(v) {
    this.windStrength = Math.max(0, Math.min(1, Number(v) || 0));
  }

  setDebugMode(idx) {
    this.debugMode = Math.max(0, Math.min(7, Math.round(Number(idx) || 0)));
  }

  setBrushState(patch) {
    Object.assign(this.brushState, patch);
  }

  getSunDirection() {
    const az = (this.sunAzimuthDeg * Math.PI) / 180;
    const el = (this.sunElevationDeg * Math.PI) / 180;
    const cosEl = Math.cos(el);
    return [cosEl * Math.sin(az), Math.sin(el), cosEl * Math.cos(az)];
  }

  resize() {
    const area = Math.max(1, this.canvas.clientWidth * this.canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(this.pixelBudget / area));
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { width: w, height: h };
  }

  _bindTextures(u) {
    const gl = this.gl;
    const slots = [
      ['uHeightTex', this.textures.height, 0],
      ['uHydroTex', this.textures.hydro, 1],
      ['uAerialTex', this.textures.aerial, 2],
      ['uDerivedTex', this.textures.derived, 3],
      ['uHabitatTex', this.textures.habitat, 4],
      ['uStrandTex', this.textures.strand, 5],
      ['uSwashTex', this.textures.swash, 6],
    ];
    for (const [name, tex, unit] of slots) {
      if (u[name] !== undefined && tex) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(u[name], unit);
      }
    }
  }

  render(timeSec = 0) {
    if (!this.ready) return;
    const gl = this.gl;
    const { width, height } = this.resize();
    const aspect = width / Math.max(1, height);
    const { eye, viewProj, invViewProj } = this.camera.getMatrices(aspect);
    this._updateVisibleReeds(viewProj, eye);
    const sunDir = this.getSunDirection();
    this.frameCount++;

    gl.viewport(0, 0, width, height);
    gl.clearColor(0.08, 0.11, 0.14, 1.0);
    gl.clearDepth(1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.BLEND);

    // 1. Terrain Mesh Pass
    if (this.programs.terrain) {
      const u = this.uniforms.terrain;
      gl.useProgram(this.programs.terrain);
      gl.uniform1f(u.uWindStrength, this.windStrength);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      this._bindTextures(u);
      gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
      gl.uniform1f(u.uWorldSize, this.worldSize);
      gl.uniform1f(u.uHeightScale, this.heightScale);
      gl.uniform1f(u.uTideLevel, this.tideLevel);
      gl.uniform1f(u.uTime, timeSec);
      gl.uniform1f(u.uExposure, this.exposure);
      gl.uniform3fv(u.uCameraPos, eye);
      gl.uniform3fv(u.uSunDir, sunDir);
      gl.uniform1i(u.uFrame, this.frameCount);
      gl.uniform1i(u.uDebugMode, this.debugMode);
      gl.uniform1f(u.uBrushActive, this.brushState.active ? 1.0 : 0.0);
      gl.uniform2f(u.uBrushUV, this.brushState.u, this.brushState.v);
      gl.uniform1f(u.uBrushRadiusUV, this.brushState.radius);
      gl.uniform1i(u.uBrushMode, this.brushState.mode);

      gl.bindVertexArray(this.meshes.terrain.vao);
      gl.drawElements(gl.TRIANGLES, this.meshes.terrain.indexCount, gl.UNSIGNED_INT, 0);
    }

    // 2. Instanced 3D Reeds Pass
    if (this.programs.reeds && this.meshes.reeds.instanceCount > 0) {
      const u = this.uniforms.reeds;
      gl.useProgram(this.programs.reeds);
      gl.disable(gl.CULL_FACE);
      this._bindTextures(u);
      gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
      gl.uniform1f(u.uWorldSize, this.worldSize);
      gl.uniform1f(u.uHeightScale, this.heightScale);
      gl.uniform1f(u.uTideLevel, this.tideLevel);
      gl.uniform1f(u.uTime, timeSec);
      gl.uniform1f(u.uWindStrength, this.windStrength);
      gl.uniform2fv(u.uWindDir, this.windDir);
      gl.uniform1f(u.uExposure, this.exposure);
      gl.uniform3fv(u.uCameraPos, eye);
      gl.uniform3fv(u.uSunDir, sunDir);
      gl.uniform1i(u.uFrame, this.frameCount);
      gl.uniform1i(u.uDebugMode, this.debugMode);

      gl.bindVertexArray(this.meshes.reeds.vao);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        this.meshes.reeds.indexCount,
        gl.UNSIGNED_SHORT,
        0,
        this.meshes.reeds.visibleCount,
      );
    }

    // Stranded wood is opaque. Drawing it before water preserves submersion.
    if (this.debugMode === 0 && this.programs.driftwood) {
      const u = this.uniforms.driftwood;
      gl.useProgram(this.programs.driftwood);
      gl.disable(gl.CULL_FACE);
      this._bindTextures(u);
      gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
      gl.uniform1f(u.uWorldSize, this.worldSize);
      gl.uniform1f(u.uHeightScale, this.heightScale);
      gl.uniform1f(u.uTideLevel, this.tideLevel);
      gl.uniform1f(u.uExposure, this.exposure);
      gl.uniform3fv(u.uCameraPos, eye);
      gl.uniform3fv(u.uSunDir, sunDir);
      gl.bindVertexArray(this.meshes.driftwood.vao);
      gl.drawElements(gl.TRIANGLES, this.meshes.driftwood.indexCount, gl.UNSIGNED_INT, 0);
    }

    // 3. Connected Water Surface Pass (blended for smooth shoreline feathering)
    if (this.programs.water) {
      const u = this.uniforms.water;
      gl.useProgram(this.programs.water);
      gl.disable(gl.CULL_FACE);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this._bindTextures(u);
      gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
      gl.uniform1f(u.uWorldSize, this.worldSize);
      gl.uniform1f(u.uHeightScale, this.heightScale);
      gl.uniform1f(u.uTideLevel, this.tideLevel);
      gl.uniform1f(u.uTime, timeSec);
      gl.uniform1f(u.uWindStrength, this.windStrength);
      gl.uniform1f(u.uExposure, this.exposure);
      gl.uniform3fv(u.uCameraPos, eye);
      gl.uniform3fv(u.uSunDir, sunDir);
      gl.uniform1i(u.uFrame, this.frameCount);
      gl.uniform1i(u.uDebugMode, this.debugMode);

      gl.bindVertexArray(this.meshes.water.vao);
      gl.drawElements(gl.TRIANGLES, this.meshes.water.indexCount, gl.UNSIGNED_INT, 0);
      gl.disable(gl.BLEND);
    }

    // 4. Physical Sky Background Pass (only where depth == 1.0)
    if (this.programs.sky) {
      const u = this.uniforms.sky;
      gl.useProgram(this.programs.sky);
      gl.disable(gl.CULL_FACE);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.uniformMatrix4fv(u.uInvViewProj, false, invViewProj);
      this._bindTextures(u);
      gl.uniform3fv(u.uCameraPos, eye);
      gl.uniform1f(u.uWorldSize, this.worldSize);
      gl.uniform1f(u.uHeightScale, this.heightScale);
      gl.uniform1f(u.uTideLevel, this.tideLevel);
      gl.uniform3fv(u.uSunDir, sunDir);
      gl.uniform1f(u.uTime, timeSec);
      gl.uniform1f(u.uExposure, this.exposure);
      gl.uniform1i(u.uFrame, this.frameCount);
      gl.uniform1i(u.uDebugMode, this.debugMode);
      gl.uniform2f(u.uResolution, width, height);

      gl.bindVertexArray(this.meshes.sky.vao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
    }

    gl.bindVertexArray(null);
  }

  captureDataURL(timeSec = 0) {
    this.render(timeSec);
    return this.canvas.toDataURL('image/png');
  }

  getErrors() {
    return [...this.errors];
  }

  getGpuInfo() {
    return {
      gpuRenderer: this.gpuRenderer || 'WebGL2',
      reedInstanceCount: this.meshes.reeds?.instanceCount ?? 0,
    };
  }
}
