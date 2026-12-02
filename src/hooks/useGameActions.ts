import type { Dispatch, SetStateAction } from 'react';
import { executeArmoryRequisition } from '../core/gacha';
import {
  applyRewardGrant,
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
  CODEX_MILESTONES,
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
}

export function useGameActions({
  save,
  setSave,
  activeStage,
  copy,
  runSimulatedAd,
  flashToast,
}: UseGameActionsParams) {
  const updateSave = (updater: (prev: SaveData) => SaveData) => setSave((prev) => updater(prev));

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
    },

    exchangeCoins: (offerId: string) => {
      const offer = COIN_EXCHANGE_OFFERS.find((o) => o.id === offerId);
      if (!offer) return;
      updateSave((s) =>
        s.crystals < offer.crystals
          ? s
          : { ...s, crystals: s.crystals - offer.crystals, coins: s.coins + offer.coins }
      );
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
      updateSave((s) => {
        if (s.claimedCodexMilestones.includes(count) || getUnlockedUnitCount(s) < count) return s;
        const next = applyRewardGrant(s, m.reward);
        next.claimedCodexMilestones.push(count);
        return next;
      });
    },

    claimMonthlyDaily: () =>
      updateSave((s) => {
        const now = Date.now();
        const today = todayStamp(now);
        if (s.monthlyPassExpiresAt <= now || s.lastMonthlyClaimDate === today) return s;
        return { ...s, crystals: s.crystals + 40, lastMonthlyClaimDate: today };
      }),

    claimLevelFund: (lv: number) => {
      const item = LEVEL_FUND_REWARDS.find((f) => f.level === lv);
      if (!item) return;
      updateSave((s) =>
        s.claimedLevelFundLevels.includes(lv) || s.keepLevel < lv
          ? s
          : {
              ...s,
              crystals: s.crystals + item.crystals,
              claimedLevelFundLevels: [...s.claimedLevelFundLevels, lv],
            }
      );
    },

    claimStarterGift: () =>
      updateSave((s) => {
        if (s.starterGiftClaimed) return s;
        const next = applyRewardGrant(s, STARTER_GIFT);
        next.starterGiftClaimed = true;
        return next;
      }),

    claimCheckIn: () => updateSave((s) => claimCheckIn(s) ?? s),

    claimTask: (id: string) => {
      const t = NEWBIE_TASKS.find((x) => x.id === id);
      if (!t) return;
      updateSave((s) => {
        if (s.claimedTasks.includes(id) || t.getValue(s) < t.target) return s;
        const next = applyRewardGrant(s, t.reward);
        next.claimedTasks.push(id);
        return next;
      });
    },

    claimAllTasks: () =>
      updateSave((s) => {
        let cur = s;
        for (const t of NEWBIE_TASKS) {
          if (!cur.claimedTasks.includes(t.id) && t.getValue(cur) >= t.target) {
            cur = applyRewardGrant(cur, t.reward);
            cur.claimedTasks.push(t.id);
          }
        }
        return cur;
      }),

    openChest: () =>
      updateSave((s) => {
        const now = Date.now();
        if (now < s.dailyChestReadyAt) return s;
        return openDailyChest(s, now);
      }),
    chestSpeedUpAd: () => runSimulatedAd(() => updateSave((s) => openDailyChest(s))),
    chestSpeedUpCrystals: () =>
      updateSave((s) => {
        if (s.crystals < DAILY_CHEST_SPEEDUP_CRYSTALS) return s;
        const next = openDailyChest(s);
        next.crystals -= DAILY_CHEST_SPEEDUP_CRYSTALS;
        return next;
      }),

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
      updateSave((s) => {
        if (s.claimedAchievements.includes(id) || a.getValue(s) < a.target) return s;
        const next = applyRewardGrant(s, a.reward);
        next.claimedAchievements.push(id);
        return next;
      });
    },

    claimAllAchievements: () =>
      updateSave((s) => {
        let cur = s;
        for (const a of ACHIEVEMENTS) {
          if (!cur.claimedAchievements.includes(a.id) && a.getValue(cur) >= a.target) {
            cur = applyRewardGrant(cur, a.reward);
            cur.claimedAchievements.push(a.id);
          }
        }
        return cur;
      }),

    claimRank: (rankIdx: number) => {
      const r = RANKS.find((x) => x.index === rankIdx);
      if (!r) return;
      updateSave((s) => {
        if (s.claimedRankMilestones.includes(rankIdx) || s.trophies < r.trophiesRequired) return s;
        const next = applyRewardGrant(s, r.reward);
        next.claimedRankMilestones.push(rankIdx);
        return next;
      });
    },

    claimLevel: (lv: number) => {
      const m = LEVEL_MILESTONES.find((x) => x.level === lv);
      if (!m) return;
      updateSave((s) => {
        if (s.claimedLevelMilestones.includes(lv) || s.keepLevel < lv) return s;
        const next = applyRewardGrant(s, m.reward);
        next.claimedLevelMilestones.push(lv);
        return next;
      });
    },
  };
}
