// Procedural Web Audio API soundscape & interactive SFX engine (zero external audio files).
// Sound defaults to ON, auto-unlocks smoothly on first user interaction, and automatically
// suspends/silences whenever the browser tab is hidden or inactive.

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

// Tab visibility & auto-unlock state
let tabActive = typeof document === 'undefined' ? true : !document.hidden;
let ambientDesired = false;
let userGestureUnlocked = false;

// Continuous ambient cosmic pad nodes
let ambientGain: GainNode | null = null;
let ambientFilter: BiquadFilterNode | null = null;
let ambientStarted = false;

// Continuous dynamic UFO rover hover engine nodes
let engineGain: GainNode | null = null;
let engineOscA: OscillatorNode | null = null;
let engineOscB: OscillatorNode | null = null;
let engineFilter: BiquadFilterNode | null = null;
let engineStarted = false;

function isTabVisible(): boolean {
  return tabActive && (typeof document === 'undefined' || !document.hidden);
}

function hasBrowserUserActivation(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as { userActivation?: { hasBeenActive?: boolean } };
  return Boolean(nav.userActivation?.hasBeenActive);
}

function getAudioContext(allowCreate = false): AudioContext | null {
  if (typeof window === 'undefined' || !isTabVisible()) return null;
  try {
    if (!audioCtx) {
      if (!allowCreate && !userGestureUnlocked && !hasBrowserUserActivation()) {
        return null;
      }
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended' && isTabVisible()) {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = ctx.sampleRate * 0.6;
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function ensureAmbientNodes(ctx: AudioContext) {
  if (ambientStarted) return;
  try {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Warm Cmaj9 cosmic drone chords
    const freqs = [130.81, 196.0, 293.66, 329.63];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 1.5) * 4.5, ctx.currentTime);

      const g = ctx.createGain();
      g.gain.setValueAtTime(idx < 2 ? 0.018 : 0.011, ctx.currentTime);
      osc.connect(g);
      g.connect(filter);
      osc.start();
    });

    // Slow breathing filter LFO for gentle space drift
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
    lfoGain.gain.setValueAtTime(135, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    filter.connect(master);
    master.connect(ctx.destination);

    ambientFilter = filter;
    ambientGain = master;
    ambientStarted = true;
  } catch {
    // Graceful no-op if Web Audio fails
  }
}

export function setAmbientEnabled(enabled: boolean) {
  ambientDesired = enabled;
  if (!enabled) {
    if (ambientGain && audioCtx) {
      const now = audioCtx.currentTime;
      ambientGain.gain.cancelScheduledValues(now);
      ambientGain.gain.setTargetAtTime(0.0001, now, 0.14);
    }
    return;
  }
  if (!isTabVisible()) return;
  const ctx = getAudioContext(false);
  if (!ctx) return;
  ensureAmbientNodes(ctx);
  if (!ambientGain || !ambientFilter) return;

  const now = ctx.currentTime;
  ambientGain.gain.cancelScheduledValues(now);
  ambientGain.gain.setTargetAtTime(0.85, now, 0.35);
}

export function unlockAudio(enableAmbient: boolean) {
  userGestureUnlocked = true;
  ambientDesired = enableAmbient;
  if (!isTabVisible()) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (enableAmbient) {
    setAmbientEnabled(true);
  }
}

export function initAutoAudioUnlock(isSoundEnabled: () => boolean): () => void {
  if (typeof window === 'undefined') return () => {};

  if (hasBrowserUserActivation() && isSoundEnabled() && isTabVisible()) {
    unlockAudio(true);
  }

  const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'click'];
  const removeAll = () => {
    events.forEach((evt) => window.removeEventListener(evt, handleGesture, true));
  };

  function handleGesture() {
    userGestureUnlocked = true;
    removeAll();
    if (isSoundEnabled() && isTabVisible()) {
      unlockAudio(true);
    }
  }

  events.forEach((evt) =>
    window.addEventListener(evt, handleGesture, { capture: true, passive: true })
  );

  return removeAll;
}

