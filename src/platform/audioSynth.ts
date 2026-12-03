import type { AudioTheme } from '../types/game';
import type { SoundEffect } from './audio';

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createNoiseBuffer(ctx: AudioContext, seconds = 1.5): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export interface SynthContext {
  ctx: AudioContext;
  bgmBus: GainNode;
  sfxBus: GainNode;
  reverbSend: GainNode;
  noiseBuffer: AudioBuffer | null;
  trackVoice: (node: AudioScheduledSourceNode, cleanupNodes: AudioNode[]) => void;
}

function safeStartStop(
  node: AudioScheduledSourceNode,
  start: number,
  stop: number,
  onFail?: () => void
): void {
  try {
    node.start(start);
    node.stop(Math.max(start + 0.01, stop));
  } catch {
    onFail?.();
  }
}

/** Warm dual-detuned filtered brass / French horn voice */
export function playBrass(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  bright = 1.0,
  sendReverb = 0.28
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc1.type = 'sawtooth';
  osc2.type = 'sawtooth';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);
  osc1.detune.setValueAtTime(-6, time);
  osc2.detune.setValueAtTime(6, time);

  filter.type = 'lowpass';
  filter.Q.setValueAtTime(1.6, time);
  const peakCut = Math.min(4800, Math.max(380, freq * 3.8 * bright));
  const susCut = Math.min(2600, Math.max(260, freq * 1.9 * bright));
  filter.frequency.setValueAtTime(Math.max(180, freq * 0.9), time);
  filter.frequency.exponentialRampToValueAtTime(peakCut, time + Math.min(0.08, dur * 0.35));
  filter.frequency.exponentialRampToValueAtTime(susCut, time + dur);

  const attack = Math.min(0.055, dur * 0.25);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + attack);
  env.gain.setValueAtTime(Math.max(0.0002, vol * 0.82), time + Math.max(attack + 0.01, dur * 0.72));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.09);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(env);
  env.connect(dest);

  let revGain: GainNode | null = null;
  if (sendReverb > 0) {
    revGain = ctx.createGain();
    revGain.gain.setValueAtTime(sendReverb, time);
    env.connect(revGain);
    revGain.connect(sc.reverbSend);
  }

  const nodes: AudioNode[] = revGain ? [osc1, osc2, filter, env, revGain] : [osc1, osc2, filter, env];
  sc.trackVoice(osc1, nodes);
  safeStartStop(osc1, time, time + dur + 0.12);
  safeStartStop(osc2, time, time + dur + 0.12);
}

/** Velvety symphonic strings / cello ensemble pad (warm lowpass, zero harsh buzz) */
export function playWarmStrings(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  sendReverb = 0.42
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const lpf = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);
  osc1.detune.setValueAtTime(-7, time);
  osc2.detune.setValueAtTime(7, time);

  lpf.type = 'lowpass';
  lpf.Q.setValueAtTime(0.85, time);
  const cut = Math.min(1450, Math.max(320, freq * 2.6));
  lpf.frequency.setValueAtTime(Math.max(220, cut * 0.65), time);
  lpf.frequency.linearRampToValueAtTime(cut, time + Math.min(0.28, dur * 0.4));
  lpf.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.6), time + dur + 0.12);

  const atk = Math.min(0.24, dur * 0.32);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + atk);
  env.gain.setValueAtTime(Math.max(0.0002, vol * 0.86), time + Math.max(atk + 0.02, dur * 0.78));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.22);

  osc1.connect(lpf);
  osc2.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  let revGain: GainNode | null = null;
  if (sendReverb > 0) {
    revGain = ctx.createGain();
    revGain.gain.setValueAtTime(sendReverb, time);
    env.connect(revGain);
    revGain.connect(sc.reverbSend);
  }

  const nodes: AudioNode[] = revGain ? [osc1, osc2, lpf, env, revGain] : [osc1, osc2, lpf, env];
  sc.trackVoice(osc1, nodes);
  safeStartStop(osc1, time, time + dur + 0.26);
  safeStartStop(osc2, time, time + dur + 0.26);
}

