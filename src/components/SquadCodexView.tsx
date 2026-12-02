import { ArrowUpCircle, Lock } from 'lucide-react';
import { CODEX_MILESTONES } from '../data/rewards';
import {
  getKeepStats,
  getUnitRankLabel,
  getUnitScaledStats,
  KEEP_UPGRADE_COINS,
  MAX_KEEP_LEVEL,
  MAX_UNIT_RANK,
  RARITY_SLOTS,
  UNIT_LIST,
  UNITS,
} from '../data/units';
import { canPromoteUnit, getUnitUpgradeCost, getUnlockedUnitCount } from '../core/metaRules';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import { RARITY_COLORS } from '../render/palette';
import type { SaveData, UnitId, UnitRank } from '../types/game';
import { CoinIcon, CoreIcon, CrystalIcon, UnitBadgeSvg } from './ComicIcons';
import { UnitRankCrestSvg } from './RankEmblems';
import { TactileUnitCard } from './TactileUnitCard';

interface SquadCodexViewProps {
  save: SaveData;
  copy: GameCopy;
  onToggleDeck: (id: UnitId) => void;
  onUpgradeUnit: (id: UnitId) => void;
  onPromoteUnit: (id: UnitId) => void;
  onUpgradeKeep: () => void;
  onClaimCodex: (count: number) => void;
  onGoArmory: () => void;
}

