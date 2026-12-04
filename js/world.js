/* Petalbrook — world: maps, 2.5D pixel-art rendering, day/night grading, ambience */

const TILE = 16;

const World = {
  fx: [],
  _vig: null,
  clouds: [
    { x: 120, y: 60, s: 1.4, v: 5 }, { x: 420, y: 30, s: 1.0, v: 3.5 },
    { x: 700, y: 90, s: 1.8, v: 6 }, { x: 950, y: 40, s: 1.1, v: 4 }
  ],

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
      if (tiles[y] && (tiles[y][x] === 1 || tiles[y][x] === 2)) return true;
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
      M.objects.push({ type: 'tree', x, y, w: 1, h: 1, hp: 3 }); placed++;
    }
    placed = 0; guard = 0;
    while (placed < 12 && guard++ < 600) {
      const x = 2 + Math.floor(this.hash(guard * 3, placed * 7) * (W - 4));
      const y = 2 + Math.floor(this.hash(placed * 11, guard * 5) * (H - 4));
      if (reserved(x, y)) continue;
      M.objects.push({ type: 'rock', x, y, w: 1, h: 1, hp: 3 }); placed++;
    }
    placed = 0; guard = 0;
    while (placed < 30 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(guard, placed * 13) * (W - 4));
      const y = 2 + Math.floor(this.hash(placed * 17, guard) * (H - 4));
      if (reserved(x, y)) continue;
      M.objects.push({ type: 'flower', x, y, w: 1, h: 1, color: ['#ff9ec6', '#ffe36e', '#c9a8ff', '#ff8a6e', '#ffffff'][Math.floor(this.hash(x, y) * 5)] }); placed++;
    }
    placed = 0; guard = 0;
    while (placed < 18 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(placed * 3, guard * 7) * (W - 4));
      const y = 2 + Math.floor(this.hash(guard * 13, placed) * (H - 4));
      if (reserved(x, y)) continue;
      M.objects.push({ type: 'weed', x, y, w: 1, h: 1 }); placed++;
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
    this.fx.push({ x, y, vx: (Math.random() - 0.5) * 20, vy: -25 - Math.random() * 20, life: 1, color, text: text || null });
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
    if (hour < 20) return (hour - 17) / 3 * 0.26;
    if (hour < 24) return 0.26 + (hour - 20) / 4 * 0.24;
    return 0.5;
  },
  // warm color grade for morning / golden hour / dusk
  grade(hour) {
    if (hour >= 5 && hour < 7.5) return ['255,170,110', 0.10];       // dawn
    if (hour >= 16 && hour < 18.5) return ['255,150,80', 0.12];      // golden hour
    if (hour >= 18.5 && hour < 20) return ['190,110,220', 0.10];     // dusk
    if (hour >= 24 || hour < 5) return ['40,60,160', 0.12];          // late night
    return null;
  },

  vignette(ctx, W, H) {
    if (typeof document === 'undefined') return;
    if (!this._vig) {
      const c = document.createElement('canvas');
      c.width = 160; c.height = 90;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(80, 45, 30, 80, 45, 85);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(10,8,25,.38)');
      g.fillStyle = grad; g.fillRect(0, 0, 160, 90);
      this._vig = c;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this._vig, 0, 0, W, H);
  },

  draw(ctx, G, cam) {
    const map = G.map;
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
    const x1 = Math.min(map.w - 1, Math.ceil((cam.x + W) / TILE));
    const y1 = Math.min(map.h - 1, Math.ceil((cam.y + H) / TILE));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.drawTile(ctx, map, x, y, G.timeSec);
    if (map.name === 'village') {
      this.drawFarm(ctx, G);
      this.drawCloudShadows(ctx, G.timeSec, map);
      if (G.hour >= 6 && G.hour < 19) { this.drawButterflies(ctx, G.timeSec, map); this.drawPetals(ctx, G.timeSec, map); }
    }
    // merged depth-sorted render list (2.5D)
    const items = [];
    for (const o of map.objects) if (!o.gone && o.x + o.w >= x0 && o.x <= x1 && o.y + o.h >= y0 && o.y <= y1)
      items.push({ kind: 'obj', base: (o.y + o.h) * TILE, o });
    for (const n of map.npcs) if (!n.hidden) items.push({ kind: 'char', base: n.y + 16, n });
    if (G.player) items.push({ kind: 'char', base: G.player.y + 16, n: G.player, isPlayer: true });
    items.sort((a, b) => a.base - b.base);
    for (const it of items) {
      if (it.kind === 'obj') this.drawObject(ctx, it.o, G);
      else this.drawCharacter(ctx, it.n.x, it.n.y, it.n.dir, it.n.moving, G.timeSec, it.n.appearance || it.n);
    }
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
    // clouds in screen space (parallax)
    if (map.name === 'village') this.drawClouds(ctx, G.timeSec, W, map);
    // time-of-day grading
    const g = this.grade(G.hour);
    if (g) { ctx.fillStyle = `rgba(${g[0]},${g[1]})`; ctx.fillRect(0, 0, W, H); }
    const d = this.darkness(G.hour);
    if (d > 0) {
      if (map.name === 'village' && d > 0.2) {
        const fx = 32 * TILE - cam.x, fy = 20 * TILE - cam.y;
        for (let r = 5; r >= 1; r--) {
          ctx.fillStyle = `rgba(255,214,110,${0.05 * (6 - r) * d})`;
          ctx.fillRect(fx - r * 8, fy - r * 8, r * 16, r * 16);
        }
      }
      ctx.fillStyle = `rgba(20,25,70,${d})`;
      ctx.fillRect(0, 0, W, H);
      if (d > 0.3) this.drawFireflies(ctx, G.timeSec, W, H);
    }
    this.vignette(ctx, W, H);
    if (map.name === 'village' && G.festivalDecor) this.drawBunting(ctx, cam, W);
  },

  drawTile(ctx, map, x, y, t) {
    const px = x * TILE, py = y * TILE, v = this.hash(x, y), v2 = this.hash(x >> 1, y >> 1);
    const tt = map.tiles[y][x];
    const P = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(px + dx, py + dy, w, h); };
    if (tt === 0) {
      const greens = ['#76bd62', '#7cc468', '#6fb75c'];
      P(0, 0, 16, 16, greens[Math.floor(v2 * 3)]);
      P(Sprites.tilePixel(x, y, 1), Sprites.tilePixel(x, y, 2), 2, 2, '#8fd47a');
      if (v > 0.85) P(Sprites.tilePixel(x, y, 3), Sprites.tilePixel(x, y, 4), 2, 1, '#639f4e');
      if (v > 0.92) {
        const sway = Math.sin(t * 2 + x * 1.3 + y) > 0 ? 1 : 0;
        P(4 + sway, 10, 1, 4, '#5da84e'); P(6 - sway, 11, 1, 3, '#6fbf5e'); P(8 + sway, 10, 1, 4, '#5da84e');
      }
    } else if (tt === 1) {
      P(0, 0, 16, 16, v > 0.5 ? '#d9c49a' : '#d2bc90');
      // blend edges into grass
      if (map.tiles[y - 1] && map.tiles[y - 1][x] === 0) P(0, 0, 16, 2, '#76bd62');
      if (map.tiles[y + 1] && map.tiles[y + 1][x] === 0) P(0, 14, 16, 2, '#76bd62');
      if (map.tiles[y][x - 1] === 0) P(0, 0, 2, 16, '#76bd62');
      if (map.tiles[y][x + 1] === 0) P(14, 0, 2, 16, '#76bd62');
      P(Sprites.tilePixel(x, y, 1), Sprites.tilePixel(x, y, 2), 3, 2, '#c4ac7e');
      if (v > 0.7) P(Sprites.tilePixel(x, y, 3), Sprites.tilePixel(x, y, 4), 2, 2, '#e2d0a8');
    } else if (tt === 2) {
      const w = Math.floor(Math.sin(t * 1.5 + x * 0.8 + y) * 2 + 2);
      P(0, 0, 16, 16, '#4696d7');
      P(2 + w, 4, 8, 1, '#7cc4ef'); P(6 - w, 10, 6, 1, '#a8dcff'); P(3, 13, 5, 1, '#7cc4ef');
      if (v > 0.75 && Math.sin(t * 2.2 + x * 2 + y * 3) > 0.6) P(Sprites.tilePixel(x, y, 5), Sprites.tilePixel(x, y, 6), 2, 1, '#eaf7ff');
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
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.fillRect(px + 5, py + 9 - s, 3, 2);
        if (Math.sin(G.timeSec * 4 + x) > 0.7) { ctx.fillStyle = '#fff'; ctx.fillRect(px + 12, py + 4, 1, 1); ctx.fillRect(px + 3, py + 6, 1, 1); }
      }
      if (c.watered) { ctx.fillStyle = '#5aa8ff'; ctx.fillRect(px + 2, py + 14, TILE - 4, 1); }
    }
  },

  // 2.5D: objects are extruded upward from their base; shadows on the ground
  drawObject(ctx, o, G) {
    const t = G.timeSec;
    const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
    const baseY = py + h;
    const P = (dx, dy, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(px + dx, baseY + dy, ww, hh); };
    const night = G.hour >= 19 || G.hour < 6;
    const shadow = (ww, hh, a) => {
      ctx.fillStyle = `rgba(0,0,0,${a || 0.22})`;
      ctx.fillRect(px + (w - ww) / 2, baseY - hh + 2, ww, hh);
    };
    if (o.type === 'tree') {
      shadow(12, 4);
      P(6, -12, 4, 12, '#6b4a2a'); P(6, -12, 1, 12, '#553a20');
      P(1, -22, 14, 11, '#3f8f3a'); P(3, -25, 10, 5, '#57a84e'); P(5, -28, 6, 4, '#6fbf5e');
      P(2, -21, 2, 2, '#2f7a2c'); P(11, -18, 2, 2, '#2f7a2c');
      P(4, -26, 2, 1, '#8fd47a'); P(9, -24, 2, 1, '#8fd47a');
    } else if (o.type === 'rock') {
      shadow(12, 4);
      P(3, -6, 10, 6, '#9aa0a8'); P(5, -9, 7, 4, '#b8bec6'); P(7, -12, 4, 4, '#cfd4da');
      P(4, -5, 2, 2, '#7c828a'); P(11, -9, 2, 2, '#e8ecf0');
    } else if (o.type === 'flower' || o.type === 'weed' || o.type === 'fence') {
      Sprites.drawProp(ctx, o.type, px, py, t, o.color);
    } else if (o.type === 'house' || o.type === 'shop') {
      const wallH = Math.round(h * 0.55) + (o.type === 'shop' ? 20 : 14);
      const wall = o.type === 'shop' ? '#7a9cc4' : o.hue;
      const roof = o.type === 'shop' ? '#5a7ca4' : shade(o.hue, -30);
      shadow(w + 4, 5, 0.25);
      // walls (extruded up)
      P(0, -wallH, w, wallH, wall);
      P(0, -wallH, w, 2, shade(wall, 25));
      P(0, -wallH, 2, wallH, shade(wall, -18)); P(w - 2, -wallH, 2, wallH, shade(wall, -18));
      P(0, -2, w, 2, shade(wall, -25));
      // roof (stepped)
      P(-2, -wallH - 3, w + 4, 3, roof);
      P(2, -wallH - 6, w - 4, 3, roof);
      P(w / 2 - 5, -wallH - 9, 10, 3, roof);
      P(w / 2 - 2, -wallH - 11, 4, 2, shade(roof, 25));
      // chimney + smoke
      P(w - 10, -wallH - 13, 4, 5, '#8a5a4a');
      for (let i = 0; i < 3; i++) {
        const sy = (t * 6 + i * 7) % 14;
        ctx.fillStyle = `rgba(225,225,230,${0.5 - sy * 0.03})`;
        ctx.fillRect(px + w - 9 + Math.sin(t + i * 2) * 2, baseY - wallH - 14 - sy, 2, 2);
      }
      // windows + door on the wall face
      const win = night ? '#ffd76e' : '#fff8e8';
      P(4, -wallH + 6, 5, 5, win); P(w - 9, -wallH + 6, 5, 5, win);
      P(6, -wallH + 6, 1, 5, 'rgba(0,0,0,.2)'); P(w - 7, -wallH + 6, 1, 5, 'rgba(0,0,0,.2)');
      if (night) { ctx.fillStyle = 'rgba(255,215,110,.25)'; ctx.fillRect(px + 3, baseY - wallH + 11, 7, 3); ctx.fillRect(px + w - 10, baseY - wallH + 11, 7, 3); }
      P(w / 2 - 3, -wallH + 12, 7, wallH - 12, '#6b4a2a');
      P(w / 2 - 3, -wallH + 12, 7, 2, '#553a20');
      if (o.type === 'shop') { ctx.fillStyle = '#fff'; ctx.font = 'bold 5px monospace'; ctx.fillText("MARLA'S", px + 4, baseY - wallH + 4); }
    } else if (o.type === 'fountain') {
      shadow(w, 4, 0.25);
      P(0, -8, w, 8, '#b8c4cc'); P(2, -6, w - 4, 4, '#6ec6ff');
      P(1, -9, w - 2, 2, '#d5dee4');
      const wob = Math.floor(Math.sin(t * 3) * 1.5);
      ctx.fillStyle = '#d8f2ff';
      ctx.fillRect(px + w / 2 - 1, baseY - 16 + wob, 2, 8);
      ctx.fillRect(px + w / 2 - 3, baseY - 9, 6, 2);
    } else if (o.type === 'bed') {
      P(0, -8, w, 8, '#a87c4a'); P(2, -6, w - 4, 5, '#e86a8a'); P(2, -6, 6, 5, '#fff8e8'); P(w - 4, -10, 2, 3, '#c05a5a');
    } else if (o.type === 'computer') {
      P(0, -7, w, 7, '#8a6a4a');
      P(2, -14, w - 4, 8, '#2b3a55');
      ctx.fillStyle = `rgba(110,198,255,${0.6 + Math.sin(t * 2) * 0.3})`;
      ctx.fillRect(px + 4, baseY - 12, w - 8, 4);
    } else if (o.type === 'workbench') {
      P(0, -8, w, 8, '#a87c4a'); P(2, -11, w - 4, 4, '#c9a86a'); P(w / 2 - 2, -5, 4, 3, '#555');
    } else if (o.type === 'table') {
      P(2, -7, w - 4, 7, '#a87c4a'); P(4, -10, w - 8, 3, '#c9a86a'); P(w / 2 - 3, -12, 6, 3, '#fff8e8');
    } else if (o.type === 'rug') {
      P(2, -1, w - 4, 2, '#e08ab0'); P(4, -1, w - 8, 1, '#f0b8cc');
    } else if (o.type === 'scarecrow') {
      shadow(10, 3);
      P(7, -16, 2, 16, '#6b4a2a'); P(3, -16, 10, 4, '#e8c46a');
      P(5, -22, 6, 6, '#e8a04a'); P(6, -20, 1, 1, '#333'); P(9, -20, 1, 1, '#333');
    } else if (o.type === 'wifi') {
      P(3, -10, w - 6, 10, '#3a3f4a'); P(5, -8, w - 10, 2, '#222');
      ctx.fillStyle = '#6ec6ff';
      ctx.fillRect(px + w / 2 - 1, baseY - 4, 2, 2);
      ctx.fillRect(px + w / 2 - 3, baseY - 6, 6, 1);
      ctx.fillRect(px + w / 2 - 5, baseY - 8, 10, 1);
    }
  },

  drawCharacter(ctx, x, y, dir, moving, t, app) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fillRect(Math.round(x + 3), Math.round(y + 15), 9, 2);
    const frame = moving ? (Math.sin(t * 10) > 0 ? 1 : 0) : 0;
    const bob = moving && frame === 1 ? -1 : 0;
    Sprites.drawChar(ctx, Math.round(x + 1), Math.round(y - 1 + bob), app, 1, { dir: dirName(dir), frame });
  },

  drawCloudShadows(ctx, t, map) {
    for (const c of this.clouds) {
      const cx = ((c.x + t * c.v) % (map.w * TILE + 200)) - 100;
      ctx.fillStyle = 'rgba(30,40,60,.08)';
      ctx.fillRect(cx + 6, c.y + 10, 46 * c.s, 12 * c.s);
    }
  },
  drawClouds(ctx, t, W, map) {
    for (const c of this.clouds) {
      const cx = (((c.x + t * c.v) % (map.w * TILE + 200)) - 100) * 0.6;
      const cy = c.y * 0.5;
      const s = c.s;
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.fillRect(cx, cy, 34 * s, 7 * s);
      ctx.fillRect(cx + 6 * s, cy - 4 * s, 20 * s, 5 * s);
      ctx.fillRect(cx + 10 * s, cy + 6 * s, 16 * s, 3 * s);
      ctx.fillStyle = 'rgba(220,230,245,.6)';
      ctx.fillRect(cx + 4 * s, cy + 5 * s, 26 * s, 2 * s);
    }
  },

  drawButterflies(ctx, t, map) {
    const cols = ['#ff9ec6', '#ffe36e', '#c9a8ff', '#8ec6ff', '#ff8a6e'];
    for (let i = 0; i < 6; i++) {
      const bx = ((this.hash(i, 3) * 900 + t * (12 + i * 3) + Math.sin(t * 0.8 + i * 2) * 30) % (map.w * TILE) + map.w * TILE) % (map.w * TILE);
      const by = ((this.hash(i, 9) * 500 + Math.cos(t * 0.6 + i) * 25) % (map.h * TILE) + map.h * TILE) % (map.h * TILE);
      const flap = Math.sin(t * 14 + i * 3) > 0;
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(Math.round(bx) - (flap ? 0 : 1), Math.round(by), 2, 2);
      ctx.fillRect(Math.round(bx) + (flap ? 1 : 2), Math.round(by), 2, 2);
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(Math.round(bx), Math.round(by), 1, 2);
    }
  },

  drawPetals(ctx, t, map) {
    const cols = ['#ffc9dd', '#ffffff', '#ffb8cf'];
    for (let i = 0; i < 10; i++) {
      const bx = ((this.hash(i, 21) * 1000 + t * (8 + i * 2)) % (map.w * TILE) + map.w * TILE) % (map.w * TILE);
      const by = ((this.hash(i, 22) * 700 + t * (14 + i) + Math.sin(t * 1.4 + i * 2) * 18) % (map.h * TILE) + map.h * TILE) % (map.h * TILE);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(Math.round(bx), Math.round(by), 2, 1);
    }
  },

  drawFireflies(ctx, t, W, H) {
    for (let i = 0; i < 16; i++) {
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

function dirName(dir) {
  if (!dir) return 'down';
  if (Math.abs(dir.x) > Math.abs(dir.y)) return dir.x > 0 ? 'right' : 'left';
  return dir.y > 0 ? 'down' : 'up';
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
