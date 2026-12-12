// Sound for Lantern Labyrinth, synthesised with WebAudio only.
// No audio files, no network: every blip is an oscillator the game
// builds itself. Sound starts on the first key press or click.

export function createAudio() {
  return {
    ctx: null,
    muted: false,
    enabled: true,
  };
}

function ensureContext(audio) {
  if (!audio.enabled || audio.muted) return null;
  if (audio.ctx === null) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio.ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type, gain, when = 0, slideTo = null) {
  const ctx = ensureContext(audio);
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), start + dur);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

export function playStep(audio) {
  tone(audio, 190, 0.05, 'triangle', 0.05);
}

export function playBump(audio) {
  tone(audio, 110, 0.09, 'square', 0.06, 0, 70);
}

export function playFirefly(audio) {
  tone(audio, 880, 0.12, 'sine', 0.09);
  tone(audio, 1318, 0.18, 'sine', 0.07, 0.07);
}

export function playKey(audio) {
  tone(audio, 523, 0.1, 'triangle', 0.09);
  tone(audio, 784, 0.14, 'triangle', 0.08, 0.08);
  tone(audio, 1046, 0.2, 'triangle', 0.06, 0.16);
}

export function playDoor(audio) {
  tone(audio, 220, 0.35, 'sawtooth', 0.05, 0, 90);
  tone(audio, 330, 0.3, 'triangle', 0.06, 0.05, 660);
}

export function playTrap(audio) {
  tone(audio, 160, 0.25, 'sawtooth', 0.1, 0, 55);
}

export function playDeadEnd(audio) {
  tone(audio, 330, 0.12, 'sine', 0.07, 0, 220);
}

export function playLevelClear(audio) {
  const notes = [523, 659, 784, 1046];
  notes.forEach((n, i) => tone(audio, n, 0.22, 'triangle', 0.09, i * 0.11));
}

export function playWin(audio) {
  const notes = [523, 659, 784, 1046, 1318, 1568];
  notes.forEach((n, i) => tone(audio, n, 0.3, 'triangle', 0.09, i * 0.13));
}

export function playGameOver(audio) {
  const notes = [392, 330, 262, 196];
  notes.forEach((n, i) => tone(audio, n, 0.35, 'sine', 0.08, i * 0.18));
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
