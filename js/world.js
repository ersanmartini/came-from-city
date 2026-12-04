/* Petalbrook — world: maps, tiles, objects, rendering, day/night, particles */

const TILE = 32;

const World = {
  fx: [],

  hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; },

  buildVillage() {
    const W = 64, H = 44;
    const tiles = [];
    for (let y = 0; y < H; y++) { tiles.push(new Array(W).fill(0)); }
    const M = { name: 'village', w: W, h: H, tiles, objects: [], doors: [], npcs: [],
                farm: { x0: 13, y0: 29, x1: 20, y1: 34 } };

    // paths
    for (let x = 8; x <= 56; x++) { tiles[20][x] = 1; tiles[21][x] = 1; }
    for (let y = 6; y <= 36; y++) { tiles[y][31] = 1; tiles[y][32] = 1; }
    for (let y = 17; y <= 23; y++) for (let x = 28; x <= 36; x++) tiles[y][x] = 1;

    // pond
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - 54) / 4.2, dy = (y - 32) / 2.6;
      if (dx * dx + dy * dy < 1) tiles[y][x] = 2;
    }

    const reserved = (x, y) => {
      if (x < 8 || y < 5 || x > 57 || y > 37) return true;
      if (tiles[y] && tiles[y][x] === 1) return true;
      if (tiles[y] && tiles[y][x] === 2) return true;
      if (x >= 28 && x <= 36 && y >= 17 && y <= 23) return true; // plaza
      if (x >= 3 && x <= 10 && y >= 27 && y <= 33) return true;   // home
      if (x >= 11 && x <= 22 && y >= 27 && y <= 36) return true;  // farm
      if (x >= 49 && x <= 57 && y >= 5 && y <= 12) return true;   // shop
      const houses = [[14, 8], [24, 8], [42, 10], [50, 22], [12, 16], [38, 28]];
      for (const [hx, hy] of houses) if (x >= hx - 1 && x <= hx + 6 && y >= hy - 1 && y <= hy + 5) return true;
      return false;
    };

    // border trees
    for (let x = 0; x < W; x++) { M.objects.push({ type: 'tree', x, y: 0, w: 1, h: 1, hp: 3 }); M.objects.push({ type: 'tree', x, y: H - 1, w: 1, h: 1, hp: 3 }); }
    for (let y = 1; y < H - 1; y++) { M.objects.push({ type: 'tree', x: 0, y, w: 1, h: 1, hp: 3 }); M.objects.push({ type: 'tree', x: W - 1, y, w: 1, h: 1, hp: 3 }); }

    // scatter trees / rocks / flowers / weeds
    let placed = 0, guard = 0;
    while (placed < 46 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(placed, guard) * (W - 4));
      const y = 2 + Math.floor(this.hash(guard, placed) * (H - 4));
      if (reserved(x, y)) continue;
      M.objects.push({ type: 'tree', x, y, w: 1, h: 1, hp: 3 });
      placed++;
    }
    placed = 0; guard = 0;
    while (placed < 12 && guard++ < 600) {
      const x = 2 + Math.floor(this.hash(guard * 3, placed * 7) * (W - 4));
      const y = 2 + Math.floor(this.hash(placed * 11, guard * 5) * (H - 4));
      if (reserved(x, y)) continue;
      M.objects.push({ type: 'rock', x, y, w: 1, h: 1, hp: 3 });
      placed++;
    }
    placed = 0; guard = 0;
    while (placed < 30 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(guard, placed * 13) * (W - 4));
      const y = 2 + Math.floor(this.hash(placed * 17, guard) * (H - 4));
      if (reserved(x, y)) continue;
      M.objects.push({ type: 'flower', x, y, w: 1, h: 1, color: ['#ff9ec6', '#ffe36e', '#c9a8ff', '#ff8a6e', '#ffffff'][Math.floor(this.hash(x, y) * 5)] });
      placed++;
    }
    placed = 0; guard = 0;
    while (placed < 18 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(placed * 3, guard * 7) * (W - 4));
      const y = 2 + Math.floor(this.hash(guard * 13, placed) * (H - 4));
      if (reserved(x, y)) continue;
      M.objects.push({ type: 'weed', x, y, w: 1, h: 1 });
      placed++;
    }

    // houses
    const houses = [[14, 8], [24, 8], [42, 10], [50, 22], [12, 16], [38, 28]];
    houses.forEach(([hx, hy], i) => {
      M.objects.push({ type: 'house', x: hx, y: hy, w: 5, h: 4, hue: ['#d98a6a', '#8ab0d9', '#d9c06a', '#a8d98a', '#c98ad9', '#d9a88a'][i] });
      M.doors.push({ x: hx + 2, y: hy + 4, kind: 'npc', label: 'Knock' });
    });
    // player home
    M.objects.push({ type: 'house', x: 4, y: 28, w: 6, h: 4, hue: '#e8b04a', player: true });
    M.doors.push({ x: 6, y: 32, kind: 'home', label: 'Enter home' });
    // shop
    M.objects.push({ type: 'shop', x: 50, y: 6, w: 7, h: 5 });
    M.doors.push({ x: 53, y: 11, kind: 'shop', label: "Marla's Market" });
    // fountain
    M.objects.push({ type: 'fountain', x: 30, y: 19, w: 3, h: 3 });
    // farm fence with gate
    const f = M.farm;
    for (let x = f.x0 - 1; x <= f.x1 + 1; x++) {
      M.objects.push({ type: 'fence', x, y: f.y0 - 1, w: 1, h: 1 });
      if (x !== 16 && x !== 17) M.objects.push({ type: 'fence', x, y: f.y1 + 1, w: 1, h: 1 });
    }
    for (let y = f.y0; y <= f.y1; y++) {
      M.objects.push({ type: 'fence', x: f.x0 - 1, y, w: 1, h: 1 });
      M.objects.push({ type: 'fence', x: f.x1 + 1, y, w: 1, h: 1 });
    }
    return M;
  },

  buildHome() {
    const W = 22, H = 15;
    const tiles = [];
    for (let y = 0; y < H; y++) {
      const row = [];
      for (let x = 0; x < W; x++) row.push((x === 0 || y === 0 || x === W - 1 || y === H - 1) ? 4 : 3);
      tiles.push(row);
    }
    const M = { name: 'home', w: W, h: H, tiles, objects: [], doors: [], npcs: [] };
    M.objects.push({ type: 'bed', x: 2, y: 1, w: 3, h: 2 });
    M.objects.push({ type: 'computer', x: 8, y: 1, w: 2, h: 1 });
    M.objects.push({ type: 'workbench', x: 18, y: 1, w: 3, h: 2 });
    M.objects.push({ type: 'table', x: 10, y: 8, w: 3, h: 2 });
    M.objects.push({ type: 'rug', x: 6, y: 6, w: 8, h: 5 });
    M.doors.push({ x: 10, y: 14, kind: 'exit', label: 'Go outside' });
    return M;
  },

  objAt(map, tx, ty) {
    for (const o of map.objects) if (tx >= o.x && tx < o.x + o.w && ty >= o.y && ty < o.y + o.h) return o;
    return null;
  },

  solidAt(map, px, py) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
    const t = map.tiles[ty][tx];
    if (t === 2 || t === 4) return true;
    const o = this.objAt(map, tx, ty);
    if (o && !o.gone && ['tree', 'rock', 'house', 'shop', 'fountain', 'fence', 'bed', 'computer', 'workbench', 'table'].includes(o.type)) return true;
    return false;
  },

  rectFree(map, px, py, w, h) {
    return !this.solidAt(map, px, py) && !this.solidAt(map, px + w - 1, py) &&
           !this.solidAt(map, px, py + h - 1) && !this.solidAt(map, px + w - 1, py + h - 1);
  },

  addFx(x, y, color, text) {
    this.fx.push({ x, y, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 30,
                   life: 1, color, text: text || null, size: 14 });
  },
  updateFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt * 1.2;
      if (p.life <= 0) this.fx.splice(i, 1);
    }
  },

  darkness(hour) {
    // hour 6..26 ; 0 = day, up to .5 = night
    if (hour < 17) return 0;
    if (hour < 20) return (hour - 17) / 3 * 0.28;
    if (hour < 24) return 0.28 + (hour - 20) / 4 * 0.22;
    return 0.5;
  },

  draw(ctx, G, cam) {
    const map = G.map;
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    // tiles
    const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
    const x1 = Math.min(map.w - 1, Math.ceil((cam.x + ctx.canvas.width) / TILE));
    const y1 = Math.min(map.h - 1, Math.ceil((cam.y + ctx.canvas.height) / TILE));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.drawTile(ctx, map, x, y, G.timeSec);
    // tilled + crops on village farm
    if (map.name === 'village') this.drawFarm(ctx, G);
    // objects sorted by y
    const objs = map.objects.slice().sort((a, b) => (a.y + a.h) - (b.y + b.h));
    for (const o of objs) if (!o.gone && o.x + o.w >= x0 && o.x <= x1 && o.y + o.h >= y0 && o.y <= y1) this.drawObject(ctx, o, G.timeSec);
    // npcs
    for (const n of map.npcs) { if (!n.hidden) this.drawCharacter(ctx, n.x, n.y, n.dir, n.moving, G.timeSec, n); }
    // player
    if (G.player) this.drawCharacter(ctx, G.player.x, G.player.y, G.player.dir, G.player.moving, G.timeSec, G.player.appearance);
    // fx
    for (const p of this.fx) {
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.text) {
        ctx.fillStyle = p.color; ctx.font = 'bold 14px Trebuchet MS';
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // night overlay
    const d = this.darkness(G.hour);
    if (d > 0) {
      ctx.fillStyle = `rgba(20,25,70,${d})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      if (d > 0.3) this.drawFireflies(ctx, G.timeSec);
    }
    if (map.name === 'village' && G.festivalDecor) this.drawBunting(ctx, cam);
  },

  drawTile(ctx, map, x, y, t) {
    const px = x * TILE, py = y * TILE, v = this.hash(x, y);
    const tt = map.tiles[y][x];
    if (tt === 0) {
      ctx.fillStyle = v > 0.5 ? '#7cc468' : '#76bd62';
      ctx.fillRect(px, py, TILE, TILE);
      if (v > 0.82) { ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(px + 6, py + 8, 3, 3); ctx.fillRect(px + 20, py + 20, 3, 3); }
    } else if (tt === 1) {
      ctx.fillStyle = v > 0.5 ? '#d9c49a' : '#d2bc90';
      ctx.fillRect(px, py, TILE, TILE);
      if (v > 0.7) { ctx.fillStyle = 'rgba(120,100,60,.25)'; ctx.fillRect(px + 10, py + 14, 5, 3); }
    } else if (tt === 2) {
      const w = Math.sin(t * 1.5 + x * 0.8 + y) * 0.5 + 0.5;
      ctx.fillStyle = `rgb(${70 + w * 20},${150 + w * 30},${215 + w * 25})`;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      ctx.fillRect(px + 4 + w * 8, py + 10, 10, 2);
    } else if (tt === 3) {
      ctx.fillStyle = v > 0.5 ? '#c99a5e' : '#c2915a';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = 'rgba(90,60,30,.18)';
      ctx.fillRect(px, py + 15, TILE, 2);
    } else if (tt === 4) {
      ctx.fillStyle = '#8a7a6a';
      ctx.fillRect(px, py, TILE, TILE);
    }
  },

  drawFarm(ctx, G) {
    const f = G.map.farm;
    for (const key of Object.keys(G.tilled)) {
      const [x, y] = key.split(',').map(Number);
      const px = x * TILE, py = y * TILE;
      ctx.fillStyle = G.tilled[key] ? '#7a5230' : '#8a5f38';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = 'rgba(0,0,0,.15)';
      ctx.fillRect(px + 6, py + 10, TILE - 12, 3);
      ctx.fillRect(px + 6, py + 20, TILE - 12, 3);
    }
    for (const key of Object.keys(G.crops)) {
      const c = G.crops[key];
      const [x, y] = key.split(',').map(Number);
      const px = x * TILE + TILE / 2, py = y * TILE + TILE - 6;
      const crop = CROPS[c.crop];
      const prog = Math.min(1, c.stage / crop.days);
      const s = 6 + prog * 14;
      ctx.fillStyle = '#3f8f3a';
      ctx.beginPath(); ctx.arc(px - 4, py - s * 0.4, 4 + prog * 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 4, py - s * 0.4, 4 + prog * 3, 0, 7); ctx.fill();
      if (prog >= 1) {
        ctx.fillStyle = crop.color;
        ctx.beginPath(); ctx.arc(px, py - s * 0.5, s * 0.55, 0, 7); ctx.fill();
      }
      if (c.watered) { ctx.fillStyle = 'rgba(80,140,255,.5)'; ctx.fillRect(x * TILE + 4, y * TILE + TILE - 6, TILE - 8, 3); }
    }
  },

  drawObject(ctx, o, t) {
    const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
    if (o.type === 'tree') {
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(px + 12, py + 20, 8, 12);
      ctx.fillStyle = '#3f8f3a'; ctx.beginPath(); ctx.arc(px + 16, py + 14, 14, 0, 7); ctx.fill();
      ctx.fillStyle = '#57a84e'; ctx.beginPath(); ctx.arc(px + 12, py + 10, 9, 0, 7); ctx.fill();
    } else if (o.type === 'rock') {
      ctx.fillStyle = '#9aa0a8'; ctx.beginPath();
      ctx.moveTo(px + 4, py + 28); ctx.lineTo(px + 8, py + 12); ctx.lineTo(px + 20, py + 6);
      ctx.lineTo(px + 28, py + 16); ctx.lineTo(px + 26, py + 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(px + 12, py + 10, 6, 4);
    } else if (o.type === 'fence') {
      ctx.fillStyle = '#a87c4a';
      ctx.fillRect(px + 2, py + 8, w - 4, 6); ctx.fillRect(px + 2, py + 20, w - 4, 6);
      ctx.fillRect(px + 3, py + 4, 5, h - 8); ctx.fillRect(px + w - 8, py + 4, 5, h - 8);
    } else if (o.type === 'flower') {
      ctx.strokeStyle = '#3f8f3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + 16, py + 30); ctx.lineTo(px + 16, py + 18); ctx.stroke();
      ctx.fillStyle = o.color;
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.arc(px + 16 + Math.cos(a) * 5, py + 14 + Math.sin(a) * 5, 3.5, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.arc(px + 16, py + 14, 3, 0, 7); ctx.fill();
    } else if (o.type === 'weed') {
      ctx.strokeStyle = '#4a7a35'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(px + 10 + i * 6, py + 30); ctx.quadraticCurveTo(px + 8 + i * 7, py + 18, px + 12 + i * 5, py + 10 + i * 3); ctx.stroke(); }
    } else if (o.type === 'house' || o.type === 'shop') {
      ctx.fillStyle = o.type === 'shop' ? '#7a9cc4' : o.hue;
      ctx.fillRect(px, py + h * 0.3, w, h * 0.7);
      ctx.fillStyle = o.type === 'shop' ? '#5a7ca4' : shade(o.hue, -30);
      ctx.beginPath(); ctx.moveTo(px - 4, py + h * 0.35); ctx.lineTo(px + w / 2, py - 2); ctx.lineTo(px + w + 4, py + h * 0.35); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8e8'; ctx.fillRect(px + 6, py + h * 0.45, 10, 10);
      ctx.fillRect(px + w - 16, py + h * 0.45, 10, 10);
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(px + w / 2 - 7, py + h * 0.55, 14, h * 0.45);
      if (o.type === 'shop') { ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Trebuchet MS'; ctx.fillText("MARLA'S", px + 8, py + h * 0.28); }
    } else if (o.type === 'fountain') {
      ctx.fillStyle = '#b8c4cc'; ctx.beginPath(); ctx.ellipse(px + w / 2, py + h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#6ec6ff'; ctx.beginPath(); ctx.ellipse(px + w / 2, py + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, 7); ctx.fill();
      const wob = Math.sin(t * 3) * 3;
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(px + w / 2 - 2, py + h / 2 - 14 + wob, 4, 12);
    } else if (o.type === 'bed') {
      ctx.fillStyle = '#a87c4a'; ctx.fillRect(px, py + 6, w, h - 6);
      ctx.fillStyle = '#e86a8a'; ctx.fillRect(px + 3, py + 9, w - 6, h - 14);
      ctx.fillStyle = '#fff8e8'; ctx.fillRect(px + 3, py + 9, 12, h - 14);
    } else if (o.type === 'computer') {
      ctx.fillStyle = '#8a6a4a'; ctx.fillRect(px, py + 14, w, h - 14);
      ctx.fillStyle = '#2b3a55'; ctx.fillRect(px + 4, py, w - 8, 16);
      ctx.fillStyle = `rgba(110,198,255,${0.5 + Math.sin(t * 2) * 0.3})`; ctx.fillRect(px + 7, py + 3, w - 14, 10);
    } else if (o.type === 'workbench') {
      ctx.fillStyle = '#a87c4a'; ctx.fillRect(px, py + 10, w, h - 10);
      ctx.fillStyle = '#c9a86a'; ctx.fillRect(px + 4, py + 6, w - 8, 8);
      ctx.fillStyle = '#555'; ctx.fillRect(px + w / 2 - 4, py + 16, 8, 6);
    } else if (o.type === 'table') {
      ctx.fillStyle = '#a87c4a'; ctx.fillRect(px + 4, py + 6, w - 8, h - 12);
      ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.arc(px + w / 2, py + h / 2 - 2, 6, 0, 7); ctx.fill();
    } else if (o.type === 'rug') {
      ctx.fillStyle = 'rgba(224,138,176,.45)'; roundRect(ctx, px + 4, py + 4, w - 8, h - 8, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    } else if (o.type === 'scarecrow') {
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(px + 14, py + 14, 4, 18);
      ctx.fillStyle = '#e8c46a'; ctx.fillRect(px + 6, py + 14, w - 12, 8);
      ctx.fillStyle = '#e8a04a'; ctx.beginPath(); ctx.arc(px + 16, py + 10, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#333'; ctx.fillRect(px + 13, py + 8, 2, 2); ctx.fillRect(px + 18, py + 8, 2, 2);
    } else if (o.type === 'wifi') {
      ctx.fillStyle = '#3a3f4a'; roundRect(ctx, px + 6, py + 12, w - 12, h - 14, 4); ctx.fill();
      ctx.strokeStyle = '#6ec6ff'; ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(px + w / 2, py + h - 8, i * 5, Math.PI, 0); ctx.stroke(); }
    }
  },

  drawCharacter(ctx, x, y, dir, moving, t, app) {
    const bob = moving ? Math.sin(t * 10) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(x + 16, y + 30, 11, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = app.color;
    roundRect(ctx, x + 7, y + 16 + bob, 18, 15, 5); ctx.fill();
    ctx.fillStyle = app.skin;
    ctx.beginPath(); ctx.arc(x + 16, y + 10 + bob, 9, 0, 7); ctx.fill();
    ctx.fillStyle = app.hair;
    ctx.beginPath(); ctx.arc(x + 16, y + 7 + bob, 9, Math.PI, 0); ctx.fill();
    if (app.gender === 'female') { ctx.fillRect(x + 6, y + 8 + bob, 4, 10); ctx.fillRect(x + 22, y + 8 + bob, 4, 10); }
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(x + 12, y + 10 + bob, 2.5, 3); ctx.fillRect(x + 18, y + 10 + bob, 2.5, 3);
    ctx.fillStyle = 'rgba(255,120,140,.5)';
    ctx.fillRect(x + 9, y + 14 + bob, 3, 2); ctx.fillRect(x + 20, y + 14 + bob, 3, 2);
  },

  drawFireflies(ctx, t) {
    for (let i = 0; i < 14; i++) {
      const x = (this.hash(i, 7) * 960 + Math.sin(t * 0.7 + i) * 40 + 960) % 960;
      const y = (this.hash(i, 13) * 540 + Math.cos(t * 0.5 + i * 2) * 30 + 540) % 540;
      const a = 0.4 + Math.sin(t * 2 + i * 3) * 0.4;
      ctx.fillStyle = `rgba(255,240,150,${Math.max(0, a)})`;
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill();
    }
  },

  drawBunting(ctx, cam) {
    const y = 17 * TILE - cam.y + 6;
    const colors = ['#ff8a6e', '#ffe36e', '#8fd48f', '#8ec6ff', '#e08bb0'];
    for (let i = 0; i < 10; i++) {
      const x = (28 + i * 0.9) * TILE - cam.x;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + 7, y + 14); ctx.closePath(); ctx.fill();
    }
  }
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
