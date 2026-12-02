// Tiny synthesised sounds (WebAudio, no files): a pop for planting, a splash
// for watering, a chime for harvest, a ding for coins. Nothing loads.
let context = null;

function audioContext() {
  if (context) return context;
  try {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  } catch {
    return null;
  }
  return context;
}

function tone(when, frequency, duration, type, volume) {
  const ctx = audioContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + when);
  gain.gain.setValueAtTime(0, ctx.currentTime + when);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(ctx.currentTime + when);
  oscillator.stop(ctx.currentTime + when + duration + 0.05);
}

function noise(when, duration, volume) {
  const ctx = audioContext();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(ctx.currentTime + when);
}

/** Play the named effect when sound is on. */
export function playSound(name, muted) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  if (name === 'plant') tone(0, 520, 0.09, 'sine', 0.12);
  else if (name === 'water') noise(0, 0.25, 0.10);
  else if (name === 'harvest') {
    tone(0, 660, 0.1, 'triangle', 0.12);
    tone(0.09, 880, 0.14, 'triangle', 0.12);
  } else if (name === 'sell') {
    tone(0, 990, 0.08, 'sine', 0.12);
    tone(0.07, 1320, 0.16, 'sine', 0.12);
  } else if (name === 'buy') tone(0, 740, 0.08, 'sine', 0.1);
  else if (name === 'day') {
    tone(0, 392, 0.12, 'triangle', 0.1);
    tone(0.1, 523, 0.18, 'triangle', 0.1);
  } else if (name === 'wilt') tone(0, 220, 0.25, 'sawtooth', 0.05);
  else if (name === 'win') {
    tone(0, 523, 0.12, 'triangle', 0.12);
    tone(0.11, 659, 0.12, 'triangle', 0.12);
    tone(0.22, 784, 0.12, 'triangle', 0.12);
    tone(0.33, 1047, 0.3, 'triangle', 0.12);
  }
}
