import type { AudioTheme } from '../types/game';
import {
  playAnvil,
  playChime,
  playFrenchHorn,
  playHarpPluck,
  playKick,
  playMutedTrumpet,
  playNoise,
  playSynthVoice,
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

export function getThemeTiming(theme: AudioTheme, scene: AudioScene): ThemeGrooveTiming {
  if (theme === 'foundry') {
    // Pack 1: Iron Foundry Anthem — majestic orchestral war march
    return {
      bpm: scene === 'lobby' ? 76 : scene === 'battle' ? 98 : 112,
      swing: 0,
    };
  }
  if (theme === 'jazz') {
    // Pack 2: Abyssal Ironclad — dark naval noir tension (straight moody pulse, zero bouncy swing!)
    return {
      bpm: scene === 'lobby' ? 70 : scene === 'battle' ? 92 : 106,
      swing: 0,
    };
  }
  // Pack 3: Ashen War Drums — serious tactical dark war-synth
  return {
    bpm: scene === 'lobby' ? 82 : scene === 'battle' ? 104 : 116,
    swing: 0,
  };
}

/**
 * Schedules a single 16th-note step (`step` in 0..255 = 16 full bars: 8-bar A + 8-bar B climax!)
 * cleanly onto exact `time = ctx.currentTime` for zero-jitter musical playback.
 */
export function scheduleMusicStep(
  sc: SynthContext,
  theme: AudioTheme,
  scene: AudioScene,
  step: number,
  time: number,
  stepDur: number
): void {
  const s = ((step % 256) + 256) % 256;
  const bar = Math.floor(s / 16); // 0..15
  const beatStep = s % 16; // 0..15

  if (theme === 'foundry') {
    scheduleFoundryAnthemStep(sc, scene, bar, beatStep, time, stepDur);
  } else if (theme === 'jazz') {
    scheduleAbyssalIroncladStep(sc, scene, bar, beatStep, time, stepDur);
  } else {
    scheduleAshenWarDrumsStep(sc, scene, bar, beatStep, time, stepDur);
  }
}

// ============================================================================
// PACK 1: IRON FOUNDRY ANTHEM (《铁海挽歌》 · D Minor Orchestral War March)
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

// Memorable soaring French Horn melody (16 bars x 16 steps; singing heroic-tragic hook!)
const FOUNDRY_HORN_MELODY: ReadonlyArray<ReadonlyArray<number | null>> = [
  // A-section: noble rising fifth hook (D4 -> A4 -> Bb4 -> A4 -> G4 -> F4 -> E4)
  [62, null, null, null, null, null, 69, null, 70, null, null, null, 69, null, 67, null],
  [65, null, null, null, null, null, 62, null, 65, null, null, null, 67, null, null, null],
  [64, null, null, null, 67, null, 69, null, 67, null, null, null, 64, null, null, null],
  [64, null, null, null, null, null, 60, null, 62, null, null, null, null, null, null, null],
  [62, null, null, null, null, null, 69, null, 70, null, 72, null, 69, null, 65, null],
  [67, null, null, null, null, null, 62, null, 67, null, 69, null, 70, null, null, null],
  [69, null, null, null, 65, null, null, null, 62, null, null, null, 65, null, 67, null],
  [64, null, null, null, 61, null, null, null, 64, null, null, null, null, null, null, null],
  // B-section: soaring war climax (high D5 peak -> resolute descent back to D minor)
  [70, null, null, null, 69, null, 67, null, 65, null, null, null, 70, null, null, null],
  [72, null, null, null, 70, null, 69, null, 67, null, null, null, 72, null, null, null],
  [74, null, null, null, null, null, 72, null, 70, null, 69, null, 65, null, null, null],
  [69, null, null, null, null, null, 65, null, 69, null, 72, null, null, null, null, null],
  [70, null, null, null, 67, null, null, null, 62, null, null, null, 67, null, 70, null],
  [69, null, null, null, 65, null, null, null, 62, null, null, null, 65, null, null, null],
  [65, null, null, null, 62, null, null, null, 58, null, null, null, 62, null, 65, null],
  [64, null, null, null, null, null, 61, null, 57, null, null, null, null, null, null, null],
];

// Melancholic dark harp ostinato indices (cycles through chord tones cleanly)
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
    // Haunted warm symphonic strings + poignant harp arpeggio + distant slow French Horn elegy
    if (beatStep === 0) {
      playWarmStrings(sc, dest, root, time, stepDur * 15, 0.13, 0.42);
      playWarmStrings(sc, dest, chord[0], time, stepDur * 15, 0.068, 0.46);
      playWarmStrings(sc, dest, chord[2], time, stepDur * 15, 0.062, 0.46);
    }
    // Gentle harp arpeggio on 8th notes
    if (beatStep % 2 === 0) {
      const idx = HARP_PATTERN[(beatStep / 2) % HARP_PATTERN.length];
      const harpNote = chord[idx] + (beatStep >= 8 ? 12 : 0);
      playHarpPluck(sc, dest, harpNote, time, stepDur * 3.8, beatStep === 0 ? 0.085 : 0.058, 0.48);
    }
    // Distant war timpani heartbeat
    if (beatStep === 0 && bar % 2 === 0) {
      playWarTimpani(sc, dest, root, time, 0.13, 0.55);
    }
    // Restrained mournful French Horn phrase on bars 0, 2, 4, 6, 8, 10, 12, 14
    const mel = FOUNDRY_HORN_MELODY[bar][beatStep];
    if (mel !== null && (bar % 2 === 0 || beatStep === 0 || beatStep === 8)) {
      playFrenchHorn(sc, dest, mel, time, stepDur * 5.2, 0.088, 0.78, 0.48);
    }
    return;
  }

  // BATTLE & OVERCLOCK: Epic Cinematic War March
  // 1. Deep tuned War Timpani + Crisp Military Snare
  if (beatStep === 0 || beatStep === 10 || (isOC && (beatStep === 6 || beatStep === 14))) {
    playWarTimpani(sc, dest, root, time, beatStep === 0 ? 0.28 : 0.2, 0.34);
  }
  if (beatStep === 4 || beatStep === 12) {
    playNoise(sc, dest, time, 0.11, 0.115, 'bandpass', 1600, 820, 1.15, 0.22);
  } else if ((bar % 2 === 1 && beatStep === 14) || (isOC && beatStep === 15)) {
    // Crisp military snare pickup roll
    playNoise(sc, dest, time, 0.06, 0.075, 'bandpass', 1850, 1050, 1.3, 0.16);
  }
  // Restrained foundry anvil accent only on dramatic bar-4 / climax hits
  if (beatStep === 0 && (bar === 4 || bar === 8 || bar === 12 || (isOC && bar % 2 === 0))) {
    playAnvil(sc, dest, time, 0.068, bar >= 8 ? 587 : 440);
  }

  // 2. Driving Low Cello / String 8th-note ostinato (tight, warm, zero buzz!)
  if (beatStep % 2 === 0) {
    const bassNote = beatStep === 14 ? root + 7 : beatStep % 4 === 2 ? root + 12 : root;
    playUprightBass(sc, dest, bassNote, time, stepDur * 1.8, beatStep % 4 === 0 ? 0.19 : 0.125);
  }

  // 3. Rich Velvety Symphonic String Pad on Bar Starts (builds emotion in B-section!)
  if (beatStep === 0) {
    const padVol = bar >= 8 ? 0.075 : 0.058;
    for (const n of chord) {
      playWarmStrings(sc, dest, n, time, stepDur * 14.5, padVol, 0.44);
    }
    if (bar >= 8) {
      playWarmStrings(sc, dest, chord[2] + 12, time, stepDur * 14, 0.042, 0.48);
    }
  }

  // 4. Subtle Harp Tension Counter-Pulse on Offbeats
  if (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14) {
    const note = chord[(beatStep / 2) % chord.length] + 12;
    playHarpPluck(sc, dest, note, time, stepDur * 2.4, 0.044, 0.36);
  }

  // 5. Soaring Heroic French Horn Lead Melody
  const mel = FOUNDRY_HORN_MELODY[bar][beatStep];
  if (mel !== null) {
    playFrenchHorn(sc, dest, mel, time, stepDur * 4.2, isOC ? 0.155 : 0.142, isOC ? 1.15 : 0.96, 0.42);
    if (bar >= 8 || isOC) {
      // Warm octave harmony reinforcement during climax / Overclock
      playWarmStrings(sc, dest, mel + 12, time, stepDur * 3.8, 0.045, 0.46);
    }
  }
}

