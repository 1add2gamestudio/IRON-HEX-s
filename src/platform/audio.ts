export type SoundEffect =
  | 'click'
  | 'coin'
  | 'flip'
  | 'spawn'
  | 'hit'
  | 'boom'
  | 'victory'
  | 'defeat'
  | 'pod_slam'
  | 'legendary';

const SFX_COOLDOWN_MS: Partial<Record<SoundEffect, number>> = {
  hit: 95,
  coin: 85,
  spawn: 115,
  boom: 95,
  flip: 55,
  click: 40,
};

const MAX_ACTIVE_VOICES = 10;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private sfxVolume = 0.6;
  private bgmVolume = 0.35;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private activeVoices = 0;
  private lastPlayedAt = new Map<SoundEffect, number>();
  private visibilityBound = false;

  private bindVisibilityHandler(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      const ctx = this.ctx;
      if (!ctx) return;
      try {
        if (document.hidden) {
          if (ctx.state === 'running') {
            void ctx.suspend().catch(() => {});
          }
        } else if (!this.muted && ctx.state !== 'running') {
          void ctx.resume().catch(() => {});
        }
      } catch {
        // Ignore iOS Safari AudioContext state transition errors
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindVisibilityHandler();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state !== 'running' && (typeof document === 'undefined' || !document.hidden)) {
      try {
        void this.ctx.resume().catch(() => {});
      } catch {
        // Ignore iOS interrupted AudioContext resume errors
      }
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    this.startBgmLoop();
  }

  public applySettings(opts: { sfxVolume: number; bgmVolume: number; muted: boolean }): void {
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, opts.bgmVolume));
    this.muted = opts.muted;
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
      } catch {
        // Ignore if AudioContext is closed
      }
    }
  }

  public startBgmLoop(): void {
    if (typeof window === 'undefined' || this.bgmTimer !== null) return;
    const bassPattern = [73.42, 73.42, 87.31, 65.41, 73.42, 58.27, 65.41, 55.0];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || this.bgmVolume <= 0.01) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const ctx = this.ctx;
      const master = this.masterGain;
      if (!ctx || !master || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const note = bassPattern[this.bgmStep % bassPattern.length];
      this.bgmStep++;

      this.tone(ctx, master, 'sawtooth', note, note * 0.99, now, 0.52, 0.065 * this.bgmVolume);
      if (this.bgmStep % 2 === 0) {
        this.tone(ctx, master, 'triangle', note * 2, note * 1.98, now + 0.02, 0.3, 0.04 * this.bgmVolume);
      }
    }, 620);
  }

  public play(effect: SoundEffect): void {
    if (this.muted || this.sfxVolume <= 0.01) return;

    const nowMs = performance.now();
    const cd = SFX_COOLDOWN_MS[effect] ?? 0;
    if (cd > 0) {
      const prev = this.lastPlayedAt.get(effect) ?? 0;
      if (nowMs - prev < cd) return;
      this.lastPlayedAt.set(effect, nowMs);
    }

    if (this.activeVoices >= MAX_ACTIVE_VOICES && effect !== 'victory' && effect !== 'defeat' && effect !== 'legendary') {
      return;
    }

    const ctx = this.ensureContext();
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const v = this.sfxVolume;

    switch (effect) {
      case 'click':
        this.tone(ctx, master, 'triangle', 420, 620, now, 0.055, 0.2 * v);
        break;
      case 'coin':
        this.tone(ctx, master, 'sine', 880, 1280, now, 0.08, 0.24 * v);
        this.tone(ctx, master, 'sine', 1280, 1660, now + 0.05, 0.1, 0.18 * v);
        break;
      case 'flip':
        this.tone(ctx, master, 'square', 180, 390, now, 0.1, 0.18 * v);
        this.tone(ctx, master, 'triangle', 480, 720, now + 0.05, 0.09, 0.16 * v);
        break;
      case 'spawn':
        this.tone(ctx, master, 'sawtooth', 165, 220, now, 0.12, 0.12 * v);
        break;
      case 'hit':
        this.tone(ctx, master, 'sawtooth', 160, 65, now, 0.075, 0.18 * v);
        break;
      case 'boom':
        this.tone(ctx, master, 'sawtooth', 110, 34, now, 0.34, 0.34 * v);
        this.tone(ctx, master, 'square', 75, 28, now + 0.03, 0.28, 0.25 * v);
        break;
      case 'pod_slam':
        this.tone(ctx, master, 'sawtooth', 130, 42, now, 0.22, 0.32 * v);
        this.tone(ctx, master, 'triangle', 320, 640, now + 0.16, 0.18, 0.22 * v);
        break;
      case 'legendary':
        this.tone(ctx, master, 'triangle', 440, 440, now, 0.14, 0.28 * v);
        this.tone(ctx, master, 'triangle', 554, 554, now + 0.12, 0.14, 0.28 * v);
        this.tone(ctx, master, 'triangle', 659, 880, now + 0.24, 0.38, 0.34 * v);
        break;
      case 'victory':
        this.tone(ctx, master, 'triangle', 293.7, 293.7, now, 0.12, 0.26 * v);
        this.tone(ctx, master, 'triangle', 369.9, 369.9, now + 0.11, 0.12, 0.26 * v);
        this.tone(ctx, master, 'triangle', 440, 587.3, now + 0.22, 0.32, 0.3 * v);
        break;
      case 'defeat':
        this.tone(ctx, master, 'sawtooth', 260, 185, now, 0.22, 0.22 * v);
        this.tone(ctx, master, 'sawtooth', 185, 110, now + 0.2, 0.32, 0.2 * v);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    master: GainNode,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startTime: number,
    duration: number,
    peak: number
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(Math.max(0.0002, peak), startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(master);
    this.activeVoices++;
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        osc.disconnect();
        env.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    };
    try {
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        osc.disconnect();
        env.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

export const audioEngine = new AudioEngine();
