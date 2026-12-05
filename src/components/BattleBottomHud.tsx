import { Lock } from 'lucide-react';
import { memo } from 'react';
import { RARITY_SLOTS, UNITS } from '../data/units';
import type { GameCopy } from '../i18n/en';
import { RARITY_COLORS } from '../render/palette';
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
  return (
    <div className="comic-panel px-2.5 py-1.5 w-full max-w-[376px] flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        {RARITY_SLOTS.map((rarity) => {
          const uid = activeDeck.find((id) => UNITS[id]?.rarity === rarity);
          const rCol = RARITY_COLORS[rarity];
          if (uid) {
            return (
              <UnitBadgeSvg
                key={rarity}
                unitId={uid}
                size={40}
                xpGauge={units[uid]}
                disableAnimation
              />
            );
          }
          return (
            <div
              key={rarity}
              className="w-10 h-10 rounded-lg bg-[#0C1317] border border-dashed flex items-center justify-center shrink-0 opacity-65"
              style={{ borderColor: rCol.border }}
              aria-label={rarity}
            >
              <Lock className="w-3.5 h-3.5" style={{ color: rCol.text }} />
            </div>
          );
        })}
      </div>
      <div className="game-gauge px-2.5 py-1 text-[9.5px] font-bold text-[#FFE59B] max-w-[116px] text-center leading-[1.15] shrink-0">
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
