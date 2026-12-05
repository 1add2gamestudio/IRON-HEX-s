import { useEffect, useState } from 'react';
import { UNITS } from '../data/units';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { GachaPullResult } from '../types/game';
import { CoinIcon, CrystalIcon, UnitBadgeSvg } from './ComicIcons';
import { UnitRankCrestSvg } from './RankEmblems';

interface GachaSpotlightModalProps {
  drops: GachaPullResult[];
  copy: GameCopy;
  onFinish: () => void;
}

export function GachaSpotlightModal({ drops, copy, onFinish }: GachaSpotlightModalProps) {
  const [index, setIndex] = useState(0);
  const current = drops[index];
  const isLegendary = current?.rarity === 'legendary';
  const hasMore = index + 1 < drops.length;

  useEffect(() => {
    if (!current) return;
    if (current.rarity === 'legendary') {
      audioEngine.play('legendary');
      hapticsEngine.trigger('celebration');
    } else {
      audioEngine.play('epic_reveal');
      hapticsEngine.trigger('success');
    }
  }, [index, current?.unitId, current?.rarity]);

  if (!current) return null;

  const def = UNITS[current.unitId];
  const unitCopy = copy.units[current.unitId];

  const handleNext = () => {
    audioEngine.play('click');
    hapticsEngine.trigger('light');
    if (hasMore) {
      setIndex((prev) => prev + 1);
    } else {
      onFinish();
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-4 safe-pt safe-pb overflow-hidden ${
        isLegendary
          ? 'bg-[radial-gradient(circle_at_50%_42%,rgba(120,66,8,0.96)_0%,rgba(22,12,4,0.97)_55%,rgba(5,7,10,0.99)_100%)]'
          : 'bg-[radial-gradient(circle_at_50%_42%,rgba(76,29,149,0.95)_0%,rgba(18,10,34,0.97)_58%,rgba(5,7,11,0.99)_100%)]'
      }`}
    >
      {/* Rotating Radiant Sunburst Rays (Legendary spins faster & brighter) */}
      <div
        key={`rays_${index}`}
        className={`pointer-events-none absolute w-[680px] h-[680px] rounded-full ${
          isLegendary ? 'animate-spotlight-rays-fast opacity-55' : 'animate-spotlight-rays opacity-35'
        }`}
        style={{
          background: isLegendary
            ? 'repeating-conic-gradient(from 0deg, rgba(250,204,21,0.5) 0deg 10deg, transparent 10deg 28deg)'
            : 'repeating-conic-gradient(from 0deg, rgba(192,132,252,0.44) 0deg 12deg, transparent 12deg 36deg)',
        }}
      />

      {/* Expanding Shockwave Rings on Reveal Slam */}
      <div
        key={`wave1_${index}`}
        className={`pointer-events-none absolute w-56 h-56 rounded-full border-[4px] animate-gold-shockwave ${
          isLegendary ? 'border-[#FDE047]' : 'border-[#D8B4FE]'
        }`}
      />
      {isLegendary && (
        <div
          key={`wave2_${index}`}
          className="pointer-events-none absolute w-64 h-64 rounded-full border-[3px] border-[#FB923C] animate-gold-shockwave-delay"
        />
      )}

      {/* Top-Right Skip Control for multi-drop 10-pulls */}
      <div className="absolute top-3 right-3 z-20 safe-pt">
        <button
          type="button"
          onClick={() => {
            audioEngine.play('click');
            onFinish();
          }}
          className="comic-btn-steel px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-extrabold text-slate-200 whitespace-nowrap cursor-pointer"
        >
          {copy.armory.spotlightSkip} ({index + 1}/{drops.length})
        </button>
      </div>

      {/* Main Spotlight Card */}
      <div
        key={`card_${index}`}
        className={`relative z-10 w-full animate-spotlight-slam flex flex-col items-center text-center ${
          isLegendary ? 'max-w-[366px] space-y-3.5' : 'max-w-[336px] space-y-3'
        }`}
      >
        {/* Dramatic Rarity Title Header */}
        <div className="space-y-1">
          <div
            className={`font-display font-black tracking-[0.16em] uppercase comic-text-stroke ${
              isLegendary
                ? 'text-[30px] leading-none text-[#FEF08A] drop-shadow-[0_0_20px_rgba(250,204,21,0.85)]'
                : 'text-[23px] leading-none text-[#E9D5FF] drop-shadow-[0_0_16px_rgba(168,85,247,0.8)]'
            }`}
          >
            ★ {isLegendary ? copy.armory.spotlightLegendTitle : copy.armory.spotlightEpicTitle} ★
          </div>
          <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-wide text-slate-200/95">
            <span className={isLegendary ? 'text-amber-300' : 'text-purple-300'}>
              {copy.rarity[current.rarity]}
            </span>
            <span className="text-slate-500">·</span>
            <span>{copy.unitClass[def.unitClass]}</span>
            <UnitRankCrestSvg rarity={current.rarity} rank={0} size={24} />
          </div>
        </div>

        {/* Centerpiece Hero Portrait Frame (Legendary is noticeably larger & grander!) */}
        <div
          className={`relative flex items-center justify-center rounded-2xl border-[3px] ${
            isLegendary
              ? 'p-5 bg-gradient-to-b from-[#3E2406]/95 via-[#1C1207]/95 to-[#0D0A06]/95 border-[#FACC15] shadow-[0_0_44px_rgba(250,204,21,0.55),0_10px_28px_rgba(0,0,0,0.85)]'
              : 'p-4 bg-gradient-to-b from-[#2B154A]/95 via-[#170E28]/95 to-[#0C0914]/95 border-[#C084FC] shadow-[0_0_32px_rgba(168,85,247,0.48),0_10px_24px_rgba(0,0,0,0.85)]'
          }`}
        >
          {/* Ambient pulsing halo inside portrait pedestal */}
          <div
            className={`pointer-events-none absolute inset-3 rounded-full blur-xl unit-core-pulse ${
              isLegendary ? 'bg-amber-400/35' : 'bg-purple-500/35'
            }`}
          />
          <div className="relative z-10">
            <UnitBadgeSvg
              unitId={current.unitId}
              size={isLegendary ? 156 : 124}
              rank={0}
            />
          </div>
        </div>

        {/* Unit Name, Role & Power Stat Plaque */}
        <div
          className={`w-full rounded-2xl border-2 px-4 py-3 space-y-2.5 ${
            isLegendary
              ? 'bg-[#171108]/95 border-[#D4AF5A]/80'
              : 'bg-[#130E20]/95 border-[#A855F7]/75'
          }`}
        >
          <div>
            <h3
              className={`font-display font-black tracking-wide comic-text-stroke ${
                isLegendary ? 'text-[28px] text-[#FAD02C]' : 'text-[23px] text-white'
              }`}
            >
              {unitCopy.name}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5 leading-snug">{unitCopy.role}</p>
          </div>

          {/* Crisp 3-Stat Readout (zero pills, clean tabular numbers) */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-xs font-mono font-bold tabular-nums">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-sans text-slate-400">{copy.squad.hp}</span>
              <span className="text-emerald-300 text-sm">{def.baseHp}</span>
            </div>
            <div className="flex flex-col items-center border-x border-white/10">
              <span className="text-[10px] font-sans text-slate-400">
                {def.healsAllies ? copy.squad.heal : copy.squad.atk}
              </span>
              <span className={def.healsAllies ? 'text-teal-300 text-sm' : 'text-amber-300 text-sm'}>
                {def.baseAtk}
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-sans text-slate-400">{copy.squad.rng}</span>
              <span className="text-sky-300 text-sm">{def.range.toFixed(1)}</span>
            </div>
          </div>

          {/* New / Duplicate Rank Card Status + Bonus Currencies */}
          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs tabular-nums">
            <span
              className={`font-extrabold ${
                current.isNew
                  ? 'text-[#FAD02C]'
                  : current.storedCopy
                    ? 'text-emerald-300'
                    : 'text-cyan-300'
              }`}
            >
              {current.isNew
                ? `★ ${copy.armory.newUnit}`
                : current.storedCopy
                  ? copy.armory.copyStored
                  : copy.armory.overflowRefund}
            </span>
            <span className="flex items-center gap-2 font-mono font-bold">
              <span className="flex items-center gap-0.5 text-amber-300">
                <CoinIcon className="w-3.5 h-3.5" />+{current.bonusCoins}
              </span>
              {current.refundCrystals > 0 && (
                <span className="flex items-center gap-0.5 text-cyan-300">
                  <CrystalIcon className="w-3.5 h-3.5" />+{current.refundCrystals}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Primary Continue / Next CTA */}
        <button
          type="button"
          onClick={handleNext}
          className={`w-full px-4 py-3.5 min-h-[48px] rounded-xl font-display font-black text-lg tracking-wider whitespace-nowrap cursor-pointer ${
            isLegendary
              ? 'comic-btn-hazard'
              : 'bg-gradient-to-b from-[#A855F7] to-[#6B21A8] border-2 border-[#090D0F] text-white shadow-[0_4px_0_#090D0F] hover:brightness-110 active:translate-y-0.5'
          }`}
        >
          {hasMore ? copy.armory.spotlightNext : copy.armory.spotlightContinue}
        </button>
      </div>
    </div>
  );
}
