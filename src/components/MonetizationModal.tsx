import { useEffect, useState } from 'react';
import type { GameCopy } from '../i18n/en';

interface SimulatedAdOverlayProps {
  copy: GameCopy;
  onComplete: () => void;
}

export function SimulatedAdOverlay({ copy, onComplete }: SimulatedAdOverlayProps) {
  const [left, setLeft] = useState(2);

  useEffect(() => {
    if (left <= 0) {
      const t = window.setTimeout(onComplete, 260);
      return () => window.clearTimeout(t);
    }
    const timer = window.setTimeout(() => setLeft((n) => n - 1), 900);
    return () => window.clearTimeout(timer);
  }, [left, onComplete]);

  return (
    <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-5">
      <div className="comic-panel-brass rounded-2xl w-full max-w-[300px] p-5 text-center space-y-3">
        <div className="text-xs font-mono text-amber-300">{copy.monetization.adTitle}</div>
        <div className="font-display text-4xl font-extrabold text-white tabular-nums">
          {left > 0 ? `${left}s` : '✓'}
        </div>
        <div className="text-xs text-slate-300">
          {left > 0 ? `${copy.monetization.adCountdown} ${left}s` : copy.monetization.adComplete}
        </div>
      </div>
    </div>
  );
}