/** Expressive heroic French Horn melody voice with warm orchestral swell */
export function playFrenchHorn(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  bright = 1.0,
  sendReverb = 0.4
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const oscMain = ctx.createOscillator();
  const oscBody = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  const lpf = ctx.createBiquadFilter();
  const env = ctx.createGain();

  oscMain.type = 'sawtooth';
  oscBody.type = 'sine';
  oscMain.frequency.setValueAtTime(freq, time);
  oscBody.frequency.setValueAtTime(freq, time);
  oscMain.detune.setValueAtTime(3, time);
  bodyGain.gain.setValueAtTime(0.55, time);

  lpf.type = 'lowpass';
  lpf.Q.setValueAtTime(1.15, time);
  const swellCut = Math.min(2200, Math.max(460, freq * 3.1 * bright));
  const susCut = Math.min(1350, Math.max(320, freq * 1.75 * bright));
  lpf.frequency.setValueAtTime(Math.max(240, freq * 1.1), time);
  lpf.frequency.exponentialRampToValueAtTime(swellCut, time + Math.min(0.11, dur * 0.35));
  lpf.frequency.exponentialRampToValueAtTime(susCut, time + dur);

  const atk = Math.min(0.075, dur * 0.28);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + atk);
  env.gain.setValueAtTime(Math.max(0.0002, vol * 0.84), time + Math.max(atk + 0.01, dur * 0.76));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.16);

  oscMain.connect(lpf);
  oscBody.connect(bodyGain);
  bodyGain.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  let revGain: GainNode | null = null;
  if (sendReverb > 0) {
    revGain = ctx.createGain();
    revGain.gain.setValueAtTime(sendReverb, time);
    env.connect(revGain);
    revGain.connect(sc.reverbSend);
  }

  const nodes: AudioNode[] = revGain
    ? [oscMain, oscBody, bodyGain, lpf, env, revGain]
    : [oscMain, oscBody, bodyGain, lpf, env];
  sc.trackVoice(oscMain, nodes);
  safeStartStop(oscMain, time, time + dur + 0.19);
  safeStartStop(oscBody, time, time + dur + 0.19);
}

/** Atmospheric dark orchestral harp / muted piano pluck */
export function playHarpPluck(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  sendReverb = 0.44
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const fund = ctx.createOscillator();
  const harm = ctx.createOscillator();
  const harmGain = ctx.createGain();
  const lpf = ctx.createBiquadFilter();
  const env = ctx.createGain();

  fund.type = 'triangle';
  fund.frequency.setValueAtTime(freq, time);
  harm.type = 'sine';
  harm.frequency.setValueAtTime(freq * 2, time);
  harmGain.gain.setValueAtTime(0.28, time);
  harmGain.gain.exponentialRampToValueAtTime(0.01, time + Math.min(0.18, dur * 0.5));

  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(Math.min(3000, freq * 5), time);
  lpf.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), time + dur);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);

  fund.connect(lpf);
  harm.connect(harmGain);
  harmGain.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  let revGain: GainNode | null = null;
  if (sendReverb > 0) {
    revGain = ctx.createGain();
    revGain.gain.setValueAtTime(sendReverb, time);
    env.connect(revGain);
    revGain.connect(sc.reverbSend);
  }

  const nodes: AudioNode[] = revGain
    ? [fund, harm, harmGain, lpf, env, revGain]
    : [fund, harm, harmGain, lpf, env];
  sc.trackVoice(fund, nodes);
  safeStartStop(fund, time, time + dur + 0.12);
  safeStartStop(harm, time, time + dur + 0.12);
}

