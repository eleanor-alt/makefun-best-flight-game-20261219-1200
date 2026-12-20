// Small WebAudio sound set: engine hum tied to throttle, ring chime, thud.
// Everything is synthesised; no audio files are loaded.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, dur, type = 'sine', vol = 0.18) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  return {
    resume() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    setEngine(throttle, flying) {
      if (!ctx) return;
      engineGain.gain.value = flying ? 0.015 + throttle * 0.05 : 0;
      engineOsc.frequency.value = 55 + throttle * 85;
    },
    ring(centred) { blip(centred ? 1046 : 784, 0.35, 'sine', 0.22); if (centred) setTimeout(() => blip(1568, 0.3), 90); },
    missed() { blip(196, 0.4, 'triangle', 0.2); },
    crash() { blip(70, 0.7, 'square', 0.25); },
    landed() { blip(523, 0.25); setTimeout(() => blip(659, 0.25), 120); setTimeout(() => blip(784, 0.4), 240); },
    stall() { blip(880, 0.12, 'square', 0.06); },
  };
}
