let sharedCtx: AudioContext | null = null;
let masterBus: DynamicsCompressorNode | null = null;
let reverbBus: ConvolverNode | null = null;

function createRoomImpulse(ctx: AudioContext, seconds = 1.2, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

function getAudioEngine(): {
  ctx: AudioContext;
  out: AudioNode;
  reverb: AudioNode;
} | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();

    // Master limiter/compressor makes audio loud, punchy, and distortion-free on phones
    masterBus = sharedCtx.createDynamicsCompressor();
    masterBus.threshold.setValueAtTime(-16, sharedCtx.currentTime);
    masterBus.knee.setValueAtTime(18, sharedCtx.currentTime);
    masterBus.ratio.setValueAtTime(6, sharedCtx.currentTime);
    masterBus.attack.setValueAtTime(0.004, sharedCtx.currentTime);
    masterBus.release.setValueAtTime(0.18, sharedCtx.currentTime);

    const masterGain = sharedCtx.createGain();
    masterGain.gain.setValueAtTime(0.92, sharedCtx.currentTime);

    masterBus.connect(masterGain);
    masterGain.connect(sharedCtx.destination);

    // Subtle stereo room reverb bus
    reverbBus = sharedCtx.createConvolver();
    reverbBus.buffer = createRoomImpulse(sharedCtx, 1.35, 2.8);
    const reverbGain = sharedCtx.createGain();
    reverbGain.gain.setValueAtTime(0.24, sharedCtx.currentTime);
    reverbBus.connect(reverbGain);
    reverbGain.connect(masterBus);
  }

  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {
      // Ignore autoplay blocks until gesture
    });
  }

  return {
    ctx: sharedCtx,
    out: masterBus!,
    reverb: reverbBus!,
  };
}

/**
 * Unlocks Web Audio on the very first touch on iOS/Android.
 */
export function unlockAudio(): void {
  const engine = getAudioEngine();
  if (!engine) return;
  try {
    const buffer = engine.ctx.createBuffer(1, 1, 22050);
    const src = engine.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(engine.ctx.destination);
    src.start(0);
  } catch {
    // Ignore unlock errors
  }
}

export function triggerVibration(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

/**
 * Dramatic multi-layered Emergency Meeting Alarm (Murder Mystery)
 * Heavy sub-bass drop + dual detuned siren horns + sharp klaxon cut-through.
 */
export function playEmergencyAlarm(enabled = true): void {
  triggerVibration([240, 70, 240, 70, 480]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  // Sub-bass impact boom
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(160, now);
  sub.frequency.exponentialRampToValueAtTime(38, now + 0.55);
  subGain.gain.setValueAtTime(0.65, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
  sub.connect(subGain);
  subGain.connect(out);
  sub.start(now);
  sub.stop(now + 0.75);

  // Brass alarm ring-burst (3 loud urgent waves)
  for (let i = 0; i < 3; i++) {
    const start = now + i * 0.42;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, start);
    filter.Q.setValueAtTime(1.1, start);

    const waveGain = ctx.createGain();
    waveGain.gain.setValueAtTime(0.001, start);
    waveGain.gain.linearRampToValueAtTime(0.46, start + 0.025);
    waveGain.gain.setValueAtTime(0.42, start + 0.28);
    waveGain.gain.exponentialRampToValueAtTime(0.001, start + 0.39);

    filter.connect(waveGain);
    waveGain.connect(out);
    waveGain.connect(reverb);

    // Detuned horn pair
    [-8, 0, 8].forEach((detune, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'square' : 'sawtooth';
      osc.detune.setValueAtTime(detune, start);
      const base = idx === 1 ? 440 : 880;
      osc.frequency.setValueAtTime(base * 0.88, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.18, start + 0.14);
      osc.frequency.exponentialRampToValueAtTime(base * 0.78, start + 0.37);
      osc.connect(filter);
      osc.start(start);
      osc.stop(start + 0.4);
    });

    // High piercing click transient for clarity on small phone speakers
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1760, start);
    ping.frequency.exponentialRampToValueAtTime(1320, start + 0.12);
    pingGain.gain.setValueAtTime(0.18, start);
    pingGain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    ping.connect(pingGain);
    pingGain.connect(out);
    ping.start(start);
    ping.stop(start + 0.15);
  }
}

/**
 * Dramatic noir elimination sting when someone taps "Estou Morto".
 */
export function playDeathSound(enabled = true): void {
  triggerVibration([160, 60, 260]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  // Low heavy thump
  const kick = ctx.createOscillator();
  const kickGain = ctx.createGain();
  kick.type = 'sine';
  kick.frequency.setValueAtTime(125, now);
  kick.frequency.exponentialRampToValueAtTime(36, now + 0.45);
  kickGain.gain.setValueAtTime(0.55, now);
  kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
  kick.connect(kickGain);
  kickGain.connect(out);
  kick.start(now);
  kick.stop(now + 0.55);

  // Somber minor sting chord
  const notes = [293.66, 261.63, 220.0, 174.61]; // D4 - C4 - A3 - F3
  notes.forEach((freq, i) => {
    const t = now + i * 0.11;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 0.5, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.6);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    gain.connect(reverb);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.7);
    osc2.stop(t + 0.7);
  });
}

