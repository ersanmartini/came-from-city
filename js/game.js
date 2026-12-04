/* Petalbrook — game state and logic */

const SAVE_KEY = 'petalbrook_save_v1';

const Game = {
  G: null,
  paused: false,
  pendingGender: 'girl',
  villageMap: null,
  homeMap: null,
  _hudT: 0,

  newGame(name, gender) {
    this.villageMap = World.buildVillage();
    this.homeMap = World.buildHome();
    const app = gender === 'girl'
      ? { skin: '#f5cfa8', hair: '#7a4a2a', color: '#e08bb0', gender: 'female' }
      : { skin: '#f0c8a0', hair: '#2c2620', color: '#4a6fa5', gender: 'male' };
    const pool = gender === 'girl' ? ['milo', 'theo', 'sam'] : ['lily', 'maya', 'jade'];
    this.G = {
      screen: 'game', map: this.villageMap, name, gender, appearance: app,
      player: { x: 6 * TILE, y: 33 * TILE, dir: { x: 0, y: 1 }, moving: false, appearance: app },
      day: 1, minute: 6 * 60, hour: 6, timeSec: 0,
      money: 100, energy: 100,
      inventory: { turnipSeed: 5 },
      toolIndex: 0,
      tilled: {}, crops: {}, placed: [],
      rel: {}, flags: {}, quests: [],
      encounterT: 45,
      pendingPlace: null,
      settings: this.settings ? { ...this.settings } : { sound: true, voice: true, speed: 'normal' }
    };
    Audio.sound = this.G.settings.sound;
    Voice.enabled = this.G.settings.voice;
    this.spawnNpcs(pool);
    this.G.weekday = 0;
    this.G.festivalDecor = false;
    UI.intro(INTRO_LINES, () => {
      UI.showGameUI();
      Audio.ensure(); Audio.startMusic();
      UI.updateHUD();
      UI.toast('Move: joystick / WASD · A = talk & interact · B = use tool · Tap 🔨 to change tool', 6000);
    });
  },

  spawnNpcs(pool) {
    const ids = pool.concat(['marla', 'tom']);
    this.G.map.npcs = ids.map(id => {
      const def = NPCS[id];
      return {
        id, def, name: def.name, job: def.job, skin: def.skin, hair: def.hair, color: def.color, gender: def.gender,
        x: (def.home.x + 2) * TILE, y: (def.home.y + 5) * TILE,
        tx: null, ty: null, dir: { x: 0, y: 1 }, moving: false, hidden: false, talkedToday: false
      };
    });
  },

  getNpc(id) { return this.G.map.npcs.find(n => n.id === id); },
  hearts(id) { return this.G.rel[id] || 0; },
  addHearts(id, n) {
    const before = this.hearts(id);
    const after = Math.max(0, Math.min(10, before + n));
    this.G.rel[id] = after;
    if (after > before && levelName(after) !== levelName(before)) {
      UI.toast(`💞 You are now ${levelName(after)} with ${NPCS[id].name}!`);
      Audio.jingle();
    }
  },
  talkBonus() {
    const npc = UI.dlg ? UI.dlg.npc : null;
    if (npc && !npc.talkedToday) { npc.talkedToday = true; return true; }
    return false;
  },
  isPotluckTime() { return this.G.weekday === 2 && this.G.hour >= 17 && this.G.hour < 20; },

  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } },

  save() {
    if (!this.G) return;
    const G = this.G;
    const data = {
      v: 1, name: G.name, gender: G.gender, day: G.day, minute: G.minute,
      money: G.money, energy: G.energy, inventory: G.inventory, toolIndex: G.toolIndex,
      tilled: G.tilled, crops: G.crops, placed: G.placed, rel: G.rel, flags: G.flags, quests: G.quests,
      settings: G.settings, map: G.map.name, px: G.player.x, py: G.player.y
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
  },

  resetSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} },

  continueGame() {
    let d;
    try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return; }
    if (!d) return;
    this.villageMap = World.buildVillage();
    this.homeMap = World.buildHome();
    const app = d.gender === 'girl'
      ? { skin: '#f5cfa8', hair: '#7a4a2a', color: '#e08bb0', gender: 'female' }
      : { skin: '#f0c8a0', hair: '#2c2620', color: '#4a6fa5', gender: 'male' };
    const pool = d.gender === 'girl' ? ['milo', 'theo', 'sam'] : ['lily', 'maya', 'jade'];
    this.G = {
      screen: 'game', map: d.map === 'home' ? this.homeMap : this.villageMap,
      name: d.name, gender: d.gender, appearance: app,
      player: { x: d.px, y: d.py, dir: { x: 0, y: 1 }, moving: false, appearance: app },
      day: d.day, minute: d.minute, hour: d.minute / 60, timeSec: 0,
      money: d.money, energy: d.energy, inventory: d.inventory || {}, toolIndex: d.toolIndex || 0,
      tilled: d.tilled || {}, crops: d.crops || {}, placed: d.placed || [],
      rel: d.rel || {}, flags: d.flags || {}, quests: d.quests || [],
      encounterT: 45, pendingPlace: null, settings: d.settings || { sound: true, voice: true, speed: 'normal' }
    };
    Audio.sound = this.G.settings.sound;
    Voice.enabled = this.G.settings.voice;
    this.spawnNpcs(pool);
    for (const p of this.G.placed) {
      const m = p.map === 'home' ? this.homeMap : this.villageMap;
      m.objects.push({ type: p.type, x: p.x, y: p.y, w: 1, h: 1 });
    }
    this.G.weekday = (d.day - 1) % 7;
    this.G.festivalDecor = [2, 4, 5].includes(this.G.weekday);
    UI.showGameUI();
    Audio.ensure(); Audio.startMusic();
    UI.updateHUD();
    UI.toast(`Welcome back, ${d.name}! Day ${d.day} — ${WEEKDAYS[this.G.weekday]}`, 4000);
  },

  toTitle() {
    Voice.stop();
    UI.closeDialog();
    this.paused = false;
    this.G.screen = 'title';
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('controls').classList.add('hidden');
    UI.show('title');
  },

  /* ---------- frame ---------- */

  frame(dt) {
    const G = this.G;
    if (!G) return;
    G.timeSec += dt;
    const uiLock = !document.getElementById('dialog').classList.contains('hidden') ||
                   !document.getElementById('modal').classList.contains('hidden');
    if (G.screen === 'game' && !this.paused && !uiLock) this.update(dt);
    World.updateFx(dt);
    // render with smooth lerped camera
    const ctx = UI.ctx;
    const tx = Math.max(0, Math.min(G.map.w * TILE - ctx.canvas.width, G.player.x + 8 - ctx.canvas.width / 2));
    const ty = Math.max(0, Math.min(G.map.h * TILE - ctx.canvas.height, G.player.y + 8 - ctx.canvas.height / 2));
    if (G.camX === undefined) { G.camX = tx; G.camY = ty; }
    const k = 1 - Math.exp(-7 * dt);
    G.camX += (tx - G.camX) * k; G.camY += (ty - G.camY) * k;
    World.draw(ctx, G, { x: G.camX, y: G.camY });
    if (G.fadeA > 0) {
      ctx.fillStyle = `rgba(12,10,24,${Math.min(1, G.fadeA)})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    this._hudT -= dt;
    if (this._hudT <= 0) { this._hudT = 0.25; UI.updateHUD(); }
  },

  update(dt) {
    const G = this.G;
    // time
    const mult = { slow: 0.5, normal: 1, fast: 2 }[G.settings.speed] || 1;
    G.minute += dt * mult;
    G.hour = G.minute / 60;
    if (G.minute >= 26 * 60) { this.passOut(); return; }
    // player movement
    const p = G.player;
    const spd = G.energy <= 0 ? 55 : 92;
    if (Input.mag > 0.15) {
      p.moving = true;
      p.dir = { x: Input.x, y: Input.y };
      const len = Math.hypot(Input.x, Input.y) || 1;
      const vx = Input.x / len * spd * Input.mag * dt;
      const vy = Input.y / len * spd * Input.mag * dt;
      if (World.rectFree(G.map, p.x + 3 + vx, p.y + 4, 10, 10)) p.x += vx;
      if (World.rectFree(G.map, p.x + 3, p.y + 4 + vy, 10, 10)) p.y += vy;
    } else {
      const k = Input.keys;
      let mx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      let my = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      if (mx || my) {
        p.moving = true;
        const len = Math.hypot(mx, my);
        p.dir = { x: mx / len, y: my / len };
        const vx = mx / len * spd * dt;
        const vy = my / len * spd * dt;
        if (World.rectFree(G.map, p.x + 3 + vx, p.y + 4, 10, 10)) p.x += vx;
        if (World.rectFree(G.map, p.x + 3, p.y + 4 + vy, 10, 10)) p.y += vy;
      } else p.moving = false;
    }
    // screen fade transitions
    if (G.fadeDir) {
      G.fadeA = (G.fadeA || 0) + G.fadeDir * dt * 1.8;
      if (G.fadeA >= 1) { G.fadeA = 1; G.fadeDir = -1; if (G.onFaded) { const f = G.onFaded; G.onFaded = null; f(); } }
      if (G.fadeA <= 0 && G.fadeDir === -1) { G.fadeA = 0; G.fadeDir = 0; }
    }
    // npcs
    for (const n of G.map.npcs) this.updateNpc(n, dt);
    // encounters
    G.encounterT -= dt;
    if (G.encounterT <= 0) {
      G.encounterT = 40 + Math.random() * 40;
      this.tryEncounter();
    }
  },

  updateNpc(n, dt) {
    const G = this.G;
    const night = G.hour >= 21 || G.hour < 8;
    n.hidden = night && G.map.name === 'village';
    if (n.hidden) return;
    if (!n.tx || Math.hypot(n.tx - n.x, n.ty - n.y) < 8) {
      if (Math.random() < 0.3) { n.tx = null; n.moving = false; return; }
      const spots = n.def.wander;
      const s = spots[Math.floor(Math.random() * spots.length)];
      n.tx = s[0] * TILE + Math.random() * 16;
      n.ty = s[1] * TILE + Math.random() * 16;
    }
    const dx = n.tx - n.x, dy = n.ty - n.y;
    const len = Math.hypot(dx, dy);
    if (len > 4) {
      n.moving = true;
      n.dir = { x: dx / len, y: dy / len };
      const vx = dx / len * 30 * dt, vy = dy / len * 30 * dt;
      if (World.rectFree(G.map, n.x + 3 + vx, n.y + 4, 10, 10)) n.x += vx; else n.tx = null;
      if (World.rectFree(G.map, n.x + 3, n.y + 4 + vy, 10, 10)) n.y += vy; else n.ty = null;
    } else n.moving = false;
  },

  tryEncounter() {
    const G = this.G;
    if (G.map.name !== 'village') return;
    const near = G.map.npcs.filter(n => !n.hidden && Math.hypot(n.x - G.player.x, n.y - G.player.y) < 10 * TILE);
    if (!near.length || Math.random() > 0.55) return;
    const n = near[Math.floor(Math.random() * near.length)];
    const roll = Math.random();
    const line = (arr) => arr[Math.floor(Math.random() * arr.length)].replace('{n}', n.name);
    if (roll < 0.3) {
      UI.toast(line(ENCOUNTERS.snack));
      G.energy = Math.min(100, G.energy + 20);
      this.addHearts(n.id, 1);
      Audio.heart();
    } else if (roll < 0.5) {
      const items = ['turnip', 'potato', 'flower', 'wood'];
      const item = items[Math.floor(Math.random() * items.length)];
      if (!G.quests.some(q => q.npc === n.id)) {
        G.quests.push({ npc: n.id, item, reward: 30 });
        UI.toast(line(ENCOUNTERS.lost).replace('{item}', ITEMS[item].name), 5000);
        Voice.speak(`Hey! Could you bring me a ${ITEMS[item].name}? I'll pay you!`, n);
      }
    } else if (roll < 0.7) {
      const hasScarecrow = G.placed.some(p => p.type === 'scarecrow');
      const keys = Object.keys(G.crops);
      if (keys.length && !hasScarecrow) {
        const k = keys[Math.floor(Math.random() * keys.length)];
        delete G.crops[k];
        UI.toast(line(ENCOUNTERS.crows), 5000);
        Audio.error();
      } else {
        UI.toast(line(ENCOUNTERS.gossip));
        this.addHearts(n.id, 1);
      }
    } else {
      UI.toast(line(ENCOUNTERS.gossip));
      this.addHearts(n.id, 1);
      Audio.talk();
    }
  },

  /* ---------- actions ---------- */

  facingTile() {
    const p = this.G.player;
    return {
      x: Math.floor((p.x + 8 + p.dir.x * 18) / TILE),
      y: Math.floor((p.y + 10 + p.dir.y * 18) / TILE)
    };
  },

  cycleTool() {
    this.G.toolIndex = (this.G.toolIndex + 1) % TOOLS.length;
    const t = TOOLS[this.G.toolIndex];
    UI.toast(`${t.icon} ${t.name}`);
    Audio.click();
  },

  interact() {
    const G = this.G, p = G.player;
    if (G.map.name !== 'village' && G.map.name !== 'home') return;
    // npc
    for (const n of G.map.npcs) {
      if (!n.hidden && Math.hypot(n.x - p.x, n.y - p.y) < 30) { UI.openDialog(n.id); Audio.talk(); return; }
    }
    const ft = this.facingTile();
    const key = ft.x + ',' + ft.y;
    // door on facing or current tile
    const cur = { x: Math.floor((p.x + 8) / TILE), y: Math.floor((p.y + 12) / TILE) };
    for (const d of G.map.doors) {
      if ((d.x === ft.x && d.y === ft.y) || (d.x === cur.x && d.y === cur.y)) { this.useDoor(d); return; }
    }
    // object
    const o = World.objAt(G.map, ft.x, ft.y);
    if (o && !o.gone) {
      if (o.type === 'bed') { UI.openSleep(); return; }
      if (o.type === 'computer') { UI.openComputer(); Audio.door(); return; }
      if (o.type === 'workbench') { UI.openCraft(); return; }
      if (o.type === 'flower') {
        G.inventory.flower = (G.inventory.flower || 0) + 1;
        o.gone = true; World.addFx(o.x * TILE + 16, o.y * TILE + 10, '#ff9ec6', '+1 🌼');
        Audio.harvest(); UI.toast('Picked a wildflower 🌼');
        return;
      }
      if (o.type === 'fountain') {
        if (this.isPotluckTime()) { this.potluck(); return; }
        UI.toast('The fountain sparkles. On Wednesdays 5–8 PM it\'s potluck time! 🍲');
        return;
      }
    }
    // crop harvest
    if (G.crops[key]) {
      const c = G.crops[key];
      const crop = CROPS[c.crop];
      if (c.stage >= crop.days) {
        G.inventory[c.crop] = (G.inventory[c.crop] || 0) + 1;
        if (crop.regrow) c.stage = Math.floor(crop.days / 2); else delete G.crops[key];
        World.addFx(ft.x * TILE + 16, ft.y * TILE + 8, '#ffe36e', `+1 ${crop.name}`);
        Audio.harvest();
        G.energy = Math.max(0, G.energy - 2);
        return;
      }
    }
    // plant seeds on tilled soil
    if (G.tilled[key] !== undefined && !G.crops[key]) {
      const hasSeeds = Object.keys(G.inventory).some(id => ITEMS[id].type === 'seed' && G.inventory[id] > 0);
      if (hasSeeds) { UI.openSeedPicker(key); return; }
      UI.toast('Tilled soil — buy seeds at Marla\'s Market!');
      return;
    }
  },

  useDoor(d) {
    const G = this.G;
    Audio.door();
    if (d.kind === 'home') {
      G.map = this.homeMap;
      G.player.x = 10 * TILE; G.player.y = 13 * TILE;
      UI.toast('Home sweet home 🏠');
    } else if (d.kind === 'exit') {
      G.map = this.villageMap;
      G.player.x = 6 * TILE; G.player.y = 33 * TILE;
    } else if (d.kind === 'shop') {
      if (G.weekday === 6 || G.hour < 8 || G.hour >= 20) { UI.toast('Marla\'s Market is closed (open 8:00–20:00, closed Sundays)'); Audio.error(); return; }
      UI.openShop();
    } else if (d.kind === 'npc') {
      const lines = ['You knock. No answer — they\'re probably out enjoying the day!', 'A muffled "come in!" — but you decide to give them space.', 'You knock. Somewhere inside, a kettle whistles.'];
      UI.toast(lines[Math.floor(Math.random() * lines.length)]);
    }
  },

  useTool() {
    const G = this.G, p = G.player;
    const tool = TOOLS[G.toolIndex].id;
    const ft = this.facingTile();
    const key = ft.x + ',' + ft.y;
    const cost = { hoe: 2, can: 2, axe: 4, pick: 4, scythe: 2, hand: 0 }[tool] || 0;
    if (G.energy < cost) { UI.toast('Too tired... sleep to restore energy 😴'); Audio.error(); return; }
    // pending placement
    if (G.pendingPlace) {
      const ok = G.pendingPlace === 'scarecrow' ? (G.map.name === 'village' && this.inFarm(ft.x, ft.y)) : (G.map.name === 'home');
      if (ok && !World.objAt(G.map, ft.x, ft.y)) {
        G.map.objects.push({ type: G.pendingPlace, x: ft.x, y: ft.y, w: 1, h: 1 });
        G.placed.push({ map: G.map.name, type: G.pendingPlace, x: ft.x, y: ft.y });
        if (G.pendingPlace === 'wifi') G.flags.wifi = true;
        G.inventory[G.pendingPlace]--;
        World.addFx(ft.x * TILE + 16, ft.y * TILE + 8, '#8fd48f', 'Placed!');
        Audio.craft();
        G.pendingPlace = null;
        return;
      }
      UI.toast(G.pendingPlace === 'scarecrow' ? 'Place the scarecrow inside your farm plot' : 'Place the router inside your home');
      return;
    }
    const o = World.objAt(G.map, ft.x, ft.y);
    if (tool === 'hoe') {
      if (G.map.name === 'village' && this.inFarm(ft.x, ft.y) && G.map.tiles[ft.y][ft.x] === 0 && G.tilled[key] === undefined) {
        G.tilled[key] = false;
        G.energy -= cost; World.addFx(ft.x * TILE + 16, ft.y * TILE + 24, '#8a5f38'); Audio.plant();
      } else UI.toast('You can only till soil inside your fenced farm plot');
    } else if (tool === 'can') {
      if (G.tilled[key] !== undefined || G.crops[key]) {
        if (G.tilled[key] !== undefined) G.tilled[key] = true;
        if (G.crops[key]) G.crops[key].watered = true;
        G.energy -= cost; Audio.water();
        World.addFx(ft.x * TILE + 16, ft.y * TILE + 10, '#6ec6ff', '💧');
      } else UI.toast('Nothing to water here');
    } else if (tool === 'axe') {
      if (o && o.type === 'tree' && !o.gone) {
        o.hp--; G.energy -= cost; Audio.chop();
        World.addFx(o.x * TILE + 16, o.y * TILE + 12, '#c9a86a', '🪓');
        if (o.hp <= 0) { o.gone = true; G.inventory.wood = (G.inventory.wood || 0) + 3; World.addFx(o.x * TILE + 16, o.y * TILE + 8, '#8a5f38', '+3 wood'); }
      } else UI.toast('No tree there');
    } else if (tool === 'pick') {
      if (o && o.type === 'rock' && !o.gone) {
        o.hp--; G.energy -= cost; Audio.chop();
        World.addFx(o.x * TILE + 16, o.y * TILE + 12, '#9aa0a8', '⛏');
        if (o.hp <= 0) { o.gone = true; G.inventory.stone = (G.inventory.stone || 0) + 3; World.addFx(o.x * TILE + 16, o.y * TILE + 8, '#9aa0a8', '+3 stone'); }
      } else UI.toast('No rock there');
    } else if (tool === 'scythe') {
      if (o && o.type === 'weed' && !o.gone) {
        o.gone = true; G.inventory.fiber = (G.inventory.fiber || 0) + 2;
        G.energy -= cost; Audio.harvest();
        World.addFx(o.x * TILE + 16, o.y * TILE + 10, '#7cc468', '+2 fiber');
      } else UI.toast('No weeds there');
    }
  },

  inFarm(x, y) {
    const f = this.G.map.farm;
    return x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1;
  },

  plant(key, cropId) {
    const G = this.G;
    const seedId = Object.keys(ITEMS).find(id => ITEMS[id].type === 'seed' && ITEMS[id].crop === cropId);
    if (!G.inventory[seedId]) return;
    G.inventory[seedId]--;
    G.crops[key] = { crop: cropId, stage: 0, watered: G.tilled[key] === true, fertilized: false };
    G.energy = Math.max(0, G.energy - 1);
    Audio.plant();
    World.addFx(parseInt(key) * TILE + 16, parseInt(key.split(',')[1]) * TILE + 20, '#7cc468', '🌱');
  },

  /* ---------- economy / crafting ---------- */

  buyItem(id, price) {
    const G = this.G;
    if (G.money < price) { UI.toast('Not enough money!'); Audio.error(); return; }
    G.money -= price;
    G.inventory[id] = (G.inventory[id] || 0) + 1;
    Audio.coin();
    UI.toast(`Bought ${ITEMS[id].name}`);
  },

  sellItem(id) {
    const G = this.G;
    if (!G.inventory[id]) return;
    G.inventory[id]--;
    G.money += ITEMS[id].sell;
    Audio.coin();
    if (G.inventory[id] <= 0) delete G.inventory[id];
  },

  countCrops() {
    let n = 0;
    for (const id of Object.keys(this.G.inventory)) if (ITEMS[id].type === 'crop') n += this.G.inventory[id];
    return n;
  },

  canCraft(r) {
    const inv = this.G.inventory;
    for (const [k, v] of Object.entries(r.needs)) {
      if (k === 'anycrop') { if (this.countCrops() < v) return false; }
      else if ((inv[k] || 0) < v) return false;
    }
    return true;
  },

  craft(r) {
    if (!this.canCraft(r)) return;
    const G = this.G;
    for (const [k, v] of Object.entries(r.needs)) {
      if (k === 'anycrop') {
        let left = v;
        for (const id of Object.keys(G.inventory)) {
          if (ITEMS[id].type === 'crop' && left > 0) {
            const take = Math.min(G.inventory[id], left);
            G.inventory[id] -= take; left -= take;
            if (G.inventory[id] <= 0) delete G.inventory[id];
          }
        }
      } else {
        G.inventory[k] -= v;
        if (G.inventory[k] <= 0) delete G.inventory[k];
      }
    }
    G.inventory[r.id] = (G.inventory[r.id] || 0) + 1;
    Audio.craft();
    UI.toast(`Crafted ${r.name}! 🔨`);
  },

  useItem(id) {
    const G = this.G;
    if (!G.inventory[id]) return;
    if (id === 'coffee') {
      G.inventory.coffee--;
      if (G.inventory.coffee <= 0) delete G.inventory.coffee;
      G.energy = Math.min(100, G.energy + 40);
      Audio.eat();
      UI.toast('☕ Coffee! +40 energy. Tastes like the city... but better.');
    } else if (id === 'fertilizer') {
      const keys = Object.keys(G.crops);
      const target = keys.find(k => !G.crops[k].fertilized);
      if (!target) { UI.toast('No unfertilized crops right now'); return; }
      G.inventory.fertilizer--;
      if (G.inventory.fertilizer <= 0) delete G.inventory.fertilizer;
      G.crops[target].fertilized = true;
      Audio.craft();
      UI.toast('🌟 Fertilizer applied — that crop will grow faster!');
    } else if (id === 'scarecrow' || id === 'wifi') {
      G.pendingPlace = id;
      UI.closeModal();
      UI.toast(id === 'scarecrow' ? 'Tap a tile in your farm with B to place the scarecrow' : 'Go home and tap a tile with B to place the router');
    }
  },

  giveGift(npcId, itemId, cb) {
    const G = this.G, npc = NPCS[npcId];
    if (!G.inventory[itemId]) return;
    G.inventory[itemId]--;
    if (G.inventory[itemId] <= 0) delete G.inventory[itemId];
    let reply, h;
    if ((npc.loves || []).includes(itemId)) { reply = `Oh my goodness — ${ITEMS[itemId].name}! This is my absolute favorite! 💖`; h = 4; }
    else if ((npc.likes || []).includes(itemId)) { reply = `Oh, ${ITEMS[itemId].name}! You shouldn't have... thank you! 🙂`; h = 2; }
    else if ((npc.hates || []).includes(itemId)) { reply = `Oh... a ${ITEMS[itemId].name}? Um. Thanks, I guess... 😬`; h = -2; }
    else { reply = `A ${ITEMS[itemId].name} for me? How thoughtful! 😊`; h = 1; }
    this.addHearts(npcId, h);
    Audio.heart();
    UI.say(npc, reply, () => { if (cb) cb(); });
  },

  completeQuest(q) {
    const G = this.G;
    if (!G.inventory[q.item]) { UI.toast(`You don't have a ${ITEMS[q.item].name} yet`); return; }
    G.inventory[q.item]--;
    if (G.inventory[q.item] <= 0) delete G.inventory[q.item];
    G.money += q.reward;
    this.addHearts(q.npc, 2);
    G.quests = G.quests.filter(x => x !== q);
    Audio.coin(); Audio.heart();
    const npc = NPCS[q.npc];
    UI.say(npc, `You found it! Here's ${q.reward}g — you're a lifesaver, ${G.name}!`, () => UI.mainOptions());
  },

  potluck() {
    const G = this.G;
    const foods = ['jam', 'pickles'].filter(id => G.inventory[id] > 0);
    if (!foods.length) { UI.toast('Bring jam or pickles to the potluck! Craft them at the workbench 🍯'); return; }
    const body = document.createElement('div');
    body.innerHTML = '<p>What will you share at the potluck? 🍲</p>';
    for (const id of foods) {
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<span>${ITEMS[id].name} ×${G.inventory[id]}</span>`;
      const b = document.createElement('button');
      b.className = 'm-btn primary'; b.textContent = 'Share'; b.style.padding = '5px 12px';
      b.onclick = () => {
        G.inventory[id]--;
        if (G.inventory[id] <= 0) delete G.inventory[id];
        UI.closeModal();
        for (const n of G.map.npcs) this.addHearts(n.id, 2);
        Audio.jingle();
        Voice.speak('Potluck time! Everyone loves homemade ' + ITEMS[id].name + '!', NPCS.marla);
        UI.toast(`🍲 Everyone at the potluck loved your ${ITEMS[id].name}! +2 ❤ with everyone!`);
      };
      row.appendChild(b);
      body.appendChild(row);
    }
    UI.modal('🍲 Potluck Wednesday', body, [{ label: 'Cancel', fn: () => UI.closeModal() }]);
  },

  /* ---------- day cycle ---------- */

  sleep(wakeHour) {
    const G = this.G;
    const energy = { 6: 100, 8: 90, 10: 75, 12: 60 }[wakeHour] || 100;
    Audio.sleep();
    Voice.speak('Good night, Petalbrook.', null);
    G.onFaded = () => {
      this.newDay(wakeHour, false);
      G.energy = energy;
      UI.toast(`😴 You slept until ${String(wakeHour).padStart(2, '0')}:00. Energy: ${energy}`);
    };
    G.fadeA = 0; G.fadeDir = 1;
  },

  passOut() {
    const G = this.G;
    const lost = Math.floor(G.money * 0.1);
    G.money -= lost;
    Audio.error();
    Voice.speak('You stayed up too late...', null);
    G.onFaded = () => {
      this.newDay(6, true);
      G.energy = 60;
      UI.toast(`💫 You passed out at 2 AM! Lost ${lost}g. Wake up at home.`, 5000);
    };
    G.fadeA = 0; G.fadeDir = 1;
  },

  newDay(wakeHour, passout) {
    const G = this.G;
    G.day++;
    G.minute = wakeHour * 60;
    G.hour = wakeHour;
    G.weekday = (G.day - 1) % 7;
    G.festivalDecor = [2, 4, 5].includes(G.weekday);
    // crops
    for (const key of Object.keys(G.crops)) {
      const c = G.crops[key];
      if (c.watered) c.stage += c.fertilized ? 2 : 1;
      c.watered = false;
    }
    for (const key of Object.keys(G.tilled)) G.tilled[key] = false;
    // regrow trees/rocks, respawn weeds & flowers
    for (const o of this.villageMap.objects) {
      if ((o.type === 'tree' || o.type === 'rock' || o.type === 'weed') && o.gone) { o.gone = false; o.hp = 3; }
      if (o.type === 'flower' && o.gone) o.gone = false;
    }
    for (let i = 0; i < 4; i++) {
      const x = 2 + Math.floor(Math.random() * (this.villageMap.w - 4));
      const y = 2 + Math.floor(Math.random() * (this.villageMap.h - 4));
      if (this.villageMap.tiles[y][x] === 0 && !World.objAt(this.villageMap, x, y))
        this.villageMap.objects.push({ type: 'weed', x, y, w: 1, h: 1 });
    }
    // npcs reset
    for (const n of this.villageMap.npcs) { n.talkedToday = false; n.x = (n.def.home.x + 2) * TILE; n.y = (n.def.home.y + 5) * TILE; n.tx = null; n.hidden = false; }
    G.quests = [];
    if (passout) { G.map = this.villageMap; G.player.x = 6 * TILE; G.player.y = 33 * TILE; }
    this.save();
    const f = FESTIVALS[G.weekday];
    UI.toast(`📅 Day ${G.day} — ${WEEKDAYS[G.weekday]}! ${f.name}: ${f.desc}`, 6000);
    if ([2, 4, 5].includes(G.weekday)) Audio.jingle();
  }
};