/** Tuned orchestral war timpani / deep taiko drum */
export function playWarTimpani(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  vol: number,
  dur = 0.42
): void {
  const { ctx } = sc;
  const targetHz = Math.max(44, Math.min(130, midiToHz(midi)));
  const osc = ctx.createOscillator();
  const over = ctx.createOscillator();
  const overGain = ctx.createGain();
  const lpf = ctx.createBiquadFilter();
  const env = ctx.createGain();
  const revGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(targetHz * 1.55, time);
  osc.frequency.exponentialRampToValueAtTime(targetHz, time + 0.048);

  over.type = 'triangle';
  over.frequency.setValueAtTime(targetHz * 1.5, time);
  overGain.gain.setValueAtTime(0.24, time);
  overGain.gain.exponentialRampToValueAtTime(0.005, time + 0.12);

  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(340, time);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  revGain.gain.setValueAtTime(0.28, time);

  osc.connect(lpf);
  over.connect(overGain);
  overGain.connect(lpf);
  lpf.connect(env);
  env.connect(dest);
  env.connect(revGain);
  revGain.connect(sc.reverbSend);

  sc.trackVoice(osc, [osc, over, overGain, lpf, env, revGain]);
  safeStartStop(osc, time, time + dur + 0.04);
  safeStartStop(over, time, time + dur + 0.04);
}

/** Silky Rhodes / bell electric piano chord voice */
export function playRhodes(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  sendReverb = 0.26
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const body = ctx.createOscillator();
  const tine = ctx.createOscillator();
  const tineGain = ctx.createGain();
  const env = ctx.createGain();
  const lpf = ctx.createBiquadFilter();

  body.type = 'sine';
  body.frequency.setValueAtTime(freq, time);

  tine.type = 'triangle';
  tine.frequency.setValueAtTime(freq * 2, time);
  tineGain.gain.setValueAtTime(0.24, time);
  tineGain.gain.exponentialRampToValueAtTime(0.015, time + Math.min(0.22, dur * 0.6));

  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(2400, time);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.014);
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.42), time + dur * 0.55);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.16);

  body.connect(lpf);
  tine.connect(tineGain);
  tineGain.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  let revGain: GainNode | null = null;
  if (sendReverb > 0) {
    revGain = ctx.createGain();
    revGain.gain.setValueAtTime(sendReverb, time);
    env.connect(revGain);
    revGain.connect(sc.reverbSend);
  }

  const nodes: AudioNode[] = revGain
    ? [body, tine, tineGain, lpf, env, revGain]
    : [body, tine, tineGain, lpf, env];
  sc.trackVoice(body, nodes);
  safeStartStop(body, time, time + dur + 0.18);
  safeStartStop(tine, time, time + dur + 0.18);
}

/** Smoky muted jazz trumpet with subtle pitch grace attack */
export function playMutedTrumpet(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  slideSemitones = -0.35
): void {
  const { ctx } = sc;
  const targetHz = midiToHz(midi);
  const startHz = midiToHz(midi + slideSemitones);

  const osc = ctx.createOscillator();
  const oscSub = ctx.createOscillator();
  const bpf = ctx.createBiquadFilter();
  const env = ctx.createGain();
  const revGain = ctx.createGain();

  osc.type = 'sawtooth';
  oscSub.type = 'triangle';
  osc.frequency.setValueAtTime(startHz, time);
  osc.frequency.exponentialRampToValueAtTime(targetHz, time + 0.045);
  oscSub.frequency.setValueAtTime(startHz, time);
  oscSub.frequency.exponentialRampToValueAtTime(targetHz, time + 0.045);

  bpf.type = 'bandpass';
  bpf.frequency.setValueAtTime(Math.min(2400, Math.max(850, targetHz * 2.1)), time);
  bpf.Q.setValueAtTime(2.4, time);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.032);
  env.gain.setValueAtTime(Math.max(0.0002, vol * 0.85), time + Math.max(0.04, dur * 0.75));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);

  revGain.gain.setValueAtTime(0.32, time);

  osc.connect(bpf);
  oscSub.connect(bpf);
  bpf.connect(env);
  env.connect(dest);
  env.connect(revGain);
  revGain.connect(sc.reverbSend);

  sc.trackVoice(osc, [osc, oscSub, bpf, env, revGain]);
  safeStartStop(osc, time, time + dur + 0.1);
  safeStartStop(oscSub, time, time + dur + 0.1);
}