/**
 * STRICTLY IDENTICAL neutral sound & vibration for EVERY role
 * (Impostor, Sheriff, Innocent) so nobody can ever tell by sound!
 */
export function playRevealSound(enabled = true): void {
  triggerVibration(30);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  const notes = [392.0, 523.25];
  notes.forEach((freq, i) => {
    const t = now + i * 0.06;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, t);

    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    gain.connect(reverb);
    osc.start(t);
    osc.stop(t + 0.45);
  });
}

/**
 * Dramatic Among Us style ejection suspense buildup + verdict chord.
 */
export function playEjectionSound(isImpostor: boolean, enabled = true): void {
  triggerVibration(isImpostor ? [90, 50, 90, 50, 220] : [200, 80, 220]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  // Suspense rising drone (0s -> 1.1s)
  const drone = ctx.createOscillator();
  const droneGain = ctx.createGain();
  drone.type = 'sine';
  drone.frequency.setValueAtTime(95, now);
  drone.frequency.exponentialRampToValueAtTime(isImpostor ? 260 : 72, now + 1.1);
  droneGain.gain.setValueAtTime(0.001, now);
  droneGain.gain.linearRampToValueAtTime(0.28, now + 0.85);
  droneGain.gain.exponentialRampToValueAtTime(0.001, now + 1.18);
  drone.connect(droneGain);
  droneGain.connect(out);
  drone.start(now);
  drone.stop(now + 1.2);

  // Verdict impact chord at 1.18s
  const verdict = isImpostor
    ? [261.63, 329.63, 392.0, 523.25, 659.25] // triumphant C major
    : [196.0, 233.08, 293.66, 185.0];         // ominous G minor/tritone
  const start = now + 1.18;

  verdict.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = isImpostor ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, start + i * 0.03);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isImpostor ? 2400 : 760, start);

    gain.gain.setValueAtTime(0.001, start + i * 0.03);
    gain.gain.linearRampToValueAtTime(isImpostor ? 0.2 : 0.16, start + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    gain.connect(reverb);
    osc.start(start + i * 0.03);
    osc.stop(start + 1.5);
  });
}

/**
 * Rich celebratory victory fanfare or dark impostor victory chord.
 */
export function playVictorySound(
  team: 'citizens' | 'impostors',
  enabled = true
): void {
  triggerVibration([90, 50, 90, 50, 240]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  const sequence =
    team === 'citizens'
      ? [
          { f: 523.25, t: 0, d: 0.28 },
          { f: 659.25, t: 0.12, d: 0.28 },
          { f: 783.99, t: 0.24, d: 0.34 },
          { f: 1046.5, t: 0.38, d: 0.9 },
          { f: 783.99, t: 0.38, d: 0.9 },
          { f: 659.25, t: 0.38, d: 0.9 },
        ]
      : [
          { f: 220.0, t: 0, d: 0.45 },
          { f: 207.65, t: 0.18, d: 0.45 },
          { f: 196.0, t: 0.36, d: 0.5 },
          { f: 146.83, t: 0.56, d: 1.0 },
        ];

  sequence.forEach(({ f, t, d }) => {
    const start = now + t;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = team === 'citizens' ? 'triangle' : 'sawtooth';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(f, start);
    osc2.frequency.setValueAtTime(f * (team === 'citizens' ? 2 : 0.5), start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(team === 'citizens' ? 3200 : 880, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.24, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + d);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    gain.connect(reverb);

    osc.start(start);
    osc2.start(start);
    osc.stop(start + d + 0.05);
    osc2.stop(start + d + 0.05);
  });
}

// --- Mini-Game 2: Disco de Sons (Simon) — Lush musical bell/synth tones ---
const SIMON_CHORDS = [
  { root: 329.63, harm: 659.25 }, // Verde: E4 / E5
  { root: 440.0, harm: 880.0 },   // Vermelho: A4 / A5
  { root: 277.18, harm: 554.37 }, // Amarelo: C#4 / C#5
  { root: 220.0, harm: 440.0 },   // Azul: A3 / A4
];

export function playSimonTone(padIndex: number, durationMs = 340, enabled = true): void {
  triggerVibration(22);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;
  const dur = Math.max(0.16, durationMs / 1000);
  const tone = SIMON_CHORDS[padIndex % SIMON_CHORDS.length];

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2800, now);
  filter.frequency.exponentialRampToValueAtTime(1100, now + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.36, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.08);

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(tone.root, now);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(tone.harm, now);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.28, now);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  gain.connect(reverb);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + dur + 0.12);
  osc2.stop(now + dur + 0.12);
}