// ============================================================================
// PACK 2: ABYSSAL IRONCLAD (《暗海潜航》 · E Phrygian / E Minor Naval Noir)
// Replaces cheerful swing jazz with brooding iron-sea stealth, deep sonar & lone horn
// A: Em | F  | Em | Bm | C | Am | B7 | Em
// B: C  | D  | Em | G  | Am | F | B7 | Em
// ============================================================================
const ABYSS_ROOTS = [
  40, 41, 40, 35, 36, 33, 35, 40, // E2 F2 E2 B1 C2 A1 B1 E2
  36, 38, 40, 43, 33, 41, 35, 40, // C2 D2 E2 G2 A1 F2 B1 E2
];
const ABYSS_CHORDS: readonly number[][] = [
  [52, 55, 59], // Em
  [53, 57, 60], // F (Phrygian dark half-step!)
  [52, 55, 59], // Em
  [47, 50, 54], // Bm
  [48, 52, 55], // C
  [45, 48, 52], // Am
  [47, 51, 54], // B
  [52, 55, 59], // Em
  [48, 52, 55], // C
  [50, 54, 57], // D
  [52, 55, 59], // Em
  [47, 50, 55], // G
  [45, 48, 52], // Am
  [53, 57, 60], // F
  [47, 51, 57], // B7
  [52, 55, 59], // Em
];

