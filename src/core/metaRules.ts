import { FEATURES } from '../config/features';
import {
  ACHIEVEMENTS,
  CHECK_IN_REWARDS,
  CODEX_MILESTONES,
  DAILY_CHEST_REWARD,
  LEVEL_MILESTONES,
  NEWBIE_TASKS,
  RANKS,
  WHEEL_SLICES,
  xpRequiredForLevel,
} from '../data/rewards';
import { BLACK_MARKET_POOL, GACHA_CONFIG, LEVEL_FUND_REWARDS, type BlackMarketOffer } from '../data/shop';
import {
  KEEP_UPGRADE_COINS,
  MAX_KEEP_LEVEL,
  MAX_UNIT_LEVEL,
  MAX_UNIT_RANK,
  RARITY_SLOTS,
  UNIT_UPGRADE_COINS,
  UNITS,
  UNITS_BY_RARITY,
} from '../data/units';
import type {
  BattleCgTier,
  BattleSnapshot,
  OwnedUnitProgress,
  RewardGrant,
  SaveData,
  StageDef,
  UnitId,
  UnitRank,
} from '../types/game';
import { resolveBattleCgTier } from './battleCg';

/**
 * Enforces the 4-Rarity-Slot Squad invariant (1 active unit per unlocked rarity:
 * Common / Rare / Epic / Legendary), preserving the player's chosen unit for each
 * rarity and auto-equipping newly unlocked rarities.
 */
export function normalizeActiveDeck(
  activeDeck: readonly UnitId[],
  units: Record<UnitId, OwnedUnitProgress>
): UnitId[] {
  const normalized: UnitId[] = [];
  for (const rarity of RARITY_SLOTS) {
    const existing = activeDeck.find(
      (id) => UNITS[id]?.rarity === rarity && Boolean(units[id]?.unlocked)
    );
    if (existing) {
      normalized.push(existing);
      continue;
    }
    const fallback = UNITS_BY_RARITY[rarity].find((id) => Boolean(units[id]?.unlocked));
    if (fallback) {
      normalized.push(fallback);
    }
  }
  return normalized.length > 0 ? normalized : ['trench_warden'];
}

