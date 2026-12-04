/* Petalbrook — voice acting via the browser Speech Synthesis API.
   Each character gets a distinct named voice when available (natural voices preferred),
   plus per-line pitch/rate variation so speech sounds less robotic. */

const Voice = {
  enabled: true,
  supported: ('speechSynthesis' in window),
  current: null,

  // preferred voice names per archetype, best first (common across platforms)
  PREFS: {
    youngFemale: ['Samantha', 'Serena', 'Tessa', 'Victoria', 'Zira', 'Aria', 'Jenny', 'Hazel', 'Karen', 'Moira', 'Tessa', 'Susan'],
    youngMale:   ['Daniel', 'Alex', 'Guy', 'David', 'Thomas', 'Arthur', 'Rishi', 'Lee', 'Fred'],
    elderMale:   ['Fred', 'George', 'Arthur', 'Daniel', 'Alex'],
    shopFemale:  ['Serena', 'Samantha', 'Tessa', 'Victoria', 'Zira', 'Aria', 'Karen', 'Moira'],
    narrator:    ['Daniel', 'Alex', 'Samantha', 'Karen', 'Tessa']
  },

  archetype(who) {
    if (!who) return 'narrator';
    if (who.voice && who.voice.archetype) return who.voice.archetype;
    if (who.gender === 'female') return who.age >= 40 ? 'shopFemale' : 'youngFemale';
    return who.age >= 60 ? 'elderMale' : 'youngMale';
  },

  pickVoice(who) {
    if (!this.supported) return null;
    let voices = [];
    try { voices = speechSynthesis.getVoices(); } catch (e) { return null; }
    if (!voices.length) return null;
    const en = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
    const pool = en.length ? en : voices;
    const arch = this.archetype(who);
    const prefs = this.PREFS[arch] || this.PREFS.narrator;
    // natural/premium voices first if present
    const natural = pool.filter(v => /neural|natural|premium|online/i.test(v.name));
    const searchPool = natural.length ? natural.concat(pool) : pool;
    for (const name of prefs) {
      const v = searchPool.find(v => v.name.toLowerCase().includes(name.toLowerCase()));
      if (v) return v;
    }
    // deterministic distinct fallback per character
    let idx = 0;
    const key = who ? who.id : 'narrator';
    for (let i = 0; i < key.length; i++) idx += key.charCodeAt(i);
    return pool[idx % pool.length];
  },

  speak(text, who) {
    if (!this.enabled || !this.supported) { Audio.talk(); return; }
    try {
      speechSynthesis.cancel();
      const clean = text.replace(/["“”]/g, '').replace(/\.\.\./g, '.');
      const u = new SpeechSynthesisUtterance(clean);
      const profile = who && who.voice ? who.voice : { pitch: 1, rate: 1 };
      // per-line variation keeps repeated lines from sounding identical
      u.pitch = Math.max(0.2, Math.min(2, profile.pitch + (Math.random() - 0.5) * 0.08));
      u.rate = Math.max(0.5, Math.min(1.6, profile.rate + (Math.random() - 0.5) * 0.06));
      u.volume = 1;
      u.lang = 'en-US';
      const v = this.pickVoice(who);
      if (v) u.voice = v;
      this.current = u;
      speechSynthesis.speak(u);
    } catch (e) {
      Audio.talk();
    }
  },

  stop() {
    if (this.supported) { try { speechSynthesis.cancel(); } catch (e) {} }
  }
};

if (Voice.supported) {
  try { speechSynthesis.getVoices(); } catch (e) {}
  if (window.speechSynthesis && speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = () => { try { speechSynthesis.getVoices(); } catch (e) {} };
  }
}