/** Warm acoustic upright walking bass / woody sub pluck */
export function playUprightBass(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const osc = ctx.createOscillator();
  const body = ctx.createOscillator();
  const lpf = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc.type = 'triangle';
  body.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  body.frequency.setValueAtTime(freq, time);

  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(Math.min(900, freq * 5.2), time);
  lpf.frequency.exponentialRampToValueAtTime(Math.max(160, freq * 2.0), time + Math.min(0.14, dur));

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.06);

  osc.connect(lpf);
  body.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  sc.trackVoice(osc, [osc, body, lpf, env]);
  safeStartStop(osc, time, time + dur + 0.08);
  safeStartStop(body, time, time + dur + 0.08);
}

/** Crisp modern tactical synth lead / pluck arpeggio */
export function playSynthVoice(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  opts?: {
    wave?: OscillatorType;
    cutoffMult?: number;
    detune?: number;
    reverb?: number;
    pluck?: boolean;
  }
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const wave = opts?.wave ?? 'square';
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const lpf = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc1.type = wave;
  osc2.type = wave === 'square' ? 'sawtooth' : 'triangle';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);
  const det = opts?.detune ?? 5;
  osc1.detune.setValueAtTime(-det, time);
  osc2.detune.setValueAtTime(det, time);

  lpf.type = 'lowpass';
  lpf.Q.setValueAtTime(opts?.pluck ? 2.4 : 1.3, time);
  const peak = Math.min(6200, Math.max(550, freq * (opts?.cutoffMult ?? 4.2)));
  const floor = Math.min(2200, Math.max(300, freq * 1.4));
  lpf.frequency.setValueAtTime(peak, time);
  lpf.frequency.exponentialRampToValueAtTime(floor, time + (opts?.pluck ? Math.min(0.14, dur) : dur));

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.01);
  if (opts?.pluck) {
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.05);
  } else {
    env.gain.setValueAtTime(Math.max(0.0002, vol * 0.72), time + Math.max(0.02, dur * 0.72));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);
  }

  osc1.connect(lpf);
  osc2.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  const reverbAmt = opts?.reverb ?? 0.24;
  let revGain: GainNode | null = null;
  if (reverbAmt > 0) {
    revGain = ctx.createGain();
    revGain.gain.setValueAtTime(reverbAmt, time);
    env.connect(revGain);
    revGain.connect(sc.reverbSend);
  }

  const nodes: AudioNode[] = revGain ? [osc1, osc2, lpf, env, revGain] : [osc1, osc2, lpf, env];
  sc.trackVoice(osc1, nodes);
  safeStartStop(osc1, time, time + dur + 0.1);
  safeStartStop(osc2, time, time + dur + 0.1);
}

/** Sparkling vibraphone / bell chime */
export function playChime(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number,
  reverb = 0.34
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const fund = ctx.createOscillator();
  const over = ctx.createOscillator();
  const overGain = ctx.createGain();
  const env = ctx.createGain();
  const revGain = ctx.createGain();

  fund.type = 'sine';
  fund.frequency.setValueAtTime(freq, time);
  over.type = 'sine';
  over.frequency.setValueAtTime(freq * 4, time);
  overGain.gain.setValueAtTime(0.16, time);
  overGain.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.12, dur * 0.4));

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  revGain.gain.setValueAtTime(reverb, time);

  fund.connect(env);
  over.connect(overGain);
  overGain.connect(env);
  env.connect(dest);
  env.connect(revGain);
  revGain.connect(sc.reverbSend);

  sc.trackVoice(fund, [fund, over, overGain, env, revGain]);
  safeStartStop(fund, time, time + dur + 0.04);
  safeStartStop(over, time, time + dur + 0.04);
}

/** Punchy musical kick drum */
export function playKick(
  sc: SynthContext,
  dest: AudioNode,
  time: number,
  vol: number,
  pitchStart = 132,
  pitchEnd = 42,
  dur = 0.18
): void {
  const { ctx } = sc;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitchStart, time);
  osc.frequency.exponentialRampToValueAtTime(pitchEnd, time + 0.075);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc.connect(env);
  env.connect(dest);

  sc.trackVoice(osc, [osc, env]);
  safeStartStop(osc, time, time + dur + 0.02);
}

