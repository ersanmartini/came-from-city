/* Petalbrook — UI: screens, dialog box with typewriter + voice, modals, HUD */

const UI = {
  dlg: null,
  typeTimer: null,
  fullText: '',
  screen: 'title',

  $(id) { return document.getElementById(id); },

  init() {
    this.canvas = this.$('game');
    this.ctx = this.canvas.getContext('2d');
    // title
    this.$('btn-new').onclick = () => { Audio.ensure(); Audio.click(); this.show('char'); };
    this.$('btn-continue').onclick = () => { Audio.ensure(); Audio.click(); Game.continueGame(); };
    this.$('btn-settings').onclick = () => { Audio.click(); this.show('settings'); this._settingsFrom = 'title'; };
    this.$('btn-back-title').onclick = () => { Audio.click(); this.show('title'); };
    this.$('btn-back-from-settings').onclick = () => { Audio.click(); this.show(this._settingsFrom === 'pause' ? 'pause' : 'title'); if (this._settingsFrom === 'pause') Game.paused = true; };
    // char select
    this.$('gender-girl').onclick = () => this.pickGender('girl');
    this.$('gender-boy').onclick = () => this.pickGender('boy');
    this.$('btn-start').onclick = () => {
      const name = (this.$('char-name').value || '').trim() || (Game.pendingGender === 'girl' ? 'Rose' : 'Finn');
      Audio.click(); Game.newGame(name, Game.pendingGender || 'girl');
    };
    // settings
    this.$('set-sound').onclick = () => { Game.settings.sound = !Game.settings.sound; Audio.ensure(); if (Game.settings.sound) Audio.click(); this.refreshSettings(); };
    this.$('set-voice').onclick = () => { Game.settings.voice = !Game.settings.voice; Voice.enabled = Game.settings.voice; this.refreshSettings(); if (Game.settings.voice) Voice.speak('Voice acting on!', null); };
    this.$('set-speed').onclick = () => {
      const order = ['slow', 'normal', 'fast'];
      const i = order.indexOf(Game.settings.speed);
      Game.settings.speed = order[(i + 1) % order.length];
      Audio.click(); this.refreshSettings();
    };
    this.$('set-reset').onclick = () => {
      this.modal('Reset save?', '<p>This will erase your saved game forever.</p>',
        [{ label: 'Yes, erase', cls: 'danger', fn: () => { Game.resetSave(); this.toast('Save erased'); this.refreshSettings(); } },
         { label: 'Cancel', fn: () => {} }]);
    };
    // pause
    this.$('btn-resume').onclick = () => { Audio.click(); Game.paused = false; this.hideScreens(); };
    this.$('btn-save').onclick = () => { Audio.click(); Game.save(); this.toast('Game saved 💾'); };
    this.$('btn-pause-settings').onclick = () => { Audio.click(); this._settingsFrom = 'pause'; this.show('settings'); };
    this.$('btn-quit-title').onclick = () => { Audio.click(); Game.save(); Game.toTitle(); };
    // hud
    this.$('btn-inv').onclick = () => { Audio.click(); this.openInventory(); };
    this.$('btn-craft').onclick = () => { Audio.click(); this.openCraft(); };
    this.$('btn-menu').onclick = () => { Audio.click(); Game.paused = true; this.show('pause'); };
    // intro
    this.$('btn-intro-next').onclick = () => this.introNext();
    // dialog click to skip typewriter
    this.$('dialog').addEventListener('click', (e) => {
      if (e.target.classList.contains('dlg-opt')) return;
      if (this.typeTimer) this.finishType();
    });
  },

  refreshSettings() {
    this.$('set-sound').textContent = `🔊 Sound: ${Game.settings.sound ? 'On' : 'Off'}`;
    this.$('set-voice').textContent = `🗣 Voice acting: ${Game.settings.voice ? 'On' : 'Off'}`;
    const names = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };
    this.$('set-speed').textContent = `⏱ Time: ${names[Game.settings.speed]}`;
  },

  pickGender(g) {
    Audio.click();
    Game.pendingGender = g;
    this.$('gender-girl').classList.toggle('sel', g === 'girl');
    this.$('gender-boy').classList.toggle('sel', g === 'boy');
    this.drawPreview(g);
  },

  drawPreview(g) {
    const c = this.$('preview-canvas').getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 96, 120);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, 0, 96, 120);
    const app = g === 'girl'
      ? { skin: '#f5cfa8', hair: '#7a4a2a', color: '#e08bb0', gender: 'female' }
      : { skin: '#f0c8a0', hair: '#2c2620', color: '#4a6fa5', gender: 'male' };
    Sprites.drawChar(c, 6, 6, app, 6, { dir: 'down', frame: 0 });
  },

  show(name) {
    this.hideScreens();
    this.screen = name;
    this.$(name + '-screen').classList.remove('hidden');
    if (name === 'title') {
      this.$('btn-continue').classList.toggle('hidden', !Game.hasSave());
    }
    if (name === 'settings') this.refreshSettings();
  },

  hideScreens() {
    for (const s of ['title', 'char', 'settings', 'pause', 'intro']) this.$(s + '-screen').classList.add('hidden');
    this.screen = null;
  },

  showGameUI() {
    this.hideScreens();
    this.$('hud').classList.remove('hidden');
    this.$('controls').classList.remove('hidden');
    this.screen = 'game';
  },

  toast(msg, ms) {
    const t = this.$('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => t.classList.add('hidden'), ms || 2600);
  },

  updateHUD() {
    const G = Game.G;
    const week = Math.floor((G.day - 1) / 7) + 1;
    this.$('hud-day').textContent = `Week ${week} · Day ${G.day} · ${WEEKDAYS[G.weekday]}`;
    const hh = Math.floor(G.minute / 60) % 24, mm = Math.floor(G.minute % 60);
    this.$('hud-clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    this.$('hud-money').textContent = `${G.money}g`;
    this.$('energy-fill').style.width = Math.max(0, G.energy) + '%';
    const f = FESTIVALS[G.weekday];
    const el = this.$('hud-festival');
    el.textContent = `🎉 ${f.name} — ${f.desc}`;
    el.classList.remove('hidden');
  },

  /* ---------- dialog ---------- */

  drawPortrait(npc) {
    const c = this.$('portrait').getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 96, 96);
    c.fillStyle = '#5a4d80'; c.fillRect(0, 0, 96, 96);
    c.fillStyle = '#4a3f66'; c.fillRect(0, 80, 96, 16);
    Sprites.drawChar(c, 13, 3, { skin: npc.skin, hair: npc.hair, color: npc.color, gender: npc.gender }, 5, { dir: 'down', frame: 0 });
  },

  openDialog(npcId) {
    const npc = Game.getNpc(npcId);
    if (!npc || npc.hidden) return;
    this.dlg = { npc };
    this.$('dialog').classList.remove('hidden');
    this.$('dialog-name').textContent = `${npc.name} — ${npc.job}`;
    this.drawPortrait(npc);
    this.showHearts(npc);
    const hearts = Game.hearts(npcId);
    const g = npc.greet[Math.min(levelIndex(hearts), npc.greet.length - 1)];
    this.say(npc, g, () => this.mainOptions());
  },

  showHearts(npc) {
    const h = Game.hearts(npc.id);
    this.$('dialog-hearts').textContent = '❤'.repeat(Math.floor(h / 2)) + '🤍'.repeat(5 - Math.floor(h / 2)) + `  ${levelName(h)}`;
  },

  say(npc, text, cb) {
    if (text === '__GOSSIP__') text = GOSSIP[Math.floor(Math.random() * GOSSIP.length)];
    this.fullText = text;
    const el = this.$('dialog-text');
    el.textContent = '';
    this.$('dialog-options').innerHTML = '';
    clearInterval(this.typeTimer);
    Voice.speak(text, npc);
    let i = 0;
    this.typeTimer = setInterval(() => {
      i += 2;
      el.textContent = text.slice(0, i);
      if (i % 6 === 0 && npc) {} // voice handled by speak()
      if (i >= text.length) this.finishType(cb);
    }, 24);
    this._typeCb = cb;
  },

  finishType(cb) {
    clearInterval(this.typeTimer);
    this.typeTimer = null;
    this.$('dialog-text').textContent = this.fullText;
    if (cb) cb(); else if (this._typeCb) { const c = this._typeCb; this._typeCb = null; c(); }
  },

  options(list) {
    const box = this.$('dialog-options');
    box.innerHTML = '';
    for (const o of list) {
      const b = document.createElement('button');
      b.className = 'dlg-opt';
      b.textContent = o.label;
      if (o.disabled) b.disabled = true;
      b.onclick = () => { Audio.click(); if (!this.typeTimer) o.fn(); else this.finishType(); };
      box.appendChild(b);
    }
  },

  mainOptions() {
    const npc = this.dlg.npc;
    const hearts = Game.hearts(npc.id);
    const li = levelIndex(hearts);
    const opts = [];
    // topics
    for (const tp of npc.topics) {
      if (hearts < tp.min) continue;
      if (tp.once && Game.G.flags['city_' + npc.id]) continue;
      opts.push({ label: `💬 ${tp.label}`, fn: () => this.topicOptions(tp) });
    }
    // joke
    const jokes = npc.jokes.filter(j => hearts >= j.min);
    if (jokes.length) opts.push({ label: '😄 Ask for a joke', fn: () => {
      const j = jokes[Math.floor(Math.random() * jokes.length)];
      Game.addHearts(npc.id, Game.talkBonus() ? 1 : 0);
      this.say(npc, j.text, () => { this.showHearts(npc); this.mainOptions(); });
    }});
    // gift
    const giftables = Object.keys(Game.G.inventory).filter(id => Game.G.inventory[id] > 0 && ['gift', 'crop', 'food', 'mat'].includes(ITEMS[id].type));
    if (giftables.length) opts.push({ label: '🎁 Give a gift', fn: () => this.giftOptions() });
    // quest
    const q = Game.G.quests.find(q => q.npc === npc.id);
    if (q) opts.push({ label: `📦 Give the ${ITEMS[q.item].name} (quest)`, fn: () => Game.completeQuest(q) });
    // flirt
    if (npc.romance && hearts >= 6) opts.push({ label: '💕 Flirt', fn: () => this.flirtOptions() });
    // potluck
    if (Game.isPotluckTime()) opts.push({ label: '🍲 Potluck: share food at the fountain', fn: () => { this.closeDialog(); Game.potluck(); } });
    opts.push({ label: '👋 Goodbye', fn: () => this.closeDialog() });
    this.options(opts);
  },

  topicOptions(tp) {
    const npc = this.dlg.npc;
    const opts = tp.opts
      .filter(o => !o.mondayOnly || Game.G.weekday === 0)
      .map(o => ({ label: o.t, fn: () => {
        Game.addHearts(npc.id, o.h);
        if (tp.once) Game.G.flags['city_' + npc.id] = true;
        this.say(npc, o.r, () => { this.showHearts(npc); Audio.heart(); this.mainOptions(); });
      }}));
    opts.push({ label: '← Back', fn: () => this.mainOptions() });
    this.options(opts);
  },

  giftOptions() {
    const npc = this.dlg.npc;
    const inv = Game.G.inventory;
    const list = Object.keys(inv).filter(id => inv[id] > 0 && ['gift', 'crop', 'food', 'mat'].includes(ITEMS[id].type));
    const opts = list.map(id => ({ label: `${ITEMS[id].name} ×${inv[id]}`, fn: () => Game.giveGift(npc.id, id, () => { this.showHearts(npc); this.mainOptions(); }) }));
    opts.push({ label: '← Back', fn: () => this.mainOptions() });
    this.options(opts);
  },

  flirtOptions() {
    const npc = this.dlg.npc;
    const hearts = Game.hearts(npc.id);
    const tier = hearts >= 10 ? 10 : hearts >= 8 ? 8 : 6;
    const pair = npc.flirt[tier];
    if (!pair) { this.mainOptions(); return; }
    this.options([
      { label: pair[0], fn: () => { Game.addHearts(npc.id, tier >= 10 ? 3 : 2); this.say(npc, pair[1], () => { this.showHearts(npc); Audio.heart(); this.mainOptions(); }); } },
      { label: '← Never mind', fn: () => this.mainOptions() }
    ]);
  },

  closeDialog() {
    Voice.stop();
    clearInterval(this.typeTimer);
    this.typeTimer = null;
    this.dlg = null;
    this.$('dialog').classList.add('hidden');
  },

  /* ---------- modals ---------- */

  modal(title, bodyNode, buttons) {
    this.$('modal-title').textContent = title;
    const body = this.$('modal-body');
    body.innerHTML = '';
    if (typeof bodyNode === 'string') body.innerHTML = bodyNode; else body.appendChild(bodyNode);
    const bb = this.$('modal-buttons');
    bb.innerHTML = '';
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.className = 'm-btn' + (b.cls ? ' ' + b.cls : '');
      btn.textContent = b.label;
      btn.onclick = () => { Audio.click(); b.fn(); };
      bb.appendChild(btn);
    }
    this.$('modal').classList.remove('hidden');
  },

  closeModal() { this.$('modal').classList.add('hidden'); },

  openShop() {
    const G = Game.G;
    const monday = G.weekday === 0;
    const price = (base) => monday ? Math.max(1, Math.round(base * 0.8)) : base;
    const body = document.createElement('div');
    body.innerHTML = `<p style="margin-bottom:8px">${monday ? '🎉 Market Monday! 20% off!' : "Marla's Market — open 8:00–20:00"}</p>`;
    const buyDiv = document.createElement('div');
    buyDiv.innerHTML = '<b>Buy:</b>';
    const buyables = ['turnipSeed', 'potatoSeed', 'strawberrySeed', 'pumpkinSeed', 'coffee', 'fertilizer'];
    for (const id of buyables) {
      const it = ITEMS[id];
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<span>${it.name}</span><span class="price">${price(it.price)}g</span>`;
      const b = document.createElement('button');
      b.className = 'm-btn primary'; b.textContent = 'Buy'; b.style.padding = '5px 12px';
      b.onclick = () => { Game.buyItem(id, price(it.price)); this.openShop(); };
      row.appendChild(b);
      buyDiv.appendChild(row);
    }
    body.appendChild(buyDiv);
    const sellDiv = document.createElement('div');
    sellDiv.innerHTML = '<b>Sell:</b>';
    let any = false;
    for (const id of Object.keys(G.inventory)) {
      const it = ITEMS[id];
      if (G.inventory[id] > 0 && it.sell) {
        any = true;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `<span>${it.name} ×${G.inventory[id]}</span><span class="price">${it.sell}g</span>`;
        const b = document.createElement('button');
        b.className = 'm-btn'; b.textContent = 'Sell'; b.style.padding = '5px 12px';
        b.onclick = () => { Game.sellItem(id); this.openShop(); };
        row.appendChild(b);
        sellDiv.appendChild(row);
      }
    }
    if (!any) sellDiv.innerHTML += '<p>Nothing to sell yet — grow some crops!</p>';
    body.appendChild(sellDiv);
    this.modal("🛒 Marla's Market", body, [{ label: 'Close', fn: () => this.closeModal() }]);
  },

  openInventory() {
    const G = Game.G;
    const body = document.createElement('div');
    const keys = Object.keys(G.inventory).filter(id => G.inventory[id] > 0);
    if (!keys.length) body.innerHTML = '<p>Your backpack is empty. Go farming! 🌱</p>';
    for (const id of keys) {
      const it = ITEMS[id];
      const row = document.createElement('div');
      row.className = 'inv-row';
      row.innerHTML = `<span>${it.name} <span class="inv-count">×${G.inventory[id]}</span><br><small>${it.desc || 'sell: ' + (it.sell || 0) + 'g'}</small></span>`;
      if (it.type === 'use' || it.type === 'place') {
        const b = document.createElement('button');
        b.className = 'm-btn primary'; b.textContent = id === 'coffee' ? 'Drink' : 'Use'; b.style.padding = '5px 12px';
        b.onclick = () => { Game.useItem(id); this.openInventory(); };
        row.appendChild(b);
      }
      body.appendChild(row);
    }
    body.insertAdjacentHTML('beforeend', `<p style="margin-top:6px"><b>Tool:</b> ${TOOLS[G.toolIndex].icon} ${TOOLS[G.toolIndex].name} (tap 🔨 button to change)</p>`);
    this.modal('🎒 Backpack', body, [{ label: 'Close', fn: () => this.closeModal() }]);
  },

  openCraft() {
    const G = Game.G;
    const body = document.createElement('div');
    for (const r of RECIPES) {
      const can = Game.canCraft(r);
      const needs = Object.entries(r.needs).map(([k, v]) => k === 'anycrop'
        ? `${v} any crop` : `${v} ${ITEMS[k].name}`).join(', ');
      const row = document.createElement('div');
      row.className = 'craft-row';
      row.innerHTML = `<span><b>${r.name}</b> <span class="${can ? 'owned' : ''}">(${needs})</span><br><small>${r.desc}</small></span>`;
      const b = document.createElement('button');
      b.className = 'm-btn' + (can ? ' primary' : ''); b.textContent = 'Craft'; b.style.padding = '5px 12px';
      b.disabled = !can;
      b.onclick = () => { Game.craft(r); this.openCraft(); };
      row.appendChild(b);
      body.appendChild(row);
    }
    this.modal('🔨 Crafting', body, [{ label: 'Close', fn: () => this.closeModal() }]);
  },

  openSeedPicker(key) {
    const G = Game.G;
    const seeds = Object.keys(G.inventory).filter(id => ITEMS[id].type === 'seed' && G.inventory[id] > 0);
    const body = document.createElement('div');
    body.innerHTML = '<p>Plant which seeds?</p>';
    for (const id of seeds) {
      const it = ITEMS[id];
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<span>${it.name} ×${G.inventory[id]} (${CROPS[it.crop].name}, ${CROPS[it.crop].days} days)</span>`;
      const b = document.createElement('button');
      b.className = 'm-btn primary'; b.textContent = 'Plant'; b.style.padding = '5px 12px';
      b.onclick = () => { Game.plant(key, it.crop); this.closeModal(); };
      row.appendChild(b);
      body.appendChild(row);
    }
    this.modal('🌱 Plant seeds', body, [{ label: 'Cancel', fn: () => this.closeModal() }]);
  },

  openSleep() {
    const body = document.createElement('div');
    body.innerHTML = '<p>Time to sleep. What time should you wake up?</p>';
    const times = [[6, '6:00 AM — full energy (100)'], [8, '8:00 AM — rested (90)'], [10, '10:00 AM — sleepy (75)'], [12, '12:00 PM — very sleepy (60)']];
    this.modal('🛏 Sleep', body, [
      ...times.map(([h, label]) => ({ label: `⏰ ${label}`, cls: 'primary', fn: () => { this.closeModal(); Game.sleep(h); } })),
      { label: 'Cancel', fn: () => this.closeModal() }
    ]);
  },

  openComputer() {
    const mails = [
      ['📧 Old Landlord', 'URGENT: your rent is still due. Also the city misses you. (It doesn\'t.)'],
      ['📧 City Transit', 'Line 4 delayed again. Forever. You escaped just in time.'],
      ['📧 Big City Magazine', 'Top 10 reasons to return! #7 will make you laugh.'],
      ['📰 City News', 'CITY NEWS: rent up 8% this month. Glad you left when you did.'],
      ['📧 You, 3 days ago', 'No regrets. The farm has chickens. CHICKENS.']
    ];
    const body = document.createElement('div');
    body.innerHTML = '<b>💻 Inbox — citymail@oldlife.net</b>';
    for (const [s, m] of mails) {
      const d = document.createElement('div');
      d.className = 'shop-row';
      d.innerHTML = `<span><b>${s}</b><br><small>${m}</small></span>`;
      body.appendChild(d);
    }
    if (Game.G.flags.wifi) body.insertAdjacentHTML('beforeend', '<p>📶 Wi-Fi: <b>5 bars.</b> Better than your old apartment ever had.</p>');
    else body.insertAdjacentHTML('beforeend', '<p>📶 Wi-Fi: <b>1 bar.</b> Craft a Wi-Fi Router at the workbench… your city self is horrified.</p>');
    this.modal('💻 Your old city computer', body, [{ label: 'Close laptop', fn: () => this.closeModal() }]);
  },

  intro(lines, onDone) {
    this.show('intro');
    this._intro = { lines, i: 0, onDone };
    this.$('intro-text').textContent = lines[0];
    Voice.speak(lines[0], null);
  },
  introNext() {
    Audio.click();
    const it = this._intro;
    it.i++;
    if (it.i >= it.lines.length) {
      this.hideScreens();
      it.onDone();
    } else {
      this.$('intro-text').textContent = it.lines[it.i];
      Voice.speak(it.lines[it.i], null);
    }
  }
};