export function playSimonError(enabled = true): void {
  triggerVibration([160, 60, 220]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out } = engine;
  const now = ctx.currentTime;

  [155, 118].forEach((freq, i) => {
    const start = now + i * 0.13;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, start + 0.28);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(580, start);
    gain.gain.setValueAtTime(0.32, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + 0.32);
  });
}

/**
 * Tactile marimba-like pop for UI taps & Tic-Tac-Toe moves.
 */
export function playTapSound(pitch = 520, enabled = true): void {
  triggerVibration(16);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 1.12, now + 0.06);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.2, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

  osc.connect(gain);
  gain.connect(out);
  gain.connect(reverb);
  osc.start(now);
  osc.stop(now + 0.16);
}

/**
 * Shimmering brass hotel/desk bell chime for forced Shape Hunt hints.
 */
export function playHintBell(enabled = true): void {
  triggerVibration([180, 70, 220]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  const partials = [
    { f: 1046.5, amp: 0.3, dec: 1.5 },
    { f: 2093.0, amp: 0.14, dec: 1.1 },
    { f: 2793.8, amp: 0.1, dec: 0.85 },
    { f: 4186.0, amp: 0.06, dec: 0.5 },
  ];

  [0, 0.28].forEach((offset) => {
    const start = now + offset;
    partials.forEach(({ f, amp, dec }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(amp, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dec);
      osc.connect(gain);
      gain.connect(out);
      gain.connect(reverb);
      osc.start(start);
      osc.stop(start + dec + 0.05);
    });
  });
}

/**
 * Smooth wooden click tick for D12 dice roll animation.
 */
export function playDiceTick(enabled = true): void {
  triggerVibration(10);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out } = engine;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(240 + Math.random() * 190, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.05);
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.07);
}

/**
 * Dramatic landing chord for D12 roll outcome.
 */
export function playDiceLand(roll: number, enabled = true): void {
  triggerVibration(roll >= 11 ? [60, 40, 120] : roll <= 2 ? [180, 60, 180] : 50);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  const notes =
    roll >= 11
      ? [523.25, 659.25, 783.99, 1046.5]
      : roll >= 7
        ? [392.0, 493.88, 587.33]
        : roll >= 5
          ? [329.63, 392.0]
          : [220.0, 207.65, 164.81];

  notes.forEach((f, i) => {
    const start = now + i * 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = roll <= 4 ? 'sawtooth' : 'triangle';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(roll <= 4 ? 720 : 2200, start);

    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    gain.connect(reverb);
    osc.start(start);
    osc.stop(start + 0.6);
  });
}

/**
 * Cheerful crisp point chime for Color Hunt judge approval.
 */
export function playPointChime(enabled = true): void {
  triggerVibration(30);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  [587.33, 880.0].forEach((f, i) => {
    const t = now + i * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.26, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain);
    gain.connect(out);
    gain.connect(reverb);
    osc.start(t);
    osc.stop(t + 0.38);
  });
}

/**
 * Unmistakable deep eruption + siren alarm when "Chão de Lava" begins!
 */
