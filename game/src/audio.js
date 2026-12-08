// Tiny WebAudio match sounds: whistle, kick thump, post ping, crowd roar.
// Everything is synthesised; no audio files, no network.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain, filterFreq) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.7;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export function playEvent(ev) {
  switch (ev.type) {
    case 'kick': tone(120 + (ev.power || 0) * 90, 0.12, 'sine', 0.25, 55); break;
    case 'tackle': noise(0.12, 0.16, 500); break;
    case 'post': tone(1180, 0.5, 'triangle', 0.2, 900); break;
    case 'catch': tone(240, 0.1, 'sine', 0.15, 160); break;
    case 'save': noise(0.35, 0.3, 900); tone(520, 0.3, 'triangle', 0.12, 760); break;
    case 'goal': noise(1.8, 0.5, 1100); tone(660, 0.5, 'triangle', 0.16, 990); break;
    case 'whistle': tone(2350, 0.32, 'square', 0.06); break;
    case 'whistle-short': tone(2350, 0.16, 'square', 0.05); break;
    case 'whistle-long':
      tone(2350, 0.28, 'square', 0.06);
      setTimeout(() => tone(2350, 0.28, 'square', 0.06), 340);
      setTimeout(() => tone(2350, 0.7, 'square', 0.06), 680);
      break;
  }
}
