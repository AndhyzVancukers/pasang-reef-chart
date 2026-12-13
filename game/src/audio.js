// PASANG — every sound is synthesised with WebAudio: soft shell taps,
// pearl chimes, a jelly sting and the low bell of the moon gate.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (muted) return null;
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds, type, gain, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export function tapSound() {
  tone(190 + Math.random() * 40, 0.07, 'triangle', 0.045, 120);
}

export function bumpSound() {
  tone(96, 0.11, 'sine', 0.09, 64);
}

export function pearlSound(index) {
  const base = [523.25, 659.25, 783.99][index % 3];
  tone(base, 0.34, 'sine', 0.11);
  tone(base * 2, 0.22, 'sine', 0.045);
}

export function stingSound() {
  tone(880, 0.28, 'sawtooth', 0.05, 220);
  tone(440, 0.34, 'triangle', 0.07, 147);
}

export function hintSound() {
  tone(392, 0.18, 'sine', 0.06);
  window.setTimeout(() => tone(587.33, 0.24, 'sine', 0.06), 110);
}

export function gateSound() {
  tone(196, 0.9, 'sine', 0.13);
  tone(294, 0.9, 'sine', 0.07);
  tone(392, 1.1, 'sine', 0.05);
}

export function winSound() {
  [392, 523.25, 659.25, 783.99].forEach((freq, i) => {
    window.setTimeout(() => tone(freq, 0.42, 'triangle', 0.09), i * 130);
  });
}
