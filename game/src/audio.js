// audio.js — every sound in Willowmere is synthesised live with WebAudio:
// no audio files, no network. A tiny scheduler plays a gentle pentatonic
// garden melody, and each action has its own little effect.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    musicOn: true,
    musicTimer: null,
    melodyStep: 0,
  };

  audio.ensure = function ensure() {
    if (!audio.ctx) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audio.ctx = new Ctx();
      } catch {
        audio.ctx = null;
      }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  };

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime + when;
    const osc = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audio.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, filterFreq, when = 0) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(audio.ctx.sampleRate * dur));
    const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = audio.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(audio.ctx.destination);
    src.start(t0);
  }

  audio.click = function click() { tone(660, 0.06, 'triangle', 0.08); };
  audio.plant = function plant() {
    tone(320, 0.12, 'sine', 0.14, 0, 180);
    tone(520, 0.1, 'triangle', 0.08, 0.05);
  };
  audio.water = function water() {
    noise(0.45, 0.16, 1200);
    tone(240, 0.3, 'sine', 0.05, 0.05, 140);
  };
  audio.harvest = function harvest() {
    tone(523, 0.12, 'triangle', 0.12);
    tone(659, 0.12, 'triangle', 0.12, 0.09);
    tone(784, 0.2, 'triangle', 0.14, 0.18);
  };
  audio.coin = function coin() {
    tone(988, 0.08, 'square', 0.05);
    tone(1319, 0.16, 'square', 0.05, 0.07);
  };
  audio.spray = function spray() { noise(0.25, 0.12, 3200); };
  audio.pest = function pest() { tone(180, 0.25, 'sawtooth', 0.05, 0, 90); };
  audio.error = function error() { tone(160, 0.15, 'square', 0.06, 0, 110); };
  audio.dayEnd = function dayEnd() {
    const notes = [523, 587, 659, 784];
    notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.1, i * 0.12));
  };
  audio.season = function season() {
    const notes = [392, 523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, 0.3, 'sine', 0.09, i * 0.14));
  };
  audio.gameOver = function gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => tone(n, 0.4, 'sine', 0.1, i * 0.22));
  };

  // A slow pentatonic wander, one note every 0.9s, soft enough to ignore.
  const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 523, 659, 784, 1047, 880, 659];
  audio.startMusic = function startMusic() {
    if (audio.musicTimer || !audio.musicOn) return;
    audio.musicTimer = window.setInterval(() => {
      if (!audio.ctx || audio.muted || !audio.musicOn) return;
      const note = MELODY[audio.melodyStep % MELODY.length];
      audio.melodyStep += 1;
      tone(note, 0.8, 'sine', 0.035);
      if (audio.melodyStep % 4 === 0) tone(note / 2, 1.2, 'sine', 0.025);
    }, 900);
  };
  audio.stopMusic = function stopMusic() {
    if (audio.musicTimer) { window.clearInterval(audio.musicTimer); audio.musicTimer = null; }
  };
  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  };
  return audio;
}