// Brooding lone-dreadnought muted horn / noir melody (slow, haunting, dramatic Phrygian bends)
const ABYSS_MELODY: ReadonlyArray<ReadonlyArray<number | null>> = [
  [64, null, null, null, null, null, 67, null, 65, null, null, null, 64, null, null, null],
  [65, null, null, null, null, null, 64, null, 60, null, null, null, null, null, null, null],
  [64, null, null, null, 67, null, 71, null, 69, null, null, null, 67, null, null, null],
  [66, null, null, null, null, null, 62, null, 64, null, null, null, null, null, null, null],
  [67, null, null, null, null, null, 64, null, 60, null, null, null, 64, null, null, null],
  [64, null, null, null, 60, null, null, null, 57, null, null, null, null, null, null, null],
  [66, null, null, null, 63, null, null, null, 59, null, null, null, 63, null, 66, null],
  [64, null, null, null, null, null, null, null, 59, null, null, null, null, null, null, null],
  // B-section: deeper naval surge
  [72, null, null, null, null, null, 71, null, 67, null, null, null, 64, null, null, null],
  [69, null, null, null, null, null, 66, null, 62, null, null, null, 66, null, null, null],
  [71, null, null, null, 67, null, null, null, 64, null, null, null, 67, null, 71, null],
  [71, null, null, null, 67, null, null, null, 62, null, null, null, null, null, null, null],
  [69, null, null, null, 64, null, null, null, 60, null, null, null, 64, null, null, null],
  [65, null, null, null, null, null, 64, null, 60, null, null, null, 57, null, null, null],
  [66, null, null, null, 63, null, 66, null, 71, null, null, null, 69, null, 66, null],
  [64, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
];

function scheduleAbyssalIroncladStep(
  sc: SynthContext,
  scene: AudioScene,
  bar: number,
  beatStep: number,
  time: number,
  stepDur: number
): void {
  const dest = sc.bgmBus;
  const root = ABYSS_ROOTS[bar];
  const chord = ABYSS_CHORDS[bar];
  const isLobby = scene === 'lobby';
  const isOC = scene === 'overclock';

  // Deep brooding submarine string bed
  if (beatStep === 0) {
    playWarmStrings(sc, dest, root, time, stepDur * 15, isLobby ? 0.14 : 0.12, 0.44);
    playWarmStrings(sc, dest, chord[0], time, stepDur * 15, 0.056, 0.46);
    playWarmStrings(sc, dest, chord[2], time, stepDur * 15, 0.05, 0.46);
  }

  // Distant sonar chime ping on bar starts / half-bars
  if (beatStep === 0 && bar % 2 === 0) {
    playChime(sc, dest, 76, time, stepDur * 7, isLobby ? 0.045 : 0.052, 0.5);
  }

  // Brooding deep bass pulse (slow deliberate heartbeat, zero bouncy swing!)
  if (beatStep === 0 || beatStep === 6 || beatStep === 10 || (!isLobby && beatStep === 14)) {
    const bassNote = beatStep === 14 ? root + 1 : beatStep === 10 ? root + 7 : root;
    playUprightBass(sc, dest, bassNote, time, stepDur * 3.0, isLobby ? 0.17 : 0.21);
  }

  // Dark percussive hull thud & metallic steam tick
  if (!isLobby) {
    if (beatStep === 0 || beatStep === 10 || (isOC && beatStep === 6)) {
      playWarTimpani(sc, dest, root, time, 0.24, 0.36);
    }
    if (beatStep === 4 || beatStep === 12) {
      playNoise(sc, dest, time, 0.085, 0.09, 'bandpass', 1350, 680, 1.35, 0.24);
    }
    if (beatStep % 4 === 2) {
      playNoise(sc, dest, time, 0.032, 0.035, 'highpass', 5400, 4800, 1.2, 0.08);
    }
  } else if (beatStep === 8) {
    playWarTimpani(sc, dest, root, time, 0.1, 0.45);
  }

  // Rainy harp/bell dark arpeggio pulse
  if (beatStep === 0 || beatStep === 4 || beatStep === 8 || beatStep === 12) {
    const n = chord[(beatStep / 4) % chord.length] + 12;
    playHarpPluck(sc, dest, n, time, stepDur * 3.6, isLobby ? 0.055 : 0.048, 0.46);
  }

  // Smoky melancholic solo muted horn / trumpet lead
  const mel = ABYSS_MELODY[bar][beatStep];
  if (mel !== null) {
    if (isLobby) {
      if (bar % 2 === 0 || beatStep === 0) {
        playFrenchHorn(sc, dest, mel, time, stepDur * 5.0, 0.082, 0.72, 0.5);
      }
    } else {
      playMutedTrumpet(sc, dest, mel, time, stepDur * 4.4, isOC ? 0.138 : 0.125, -0.25);
      if (bar >= 8 || isOC) {
        playFrenchHorn(sc, dest, mel - 12, time, stepDur * 4.0, 0.075, 0.85, 0.42);
      }
    }
  }
}

// ============================================================================
// PACK 3: ASHEN WAR DRUMS (《余烬焦土》 · C Minor Dark Tactical War-Synth)
// Replaces cheerful chiptune with Dune / Into-the-Breach serious dark analog tension
// A: Cm | Ab | Fm | G7 | Cm | Eb | Ab | G7
// B: Ab | Bb | Cm | Gm | Fm | Cm | Ab | G7
// ============================================================================
const ASHEN_ROOTS = [
  36, 32, 29, 31, 36, 39, 32, 31, // C2 Ab1 F1 G1 C2 Eb2 Ab1 G1
  32, 34, 36, 31, 29, 36, 32, 31, // Ab1 Bb1 C2 G1 F1 C2 Ab1 G1
];
const ASHEN_ARPS: readonly number[][] = [
  [48, 55, 51, 60], // Cm (dark wide voicing)
  [44, 51, 48, 56], // Ab
  [41, 48, 44, 53], // Fm
  [43, 50, 47, 55], // G
  [48, 55, 51, 60], // Cm
  [51, 58, 55, 63], // Eb
  [44, 51, 48, 56], // Ab
  [43, 50, 47, 55], // G
  [44, 51, 48, 56], // Ab
  [46, 53, 50, 58], // Bb
  [48, 55, 51, 60], // Cm
  [43, 50, 46, 55], // Gm
  [41, 48, 44, 53], // Fm
  [48, 55, 51, 60], // Cm
  [44, 51, 48, 56], // Ab
  [43, 50, 47, 55], // G
];

// Serious, resolute tactical minor synth-brass theme (zero pop cheerfulness!)
const ASHEN_LEAD: ReadonlyArray<ReadonlyArray<number | null>> = [
  [60, null, null, null, 63, null, 62, null, 60, null, null, null, 55, null, null, null],
  [56, null, null, null, null, null, 60, null, 63, null, null, null, 62, null, null, null],
  [60, null, null, null, 56, null, null, null, 53, null, null, null, 56, null, 60, null],
  [59, null, null, null, null, null, 55, null, 59, null, null, null, null, null, null, null],
  [60, null, null, null, 67, null, null, null, 68, null, null, null, 67, null, 63, null],
  [67, null, null, null, 63, null, null, null, 58, null, null, null, 63, null, null, null],
  [68, null, null, null, 63, null, null, null, 60, null, null, null, 63, null, null, null],
  [62, null, null, null, 59, null, null, null, 55, null, null, null, null, null, null, null],
  // B-section: intense tactical push
  [68, null, null, null, 67, null, 63, null, 60, null, null, null, 68, null, null, null],
  [70, null, null, null, 68, null, 67, null, 65, null, null, null, 62, null, null, null],
  [72, null, null, null, null, null, 70, null, 67, null, 63, null, 60, null, null, null],
  [67, null, null, null, 62, null, null, null, 58, null, null, null, 62, null, null, null],
  [65, null, null, null, 60, null, null, null, 56, null, null, null, 60, null, 65, null],
  [67, null, null, null, 63, null, null, null, 60, null, null, null, 63, null, null, null],
  [63, null, null, null, 60, null, null, null, 56, null, null, null, 60, null, null, null],
  [62, null, null, null, null, null, 59, null, 55, null, null, null, null, null, null, null],
];

function scheduleAshenWarDrumsStep(
  sc: SynthContext,
  scene: AudioScene,
  bar: number,
  beatStep: number,
  time: number,
  stepDur: number
): void {
  const dest = sc.bgmBus;
  const isLobby = scene === 'lobby';
  const isOC = scene === 'overclock';
  const transpose = isOC ? 2 : 0; // Lift +2 semitones to D Minor in Overclock

  const root = ASHEN_ROOTS[bar] + transpose;
  const arp = ASHEN_ARPS[bar];

  // Heavy Cinematic War-Drums (deep, grounded, tactical)
  if (isLobby) {
    if (beatStep === 0) {
      playWarTimpani(sc, dest, root + 12, time, 0.14, 0.45);
    }
    if (beatStep === 8 && bar % 2 === 1) {
      playKick(sc, dest, time, 0.1, 95, 38, 0.22);
    }
  } else {
    if (beatStep === 0 || beatStep === 6 || beatStep === 10 || (isOC && beatStep === 14)) {
      playKick(sc, dest, time, beatStep === 0 ? 0.26 : 0.19, 118, 36, 0.2);
    }
    if (beatStep === 4 || beatStep === 12) {
      playNoise(sc, dest, time, 0.1, 0.115, 'bandpass', 1500, 720, 1.15, 0.2);
      playWarTimpani(sc, dest, root + 12, time, 0.13, 0.26);
    }
    if (beatStep % 2 === 0) {
      playNoise(sc, dest, time, 0.028, beatStep % 4 === 2 ? 0.04 : 0.02, 'highpass', 5800, 5200, 1.1, 0.05);
    }
  }

  // Deep Dark Analog Sub-Bass Pulse (filtered sawtooth, warm low cutoff)
  if (beatStep % 2 === 0) {
    const note = root + 12 + (beatStep === 14 ? 7 : 0);
    playSynthVoice(sc, dest, note, time, stepDur * 1.6, isLobby ? 0.1 : 0.14, {
      wave: 'sawtooth',
      cutoffMult: isLobby ? 1.8 : 2.5,
      detune: 4,
      pluck: true,
      reverb: 0.12,
    });
  }

  // Hypnotic Dark Filtered Minor Arpeggio (restrained, moody, never chirpy!)
  if (isLobby ? beatStep % 4 === 0 || beatStep % 4 === 2 : beatStep % 2 === 0) {
    const arpNote = arp[(beatStep / 2) % arp.length] + transpose;
    playHarpPluck(sc, dest, arpNote, time, stepDur * 2.4, isLobby ? 0.055 : 0.052, 0.34);
  }

  // Dark Warm String Pad on Bar Starts
  if (beatStep === 0) {
    playWarmStrings(sc, dest, arp[0] + transpose, time, stepDur * 15, 0.068, 0.4);
    playWarmStrings(sc, dest, arp[2] + transpose, time, stepDur * 15, 0.058, 0.42);
  }

  // Serious Tactical French-Horn / Dark Synth Lead
  const mel = ASHEN_LEAD[bar][beatStep];
  if (mel !== null) {
    if (isLobby) {
      if (bar % 2 === 0 || beatStep === 0) {
        playFrenchHorn(sc, dest, mel + transpose, time, stepDur * 4.5, 0.082, 0.78, 0.44);
      }
    } else {
      playFrenchHorn(sc, dest, mel + transpose, time, stepDur * 3.8, isOC ? 0.145 : 0.132, isOC ? 1.18 : 0.98, 0.38);
      if (bar >= 8 || isOC) {
        playSynthVoice(sc, dest, mel + transpose + 12, time, stepDur * 2.4, 0.048, {
          wave: 'triangle',
          cutoffMult: 3.0,
          reverb: 0.36,
        });
      }
    }
  }
}
