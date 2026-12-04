import { Sparkles } from 'lucide-react';
import { UNITS } from '../data/units';
import type { GameCopy } from '../i18n/en';
import type { EliteRevealEvent } from '../types/game';
import { UnitBadgeSvg } from './ComicIcons';

interface BattleEliteCutInProps {
  reveal: EliteRevealEvent;
  copy: GameCopy;
}

/**
 * High-impact, non-blocking anime/comic battle Cut-In triggered strictly once
 * when the player flips a Barracks tile and unlocks an Epic (Purple) or Legendary (Gold) unit.
 * Always displays the artistic English stamp: "LUCKY!" (Epic) / "SUPER LUCKY!" (Legendary).
 */
export function BattleEliteCutIn({ reveal, copy }: BattleEliteCutInProps) {
  const isLegendary = reveal.rarity === 'legendary';
  const def = UNITS[reveal.unitId];
  const unitCopy = copy.units[reveal.unitId];

  return (
    <div
      key={`cutin_${reveal.seq}`}
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-[21%] z-20 flex items-center justify-center px-2 overflow-hidden select-none"
    >
      {/* Full-width Diagonal Energy Slash Ribbon */}
      <div
        className={`relative w-full max-w-[420px] ${
          isLegendary ? 'animate-cutin-legendary' : 'animate-cutin-epic'
        }`}
      >
        {/* Expanding Radiant Shockwave Rings Centered Behind Portrait */}
        <div
          className={`pointer-events-none absolute left-14 top-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-[4px] animate-gold-shockwave ${
            isLegendary ? 'border-[#FEF08A]' : 'border-[#E9D5FF]'
          }`}
        />
        {isLegendary && (
          <div className="pointer-events-none absolute left-14 top-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border-[3px] border-[#F59E0B] animate-gold-shockwave-delay" />
        )}

        {/* Slanted Metallic Speed-Cut Ribbon Body */}
        <div
          className={`relative mx-1 -skew-x-6 overflow-hidden border-y-[3px] border-x-[3px] px-3 py-2.5 ${
            isLegendary
              ? 'border-[#FEF08A] bg-gradient-to-r from-[#2D1402]/96 via-[#78350F]/95 to-[#1F0F03]/96 shadow-[0_0_40px_rgba(250,204,21,0.75),0_10px_28px_rgba(0,0,0,0.88)]'
              : 'border-[#E9D5FF] bg-gradient-to-r from-[#1A0833]/96 via-[#581C87]/94 to-[#140724]/96 shadow-[0_0_34px_rgba(168,85,247,0.72),0_10px_26px_rgba(0,0,0,0.86)]'
          }`}
        >
          {/* Rotating Conic Burst Rays Behind Portrait */}
          <div
            className={`pointer-events-none absolute -left-12 top-1/2 -translate-y-1/2 w-64 h-64 rounded-full ${
              isLegendary ? 'animate-spotlight-rays-fast opacity-65' : 'animate-spotlight-rays opacity-50'
            }`}
            style={{
              background: isLegendary
                ? 'repeating-conic-gradient(from 0deg, rgba(254,240,138,0.68) 0deg 10deg, transparent 10deg 26deg)'
                : 'repeating-conic-gradient(from 0deg, rgba(216,180,254,0.62) 0deg 12deg, transparent 12deg 30deg)',
            }}
          />

          {/* Horizontal Speed-Streak Light Bars */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-1.5 h-[2px] ${
              isLegendary
                ? 'bg-gradient-to-r from-transparent via-[#FEF08A] to-transparent opacity-90'
                : 'bg-gradient-to-r from-transparent via-[#E9D5FF] to-transparent opacity-85'
            }`}
          />
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-1.5 h-[2px] ${
              isLegendary
                ? 'bg-gradient-to-r from-transparent via-[#FACC15] to-transparent opacity-85'
                : 'bg-gradient-to-r from-transparent via-[#C084FC] to-transparent opacity-80'
            }`}
          />

          {/* Diagonal Metallic Light Sheen Sweep */}
          <div
            className={`pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 animate-cutin-sheen ${
              isLegendary
                ? 'bg-gradient-to-r from-transparent via-[#FEF9C3]/65 to-transparent'
                : 'bg-gradient-to-r from-transparent via-[#F3E8FF]/55 to-transparent'
            }`}
          />

          {/* Un-skewed Inner Content Row: Oversized Portrait Left + Artistic Stamp & Unit Name Right */}
          <div className="relative z-10 skew-x-6 flex items-center gap-3">
            {/* Protruding Portrait Pedestal with Radiant Glow */}
            <div className="relative shrink-0">
              <div
                className={`pointer-events-none absolute -inset-2 rounded-full blur-lg ${
                  isLegendary ? 'bg-[#FACC15]/60' : 'bg-[#A855F7]/60'
                }`}
              />
              <div
                className={`relative rounded-xl border-[2.5px] p-1 -rotate-3 ${
                  isLegendary
                    ? 'border-[#FEF08A] bg-gradient-to-b from-[#451A03] via-[#1C0D03] to-[#0B0602] shadow-[0_0_22px_rgba(250,204,21,0.75)]'
                    : 'border-[#E9D5FF] bg-gradient-to-b from-[#2E1065] via-[#16082E] to-[#090414] shadow-[0_0_20px_rgba(168,85,247,0.72)]'
                }`}
              >
                <UnitBadgeSvg
                  unitId={reveal.unitId}
                  size={isLegendary ? 92 : 84}
                  rank={0}
                />
              </div>
            </div>

            {/* Right Column: Artistic English LUCKY! / SUPER LUCKY! Stamp + Unit Info */}
            <div className="min-w-0 flex-1 text-left space-y-0.5">
              {/* Artistic English Stamp */}
              <div className="animate-cutin-stamp inline-flex items-center gap-1 -skew-x-10 -rotate-2 origin-left">
                <Sparkles
                  className={`shrink-0 ${
                    isLegendary
                      ? 'w-5 h-5 text-[#FEF08A] drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]'
                      : 'w-4 h-4 text-[#E9D5FF] drop-shadow-[0_0_8px_rgba(192,132,252,0.95)]'
                  }`}
                />
                <span
                  className={`font-display font-black italic uppercase tracking-wider leading-none ${
                    isLegendary
                      ? 'text-[30px] text-[#FEF08A] [text-shadow:0_2px_0_#78350F,0_4px_0_#090D0F,0_0_18px_rgba(250,204,21,0.95)]'
                      : 'text-[32px] text-[#F3E8FF] [text-shadow:0_2px_0_#581C87,0_4px_0_#090D0F,0_0_18px_rgba(192,132,252,0.95)]'
                  }`}
                >
                  {isLegendary ? 'SUPER LUCKY!' : 'LUCKY!'}
                </span>
              </div>

              {/* Unlocked Unit Name */}
              <div
                className={`font-display font-black leading-tight truncate comic-text-stroke ${
                  isLegendary ? 'text-[22px] text-white' : 'text-[20px] text-white'
                }`}
              >
                {unitCopy.name}
              </div>

              {/* Compact Rarity + Class Tagline */}
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide uppercase">
                <span
                  className={`px-1.5 py-0.5 leading-none border border-black/80 ${
                    isLegendary
                      ? 'bg-[#FACC15] text-[#1A0D02]'
                      : 'bg-[#A855F7] text-[#FAF5FF]'
                  }`}
                >
                  {copy.rarity[reveal.rarity]}
                </span>
                <span
                  className={
                    isLegendary
                      ? 'text-[#FDE68A] comic-text-stroke'
                      : 'text-[#E9D5FF] comic-text-stroke'
                  }
                >
                  {copy.unitClass[def.unitClass]}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