/** Filtered noise burst (snare, jazz brush, hi-hat, steam valve, explosion) */
export function playNoise(
  sc: SynthContext,
  dest: AudioNode,
  time: number,
  dur: number,
  vol: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd = freqStart,
  q = 1.0,
  reverb = 0.1
): void {
  const { ctx, noiseBuffer } = sc;
  if (!noiseBuffer) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  filter.type = filterType;
  filter.Q.setValueAtTime(q, time);
  filter.frequency.setValueAtTime(Math.max(40, freqStart), time);
  if (freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), time + dur);
  }

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + Math.min(0.008, dur * 0.2));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  src.connect(filter);
  filter.connect(env);
  env.connect(dest);

  let revGain: GainNode | null = null;
  if (reverb > 0) {
    revGain = ctx.createGain();
    revGain.gain.setValueAtTime(reverb, time);
    env.connect(revGain);
    revGain.connect(sc.reverbSend);
  }

  const nodes: AudioNode[] = revGain ? [src, filter, env, revGain] : [src, filter, env];
  sc.trackVoice(src, nodes);
  const offset = Math.random() * Math.max(0, noiseBuffer.duration - dur - 0.05);
  try {
    src.start(time, offset, dur + 0.02);
  } catch {
    // Ignore interrupted context
  }
}

/** Metallic dieselpunk anvil clang */
export function playAnvil(
  sc: SynthContext,
  dest: AudioNode,
  time: number,
  vol: number,
  baseHz = 540
): void {
  const { ctx } = sc;
  const ratios = [1, 2.31, 3.74];
  const env = ctx.createGain();
  const bpf = ctx.createBiquadFilter();
  const revGain = ctx.createGain();

  bpf.type = 'bandpass';
  bpf.frequency.setValueAtTime(baseHz * 2.1, time);
  bpf.Q.setValueAtTime(2.0, time);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

  revGain.gain.setValueAtTime(0.3, time);

  const oscs: OscillatorNode[] = [];
  for (let i = 0; i < ratios.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(baseHz * ratios[i], time);
    osc.connect(bpf);
    oscs.push(osc);
  }

  bpf.connect(env);
  env.connect(dest);
  env.connect(revGain);
  revGain.connect(sc.reverbSend);

  sc.trackVoice(oscs[0], [...oscs, bpf, env, revGain]);
  for (const osc of oscs) {
    safeStartStop(osc, time, time + 0.26);
  }
}

/** Clean warm analog sub-bass / contrabass anchor */
export function playDeepSub(
  sc: SynthContext,
  dest: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vol: number
): void {
  const { ctx } = sc;
  const freq = midiToHz(midi);
  const sub = ctx.createOscillator();
  const top = ctx.createOscillator();
  const topGain = ctx.createGain();
  const lpf = ctx.createBiquadFilter();
  const env = ctx.createGain();

  sub.type = 'sine';
  top.type = 'triangle';
  sub.frequency.setValueAtTime(freq, time);
  top.frequency.setValueAtTime(freq, time);
  topGain.gain.setValueAtTime(0.32, time);

  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(Math.max(170, freq * 3.1), time);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.018);
  env.gain.setValueAtTime(Math.max(0.0002, vol * 0.8), time + Math.max(0.03, dur * 0.7));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);

  sub.connect(lpf);
  top.connect(topGain);
  topGain.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  sc.trackVoice(sub, [sub, top, topGain, lpf, env]);
  safeStartStop(sub, time, time + dur + 0.1);
  safeStartStop(top, time, time + dur + 0.1);
}