export function todayStamp(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function applyRewardGrant(save: SaveData, reward: RewardGrant): SaveData {
  const next = structuredClone(save);
  if (reward.coins) next.coins += reward.coins;
  if (reward.crystals) next.crystals += reward.crystals;
  if (reward.unitId) {
    const u = next.units[reward.unitId];
    const rarity = UNITS[reward.unitId].rarity;
    if (!u.unlocked) {
      u.unlocked = true;
      u.level = 1;
      u.rank = 0;
      u.copies = 0;
      next.activeDeck = normalizeActiveDeck(next.activeDeck, next.units);
    } else {
      const curCopies = u.copies ?? 0;
      if (u.rank + curCopies < MAX_UNIT_RANK) {
        u.copies = curCopies + 1;
      } else {
        next.coins += GACHA_CONFIG.overflowCoins[rarity];
        next.crystals += GACHA_CONFIG.overflowCrystals[rarity];
      }
    }
  }
  return next;
}

export function canPromoteUnit(save: SaveData, unitId: UnitId): boolean {
  const unit = save.units[unitId];
  if (!unit || !unit.unlocked) return false;
  if (unit.rank >= MAX_UNIT_RANK) return false;
  return (unit.copies ?? 0) >= 1;
}

export function promoteUnit(save: SaveData, unitId: UnitId): SaveData | null {
  if (!canPromoteUnit(save, unitId)) return null;
  const next = structuredClone(save);
  const unit = next.units[unitId];
  unit.copies = Math.max(0, (unit.copies ?? 0) - 1);
  unit.rank = (unit.rank + 1) as UnitRank;
  next.totalUpgrades += 1;
  return next;
}

export function getUnitUpgradeCost(level: number): { coins: number } | null {
  if (level >= MAX_UNIT_LEVEL) return null;
  return {
    coins: UNIT_UPGRADE_COINS[level] ?? 4000,
  };
}

export function upgradeUnit(save: SaveData, unitId: UnitId): SaveData | null {
  const unit = save.units[unitId];
  if (!unit || !unit.unlocked) return null;
  const cost = getUnitUpgradeCost(unit.level);
  if (!cost) return null;
  if (save.coins < cost.coins) return null;

  const next = structuredClone(save);
  next.coins -= cost.coins;
  next.units[unitId].level += 1;
  next.totalUpgrades += 1;
  return next;
}

export function upgradeKeep(save: SaveData): SaveData | null {
  if (save.keepLevel >= MAX_KEEP_LEVEL) return null;
  const cost = KEEP_UPGRADE_COINS[save.keepLevel] ?? 4800;
  if (save.coins < cost) return null;

  const next = structuredClone(save);
  next.coins -= cost;
  next.keepLevel += 1;
  next.level = Math.max(next.level, next.keepLevel);
  next.totalUpgrades += 1;
  return next;
}

export function toggleDeckUnit(save: SaveData, unitId: UnitId): SaveData {
  if (!save.units[unitId]?.unlocked) return save;
  const next = structuredClone(save);
  const targetRarity = UNITS[unitId].rarity;
  const filtered = next.activeDeck.filter((id) => UNITS[id]?.rarity !== targetRarity);
  filtered.push(unitId);
  next.activeDeck = normalizeActiveDeck(filtered, next.units);
  return next;
}

export function settleBattleResult(
  save: SaveData,
  stage: StageDef,
  snap: BattleSnapshot,
  now = Date.now()
): {
  nextSave: SaveData;
  won: boolean;
  coinsEarned: number;
  crystalsEarned: number;
  xpEarned: number;
  trophiesDelta: number;
  unlockedNewCg: BattleCgTier | null;
} {
  const next = structuredClone(save);
  const won =
    snap.outcome === 'victory_checkmate' || snap.outcome === 'victory_territory';
  const checkmate = snap.outcome === 'victory_checkmate';

  const resolvedCg = resolveBattleCgTier(snap);
  next.unlockedCgs = Array.isArray(next.unlockedCgs) ? [...next.unlockedCgs] : [];
  let unlockedNewCg: BattleCgTier | null = null;
  if (!next.unlockedCgs.includes(resolvedCg.tier)) {
    next.unlockedCgs.push(resolvedCg.tier);
    unlockedNewCg = resolvedCg.tier;
  }

  next.totalMatches += 1;
  next.totalTilesFlipped += snap.tilesFlipped;
  next.totalMinesBuilt += snap.minesBuilt;

  const monthlyBoost = next.monthlyPassExpiresAt > now ? 1.15 : 1.0;
  const coinsEarned = won ? Math.round(stage.rewardCoins * monthlyBoost) : 0; // defeat: no reward (owner decision 2026-12-31)
  let crystalsEarned = 0;
  const xpEarned = won ? stage.rewardXp : 0;
  // 1 battle victory = +1 trophy; defeat does not deduct trophies
  const trophiesDelta = won ? 1 : 0;

  if (won) {
    next.totalWins += 1;
    if (checkmate) next.totalCheckmates += 1;
    next.consecutiveLosses = 0;
    if (stage.id > next.highestClearedStage) {
      next.highestClearedStage = stage.id;
      crystalsEarned = stage.firstClearCrystals;
      next.selectedStage = Math.min(20, stage.id + 1);
    }
  } else {
    next.consecutiveLosses += 1;
  }

  next.coins += coinsEarned;
  next.crystals += crystalsEarned;
  next.trophies = Math.max(0, next.trophies + trophiesDelta);
  next.xp += xpEarned;

  while (next.xp >= xpRequiredForLevel(next.level)) {
    next.xp -= xpRequiredForLevel(next.level);
    next.level += 1;
  }

  return {
    nextSave: next,
    won,
    coinsEarned,
    crystalsEarned,
    xpEarned,
    trophiesDelta,
    unlockedNewCg,
  };
}

export function canCheckInToday(save: SaveData, now = Date.now()): boolean {
  return save.lastCheckInDate !== todayStamp(now);
}

export function claimCheckIn(save: SaveData, now = Date.now()): SaveData | null {
  if (!canCheckInToday(save, now)) return null;
  const dayIdx = save.checkInDay % CHECK_IN_REWARDS.length;
  const reward = CHECK_IN_REWARDS[dayIdx];
  const next = applyRewardGrant(save, reward);
  next.checkInDay = (dayIdx + 1) % CHECK_IN_REWARDS.length;
  next.lastCheckInDate = todayStamp(now);
  return next;
}

export function openDailyChest(save: SaveData, useAd: boolean, now = Date.now()): SaveData | null {
  const today = todayStamp(now);
  if (useAd && !FEATURES.ENABLE_ADS) return null;
  if (!useAd && save.dailyChestDate === today) return null;
  if (useAd && save.dailyChestAdDate === today) return null;
  const next = applyRewardGrant(save, DAILY_CHEST_REWARD);
  if (useAd) next.dailyChestAdDate = today;
  else next.dailyChestDate = today;
  return next;
}

export function spinLuckyWheel(
  save: SaveData,
  useAd: boolean,
  rng: () => number = Math.random,
  now = Date.now()
): { nextSave: SaveData; sliceIndex: number; reward: RewardGrant } | null {
  const today = todayStamp(now);
  if (useAd && !FEATURES.ENABLE_ADS) return null;
  if (!useAd && save.dailyWheelDate === today) return null;
  if (useAd && save.dailyWheelAdUsedDate === today) return null;

  const totalWeight = WHEEL_SLICES.reduce((acc, s) => acc + s.weight, 0);
  let r = rng() * totalWeight;
  let pickedIdx = 0;
  for (let i = 0; i < WHEEL_SLICES.length; i++) {
    r -= WHEEL_SLICES[i].weight;
    if (r <= 0) {
      pickedIdx = i;
      break;
    }
  }
  const reward = WHEEL_SLICES[pickedIdx].reward;
  const next = applyRewardGrant(save, reward);
  if (useAd) next.dailyWheelAdUsedDate = today;
  else next.dailyWheelDate = today;
  return { nextSave: next, sliceIndex: pickedIdx, reward };
}

export function getDailyBlackMarketOffers(now = Date.now()): BlackMarketOffer[] {
  const d = new Date(now);
  const localMidnightUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const dayNum = Math.floor(localMidnightUtc / (24 * 60 * 60 * 1000));
  const epicIdx = ((dayNum % 3) + 3) % 3; // 0..2
  const legIdx = 3 + (((dayNum % 3) + 3) % 3); // 3..5
  return [BLACK_MARKET_POOL[epicIdx], BLACK_MARKET_POOL[legIdx]];
}

export function getUnlockedUnitCount(save: SaveData): number {
  return Object.values(save.units).filter((u) => u.unlocked).length;
}

export function getCurrentRankIndex(trophies: number): number {
  let idx = 0;
  for (const r of RANKS) {
    if (trophies >= r.trophiesRequired) idx = r.index;
  }
  return idx;
}

export function getRedDotCounts(save: SaveData, now = Date.now()): {
  checkIn: boolean;
  tasks: number;
  chest: boolean;
  wheel: boolean;
  achievements: number;
  milestones: number;
  codex: number;
  promotable: number;
  shop: boolean;
} {
  const unlockedCount = getUnlockedUnitCount(save);
  const tasks =
    (!save.starterGiftClaimed ? 1 : 0) +
    NEWBIE_TASKS.filter(
      (t) => !save.claimedTasks.includes(t.id) && t.getValue(save) >= t.target
    ).length;

  const achievements = ACHIEVEMENTS.filter(
    (a) => !save.claimedAchievements.includes(a.id) && a.getValue(save) >= a.target
  ).length;

  const rankReady = RANKS.filter(
    (r) =>
      r.index > 0 &&
      save.trophies >= r.trophiesRequired &&
      !save.claimedRankMilestones.includes(r.index)
  ).length;

  // Commander Level Milestones are tied to Core Reactor level (keepLevel 1..10)
  const levelReady = LEVEL_MILESTONES.filter(
    (m) => save.keepLevel >= m.level && !save.claimedLevelMilestones.includes(m.level)
  ).length;

  const codex = CODEX_MILESTONES.filter(
    (m) => unlockedCount >= m.count && !save.claimedCodexMilestones.includes(m.count)
  ).length;

  const promotable = (Object.keys(save.units) as UnitId[]).filter((id) =>
    canPromoteUnit(save, id)
  ).length;

  const today = todayStamp(now);
  const monthlyClaimable =
    save.monthlyPassExpiresAt > now && save.lastMonthlyClaimDate !== today;
  const levelFundClaimable =
    save.levelFundPurchased &&
    LEVEL_FUND_REWARDS.some(
      (f) => save.keepLevel >= f.level && !save.claimedLevelFundLevels.includes(f.level)
    );

  return {
    checkIn: canCheckInToday(save, now),
    tasks,
    chest: save.dailyChestDate !== today || (FEATURES.ENABLE_ADS && save.dailyChestAdDate !== today),
    wheel: save.dailyWheelDate !== today,
    achievements,
    milestones: rankReady + levelReady,
    codex,
    promotable,
    shop: FEATURES.ENABLE_IAP && (monthlyClaimable || levelFundClaimable),
  };
}
