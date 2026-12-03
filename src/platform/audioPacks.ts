import {
  playAnvil,
  playFrenchHorn,
  playHarpPluck,
  playNoise,
  playUprightBass,
  playWarmStrings,
  playWarTimpani,
  type SynthContext,
} from './audioSynth';

export type AudioScene = 'lobby' | 'battle' | 'overclock';

export interface ThemeGrooveTiming {
  bpm: number;
  swing: number;
}

export function getThemeTiming(scene: AudioScene): ThemeGrooveTiming {
  // Iron Foundry Anthem (《铁海挽歌》) — majestic orchestral war march
  return {
    bpm: scene === 'lobby' ? 76 : scene === 'battle' ? 98 : 112,
    swing: 0,
  };
}

/**
 * Schedules a single 16th-note step (`step` in 0..255 = 16 full bars: 8-bar A + 8-bar B climax)
 * onto exact `time = ctx.currentTime` for zero-jitter musical playback.
 */
export function scheduleMusicStep(
  sc: SynthContext,
  scene: AudioScene,
  step: number,
  time: number,
  stepDur: number
): void {
  const s = ((step % 256) + 256) % 256;
  const bar = Math.floor(s / 16); // 0..15
  const beatStep = s % 16; // 0..15
  scheduleFoundryAnthemStep(sc, scene, bar, beatStep, time, stepDur);
}

// ============================================================================
// IRON FOUNDRY ANTHEM (《铁海挽歌》 · D Minor Orchestral War March)
// 16-bar Frostpunk/Zimmer-inspired tragic-heroic sweep:
// A: Dm | Bb | C  | Am | Dm | Gm | Bb | A7
// B: Bb | C  | Dm | F  | Gm | Dm | Bb | A7
// ============================================================================
const FOUNDRY_ROOTS = [
  38, 34, 36, 33, 38, 43, 34, 33, // A: D2 Bb1 C2 A1 D2 G2 Bb1 A1
  34, 36, 38, 41, 43, 38, 34, 33, // B: Bb1 C2 D2 F2 G2 D2 Bb1 A1
];

const FOUNDRY_CHORDS: readonly number[][] = [
  [50, 53, 57], // Dm
  [46, 50, 53], // Bb
  [48, 52, 55], // C
  [45, 48, 52], // Am
  [50, 53, 57], // Dm
  [43, 50, 55], // Gm
  [46, 50, 53], // Bb
  [45, 49, 55], // A7
  [46, 50, 53], // Bb (B climax lift)
  [48, 52, 55], // C
  [50, 53, 57], // Dm
  [48, 53, 57], // F
  [43, 50, 55], // Gm
  [50, 53, 57], // Dm
  [46, 50, 53], // Bb
  [45, 49, 52], // A
];

// Soaring French Horn melody (16 bars x 16 steps)
const FOUNDRY_HORN_MELODY: ReadonlyArray<ReadonlyArray<number | null>> = [
  // A-section: noble rising fifth hook
  [62, null, null, null, null, null, 69, null, 70, null, null, null, 69, null, 67, null],
  [65, null, null, null, null, null, 62, null, 65, null, null, null, 67, null, null, null],
  [64, null, null, null, 67, null, 69, null, 67, null, null, null, 64, null, null, null],
  [64, null, null, null, null, null, 60, null, 62, null, null, null, null, null, null, null],
  [62, null, null, null, null, null, 69, null, 70, null, 72, null, 69, null, 65, null],
  [67, null, null, null, null, null, 62, null, 67, null, 69, null, 70, null, null, null],
  [69, null, null, null, 65, null, null, null, 62, null, null, null, 65, null, 67, null],
  [64, null, null, null, 61, null, null, null, 64, null, null, null, null, null, null, null],
  // B-section: soaring war climax -> resolute descent back to D minor
  [70, null, null, null, 69, null, 67, null, 65, null, null, null, 70, null, null, null],
  [72, null, null, null, 70, null, 69, null, 67, null, null, null, 72, null, null, null],
  [74, null, null, null, null, null, 72, null, 70, null, 69, null, 65, null, null, null],
  [69, null, null, null, null, null, 65, null, 69, null, 72, null, null, null, null, null],
  [70, null, null, null, 67, null, null, null, 62, null, null, null, 67, null, 70, null],
  [69, null, null, null, 65, null, null, null, 62, null, null, null, 65, null, null, null],
  [65, null, null, null, 62, null, null, null, 58, null, null, null, 62, null, 65, null],
  [64, null, null, null, null, null, 61, null, 57, null, null, null, null, null, null, null],
];

