import { useEffect, useRef } from 'react';
import {
  CHECK_IN_REWARDS,
  DAILY_CHEST_REWARD,
  DAILY_CHEST_SPEEDUP_CRYSTALS,
  NEWBIE_TASKS,
  STARTER_GIFT,
} from '../data/rewards';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { RewardGrant, SaveData } from '../types/game';
import { CoinIcon, CrystalIcon, LobbyEmblemIcon } from './ComicIcons';

export function RewardInline({ reward }: { reward: RewardGrant }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums">
      {reward.coins && (
        <span className="flex items-center gap-0.5 text-amber-300 font-bold">
          <CoinIcon className="w-3.5 h-3.5" />+{reward.coins}
        </span>
      )}
      {reward.crystals && (
        <span className="flex items-center gap-0.5 text-cyan-300 font-bold">
          <CrystalIcon className="w-3.5 h-3.5" />+{reward.crystals}
        </span>
      )}
    </span>
  );
}

export function ForgedActionBtn({
  ready,
  claimed,
  labelReady,
  labelClaimed,
  labelLocked,
  fullWidth = false,
  onClick,
  onClaimedClick,
}: {
  ready: boolean;
  claimed: boolean;
  labelReady: string;
  labelClaimed: string;
  labelLocked?: string;
  fullWidth?: boolean;
  onClick: () => void;
  onClaimedClick?: () => void;
}) {
  const canDismissClaimed = !ready && claimed && Boolean(onClaimedClick);
  const stateClass = ready
    ? 'comic-btn-hazard cursor-pointer'
    : claimed
      ? canDismissClaimed
        ? 'comic-btn-stamped cursor-pointer hover:brightness-110 active:translate-y-0.5'
        : 'comic-btn-stamped cursor-default'
      : 'comic-btn-locked cursor-not-allowed';

  return (
    <button
      type="button"
      disabled={!ready && !canDismissClaimed}
      onClick={() => {
        if (ready) onClick();
        else if (canDismissClaimed) onClaimedClick?.();
      }}
      className={`${fullWidth ? 'w-full py-2.5 text-sm' : 'px-3 py-1.5 text-[11px] shrink-0'} font-black tracking-wide whitespace-nowrap flex items-center justify-center gap-1 ${stateClass}`}
    >
      {claimed && !ready && (
        <span className="relative z-10 text-emerald-300 text-[11px] font-black leading-none">✓</span>
      )}
      <span className="relative z-10">
        {ready ? labelReady : claimed ? labelClaimed : (labelLocked ?? labelReady)}
      </span>
    </button>
  );
}

