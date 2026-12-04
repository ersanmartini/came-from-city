/* Petalbrook 3D — game state, third-person camera, interactions, day cycle.
   Keeps the same API the UI expects (Game.*), now rendered in 3D. */

const SAVE_KEY = 'petalbrook3d_save_v1';

const Game = {
  G: null,
  paused: false,
  pendingGender: 'girl',
  R: null,

  newGame(name, gender) {
    World3D.buildVillage(); World3D.buildHome();
    const app = gender === 'girl'
      ? { skin: '#f5cfa8', hair: '#7a4a2a', color: '#e08bb0', gender: 'female' }
      : { skin: '#f0c8a0', hair: '#2c2620', color: '#4a6fa5', gender: 'male' };
    const pool = gender === 'girl' ? ['milo', 'theo', 'sam'] : ['lily', 'maya', 'jade'];
    this.G = {
      screen: 'game', scene: 'village', name, gender, appearance: app,
      player: { x: 13, z: 67, yaw: Math.PI, appearance: app },
      camYaw: Math.PI, camPitch: 0.55,
      day: 1, minute: 6 * 60, hour: 6, timeSec: 0,
      money: 100, energy: 100,
      inventory: { turnipSeed: 5 },
      toolIndex: 0,
      tilled: {}, crops: {}, placed: [],
      rel: {}, flags: {}, quests: [],
      encounterT: 45, pendingPlace: null,
      fadeA: 0, fadeDir: 0, onFaded: null,
      settings: this.settings ? { ...this.settings } : { sound: true, voice: true, speed: 'normal' }
    };
    Audio.sound = this.G.settings.sound;
    Voice.enabled = this.G.settings.voice;
    this.spawnNpcs(pool);
    this.initAnimals();
    this.G.weekday = 0;
    UI.intro(INTRO_LINES, () => {
      UI.showGameUI();
      Audio.ensure(); Audio.startMusic();
      UI.updateHUD();
      UI.toast('Move: joystick / WASD · drag screen to orbit camera · A = talk & interact · B = use tool · 🔨 changes tool', 6000);
    });
  },

  spawnNpcs(pool) {
    const ids = pool.concat(['marla', 'tom']);
    this.G.npcs = ids.map(id => {
      const def = NPCS[id];
      const app = { skin: def.skin, hair: def.hair, color: def.color, gender: def.gender };
      return {
        ...def, id, def, app, name: def.name, job: def.job,
        x: (def.home.x + 2.5) * T3, z: (def.home.y + 5.5) * T3,
        tx: null, tz: null, yaw: 0, moving: false, hidden: false, talkedToday: false,
        parts: World3D.charParts(app)
      };
    });
  },

  initAnimals() {
    // chickens by the farm, goats near the plaza, Biscuit the cow by the pond
    const defs = [
      ['chicken', 30, 62], ['chicken', 33, 60], ['chicken', 36, 63], ['chicken', 31, 66], ['chicken', 38, 61],
      ['goat', 56, 40], ['goat', 60, 38],
      ['cow', 100, 62]
    ];
    this.G.animals = defs.map(([type, x, z], i) => ({
      type, x, z, hx: x, hz: z, tx: null, tz: null, yaw: Math.random() * 6, moving: false,
      seed: i * 1.7, parts: World3D.animalMesh(type)
    }));
  },

  updateAnimals(dt) {
    for (const a of this.G.animals) {
      if (a.tx === null || Math.hypot(a.tx - a.x, a.tz - a.z) < 0.8) {
        if (Math.random() < 0.4) { a.tx = null; a.moving = false; continue; }
        a.tx = a.hx + (Math.random() - 0.5) * 10;
        a.tz = a.hz + (Math.random() - 0.5) * 10;
      }
      const dx = a.tx - a.x, dz = a.tz - a.z, len = Math.hypot(dx, dz);
      if (len > 0.5) {
        a.moving = true;
        a.yaw = Math.atan2(dx / len, dz / len);
        const sp = (a.type === 'cow' ? 1.6 : 2.6) * dt;
        a.x += dx / len * sp; a.z += dz / len * sp;
      } else a.moving = false;
    }
  },

  getNpc(id) { return this.G.npcs.find(n => n.id === id); },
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
      settings: G.settings, scene: G.scene, px: G.player.x, pz: G.player.z
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
  },
  resetSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} },

  continueGame() {
    let d;
    try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return; }
    if (!d) return;
    World3D.buildVillage(); World3D.buildHome();
    const app = d.gender === 'girl'
      ? { skin: '#f5cfa8', hair: '#7a4a2a', color: '#e08bb0', gender: 'female' }
      : { skin: '#f0c8a0', hair: '#2c2620', color: '#4a6fa5', gender: 'male' };
    const pool = d.gender === 'girl' ? ['milo', 'theo', 'sam'] : ['lily', 'maya', 'jade'];
    this.G = {
      screen: 'game', scene: d.scene || 'village', name: d.name, gender: d.gender, appearance: app,
      player: { x: d.px, z: d.pz, yaw: 0, appearance: app },
      camYaw: Math.PI, camPitch: 0.55,
      day: d.day, minute: d.minute, hour: d.minute / 60, timeSec: 0,
      money: d.money, energy: d.energy, inventory: d.inventory || {}, toolIndex: d.toolIndex || 0,
      tilled: d.tilled || {}, crops: d.crops || {}, placed: d.placed || [],
      rel: d.rel || {}, flags: d.flags || {}, quests: d.quests || [],
      encounterT: 45, pendingPlace: null, fadeA: 0, fadeDir: 0, onFaded: null,
      settings: d.settings || { sound: true, voice: true, speed: 'normal' }
    };
    Audio.sound = this.G.settings.sound;
    Voice.enabled = this.G.settings.voice;
    this.spawnNpcs(pool);
    this.initAnimals();
    this.G.weekday = (d.day - 1) % 7;
    UI.showGameUI();
    Audio.ensure(); Audio.startMusic();
    UI.updateHUD();
    UI.toast(`Welcome back, ${d.name}! Day ${d.day} — ${WEEKDAYS[this.G.weekday]}`, 4000);
  },

  toTitle() {
    Voice.stop();
    UI.closeDialog();
    this.paused = false;
    if (this.G) this.G.screen = 'title';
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
    this.render(dt);
    this._hudT = (this._hudT || 0) - dt;
    if (this._hudT <= 0) { this._hudT = 0.25; UI.updateHUD(); }
  },

  update(dt) {
    const G = this.G;
    const mult = { slow: 0.5, normal: 1, fast: 2 }[G.settings.speed] || 1;
    G.minute += dt * mult;
    G.hour = G.minute / 60;
    if (G.minute >= 26 * 60) { this.passOut(); return; }
    // fade
    if (G.fadeDir) {
      G.fadeA += G.fadeDir * dt * 1.6;
      if (G.fadeA >= 1) { G.fadeA = 1; G.fadeDir = -1; if (G.onFaded) { const f = G.onFaded; G.onFaded = null; f(); } }
      else if (G.fadeA <= 0) { G.fadeA = 0; G.fadeDir = 0; }
    }
    // movement
    const p = G.player;
    let mx = Input.x, my = Input.y;
    if (!Input.mag || Input.mag < 0.12) {
      mx = (Input.keys.right ? 1 : 0) - (Input.keys.left ? 1 : 0);
      my = (Input.keys.down ? 1 : 0) - (Input.keys.up ? 1 : 0);
    }
    const mag = Math.hypot(mx, my);
    if (mag > 0.12) {
      const len = Math.max(1, mag);
      const f = [Math.sin(G.camYaw), 0, Math.cos(G.camYaw)];
      const r = [Math.cos(G.camYaw), 0, -Math.sin(G.camYaw)];
      let wx = (f[0] * -my + r[0] * mx) / len;
      let wz = (f[2] * -my + r[2] * mx) / len;
      const spd = (G.energy <= 0 ? 5.5 : 10) * Math.min(1, mag);
      p.x += wx * spd * dt;
      p.z += wz * spd * dt;
      p.yaw = Math.atan2(wx, wz);
      p.moving = true;
    } else p.moving = false;
    this.collide(p);
    for (const n of G.npcs) this.updateNpc(n, dt);
    if (G.animals) this.updateAnimals(dt);
    G.encounterT -= dt;
    if (G.encounterT <= 0) { G.encounterT = 40 + Math.random() * 40; this.tryEncounter(); }
  },

  collide(p) {
    const V = World3D.village;
    p.x = Math.max(1, Math.min(MAP_W * T3 - 1, p.x));
    p.z = Math.max(1, Math.min(MAP_H * T3 - 1, p.z));
    const r = 0.5;
    const scene = G.sceneRef();
    const solids = scene === 'home' ? World3D.home.solids : V.solids;
    for (const s of solids) {
      if (s.r !== undefined) {
        const dx = p.x - s.cx, dz = p.z - s.cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < (s.r + r) * (s.r + r)) {
          const d = Math.sqrt(d2) || 0.01;
          p.x = s.cx + dx / d * (s.r + r);
          p.z = s.cz + dz / d * (s.r + r);
        }
      } else {
        const cx = Math.max(s.x0, Math.min(s.x1, p.x));
        const cz = Math.max(s.z0, Math.min(s.z1, p.z));
        const dx = p.x - cx, dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 0.0001) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
          else { p.z = s.z1 + r; }
        }
      }
    }
    // pond is solid
    if (scene === 'village') {
      const dx = (p.x / T3 - 54) / 4.2, dy = (p.z / T3 - 32) / 2.6;
      if (dx * dx + dy * dy < 1.1) { const l = Math.sqrt(dx * dx + dy * dy) || 0.01; p.x = (54 + dx / l * 4.2 * 1.05) * T3; p.z = (32 + dy / l * 2.6 * 1.05) * T3; }
    }
  },

  updateNpc(n, dt) {
    const G = this.G;
    n.hidden = (G.hour >= 21 || G.hour < 8) && G.sceneRef() === 'village';
    if (n.hidden) return;
    if (n.tx === null || Math.hypot(n.tx - n.x, n.tz - n.z) < 1) {
      if (Math.random() < 0.3) { n.tx = null; n.moving = false; return; }
      const s = n.def.wander[Math.floor(Math.random() * n.def.wander.length)];
      n.tx = (s[0] + 0.5) * T3 + (Math.random() - 0.5) * 2;
      n.tz = (s[1] + 0.5) * T3 + (Math.random() - 0.5) * 2;
    }
    const dx = n.tx - n.x, dz = n.tz - n.z;
    const len = Math.hypot(dx, dz);
    if (len > 0.5) {
      n.moving = true;
      n.yaw = Math.atan2(dx / len, dz / len);
      const sp = 3 * dt;
      n.x += dx / len * sp; n.z += dz / len * sp;
    } else n.moving = false;
  },

  tryEncounter() {
    const G = this.G;
    if (G.sceneRef() !== 'village') return;
    const near = G.npcs.filter(n => !n.hidden && Math.hypot(n.x - G.player.x, n.z - G.player.z) < 20);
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

  /* ---------- interactions ---------- */
  sceneRef() { return this.G.scene; },

  cycleTool() {
    this.G.toolIndex = (this.G.toolIndex + 1) % TOOLS.length;
    const t = TOOLS[this.G.toolIndex];
    UI.toast(`${t.icon} ${t.name}`);
    Audio.click();
  },

  nearestPlot() {
    const G = this.G, p = G.player;
    const f = World3D.village.farm;
    let best = null, bd = 3.2;
    for (let ty = f.y0; ty <= f.y1; ty++) for (let tx = f.x0; tx <= f.x1; tx++) {
      const cx = (tx + 0.5) * T3, cz = (ty + 0.5) * T3;
      const d = Math.hypot(cx - p.x, cz - p.z);
      if (d < bd) { bd = d; best = { tx, ty, key: tx + ',' + ty }; }
    }
    return best;
  },

  interact() {
    const G = this.G, p = G.player;
    for (const n of G.npcs) {
      if (!n.hidden && Math.hypot(n.x - p.x, n.z - p.z) < 2.6) { UI.openDialog(n.id); Audio.talk(); return; }
    }
    const doors = G.sceneRef() === 'home' ? World3D.home.doors : World3D.village.doors;
    for (const d of doors) {
      const dx = (d.tx + 0.5) * T3 - p.x, dz = (d.ty + 0.5) * T3 - p.z;
      const dd = G.sceneRef() === 'home' ? Math.hypot(d.tx * 1 - p.x, 1 - p.z) : Math.hypot(dx, dz);
      if (dd < 2.4) { this.useDoor(d); return; }
    }
    if (G.sceneRef() === 'home') {
      // bed (2,1)-(4,2) tiles of 24x16 room in units: bed at x 2..5.4, z 1..3.2
      if (p.x > 1 && p.x < 6 && p.z > 0.5 && p.z < 4) { UI.openSleep(); return; }
      if (p.x > 7 && p.x < 11 && p.z < 3) { UI.openComputer(); Audio.door(); return; }
      if (p.x > 17 && p.x < 21 && p.z < 3.5) { UI.openCraft(); return; }
      if (p.x > 2 && p.x < 5.5 && p.z > 7.5 && p.z < 9.5) { UI.toast('📚 Books from the city library... and "Beginner\'s Guide to Mud". Home library!'); Audio.click(); return; }
      if (p.x > 19.5 && p.x < 22.5 && p.z > 5 && p.z < 7.5) { UI.toast('👔 Your whole wardrobe now fits in one suitcase. Progress?'); Audio.click(); return; }
      if (p.x > 13.5 && p.x < 15.5 && p.z < 2.5) { UI.toast('🧊 Fridge: leftovers from the city... mostly takeout menus and one sad basil.'); Audio.click(); return; }
      if (p.x > 10 && p.x < 13 && p.z > 7.5 && p.z < 9.5) { UI.toast('📺 Channel 3: "Cow Facts". You watch. It\'s better than city TV.'); Audio.click(); return; }
      UI.toast('Home sweet home 🏠');
      return;
    }
    // animals
    for (const a of (G.animals || [])) {
      if (Math.hypot(a.x - p.x, a.z - p.z) < 2.4) {
        const lines = {
          chicken: ['The chicken clucks happily at you 🐔', 'A chicken bocks softly. You feel loved 🐔', 'The chicken pecks the ground... finds nothing. Classic chicken 🐔'],
          cow: ['Biscuit the cow moos warmly 🐄', 'Biscuit lopes over and nuzzles your hand 🐄'],
          goat: ['The goat stares at you. Judgmentally 🐐', 'The goat headbutts your leg affectionately 🐐']
        };
        UI.toast((lines[a.type] || lines.chicken)[Math.floor(Math.random() * (lines[a.type] || lines.chicken).length)]);
        Audio.talk();
        if (a.type === 'chicken' && Math.random() < 0.35) {
          G.inventory.egg = (G.inventory.egg || 0) + 1;
          UI.toast('+1 Egg 🥚');
        } else if (a.type === 'cow' && Math.random() < 0.3) {
          G.inventory.milk = (G.inventory.milk || 0) + 1;
          UI.toast('+1 Milk 🥛');
        }
        return;
      }
    }
    // fountain / potluck
    const fd = Math.hypot(32 * T3 - p.x, 21 * T3 - p.z);
    if (fd < 4.5) {
      if (this.isPotluckTime()) { this.potluck(); return; }
      UI.toast('The fountain sparkles. Potluck Wednesdays 5–8 PM! 🍲');
      return;
    }
    // flowers
    const V = World3D.village;
    for (const fl of V.flowers) {
      if (fl.gone) continue;
      if (Math.hypot((fl.x + 0.5) * T3 - p.x, (fl.y + 0.5) * T3 - p.z) < 2) {
        fl.gone = true;
        G.inventory.flower = (G.inventory.flower || 0) + 1;
        Audio.harvest(); UI.toast('Picked a wildflower 🌼');
        return;
      }
    }
    // crops
    const plot = this.nearestPlot();
    if (plot && G.crops[plot.key]) {
      const c = G.crops[plot.key];
      const crop = CROPS[c.crop];
      if (c.stage >= crop.days) {
        G.inventory[c.crop] = (G.inventory[c.crop] || 0) + 1;
        if (crop.regrow) c.stage = Math.floor(crop.days / 2); else delete G.crops[plot.key];
        Audio.harvest();
        G.energy = Math.max(0, G.energy - 2);
        UI.toast(`+1 ${crop.name} 🧺`);
        return;
      }
    }
    if (plot && G.tilled[plot.key] !== undefined && !G.crops[plot.key]) {
      const hasSeeds = Object.keys(G.inventory).some(id => ITEMS[id].type === 'seed' && G.inventory[id] > 0);
      if (hasSeeds) { UI.openSeedPicker(plot.key); return; }
      UI.toast('Tilled soil — buy seeds at Marla\'s Market!');
      return;
    }
  },

  useDoor(d) {
    const G = this.G;
    Audio.door();
    if (d.kind === 'home') {
      G.scene = 'home';
      G.player.x = 12; G.player.z = 13;
      UI.toast('Home sweet home 🏠');
    } else if (d.kind === 'exit') {
      G.scene = 'village';
      G.player.x = 13; G.player.z = 66;
    } else if (d.kind === 'shop') {
      if (G.weekday === 6 || G.hour < 8 || G.hour >= 20) { UI.toast('Marla\'s Market is closed (8:00–20:00, closed Sundays)'); Audio.error(); return; }
      UI.openShop();
    } else if (d.kind === 'npc') {
      const lines = ['You knock. No answer — they\'re probably out enjoying the day!', 'A muffled "come in!" — but you decide to give them space.', 'You knock. Somewhere inside, a kettle whistles.'];
      UI.toast(lines[Math.floor(Math.random() * lines.length)]);
    }
  },

  useTool() {
    const G = this.G, p = G.player;
    const tool = TOOLS[G.toolIndex].id;
    const cost = { hoe: 2, can: 2, axe: 4, pick: 4, scythe: 2, hand: 0 }[tool] || 0;
    if (G.energy < cost) { UI.toast('Too tired... sleep to restore energy 😴'); Audio.error(); return; }
    if (G.scene !== 'village') { UI.toast('You can only farm outside'); return; }
    const plot = this.nearestPlot();
    const V = World3D.village;
    if (G.pendingPlace) {
      if (plot && G.pendingPlace === 'scarecrow') {
        G.placed.push({ type: 'scarecrow', tx: plot.tx, ty: plot.ty });
        G.inventory.scarecrow--; Audio.craft();
        UI.toast('Scarecrow placed! Crows will stay away. 🎃');
        G.pendingPlace = null;
      } else UI.toast('Place the scarecrow on your farm plot');
      return;
    }
    if (tool === 'hoe') {
      if (plot && G.tilled[plot.key] === undefined) {
        G.tilled[plot.key] = false;
        G.energy -= cost; Audio.plant();
        UI.toast('Tilled soil 🌱');
      } else UI.toast('Till a plot inside your fenced farm');
    } else if (tool === 'can') {
      if (plot && (G.tilled[plot.key] !== undefined || G.crops[plot.key])) {
        if (G.tilled[plot.key] !== undefined) G.tilled[plot.key] = true;
        if (G.crops[plot.key]) G.crops[plot.key].watered = true;
        G.energy -= cost; Audio.water();
      } else UI.toast('Nothing to water here');
    } else if (tool === 'axe' || tool === 'pick') {
      const list = tool === 'axe' ? V.trees : V.rocks;
      for (const o of list) {
        if (o.gone) continue;
        if (Math.hypot((o.x + 0.5) * T3 - p.x, (o.y + 0.5) * T3 - p.z) < 2.4) {
          o.hp--; G.energy -= cost; Audio.chop();
          if (o.hp <= 0) {
            o.gone = true;
            if (tool === 'axe') G.inventory.wood = (G.inventory.wood || 0) + 3; else G.inventory.stone = (G.inventory.stone || 0) + 3;
            UI.toast(tool === 'axe' ? '+3 wood 🪵' : '+3 stone 🪨');
          }
          return;
        }
      }
      UI.toast(tool === 'axe' ? 'No tree there' : 'No rock there');
    } else if (tool === 'scythe') {
      for (const wd of V.weeds) {
        if (wd.gone) continue;
        if (Math.hypot((wd.x + 0.5) * T3 - p.x, (wd.y + 0.5) * T3 - p.z) < 2.2) {
          wd.gone = true;
          G.inventory.fiber = (G.inventory.fiber || 0) + 2;
          G.energy -= cost; Audio.harvest();
          UI.toast('+2 fiber 🌾');
          return;
        }
      }
      UI.toast('No weeds there');
    }
  },

  plant(key, cropId) {
    const G = this.G;
    const seedId = Object.keys(ITEMS).find(id => ITEMS[id].type === 'seed' && ITEMS[id].crop === cropId);
    if (!G.inventory[seedId]) return;
    G.inventory[seedId]--;
    G.crops[key] = { crop: cropId, stage: 0, watered: G.tilled[key] === true, fertilized: false };
    G.energy = Math.max(0, G.energy - 1);
    Audio.plant();
  },

  /* ---------- economy / crafting (same as 2D) ---------- */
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
      G.inventory.coffee--; if (G.inventory.coffee <= 0) delete G.inventory.coffee;
      G.energy = Math.min(100, G.energy + 40);
      Audio.eat();
      UI.toast('☕ Coffee! +40 energy.');
    } else if (id === 'fertilizer') {
      const keys = Object.keys(G.crops);
      const target = keys.find(k => !G.crops[k].fertilized);
      if (!target) { UI.toast('No unfertilized crops right now'); return; }
      G.inventory.fertilizer--; if (G.inventory.fertilizer <= 0) delete G.inventory.fertilizer;
      G.crops[target].fertilized = true;
      Audio.craft();
      UI.toast('🌟 Fertilizer applied!');
    } else if (id === 'scarecrow') {
      G.pendingPlace = 'scarecrow';
      UI.closeModal();
      UI.toast('Walk to your farm and press B to place the scarecrow');
    } else if (id === 'wifi') {
      G.flags.wifi = true;
      G.inventory.wifi--; if (G.inventory.wifi <= 0) delete G.inventory.wifi;
      Audio.craft();
      UI.toast('📶 Wi-Fi Router installed at home! 5 bars!');
    }
  },
  giveGift(npcId, itemId, cb) {
    const G = this.G, npc = NPCS[npcId];
    if (!G.inventory[itemId]) return;
    G.inventory[itemId]--;
    if (G.inventory[itemId] <= 0) delete G.inventory[itemId];
    let reply, h;
    if ((npc.loves || []).includes(itemId)) { reply = `Oh my goodness — ${ITEMS[itemId].name}! My absolute favorite! 💖`; h = 4; }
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
    if (!foods.length) { UI.toast('Bring jam or pickles! Craft them at the workbench 🍯'); return; }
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
        for (const n of G.npcs) this.addHearts(n.id, 2);
        Audio.jingle();
        Voice.speak('Potluck time! Everyone loves homemade ' + ITEMS[id].name + '!', NPCS.marla);
        UI.toast(`🍲 Everyone loved your ${ITEMS[id].name}! +2 ❤ with everyone!`);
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
      UI.toast(`💫 You passed out at 2 AM! Lost ${lost}g.`, 5000);
    };
    G.fadeA = 0; G.fadeDir = 1;
  },
  newDay(wakeHour, passout) {
    const G = this.G;
    G.day++;
    G.minute = wakeHour * 60;
    G.hour = wakeHour;
    G.weekday = (G.day - 1) % 7;
    for (const key of Object.keys(G.crops)) {
      const c = G.crops[key];
      if (c.watered) c.stage += c.fertilized ? 2 : 1;
      c.watered = false;
    }
    for (const key of Object.keys(G.tilled)) G.tilled[key] = false;
    const V = World3D.village;
    for (const o of V.trees.concat(V.rocks, V.weeds, V.flowers)) { o.gone = false; o.hp = 3; }
    for (let i = 0; i < 4; i++) {
      const x = 2 + Math.floor(Math.random() * (MAP_W - 4));
      const y = 2 + Math.floor(Math.random() * (MAP_H - 4));
      if (V.tiles[y][x] === 0 && !V.weeds.some(w => w.x === x && w.y === y && !w.gone))
        V.weeds.push({ x, y, gone: false, hp: 3 });
    }
    for (const n of G.npcs) { n.talkedToday = false; n.x = (n.def.home.x + 2.5) * T3; n.z = (n.def.home.y + 5.5) * T3; n.tx = null; n.hidden = false; }
    G.quests = [];
    if (passout) { G.scene = 'village'; G.player.x = 13; G.player.z = 67; }
    this.save();
    const f = FESTIVALS[G.weekday];
    UI.toast(`📅 Day ${G.day} — ${WEEKDAYS[G.weekday]}! ${f.name}: ${f.desc}`, 6000);
    if ([2, 4, 5].includes(G.weekday)) Audio.jingle();
  },

  /* ---------- 3D rendering ---------- */
  render(dt) {
    const G = this.G, R = this.R;
    const p = G.player;
    // third-person camera
    const pitch = G.camPitch, dist = 10.5;
    const eye = [
      p.x - Math.sin(G.camYaw) * Math.cos(pitch) * dist,
      1.2 + Math.sin(pitch) * dist,
      p.z - Math.cos(G.camYaw) * Math.cos(pitch) * dist
    ];
    eye[1] = Math.max(1.5, eye[1]);
    const cam = { eye, target: [p.x, 1.7, p.z], fov: 1.05 };
    const env = World3D.envFor(G.hour, G.timeSec, eye);
    R.begin(env);
    if (G.scene === 'home') this.renderHome(R, env);
    else this.renderVillage(R, env, G);
    R.render(cam);
    // screen-space fade overlay
    if (G.fadeA > 0) {
      const ctx = UI.ctx;
      ctx.fillStyle = `rgba(12,10,24,${Math.min(1, G.fadeA)})`;
      ctx.fillRect(0, 0, R.w, R.h);
    }
  },

  renderVillage(R, env, G) {
    const V = World3D.village;
    if (!V._terrain) {
      V._terrain = World3D.terrainMesh(V);
      V._water = World3D.waterMesh(V);
      V._tree = World3D.treeMesh();
      V._rock = World3D.rockMesh();
      V._fence = World3D.fenceMesh();
      V._fountain = World3D.fountainMesh();
      V._fountainWater = World3D.fountainWaterMesh();
      V._flowerMeshes = {};
      V._houseMeshes = V.houses.map(([x, y, hue]) => {
        const h = World3D.houseMesh(hue, false);
        const win = Mesh.create(); Mesh.box(win, 1.5, 1.5, 0.15, [255, 215, 110], { emissive: true });
        const door = Mesh.create(); Mesh.box(door, 1.8, 2.8, 0.2, [107, 74, 42]);
        return { x, y, ...h, win, door };
      });
      const sh = World3D.houseMesh('#7a9cc4', true);
      V._shopMesh = { x: V.shop.x, y: V.shop.y, ...sh };
      const ph = World3D.houseMesh(V.playerHome.hue, false);
      const pwin = Mesh.create(); Mesh.box(pwin, 1.5, 1.5, 0.15, [255, 215, 110], { emissive: true });
      const pdoor = Mesh.create(); Mesh.box(pdoor, 1.8, 2.8, 0.2, [107, 74, 42]);
      V._playerHomeMesh = { x: V.playerHome.x, y: V.playerHome.y, ...ph, win: pwin, door: pdoor };
      V._fences = [];
      const f = V.farm;
      for (let x = f.x0 - 1; x <= f.x1 + 1; x++) {
        V._fences.push([x, f.y0 - 1]);
        if (x !== 16 && x !== 17) V._fences.push([x, f.y1 + 1]);
      }
      for (let y = f.y0; y <= f.y1; y++) { V._fences.push([f.x0 - 1, y]); V._fences.push([f.x1 + 1, y]); }
      V._scarecrow = (() => { const m = Mesh.create(); Mesh.box(m, 0.3, 2.2, 0.3, [107, 74, 42]); const h = Mesh.create(); Mesh.box(h, 1.4, 1.0, 0.2, [232, 196, 106]); const hd = Mesh.create(); Mesh.box(hd, 0.8, 0.8, 0.8, [232, 160, 74]); return { m, h, hd }; })();
    }
    R.add(V._terrain, M4.ident());
    R.add(V._water, M4.ident(), { water: 1 });
    const night = env.night > 0.5;
    for (const h of V._houseMeshes) {
      const m = M4.translate((h.x + 2.5) * T3, h.wallH / 2, (h.y + 2) * T3);
      R.add(h.mesh, m);
      R.add(h.win, M4.translate((h.x + 1.2) * T3, h.wallH * 0.55, (h.y + 4) * T3 + h.d / 2 + 0.05));
      R.add(h.win, M4.translate((h.x + 3.8) * T3, h.wallH * 0.55, (h.y + 4) * T3 + h.d / 2 + 0.05));
      R.add(h.door, M4.translate((h.x + 2.5) * T3, 1.4, (h.y + 4) * T3 + h.d / 2 + 0.05));
      if (night) {
        R.add(h.win, M4.translate((h.x + 1.2) * T3, h.wallH * 0.55, (h.y + 4) * T3 + h.d / 2 + 0.06));
      }
    }
    // player home
    const ph = V._playerHomeMesh;
    R.add(ph.mesh, M4.translate((ph.x + 3) * T3, ph.wallH / 2, (ph.y + 2) * T3));
    R.add(ph.door, M4.translate((ph.x + 2) * T3, 1.4, (ph.y + 4) * T3 + ph.d / 2 + 0.05));
    // shop
    const sh = V._shopMesh;
    R.add(sh.mesh, M4.translate((sh.x + 3.5) * T3, sh.wallH / 2, (sh.y + 2.5) * T3));
    // fountain
    R.add(V._fountain, M4.translate(32 * T3, 0.5, 21 * T3));
    R.add(V._fountainWater, M4.translate(32 * T3, 0.85, 21 * T3));
    // trees / rocks / flowers / weeds / fences
    for (const t of V.trees) {
      if (t.gone) continue;
      const x = (t.x + 0.5) * T3, z = (t.y + 0.5) * T3;
      R.add(V._tree.trunk, M4.translate(x, 1.3, z));
      R.add(V._tree.canopy, M4.translate(x, 3.2, z));
      R.add(V._tree.canopy2, M4.translate(x, 5.0, z));
    }
    for (const rk of V.rocks) if (!rk.gone) R.add(V._rock, M4.translate((rk.x + 0.5) * T3, 0.55, (rk.y + 0.5) * T3));
    for (const fl of V.flowers) {
      if (fl.gone) continue;
      if (!V._flowerMeshes[fl.color]) V._flowerMeshes[fl.color] = World3D.flowerMesh(fl.color);
      R.add(V._flowerMeshes[fl.color], M4.translate((fl.x + 0.5) * T3, 0.45, (fl.y + 0.5) * T3));
    }
    for (const wd of V.weeds) if (!wd.gone) R.add(World3D.weedMesh(), M4.translate((wd.x + 0.5) * T3, 0.22, (wd.y + 0.5) * T3));
    for (const [fx, fy] of V._fences) R.add(V._fence, M4.translate((fx + 0.5) * T3, 0.55, (fy + 0.5) * T3));
    // farm: tilled soil + crops
    const farm = Mesh.create();
    for (const key of Object.keys(G.tilled)) {
      const [tx, ty] = key.split(',').map(Number);
      Mesh.groundQuad(farm, tx * T3 + 0.15, ty * T3 + 0.15, (tx + 1) * T3 - 0.15, (ty + 1) * T3 - 0.15, 0.05, G.tilled[key] ? [110, 69, 38] : [138, 95, 56]);
    }
    R.add(farm, M4.ident());
    for (const key of Object.keys(G.crops)) {
      const c = G.crops[key];
      const [tx, ty] = key.split(',').map(Number);
      const cx = (tx + 0.5) * T3, cz = (ty + 0.5) * T3;
      const crop = CROPS[c.crop];
      const s = 0.25 + Math.min(1, c.stage / crop.days) * 0.75;
      const cm = Mesh.create();
      Mesh.box(cm, 0.12, 0.9 * s, 0.5 * s, [63, 143, 58]);
      R.add(cm, M4.translate(cx - 0.15 * s, 0.45 * s, cz));
      const cm2 = Mesh.create();
      Mesh.box(cm2, 0.5 * s, 0.9 * s, 0.12, [87, 168, 78]);
      R.add(cm2, M4.translate(cx + 0.15 * s, 0.45 * s, cz));
      if (c.stage >= crop.days) {
        const fm = Mesh.create();
        Mesh.box(fm, 0.5 * s, 0.4 * s, 0.5 * s, hexToRgb(crop.color), { emissive: true });
        R.add(fm, M4.translate(cx, 0.95 * s, cz));
      }
    }
    for (const sc of G.placed) {
      if (sc.type !== 'scarecrow') continue;
      const x = (sc.tx + 0.5) * T3, z = (sc.ty + 0.5) * T3;
      R.add(V._scarecrow.m, M4.translate(x, 1.1, z));
      R.add(V._scarecrow.h, M4.translate(x, 2.2, z));
      R.add(V._scarecrow.hd, M4.translate(x, 2.8, z));
    }
    // npcs + animals + player
    const p = G.player;
    for (const a of (G.animals || [])) World3D.drawAnimal(R, a, G.timeSec);
    for (const n of G.npcs) {
      if (n.hidden) continue;
      World3D.drawCharacter(R, n.parts, n.x, n.z, n.yaw, n.moving, G.timeSec, n.app);
    }
    World3D.drawCharacter(R, G.playerParts || (G.playerParts = World3D.charParts(G.player.appearance)), p.x, p.z, p.yaw, p.moving, G.timeSec, G.player.appearance);
  },

  renderHome(R, env) {
    const G = this.G;
    if (!this._home) this._home = World3D.homeMeshes();
    const H = this._home;
    R.add(H.floor, M4.ident());
    // walls: back wall at z=0, plus sides
    R.add(H.walls, M4.translate(12, 2, 0.3));
    const sideL = Mesh.create(); Mesh.box(sideL, 0.6, 4, 16, [214, 188, 144]);
    const sideR = sideL, front = Mesh.create(); Mesh.box(front, 24, 4, 0.6, [214, 188, 144]);
    R.add(sideL, M4.translate(0.3, 2, 8));
    R.add(sideR, M4.translate(23.7, 2, 8));
    R.add(front, M4.translate(12, 2, 15.7));
    R.add(H.rug, M4.ident());
    R.add(H.bed, M4.translate(3.7, 0.5, 2.1));
    R.add(H.bedTop, M4.translate(3.7, 1.1, 2.1));
    R.add(H.desk, M4.translate(9, 0.8, 1.2));
    R.add(H.screen, M4.translate(9, 2.1, 1.2));
    R.add(H.bench, M4.translate(19, 0.7, 1.8));
    R.add(H.table, M4.translate(11.5, 0.6, 9));
    // furniture
    R.add(H.shelf, M4.translate(3.5, 1.6, 8.6));
    for (let i = 0; i < 6; i++) R.add(H.books, M4.translate(2.2 + i * 0.55, 2.6, 8.9));
    R.add(H.wardrobe, M4.translate(21, 1.7, 6));
    R.add(H.fridge, M4.translate(14.5, 1.3, 1.2));
    R.add(H.tv, M4.translate(11.5, 2.0, 8.6));
    R.add(H.tvGlow, M4.translate(11.5, 2.0, 8.45));
    R.add(H.lamp, M4.translate(6, 0.8, 1.4));
    R.add(H.fireplace, M4.translate(0.9, 1.1, 11));
    const night = env.night > 0.5;
    if (night) {
      R.add(H.lampGlow, M4.translate(6, 1.75, 1.4));
      R.add(H.fire, M4.translate(0.9, 1.0, 10.6));
    }
    if (G.flags.wifi) {
      const wm = Mesh.create(); Mesh.box(wm, 0.8, 0.5, 0.3, [58, 63, 74], { emissive: true });
      R.add(wm, M4.translate(14, 1.2, 1.0));
    }
    World3D.drawCharacter(R, G.playerParts || (G.playerParts = World3D.charParts(G.player.appearance)), G.player.x, G.player.z, G.player.yaw, G.player.moving, G.timeSec, G.player.appearance);
  }
};
