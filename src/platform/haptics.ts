export type HapticStrength =
  | 'selection'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'warning'
  | 'success'
  | 'error'
  | 'celebration';

interface CapacitorHapticsPlugin {
  impact?: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void> | void;
  notification?: (opts: { type: 'SUCCESS' | 'WARNING' | 'ERROR' }) => Promise<void> | void;
  selectionChanged?: () => Promise<void> | void;
}

interface NativeHapticsWindow extends Window {
  Capacitor?: {
    Plugins?: {
      Haptics?: CapacitorHapticsPlugin;
    };
  };
  webkit?: {
    messageHandlers?: {
      haptics?: {
        postMessage: (payload: { type: HapticStrength }) => void;
      };
    };
  };
}

const VIBRATE_PATTERNS: Record<HapticStrength, number | number[]> = {
  selection: 6,
  light: 11,
  medium: 22,
  heavy: 42,
  warning: [26, 48, 30],
  success: [14, 34, 24],
  error: [32, 32, 42],
  celebration: [44, 65, 16, 45, 22, 45, 36],
};

const COOLDOWN_MS: Record<HapticStrength, number> = {
  selection: 28,
  light: 40,
  medium: 80,
  heavy: 140,
  warning: 280,
  error: 160,
  success: 0,
  celebration: 0,
};

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

class HapticsEngine {
  private enabled = true;
  private lastTriggeredAt = new Map<HapticStrength, number>();
  private iosSwitchLabel: HTMLLabelElement | null = null;
  private pendingTimers: number[] = [];

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clearPendingTimers();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private clearPendingTimers(): void {
    for (let i = 0; i < this.pendingTimers.length; i++) {
      window.clearTimeout(this.pendingTimers[i]);
    }
    this.pendingTimers.length = 0;
  }

  private scheduleStep(delayMs: number, fn: () => void): void {
    if (typeof window === 'undefined') return;
    const id = window.setTimeout(() => {
      const idx = this.pendingTimers.indexOf(id);
      if (idx !== -1) this.pendingTimers.splice(idx, 1);
      if (this.enabled) fn();
    }, delayMs);
    this.pendingTimers.push(id);
  }

  private triggerIosSafariSwitchPulse(): boolean {
    if (typeof document === 'undefined' || !isIosDevice()) return false;
    try {
      if (!this.iosSwitchLabel) {
        const label = document.createElement('label');
        label.setAttribute('aria-hidden', 'true');
        label.style.position = 'fixed';
        label.style.top = '-120px';
        label.style.left = '-120px';
        label.style.width = '1px';
        label.style.height = '1px';
        label.style.opacity = '0';
        label.style.pointerEvents = 'none';

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('switch', '');
        input.tabIndex = -1;
        label.appendChild(input);
        document.body.appendChild(label);
        this.iosSwitchLabel = label;
      }
      // Must be called synchronously inside a user gesture on iOS Safari 17.4+
      this.iosSwitchLabel.click();
      return true;
    } catch {
      return false;
    }
  }

  private triggerCapacitor(plugin: CapacitorHapticsPlugin, strength: HapticStrength): boolean {
    try {
      switch (strength) {
        case 'selection':
          if (plugin.selectionChanged) {
            void plugin.selectionChanged();
            return true;
          }
          if (plugin.impact) {
            void plugin.impact({ style: 'LIGHT' });
            return true;
          }
          return false;
        case 'light':
          if (plugin.impact) {
            void plugin.impact({ style: 'LIGHT' });
            return true;
          }
          return false;
        case 'medium':
          if (plugin.impact) {
            void plugin.impact({ style: 'MEDIUM' });
            return true;
          }
          return false;
        case 'heavy':
          if (plugin.impact) {
            void plugin.impact({ style: 'HEAVY' });
            return true;
          }
          return false;
        case 'warning':
          if (plugin.notification) {
            void plugin.notification({ type: 'WARNING' });
            return true;
          }
          return false;
        case 'success':
          if (plugin.notification) {
            void plugin.notification({ type: 'SUCCESS' });
            return true;
          }
          return false;
        case 'error':
          if (plugin.notification) {
            void plugin.notification({ type: 'ERROR' });
            return true;
          }
          return false;
        case 'celebration':
          // Choreographed Taptic celebration: heavy forge drop -> pause -> ascending triple tap
          if (plugin.impact) void plugin.impact({ style: 'HEAVY' });
          this.scheduleStep(95, () => {
            if (plugin.impact) void plugin.impact({ style: 'LIGHT' });
          });
          this.scheduleStep(175, () => {
            if (plugin.impact) void plugin.impact({ style: 'MEDIUM' });
          });
          this.scheduleStep(265, () => {
            if (plugin.notification) void plugin.notification({ type: 'SUCCESS' });
            else if (plugin.impact) void plugin.impact({ style: 'HEAVY' });
          });
          return Boolean(plugin.impact || plugin.notification);
      }
    } catch {
      return false;
    }
  }

  public trigger(strength: HapticStrength): void {
    if (!this.enabled || typeof window === 'undefined') return;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const cd = COOLDOWN_MS[strength];
    if (cd > 0) {
      const prev = this.lastTriggeredAt.get(strength) ?? 0;
      if (now - prev < cd) return;
      this.lastTriggeredAt.set(strength, now);
    }

    const win = window as NativeHapticsWindow;

    // Layer 1A: Capacitor Haptics plugin (iOS Taptic Engine & Android native)
    const capHaptics = win.Capacitor?.Plugins?.Haptics;
    if (capHaptics && this.triggerCapacitor(capHaptics, strength)) {
      return;
    }

    // Layer 1B: Custom iOS WKWebView native bridge (window.webkit.messageHandlers.haptics)
    const wkBridge = win.webkit?.messageHandlers?.haptics;
    if (wkBridge && typeof wkBridge.postMessage === 'function') {
      try {
        wkBridge.postMessage({ type: strength });
        return;
      } catch {
        // Fall through to web layers
      }
    }

    // Layer 2: Android / supporting browsers via Web Vibration API
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(VIBRATE_PATTERNS[strength]);
        return;
      } catch {
        // Fall through
      }
    }

    // Layer 3: iOS Safari 17.4+ native switch haptic fallback
    this.triggerIosSafariSwitchPulse();
  }
}

export const hapticsEngine = new HapticsEngine();
