import { Sparkles } from 'lucide-react';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { UnitId } from '../types/game';
import { CoinIcon, CrystalIcon, UnitBadgeSvg } from './ComicIcons';

export interface RewardPopupData {
  sourceLabel: string;
  coins: number;
  crystals: number;
  unitIds?: UnitId[];
  itemCount?: number;
}

interface RewardPopupModalProps {
  popup: RewardPopupData | null;
  copy: GameCopy;
  onClose: () => void;
}

export function RewardPopupModal({ popup, copy, onClose }: RewardPopupModalProps) {
  if (!popup) return null;

  const unitIds = popup.unitIds ?? [];
  const hasCoins = popup.coins > 0;
  const hasCrystals = popup.crystals > 0;
  const rewardCardCount = (hasCoins ? 1 : 0) + (hasCrystals ? 1 : 0) + unitIds.length;

  const handleClose = () => {
    audioEngine.play('click');
    hapticsEngine.trigger('light');
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-[60] bg-black/78 flex items-center justify-center p-4 safe-pt safe-pb"
      onClick={handleClose}
    >
      <div
        className="comic-panel-brass rounded-2xl w-full max-w-[348px] overflow-hidden animate-pod-slam shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Molten Brass Banner Header */}
        <div
          className="px-4 py-3.5 text-center border-b border-amber-300/25 relative overflow-hidden"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(250, 208, 44, 0.32), rgba(20, 27, 32, 0.92) 72%)',
          }}
        >
          <div className="inline-flex items-center justify-center gap-1.5 text-[#FFE59B]">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <h3 className="font-display text-xl font-extrabold tracking-wider comic-text-stroke">
              {copy.rewardPopup.title}
            </h3>
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          </div>
          <div className="text-xs font-bold text-slate-200 mt-1 truncate">
            {popup.sourceLabel}
          </div>
          {popup.itemCount && popup.itemCount > 1 && (
            <div className="text-[11px] font-mono font-bold text-amber-300 mt-0.5 tabular-nums">
              {copy.rewardPopup.itemsClaimedPrefix} {popup.itemCount} {copy.rewardPopup.itemsClaimedSuffix}
            </div>
          )}
        </div>

        {/* Loot Breakdown Cards */}
        <div className="p-4 space-y-4">
          <div
            className={`grid gap-2.5 ${
              rewardCardCount <= 1
                ? 'grid-cols-1 max-w-[190px] mx-auto'
                : rewardCardCount === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3'
            }`}
          >
            {hasCoins && (
              <div className="game-gauge px-3 py-3.5 flex flex-col items-center justify-center gap-1.5 text-center">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center shadow-[0_0_16px_rgba(250,208,44,0.22)]">
                  <CoinIcon className="w-7 h-7" />
                </div>
                <div className="font-mono text-lg font-black text-[#FFE588] comic-text-stroke tabular-nums leading-none">
                  +{popup.coins.toLocaleString()}
                </div>
              </div>
            )}

            {hasCrystals && (
              <div className="game-gauge px-3 py-3.5 flex flex-col items-center justify-center gap-1.5 text-center">
                <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/45 flex items-center justify-center shadow-[0_0_16px_rgba(56,189,248,0.25)]">
                  <CrystalIcon className="w-7 h-7" />
                </div>
                <div className="font-mono text-lg font-black text-[#67E8F9] comic-text-stroke tabular-nums leading-none">
                  +{popup.crystals.toLocaleString()}
                </div>
              </div>
            )}

            {unitIds.map((uid, idx) => (
              <div
                key={`${uid}-${idx}`}
                className="game-gauge px-2.5 py-3 flex flex-col items-center justify-center gap-1.5 text-center"
              >
                <UnitBadgeSvg unitId={uid} size={46} disableAnimation />
                <div className="text-[11px] font-extrabold text-amber-200 leading-tight truncate max-w-full">
                  {copy.units[uid]?.name ?? uid}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="comic-btn-hazard w-full px-4 py-3 rounded-xl font-display font-extrabold text-base tracking-wider cursor-pointer"
          >
            {copy.rewardPopup.claimBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
