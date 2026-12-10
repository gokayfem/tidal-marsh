import { TerrainHydrology } from './terrain/TerrainHydrology.js';
import { CameraRig } from './scene/CameraRig.js';
import { MarshRenderer } from './scene/MarshRenderer.js';

const canvas = document.querySelector('canvas');

function enableNavigation(camera) {
  const pointers = new Map();
  const keys = new Set();
  function pair() {
    const [a, b] = pointers.values();
    return {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, span:Math.max(2, Math.hypot(b.x-a.x, b.y-a.y))};
  }
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('pointerdown', event => {
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, {x:event.clientX, y:event.clientY});
  });
  canvas.addEventListener('pointermove', event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const before = pointers.size === 2 ? pair() : null;
    const x = event.clientX, y = event.clientY;
    pointers.set(event.pointerId, {x,y});
    if (before) {
      const after = pair();
      camera.zoom(before.span / after.span);
      camera.pan(before.x - after.x, after.y - before.y);
    } else if (pointers.size === 1) {
      const dx = x - last.x, dy = y - last.y;
      if (event.shiftKey || (event.buttons & 6)) camera.pan(-dx, dy);
      else camera.orbit(-dx * 0.0045, dy * 0.004);
    }
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(event, e => pointers.delete(e.pointerId));
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    camera.zoom(Math.exp(Math.max(-1,Math.min(1,event.deltaY * units * 0.0012))));
  }, {passive:false});
  const motionKeys = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Equal','Minus']);
  addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || !motionKeys.has(event.code)) return;
    keys.add(event.code);
    event.preventDefault();
  });
  addEventListener('keyup', event => keys.delete(event.code));
  addEventListener('blur', () => { keys.clear(); pointers.clear(); });
  return dt => {
    if (!keys.size) return;
    const right = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
    const forward = Number(keys.has('ArrowUp') || keys.has('KeyW')) - Number(keys.has('ArrowDown') || keys.has('KeyS'));
    if (right || forward) camera.pan(right * dt * 245, forward * dt * 245);
    if (keys.has('Equal')) camera.zoom(Math.exp(-dt));
    if (keys.has('Minus')) camera.zoom(Math.exp(dt));
  };
}

async function start() {
  const hydro = await TerrainHydrology.load('./assets');
  const camera = new CameraRig(hydro);
  camera.setPreset('hero', true);
  camera.goalYaw = camera.yaw += 0.08;
  camera.goalPitch = camera.pitch += 0.029;
  camera.goalTarget[1] = camera.target[1] += 0.45;
  const tide = 0.185;
  hydro.reset(tide);
  hydro.step(1, tide);
  const renderer = new MarshRenderer(canvas, hydro, camera);
  renderer.tideLevel = tide;
  renderer.setSun(134, 16);
  renderer.setWind(0.9);
  await renderer.init();
  if (renderer.getErrors().length) throw Error(renderer.getErrors().join(' '));
  const navigate = enableNavigation(camera);
  let last = 0, clock = 16, windowStart = 0, samples = 0, fps = 0;
  let stableWindows = 0, lastReduction = -Infinity;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.08, (now - (last || now)) / 1000);
    last = now;
    if (document.hidden) return;
    navigate(dt);
    camera.update(dt);
    clock += dt;
    renderer.render(clock);
    if (!windowStart) { windowStart = now; return; }
    if (++samples >= 50) {
      fps = samples * 1000 / (now - windowStart);
      if (fps < 54) {
        renderer.pixelBudget = Math.max(170000, renderer.pixelBudget * 0.78);
        stableWindows = 0;
        lastReduction = now;
      } else {
        stableWindows = fps > 58 ? stableWindows + 1 : 0;
        if (stableWindows >= 6 && now - lastReduction > 8000) {
          renderer.pixelBudget = Math.min(1900000, renderer.pixelBudget * 1.08);
          stableWindows = 0;
        }
      }
      samples = 0;
      windowStart = now;
    }
  }
  document.addEventListener('visibilitychange', () => { last = 0; windowStart = 0; samples = 0; });
  canvas.dataset.ready = 'true';
  // Performance and camera state can be inspected without putting controls over the scene.
  window.marshStatus = () => ({fps, width:canvas.width, height:canvas.height, frames:renderer.frameCount,
    clumps:renderer.meshes.reeds.visibleCount, yaw:camera.yaw, distance:camera.distance, target:[...camera.target]});
  requestAnimationFrame(tick);
}
canvas.addEventListener('webglcontextrestored', () => location.reload());
canvas.addEventListener('webglcontextlost', event => event.preventDefault());
start().catch(error => {
  console.error(error);
  const message = document.createElement('p');
  message.id = 'issue';
  message.role = 'alert';
  message.textContent = 'The marsh could not start. Enable WebGL 2 and reload this page.';
  document.body.append(message);
});
