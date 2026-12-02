// All sound is synthesised with WebAudio: short oscillator envelopes for the
// shots, pickups and hits, and a quiet two-note lantern drone that hums
// under play. No audio files, no network. The context is created lazily on
// the first user gesture, so browsers never block it.
export function createAudio() {
  let context = null;
  let master = null;
  let drone = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted || context.state === 'suspended') return;
    try {
      const now = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // A sound that cannot play is never worth breaking the game over.
    }
  }

  function startDrone() {
    if (!ensure() || drone || muted) return;
    try {
      const oscA = context.createOscillator();
      const oscB = context.createOscillator();
      const gain = context.createGain();
      oscA.type = 'sine';
      oscB.type = 'sine';
      oscA.frequency.value = 110;
      oscB.frequency.value = 164.81;
      gain.gain.value = 0.045;
      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(master);
      oscA.start();
      oscB.start();
      drone = { oscA, oscB, gain };
    } catch {
      drone = null;
    }
  }

  function stopDrone() {
    if (!drone) return;
    try {
      drone.gain.gain.setTargetAtTime(0, context.currentTime, 0.1);
      drone.oscA.stop(context.currentTime + 0.4);
      drone.oscB.stop(context.currentTime + 0.4);
    } catch {
      // Already stopped.
    }
    drone = null;
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    shoot() { tone(880, 0.09, 'square', 0.10, 220); },
    pop() { tone(520, 0.16, 'sine', 0.16, 1040); },
    seed() { tone(660, 0.12, 'triangle', 0.14, 990); },
    graze() { tone(1320, 0.07, 'sine', 0.08, 1760); },
    dash() { tone(300, 0.14, 'sawtooth', 0.07, 720); },
    hurt() { tone(220, 0.28, 'sawtooth', 0.18, 55); },
    power() { tone(523, 0.1, 'triangle', 0.14, 784); tone(784, 0.16, 'triangle', 0.12, 1046); },
    wave() { tone(392, 0.12, 'triangle', 0.12, 523); tone(523, 0.18, 'triangle', 0.12, 659); },
    over() {
      tone(392, 0.3, 'triangle', 0.14, 311);
      tone(311, 0.4, 'triangle', 0.12, 233);
      tone(233, 0.6, 'triangle', 0.12, 175);
    },
    startMusic() { startDrone(); },
    stopMusic() { stopDrone(); },
    toggleMute() {
      muted = !muted;
      if (muted) stopDrone();
      return muted;
    },
    isMuted() { return muted; },
  };
}