export function setTabActive(active: boolean, soundEnabled: boolean) {
  tabActive = active;
  if (!active) {
    if (audioCtx) {
      const now = audioCtx.currentTime;
      if (ambientGain) {
        ambientGain.gain.cancelScheduledValues(now);
        ambientGain.gain.setTargetAtTime(0.0001, now, 0.025);
      }
      if (engineGain) {
        engineGain.gain.cancelScheduledValues(now);
        engineGain.gain.setTargetAtTime(0.0001, now, 0.025);
      }
      if (audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
    }
    return;
  }

  if (!soundEnabled) return;
  if (audioCtx) {
    audioCtx.resume().catch(() => {});
    if (ambientDesired || soundEnabled) {
      setAmbientEnabled(true);
    }
  } else if (userGestureUnlocked) {
    unlockAudio(true);
  }
}

function ensureEngineNodes(ctx: AudioContext) {
  if (engineStarted) return;
  try {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const master = ctx.createGain();

    oscA.type = 'triangle';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(92, ctx.currentTime);
    oscB.frequency.setValueAtTime(184, ctx.currentTime);

    // Classic playful saucer warble LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.5, ctx.currentTime);
    lfoGain.gain.setValueAtTime(6.5, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(oscA.frequency);
    lfo.start();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, ctx.currentTime);

    const mixA = ctx.createGain();
    mixA.gain.setValueAtTime(0.65, ctx.currentTime);
    const mixB = ctx.createGain();
    mixB.gain.setValueAtTime(0.32, ctx.currentTime);

    master.gain.setValueAtTime(0.0001, ctx.currentTime);

    oscA.connect(mixA);
    oscB.connect(mixB);
    mixA.connect(filter);
    mixB.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    oscA.start();
    oscB.start();

    engineOscA = oscA;
    engineOscB = oscB;
    engineFilter = filter;
    engineGain = master;
    engineStarted = true;
  } catch {
    // Graceful no-op
  }
}

export function updateRoverEngine(speedRatio: number, boosting: boolean, active: boolean) {
  if (!active || !isTabVisible()) {
    if (engineGain && audioCtx) {
      engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.12);
    }
    return;
  }
  const ctx = getAudioContext(false);
  if (!ctx) return;
  ensureEngineNodes(ctx);
  if (!engineGain || !engineOscA || !engineOscB || !engineFilter) return;

  const clamped = Math.max(0, Math.min(1, speedRatio));
  const now = ctx.currentTime;
  const targetFreq = boosting ? 195 + clamped * 45 : 92 + clamped * 68;
  const targetGain = boosting ? 0.032 : 0.009 + clamped * 0.017;
  const targetCut = boosting ? 540 : 250 + clamped * 200;

  engineOscA.frequency.setTargetAtTime(targetFreq, now, 0.08);
  engineOscB.frequency.setTargetAtTime(targetFreq * 2.01, now, 0.08);
  engineFilter.frequency.setTargetAtTime(targetCut, now, 0.08);
  engineGain.gain.setTargetAtTime(targetGain, now, 0.1);
}

// Warm clay/marimba UI click
export function playSoftClick(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.055);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.048, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

// Delicate glass tick when hovering a 3D zone
export function playHoverTick(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(false);
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(1120, now + 0.035);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.02, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.075);
}

// Filtered air sweep + shimmer when engaging boost or autopilot takeoff
export function playBoostWhoosh(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(false);
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.6, now);
  filter.frequency.setValueAtTime(340, now);
  filter.frequency.exponentialRampToValueAtTime(1400, now + 0.18);
  filter.frequency.exponentialRampToValueAtTime(280, now + 0.42);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.045, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.48);
}

// Dreamy 3-note celesta chime when arriving at a zone
export function playArrivalChime(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.065;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.038, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.44);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.46);
  });
}

// Celebratory 4-note sparkle when unlocking a project in the Journey Journal
export function playJournalUnlock(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(false);
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1174.66];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 3 ? 'sine' : 'triangle';
    const start = now + idx * 0.075;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(idx === 3 ? 0.042 : 0.032, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.62);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.65);
  });
}

// Soft upward/downward warm swells for modal/drawer open & close
export function playModalOpen(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(280, now);
  osc.frequency.exponentialRampToValueAtTime(495, now + 0.14);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);
}

export function playModalClose(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(false);
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.12);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.025, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

// Rewarding chime for completing simulated demo steps & checkpoints
export function playDemoSuccess(muted: boolean) {
  if (muted || !isTabVisible()) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [587.33, 880.0];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.085;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.04, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.45);
  });
}