export function CheckInPanel({
  save,
  copy,
  ready,
  onClaim,
  onClose,
}: {
  save: SaveData;
  copy: GameCopy;
  ready: boolean;
  onClaim: () => void;
  onClose: () => void;
}) {
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  const closeImmediately = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    audioEngine.play('click');
    hapticsEngine.trigger('light');
    onClose();
  };

  return (
    <div className="space-y-3">
      {/* Heavy Forged Header Plaque */}
      <div className="comic-panel-brass px-3.5 py-2.5 flex items-center gap-2.5">
        <div className="game-gauge w-9 h-9 flex items-center justify-center shrink-0">
          <LobbyEmblemIcon kind="checkin" className="w-6 h-6" />
        </div>
        <div className="min-w-0">
          <div className="font-display text-base font-extrabold text-[#FFE59B] comic-text-stroke leading-tight tracking-wide">
            {copy.lobby.checkIn}
          </div>
          <p className="text-[11px] font-medium text-slate-200 leading-snug mt-0.5">
            {copy.retention.checkInHint}
          </p>
        </div>
      </div>

      {/* Lighter Recessed Body Slots */}
      <div className="grid grid-cols-4 gap-2">
        {CHECK_IN_REWARDS.map((rew, idx) => {
          const completedFullCycleToday =
            !ready && save.checkInDay === 0 && save.lastCheckInDate !== null;
          const past = completedFullCycleToday || idx < save.checkInDay;
          const current = idx === save.checkInDay;
          const highlight = current && ready;
          const isGrandDay = idx === 6;

          return (
            <div
              key={idx}
              className={`game-gauge relative px-2 py-2 flex flex-col items-center justify-center text-center gap-1 ${
                isGrandDay ? 'col-span-2' : ''
              } ${past ? 'opacity-75' : ''}`}
            >
              {highlight && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] rounded-[3px]"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 30%, rgba(250, 208, 44, 0.24), transparent 72%)',
                    boxShadow: 'inset 0 0 0 1.5px rgba(250, 208, 44, 0.72)',
                  }}
                />
              )}
              {isGrandDay && !highlight && !past && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] rounded-[3px]"
                  style={{
                    boxShadow: 'inset 0 0 0 1px rgba(212, 165, 69, 0.42)',
                  }}
                />
              )}
              {past && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1 z-20 w-4 h-4 rounded-full bg-[#133822] border border-[#86EFAC] text-[#FEF08A] text-[9px] font-black flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                >
                  ✓
                </span>
              )}
              <span
                className={`relative z-10 text-[10px] font-mono font-bold tracking-wide ${
                  highlight
                    ? 'text-[#FFE59B]'
                    : past
                      ? 'text-emerald-300'
                      : 'text-slate-300'
                }`}
              >
                {copy.retention.dayPrefix} {idx + 1}
              </span>
              <div className="relative z-10">
                <RewardInline reward={rew} />
              </div>
            </div>
          );
        })}
      </div>

      <ForgedActionBtn
        ready={ready}
        claimed={!ready}
        fullWidth
        labelReady={copy.retention.claim}
        labelClaimed={copy.retention.done}
        onClick={() => {
          audioEngine.play('victory');
          hapticsEngine.trigger('success');
          onClaim();
          if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
          }
          closeTimerRef.current = window.setTimeout(() => {
            closeTimerRef.current = null;
            onClose();
          }, 420);
        }}
        onClaimedClick={closeImmediately}
      />
    </div>
  );
}

