// Procedural WebAudio sound effects only — no audio files, no network.
// Everything is guarded: no AudioContext exists until the first user
// gesture, and every call is wrapped so headless or muted runs never crash.
export function createAudio() {
  let context = null;
  let master = null;
  let thrustGain = null;
  let thrustOsc = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      thrustOsc = context.createOscillator();
      thrustOsc.type = 'sawtooth';
      thrustOsc.frequency.value = 55;
      thrustGain = context.createGain();
      thrustGain.gain.value = 0;
      thrustOsc.connect(thrustGain);
      thrustGain.connect(master);
      thrustOsc.start();
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  function unlock() {
    if (ensure() && context.state === 'suspended') {
      context.resume().catch(() => {});
    }
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (!ensure() || muted) return;
    try {
      const now = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      gain.gain.setValueAtTime(volume || 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    } catch {
      // Sound is garnish; a failed blip must never break the game.
    }
  }

  return {
    unlock,
    setMuted(value) {
      muted = !!value;
      if (master) {
        try { master.gain.value = muted ? 0 : 0.5; } catch { /* ignore */ }
      }
    },
    isMuted() { return muted; },
    /** Thrust hum follows the ship: call every frame with 0..1. */
    setThrust(level) {
      if (!ensure() || muted || !thrustGain) return;
      try {
        thrustGain.gain.setTargetAtTime(level * 0.12, context.currentTime, 0.05);
        thrustOsc.frequency.setTargetAtTime(55 + level * 45, context.currentTime, 0.05);
      } catch { /* ignore */ }
    },
    pickup() { tone(880, 0.12, 'sine', 0.22, 1320); },
    warp() { tone(280, 0.7, 'sine', 0.22, 980); },
    scan() { tone(420, 0.7, 'sine', 0.18, 1400); },
    discovery() {
      tone(523, 0.22, 'triangle', 0.25);
      setTimeout(() => tone(659, 0.22, 'triangle', 0.25), 140);
      setTimeout(() => tone(784, 0.5, 'triangle', 0.28), 280);
    },
    hit() { tone(90, 0.25, 'square', 0.25, 45); },
    alarm() { tone(660, 0.18, 'square', 0.12, 620); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.25), i * 160));
    },
    lose() { tone(220, 0.9, 'sawtooth', 0.2, 55); },
  };
}
