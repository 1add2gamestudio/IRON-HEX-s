import { FEATURES } from '../config/features';
import { WHEEL_SLICES } from '../data/rewards';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { RewardGrant } from '../types/game';
import { LobbyEmblemIcon } from './ComicIcons';
import { ForgedActionBtn, RewardInline } from './RetentionTabs';

// Clockwise outer perimeter around the 3x3 forged grid:
//  [0] [1] [2]
//  [7] [C] [3]
//  [6] [5] [4]
const GRID_CELLS: Array<number | 'CENTER'> = [0, 1, 2, 7, 'CENTER', 3, 6, 5, 4];

interface WheelGridPanelProps {
  copy: GameCopy;
  freeSpinReady: boolean;
  adSpinReady: boolean;
  isSpinning: boolean;
  activeIdx: number | null;
  trailIdx: number | null;
  landedIdx: number | null;
  wheelPrize: RewardGrant | null;
  onSpin: (useAd: boolean) => void;
  onClose: () => void;
}

export function WheelGridPanel({
  copy,
  freeSpinReady,
  adSpinReady,
  isSpinning,
  activeIdx,
  trailIdx,
  landedIdx,
  wheelPrize,
  onSpin,
  onClose,
}: WheelGridPanelProps) {
  const handleDismiss = () => {
    if (isSpinning) return;
    audioEngine.play('click');
    hapticsEngine.trigger('light');
    onClose();
  };

  return (
    <div className="space-y-3 text-center">
      {/* Heavy Forged Header Plaque */}
      <div className="comic-panel-brass px-3.5 py-2.5 flex items-center justify-center gap-2.5">
        <div className="game-gauge w-9 h-9 flex items-center justify-center shrink-0">
          <LobbyEmblemIcon kind="wheel" className="w-6 h-6" />
        </div>
        <span className="font-display text-lg font-extrabold text-[#FFE59B] comic-text-stroke tracking-wide">
          {copy.lobby.wheel}
        </span>
      </div>

      {/* 3x3 Forged Marquee Nine-Grid (8 Clockwise Prize Slots + Central Spin Core) */}
      <div className="grid grid-cols-3 gap-2">
        {GRID_CELLS.map((cell) => {
          if (cell === 'CENTER') {
            return (
              <button
                key="wheel-center"
                type="button"
                disabled={isSpinning}
                onClick={() => {
                  if (freeSpinReady) onSpin(false);
                  else if (adSpinReady) onSpin(true);
                  else handleDismiss();
                }}
                className={`min-h-[70px] w-full px-2.5 py-2 flex flex-col items-center justify-center gap-0.5 font-black text-[10.5px] leading-tight tracking-wide ${
                  isSpinning
                    ? 'comic-btn-steel text-amber-200 cursor-wait'
                    : freeSpinReady
                      ? 'comic-btn-hazard cursor-pointer'
                      : adSpinReady
                        ? 'comic-btn-steel text-amber-200 cursor-pointer'
                        : 'comic-btn-stamped cursor-pointer hover:brightness-110 active:translate-y-0.5'
                }`}
              >
                {isSpinning ? (
                  <>
                    <LobbyEmblemIcon
                      kind="wheel"
                      className="w-6 h-6 animate-spin"
                    />
                    <span className="relative z-10 text-[10px] text-amber-200">
                      {copy.retention.wheelSpinning}
                    </span>
                  </>
                ) : freeSpinReady ? (
                  <>
                    <LobbyEmblemIcon kind="wheel" className="w-6 h-6" />
                    <span className="relative z-10">{copy.retention.wheelSpinFree}</span>
                  </>
                ) : adSpinReady ? (
                  <>
                    <LobbyEmblemIcon kind="wheel" className="w-6 h-6" />
                    <span className="relative z-10">{copy.retention.wheelSpinAd}</span>
                  </>
                ) : (
                  <>
                    <span className="relative z-10 text-emerald-300 text-sm leading-none">✓</span>
                    <span className="relative z-10 text-[10px]">{copy.retention.wheelDone}</span>
                  </>
                )}
              </button>
            );
          }

          const slice = WHEEL_SLICES[cell];
          const isActive = isSpinning && activeIdx === cell;
          const isWinner = !isSpinning && landedIdx === cell;
          const isTrail = isSpinning && !isActive && trailIdx === cell;
          const isDimmed = isSpinning && !isActive && !isTrail;

          return (
            <div
              key={slice.id}
              className={`game-gauge relative min-h-[70px] px-1.5 py-2 flex flex-col items-center justify-center text-center transition-all duration-75 ${
                isActive
                  ? 'wheel-slot-active'
                  : isWinner
                    ? 'wheel-slot-winner'
                    : isTrail
                      ? 'wheel-slot-trail'
                      : isDimmed
                        ? 'opacity-65'
                        : ''
              }`}
            >
              {(isActive || isWinner) && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] rounded-[3px]"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 35%, rgba(253, 224, 71, 0.34), rgba(245, 158, 11, 0.08) 72%)',
                    boxShadow:
                      'inset 0 0 0 2px #FDE047, inset 0 0 12px rgba(250, 204, 21, 0.65)',
                  }}
                />
              )}

              {isTrail && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] rounded-[3px]"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.16), transparent 72%)',
                    boxShadow: 'inset 0 0 0 1.5px rgba(251, 191, 36, 0.55)',
                  }}
                />
              )}

              {slice.jackpot && !isActive && !isWinner && !isTrail && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] rounded-[3px]"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 25%, rgba(250, 204, 21, 0.14), transparent 70%)',
                    boxShadow: 'inset 0 0 0 1px rgba(212, 165, 69, 0.52)',
                  }}
                />
              )}

              {slice.jackpot && (
                <span className="relative z-10 text-[9px] font-black tracking-wider text-amber-300 leading-none mb-1">
                  ★ {copy.retention.wheelJackpot}
                </span>
              )}

              <div className="relative z-10">
                <RewardInline reward={slice.reward} />
              </div>
            </div>
          );
        })}
      </div>

      {wheelPrize && !isSpinning && (
        <div className="comic-panel-brass py-2 px-3 text-xs font-black text-amber-200 flex items-center justify-center gap-2 animate-pod-slam">
          <span className="text-emerald-300">✓</span>
          <RewardInline reward={wheelPrize} />
        </div>
      )}

      <div className={FEATURES.ENABLE_ADS ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1'}>
        <ForgedActionBtn
          ready={freeSpinReady && !isSpinning}
          claimed={!freeSpinReady && !isSpinning}
          fullWidth
          labelReady={copy.retention.wheelSpinFree}
          labelClaimed={copy.retention.wheelDone}
          labelLocked={copy.retention.wheelSpinning}
          onClick={() => onSpin(false)}
          onClaimedClick={handleDismiss}
        />
        {FEATURES.ENABLE_ADS && (
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => {
              if (adSpinReady) onSpin(true);
              else handleDismiss();
            }}
            className={`w-full py-2.5 px-2 text-xs font-black tracking-wide flex items-center justify-center gap-1 ${
              isSpinning
                ? 'comic-btn-locked cursor-wait'
                : adSpinReady
                  ? 'comic-btn-steel text-amber-200 cursor-pointer'
                  : 'comic-btn-stamped cursor-pointer hover:brightness-110 active:translate-y-0.5'
            }`}
          >
            {!adSpinReady && !isSpinning && (
              <span className="relative z-10 text-emerald-300">✓</span>
            )}
            <span className="relative z-10">
              {isSpinning
                ? copy.retention.wheelSpinning
                : adSpinReady
                  ? copy.retention.wheelSpinAd
                  : copy.retention.wheelDone}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
