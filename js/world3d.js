/* Petalbrook 3D — village scene construction, lighting environment, character models */

const T3 = 2;               // world units per map tile
const MAP_W = 64, MAP_H = 44;

const World3D = {
  village: null, home: null,

  hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; },

  // shared tile layout (mirrors the 2D game): 0 grass, 1 path, 2 water
  layout() {
    const tiles = [];
    for (let y = 0; y < MAP_H; y++) tiles.push(new Array(MAP_W).fill(0));
    for (let x = 8; x <= 56; x++) { tiles[20][x] = 1; tiles[21][x] = 1; }
    for (let y = 6; y <= 36; y++) { tiles[y][31] = 1; tiles[y][32] = 1; }
    for (let y = 17; y <= 23; y++) for (let x = 28; x <= 36; x++) tiles[y][x] = 1;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      const dx = (x - 54) / 4.2, dy = (y - 32) / 2.6;
      if (dx * dx + dy * dy < 1) tiles[y][x] = 2;
    }
    return tiles;
  },

  buildVillage() {
    const tiles = this.layout();
    const V = {
      name: 'village', tiles,
      farm: { x0: 13, y0: 29, x1: 20, y1: 34 },
      houses: [[14, 8, '#d98a6a'], [24, 8, '#8ab0d9'], [42, 10, '#d9c06a'], [50, 22, '#a8d98a'], [12, 16, '#c98ad9'], [38, 28, '#d9a88a']],
      playerHome: { x: 4, y: 28, hue: '#e8b04a' },
      shop: { x: 50, y: 6 },
      doors: [
        { tx: 6, ty: 32, kind: 'home' },
        { tx: 53, ty: 11, kind: 'shop' },
        ...[[14, 8], [24, 8], [42, 10], [50, 22], [12, 16], [38, 28]].map(([x, y]) => ({ tx: x + 2, ty: y + 4, kind: 'npc' }))
      ],
      trees: [], rocks: [], flowers: [], weeds: [], solids: []
    };
    const reserved = (x, y) => {
      if (x < 8 || y < 5 || x > 57 || y > 37) return true;
      if (tiles[y][x] !== 0) return true;
      if (x >= 28 && x <= 36 && y >= 17 && y <= 23) return true;
      if (x >= 3 && x <= 10 && y >= 27 && y <= 33) return true;
      if (x >= 11 && x <= 22 && y >= 27 && y <= 36) return true;
      if (x >= 49 && x <= 57 && y >= 5 && y <= 12) return true;
      for (const [hx, hy] of V.houses) if (x >= hx - 1 && x <= hx + 6 && y >= hy - 1 && y <= hy + 5) return true;
      return false;
    };
    for (let x = 0; x < MAP_W; x++) { V.trees.push({ x, y: 0, hp: 3, gone: false }); V.trees.push({ x, y: MAP_H - 1, hp: 3, gone: false }); }
    for (let y = 1; y < MAP_H - 1; y++) { V.trees.push({ x: 0, y, hp: 3, gone: false }); V.trees.push({ x: MAP_W - 1, y, hp: 3, gone: false }); }
    let placed = 0, guard = 0;
    while (placed < 46 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(placed, guard) * (MAP_W - 4));
      const y = 2 + Math.floor(this.hash(guard, placed) * (MAP_H - 4));
      if (reserved(x, y)) continue;
      V.trees.push({ x, y, hp: 3, gone: false }); placed++;
    }
    placed = 0; guard = 0;
    while (placed < 12 && guard++ < 600) {
      const x = 2 + Math.floor(this.hash(guard * 3, placed * 7) * (MAP_W - 4));
      const y = 2 + Math.floor(this.hash(placed * 11, guard * 5) * (MAP_H - 4));
      if (reserved(x, y)) continue;
      V.rocks.push({ x, y, hp: 3, gone: false }); placed++;
    }
    placed = 0; guard = 0;
    while (placed < 30 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(guard, placed * 13) * (MAP_W - 4));
      const y = 2 + Math.floor(this.hash(placed * 17, guard) * (MAP_H - 4));
      if (reserved(x, y)) continue;
      V.flowers.push({ x, y, color: ['#ff9ec6', '#ffe36e', '#c9a8ff', '#ff8a6e', '#ffffff'][Math.floor(this.hash(x, y) * 5)], gone: false, hp: 3 }); placed++;
    }
    placed = 0; guard = 0;
    while (placed < 18 && guard++ < 900) {
      const x = 2 + Math.floor(this.hash(placed * 3, guard * 7) * (MAP_W - 4));
      const y = 2 + Math.floor(this.hash(guard * 13, placed) * (MAP_H - 4));
      if (reserved(x, y)) continue;
      V.weeds.push({ x, y, hp: 3, gone: false }); placed++;
    }
    // collision solids (world units): rects for buildings/fences, circles for trees/rocks/fountain
    const S = V.solids;
    for (const [hx, hy] of V.houses) S.push({ x0: hx * T3, z0: hy * T3, x1: (hx + 5) * T3, z1: (hy + 4) * T3 });
    S.push({ x0: V.playerHome.x * T3, z0: V.playerHome.y * T3, x1: (V.playerHome.x + 6) * T3, z1: (V.playerHome.y + 4) * T3 });
    S.push({ x0: V.shop.x * T3, z0: V.shop.y * T3, x1: (V.shop.x + 7) * T3, z1: (V.shop.y + 5) * T3 });
    S.push({ cx: 32 * T3, cz: 21 * T3, r: 3.4 }); // fountain
    for (const t of V.trees) S.push({ cx: (t.x + 0.5) * T3, cz: (t.y + 0.5) * T3, r: 0.9 });
    for (const t of V.rocks) S.push({ cx: (t.x + 0.5) * T3, cz: (t.y + 0.5) * T3, r: 0.9 });
    const f = V.farm;
    for (let x = f.x0 - 1; x <= f.x1 + 1; x++) {
      S.push({ x0: x * T3, z0: (f.y0 - 1) * T3, x1: x * T3 + T3, z1: (f.y0 - 1) * T3 + T3 });
      if (x !== 16 && x !== 17) S.push({ x0: x * T3, z0: (f.y1 + 1) * T3, x1: x * T3 + T3, z1: (f.y1 + 1) * T3 + T3 });
    }
    for (let y = f.y0; y <= f.y1; y++) {
      S.push({ x0: (f.x0 - 1) * T3, z0: y * T3, x1: (f.x0 - 1) * T3 + T3, z1: y * T3 + T3 });
      S.push({ x0: (f.x1 + 1) * T3, z0: y * T3, x1: (f.x1 + 1) * T3 + T3, z1: y * T3 + T3 });
    }
    this.village = V;
    return V;
  },

  buildHome() {
    const H = {
      name: 'home', w: 24, d: 16,
      doors: [{ tx: 11, ty: 0.2, kind: 'exit' }],
      solids: [{ x0: -1, z0: -1, x1: 25, z1: 1 }, { x0: -1, z0: 15, x1: 25, z1: 17 },
               { x0: -1, z0: -1, x1: 1, z1: 17 }, { x0: 23, z0: -1, x1: 25, z1: 17 }]
    };
    this.home = H;
    return H;
  },

  /* ---------- static meshes ---------- */
  terrainMesh(V) {
    const m = Mesh.create();
    for (let y = 0; y < MAP_H - 1; y += 2) for (let x = 0; x < MAP_W - 1; x += 2) {
      const t = V.tiles[y][x];
      if (t === 2) continue;
      let col;
      if (t === 1) col = [205, 185, 145];
      else {
        const v = this.hash(x >> 1, y >> 1);
        const g = 105 + Math.floor(v * 3) * 9;
        col = [86 + Math.floor(this.hash(x, y) * 12), g + 40, 62 + Math.floor(this.hash(y, x) * 10)];
      }
      Mesh.groundQuad(m, x * T3, y * T3, (x + 2) * T3, (y + 2) * T3, 0, col);
    }
    return m;
  },
  waterMesh(V) {
    const m = Mesh.create();
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++)
      if (V.tiles[y][x] === 2) Mesh.groundQuad(m, x * T3, y * T3, (x + 1) * T3, (y + 1) * T3, 0.03, [70, 140, 215]);
    return m;
  },
  houseMesh(hue, isShop) {
    const m = Mesh.create();
    const w = isShop ? 14 : 10, d = isShop ? 10 : 8, wallH = isShop ? 5.4 : 4.2;
    Mesh.box(m, w, wallH, d, hexToRgb(hue));
    Mesh.roof(m, w + 1.6, d + 1.6, 2.6, shadeC(hue, -28));
    return { mesh: m, w, d, wallH };
  },
  windowsMesh(hue, w, d, wallH, isShop) {
    const m = Mesh.create();
    const win = [255, 215, 110];
    const z = d / 2 + 0.06;
    Mesh.box(m, 1.4, 1.4, 0.12, win, { emissive: true });
    const m2 = Mesh.create();
    // place two windows + door as separate small boxes via transforms at scene build
    return { winMesh: m, z };
  },
  treeMesh() {
    const trunk = Mesh.create(); Mesh.box(trunk, 0.7, 2.6, 0.7, [107, 74, 42]);
    const canopy = Mesh.create(); Mesh.cone(canopy, 2.4, 3.6, 7, [63, 143, 58]);
    const canopy2 = Mesh.create(); Mesh.cone(canopy2, 1.7, 2.6, 7, [87, 168, 78]);
    return { trunk, canopy, canopy2 };
  },
  rockMesh() {
    const m = Mesh.create(); Mesh.box(m, 1.5, 1.1, 1.3, [154, 160, 168]);
    return m;
  },
  flowerMesh(color) {
    const m = Mesh.create();
    Mesh.box(m, 0.14, 0.5, 0.14, [63, 143, 58]);
    Mesh.box(m, 0.5, 0.4, 0.5, hexToRgb(color), { emissive: true });
    return m;
  },
  weedMesh() {
    const m = Mesh.create(); Mesh.box(m, 0.5, 0.45, 0.5, [74, 122, 53]);
    return m;
  },
  fenceMesh() {
    const m = Mesh.create(); Mesh.box(m, T3, 1.1, 0.3, [168, 124, 74]);
    return m;
  },
  fountainMesh() {
    const m = Mesh.create();
    Mesh.box(m, 4.6, 1.0, 4.6, [184, 196, 204]);
    return m;
  },
  fountainWaterMesh() {
    const m = Mesh.create();
    Mesh.box(m, 3.6, 0.5, 3.6, [110, 198, 255], { emissive: true });
    return m;
  },

  homeMeshes() {
    const floor = Mesh.create();
    Mesh.groundQuad(floor, 0, 0, 24, 16, 0, [201, 154, 94]);
    const walls = Mesh.create();
    Mesh.box(walls, 24, 4, 0.6, [222, 196, 150]);
    const bed = Mesh.create(); Mesh.box(bed, 3.4, 1.0, 2.2, [168, 124, 74]);
    const bedTop = Mesh.create(); Mesh.box(bedTop, 3.2, 0.4, 2.0, [232, 106, 138], { emissive: true });
    const desk = Mesh.create(); Mesh.box(desk, 2.4, 1.6, 1.2, [138, 106, 74]);
    const screen = Mesh.create(); Mesh.box(screen, 1.8, 1.1, 0.15, [80, 160, 230], { emissive: true });
    const bench = Mesh.create(); Mesh.box(bench, 3, 1.4, 1.6, [168, 124, 74]);
    const table = Mesh.create(); Mesh.box(table, 3, 1.2, 2, [168, 124, 74]);
    const rug = Mesh.create(); Mesh.groundQuad(rug, 7, 6, 15, 12, 0.02, [224, 138, 176]);
    // extra furniture
    const shelf = Mesh.create(); Mesh.box(shelf, 3.4, 3.2, 0.9, [138, 106, 74]);
    const books = Mesh.create();
    const bookCols = [[200, 80, 80], [80, 140, 220], [240, 200, 90], [110, 190, 120], [190, 110, 200], [90, 190, 200]];
    for (let i = 0; i < 6; i++) Mesh.box(books, 0.4, 0.8, 0.6, bookCols[i], { emissive: true });
    const wardrobe = Mesh.create(); Mesh.box(wardrobe, 2.2, 3.4, 1.1, [150, 100, 60]);
    const fridge = Mesh.create(); Mesh.box(fridge, 1.4, 2.6, 1.2, [210, 216, 224]);
    const tv = Mesh.create(); Mesh.box(tv, 2.2, 1.3, 0.25, [40, 44, 56], { emissive: true });
    const tvGlow = Mesh.create(); Mesh.box(tvGlow, 2.0, 1.1, 0.1, [110, 170, 240], { emissive: true });
    const lamp = Mesh.create(); Mesh.box(lamp, 0.5, 1.6, 0.5, [120, 90, 50]);
    const lampGlow = Mesh.create(); Mesh.box(lampGlow, 0.9, 0.5, 0.9, [255, 220, 140], { emissive: true });
    const fireplace = Mesh.create(); Mesh.box(fireplace, 2.4, 2.2, 0.8, [150, 90, 70]);
    const fire = Mesh.create(); Mesh.box(fire, 1.4, 0.9, 0.4, [255, 140, 50], { emissive: true });
    return { floor, walls, bed, bedTop, desk, screen, bench, table, rug, shelf, books, wardrobe, fridge, tv, tvGlow, lamp, lampGlow, fireplace, fire };
  },

  animalMesh(type) {
    if (type === 'chicken') {
      const body = Mesh.create(); Mesh.box(body, 0.55, 0.5, 0.7, [245, 240, 230]);
      const head = Mesh.create(); Mesh.box(head, 0.35, 0.35, 0.35, [245, 240, 230]);
      const beak = Mesh.create(); Mesh.box(beak, 0.12, 0.12, 0.2, [240, 160, 40], { emissive: true });
      const comb = Mesh.create(); Mesh.box(comb, 0.1, 0.12, 0.25, [230, 60, 60], { emissive: true });
      return { body, head, beak, comb, h: 0.55 };
    }
    if (type === 'cow') {
      const body = Mesh.create(); Mesh.box(body, 1.5, 1.1, 2.4, [150, 105, 70]);
      const spots = Mesh.create(); Mesh.box(spots, 0.8, 1.12, 1.2, [245, 240, 230]);
      const head = Mesh.create(); Mesh.box(head, 0.7, 0.7, 0.7, [150, 105, 70]);
      const horns = Mesh.create(); Mesh.box(horns, 0.8, 0.15, 0.2, [230, 220, 200], { emissive: true });
      return { body, spots, head, horns, h: 1.4 };
    }
    // goat
    const body = Mesh.create(); Mesh.box(body, 0.9, 0.9, 1.5, [200, 200, 205]);
    const head = Mesh.create(); Mesh.box(head, 0.5, 0.5, 0.5, [200, 200, 205]);
    const horns = Mesh.create(); Mesh.box(horns, 0.5, 0.2, 0.15, [240, 230, 210], { emissive: true });
    return { body, head, horns, h: 1.1 };
  },

  drawAnimal(R, a, t) {
    const m = a.parts;
    const bob = a.moving ? Math.abs(Math.sin(t * 8 + a.seed)) * 0.05 : 0;
    const x = a.x, z = a.z;
    if (a.type === 'chicken') {
      R.add(m.body, M4.mul(M4.translate(x, 0.35 + bob, z), M4.rotY(a.yaw)));
      R.add(m.head, M4.mul(M4.translate(x + Math.sin(a.yaw) * 0.45, 0.75 + bob, z + Math.cos(a.yaw) * 0.45), M4.rotY(a.yaw)));
      R.add(m.beak, M4.translate(x + Math.sin(a.yaw) * 0.65, 0.75 + bob, z + Math.cos(a.yaw) * 0.65));
      R.add(m.comb, M4.translate(x + Math.sin(a.yaw) * 0.45, 0.95 + bob, z + Math.cos(a.yaw) * 0.45));
    } else if (a.type === 'cow') {
      R.add(m.body, M4.mul(M4.translate(x, 0.95 + bob, z), M4.rotY(a.yaw)));
      R.add(m.spots, M4.mul(M4.translate(x, 0.96 + bob, z), M4.rotY(a.yaw)));
      R.add(m.head, M4.mul(M4.translate(x + Math.sin(a.yaw) * 1.4, 1.15 + bob, z + Math.cos(a.yaw) * 1.4), M4.rotY(a.yaw)));
      R.add(m.horns, M4.translate(x + Math.sin(a.yaw) * 1.4, 1.55 + bob, z + Math.cos(a.yaw) * 1.4));
    } else {
      R.add(m.body, M4.mul(M4.translate(x, 0.75 + bob, z), M4.rotY(a.yaw)));
      R.add(m.head, M4.mul(M4.translate(x + Math.sin(a.yaw) * 0.9, 1.05 + bob, z + Math.cos(a.yaw) * 0.9), M4.rotY(a.yaw)));
      R.add(m.horns, M4.translate(x + Math.sin(a.yaw) * 0.9, 1.35 + bob, z + Math.cos(a.yaw) * 0.9));
    }
  },

  // simple articulated character from boxes; parts positioned per frame
  charParts(app) {
    const body = Mesh.create(); Mesh.box(body, 0.85, 0.95, 0.5, hexToRgb(app.color));
    const head = Mesh.create(); Mesh.box(head, 0.62, 0.62, 0.62, hexToRgb(app.skin));
    const hair = Mesh.create(); Mesh.box(hair, 0.68, 0.26, 0.68, hexToRgb(app.hair));
    const legL = Mesh.create(); Mesh.box(legL, 0.26, 0.55, 0.3, shadeC(app.color, -40));
    const legR = legL;
    return { body, head, hair, legL, legR };
  },

  drawCharacter(R, parts, x, z, yaw, moving, t, app) {
    const bob = moving ? Math.abs(Math.sin(t * 9)) * 0.08 : 0;
    const swing = moving ? Math.sin(t * 9) * 0.5 : 0;
    R.add(parts.legL, M4.mul(M4.translate(x, 0.28 + bob, z), M4.mul(M4.rotX(swing), M4.translate(0, 0, 0))));
    R.add(parts.legR, M4.mul(M4.translate(x, 0.28 + bob, z), M4.rotX(-swing)));
    R.add(parts.body, M4.mul(M4.translate(x, 0.55 + 0.55 + bob, z), M4.rotY(yaw)));
    R.add(parts.head, M4.mul(M4.translate(x, 1.45 + bob, z), M4.rotY(yaw)));
    R.add(parts.hair, M4.mul(M4.translate(x, 1.82 + bob, z), M4.rotY(yaw)));
  },

  /* ---------- environment from game hour ---------- */
  envFor(hour, timeSec, eye) {
    // sun elevation: 0 at 6h, 1 at 12h, 0 at 18h, negative at night
    let elev, skyTop, skyBot, fog, sunCol3, ambient, night;
    const dayT = (hour - 6) / 12; // 0..1 over 6..18
    if (hour >= 6 && hour <= 18) elev = Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI);
    else elev = -0.35;
    if (hour >= 6 && hour < 16.5) {
      skyTop = [110, 165, 235]; skyBot = [205, 232, 250]; fog = [195, 220, 245];
      sunCol3 = [1.2, 1.12, 0.98]; ambient = [0.5, 0.52, 0.56]; night = 0;
    } else if (hour < 18.5) { // golden hour
      skyTop = [130, 140, 220]; skyBot = [255, 205, 150]; fog = [240, 200, 160];
      sunCol3 = [1.25, 0.95, 0.65]; ambient = [0.5, 0.42, 0.4]; night = 0;
    } else if (hour < 20.5) { // dusk
      skyTop = [70, 60, 140]; skyBot = [240, 150, 120]; fog = [180, 140, 160];
      sunCol3 = [0.7, 0.5, 0.5]; ambient = [0.32, 0.3, 0.42]; night = 0.25;
    } else { // night
      skyTop = [8, 12, 38]; skyBot = [30, 40, 80]; fog = [22, 30, 62];
      sunCol3 = [0.25, 0.3, 0.5]; ambient = [0.22, 0.24, 0.34]; night = 1;
    }
    const az = (hour - 6) / 24 * Math.PI * 2;
    const sunDir = V3.norm([Math.cos(az) * 0.7, Math.max(-0.2, elev), Math.sin(az) * 0.5 + 0.25]);
    return {
      time: timeSec, night,
      skyTop, skyBot, fog, fogD: 0.0022,
      sunDir, sunCol3, sunCol: night ? [220, 228, 255] : [255, 226, 160],
      ambient, camEye: eye, winGlow: night
    };
  }
};

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
