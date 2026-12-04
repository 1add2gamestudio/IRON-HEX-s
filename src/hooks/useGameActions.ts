import type { Dispatch, SetStateAction } from 'react';
import type { RewardPopupData } from '../components/RewardPopupModal';
import { executeArmoryRequisition } from '../core/gacha';
import {
  applyRewardGrant,
  canCheckInToday,
  canPromoteUnit,
  claimCheckIn,
  getDailyBlackMarketOffers,
  getUnlockedUnitCount,
  openDailyChest,
  promoteUnit,
  settleBattleResult,
  spinLuckyWheel,
  todayStamp,
  toggleDeckUnit,
  upgradeKeep,
  upgradeUnit,
} from '../core/metaRules';
import {
  ACHIEVEMENTS,
  CHECK_IN_REWARDS,
  CODEX_MILESTONES,
  DAILY_CHEST_REWARD,
  DAILY_CHEST_SPEEDUP_CRYSTALS,
  LEVEL_MILESTONES,
  NEWBIE_TASKS,
  RANKS,
  STARTER_GIFT,
} from '../data/rewards';
import { COIN_EXCHANGE_OFFERS, LEVEL_FUND_REWARDS } from '../data/shop';
import type { GameCopy } from '../i18n/en';
import { monetizationService } from '../services/monetization';
import type { BattleSnapshot, RewardGrant, SaveData, StageDef, UnitId } from '../types/game';

interface UseGameActionsParams {
  save: SaveData;
  setSave: Dispatch<SetStateAction<SaveData>>;
  activeStage: StageDef;
  copy: GameCopy;
  runSimulatedAd: (onGrant: () => void) => void;
  flashToast: (msg: string) => void;
  onShowRewardPopup: (popup: RewardPopupData) => void;
}

