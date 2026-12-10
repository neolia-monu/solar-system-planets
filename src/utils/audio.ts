// Safe Web Audio API synthesizer for gentle observatory feedback.
// Never throws if AudioContext is unavailable or blocked by autoplay policy.

type AudioContextConstructor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;
let ambientNodes: {
  gain: GainNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  filter: BiquadFilterNode;
} | null = null;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function getOrCreateContext(): AudioContext | null {
  try {
    if (sharedCtx) {
      if (sharedCtx.state === 'suspended') {
        void sharedCtx.resume().catch(() => {});
      }
      return sharedCtx;
    }
    const Ctor = getAudioContextConstructor();
    if (!Ctor) return null;
    sharedCtx = new Ctor();
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a gentle two-note celestial chime when unlocking a discovery stamp.
 */
export function playDiscoveryChime(enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getOrCreateContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5 soft triad

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.08 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.7);
    });
  } catch {
    // Gracefully ignore audio errors
  }
}

/**
 * Starts or stops a warm, ultra-quiet observatory ambient drone pad.
 */
export function setAmbientPad(enabled: boolean): void {
  try {
    if (!enabled) {
      if (ambientNodes && sharedCtx) {
        const now = sharedCtx.currentTime;
        const { gain, oscA, oscB } = ambientNodes;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        window.setTimeout(() => {
          try {
            oscA.stop();
            oscB.stop();
            oscA.disconnect();
            oscB.disconnect();
          } catch {
            // Already stopped
          }
        }, 500);
        ambientNodes = null;
      }
      return;
    }

    if (ambientNodes) return;
    const ctx = getOrCreateContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(110, now); // A2 warm fundamental
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(164.81, now); // E3 soft fifth

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.02, now + 1.2);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    oscA.start(now);
    oscB.start(now);

    ambientNodes = { gain, oscA, oscB, filter };
  } catch {
    // Gracefully ignore audio errors
  }
}
