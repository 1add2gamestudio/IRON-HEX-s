import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FEATURES } from '../config/features';
import { canCheckInToday, getCurrentRankIndex, todayStamp } from '../core/metaRules';
import { WHEEL_SLICES } from '../data/rewards';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { RewardGrant, SaveData } from '../types/game';
import { LobbyEmblemIcon } from './ComicIcons';
import { AchievementsAndMilestonesPanel } from './RetentionMilestonesTab';
import { CheckInPanel, ChestPanel, TasksPanel } from './RetentionTabs';
import { WheelGridPanel } from './WheelGridPanel';

export type RetentionTab = 'checkin' | 'tasks' | 'chest' | 'wheel' | 'achievements' | 'milestones';

export interface WheelRollResult {
  sliceIndex: number;
  reward: RewardGrant;
  commit: () => void;
}

const ACCEL_DELAYS_MS = [155, 105, 75];
const DECEL_DELAYS_MS = [85, 110, 145, 190, 245, 315, 405, 495];
const CRUISE_DELAY_MS = 58;

interface RetentionModalProps {
  initialTab: RetentionTab;
  save: SaveData;
  copy: GameCopy;
  onClaimStarterGift: () => void;
  onClaimCheckIn: () => void;
  onClaimTask: (id: string) => void;
  onClaimAllTasks: () => void;
  onOpenChest: () => void;
  onChestSpeedUpAd: () => void;
  onChestSpeedUpCrystals: () => void;
  onSpinWheel: (useAd: boolean, onRolled: (roll: WheelRollResult) => void) => void;
  onClaimAchievement: (id: string) => void;
  onClaimAllAchievements: () => void;
  onClaimRank: (rankIdx: number) => void;
  onClaimLevel: (lv: number) => void;
  onClose: () => void;
}