export function TasksPanel({
  save,
  copy,
  onClaimStarterGift,
  onClaimTask,
  onClaimAllTasks,
}: {
  save: SaveData;
  copy: GameCopy;
  onClaimStarterGift: () => void;
  onClaimTask: (id: string) => void;
  onClaimAllTasks: () => void;
}) {
  const hasReadyTasks = NEWBIE_TASKS.some(
    (t) => t.getValue(save) >= t.target && !save.claimedTasks.includes(t.id)
  );

  return (
    <div className="space-y-2.5">
      {/* Heavy Forged Header Plaque: Starter Gift */}
      <div className="comic-panel-brass px-3.5 py-3 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="game-gauge w-10 h-10 flex items-center justify-center shrink-0">
            <LobbyEmblemIcon kind="tasks" className="w-6 h-6" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="font-display text-base font-extrabold text-[#FFE59B] comic-text-stroke leading-tight tracking-wide truncate">
              {copy.lobby.starterGift}
            </div>
            <RewardInline reward={STARTER_GIFT} />
          </div>
        </div>
        <ForgedActionBtn
          ready={!save.starterGiftClaimed}
          claimed={save.starterGiftClaimed}
          labelReady={copy.lobby.claimNow}
          labelClaimed={copy.lobby.claimed}
          onClick={() => {
            audioEngine.play('victory');
            hapticsEngine.trigger('success');
            onClaimStarterGift();
          }}
        />
      </div>

      <div className="flex items-center justify-between px-0.5">
        <span className="font-display text-sm font-extrabold text-slate-200 tracking-wide">
          {copy.lobby.tasks}
        </span>
        <button
          type="button"
          disabled={!hasReadyTasks}
          onClick={() => {
            audioEngine.play('coin');
            onClaimAllTasks();
          }}
          className={`px-3 py-1.5 text-[11px] font-black tracking-wide whitespace-nowrap ${
            hasReadyTasks
              ? 'comic-btn-steel text-amber-200 cursor-pointer'
              : 'comic-btn-locked cursor-not-allowed'
          }`}
        >
          <span className="relative z-10">{copy.retention.claimAll}</span>
        </button>
      </div>

      {/* Lighter Recessed Body Rows */}
      <div className="space-y-2">
        {NEWBIE_TASKS.map((t) => {
          const val = Math.min(t.target, t.getValue(save));
          const claimed = save.claimedTasks.includes(t.id);
          const ready = val >= t.target && !claimed;
          const pct = Math.round((val / t.target) * 100);

          return (
            <div key={t.id} className="game-gauge px-3 py-2 flex items-center justify-between gap-2.5">
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1.5 text-xs">
                  <span className="font-semibold text-white truncate">{copy.retention.tasks[t.id]}</span>
                  <span className="font-mono text-[10.5px] font-bold text-amber-300 tabular-nums shrink-0">
                    {val}/{t.target}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-sm bg-[#080C0E] border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      claimed ? 'bg-emerald-400' : ready ? 'bg-amber-400' : 'bg-cyan-400/80'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <RewardInline reward={t.reward} />
              </div>
              <ForgedActionBtn
                ready={ready}
                claimed={claimed}
                labelReady={copy.retention.claim}
                labelClaimed={copy.retention.done}
                onClick={() => {
                  audioEngine.play('coin');
                  hapticsEngine.trigger('medium');
                  onClaimTask(t.id);
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ChestPanel({
  save,
  copy,
  chestReady,
  chestRemMin,
  onOpenChest,
  onChestSpeedUpAd,
  onChestSpeedUpCrystals,
}: {
  save: SaveData;
  copy: GameCopy;
  chestReady: boolean;
  chestRemMin: number;
  onOpenChest: () => void;
  onChestSpeedUpAd: () => void;
  onChestSpeedUpCrystals: () => void;
}) {
  const canCrystalSpeedUp = save.crystals >= DAILY_CHEST_SPEEDUP_CRYSTALS;
  return (
    <div className="space-y-3 text-center">
      {/* Heavy Forged Header Plaque */}
      <div className="comic-panel-brass px-3.5 py-3 flex items-center justify-center gap-3">
        <div
          className="game-gauge w-12 h-12 flex items-center justify-center shrink-0"
          style={
            chestReady
              ? { boxShadow: '0 0 16px rgba(250, 208, 44, 0.38)' }
              : undefined
          }
        >
          <LobbyEmblemIcon kind="chest" className="w-8 h-8" />
        </div>
        <div className="text-left">
          <div className="font-display text-lg font-extrabold text-[#FFE59B] comic-text-stroke leading-tight tracking-wide">
            {copy.lobby.chest}
          </div>
          <div className="text-xs font-mono font-bold text-slate-200 mt-0.5 tabular-nums">
            {chestReady ? copy.retention.chestReady : `${copy.retention.chestCountdown} ${chestRemMin}m`}
          </div>
        </div>
      </div>

      {/* Lighter Recessed Reward Content Box */}
      <div className="game-gauge px-4 py-3 flex flex-col items-center gap-1.5">
        <RewardInline reward={DAILY_CHEST_REWARD} />
      </div>

      {chestReady ? (
        <button
          type="button"
          onClick={() => {
            audioEngine.play('victory');
            hapticsEngine.trigger('success');
            onOpenChest();
          }}
          className="comic-btn-hazard w-full py-3 font-extrabold text-sm cursor-pointer"
        >
          {copy.retention.openChest}
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              hapticsEngine.trigger('light');
              onChestSpeedUpAd();
            }}
            className="comic-btn-hazard py-2.5 px-2 text-xs font-black cursor-pointer"
          >
            {copy.retention.speedUpAd}
          </button>
          <button
            type="button"
            disabled={!canCrystalSpeedUp}
            onClick={() => {
              audioEngine.play('victory');
              hapticsEngine.trigger('success');
              onChestSpeedUpCrystals();
            }}
            className={`py-2.5 px-2 text-xs font-black flex items-center justify-center gap-1 ${
              canCrystalSpeedUp
                ? 'comic-btn-steel cursor-pointer'
                : 'comic-btn-locked cursor-not-allowed'
            }`}
          >
            <span className="relative z-10 flex items-center gap-1">
              <CrystalIcon className="w-3.5 h-3.5" />
              {DAILY_CHEST_SPEEDUP_CRYSTALS} · {copy.retention.speedUpCrystals}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
