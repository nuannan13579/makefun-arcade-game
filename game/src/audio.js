// audio.js — every sound is synthesized with WebAudio; the game ships no
// audio files. A tiny two-oscillator sequencer plays an original bass-and-bell
// loop under the action. Sound starts on the first user gesture (browser rule)
// and M toggles mute.

const BASS_LINE = [55, 0, 55, 0, 65.41, 0, 55, 0, 49, 0, 49, 0, 73.42, 0, 82.41, 0];
const BELL_LINE = [440, 0, 0, 523.25, 0, 0, 659.25, 0, 587.33, 0, 0, 523.25, 0, 440, 0, 0];

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let step = 0;
  let nextNoteAt = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      nextNoteAt = ctx.currentTime + 0.1;
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    // Called every frame; schedules the loop a step ahead of the clock.
    musicTick(playing) {
      if (!ctx || muted || !playing) return;
      while (nextNoteAt < ctx.currentTime + 0.12) {
        const i = step % 16;
        const delay = Math.max(0, nextNoteAt - ctx.currentTime);
        if (BASS_LINE[i]) tone(BASS_LINE[i], 0.22, 'triangle', 0.20, 0, delay);
        if (BELL_LINE[i]) tone(BELL_LINE[i], 0.18, 'sine', 0.07, 0, delay);
        step++;
        nextNoteAt += 0.16;
      }
    },
    shoot() { tone(880, 0.08, 'square', 0.05, 220); },
    enemyHit() { tone(300, 0.05, 'square', 0.06, 160); },
    enemyDown() { noise(0.25, 0.22); tone(180, 0.25, 'sawtooth', 0.10, 40); },
    graze() { tone(1320, 0.05, 'sine', 0.05, 1760); },
    pickup() { tone(660, 0.09, 'sine', 0.12); tone(990, 0.12, 'sine', 0.12, 0, 0.07); },
    playerDown() { noise(0.6, 0.35); tone(220, 0.6, 'sawtooth', 0.16, 30); },
    waveHorn() { tone(196, 0.3, 'triangle', 0.16); tone(294, 0.35, 'triangle', 0.16, 0, 0.12); },
    gameOver() {
      tone(392, 0.3, 'triangle', 0.14);
      tone(311, 0.3, 'triangle', 0.14, 0, 0.25);
      tone(233, 0.6, 'triangle', 0.14, 0, 0.5);
    },
  };
}
