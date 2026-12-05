import { Lock, X } from 'lucide-react';
import { FEATURES } from '../config/features';
import { formatStageCode } from '../data/stages';
import { RARITY_SLOTS, UNIT_LIST, UNITS } from '../data/units';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import { RARITY_COLORS } from '../render/palette';
import type { Rarity, SaveData, StageDef, UnitId } from '../types/game';
import { CoinIcon, CrystalIcon, LobbyEmblemIcon, UnitBadgeSvg } from './ComicIcons';

const SELECTED_CARD_STYLE: Record<
  Rarity,
  { cardClass: string; sealClass: string; nameClass: string }
> = {
  common: {
    cardClass: 'comic-card-selected comic-card-selected-common',
    sealClass: 'bg-[#1E293B] border-[#E2E8F0] text-[#F8FAFC]',
    nameClass: 'text-[#F8FAFC]',
  },
  rare: {
    cardClass: 'comic-card-selected comic-card-selected-rare',
    sealClass: 'bg-[#0C2D4D] border-[#7DD3FC] text-[#E0F2FE]',
    nameClass: 'text-[#E0F2FE]',
  },
  epic: {
    cardClass: 'comic-card-selected comic-card-selected-epic',
    sealClass: 'bg-[#2E1054] border-[#D8B4FE] text-[#F3E8FF]',
    nameClass: 'text-[#F3E8FF]',
  },
  legendary: {
    cardClass: 'comic-card-selected comic-card-selected-legendary',
    sealClass: 'bg-[#451A03] border-[#FDE047] text-[#FEF9C3]',
    nameClass: 'text-[#FEF9C3]',
  },
};

interface PreMatchModalProps {
  stage: StageDef;
  save: SaveData;
  copy: GameCopy;
  crateLoaded: boolean;
  onToggleUnit: (id: UnitId) => void;
  onRequestCrateAd: () => void;
  onLaunch: () => void;
  onClose: () => void;
}