export function playLavaAlarm(enabled = true): void {
  triggerVibration([240, 80, 240, 80, 360]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  // Deep volcanic rumble sweep
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sawtooth';
  sub.frequency.setValueAtTime(52, now);
  sub.frequency.exponentialRampToValueAtTime(115, now + 0.55);
  sub.frequency.exponentialRampToValueAtTime(42, now + 1.45);
  const subFilter = ctx.createBiquadFilter();
  subFilter.type = 'lowpass';
  subFilter.frequency.setValueAtTime(240, now);
  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.linearRampToValueAtTime(0.45, now + 0.08);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
  sub.connect(subFilter);
  subFilter.connect(subGain);
  subGain.connect(out);
  sub.start(now);
  sub.stop(now + 1.55);

  // Three urgent high alert blasts so EVERYONE in the house hears it
  [0, 0.34, 0.68].forEach((offset) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, t);
    osc.frequency.exponentialRampToValueAtTime(987.77, t + 0.2);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.36, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.29);
    osc.connect(g);
    g.connect(out);
    g.connect(reverb);
    osc.start(t);
    osc.stop(t + 0.32);
  });
}

/**
 * Rapid emergency alert for random "Chuva de Lava" (Shower Lava).
 */
export function playLavaShowerAlert(enabled = true): void {
  triggerVibration([140, 50, 140, 50, 140, 50, 280]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out } = engine;
  const now = ctx.currentTime;

  [0, 0.16, 0.32, 0.48, 0.64].forEach((offset, i) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(i % 2 === 0 ? 740 : 1046.5, t);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, t);
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

/**
 * Clear relief chime when the lava cools down.
 */
export function playLavaEnd(enabled = true): void {
  triggerVibration([120, 60, 180]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const t = now + i * 0.09;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g);
    g.connect(out);
    g.connect(reverb);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}

/**
 * Punchy impact sound for Rock-Paper-Scissors clash.
 */
export function playRpsClash(enabled = true): void {
  triggerVibration([50, 30, 80]);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  const kick = ctx.createOscillator();
  const kg = ctx.createGain();
  kick.type = 'sine';
  kick.frequency.setValueAtTime(190, now);
  kick.frequency.exponentialRampToValueAtTime(48, now + 0.18);
  kg.gain.setValueAtTime(0.45, now);
  kg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  kick.connect(kg);
  kg.connect(out);
  kick.start(now);
  kick.stop(now + 0.24);

  const chime = ctx.createOscillator();
  const cg = ctx.createGain();
  chime.type = 'triangle';
  chime.frequency.setValueAtTime(659.25, now + 0.04);
  cg.gain.setValueAtTime(0.001, now + 0.04);
  cg.gain.linearRampToValueAtTime(0.2, now + 0.055);
  cg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
  chime.connect(cg);
  cg.connect(out);
  cg.connect(reverb);
  chime.start(now + 0.04);
  chime.stop(now + 0.36);
}

/**
 * Crisp wood-piece click + optional rating chime for Chess moves.
 */
export function playChessMoveSound(
  rating: 'brilliant' | 'great' | 'good' | 'inaccuracy' | 'mistake' | 'blunder',
  enabled = true
): void {
  triggerVibration(rating === 'brilliant' ? [40, 30, 80] : rating === 'blunder' ? [120, 40, 120] : 18);
  if (!enabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out, reverb } = engine;
  const now = ctx.currentTime;

  // Classic wooden click
  const click = ctx.createOscillator();
  const cg = ctx.createGain();
  click.type = 'triangle';
  click.frequency.setValueAtTime(340, now);
  click.frequency.exponentialRampToValueAtTime(140, now + 0.055);
  cg.gain.setValueAtTime(0.26, now);
  cg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  click.connect(cg);
  cg.connect(out);
  click.start(now);
  click.stop(now + 0.08);

  if (rating === 'brilliant') {
    [523.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const t = now + 0.04 + i * 0.055;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(g);
      g.connect(out);
      g.connect(reverb);
      o.start(t);
      o.stop(t + 0.5);
    });
  } else if (rating === 'blunder' || rating === 'mistake') {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now + 0.05);
    o.frequency.setValueAtTime(rating === 'blunder' ? 165 : 220, now + 0.05);
    o.frequency.exponentialRampToValueAtTime(rating === 'blunder' ? 115 : 175, now + 0.25);
    g.gain.setValueAtTime(0.18, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    o.connect(filter);
    filter.connect(g);
    g.connect(out);
    o.start(now + 0.05);
    o.stop(now + 0.3);
  }
}


