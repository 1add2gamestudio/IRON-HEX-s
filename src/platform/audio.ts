import {
  getThemeTiming,
  scheduleMusicStep,
  type AudioScene,
} from './audioPacks';
import {
  createNoiseBuffer,
  playThemedSfx,
  type SynthContext,
} from './audioSynth';

export type { AudioScene };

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
  | 'epic_reveal'
  | 'legendary';

const SFX_COOLDOWN_MS: Partial<Record<SoundEffect, number>> = {
  hit: 95,
  coin: 85,
  spawn: 115,
  boom: 95,
  flip: 55,
  click: 40,
};

const MAX_ACTIVE_SFX_VOICES = 14;
const LOOKAHEAD_MS = 45;
const SCHEDULE_AHEAD_SEC = 0.14;
const STALL_REBUILD_TICKS = 18; // ~810ms of frozen currentTime -> rebuild stalled iOS AudioContext
const REBUILD_COOLDOWN_MS = 3000;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private sfxVolume = 0.65;
  private bgmVolume = 0.85;
  private scene: AudioScene = 'lobby';
  private pausedDuck = false;
  private stingerDuckUntil = 0;

  private schedulerTimer: number | null = null;
  private retryTimers: number[] = [];
  private currentStep = 0;
  private nextStepTime = 0;
  private activeSfxVoices = 0;
  private lastPlayedAt = new Map<SoundEffect, number>();
  private flipCombo = 0;
  private lastFlipAt = 0;

  // iOS background/interruption recovery state
  private lifecycleBound = false;
  private hasUnlockedOnce = false;
  private needsRecovery = false;
  private lastClockTime = 0;
  private stalledTicks = 0;
  private lastRebuildAt = 0;
  private autoRebuildAttempted = false;

  private clearRetryTimers(): void {
    if (typeof window === 'undefined') return;
    for (const id of this.retryTimers) {
      window.clearTimeout(id);
    }
    this.retryTimers = [];
  }

  private playSilentHardwareWake(ctx: AudioContext): void {
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore if iOS AudioContext is still transitioning
    }
  }

  private teardownContext(): void {
    const old = this.ctx;
    this.ctx = null;
    this.masterGain = null;
    this.bgmBus = null;
    this.sfxBus = null;
    this.reverbSend = null;
    this.noiseBuffer = null;
    this.activeSfxVoices = 0;
    this.stingerDuckUntil = 0;
    this.lastClockTime = 0;
    this.stalledTicks = 0;
    if (old) {
      try {
        old.onstatechange = null;
        if (old.state !== 'closed') {
          void old.close().catch(() => {});
        }
      } catch {
        // Ignore close errors
      }
    }
  }

  private bindLifecycleHandlers(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.needsRecovery = true;
        this.clearRetryTimers();
        const ctx = this.ctx;
        if (ctx && ctx.state === 'running') {
          try {
            void ctx.suspend().catch(() => {});
          } catch {
            // Ignore iOS suspend errors
          }
        }
      } else {
        this.scheduleForegroundRecovery();
      }
    });

    window.addEventListener('pageshow', () => {
      if (!document.hidden) {
        this.scheduleForegroundRecovery();
      }
    });

    window.addEventListener('focus', () => {
      if (!document.hidden && (this.needsRecovery || (this.ctx && this.ctx.state !== 'running'))) {
        this.scheduleForegroundRecovery();
      }
    });

    // Persistent lightweight gesture wake: never removed after first tap,
    // so returning from Home on iPhone SE 3 always wakes iOS AVAudioSession on next touch.
    const onGestureWake = () => {
      if (document.hidden) return;
      if (!this.hasUnlockedOnce || !this.ctx || this.ctx.state !== 'running' || this.needsRecovery) {
        this.unlock();
      }
    };
    window.addEventListener('touchstart', onGestureWake, { passive: true, capture: true });
    window.addEventListener('pointerdown', onGestureWake, { passive: true, capture: true });
  }

  private scheduleForegroundRecovery(): void {
    if (!this.hasUnlockedOnce || this.muted) return;
    this.needsRecovery = true;
    this.autoRebuildAttempted = false;
    this.clearRetryTimers();

    // Immediate attempt + delayed retries to outlast iOS AVAudioSession handoff lag
    this.attemptResume(false);
    this.retryTimers.push(
      window.setTimeout(() => {
        if (!document.hidden && this.needsRecovery) {
          this.attemptResume(false);
        }
      }, 180),
      window.setTimeout(() => {
        if (!document.hidden && this.needsRecovery) {
          this.attemptResume(true);
        }
      }, 550)
    );
  }

  private attemptResume(allowRebuild: boolean): void {
    if (typeof document !== 'undefined' && document.hidden) return;

    if (this.ctx && this.ctx.state === 'closed') {
      this.teardownContext();
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const state = ctx.state as string; // Handles iOS-only 'interrupted' state
    if (state !== 'running') {
      try {
        void ctx
          .resume()
          .then(() => {
            if (this.ctx === ctx && ctx.state === 'running') {
              this.playSilentHardwareWake(ctx);
              this.nextStepTime = ctx.currentTime + 0.05;
              this.lastClockTime = ctx.currentTime;
              this.stalledTicks = 0;
              this.needsRecovery = false;
              this.syncBusGains(0.06);
              this.startBgmLoop();
            }
          })
          .catch(() => {
            if (allowRebuild && this.ctx === ctx) {
              this.rebuildAndResume();
            }
          });
      } catch {
        if (allowRebuild) {
          this.rebuildAndResume();
        }
      }
    } else {
      this.playSilentHardwareWake(ctx);
      this.nextStepTime = ctx.currentTime + 0.05;
      this.syncBusGains(0.06);
      this.startBgmLoop();
      this.needsRecovery = false;
    }
  }

  private rebuildAndResume(fromGesture = false): void {
    if (typeof document !== 'undefined' && document.hidden) return;
    const nowMs = performance.now();
    if (!fromGesture) {
      if (this.autoRebuildAttempted || nowMs - this.lastRebuildAt < REBUILD_COOLDOWN_MS) {
        this.needsRecovery = true;
        return;
      }
      this.autoRebuildAttempted = true;
    }
    this.lastRebuildAt = nowMs;
    this.teardownContext();
    const fresh = this.ensureContext();
    if (!fresh) return;
    this.playSilentHardwareWake(fresh);
    this.nextStepTime = fresh.currentTime + 0.05;
    this.syncBusGains(0.06);
    this.startBgmLoop();
    this.needsRecovery = fresh.state !== 'running';
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindLifecycleHandlers();

    if (this.ctx && this.ctx.state === 'closed') {
      this.teardownContext();
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        ctx.onstatechange = () => {
          if (this.ctx !== ctx) return;
          const st = ctx.state as string;
          if (st === 'running') {
            this.nextStepTime = ctx.currentTime + 0.05;
            this.lastClockTime = ctx.currentTime;
            this.stalledTicks = 0;
            this.needsRecovery = false;
            this.syncBusGains(0.05);
          } else if (st === 'interrupted' || st === 'suspended') {
            if (typeof document !== 'undefined' && !document.hidden) {
              this.needsRecovery = true;
            }
          }
        };

        // Master output stage with gentle compressor so intense battles never clip
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.006, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(this.muted ? 0 : 1, ctx.currentTime);

        const bgmBus = ctx.createGain();
        bgmBus.gain.setValueAtTime(this.computeTargetBgmGain(), ctx.currentTime);

        const sfxBus = ctx.createGain();
        sfxBus.gain.setValueAtTime(this.sfxVolume, ctx.currentTime);

        // Warm slapback room ambience (dual tap filtered feedback delay)
        const reverbSend = ctx.createGain();
        reverbSend.gain.setValueAtTime(0.24, ctx.currentTime);

        const delayA = ctx.createDelay(0.6);
        delayA.delayTime.setValueAtTime(0.165, ctx.currentTime);
        const delayB = ctx.createDelay(0.6);
        delayB.delayTime.setValueAtTime(0.245, ctx.currentTime);

        const revLpf = ctx.createBiquadFilter();
        revLpf.type = 'lowpass';
        revLpf.frequency.setValueAtTime(2400, ctx.currentTime);

        const feedback = ctx.createGain();
        feedback.gain.setValueAtTime(0.24, ctx.currentTime);

        const revReturn = ctx.createGain();
        revReturn.gain.setValueAtTime(0.32, ctx.currentTime);

        reverbSend.connect(delayA);
        reverbSend.connect(delayB);
        delayA.connect(revLpf);
        delayB.connect(revLpf);
        revLpf.connect(revReturn);
        revLpf.connect(feedback);
        feedback.connect(delayA);

        bgmBus.connect(compressor);
        sfxBus.connect(compressor);
        revReturn.connect(compressor);
        compressor.connect(masterGain);
        masterGain.connect(ctx.destination);

        this.masterGain = masterGain;
        this.bgmBus = bgmBus;
        this.sfxBus = sfxBus;
        this.reverbSend = reverbSend;
        this.noiseBuffer = createNoiseBuffer(ctx, 1.5);
        this.nextStepTime = ctx.currentTime + 0.06;
        this.lastClockTime = ctx.currentTime;
        this.stalledTicks = 0;
      } catch {
        return null;
      }
    }

    if (
      this.ctx &&
      this.ctx.state !== 'running' &&
      (typeof document === 'undefined' || !document.hidden)
    ) {
      try {
        void this.ctx.resume().catch(() => {});
      } catch {
        // Ignore iOS interrupted AudioContext resume errors
      }
    }
    return this.ctx;
  }

  private computeTargetBgmGain(): number {
    if (this.muted || this.bgmVolume <= 0.005) return 0;
    let mult = 1.0;
    if (this.pausedDuck) mult *= 0.42;
    if (this.ctx && this.ctx.currentTime < this.stingerDuckUntil) mult *= 0.25;
    return this.bgmVolume * 0.92 * mult;
  }

  private syncBusGains(smoothSec = 0.04): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
      }
      if (this.bgmBus) {
        this.bgmBus.gain.setTargetAtTime(this.computeTargetBgmGain(), now, smoothSec);
      }
      if (this.sfxBus) {
        this.sfxBus.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, now, 0.02);
      }
    } catch {
      // Ignore if AudioContext is closed
    }
  }

  private createSynthContext(countAsSfx: boolean): SynthContext | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmBus || !this.sfxBus || !this.reverbSend) return null;
    return {
      ctx,
      bgmBus: this.bgmBus,
      sfxBus: this.sfxBus,
      reverbSend: this.reverbSend,
      noiseBuffer: this.noiseBuffer,
      trackVoice: (node, cleanupNodes) => {
        if (countAsSfx) this.activeSfxVoices++;
        node.onended = () => {
          if (countAsSfx) this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
          for (let i = 0; i < cleanupNodes.length; i++) {
            try {
              cleanupNodes[i].disconnect();
            } catch {
              // Ignore already disconnected
            }
          }
        };
      },
    };
  }

  public unlock(): void {
    try {
      const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (s && s.type !== 'playback') s.type = 'playback';
    } catch { /* unsupported */ }
    this.hasUnlockedOnce = true;
    this.autoRebuildAttempted = false;
    this.bindLifecycleHandlers();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const state = ctx.state as string;
    if (state !== 'running') {
      try {
        void ctx
          .resume()
          .then(() => {
            if (this.ctx === ctx && ctx.state === 'running') {
              this.playSilentHardwareWake(ctx);
              this.nextStepTime = ctx.currentTime + 0.05;
              this.lastClockTime = ctx.currentTime;
              this.stalledTicks = 0;
              this.needsRecovery = false;
              this.syncBusGains(0.04);
            }
          })
          .catch(() => {
            if (this.needsRecovery) {
              this.rebuildAndResume(true);
            }
          });
      } catch {
        if (this.needsRecovery) {
          this.rebuildAndResume(true);
        }
      }
    } else if (this.stalledTicks >= STALL_REBUILD_TICKS) {
      this.rebuildAndResume(true);
    } else if (this.needsRecovery) {
      this.playSilentHardwareWake(ctx);
      this.nextStepTime = ctx.currentTime + 0.05;
      this.syncBusGains(0.04);
      this.needsRecovery = false;
    }

    this.startBgmLoop();
  }

  public applySettings(opts: {
    sfxVolume: number;
    bgmVolume: number;
    muted: boolean;
  }): void {
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, opts.bgmVolume));
    this.muted = opts.muted;
    this.syncBusGains(0.04);
  }

  public setScene(scene: AudioScene): void {
    if (this.scene === scene) return;
    this.scene = scene;
    this.currentStep = 0;
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }
    this.syncBusGains(0.08);
  }

  public getScene(): AudioScene {
    return this.scene;
  }

  public setPausedDuck(paused: boolean): void {
    if (this.pausedDuck === paused) return;
    this.pausedDuck = paused;
    this.syncBusGains(0.08);
  }

  public startBgmLoop(): void {
    if (typeof window === 'undefined' || this.schedulerTimer !== null) return;
    this.schedulerTimer = window.setInterval(() => {
      this.tickScheduler();
    }, LOOKAHEAD_MS);
  }

  private tickScheduler(): void {
    if (this.muted || this.bgmVolume <= 0.01) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const ctx = this.ctx;
    if (!ctx) return;

    if (ctx.state !== 'running') {
      if (this.hasUnlockedOnce) { void ctx.resume().catch(() => {}); }
      if (this.needsRecovery) {
        this.attemptResume(false);
      }
      return;
    }

    // Watchdog: on iOS WKWebView/Safari after returning from Home, AudioContext can
    // report 'running' while its audio render thread is frozen (currentTime stops advancing).
    const now = ctx.currentTime;
    if (now <= this.lastClockTime + 0.0005) {
      this.stalledTicks++;
      if (this.stalledTicks >= STALL_REBUILD_TICKS) {
        this.rebuildAndResume(false);
      }
      return;
    }
    this.lastClockTime = now;
    this.stalledTicks = 0;
    this.autoRebuildAttempted = false;

    // Restore BGM after a victory/defeat/legendary stinger duck completes
    if (this.stingerDuckUntil > 0 && now >= this.stingerDuckUntil) {
      this.stingerDuckUntil = 0;
      this.syncBusGains(0.25);
    }

    const sc = this.createSynthContext(false);
    if (!sc) return;

    // If tab resumed after long pause, snap scheduler forward cleanly
    if (this.nextStepTime < now - 0.15) {
      this.nextStepTime = now + 0.04;
    }

    const { bpm, swing } = getThemeTiming(this.scene);
    const sixteenthSec = 60 / bpm / 4;

    let guard = 0;
    while (this.nextStepTime < now + SCHEDULE_AHEAD_SEC && guard < 8) {
      const step = this.currentStep;
      const isOffEighth = step % 4 === 2;
      const swingOffset = isOffEighth ? sixteenthSec * swing * 2 : 0;

      scheduleMusicStep(
        sc,
        this.scene,
        step,
        this.nextStepTime + swingOffset,
        sixteenthSec
      );

      this.nextStepTime += sixteenthSec;
      this.currentStep = (this.currentStep + 1) % 256;
      guard++;
    }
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

    const isPriority =
      effect === 'victory' ||
      effect === 'defeat' ||
      effect === 'legendary' ||
      effect === 'epic_reveal' ||
      effect === 'pod_slam';
    if (this.activeSfxVoices >= MAX_ACTIVE_SFX_VOICES && !isPriority) {
      return;
    }

    const sc = this.createSynthContext(true);
    if (!sc) return;

    this.hasUnlockedOnce = true;
    this.startBgmLoop();

    let combo = 0;
    if (effect === 'flip') {
      if (nowMs - this.lastFlipAt <= 1850) {
        this.flipCombo = (this.flipCombo + 1) % 8;
      } else {
        this.flipCombo = 0;
      }
      this.lastFlipAt = nowMs;
      combo = this.flipCombo;
    }

    if (
      effect === 'victory' ||
      effect === 'defeat' ||
      effect === 'legendary' ||
      effect === 'epic_reveal'
    ) {
      this.stingerDuckUntil = sc.ctx.currentTime + (effect === 'epic_reveal' ? 0.95 : 1.35);
      this.syncBusGains(0.05);
    }

    playThemedSfx(sc, effect, combo);
  }
}

export const audioEngine = new AudioEngine();