export function PreMatchModal({
  stage,
  save,
  copy,
  crateLoaded,
  onToggleUnit,
  onRequestCrateAd,
  onLaunch,
  onClose,
}: PreMatchModalProps) {
  const maxSlots = RARITY_SLOTS.length;
  const unlockedUnits = UNIT_LIST.filter((u) => save.units[u.id]?.unlocked);
  const showLossCrate = FEATURES.ENABLE_ADS && save.consecutiveLosses >= 2;
  const isFirstClear = stage.id > save.highestClearedStage;

  return (
    <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-3 safe-pt safe-pb">
      <div className="comic-panel-brass rounded-2xl w-full max-w-[390px] max-h-[82vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono text-amber-300">
              {copy.lobby.stagePrefix} {formatStageCode(stage)} · {copy.zones[stage.zoneIndex]}
            </div>
            <h2 className="font-display text-xl font-extrabold text-white tracking-wide">
              {copy.preMatch.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="comic-btn-steel w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          {/* Enemy Intel + Rewards */}
          <div className="comic-panel rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">{copy.preMatch.enemyIntel}</span>
              <span className="font-mono text-slate-400">
                {copy.topologies[stage.topology]} · {stage.matchSeconds}s
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {stage.enemyDeck.map((uid) => (
                <div key={uid} className="flex items-center gap-1.5 bg-[#0E1519] px-2 py-1 rounded border border-white/10">
                  <UnitBadgeSvg unitId={uid} size={24} />
                  <span className="text-[11px] text-slate-200">{copy.units[uid].name}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs tabular-nums">
              <span className="text-slate-400">{copy.preMatch.stageRewards}</span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 text-amber-300 font-bold">
                  <CoinIcon className="w-3.5 h-3.5" />+{stage.rewardCoins}
                </span>
                {isFirstClear && (
                  <span className="flex items-center gap-1 text-cyan-300 font-bold">
                    <CrystalIcon className="w-3.5 h-3.5" />+{stage.firstClearCrystals} ({copy.preMatch.firstClearBonus})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Active 4-Rarity-Slot Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">{copy.preMatch.selectSquad}</span>
              <span className="font-mono text-amber-300 tabular-nums">
                {save.activeDeck.length} / {maxSlots}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {RARITY_SLOTS.map((rarity) => {
                const equippedId = save.activeDeck.find((id) => UNITS[id]?.rarity === rarity);
                const rCol = RARITY_COLORS[rarity];
                return (
                  <div
                    key={rarity}
                    className="rounded-lg bg-[#0D1418] border p-1.5 flex flex-col items-center gap-1 min-w-0"
                    style={{
                      borderColor: equippedId ? rCol.border : 'rgba(148,163,184,0.22)',
                    }}
                  >
                    <span
                      className="text-[9px] font-extrabold tracking-wide"
                      style={{ color: rCol.text }}
                    >
                      {copy.rarity[rarity]}
                    </span>
                    {equippedId ? (
                      <UnitBadgeSvg
                        unitId={equippedId}
                        size={36}
                        xpGauge={save.units[equippedId]}
                        disableAnimation
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-[#090E11] border border-dashed border-slate-700 flex items-center justify-center">
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-[10px] font-semibold text-emerald-300/95 leading-snug">
              {copy.preMatch.tapToSwapHint}
            </div>
            <div className="text-[9.5px] font-mono text-amber-200/90 tabular-nums leading-snug">
              {copy.squad.barracksOddsShort}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {unlockedUnits.map((u) => {
                const active = save.activeDeck.includes(u.id);
                const prog = save.units[u.id];
                const sel = SELECTED_CARD_STYLE[u.rarity];
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      audioEngine.play('click');
                      hapticsEngine.trigger('selection');
                      onToggleUnit(u.id);
                    }}
                    className={`relative px-2 py-2.5 flex flex-col items-center gap-1.5 cursor-pointer transition-transform duration-100 active:translate-y-0.5 ${
                      active ? `${sel.cardClass} -translate-y-0.5` : 'comic-btn-steel opacity-75'
                    }`}
                  >
                    {active && (
                      <span
                        className={`absolute -top-1.5 -right-1 z-20 w-5 h-5 rounded-full border-[1.5px] text-[10px] font-black flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${sel.sealClass}`}
                      >
                        ✓
                      </span>
                    )}
                    <div className="relative z-10">
                      <UnitBadgeSvg unitId={u.id} size={52} xpGauge={prog} />
                    </div>
                    <span
                      className={`relative z-10 text-[10.5px] font-black truncate max-w-full leading-tight comic-text-stroke ${
                        active ? sel.nameClass : 'text-[#CBD5E1]'
                      }`}
                    >
                      {copy.units[u.id].name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2+ Loss Streak Voluntary Supply Crate */}
          {showLossCrate && (
            <div className="comic-panel-brass p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="game-gauge w-11 h-11 flex items-center justify-center shrink-0">
                  <LobbyEmblemIcon kind="chest" className="w-7 h-7" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#FFE59B] comic-text-stroke truncate">
                    {copy.preMatch.supplyCrateTitle}
                  </div>
                  <div className="text-[10.5px] font-semibold text-slate-200 leading-snug mt-0.5">
                    {copy.preMatch.supplyCrateDesc}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={crateLoaded}
                onClick={onRequestCrateAd}
                className={`px-4 py-2 text-[11px] font-black whitespace-nowrap shrink-0 cursor-pointer ${
                  crateLoaded ? 'comic-btn-steel text-emerald-300' : 'comic-btn-hazard'
                }`}
              >
                {crateLoaded ? copy.preMatch.crateReady : copy.preMatch.watchAdCrate}
              </button>
            </div>
          )}
        </div>

        {/* Launch CTA */}
        <div className="p-4 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              audioEngine.play('flip');
              hapticsEngine.trigger('medium');
              onLaunch();
            }}
            className="comic-btn-hazard w-full px-4 py-3.5 rounded-xl font-display font-extrabold text-xl tracking-wider cursor-pointer"
          >
            {copy.preMatch.startBattle}
          </button>
        </div>
      </div>
    </div>
  );
}
