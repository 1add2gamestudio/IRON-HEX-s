import { MAX_UNIT_LEVEL } from '../data/units';
import type { OwnedUnitProgress, Rarity } from '../types/game';

interface UnitXpGaugeProps {
  rarity: Rarity;
  progress: OwnedUnitProgress;
  locked?: boolean;
  compact?: boolean;
}

const RARITY_GAUGE_STYLE: Record<
  Rarity,
  {
    borderClass: string;
    housingBg: string;
    fillGrad: string;
    glow: string;
    labelColor: string;
    heavy: boolean;
  }
> = {
  common: {
    borderClass: 'border-[1.5px] border-[#52606A]',
    housingBg: 'linear-gradient(180deg, #273138 0%, #11171B 100%)',
    fillGrad: 'linear-gradient(180deg, #86EFAC 0%, #3E9A54 55%, #1E5A2E 100%)',
    glow: 'none',
    labelColor: 'text-[#D6E2E8]',
    heavy: false,
  },
  rare: {
    borderClass: 'border-[1.5px] border-[#38BDF8]/85',
    housingBg: 'linear-gradient(180deg, #1E3444 0%, #0D1821 100%)',
    fillGrad: 'linear-gradient(180deg, #BAE6FD 0%, #38BDF8 50%, #0369A1 100%)',
    glow: '0 0 8px rgba(56, 189, 248, 0.35)',
    labelColor: 'text-[#BAE6FD]',
    heavy: false,
  },
  epic: {
    borderClass: 'border-[2px] border-[#C084FC]/90',
    housingBg: 'linear-gradient(180deg, #321E47 0%, #150C1F 100%)',
    fillGrad: 'linear-gradient(180deg, #F3E8FF 0%, #C084FC 48%, #6B21A8 100%)',
    glow: '0 0 10px rgba(192, 132, 252, 0.48)',
    labelColor: 'text-[#F3E8FF]',
    heavy: true,
  },
  legendary: {
    borderClass: 'border-[2px] border-[#FAD02C]',
    housingBg: 'linear-gradient(180deg, #4B3510 0%, #1B1205 100%)',
    fillGrad: 'linear-gradient(180deg, #FEF9C3 0%, #FACC15 48%, #B45309 100%)',
    glow: '0 0 12px rgba(250, 204, 21, 0.56)',
    labelColor: 'text-[#FEF08A]',
    heavy: true,
  },
};

export function computeUnitXpProgress(progress: OwnedUnitProgress, locked: boolean): {
  pct: number;
  label: string;
} {
  if (locked || !progress.unlocked) {
    return { pct: 0, label: '--' };
  }
  if (progress.level >= MAX_UNIT_LEVEL) {
    return { pct: 100, label: 'MAX' };
  }

  const pct = Math.max(10, Math.min(96, Math.round((progress.level / MAX_UNIT_LEVEL) * 100)));

  return { pct, label: `Lv.${progress.level}` };
}

export function UnitXpGauge({
  rarity,
  progress,
  locked = false,
  compact = false,
}: UnitXpGaugeProps) {
  const style = RARITY_GAUGE_STYLE[rarity];
  const { pct, label } = computeUnitXpProgress(progress, locked);
  const isDormant = locked || !progress.unlocked;

  return (
    <div
      className={`relative z-[6] -mt-[4px] w-full rounded-[4px] overflow-hidden select-none ${
        isDormant ? 'border-[1.5px] border-[#38434B]' : style.borderClass
      } ${compact ? 'px-[3px] py-[2px]' : 'px-[4px] py-[2.5px]'}`}
      style={{
        background: isDormant
          ? 'linear-gradient(180deg, #1B2328 0%, #0B1014 100%)'
          : style.housingBg,
        boxShadow: `${
          !isDormant && style.glow !== 'none' ? `${style.glow}, ` : ''
        }0 2.5px 0 #05080A, 0 5px 8px rgba(0,0,0,0.82), inset 0 1px 0 rgba(255,248,226,0.22)`,
      }}
    >
      {/* Heavy rarity corner rivets for Epic / Legendary visual weight */}
      {!compact && style.heavy && !isDormant && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[1.5px] left-[1.5px] w-[2.5px] h-[2.5px] rounded-full bg-[#FEF08A] opacity-80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[1.5px] right-[1.5px] w-[2.5px] h-[2.5px] rounded-full bg-[#FEF08A] opacity-80"
          />
        </>
      )}

      {/* Recessed Machined XP Trough */}
      <div
        className={`relative w-full rounded-[2px] bg-[#05080A] overflow-hidden ${
          compact ? 'h-[5px]' : style.heavy ? 'h-[6.5px]' : 'h-[5.5px]'
        }`}
        style={{
          boxShadow:
            'inset 0 2px 3px rgba(0,0,0,0.96), inset 0 -1px 0 rgba(255,255,255,0.12)',
        }}
      >
        {/* Glowing Liquid XP Fill */}
        {pct > 0 && (
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              background: style.fillGrad,
              boxShadow: style.heavy ? `0 0 6px ${style.glow}` : undefined,
            }}
          />
        )}

        {/* Recessed Glass Specular Reflection + Graduation Notches */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.24) 0%, transparent 48%, rgba(0,0,0,0.34) 100%)',
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/4 w-[1px] bg-black/55"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 w-[1px] bg-black/65"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3/4 w-[1px] bg-black/55"
        />
      </div>

      {/* Compact Machined Level Stamp */}
      <div
        className={`mt-[1.5px] flex items-center justify-center font-mono font-black leading-none tabular-nums ${
          compact ? 'text-[7.5px]' : 'text-[8.5px]'
        } ${isDormant ? 'text-slate-500' : style.labelColor}`}
        style={{ textShadow: '0 1px 1px #040709' }}
      >
        {label}
      </div>
    </div>
  );
}
