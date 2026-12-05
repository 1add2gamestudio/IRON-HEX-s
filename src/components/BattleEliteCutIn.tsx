import { useEffect, useState } from 'react';
import { UNITS } from '../data/units';
import type { GameCopy } from '../i18n/en';
import { spriteAtlas } from '../render/spriteAtlas';
import type { EliteRevealEvent } from '../types/game';
import { UnitBadgeSvg } from './ComicIcons';

interface BattleEliteCutInProps {
  reveal: EliteRevealEvent;
  copy: GameCopy;
}

/**
 * Plan A — "Iron Rift · Abyssal Loom" (铁幕瞬斩 · 极暗迫近):
 * Pitch-black diagonal forged-iron rift slices open the battlefield with razor-sharp
 * cold-amethyst (Epic LUCKY!) or incandescent molten-gold (Legendary SUPER LUCKY!) blade edges.
 * A colossal chiaroscuro close-up bust breaks dramatically out above the upper blade rim,
 * locks dead-still after a 2px heavy hit-stop tremor, and flashes an eye-level cold steel glint.
 * Strictly non-blocking (pointer-events-none) and triggered once on Purple/Gold tile unlock.
 */
export function BattleEliteCutIn({ reveal, copy }: BattleEliteCutInProps) {
  const isLegendary = reveal.rarity === 'legendary';
  const def = UNITS[reveal.unitId];
  const unitCopy = copy.units[reveal.unitId];

  const [cutinUrl, setCutinUrl] = useState<string | null>(() =>
    spriteAtlas.getCutInUrl(reveal.unitId)
  );

  useEffect(() => {
    setCutinUrl(spriteAtlas.getCutInUrl(reveal.unitId));
    return spriteAtlas.subscribeUiSkins(() => {
      const next = spriteAtlas.getCutInUrl(reveal.unitId);
      if (next) setCutinUrl(next);
    });
  }, [reveal.unitId]);

  const animRift = isLegendary ? 'animate-cutin-legendary' : 'animate-cutin-epic';
  const animHero = isLegendary ? 'animate-cutin-hero-legendary' : 'animate-cutin-hero-epic';
  const animVeil = isLegendary ? 'animate-cutin-veil-legendary' : 'animate-cutin-veil-epic';

  return (
    <div
      key={`cutin_${reveal.seq}`}
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-x-clip select-none"
    >
      {/* Cold Battlefield Dimming Veil — instant oppressive drop in temperature, zero click blocking */}
      <div
        className={`pointer-events-none absolute inset-0 ${animVeil}`}
        style={{
          background:
            'radial-gradient(ellipse 95% 48% at 50% 45%, rgba(2,4,7,0.68) 0%, rgba(2,4,7,0.34) 58%, rgba(2,4,7,0.12) 100%)',
        }}
      />

      {/* Centered Cut-In Stage slightly above vertical midpoint to clear top/bottom HUD */}
      <div className="relative w-full -translate-y-[4%] flex items-center justify-center">
        {/* LAYER 1: Pitch-Black Scorched-Iron Diagonal Rift (-12deg, edge-to-edge) */}
        <div className="relative w-[142%] -mx-[21%] -rotate-[12deg]">
          <div className={animRift}>
            {/* Pitch-Black Steel Void Core */}
            <div
              className={`relative w-full overflow-hidden ${
                isLegendary
                  ? 'h-[126px] bg-gradient-to-b from-[#060506]/99 via-[#030304]/99 to-[#0D0503]/98 shadow-[0_0_46px_rgba(0,0,0,0.98),0_0_24px_rgba(220,38,38,0.28),0_0_16px_rgba(245,158,11,0.25)]'
                  : 'h-[120px] bg-gradient-to-b from-[#07060B]/98 via-[#040408]/99 to-[#0D0518]/98 shadow-[0_0_40px_rgba(0,0,0,0.96),0_0_24px_rgba(147,51,234,0.35)]'
              }`}
            >
              {/* Razor-Sharp Top Energy Blade Edge */}
              <div
                className={`absolute inset-x-0 top-0 ${
                  isLegendary
                    ? 'h-[2.5px] bg-gradient-to-r from-[#9A3412] via-[#FEF3C7] to-[#F97316] shadow-[0_0_16px_#F97316,0_0_6px_#FEF08A]'
                    : 'h-[2px] bg-gradient-to-r from-[#581C87] via-[#F3E8FF] to-[#9333EA] shadow-[0_0_14px_#A855F7,0_0_4px_#FAF5FF]'
                }`}
              />

              {/* Distressed Dark Steel Grain Lines */}
              <div
                className="absolute inset-0 opacity-28"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)',
                }}
              />

              {/* Brief 140ms Molten Furnace Heat-Flash on Legendary Hit-Stop Impact */}
              {isLegendary && (
                <div
                  className="pointer-events-none absolute inset-0 animate-cutin-heatflash"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 10%, rgba(254,240,138,0.34) 45%, rgba(249,115,22,0.48) 55%, transparent 90%)',
                  }}
                />
              )}

              {/* Low Smoldering Abyssal Backlight Directly Behind Titan Shoulders */}
              <div
                className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[310px] h-[160px] rounded-full blur-2xl"
                style={{
                  background: isLegendary
                    ? 'radial-gradient(ellipse, rgba(249,115,22,0.42) 0%, rgba(180,83,9,0.24) 48%, transparent 74%)'
                    : 'radial-gradient(ellipse, rgba(147,51,234,0.48) 0%, rgba(88,28,135,0.26) 48%, transparent 74%)',
                }}
              />

              {/* Surgical High-Tension Horizontal Energy Wire Streaks */}
              <div
                className={`absolute left-[10%] right-[12%] top-[28%] h-[1px] opacity-65 ${
                  isLegendary
                    ? 'bg-gradient-to-r from-transparent via-[#FEF08A] to-transparent'
                    : 'bg-gradient-to-r from-transparent via-[#E9D5FF] to-transparent'
                }`}
              />
              <div
                className={`absolute left-[18%] right-[8%] top-[72%] h-[1px] opacity-55 ${
                  isLegendary
                    ? 'bg-gradient-to-r from-transparent via-[#F97316] to-transparent'
                    : 'bg-gradient-to-r from-transparent via-[#A855F7] to-transparent'
                }`}
              />

              {/* Sparse Lethal Drifting Cinder Sparks Inside Pitch-Black Rift (Legendary Only) */}
              {isLegendary && (
                <>
                  <span className="absolute left-[18%] top-[68%] w-3 h-[1.5px] bg-[#FEF08A] shadow-[0_0_6px_#F97316] animate-cutin-ember" />
                  <span
                    className="absolute left-[32%] top-[34%] w-2 h-[1.5px] bg-[#FB923C] shadow-[0_0_6px_#EA580C] animate-cutin-ember"
                    style={{ animationDelay: '140ms' }}
                  />
                  <span
                    className="absolute right-[24%] top-[62%] w-3.5 h-[1.5px] bg-[#FEF9C3] shadow-[0_0_8px_#F97316] animate-cutin-ember"
                    style={{ animationDelay: '90ms' }}
                  />
                  <span
                    className="absolute right-[16%] top-[32%] w-2.5 h-[1.5px] bg-[#F97316] shadow-[0_0_6px_#DC2626] animate-cutin-ember"
                    style={{ animationDelay: '220ms' }}
                  />
                  <span
                    className="absolute left-[58%] top-[78%] w-2 h-[1.5px] bg-[#FDE047] shadow-[0_0_6px_#F97316] animate-cutin-ember"
                    style={{ animationDelay: '180ms' }}
                  />
                </>
              )}

              {/* Cold Steel Blade Sheen Sweep */}
              <div
                className={`absolute inset-y-0 left-0 w-[22%] animate-cutin-sheen ${
                  isLegendary
                    ? 'bg-gradient-to-r from-transparent via-[#FEF3C7]/34 to-transparent'
                    : 'bg-gradient-to-r from-transparent via-[#E9D5FF]/30 to-transparent'
                }`}
              />
            </div>

            {/* Sleek Brushed Forged-Steel Bottom Accent Strip (24px) */}
            <div
              className={`relative w-full h-[24px] -mt-[1px] ${
                isLegendary
                  ? 'bg-gradient-to-r from-[#1A0803] via-[#C2410C] to-[#140602] border-t-[1.5px] border-[#FEF08A] border-b-[2px] border-[#030406] shadow-[0_6px_18px_rgba(0,0,0,0.95)]'
                  : 'bg-gradient-to-r from-[#140626] via-[#6D28D9] to-[#120521] border-t-[1.5px] border-[#E9D5FF] border-b-[2px] border-[#050608] shadow-[0_6px_18px_rgba(0,0,0,0.92)]'
              }`}
            />
          </div>
        </div>

        {/* LAYER 2: COLOSSAL Chiaroscuro Close-Up Bust Breaking Out Above the Rift (Bottom Clipped Along Exact -12deg Slope!) */}
        <div
          className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center ${animHero}`}
        >
          {cutinUrl ? (
            <div
              className="relative -translate-y-[12%] flex items-end justify-center"
              style={{
                // Top is completely unclipped (-120%) so head/crown/cannon/shoulders loom MASSIVELY out of the UI;
                // Bottom edge follows the exact -12deg diagonal blade slope of the pitch-black rift!
                clipPath: 'polygon(-30% -120%, 130% -120%, 130% 77%, -30% 101%)',
              }}
            >
              <img
                src={cutinUrl}
                alt={unitCopy.name}
                referrerPolicy="no-referrer"
                className={`w-auto object-contain ${
                  isLegendary
                    ? 'h-[282px] max-w-[86vw]'
                    : 'h-[268px] max-w-[82vw]'
                }`}
                style={{
                  filter: isLegendary
                    ? 'contrast(1.1) brightness(0.97) drop-shadow(0 0 15px rgba(249,115,22,0.52)) drop-shadow(0 12px 20px rgba(0,0,0,0.98))'
                    : 'contrast(1.12) brightness(0.94) drop-shadow(0 0 14px rgba(147,51,234,0.52)) drop-shadow(0 12px 20px rgba(0,0,0,0.98))',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.85) 84%, transparent 100%)',
                  maskImage:
                    'linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.85) 84%, transparent 100%)',
                }}
              />
            </div>
          ) : (
            <div className="-translate-y-[8%] scale-125">
              <UnitBadgeSvg unitId={reveal.unitId} size={128} rank={0} />
            </div>
          )}
        </div>

        {/* LAYER 2.5: Razor Eye-Level Cold Steel Glint Slash Across Hero Visor/Eyes */}
        <div className="pointer-events-none absolute inset-x-0 z-25 flex items-center justify-center -rotate-[12deg] -translate-y-[34px]">
          <div
            className={`w-[120%] h-[2px] animate-cutin-eyeflash ${
              isLegendary
                ? 'bg-gradient-to-r from-transparent via-[#FFFBEB] to-transparent shadow-[0_0_16px_#FDE047,0_0_6px_#FFFBEB]'
                : 'bg-gradient-to-r from-transparent via-[#FAF5FF] to-transparent shadow-[0_0_16px_#C084FC,0_0_6px_#FAF5FF]'
            }`}
          />
        </div>

        {/* LAYER 3: Stark Brutalist Tactical Typography (Synchronized -12deg, Zero Stars, Zero Clutter) */}
        <div className="pointer-events-none absolute inset-x-0 z-30 flex items-center justify-center -rotate-[12deg]">
          <div className={`w-full flex items-center justify-center ${animRift}`}>
            <div className={`relative w-full max-w-[396px] ${isLegendary ? 'h-[149px]' : 'h-[143px]'}`}>
              {/* Upper-Right Cold Military Unit Designation Perched on the Top Blade Edge */}
              <div className="absolute right-2.5 -top-4 text-right animate-cutin-stamp">
                <div
                  className={`font-display font-black italic tracking-wider leading-none whitespace-nowrap ${
                    isLegendary
                      ? 'text-[27px] text-[#FEF3C7] [text-shadow:-2px_-2px_0_#07080A,2px_-2px_0_#07080A,-2px_2px_0_#07080A,2px_2px_0_#07080A,0_4px_0_#040507,0_0_14px_rgba(217,119,6,0.75)]'
                      : 'text-[26px] text-[#F8FAFC] [text-shadow:-2px_-2px_0_#07080A,2px_-2px_0_#07080A,-2px_2px_0_#07080A,2px_2px_0_#07080A,0_4px_0_#040507,0_0_14px_rgba(147,51,234,0.78)]'
                  }`}
                >
                  {unitCopy.name}
                </div>
                <div
                  className={`ml-auto mt-1 h-[2px] w-16 ${
                    isLegendary
                      ? 'bg-gradient-to-l from-[#FDE047] to-transparent'
                      : 'bg-gradient-to-l from-[#C084FC] to-transparent'
                  }`}
                />
              </div>

              {/* Lower-Left Engraved Metallic English Stamp: LUCKY! / SUPER LUCKY! */}
              <div className="absolute left-3 bottom-[25px] text-left animate-cutin-stamp">
                <div
                  className={`font-display font-black italic uppercase tracking-[0.06em] leading-none whitespace-nowrap ${
                    isLegendary
                      ? 'text-[29px] text-[#FEF9C3] [text-shadow:-2px_-2px_0_#1A0902,2px_-2px_0_#1A0902,-2px_2px_0_#1A0902,2px_2px_0_#1A0902,0_4px_0_#030406,0_0_14px_rgba(245,158,11,0.72)]'
                      : 'text-[31px] text-[#F3E8FF] [text-shadow:-2px_-2px_0_#120424,2px_-2px_0_#120424,-2px_2px_0_#120424,2px_2px_0_#120424,0_4px_0_#030406,0_0_14px_rgba(168,85,247,0.75)]'
                  }`}
                >
                  {isLegendary ? 'SUPER LUCKY!' : 'LUCKY!'}
                </div>
              </div>

              {/* Minimalist Tactical Dossier Line Inside the Brushed 24px Bottom Strip */}
              <div className="absolute left-3.5 bottom-0 h-[24px] flex items-center animate-cutin-stamp">
                <span
                  className={`font-mono font-black uppercase tracking-[0.16em] text-[10.5px] leading-none whitespace-nowrap ${
                    isLegendary
                      ? 'text-[#FEF3C7] [text-shadow:0_1px_2px_#000]'
                      : 'text-[#F3E8FF] [text-shadow:0_1px_2px_#000]'
                  }`}
                >
                  {copy.rarity[reveal.rarity]} // {copy.unitClass[def.unitClass]}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
