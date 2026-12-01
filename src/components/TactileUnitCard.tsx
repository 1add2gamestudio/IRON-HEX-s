import type { ReactNode } from 'react';
import type { Rarity } from '../types/game';

interface TactileUnitCardProps {
  rarity: Rarity;
  locked?: boolean;
  equipped?: boolean;
  variant?: 'iron' | 'brass';
  className?: string;
  children: ReactNode;
}

const RARITY_CARD_THEMES: Record<Rarity, { coreAmbient: string; rimGlow: string }> = {
  common: {
    coreAmbient: 'none',
    rimGlow: 'none',
  },
  rare: {
    coreAmbient:
      'radial-gradient(circle at 18% 50%, rgba(56, 189, 248, 0.14) 0%, rgba(14, 116, 144, 0.05) 42%, transparent 72%)',
    rimGlow: 'inset 0 0 0 1px rgba(56, 189, 248, 0.24)',
  },
  epic: {
    coreAmbient:
      'radial-gradient(circle at 18% 50%, rgba(192, 132, 252, 0.22) 0%, rgba(126, 34, 206, 0.08) 44%, transparent 74%)',
    rimGlow: 'inset 0 0 0 1px rgba(192, 132, 252, 0.34), inset 0 0 16px rgba(168, 85, 247, 0.14)',
  },
  legendary: {
    coreAmbient:
      'radial-gradient(circle at 22% 45%, rgba(250, 204, 21, 0.24) 0%, rgba(234, 88, 12, 0.11) 44%, transparent 76%)',
    rimGlow: 'inset 0 0 0 1px rgba(250, 208, 44, 0.42), inset 0 0 20px rgba(245, 158, 11, 0.18)',
  },
};

export function TactileUnitCard({
  rarity,
  locked = false,
  equipped = false,
  variant = 'iron',
  className = '',
  children,
}: TactileUnitCardProps) {
  const theme = RARITY_CARD_THEMES[rarity];
  const isHighRarity = rarity === 'epic' || rarity === 'legendary';
  const plateClass = variant === 'brass' ? 'comic-panel-brass' : 'comic-panel';

  return (
    <div className={`${plateClass} relative ${locked ? 'opacity-90' : ''} ${className}`}>
      {/* Layer 1: Inner rarity ambient core radiance + forged metallic inner rim */}
      {(theme.coreAmbient !== 'none' || equipped) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[3px] rounded-[5px] overflow-hidden z-0 ${
            locked ? 'opacity-50' : 'opacity-100'
          }`}
          style={{
            backgroundImage: theme.coreAmbient !== 'none' ? theme.coreAmbient : undefined,
            boxShadow: equipped
              ? `${theme.rimGlow !== 'none' ? `${theme.rimGlow}, ` : ''}inset 0 0 0 1px rgba(74, 222, 128, 0.34)`
              : theme.rimGlow !== 'none'
                ? theme.rimGlow
                : undefined,
          }}
        >
          {isHighRarity && (
            <div
              className="unit-core-pulse absolute -left-4 top-1/2 -translate-y-1/2 w-28 h-28 rounded-full blur-md"
              style={{
                background:
                  rarity === 'legendary'
                    ? 'radial-gradient(circle, rgba(250, 204, 21, 0.3) 0%, rgba(249, 115, 22, 0.14) 48%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(192, 132, 252, 0.3) 0%, rgba(139, 92, 246, 0.14) 48%, transparent 72%)',
              }}
            />
          )}
        </div>
      )}

      {/* Layer 2: Foreground card contents */}
      <div className="relative z-10 w-full h-full">{children}</div>
    </div>
  );
}
