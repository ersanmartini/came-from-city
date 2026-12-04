/* Petalbrook — WebAudio chiptune SFX + gentle background music */

const Audio = {
  ctx: null,
  sound: true,
  music: true,
  musicTimer: null,
  musicStep: 0,

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone(freq, dur, type, vol, when, slideTo) {
    if (!this.sound || !this.ensure()) return;
    const t = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  },

  click()  { this.tone(660, 0.06, 'square', 0.08); },
  talk()   { this.tone(440, 0.05, 'triangle', 0.07); this.tone(550, 0.05, 'triangle', 0.06, 0.05); },
  plant()  { this.tone(300, 0.08, 'triangle', 0.12, 0, 200); },
  water()  { this.tone(500, 0.15, 'sine', 0.1, 0, 900); this.tone(700, 0.12, 'sine', 0.08, 0.08, 1100); },
  harvest(){ this.tone(523, 0.08, 'square', 0.1); this.tone(659, 0.08, 'square', 0.1, 0.08); this.tone(784, 0.14, 'square', 0.1, 0.16); },
  coin()   { this.tone(988, 0.07, 'square', 0.09); this.tone(1319, 0.16, 'square', 0.09, 0.07); },
  heart()  { this.tone(784, 0.09, 'sine', 0.12); this.tone(1047, 0.18, 'sine', 0.12, 0.09); },
  error()  { this.tone(220, 0.12, 'sawtooth', 0.08, 0, 180); },
  chop()   { this.tone(180, 0.07, 'sawtooth', 0.14, 0, 120); },
  craft()  { this.tone(392, 0.07, 'square', 0.1); this.tone(523, 0.07, 'square', 0.1, 0.07); this.tone(659, 0.12, 'square', 0.1, 0.14); },
  sleep()  { this.tone(392, 0.3, 'sine', 0.1, 0, 330); this.tone(330, 0.4, 'sine', 0.1, 0.25, 262); },
  jingle() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.09, i * 0.11)); },
  door()   { this.tone(330, 0.1, 'triangle', 0.1, 0, 440); },
  eat()    { this.tone(600, 0.06, 'square', 0.1); this.tone(500, 0.06, 'square', 0.1, 0.07); this.tone(650, 0.1, 'square', 0.1, 0.14); },

  startMusic() {
    if (this.musicTimer || !this.music) return;
    const melody = [523, 587, 659, 784, 659, 587, 523, 440, 523, 587, 659, 880, 784, 659, 587, 523];
    this.musicTimer = setInterval(() => {
      if (!this.music || !this.sound) return;
      const f = melody[this.musicStep % melody.length];
      this.tone(f, 0.35, 'triangle', 0.045);
      if (this.musicStep % 4 === 0) this.tone(f / 2, 0.5, 'sine', 0.05);
      this.musicStep++;
    }, 480);
  },
  stopMusic() { clearInterval(this.musicTimer); this.musicTimer = null; }
};
