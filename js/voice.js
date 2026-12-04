/* Petalbrook — voice acting via the browser Speech Synthesis API.
   Each character has a voice profile (pitch/rate). Falls back to blips when unavailable. */

const Voice = {
  enabled: true,
  supported: ('speechSynthesis' in window),
  current: null,

  voiceFor(who) {
    if (!this.supported) return null;
    const voices = speechSynthesis.getVoices();
    if (!voices.length) return null;
    const en = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
    const pool = en.length ? en : voices;
    if (!who) return pool[0];
    let idx = 0;
    for (let i = 0; i < who.id.length; i++) idx += who.id.charCodeAt(i);
    return pool[idx % pool.length];
  },

  speak(text, who) {
    if (!this.enabled || !this.supported) { Audio.talk(); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/["“”]/g, ''));
      const profile = who && who.voice ? who.voice : { pitch: 1, rate: 1 };
      u.pitch = profile.pitch;
      u.rate = profile.rate;
      u.volume = 1;
      const v = this.voiceFor(who);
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
