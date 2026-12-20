// Synthesized sound: engine hum tied to throttle, a chime per scoring
// drop, a clank when a donor part goes on, and distant thunder in cells.
// Everything is WebAudio oscillators and noise; no audio files ship.

export function createSound() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      engineGain.gain.value = 0;
      engineOsc.connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, seconds, type, gainValue) {
    if (muted || !ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setMuted(value) { muted = value; if (engineGain) engineGain.gain.value = 0; },
    isMuted() { return muted; },
    engine(throttle, speed, grounded) {
      if (!ctx || muted) return;
      engineOsc.frequency.value = 54 + throttle * 74 + speed * 0.35;
      engineGain.gain.value = grounded && throttle < 0.05 ? 0.012 : 0.035 + throttle * 0.03;
    },
    drop() { blip(520, 0.16, 'sine', 0.12); },
    score(points) { blip(points >= 350 ? 880 : 660, 0.28, 'triangle', 0.16); },
    clank() { blip(190, 0.2, 'square', 0.1); blip(1270, 0.09, 'square', 0.05); },
    thunder() { blip(48, 0.7, 'sawtooth', 0.08); },
    alarm() { blip(980, 0.12, 'square', 0.06); },
    landed() { blip(392, 0.4, 'triangle', 0.14); },
  };
}