export function useGameActions({
  save,
  setSave,
  activeStage,
  copy,
  runSimulatedAd,
  flashToast,
  onShowRewardPopup,
}: UseGameActionsParams) {
  const updateSave = (updater: (prev: SaveData) => SaveData) => setSave((prev) => updater(prev));

  const emitReward = (
    sourceLabel: string,
    coins: number,
    crystals: number,
    unitIds?: UnitId[],
    itemCount?: number
  ) => {
    if (coins <= 0 && crystals <= 0 && (!unitIds || unitIds.length === 0)) return;
    onShowRewardPopup({ sourceLabel, coins, crystals, unitIds, itemCount });
  };

  return {
    updateSave,

    settleBattle: (snap: BattleSnapshot) => {
      const settled = settleBattleResult(save, activeStage, snap);
      setSave((prev) => settleBattleResult(prev, activeStage, snap).nextSave);
      return {
        won: settled.won,
        coinsEarned: settled.coinsEarned,
        crystalsEarned: settled.crystalsEarned,
        xpEarned: settled.xpEarned,
        trophiesDelta: settled.trophiesDelta,
        unlockedNewCg: settled.unlockedNewCg,
      };
    },

    simulatePurchase: (productId: string) => {
      if (!monetizationService.applySimulatedPurchase(save, productId)) return;
      updateSave((s) => monetizationService.applySimulatedPurchase(s, productId) ?? s);
      flashToast(`${copy.monetization.purchaseTitle} · ${copy.monetization.purchaseDone}`);
    },

    buyBlackMarket: (offerId: string) => {
      const offer = getDailyBlackMarketOffers().find((o) => o.id === offerId);
      if (!offer) return;
      const today = todayStamp();
      if (save.crystals < offer.costCrystals) return;
      if (save.dailyShopSeedDate === today && save.dailyShopPurchasedIds.includes(offer.id)) return;
      updateSave((s) => {
        if (s.crystals < offer.costCrystals) return s;
        if (s.dailyShopSeedDate === today && s.dailyShopPurchasedIds.includes(offer.id)) return s;
        const granted = applyRewardGrant(s, { unitId: offer.unitId });
        granted.crystals -= offer.costCrystals;
        granted.dailyShopSeedDate = today;
        granted.dailyShopPurchasedIds =
          s.dailyShopSeedDate === today ? [...s.dailyShopPurchasedIds, offer.id] : [offer.id];
        return granted;
      });
      emitReward(copy.shop.dailyBlackMarket, 0, 0, [offer.unitId]);
    },

    exchangeCoins: (offerId: string) => {
      const offer = COIN_EXCHANGE_OFFERS.find((o) => o.id === offerId);
      if (!offer || save.crystals < offer.crystals) return;
      updateSave((s) =>
        s.crystals < offer.crystals
          ? s
          : { ...s, crystals: s.crystals - offer.crystals, coins: s.coins + offer.coins }
      );
      emitReward(copy.shop.coinExchange, offer.coins, 0);
    },

    pullArmory: (count: 1 | 10) => {
      const res = executeArmoryRequisition(save, count);
      if (!res) return null;
      setSave(res.nextSave);
      return res.results;
    },

    toggleDeck: (id: UnitId) => updateSave((s) => toggleDeckUnit(s, id)),
    upgradeUnit: (id: UnitId) => updateSave((s) => upgradeUnit(s, id) ?? s),
    promoteUnit: (id: UnitId) => {
      if (!canPromoteUnit(save, id)) return;
      updateSave((s) => promoteUnit(s, id) ?? s);
      flashToast(`${copy.units[id].name} · ${copy.squad.promotedToast}`);
    },
    upgradeKeep: () => updateSave((s) => upgradeKeep(s) ?? s),

    claimCodex: (count: number) => {
      const m = CODEX_MILESTONES.find((x) => x.count === count);
      if (!m) return;
      if (save.claimedCodexMilestones.includes(count) || getUnlockedUnitCount(save) < count) return;
      updateSave((s) => {
        if (s.claimedCodexMilestones.includes(count) || getUnlockedUnitCount(s) < count) return s;
        const next = applyRewardGrant(s, m.reward);
        next.claimedCodexMilestones.push(count);
        return next;
      });
      emitReward(
        `${copy.rewardPopup.sources.codex} (${count}/12)`,
        m.reward.coins ?? 0,
        m.reward.crystals ?? 0,
        m.reward.unitId ? [m.reward.unitId] : undefined
      );
    },

    claimMonthlyDaily: () => {
      const now = Date.now();
      const today = todayStamp(now);
      if (save.monthlyPassExpiresAt <= now || save.lastMonthlyClaimDate === today) return;
      updateSave((s) => {
        const t = Date.now();
        const stamp = todayStamp(t);
        if (s.monthlyPassExpiresAt <= t || s.lastMonthlyClaimDate === stamp) return s;
        return { ...s, crystals: s.crystals + 40, lastMonthlyClaimDate: stamp };
      });
      emitReward(copy.rewardPopup.sources.monthly, 0, 40);
    },

    claimLevelFund: (lv: number) => {
      const item = LEVEL_FUND_REWARDS.find((f) => f.level === lv);
      if (!item) return;
      if (save.claimedLevelFundLevels.includes(lv) || save.keepLevel < lv) return;
      updateSave((s) =>
        s.claimedLevelFundLevels.includes(lv) || s.keepLevel < lv
          ? s
          : {
              ...s,
              crystals: s.crystals + item.crystals,
              claimedLevelFundLevels: [...s.claimedLevelFundLevels, lv],
            }
      );
      emitReward(`${copy.rewardPopup.sources.levelFund} · Lv.${lv}`, 0, item.crystals);
    },

    claimStarterGift: () => {
      if (save.starterGiftClaimed) return;
      updateSave((s) => {
        if (s.starterGiftClaimed) return s;
        const next = applyRewardGrant(s, STARTER_GIFT);
        next.starterGiftClaimed = true;
        return next;
      });
      emitReward(
        copy.rewardPopup.sources.starterGift,
        STARTER_GIFT.coins ?? 0,
        STARTER_GIFT.crystals ?? 0,
        STARTER_GIFT.unitId ? [STARTER_GIFT.unitId] : undefined
      );
    },

    claimCheckIn: () => {
      if (!canCheckInToday(save)) return;
      const dayIdx = save.checkInDay % CHECK_IN_REWARDS.length;
      const rew = CHECK_IN_REWARDS[dayIdx];
      updateSave((s) => claimCheckIn(s) ?? s);
      emitReward(
        `${copy.rewardPopup.sources.checkin} · ${copy.retention.dayPrefix} ${dayIdx + 1}`,
        rew.coins ?? 0,
        rew.crystals ?? 0,
        rew.unitId ? [rew.unitId] : undefined
      );
    },

    claimTask: (id: string) => {
      const t = NEWBIE_TASKS.find((x) => x.id === id);
      if (!t) return;
      if (save.claimedTasks.includes(id) || t.getValue(save) < t.target) return;
      updateSave((s) => {
        if (s.claimedTasks.includes(id) || t.getValue(s) < t.target) return s;
        const next = applyRewardGrant(s, t.reward);
        next.claimedTasks.push(id);
        return next;
      });
      emitReward(
        copy.retention.tasks[id] ?? copy.rewardPopup.sources.task,
        t.reward.coins ?? 0,
        t.reward.crystals ?? 0,
        t.reward.unitId ? [t.reward.unitId] : undefined
      );
    },

    claimAllTasks: () => {
      let totalCoins = 0;
      let totalCrystals = 0;
      let count = 0;
      const unitIds: UnitId[] = [];
      for (const t of NEWBIE_TASKS) {
        if (!save.claimedTasks.includes(t.id) && t.getValue(save) >= t.target) {
          totalCoins += t.reward.coins ?? 0;
          totalCrystals += t.reward.crystals ?? 0;
          if (t.reward.unitId) unitIds.push(t.reward.unitId);
          count++;
        }
      }
      if (count === 0) return;
      updateSave((s) => {
        let cur = s;
        for (const t of NEWBIE_TASKS) {
          if (!cur.claimedTasks.includes(t.id) && t.getValue(cur) >= t.target) {
            cur = applyRewardGrant(cur, t.reward);
            cur.claimedTasks.push(t.id);
          }
        }
        return cur;
      });
      emitReward(copy.rewardPopup.sources.tasksAll, totalCoins, totalCrystals, unitIds, count);
    },

    openChest: () => {
      const now = Date.now();
      if (now < save.dailyChestReadyAt) return;
      updateSave((s) => {
        const t = Date.now();
        if (t < s.dailyChestReadyAt) return s;
        return openDailyChest(s, t);
      });
      emitReward(
        copy.rewardPopup.sources.chest,
        DAILY_CHEST_REWARD.coins ?? 0,
        DAILY_CHEST_REWARD.crystals ?? 0
      );
    },

    chestSpeedUpAd: () =>
      runSimulatedAd(() => {
        updateSave((s) => openDailyChest(s));
        emitReward(
          copy.rewardPopup.sources.chest,
          DAILY_CHEST_REWARD.coins ?? 0,
          DAILY_CHEST_REWARD.crystals ?? 0
        );
      }),

    chestSpeedUpCrystals: () => {
      if (save.crystals < DAILY_CHEST_SPEEDUP_CRYSTALS) return;
      updateSave((s) => {
        if (s.crystals < DAILY_CHEST_SPEEDUP_CRYSTALS) return s;
        const next = openDailyChest(s);
        next.crystals -= DAILY_CHEST_SPEEDUP_CRYSTALS;
        return next;
      });
      emitReward(
        copy.rewardPopup.sources.chest,
        DAILY_CHEST_REWARD.coins ?? 0,
        DAILY_CHEST_REWARD.crystals ?? 0
      );
    },

    spinWheel: (
      useAd: boolean,
      onRolled: (roll: { sliceIndex: number; reward: RewardGrant; commit: () => void }) => void
    ) => {
      const execute = () => {
        const r = spinLuckyWheel(save, useAd);
        if (!r) return;
        let committed = false;
        const commit = () => {
          if (committed) return;
          committed = true;
          setSave((prev) => {
            const today = todayStamp();
            if (!useAd && prev.dailyWheelDate === today) return prev;
            if (useAd && prev.dailyWheelAdUsedDate === today) return prev;
            const next = applyRewardGrant(prev, r.reward);
            if (useAd) next.dailyWheelAdUsedDate = today;
            else next.dailyWheelDate = today;
            return next;
          });
        };
        onRolled({ sliceIndex: r.sliceIndex, reward: r.reward, commit });
      };
      if (useAd) runSimulatedAd(execute);
      else execute();
    },

    claimAchievement: (id: string) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return;
      if (save.claimedAchievements.includes(id) || a.getValue(save) < a.target) return;
      updateSave((s) => {
        if (s.claimedAchievements.includes(id) || a.getValue(s) < a.target) return s;
        const next = applyRewardGrant(s, a.reward);
        next.claimedAchievements.push(id);
        return next;
      });
      emitReward(
        copy.retention.achievements[id] ?? copy.rewardPopup.sources.achievement,
        a.reward.coins ?? 0,
        a.reward.crystals ?? 0,
        a.reward.unitId ? [a.reward.unitId] : undefined
      );
    },

    claimAllAchievements: () => {
      let totalCoins = 0;
      let totalCrystals = 0;
      let count = 0;
      const unitIds: UnitId[] = [];
      for (const a of ACHIEVEMENTS) {
        if (!save.claimedAchievements.includes(a.id) && a.getValue(save) >= a.target) {
          totalCoins += a.reward.coins ?? 0;
          totalCrystals += a.reward.crystals ?? 0;
          if (a.reward.unitId) unitIds.push(a.reward.unitId);
          count++;
        }
      }
      if (count === 0) return;
      updateSave((s) => {
        let cur = s;
        for (const a of ACHIEVEMENTS) {
          if (!cur.claimedAchievements.includes(a.id) && a.getValue(cur) >= a.target) {
            cur = applyRewardGrant(cur, a.reward);
            cur.claimedAchievements.push(a.id);
          }
        }
        return cur;
      });
      emitReward(
        copy.rewardPopup.sources.achievementsAll,
        totalCoins,
        totalCrystals,
        unitIds,
        count
      );
    },

    claimRank: (rankIdx: number) => {
      const r = RANKS.find((x) => x.index === rankIdx);
      if (!r) return;
      if (save.claimedRankMilestones.includes(rankIdx) || save.trophies < r.trophiesRequired) return;
      updateSave((s) => {
        if (s.claimedRankMilestones.includes(rankIdx) || s.trophies < r.trophiesRequired) return s;
        const next = applyRewardGrant(s, r.reward);
        next.claimedRankMilestones.push(rankIdx);
        return next;
      });
      emitReward(
        `${copy.rewardPopup.sources.rank} · ${copy.ranks[rankIdx] ?? ''}`,
        r.reward.coins ?? 0,
        r.reward.crystals ?? 0,
        r.reward.unitId ? [r.reward.unitId] : undefined
      );
    },

    claimLevel: (lv: number) => {
      const m = LEVEL_MILESTONES.find((x) => x.level === lv);
      if (!m) return;
      if (save.claimedLevelMilestones.includes(lv) || save.keepLevel < lv) return;
      updateSave((s) => {
        if (s.claimedLevelMilestones.includes(lv) || s.keepLevel < lv) return s;
        const next = applyRewardGrant(s, m.reward);
        next.claimedLevelMilestones.push(lv);
        return next;
      });
      emitReward(
        `${copy.rewardPopup.sources.level} · Lv.${lv}`,
        m.reward.coins ?? 0,
        m.reward.crystals ?? 0,
        m.reward.unitId ? [m.reward.unitId] : undefined
      );
    },
  };
}