/** Theme-specific high-craft Sound Effects (SFX) */
export function playThemedSfx(
  sc: SynthContext,
  theme: AudioTheme,
  effect: SoundEffect,
  comboIndex: number
): void {
  const now = sc.ctx.currentTime;
  const dest = sc.sfxBus;

  if (theme === 'foundry') {
    const dMinorPent = [62, 65, 67, 69, 72, 74, 77, 79]; // D4..G5
    switch (effect) {
      case 'click':
        playKick(sc, dest, now, 0.24, 180, 72, 0.045);
        playAnvil(sc, dest, now, 0.08, 920);
        break;
      case 'flip': {
        const note = dMinorPent[comboIndex % dMinorPent.length];
        playKick(sc, dest, now, 0.32, 160, 56, 0.09);
        playAnvil(sc, dest, now + 0.018, 0.16, midiToHz(note));
        playBrass(sc, dest, note - 12, now + 0.01, 0.11, 0.14, 1.1, 0.2);
        break;
      }
      case 'coin':
        playChime(sc, dest, 74, now, 0.16, 0.22, 0.25); // D5
        playChime(sc, dest, 81, now + 0.055, 0.24, 0.26, 0.3); // A5
        playAnvil(sc, dest, now, 0.06, 1180);
        break;
      case 'spawn':
        playNoise(sc, dest, now, 0.14, 0.14, 'bandpass', 1800, 750, 2.2, 0.12);
        playKick(sc, dest, now + 0.03, 0.26, 120, 48, 0.11);
        break;
      case 'hit':
        playKick(sc, dest, now, 0.24, 150, 54, 0.075);
        playNoise(sc, dest, now, 0.055, 0.14, 'bandpass', 900, 420, 1.4, 0.05);
        break;
      case 'boom':
        playKick(sc, dest, now, 0.45, 118, 32, 0.34);
        playNoise(sc, dest, now, 0.36, 0.28, 'lowpass', 950, 140, 1.1, 0.24);
        playAnvil(sc, dest, now + 0.02, 0.1, 310);
        break;
      case 'pod_slam':
        playKick(sc, dest, now, 0.5, 130, 34, 0.28);
        playNoise(sc, dest, now + 0.04, 0.28, 0.22, 'bandpass', 2200, 550, 1.8, 0.24);
        playBrass(sc, dest, 50, now + 0.06, 0.32, 0.24, 1.1, 0.3);
        playAnvil(sc, dest, now, 0.18, 440);
        break;
      case 'epic_reveal':
        playKick(sc, dest, now, 0.38, 125, 40, 0.22);
        playAnvil(sc, dest, now, 0.14, 660);
        [62, 65, 69, 74].forEach((m, i) => {
          playChime(sc, dest, m + 12, now + 0.04 + i * 0.055, 0.38, 0.18, 0.35);
        });
        playBrass(sc, dest, 62, now + 0.08, 0.48, 0.16, 1.15, 0.34);
        break;
      case 'legendary':
        playKick(sc, dest, now, 0.42, 115, 36, 0.26);
        playAnvil(sc, dest, now, 0.18, 587);
        [62, 66, 69, 74].forEach((m, i) => {
          playBrass(sc, dest, m, now + i * 0.055, 0.65, 0.19, 1.25, 0.4);
          playChime(sc, dest, m + 12, now + 0.12 + i * 0.055, 0.45, 0.15, 0.38);
        });
        break;
      case 'victory':
        [62, 69, 72, 74].forEach((m, i) => {
          const t = now + i * 0.11;
          playBrass(sc, dest, m, t, i === 3 ? 0.62 : 0.16, 0.22, 1.2, 0.36);
        });
        playBrass(sc, dest, 50, now + 0.33, 0.64, 0.22, 0.9, 0.32);
        playChime(sc, dest, 86, now + 0.35, 0.55, 0.16, 0.4);
        break;
      case 'defeat':
        [62, 60, 58, 57].forEach((m, i) => {
          playBrass(sc, dest, m, now + i * 0.17, i === 3 ? 0.65 : 0.2, 0.19, 0.72, 0.35);
        });
        break;
    }
    return;
  }

  if (theme === 'jazz') {
    const gMinorPent = [67, 70, 72, 74, 77, 79, 82, 84]; // G4..C6
    switch (effect) {
      case 'click':
        playNoise(sc, dest, now, 0.025, 0.14, 'bandpass', 2400, 1400, 2.8, 0.08);
        playChime(sc, dest, 79, now, 0.06, 0.12, 0.14);
        break;
      case 'flip': {
        const note = gMinorPent[comboIndex % gMinorPent.length];
        playNoise(sc, dest, now, 0.032, 0.13, 'bandpass', 1800, 950, 2.2, 0.1);
        playChime(sc, dest, note, now + 0.01, 0.19, 0.22, 0.28);
        playUprightBass(sc, dest, note - 24, now, 0.11, 0.18);
        break;
      }
      case 'coin':
        playChime(sc, dest, 79, now, 0.18, 0.22, 0.3); // G5
        playChime(sc, dest, 83, now + 0.05, 0.2, 0.22, 0.3); // B5
        playChime(sc, dest, 86, now + 0.1, 0.26, 0.24, 0.34); // D6
        break;
      case 'spawn':
        playUprightBass(sc, dest, 43, now, 0.14, 0.24);
        playMutedTrumpet(sc, dest, 67, now + 0.02, 0.11, 0.14, -1);
        break;
      case 'hit':
        playNoise(sc, dest, now, 0.045, 0.16, 'bandpass', 1500, 620, 2.0, 0.06);
        playKick(sc, dest, now, 0.18, 170, 68, 0.06);
        break;
      case 'boom':
        playKick(sc, dest, now, 0.38, 128, 38, 0.28);
        playNoise(sc, dest, now, 0.3, 0.22, 'lowpass', 1200, 220, 1.0, 0.26);
        break;
      case 'pod_slam':
        playKick(sc, dest, now, 0.42, 138, 42, 0.22);
        [67, 70, 74, 79].forEach((m, i) => {
          playChime(sc, dest, m, now + 0.05 + i * 0.045, 0.32, 0.18, 0.36);
        });
        break;
      case 'epic_reveal':
        playKick(sc, dest, now, 0.32, 140, 46, 0.18);
        [67, 70, 74, 79, 82].forEach((m, i) => {
          playChime(sc, dest, m, now + i * 0.05, 0.42, 0.18, 0.38);
        });
        playRhodes(sc, dest, 60, now + 0.06, 0.52, 0.16, 0.32);
        break;
      case 'legendary':
        // Lush GMaj9 jazz arpeggio + brass stab
        playRhodes(sc, dest, 55, now, 0.72, 0.2, 0.35);
        [67, 71, 74, 78, 81, 86].forEach((m, i) => {
          playChime(sc, dest, m, now + i * 0.055, 0.55, 0.2, 0.42);
        });
        playMutedTrumpet(sc, dest, 74, now + 0.16, 0.52, 0.18, -0.5);
        break;
      case 'victory':
        // Swing brass & vibraphone flourish
        [67, 70, 74].forEach((m) => playRhodes(sc, dest, m, now, 0.2, 0.16, 0.3));
        [69, 72, 76].forEach((m) => playRhodes(sc, dest, m, now + 0.12, 0.2, 0.16, 0.3));
        [71, 74, 79].forEach((m) => playRhodes(sc, dest, m, now + 0.24, 0.55, 0.18, 0.36));
        playMutedTrumpet(sc, dest, 79, now + 0.24, 0.52, 0.2, -1);
        playChime(sc, dest, 86, now + 0.3, 0.48, 0.18, 0.4);
        break;
      case 'defeat':
        [70, 69, 68, 67].forEach((m, i) => {
          playMutedTrumpet(sc, dest, m, now + i * 0.16, i === 3 ? 0.55 : 0.18, 0.18, 0.25);
        });
        playRhodes(sc, dest, 55, now + 0.48, 0.6, 0.15, 0.35);
        break;
    }
    return;
  }

  // 'synth' — Tactical Synthwave / Modern Chiptune (A Minor)
  const aMinorPent = [69, 72, 74, 76, 79, 81, 84, 86]; // A4..D6
  switch (effect) {
    case 'click':
      playSynthVoice(sc, dest, 81, now, 0.045, 0.18, { wave: 'triangle', pluck: true, reverb: 0.12 });
      break;
    case 'flip': {
      const note = aMinorPent[comboIndex % aMinorPent.length];
      playSynthVoice(sc, dest, note, now, 0.09, 0.22, {
        wave: 'square',
        cutoffMult: 4.5,
        pluck: true,
        reverb: 0.22,
      });
      playSynthVoice(sc, dest, note + 12, now + 0.032, 0.1, 0.14, {
        wave: 'triangle',
        pluck: true,
        reverb: 0.26,
      });
      break;
    }
    case 'coin':
      playSynthVoice(sc, dest, 88, now, 0.075, 0.2, { wave: 'triangle', pluck: true, reverb: 0.2 });
      playSynthVoice(sc, dest, 93, now + 0.055, 0.16, 0.22, {
        wave: 'triangle',
        pluck: true,
        reverb: 0.28,
      });
      break;
    case 'spawn':
      playSynthVoice(sc, dest, 69, now, 0.06, 0.16, { wave: 'sawtooth', pluck: true, reverb: 0.14 });
      playSynthVoice(sc, dest, 76, now + 0.045, 0.09, 0.16, {
        wave: 'triangle',
        pluck: true,
        reverb: 0.18,
      });
      break;
    case 'hit':
      playKick(sc, dest, now, 0.22, 190, 62, 0.065);
      playNoise(sc, dest, now, 0.04, 0.13, 'bandpass', 2400, 900, 1.8, 0.06);
      break;
    case 'boom':
      playKick(sc, dest, now, 0.44, 150, 34, 0.28);
      playNoise(sc, dest, now, 0.26, 0.24, 'lowpass', 1600, 190, 1.6, 0.22);
      break;
    case 'pod_slam':
      playKick(sc, dest, now, 0.46, 160, 36, 0.24);
      [69, 76, 81].forEach((m, i) => {
        playSynthVoice(sc, dest, m, now + 0.04 + i * 0.045, 0.16, 0.18, {
          wave: 'sawtooth',
          pluck: true,
          reverb: 0.28,
        });
      });
      break;
    case 'epic_reveal':
      [69, 72, 76, 81, 84].forEach((m, i) => {
        playSynthVoice(sc, dest, m, now + i * 0.05, 0.32, 0.18, {
          wave: 'triangle',
          cutoffMult: 4.8,
          pluck: true,
          reverb: 0.34,
        });
      });
      playKick(sc, dest, now, 0.36, 150, 42, 0.2);
      break;
    case 'legendary':
      [69, 73, 76, 81, 85, 88, 93].forEach((m, i) => {
        playSynthVoice(sc, dest, m, now + i * 0.048, 0.38, 0.18, {
          wave: 'square',
          cutoffMult: 5.2,
          pluck: true,
          reverb: 0.36,
        });
      });
      playBrass(sc, dest, 57, now + 0.1, 0.65, 0.16, 1.1, 0.35);
      break;
    case 'victory':
      [69, 72, 76, 81].forEach((m, i) => {
        playSynthVoice(sc, dest, m, now + i * 0.08, 0.14, 0.2, {
          wave: 'square',
          cutoffMult: 4.8,
          pluck: true,
          reverb: 0.3,
        });
      });
      playSynthVoice(sc, dest, 79, now + 0.34, 0.12, 0.2, { wave: 'square', pluck: true, reverb: 0.3 });
      playSynthVoice(sc, dest, 81, now + 0.46, 0.46, 0.24, { wave: 'sawtooth', reverb: 0.36 });
      break;
    case 'defeat':
      [76, 74, 72, 69].forEach((m, i) => {
        playSynthVoice(sc, dest, m, now + i * 0.14, i === 3 ? 0.5 : 0.16, 0.18, {
          wave: 'triangle',
          cutoffMult: 2.2,
          reverb: 0.32,
        });
      });
      break;
  }
}
