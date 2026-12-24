// Procedural WebAudio sound: every effect and the gentle plucked melody are
// synthesised live — the game ships no audio files and makes no requests.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let melodyTimer = 0;
  let melodyStep = 0;

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (muted || !ensureContext()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (muted || !ensureContext()) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  // A slow pentatonic pluck loop; main.js ticks it while the game runs.
  const MELODY = [392, 440, 523.25, 587.33, 659.25, 587.33, 523.25, 440,
    349.23, 392, 440, 523.25, 440, 392, 329.63, 392];

  return {
    unlock: ensureContext,
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    coin() { tone(1318, 0.12, 'triangle', 0.16); tone(1760, 0.18, 'triangle', 0.14, null, 0.06); },
    gem() { [880, 1108, 1318, 1760].forEach((f, i) => tone(f, 0.22, 'sine', 0.14, null, i * 0.07)); },
    swing() { noiseBurst(0.14, 0.16, 1800); },
    hit() { tone(180, 0.14, 'square', 0.12, 90); noiseBurst(0.1, 0.12, 700); },
    hurt() { tone(320, 0.2, 'sawtooth', 0.1, 140); },
    questDone() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.34, 'triangle', 0.17, null, i * 0.11)); },
    mount() { tone(440, 0.16, 'triangle', 0.15, 660); },
    splash() { noiseBurst(0.3, 0.08, 500); },
    win() { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, null, i * 0.16)); },
    tickMelody(dt, playing) {
      if (!playing || muted || !ctx) return;
      melodyTimer -= dt;
      if (melodyTimer <= 0) {
        melodyTimer = 0.62;
        tone(MELODY[melodyStep % MELODY.length], 0.55, 'triangle', 0.045);
        if (melodyStep % 4 === 0) tone(MELODY[melodyStep % MELODY.length] / 2, 1.1, 'sine', 0.035);
        melodyStep += 1;
      }
    },
  };
}
