/* Petalbrook — input (touch joystick + buttons + keyboard) and boot loop */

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

  // audio unlock on first touch
  const unlock = () => { Audio.ensure(); if (Game.G && Game.G.screen === 'game') Audio.startMusic(); window.removeEventListener('pointerdown', unlock); };
  window.addEventListener('pointerdown', unlock);
}

window.addEventListener('DOMContentLoaded', () => {
  UI.init();
  bindInput();
  UI.pickGender('girl');
  UI.show('title');
  // animated village backdrop behind the title/menu screens
  const titleBg = {
    map: World.buildVillage(), timeSec: 0, hour: 11, festivalDecor: true,
    player: null, npcs: [], tilled: {}, crops: {}, fx: []
  };
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!Game.G || Game.G.screen !== 'game') {
      titleBg.timeSec += dt;
      const ctx = UI.ctx;
      const pan = (Math.sin(titleBg.timeSec * 0.05) * 0.5 + 0.5) * (titleBg.map.w * TILE - ctx.canvas.width);
      const camY = Math.max(0, Math.min(titleBg.map.h * TILE - ctx.canvas.height, 8 * TILE));
      World.draw(ctx, titleBg, { x: pan, y: camY });
    } else {
      Game.frame(dt);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
});
