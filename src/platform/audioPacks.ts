import type { AudioTheme } from '../types/game';
import {
  playAnvil,
  playBrass,
  playChime,
  playKick,
  playMutedTrumpet,
  playNoise,
  playRhodes,
  playSynthVoice,
  playUprightBass,
  type SynthContext,
} from './audioSynth';

export type AudioScene = 'lobby' | 'battle' | 'overclock';

export interface ThemeGrooveTiming {
  bpm: number;
  swing: number; // 0 = straight 16ths, 0.08..0.18 = jazzy swing on odd 8ths
}

export function getThemeTiming(theme: AudioTheme, scene: AudioScene): ThemeGrooveTiming {
  if (theme === 'foundry') {
    return {
      bpm: scene === 'lobby' ? 84 : scene === 'battle' ? 106 : 120,
      swing: 0,
    };
  }
  if (theme === 'jazz') {
    return {
      bpm: scene === 'lobby' ? 92 : scene === 'battle' ? 112 : 126,
      swing: scene === 'overclock' ? 0.1 : 0.14,
    };
  }
  // 'synth'
  return {
    bpm: scene === 'lobby' ? 106 : scene === 'battle' ? 124 : 136,
    swing: 0,
  };
}

/**
 * Schedules a single 16th-note step (`step` in 0..127 = 8 full bars!)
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
  const s = ((step % 128) + 128) % 128;
  const bar = Math.floor(s / 16); // 0..7
  const beatStep = s % 16; // 0..15

  if (theme === 'foundry') {
    scheduleFoundryStep(sc, scene, bar, beatStep, time, stepDur);
  } else if (theme === 'jazz') {
    scheduleJazzStep(sc, scene, bar, beatStep, time, stepDur);
  } else {
    scheduleSynthStep(sc, scene, bar, beatStep, time, stepDur);
  }
}

// ============================================================================
// PACK 1: DIESELPUNK FOUNDRY SYMPHONY (D Minor / Phrygian)
// 8-bar progression: Dm | Bb | C | A7 | Dm | Gm | Bb | A7
// ============================================================================
const FOUNDRY_ROOTS = [38, 34, 36, 33, 38, 43, 34, 33]; // D2, Bb1, C2, A1, D2, G2, Bb1, A1
const FOUNDRY_CHORDS: readonly number[][] = [
  [50, 53, 57], // Dm
  [46, 50, 53], // Bb
  [48, 52, 55], // C
  [45, 49, 55], // A7
  [50, 53, 57], // Dm
  [43, 50, 55], // Gm
  [46, 50, 53], // Bb
  [45, 49, 52], // A
];

// 8 bars x 16 steps heroic dieselpunk brass melody (null = rest)
const FOUNDRY_MELODY: ReadonlyArray<ReadonlyArray<number | null>> = [
  [62, null, null, null, null, null, 65, null, 69, null, null, null, 67, null, 65, null],
  [62, null, null, null, 58, null, null, null, 62, null, null, null, null, null, null, null],
  [60, null, null, null, null, null, 64, null, 67, null, null, null, 65, null, 64, null],
  [61, null, null, null, null, null, 57, null, 61, null, 64, null, null, null, null, null],
  [62, null, null, null, 69, null, null, null, 70, null, null, null, 69, null, 65, null],
  [67, null, null, null, null, null, 62, null, 67, null, 69, null, 70, null, null, null],
  [69, null, null, null, 65, null, null, null, 62, null, null, null, 65, null, null, null],
  [64, null, null, null, 61, null, null, null, 57, null, null, null, null, null, null, null],
];

const FOUNDRY_LOBBY_MOTIF: ReadonlyArray<ReadonlyArray<number | null>> = [
  [62, null, null, null, null, null, null, null, 65, null, null, null, null, null, null, null],
  [58, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
  [60, null, null, null, null, null, null, null, 64, null, null, null, null, null, null, null],
  [61, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
  [62, null, null, null, null, null, null, null, 69, null, null, null, null, null, null, null],
  [67, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
  [65, null, null, null, null, null, null, null, 62, null, null, null, null, null, null, null],
  [61, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
];

function scheduleFoundryStep(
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

  if (scene === 'lobby') {
    // Warm atmospheric harbor horns + distant foundry heartbeat + soft steam breath
    if (beatStep === 0) {
      playBrass(sc, dest, root, time, stepDur * 14, 0.14, 0.55, 0.38);
      for (const n of chord) {
        playBrass(sc, dest, n, time, stepDur * 14, 0.072, 0.58, 0.4);
      }
    }
    if (beatStep === 0 || beatStep === 8) {
      playKick(sc, dest, time, 0.11, 86, 36, 0.24);
    }
    if (beatStep === 12 && bar % 2 === 1) {
      playAnvil(sc, dest, time, 0.042, 460);
    }
    if (beatStep === 14 && bar % 2 === 0) {
      playNoise(sc, dest, time, stepDur * 3.5, 0.032, 'bandpass', 1100, 480, 1.8, 0.25);
    }
    const motif = FOUNDRY_LOBBY_MOTIF[bar][beatStep];
    if (motif !== null) {
      playChime(sc, dest, motif + 12, time, stepDur * 6.5, 0.065, 0.42);
    }
    return;
  }

  // Battle & Overclock: Marching military war drums, anvil percussion, bold brass lead
  const isOC = scene === 'overclock';

  // Marching Kick
  if (beatStep === 0 || beatStep === 6 || beatStep === 8 || (isOC && beatStep === 14)) {
    playKick(sc, dest, time, beatStep === 0 ? 0.26 : 0.19, 125, 38, 0.17);
  }
  // Snare & Military Roll
  if (beatStep === 4 || beatStep === 12 || (isOC && (beatStep === 10 || beatStep === 15))) {
    playNoise(sc, dest, time, 0.095, 0.12, 'bandpass', 1750, 900, 1.2, 0.16);
  } else if (beatStep === 14 && bar % 2 === 1) {
    playNoise(sc, dest, time, 0.055, 0.075, 'bandpass', 1900, 1100, 1.4, 0.12);
  }
  // Foundry Anvil strikes on heroic accents
  if (beatStep === 4 || (isOC && beatStep === 12)) {
    playAnvil(sc, dest, time, isOC ? 0.08 : 0.06, bar % 2 === 0 ? 520 : 587);
  }
  // Steam hi-hat pulse
  if (beatStep % 2 === 0) {
    playNoise(sc, dest, time, 0.035, beatStep % 4 === 2 ? 0.045 : 0.025, 'highpass', 6200, 6200, 1, 0.04);
  }

  // Driving Low Brass Bassline (8th note chug)
  if (beatStep % 2 === 0) {
    const bassNote = beatStep === 14 ? root + 7 : beatStep % 4 === 2 ? root + 12 : root;
    playBrass(sc, dest, bassNote, time, stepDur * 1.6, 0.135, 0.72, 0.14);
  }

  // Mid Brass Pad on bar starts
  if (beatStep === 0 || beatStep === 8) {
    for (const n of chord) {
      playBrass(sc, dest, n, time, stepDur * 6.5, 0.06, 0.78, 0.3);
    }
  }

  // Heroic Brass Lead Melody
  const mel = FOUNDRY_MELODY[bar][beatStep];
  if (mel !== null) {
    playBrass(sc, dest, mel, time, stepDur * 3.4, 0.135, isOC ? 1.25 : 1.05, 0.34);
    if (isOC) {
      playBrass(sc, dest, mel + 12, time, stepDur * 2.4, 0.06, 1.15, 0.36);
    }
  }
}

// ============================================================================
// PACK 2: STEAM NOIR & BRASS JAZZ (G Minor Swing)
// 8-bar noir turnaround: Gm7 | Cm7 | F7 | BbMaj7 | EbMaj7 | Am7b5 | D7 | Gm7
// ============================================================================
const JAZZ_CHORDS: readonly number[][] = [
  [55, 58, 62, 65], // Gm7
  [48, 55, 58, 63], // Cm7
  [53, 57, 60, 63], // F7
  [50, 53, 57, 58], // BbMaj7
  [51, 55, 58, 62], // EbMaj7
  [51, 55, 57, 60], // Am7b5
  [50, 54, 57, 60], // D7
  [55, 58, 62, 65], // Gm7
];

// 4-beat walking bass per bar (quarters at beatStep 0, 4, 8, 12)
const JAZZ_WALKING_BASS: ReadonlyArray<readonly [number, number, number, number]> = [
  [43, 46, 48, 49], // G2 Bb2 C3 Db3
  [48, 51, 53, 52], // C3 Eb3 F3 E3
  [41, 45, 48, 47], // F2 A2 C3 B2
  [46, 50, 53, 50], // Bb2 D3 F3 D3
  [39, 43, 46, 45], // Eb2 G2 Bb2 A2
  [45, 48, 51, 50], // A2 C3 Eb3 D3
  [38, 42, 45, 44], // D2 F#2 A2 Ab2
  [43, 46, 50, 45], // G2 Bb2 D3 A2
];

// Cool espionage muted-trumpet melody (8 bars x 16 steps)
const JAZZ_TRUMPET: ReadonlyArray<ReadonlyArray<number | null>> = [
  [null, null, 70, null, 74, null, null, null, 72, null, 70, null, 67, null, null, null],
  [null, null, 72, null, 75, null, null, null, 74, null, null, null, 72, null, 70, null],
  [69, null, null, null, 72, null, 74, null, 72, null, null, null, 69, null, null, null],
  [70, null, null, null, null, null, 74, null, 70, null, null, null, null, null, null, null],
  [null, null, 74, null, 77, null, null, null, 75, null, 74, null, 70, null, null, null],
  [72, null, null, null, 75, null, 72, null, 69, null, null, null, null, null, null, null],
  [74, null, 73, null, 72, null, 69, null, 66, null, null, null, 69, null, null, null],
  [67, null, null, null, null, null, 70, null, 67, null, null, null, null, null, null, null],
];

function scheduleJazzStep(
  sc: SynthContext,
  scene: AudioScene,
  bar: number,
  beatStep: number,
  time: number,
  stepDur: number
): void {
  const dest = sc.bgmBus;
  const chord = JAZZ_CHORDS[bar];
  const bassLine = JAZZ_WALKING_BASS[bar];
  const isLobby = scene === 'lobby';
  const isOC = scene === 'overclock';

  // Walking Upright Bass on every quarter note (0, 4, 8, 12) + occasional ghost pickup
  if (beatStep % 4 === 0) {
    const note = bassLine[beatStep / 4];
    playUprightBass(sc, dest, note, time, stepDur * 3.5, isLobby ? 0.18 : 0.22);
  } else if (isOC && beatStep === 14) {
    playUprightBass(sc, dest, bassLine[3] + 1, time, stepDur * 1.4, 0.13);
  }

  // Rhodes Electric Piano comping (warm syncopated jazz voicings)
  const compSteps = isLobby ? [0, 10] : isOC ? [0, 6, 10, 14] : [0, 6, 12];
  if (compSteps.includes(beatStep)) {
    const dur = isLobby ? stepDur * 7.5 : stepDur * 3.8;
    const vol = isLobby ? 0.068 : 0.06;
    for (const n of chord) {
      playRhodes(sc, dest, n, time, dur, vol, 0.3);
    }
  }

  // Swung Jazz Ride Cymbal & Brush Snare
  if (beatStep === 0 || beatStep === 4 || beatStep === 6 || beatStep === 8 || beatStep === 12 || beatStep === 14) {
    const accent = beatStep === 4 || beatStep === 12;
    playNoise(
      sc,
      dest,
      time,
      accent ? 0.07 : 0.042,
      isLobby ? (accent ? 0.036 : 0.022) : accent ? 0.055 : 0.032,
      'highpass',
      5800,
      7400,
      1.2,
      0.08
    );
  }
  if (beatStep === 4 || beatStep === 12) {
    // Soft brush snare on 2 & 4
    playNoise(
      sc,
      dest,
      time,
      isLobby ? 0.085 : 0.065,
      isLobby ? 0.048 : 0.095,
      'bandpass',
      2100,
      1400,
      1.0,
      0.16
    );
  }
  if (!isLobby && (beatStep === 0 || beatStep === 10 || (isOC && beatStep === 6))) {
    playKick(sc, dest, time, 0.19, 118, 46, 0.14);
  }

  // Lobby: delicate vibraphone sparkles on alternating bars
  if (isLobby) {
    const mel = JAZZ_TRUMPET[bar][beatStep];
    if (mel !== null && (beatStep === 2 || beatStep === 8 || beatStep === 0)) {
      playChime(sc, dest, mel, time, stepDur * 5.2, 0.072, 0.4);
    }
    return;
  }

  // Battle & Overclock: Smoky Muted Trumpet Noir Lead
  const mel = JAZZ_TRUMPET[bar][beatStep];
  if (mel !== null) {
    playMutedTrumpet(sc, dest, mel, time, stepDur * 3.1, isOC ? 0.145 : 0.13, -0.35);
    if (isOC && beatStep % 4 === 0) {
      playChime(sc, dest, mel + 12, time, stepDur * 2.5, 0.055, 0.34);
    }
  }
}

// ============================================================================
// PACK 3: TACTICAL SYNTHWAVE / MODERN CHIPTUNE (A Minor, +2 semitones in Overclock!)
// 8-bar heroic tactics progression: Am | F | C | G | Am | F | Dm | E7
// ============================================================================
const SYNTH_ROOTS = [45, 41, 48, 43, 45, 41, 50, 40]; // A2, F2, C3, G2, A2, F2, D3, E2
const SYNTH_ARPS: readonly number[][] = [
  [57, 60, 64, 69], // Am
  [53, 57, 60, 65], // F
  [60, 64, 67, 72], // C
  [55, 59, 62, 67], // G
  [57, 60, 64, 69], // Am
  [53, 57, 60, 65], // F
  [50, 57, 62, 65], // Dm
  [52, 56, 59, 64], // E
];

// Catchy Advance-Wars-style tactical synth lead (8 bars x 16 steps)
const SYNTH_LEAD: ReadonlyArray<ReadonlyArray<number | null>> = [
  [69, null, 72, null, 76, null, 72, null, 79, null, null, null, 76, null, 74, null],
  [72, null, null, null, 69, null, 72, null, 76, null, null, null, null, null, null, null],
  [76, null, 79, null, 81, null, 79, null, 76, null, 72, null, 74, null, null, null],
  [74, null, null, null, 71, null, 74, null, 79, null, null, null, 76, null, null, null],
  [69, null, 72, null, 76, null, 79, null, 81, null, null, null, 79, null, 76, null],
  [77, null, null, null, 76, null, 72, null, 69, null, null, null, 72, null, null, null],
  [74, null, 77, null, 81, null, 77, null, 74, null, null, null, 72, null, null, null],
  [76, null, null, null, 71, null, 74, null, 76, null, null, null, null, null, null, null],
];

function scheduleSynthStep(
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
  const transpose = isOC ? 2 : 0; // Key lift (+2 semitones to B Minor) in Overclock!

  const root = SYNTH_ROOTS[bar] + transpose;
  const arp = SYNTH_ARPS[bar];

  // Punchy Synthwave Drums
  if (isLobby) {
    if (beatStep === 0 || beatStep === 8) {
      playKick(sc, dest, time, 0.15, 128, 44, 0.14);
    }
    if (beatStep === 4 || beatStep === 12) {
      playNoise(sc, dest, time, 0.05, 0.048, 'bandpass', 2200, 1200, 1.3, 0.14);
    }
  } else {
    if (beatStep === 0 || beatStep === 6 || beatStep === 8 || (isOC && beatStep === 14)) {
      playKick(sc, dest, time, 0.25, 142, 42, 0.15);
    }
    if (beatStep === 4 || beatStep === 12) {
      playNoise(sc, dest, time, 0.09, 0.125, 'bandpass', 2100, 950, 1.1, 0.18);
    }
    if (beatStep % 2 === 0) {
      playNoise(
        sc,
        dest,
        time,
        0.032,
        beatStep % 4 === 2 ? 0.05 : 0.025,
        'highpass',
        7200,
        7200,
        1,
        0.05
      );
    }
  }

  // Bouncy Synth Bassline
  if (beatStep % 2 === 0) {
    const oct = beatStep % 4 === 2 ? 12 : 0;
    playSynthVoice(sc, dest, root - 12 + oct, time, stepDur * 1.4, isLobby ? 0.11 : 0.15, {
      wave: 'sawtooth',
      cutoffMult: isLobby ? 2.4 : 3.4,
      pluck: true,
      reverb: 0.08,
    });
  }

  // Crisp Arpeggio Chord Pulse
  if (isLobby ? beatStep % 4 === 0 || beatStep % 4 === 2 : beatStep % 2 === 0) {
    const arpNote = arp[(beatStep / 2) % arp.length] + transpose;
    playSynthVoice(sc, dest, arpNote, time, stepDur * 1.3, isLobby ? 0.055 : 0.062, {
      wave: 'triangle',
      cutoffMult: 4.0,
      pluck: true,
      reverb: 0.26,
    });
  }

  // Warm Pad on Bar Start
  if (beatStep === 0) {
    playRhodes(sc, dest, arp[0] + transpose, time, stepDur * 12, 0.05, 0.34);
    playRhodes(sc, dest, arp[2] + transpose, time, stepDur * 12, 0.045, 0.34);
  }

  // Heroic Tactics Lead Melody
  const mel = SYNTH_LEAD[bar][beatStep];
  if (mel !== null) {
    if (isLobby) {
      // Soft sparkling bell-synth motif in lobby
      if (beatStep % 4 === 0 || beatStep === 6) {
        playSynthVoice(sc, dest, mel + transpose, time, stepDur * 2.4, 0.075, {
          wave: 'triangle',
          cutoffMult: 3.6,
          pluck: true,
          reverb: 0.34,
        });
      }
    } else {
      playSynthVoice(sc, dest, mel + transpose, time, stepDur * 2.1, isOC ? 0.125 : 0.115, {
        wave: 'square',
        cutoffMult: isOC ? 5.2 : 4.2,
        detune: 6,
        reverb: 0.3,
      });
      if (isOC && beatStep % 4 === 0) {
        playChime(sc, dest, mel + transpose + 12, time, stepDur * 2.2, 0.05, 0.32);
      }
    }
  }
}
