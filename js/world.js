/* Petalbrook — world: maps, tiles, objects, pixel-art rendering, day/night, particles */

const TILE = 16;

const World = {
  fx: [],

  hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; },

  buildVillage() {
    const W = 64, H = 44;
    const tiles = [];
    for (let y = 0; y < H; y++) { tiles.push(new Array(W).fill(0)); }
    const M = { name: 'village', w: W, h: H, tiles, objects: [], doors: [], npcs: [],
                farm: { x0: 13, y0: 29, x1: 20, y1: 34 } };

    for (let x = 8; x <= 56; x++) { tiles[20][x] = 1; tiles[21][x] = 1; }
    for (let y = 6; y <= 36; y++) { tiles[y][31] = 1; tiles[y][32] = 1; }
    for (let y = 17; y <= 23; y++) for (let x = 28; x <= 36; x++) tiles[y][x] = 1;

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - 54) / 4.2, dy = (y - 32) / 2.6;
      if (dx * dx + dy * dy < 1) tiles[y][x] = 2;
    }

    const reserved = (x, y) => {
      if (x < 8 || y < 5 || x > 57 || y > 37) return true;
      if (tiles[y] && tiles[y][x] === 1) return true;
      if (tiles[y] && tiles[y][x] === 2) return true;
      if (x >= 28 && x <= 36 && y >= 17 && y <= 23) return true;
      if (x >= 3 && x <= 10 && y >= 27 && y <= 33) return true;
      if (x >= 11 && x <= 22 && y >= 27 && y <= 36) return true;
      if (x >= 49 && x <= 57 && y >= 5 && y <= 12) return true;
      const houses = [[14, 8], [24, 8], [42, 10], [50, 22], [12, 16], [38, 28]];
      for (const [hx, hy] of houses) if (x >= hx - 1 && x <= hx + 6 && y >= hy - 1 && y <= hy + 5) return true;
      return false;
    };

    for (let x = 0; x < W; x++) { M.objects.push({ type: 'tree', x, y: 0, w: 1, h: 1, hp: 3 }); M.objects.push({ type: 'tree', x, y: H - 1, w: 1, h: 1, hp: 3 }); }
    for (let y = 1; y < H - 1; y++) { M.objects.push({ type: 'tree', x: 0, y, w: 1, h: 1, hp: 3 }); M.objects.push({ type: 'tree', x: W - 1, y, w: 1, h: 1, hp: 3 }); }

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

    const houses = [[14, 8], [24, 8], [42, 10], [50, 22], [12, 16], [38, 28]];
    houses.forEach(([hx, hy], i) => {
      M.objects.push({ type: 'house', x: hx, y: hy, w: 5, h: 4, hue: ['#d98a6a', '#8ab0d9', '#d9c06a', '#a8d98a', '#c98ad9', '#d9a88a'][i] });
      M.doors.push({ x: hx + 2, y: hy + 4, kind: 'npc', label: 'Knock' });
    });
    M.objects.push({ type: 'house', x: 4, y: 28, w: 6, h: 4, hue: '#e8b04a', player: true });
    M.doors.push({ x: 6, y: 32, kind: 'home', label: 'Enter home' });
    M.objects.push({ type: 'shop', x: 50, y: 6, w: 7, h: 5 });
    M.doors.push({ x: 53, y: 11, kind: 'shop', label: "Marla's Market" });
    M.objects.push({ type: 'fountain', x: 30, y: 19, w: 3, h: 3 });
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
    this.fx.push({ x, y, vx: (Math.random() - 0.5) * 20, vy: -25 - Math.random() * 20,
                   life: 1, color, text: text || null });
  },
  updateFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.life -= dt * 1.2;
      if (p.life <= 0) this.fx.splice(i, 1);
    }
  },

  darkness(hour) {
    if (hour < 17) return 0;
    if (hour < 20) return (hour - 17) / 3 * 0.28;
    if (hour < 24) return 0.28 + (hour - 20) / 4 * 0.22;
    return 0.5;
  },

  draw(ctx, G, cam) {
    const map = G.map;
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
    const x1 = Math.min(map.w - 1, Math.ceil((cam.x + ctx.canvas.width) / TILE));
    const y1 = Math.min(map.h - 1, Math.ceil((cam.y + ctx.canvas.height) / TILE));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.drawTile(ctx, map, x, y, G.timeSec);
    if (map.name === 'village') { this.drawFarm(ctx, G); if (G.hour >= 6 && G.hour < 19) this.drawButterflies(ctx, cam, G.timeSec); }
    const objs = map.objects.slice().sort((a, b) => (a.y + a.h) - (b.y + b.h));
    for (const o of objs) if (!o.gone && o.x + o.w >= x0 && o.x <= x1 && o.y + o.h >= y0 && o.y <= y1) this.drawObject(ctx, o, G);
    for (const n of map.npcs) { if (!n.hidden) this.drawCharacter(ctx, n.x, n.y, n.dir, n.moving, G.timeSec, n); }
    if (G.player) this.drawCharacter(ctx, G.player.x, G.player.y, G.player.dir, G.player.moving, G.timeSec, G.player.appearance);
    for (const p of this.fx) {
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.text) {
        ctx.fillStyle = p.color; ctx.font = 'bold 8px monospace';
        ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    const d = this.darkness(G.hour);
    if (d > 0) {
      // warm lantern glow around the fountain at night
      if (map.name === 'village' && d > 0.2) {
        const fx = 32 * TILE - cam.x, fy = 20 * TILE - cam.y;
        for (let r = 5; r >= 1; r--) {
          ctx.fillStyle = `rgba(255,214,110,${0.05 * (6 - r) * d})`;
          ctx.fillRect(fx - r * 8, fy - r * 8, r * 16, r * 16);
        }
      }
      ctx.fillStyle = `rgba(20,25,70,${d})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      if (d > 0.3) this.drawFireflies(ctx, G.timeSec, ctx.canvas.width, ctx.canvas.height);
    }
    if (map.name === 'village' && G.festivalDecor) this.drawBunting(ctx, cam, ctx.canvas.width);
  },

  drawTile(ctx, map, x, y, t) {
    const px = x * TILE, py = y * TILE, v = this.hash(x, y);
    const tt = map.tiles[y][x];
    const P = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(px + dx, py + dy, w, h); };
    if (tt === 0) {
      P(0, 0, 16, 16, v > 0.5 ? '#7cc468' : '#76bd62');
      P(Sprites.tilePixel(x, y, 1), Sprites.tilePixel(x, y, 2), 2, 2, '#8fd47a');
      if (v > 0.85) P(Sprites.tilePixel(x, y, 3), Sprites.tilePixel(x, y, 4), 2, 1, '#6db35a');
      if (v > 0.92) { // swaying grass tuft
        const sway = Math.sin(t * 2 + x * 1.3 + y) > 0 ? 1 : 0;
        P(4 + sway, 10, 1, 4, '#5da84e'); P(6 - sway, 11, 1, 3, '#6fbf5e'); P(8 + sway, 10, 1, 4, '#5da84e');
      }
    } else if (tt === 1) {
      P(0, 0, 16, 16, v > 0.5 ? '#d9c49a' : '#d2bc90');
      P(Sprites.tilePixel(x, y, 1), Sprites.tilePixel(x, y, 2), 3, 2, '#c4ac7e');
      if (v > 0.7) P(Sprites.tilePixel(x, y, 3), Sprites.tilePixel(x, y, 4), 2, 2, '#e2d0a8');
    } else if (tt === 2) {
      const w = Math.floor(Math.sin(t * 1.5 + x * 0.8 + y) * 2 + 2);
      P(0, 0, 16, 16, '#4696d7');
      P(2 + w, 4, 8, 1, '#7cc4ef'); P(6 - w, 10, 6, 1, '#a8dcff'); P(3, 13, 5, 1, '#7cc4ef');
      if (v > 0.75 && Math.sin(t * 2.2 + x * 2 + y * 3) > 0.6) { P(Sprites.tilePixel(x, y, 5), Sprites.tilePixel(x, y, 6), 2, 1, '#eaf7ff'); }
    } else if (tt === 3) {
      P(0, 0, 16, 16, v > 0.5 ? '#c99a5e' : '#c2915a');
      P(0, 7, 16, 1, '#a87c4a'); P(0, 15, 16, 1, '#a87c4a');
      P(7, 0, 1, 7, '#b8894f'); P(3, 8, 1, 8, '#b8894f');
    } else if (tt === 4) {
      P(0, 0, 16, 16, '#8a7a6a');
      P(0, 0, 16, 2, '#6e6055'); P(2, 4, 4, 3, '#7a6c60'); P(9, 9, 5, 4, '#7a6c60'); P(3, 12, 6, 3, '#6e6055');
    }
  },

  drawFarm(ctx, G) {
    const f = G.map.farm;
    for (const key of Object.keys(G.tilled)) {
      const [x, y] = key.split(',').map(Number);
      const px = x * TILE, py = y * TILE;
      ctx.fillStyle = G.tilled[key] ? '#6e4526' : '#8a5f38';
      ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.fillRect(px + 3, py + 5, TILE - 6, 1); ctx.fillRect(px + 3, py + 10, TILE - 6, 1);
    }
    for (const key of Object.keys(G.crops)) {
      const c = G.crops[key];
      const [x, y] = key.split(',').map(Number);
      const px = x * TILE, py = y * TILE;
      const crop = CROPS[c.crop];
      const prog = Math.min(1, c.stage / crop.days);
      const s = 2 + Math.round(prog * 5);
      ctx.fillStyle = '#3f8f3a';
      ctx.fillRect(px + 3, py + 14 - s, 3, s); ctx.fillRect(px + 10, py + 14 - s, 3, s);
      ctx.fillRect(px + 5, py + 12 - s, 6, 3);
      if (prog >= 1) {
        ctx.fillStyle = crop.color;
        ctx.fillRect(px + 4, py + 8 - s, 8, 6);
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.fillRect(px + 5, py + 9 - s, 3, 2);
      }
      if (c.watered) { ctx.fillStyle = '#5aa8ff'; ctx.fillRect(px + 2, py + 14, TILE - 4, 1); }
    }
  },

  drawObject(ctx, o, G) {
    const t = G.timeSec;
    const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
    const P = (dx, dy, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(px + dx, py + dy, ww, hh); };
    const night = G.hour >= 19 || G.hour < 6;
    if (o.type === 'tree' || o.type === 'rock' || o.type === 'flower' || o.type === 'weed' || o.type === 'fence') {
      Sprites.drawProp(ctx, o.type, px, py, t, o.color);
    } else if (o.type === 'house' || o.type === 'shop') {
      const wall = o.type === 'shop' ? '#7a9cc4' : o.hue;
      const roof = o.type === 'shop' ? '#5a7ca4' : shade(o.hue, -30);
      P(0, h * 0.3, w, h * 0.7, wall);
      P(0, h * 0.3, w, 2, shade(wall, -20));
      P(0, h * 0.3, 2, h * 0.7, shade(wall, -15)); P(w - 2, h * 0.3, 2, h * 0.7, shade(wall, -15));
      // roof (stepped pixel triangle) + chimney
      P(-2, h * 0.3 - 2, w + 4, 3, roof);
      P(2, h * 0.3 - 5, w - 4, 3, roof);
      P(w / 2 - 4, h * 0.3 - 8, 8, 3, roof);
      P(w - 10, h * 0.3 - 10, 4, 4, '#8a5a4a');
      // chimney smoke
      for (let i = 0; i < 3; i++) {
        const sy = ((t * 6 + i * 7) % 14);
        ctx.fillStyle = `rgba(220,220,225,${0.5 - sy * 0.03})`;
        ctx.fillRect(px + w - 9 + Math.sin(t + i) * 2, py + h * 0.3 - 11 - sy, 2, 2);
      }
      const win = night ? '#ffd76e' : '#fff8e8';
      P(4, h * 0.45, 5, 5, win); P(w - 9, h * 0.45, 5, 5, win);
      P(6, h * 0.45, 1, 5, 'rgba(0,0,0,.2)'); P(w - 7, h * 0.45, 1, 5, 'rgba(0,0,0,.2)');
      P(w / 2 - 3, h * 0.55, 7, h * 0.45, '#6b4a2a');
      P(w / 2 - 3, h * 0.55, 7, 2, '#553a20');
      if (o.type === 'shop') { ctx.fillStyle = '#fff'; ctx.font = 'bold 5px monospace'; ctx.fillText("MARLA'S", px + 4, py + h * 0.28); }
    } else if (o.type === 'fountain') {
      P(0, 2, w, h - 4, '#b8c4cc'); P(2, 4, w - 4, h - 8, '#6ec6ff');
      const wob = Math.floor(Math.sin(t * 3) * 1.5);
      P(w / 2 - 1, h / 2 - 6 + wob, 2, 6, '#d8f2ff');
      P(w / 2 - 3, h / 2 + 1, 6, 2, '#d8f2ff');
    } else if (o.type === 'bed') {
      P(0, 4, w, h - 4, '#a87c4a'); P(2, 6, w - 4, h - 8, '#e86a8a');
      P(2, 6, 6, h - 8, '#fff8e8'); P(w - 4, 2, 2, 3, '#c05a5a');
    } else if (o.type === 'computer') {
      P(0, 7, w, h - 7, '#8a6a4a');
      P(2, 0, w - 4, 8, '#2b3a55');
      ctx.fillStyle = `rgba(110,198,255,${0.6 + Math.sin(t * 2) * 0.3})`;
      ctx.fillRect(px + 4, py + 2, w - 8, 4);
    } else if (o.type === 'workbench') {
      P(0, 5, w, h - 5, '#a87c4a'); P(2, 3, w - 4, 4, '#c9a86a');
      P(w / 2 - 2, 8, 4, 3, '#555');
    } else if (o.type === 'table') {
      P(2, 3, w - 4, h - 6, '#a87c4a'); P(4, 5, w - 8, 3, '#c9a86a');
      P(w / 2 - 3, 2, 6, 3, '#fff8e8');
    } else if (o.type === 'rug') {
      P(2, 2, w - 4, h - 4, '#e08ab0'); P(4, 4, w - 8, h - 8, '#f0b8cc');
    } else if (o.type === 'scarecrow') {
      P(7, 7, 2, 9, '#6b4a2a'); P(3, 7, 10, 4, '#e8c46a');
      P(5, 2, 6, 5, '#e8a04a'); P(6, 4, 1, 1, '#333'); P(9, 4, 1, 1, '#333');
    } else if (o.type === 'wifi') {
      P(3, 6, w - 6, h - 8, '#3a3f4a'); P(5, 8, w - 10, 2, '#222');
      ctx.fillStyle = '#6ec6ff';
      ctx.fillRect(px + w / 2 - 1, py + h - 5, 2, 2);
      ctx.fillRect(px + w / 2 - 3, py + h - 7, 6, 1);
      ctx.fillRect(px + w / 2 - 5, py + h - 9, 10, 1);
    }
  },

  drawCharacter(ctx, x, y, dir, moving, t, app) {
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(Math.round(x + 3), Math.round(y + 15), 9, 2);
    Sprites.drawChar(ctx, Math.round(x + 1), Math.round(y - 1 + (moving ? (Math.sin(t * 12) > 0 ? -1 : 0) : 0)), app, 1, false);
  },

  drawButterflies(ctx, cam, t) {
    const cols = ['#ff9ec6', '#ffe36e', '#c9a8ff', '#8ec6ff', '#ff8a6e'];
    for (let i = 0; i < 6; i++) {
      const bx = ((this.hash(i, 3) * 900 + t * (12 + i * 3) + Math.sin(t * 0.8 + i * 2) * 30) % 1024 + 1024) % 1024;
      const by = ((this.hash(i, 9) * 600 + Math.cos(t * 0.6 + i) * 25 + 704) % 704 + 704) % 704;
      const flap = Math.sin(t * 14 + i * 3) > 0;
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(Math.round(bx - cam.x) - (flap ? 0 : 1), Math.round(by - cam.y), 2, 2);
      ctx.fillRect(Math.round(bx - cam.x) + (flap ? 1 : 2), Math.round(by - cam.y), 2, 2);
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(Math.round(bx - cam.x), Math.round(by - cam.y), 1, 2);
    }
  },

  drawFireflies(ctx, t, W, H) {
    for (let i = 0; i < 14; i++) {
      const x = Math.round((this.hash(i, 7) * W + Math.sin(t * 0.7 + i) * 20 + W) % W);
      const y = Math.round((this.hash(i, 13) * H + Math.cos(t * 0.5 + i * 2) * 15 + H) % H);
      const a = 0.4 + Math.sin(t * 2 + i * 3) * 0.4;
      ctx.fillStyle = `rgba(255,240,150,${Math.max(0, a)})`;
      ctx.fillRect(x, y, 2, 2);
    }
  },

  drawBunting(ctx, cam, W) {
    const y = Math.round(17 * TILE - cam.y + 4);
    const colors = ['#ff8a6e', '#ffe36e', '#8fd48f', '#8ec6ff', '#e08bb0'];
    for (let i = 0; i < 10; i++) {
      const x = Math.round((28 + i * 0.9) * TILE - cam.x);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, 7, 2); ctx.fillRect(x + 2, y + 2, 3, 4);
    }
  }
};

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