// Melancholic dark harp ostinato indices
const HARP_PATTERN = [0, 1, 2, 1, 0, 2, 1, 2];

function scheduleFoundryAnthemStep(
  sc: SynthContext,
  scene: AudioScene,
  bar: number,
  beatStep: number,
  time: number,
  stepDur: number
): void {
  const dest = sc.bgmBus;
  const root = FOUNDRY_ROOTS[bar];
  const chord = FOUNDRY_CHORDS[bar];
  const isLobby = scene === 'lobby';
  const isOC = scene === 'overclock';

  if (isLobby) {
    if (beatStep === 0) {
      playWarmStrings(sc, dest, root, time, stepDur * 15, 0.13, 0.42);
      playWarmStrings(sc, dest, chord[0], time, stepDur * 15, 0.068, 0.46);
      playWarmStrings(sc, dest, chord[2], time, stepDur * 15, 0.062, 0.46);
    }
    if (beatStep % 2 === 0) {
      const idx = HARP_PATTERN[(beatStep / 2) % HARP_PATTERN.length];
      const harpNote = chord[idx] + (beatStep >= 8 ? 12 : 0);
      playHarpPluck(sc, dest, harpNote, time, stepDur * 3.8, beatStep === 0 ? 0.085 : 0.058, 0.48);
    }
    if (beatStep === 0 && bar % 2 === 0) {
      playWarTimpani(sc, dest, root, time, 0.13, 0.55);
    }
    const mel = FOUNDRY_HORN_MELODY[bar][beatStep];
    if (mel !== null && (bar % 2 === 0 || beatStep === 0 || beatStep === 8)) {
      playFrenchHorn(sc, dest, mel, time, stepDur * 5.2, 0.088, 0.78, 0.48);
    }
    return;
  }

  // BATTLE & OVERCLOCK: Epic Cinematic War March
  if (beatStep === 0 || beatStep === 10 || (isOC && (beatStep === 6 || beatStep === 14))) {
    playWarTimpani(sc, dest, root, time, beatStep === 0 ? 0.28 : 0.2, 0.34);
  }
  if (beatStep === 4 || beatStep === 12) {
    playNoise(sc, dest, time, 0.11, 0.115, 'bandpass', 1600, 820, 1.15, 0.22);
  } else if ((bar % 2 === 1 && beatStep === 14) || (isOC && beatStep === 15)) {
    playNoise(sc, dest, time, 0.06, 0.075, 'bandpass', 1850, 1050, 1.3, 0.16);
  }
  if (beatStep === 0 && (bar === 4 || bar === 8 || bar === 12 || (isOC && bar % 2 === 0))) {
    playAnvil(sc, dest, time, 0.068, bar >= 8 ? 587 : 440);
  }

  // Driving Low Cello / String 8th-note ostinato
  if (beatStep % 2 === 0) {
    const bassNote = beatStep === 14 ? root + 7 : beatStep % 4 === 2 ? root + 12 : root;
    playUprightBass(sc, dest, bassNote, time, stepDur * 1.8, beatStep % 4 === 0 ? 0.19 : 0.125);
  }

  // Rich Velvety Symphonic String Pad on Bar Starts
  if (beatStep === 0) {
    const padVol = bar >= 8 ? 0.075 : 0.058;
    for (const n of chord) {
      playWarmStrings(sc, dest, n, time, stepDur * 14.5, padVol, 0.44);
    }
    if (bar >= 8) {
      playWarmStrings(sc, dest, chord[2] + 12, time, stepDur * 14, 0.042, 0.48);
    }
  }

  // Subtle Harp Tension Counter-Pulse on Offbeats
  if (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14) {
    const note = chord[(beatStep / 2) % chord.length] + 12;
    playHarpPluck(sc, dest, note, time, stepDur * 2.4, 0.044, 0.36);
  }

  // Soaring Heroic French Horn Lead Melody
  const mel = FOUNDRY_HORN_MELODY[bar][beatStep];
  if (mel !== null) {
    playFrenchHorn(sc, dest, mel, time, stepDur * 4.2, isOC ? 0.155 : 0.142, isOC ? 1.15 : 0.96, 0.42);
    if (bar >= 8 || isOC) {
      playWarmStrings(sc, dest, mel + 12, time, stepDur * 3.8, 0.045, 0.46);
    }
  }
}
