/* Petalbrook 3D — input (joystick, buttons, keyboard, camera drag) and boot loop */

const Input = {
  x: 0, y: 0, mag: 0,
  keys: { up: false, down: false, left: false, right: false },
  joyPointer: null
};

function bindInput() {
  const joy = document.getElementById('joystick');
  const knob = document.getElementById('joy-knob');
  function joyMove(e) {
    const r = joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width / 2 - 12;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.left = (35 + dx) + 'px';
    knob.style.top = (35 + dy) + 'px';
    const nl = Math.hypot(dx, dy);
    Input.mag = Math.min(1, nl / max);
    if (Input.mag > 0.12) { Input.x = dx / (max || 1); Input.y = dy / (max || 1); }
    else { Input.x = 0; Input.y = 0; Input.mag = 0; }
  }
  function joyEnd() {
    Input.x = 0; Input.y = 0; Input.mag = 0;
    knob.style.left = '35px'; knob.style.top = '35px';
    Input.joyPointer = null;
  }
  joy.addEventListener('pointerdown', (e) => { Input.joyPointer = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === Input.joyPointer) joyMove(e); });
  joy.addEventListener('pointerup', (e) => { if (e.pointerId === Input.joyPointer) joyEnd(); });
  joy.addEventListener('pointercancel', joyEnd);

  document.getElementById('btn-a').addEventListener('click', () => { Audio.ensure(); Game.interact(); });
  document.getElementById('btn-b').addEventListener('click', () => { Audio.ensure(); Game.useTool(); });
  document.getElementById('btn-tool').addEventListener('click', () => { Audio.ensure(); Game.cycleTool(); });

  // camera orbit: drag on the canvas
  const canvas = document.getElementById('game');
  let camPointer = null, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', (e) => { camPointer = e.pointerId; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== camPointer || !Game.G) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    Game.G.camYaw -= dx * 0.008;
    Game.G.camPitch = Math.max(0.15, Math.min(1.25, Game.G.camPitch + dy * 0.006));
  });
  canvas.addEventListener('pointerup', (e) => { if (e.pointerId === camPointer) camPointer = null; });
  canvas.addEventListener('pointercancel', () => { camPointer = null; });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'w'].includes(k)) Input.keys.up = true;
    if (['arrowdown', 's'].includes(k)) Input.keys.down = true;
    if (['arrowleft', 'a'].includes(k)) Input.keys.left = true;
    if (['arrowright', 'd'].includes(k)) Input.keys.right = true;
    if (k === 'e' || k === ' ') { Audio.ensure(); Game.interact(); e.preventDefault(); }
    if (k === 'f') { Audio.ensure(); Game.useTool(); }
    if (k === 'q') { Audio.ensure(); Game.cycleTool(); }
    if (k === 'i') UI.openInventory();
    if (k === 'c') UI.openCraft();
    if (k === 'escape') {
      const modalOpen = !document.getElementById('modal').classList.contains('hidden');
      const dlgOpen = !document.getElementById('dialog').classList.contains('hidden');
      if (modalOpen) UI.closeModal();
      else if (dlgOpen) UI.closeDialog();
      else if (Game.G && Game.G.screen === 'game') { Game.paused = !Game.paused; if (Game.paused) UI.show('pause'); else UI.hideScreens(); }
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'w'].includes(k)) Input.keys.up = false;
    if (['arrowdown', 's'].includes(k)) Input.keys.down = false;
    if (['arrowleft', 'a'].includes(k)) Input.keys.left = false;
    if (['arrowright', 'd'].includes(k)) Input.keys.right = false;
  });

  const unlock = () => { Audio.ensure(); if (Game.G && Game.G.screen === 'game') Audio.startMusic(); window.removeEventListener('pointerdown', unlock); };
  window.addEventListener('pointerdown', unlock);
}

window.addEventListener('DOMContentLoaded', () => {
  // surface any runtime error on screen (helps debugging on mobile)
  window.addEventListener('error', (e) => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#a03030;color:#fff;font:12px monospace;padding:6px;z-index:999;white-space:pre-wrap';
    d.textContent = 'Error: ' + e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno;
    document.body.appendChild(d);
  });
  UI.init();
  bindInput();
  UI.pickGender('girl');
  const canvas = document.getElementById('game');
  Game.R = Renderer;
  Renderer.init(canvas, 480, 270);
  // animated title backdrop: render the village slowly orbiting
  World3D.buildVillage();
  const bgG = { scene: 'village', hour: 10, timeSec: 0, player: { x: 64, z: 42, yaw: 0, moving: false, appearance: { skin: '#f5cfa8', hair: '#7a4a2a', color: '#e08bb0', gender: 'female' } }, npcs: [], tilled: {}, crops: {}, placed: [], camYaw: 0, camPitch: 0.5 };
  Game.G = null;
  UI.show('title');
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!Game.G || Game.G.screen !== 'game') {
      bgG.timeSec += dt;
      bgG.camYaw += dt * 0.08;
      const eye = [64 - Math.sin(bgG.camYaw) * 16, 9, 42 - Math.cos(bgG.camYaw) * 16];
      const env = World3D.envFor(10, bgG.timeSec, eye);
      Renderer.begin(env);
      Game.renderVillage(Renderer, env, bgG);
      Renderer.render({ eye, target: [64, 2, 42], fov: 1.0 });
    } else {
      Game.frame(dt);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
});
