import { memo } from 'react';
import type { GameCopy } from '../i18n/en';
import type { BattleSnapshot, OwnedUnitProgress, SaveData, UnitId } from '../types/game';
import { AnalogGaugeDial, CoinIcon, UnitBadgeSvg } from './ComicIcons';

interface BattleBottomHudProps {
  snap: BattleSnapshot;
  save: SaveData;
  copy: GameCopy;
}

const BattleSquadRail = memo(function BattleSquadRail({
  activeDeck,
  units,
  tapToFlipLabel,
}: {
  activeDeck: UnitId[];
  units: Record<UnitId, OwnedUnitProgress>;
  tapToFlipLabel: string;
}) {
  if (activeDeck.length === 0) return null;
  return (
    <div className="comic-panel px-2.5 py-1.5 w-full max-w-[376px] flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 overflow-x-auto">
        {activeDeck.map((uid) => (
          <UnitBadgeSvg
            key={uid}
            unitId={uid}
            size={40}
            xpGauge={units[uid]}
            disableAnimation
          />
        ))}
      </div>
      <div className="game-gauge px-2 py-1 text-[9.5px] font-bold text-[#FFE59B] max-w-[92px] text-center leading-tight shrink-0">
        {tapToFlipLabel}
      </div>
    </div>
  );
});

export function BattleBottomHud({ snap, save, copy }: BattleBottomHudProps) {
  return (
    <div className="battle-hud-fast pointer-events-none absolute bottom-0 inset-x-0 px-2.5 safe-pb flex flex-col items-center gap-1.5 z-10">
      {/* Memoized Active Battle Squad Rail (never re-renders on gold ticks, zero blur filters) */}
      <BattleSquadRail
        activeDeck={save.activeDeck}
        units={save.units}
        tapToFlipLabel={copy.battle.tapToFlip}
      />

      {/* Riveted Brass Boiler Console (Live Gold + Analog Pressure Dial) */}
      <div className="comic-panel p-1 w-full max-w-[376px]">
        <div className="iron-brass-console w-full px-2.5 py-1.5 flex items-center justify-between gap-2 tabular-nums">
          <AnalogGaugeDial valuePct={Math.min(100, (snap.playerGold / 250) * 100)} />

          <div className="flex-1 flex items-center justify-center gap-2 game-gauge px-3 py-1">
            <CoinIcon className="w-6 h-6" />
            <span className="font-display font-black text-2xl text-[#FFE588] comic-text-stroke leading-none">
              {snap.playerGold}
            </span>
            <span className="text-[11px] font-mono font-extrabold text-emerald-300">
              +{snap.playerIncomePerSec}/s
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