export function RetentionModal(props: RetentionModalProps) {
  const { initialTab, save, copy, onClose } = props;
  const activeTab = initialTab;
  const [wheelPrize, setWheelPrize] = useState<RewardGrant | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [trailSlotIdx, setTrailSlotIdx] = useState<number | null>(null);
  const [landedSlotIdx, setLandedSlotIdx] = useState<number | null>(null);
  const [tick, setTick] = useState(0);

  const timerRef = useRef<number | null>(null);
  const pendingCommitRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (activeTab !== 'chest') return;
    const id = window.setInterval(() => setTick((t) => t + 1), 10000);
    return () => window.clearInterval(id);
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (pendingCommitRef.current) {
        const fn = pendingCommitRef.current;
        pendingCommitRef.current = null;
        fn();
      }
    };
  }, []);

  void tick;
  const now = Date.now();
  const today = todayStamp(now);
  const chestReady = now >= save.dailyChestReadyAt;
  const chestRemMin = Math.max(1, Math.ceil((save.dailyChestReadyAt - now) / 60000));
  const checkInReady = canCheckInToday(save, now);
  const freeSpinReady = save.dailyWheelDate !== today;
  const adSpinReady = FEATURES.ENABLE_ADS && save.dailyWheelAdUsedDate !== today;
  const curRank = getCurrentRankIndex(save.trophies);

  const tabLabels: Record<RetentionTab, string> = {
    checkin: copy.lobby.checkIn,
    tasks: copy.lobby.tasks,
    chest: copy.lobby.chest,
    wheel: copy.lobby.wheel,
    achievements: copy.lobby.achievements,
    milestones: copy.lobby.milestones,
  };
  const activeTitle = tabLabels[activeTab];

  const handleSpin = (useAd: boolean) => {
    if (isSpinning) return;
    props.onSpinWheel(useAd, ({ sliceIndex, reward, commit }) => {
      const slotCount = WHEEL_SLICES.length;
      const startIdx = activeSlotIdx ?? landedSlotIdx ?? 0;
      const offset = (sliceIndex - startIdx + slotCount) % slotCount;
      // 2 full laps + offset (if landing on startIdx, run 3 full laps for clear momentum)
      const totalSteps = slotCount * 2 + (offset === 0 ? slotCount : offset);

      pendingCommitRef.current = commit;
      setWheelPrize(null);
      setLandedSlotIdx(null);
      setTrailSlotIdx(null);
      setActiveSlotIdx(startIdx);
      setIsSpinning(true);
      audioEngine.play('click');
      hapticsEngine.trigger('selection');

      let step = 0;
      let currentIdx = startIdx;

      const scheduleNext = () => {
        const remaining = totalSteps - step;
        let delay: number;
        if (step < ACCEL_DELAYS_MS.length) {
          delay = ACCEL_DELAYS_MS[step];
        } else if (remaining <= DECEL_DELAYS_MS.length) {
          delay = DECEL_DELAYS_MS[DECEL_DELAYS_MS.length - remaining];
        } else {
          delay = CRUISE_DELAY_MS;
        }

        timerRef.current = window.setTimeout(() => {
          const prevIdx = currentIdx;
          currentIdx = (currentIdx + 1) % slotCount;
          step += 1;

          setTrailSlotIdx(prevIdx);
          setActiveSlotIdx(currentIdx);
          audioEngine.play('click');
          hapticsEngine.trigger('selection');

          if (step >= totalSteps) {
            timerRef.current = null;
            setTrailSlotIdx(null);
            setLandedSlotIdx(sliceIndex);
            setIsSpinning(false);
            setWheelPrize(reward);

            if (pendingCommitRef.current) {
              const fn = pendingCommitRef.current;
              pendingCommitRef.current = null;
              fn();
            }

            const isJackpot = Boolean(WHEEL_SLICES[sliceIndex]?.jackpot);
            audioEngine.play(isJackpot ? 'legendary' : 'victory');
            hapticsEngine.trigger(isJackpot ? 'celebration' : 'success');
            return;
          }

          scheduleNext();
        }, delay);
      };

      scheduleNext();
    });
  };

  return (
    <div className="absolute inset-0 z-40 bg-black/82 flex items-center justify-center p-3 safe-pt safe-pb">
      <div className="comic-panel-brass rounded-2xl w-full max-w-[395px] max-h-[82vh] flex flex-col overflow-hidden">
        <div className="px-3 py-2.5 border-b border-white/10 grid grid-cols-[2rem_1fr_2rem] items-center gap-2">
          <span aria-hidden="true" className="w-8 h-8" />
          <div className="flex items-center justify-center gap-2 min-w-0">
            <LobbyEmblemIcon kind={activeTab} className="w-5 h-5" />
            <h2 className="font-display text-lg font-black tracking-wide text-[#FFE59B] comic-text-stroke truncate">
              {activeTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => {
              if (!isSpinning) onClose();
            }}
            aria-label="Close"
            className={`comic-btn-steel w-8 h-8 flex items-center justify-center justify-self-end shrink-0 ${
              isSpinning ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 overflow-y-auto space-y-3">
          {activeTab === 'checkin' && (
            <CheckInPanel
              save={save}
              copy={copy}
              ready={checkInReady}
              onClaim={props.onClaimCheckIn}
              onClose={onClose}
            />
          )}
          {activeTab === 'tasks' && (
            <TasksPanel
              save={save}
              copy={copy}
              onClaimStarterGift={props.onClaimStarterGift}
              onClaimTask={props.onClaimTask}
              onClaimAllTasks={props.onClaimAllTasks}
            />
          )}
          {activeTab === 'chest' && (
            <ChestPanel
              save={save}
              copy={copy}
              chestReady={chestReady}
              chestRemMin={chestRemMin}
              onOpenChest={props.onOpenChest}
              onChestSpeedUpAd={props.onChestSpeedUpAd}
              onChestSpeedUpCrystals={props.onChestSpeedUpCrystals}
            />
          )}
          {activeTab === 'wheel' && (
            <WheelGridPanel
              copy={copy}
              freeSpinReady={freeSpinReady}
              adSpinReady={adSpinReady}
              isSpinning={isSpinning}
              activeIdx={activeSlotIdx}
              trailIdx={trailSlotIdx}
              landedIdx={landedSlotIdx}
              wheelPrize={wheelPrize}
              onSpin={handleSpin}
              onClose={onClose}
            />
          )}
          {(activeTab === 'achievements' || activeTab === 'milestones') && (
            <AchievementsAndMilestonesPanel
              mode={activeTab}
              save={save}
              copy={copy}
              curRank={curRank}
              onClaimAchievement={props.onClaimAchievement}
              onClaimAllAchievements={props.onClaimAllAchievements}
              onClaimRank={props.onClaimRank}
              onClaimLevel={props.onClaimLevel}
            />
          )}
        </div>
      </div>
    </div>
  );
}
