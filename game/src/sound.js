// Letterfall Forge — sound: small WebAudio bleeps, synthesized, no files.
// The context is made on the first user gesture; until then every call is
// a silent no-op, so the title screen and the screenshot mode stay quiet.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Call from any user gesture so the browser lets audio start. */
  function unlock() {
    const ctx = ensure();
    if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, startIn, length, type, volume) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null || ctx.state !== 'running') return;
    const now = ctx.currentTime + startIn;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + length + 0.05);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A caught letter: a short high blip. */
    catch() {
      tone(740, 0, 0.09, 'sine', 0.16);
    },
    /** A golden letter: a bright two-note ping. */
    golden() {
      tone(880, 0, 0.1, 'triangle', 0.18);
      tone(1318, 0.07, 0.16, 'triangle', 0.18);
    },
    /** A forged word: a rising arpeggio, one extra note per chain step. */
    forge(chain) {
      const notes = [523, 659, 784, 1047, 1319];
      const count = Math.min(2 + chain, notes.length);
      for (let i = 0; i < count; i += 1) tone(notes[i], i * 0.07, 0.22, 'triangle', 0.16);
    },
    /** A rejected word: a low buzz. */
    invalid() {
      tone(160, 0, 0.16, 'sawtooth', 0.1);
      tone(120, 0.08, 0.18, 'sawtooth', 0.1);
    },
    /** A clog: a dull thud. */
    clog() {
      tone(90, 0, 0.3, 'sine', 0.3);
      tone(60, 0.05, 0.35, 'sine', 0.25);
    },
    /** A new level: a quick fanfare. */
    levelUp() {
      tone(659, 0, 0.12, 'triangle', 0.16);
      tone(784, 0.1, 0.12, 'triangle', 0.16);
      tone(1047, 0.2, 0.24, 'triangle', 0.18);
    },
  };
}