export function SquadCodexView({
  save,
  copy,
  onToggleDeck,
  onUpgradeUnit,
  onPromoteUnit,
  onUpgradeKeep,
  onClaimCodex,
  onGoArmory,
}: SquadCodexViewProps) {
  const maxSlots = RARITY_SLOTS.length;
  const keepStats = getKeepStats(save.keepLevel);
  const keepCost = save.keepLevel < MAX_KEEP_LEVEL ? KEEP_UPGRADE_COINS[save.keepLevel] : null;
  const unlockedCount = getUnlockedUnitCount(save);

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(92px+var(--safe-bottom))] pt-2 space-y-3.5">
      {/* Core Reactor Upgrade Card */}
      <div className="comic-panel-brass rounded-xl p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#10181C] border-2 border-[#090D0F] flex items-center justify-center shrink-0">
            <CoreIcon className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-amber-300 truncate">
              {copy.squad.keepUpgrade} · Lv.{save.keepLevel}
            </div>
            <div className="text-[11px] font-mono text-slate-300 tabular-nums">
              {copy.squad.hp} {keepStats.maxHp} · +{keepStats.passiveIncome}g/s
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!keepCost || save.coins < keepCost}
          onClick={() => {
            audioEngine.play('coin');
            hapticsEngine.trigger('medium');
            onUpgradeKeep();
          }}
          className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
            !keepCost
              ? 'bg-slate-800 text-slate-400 cursor-default'
              : save.coins >= keepCost
                ? 'comic-btn-hazard'
                : 'bg-slate-800/80 text-slate-500 border border-white/10 cursor-not-allowed'
          }`}
        >
          {keepCost ? (
            <>
              <CoinIcon className="w-3.5 h-3.5" />
              <span className="tabular-nums">{keepCost}</span>
            </>
          ) : (
            copy.squad.maxed
          )}
        </button>
      </div>

      {/* Codex Collection Bar & Milestones */}
      <div className="comic-panel rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-white">{copy.squad.codexTitle}</span>
          <span className="font-mono text-amber-300 tabular-nums">
            {unlockedCount} / {UNIT_LIST.length} {copy.squad.codexProgress}
          </span>
        </div>
        <div className="w-full h-2 rounded-sm bg-[#090D0F] overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all"
            style={{ width: `${(unlockedCount / UNIT_LIST.length) * 100}%` }}
          />
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {CODEX_MILESTONES.map((m) => {
            const claimed = save.claimedCodexMilestones.includes(m.count);
            const ready = unlockedCount >= m.count && !claimed;
            return (
              <button
                key={m.count}
                type="button"
                disabled={!ready}
                onClick={() => {
                  audioEngine.play('coin');
                  hapticsEngine.trigger('success');
                  onClaimCodex(m.count);
                }}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-bold flex flex-col items-center border tabular-nums cursor-pointer ${
                  ready
                    ? 'bg-amber-400 text-[#090D0F] border-[#090D0F]'
                    : claimed
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30 cursor-default'
                      : 'bg-[#0E1519] text-slate-400 border-white/10 cursor-default'
                }`}
              >
                <span>{m.count}/12</span>
                <span className="flex items-center gap-0.5">
                  <CrystalIcon className="w-2.5 h-2.5" />
                  {claimed ? '✓' : m.reward.crystals}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active 4-Rarity-Slot Deck Summary */}
      <div className="comic-panel rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-100">{copy.squad.activeDeck}</span>
          <span className="font-mono text-emerald-300 tabular-nums">
            {save.activeDeck.length} / {maxSlots} {copy.lobby.slotsUnlocked}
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
                  className="text-[9.5px] font-extrabold tracking-wide"
                  style={{ color: rCol.text }}
                >
                  {copy.rarity[rarity]}
                </span>
                {equippedId ? (
                  <>
                    <UnitBadgeSvg
                      unitId={equippedId}
                      size={40}
                      xpGauge={save.units[equippedId]}
                      disableAnimation
                    />
                    <span className="text-[9.5px] font-bold text-slate-100 truncate max-w-full leading-tight">
                      {copy.units[equippedId].name}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-lg bg-[#090E11] border border-dashed border-slate-700 flex items-center justify-center">
                      <Lock className="w-4 h-4 text-slate-500" />
                    </div>
                    <span className="text-[9.5px] font-semibold text-slate-500 leading-tight">
                      {copy.squad.slotLockedHint}
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-[10px] text-slate-300 leading-snug">
          {copy.squad.raritySlotsHint}
        </div>
        <div className="text-[9.5px] font-mono text-amber-200/90 tabular-nums leading-snug border-t border-white/10 pt-1.5">
          {copy.squad.barracksOddsShort}
        </div>
      </div>

      {/* 12-Unit Roster Grid */}
      <div className="space-y-2.5">
        {UNIT_LIST.map((def) => {
          const prog = save.units[def.id];
          const inDeck = save.activeDeck.includes(def.id);
          const scaled = getUnitScaledStats(def.id, prog.level, prog.rank);
          const cost = prog.unlocked ? getUnitUpgradeCost(prog.level) : null;
          const canUpgrade = cost !== null && save.coins >= cost.coins;
          const copies = prog.copies ?? 0;
          const canPromote = canPromoteUnit(save, def.id);
          const curRankLabel = getUnitRankLabel(def.rarity, prog.rank);
          const nextRankLabel =
            prog.rank < MAX_UNIT_RANK
              ? getUnitRankLabel(def.rarity, (prog.rank + 1) as UnitRank)
              : null;
          const rCol = RARITY_COLORS[def.rarity];

          return (
            <TactileUnitCard
              key={def.id}
              rarity={def.rarity}
              locked={!prog.unlocked}
              equipped={inDeck}
              className="p-3"
            >
              <div className="w-full flex items-center gap-3">
                <UnitBadgeSvg
                  unitId={def.id}
                  size={62}
                  locked={!prog.unlocked}
                  xpGauge={prog}
                />

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-white truncate">
                      {copy.units[def.id].name}
                    </span>
                    <span
                      className="text-[10px] font-semibold"
                      style={{ color: rCol.text }}
                    >
                      {copy.rarity[def.rarity]}
                    </span>
                    <span
                      className="text-[10px] font-bold"
                      style={{
                        color:
                          def.unitClass === 'healer'
                            ? '#6EE7B7'
                            : def.unitClass === 'ranged'
                              ? '#7DD3FC'
                              : '#FCA5A5',
                      }}
                    >
                      · {copy.unitClass[def.unitClass]}
                    </span>
                    {prog.unlocked && (
                      <span className="text-[10px] font-mono text-amber-300 tabular-nums">
                        Lv.{prog.level}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{copy.units[def.id].role}</div>
                  <div className="text-[10px] font-mono text-slate-300 tabular-nums">
                    {copy.squad.hp} {scaled.hp} · {copy.squad.atk} {scaled.atk} · ×{def.squadSize}
                    {prog.unlocked && prog.rank >= MAX_UNIT_RANK ? (
                      <span className="text-amber-300 font-bold"> · {copy.squad.atkSpdBoost}</span>
                    ) : null}
                  </div>
                  {prog.unlocked && (
                    <div className="text-[10px] font-mono tabular-nums flex items-center gap-1.5 pt-0.5">
                      <UnitRankCrestSvg rarity={def.rarity} rank={prog.rank} size={27} />
                      {prog.rank < MAX_UNIT_RANK ? (
                        <span className={copies > 0 ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                          {copy.squad.copiesOwned}: {copies}/1
                        </span>
                      ) : (
                        <span className="text-amber-300 font-bold">{copy.squad.rankMaxTag}</span>
                      )}
                    </div>
                  )}
                </div>

                {prog.unlocked ? (
                  <div className="flex flex-col gap-1.5 shrink-0 min-w-[78px]">
                    <button
                      type="button"
                      disabled={inDeck}
                      onClick={() => {
                        if (inDeck) return;
                        audioEngine.play('click');
                        hapticsEngine.trigger('light');
                        onToggleDeck(def.id);
                      }}
                      className={`px-2.5 py-1.5 text-[10.5px] font-black tracking-wide whitespace-nowrap flex items-center justify-center gap-1 ${
                        inDeck ? 'comic-btn-deployed cursor-default' : 'comic-btn-steel cursor-pointer'
                      }`}
                    >
                      {inDeck && (
                        <svg
                          viewBox="0 0 16 16"
                          className="relative z-10 w-3 h-3 shrink-0 drop-shadow-[0_1px_1px_rgba(4,18,10,0.95)]"
                          aria-hidden="true"
                        >
                          <circle
                            cx="8"
                            cy="8"
                            r="6.5"
                            fill="#123820"
                            stroke="#86EFAC"
                            strokeWidth="1.5"
                          />
                          <path
                            d="M4.8 8.2L7 10.4L11.4 5.8"
                            fill="none"
                            stroke="#FEF08A"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      <span className="relative z-10">
                        {inDeck ? copy.squad.equipped : copy.squad.swapBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={() => {
                        audioEngine.play('coin');
                        hapticsEngine.trigger('medium');
                        onUpgradeUnit(def.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 tabular-nums cursor-pointer ${
                        !cost
                          ? 'bg-slate-800 text-slate-400 cursor-default'
                          : canUpgrade
                            ? 'comic-btn-hazard'
                            : 'bg-slate-800/80 text-slate-500 border border-white/10 cursor-not-allowed'
                      }`}
                    >
                      {!cost ? (
                        copy.squad.maxed
                      ) : (
                        <>
                          <CoinIcon className="w-3 h-3" />
                          <span>{cost.coins}</span>
                        </>
                      )}
                    </button>

                    {nextRankLabel && (
                      <button
                        type="button"
                        disabled={!canPromote}
                        onClick={() => {
                          audioEngine.play(def.rarity === 'legendary' ? 'legendary' : 'victory');
                          hapticsEngine.trigger('success');
                          onPromoteUnit(def.id);
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1 whitespace-nowrap tabular-nums ${
                          canPromote
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051B11] border-2 border-[#090D0F] shadow-[0_2px_0_#090D0F] hover:brightness-110 active:translate-y-0.5 cursor-pointer'
                            : 'bg-[#0E1519] text-slate-500 border border-white/10 cursor-not-allowed'
                        }`}
                      >
                        <ArrowUpCircle className="w-3 h-3 shrink-0" />
                        <span>
                          {canPromote
                            ? `${copy.squad.promoteBtn} ${curRankLabel}→${nextRankLabel}`
                            : `${copy.squad.promoteBtn} ${copies}/1`}
                        </span>
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.play('click');
                      onGoArmory();
                    }}
                    className="comic-btn-steel px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-cyan-300 shrink-0 cursor-pointer"
                  >
                    {copy.squad.getInArmory}
                  </button>
                )}
              </div>
            </TactileUnitCard>
          );
        })}
      </div>
    </div>
  );
}
