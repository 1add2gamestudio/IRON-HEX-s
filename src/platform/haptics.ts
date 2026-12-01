export type HapticStrength = 'light' | 'medium' | 'heavy' | 'success' | 'error';

const PATTERNS: Record<HapticStrength, number | number[]> = {
  light: 10,
  medium: 24,
  heavy: 45,
  success: [18, 36, 28],
  error: [35, 30, 45],
};

class HapticsEngine {
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public trigger(strength: HapticStrength): void {
    if (!this.enabled) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    try {
      navigator.vibrate(PATTERNS[strength]);
    } catch {
      // Silently skip on unsupported mobile browsers (e.g. iOS Safari)
    }
  }
}

export const hapticsEngine = new HapticsEngine();
