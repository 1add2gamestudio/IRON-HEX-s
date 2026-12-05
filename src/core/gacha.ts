import { GACHA_CONFIG } from '../data/shop';
import { MAX_UNIT_RANK, UNITS_BY_RARITY } from '../data/units';
import type { GachaPullResult, Rarity, SaveData, UnitId, UnitRank } from '../types/game';
import { normalizeActiveDeck } from './metaRules';

/**
 * Computes exact Legendary probability for the NEXT pull (1-indexed).
 * - Pulls 1..35:  0.8% base
 * - Pulls 36..49: +6.5% per pull soft-pity ramp
 * - Pull 50:      100% hard pity (guaranteed unowned Legendary until all 3 owned)
 */
export function getNextLegendaryRate(
  currentLegendaryPity: number,
  _isFirstGold = false
): number {
  const nextPullNum = currentLegendaryPity + 1;
  if (nextPullNum >= GACHA_CONFIG.hardPityPull) return 1.0;

  if (nextPullNum >= GACHA_CONFIG.softPityStartPull) {
    const steps = nextPullNum - GACHA_CONFIG.softPityStartPull + 1;
    return Math.min(1.0, GACHA_CONFIG.baseRates.legendary + steps * GACHA_CONFIG.softPityStep);
  }
  return GACHA_CONFIG.baseRates.legendary;
}

/**
 * Computes exact Epic probability for the NEXT pull (1-indexed).
 * - Pulls 1..17:  4.2% base
 * - Pulls 18..24: +10.0% per pull soft-pity ramp
 * - Pull 25:      100% hard pity (guaranteed Epic+)
 */
export function getNextEpicRate(currentEpicPity: number): number {
  const nextPullNum = currentEpicPity + 1;
  if (nextPullNum >= GACHA_CONFIG.epicPityMax) return 1.0;
  if (nextPullNum >= GACHA_CONFIG.epicSoftPityStartPull) {
    const steps = nextPullNum - GACHA_CONFIG.epicSoftPityStartPull + 1;
    return Math.min(1.0, GACHA_CONFIG.baseRates.epic + steps * GACHA_CONFIG.epicSoftPityStep);
  }
  return GACHA_CONFIG.baseRates.epic;
}

export function performSinglePull(
  save: SaveData,
  rng: () => number = Math.random
): { nextSave: SaveData; result: GachaPullResult } {
  const nextSave: SaveData = structuredClone(save);
  const legendariesPulled = nextSave.gacha.legendariesPulled ?? 0;
  const nextPullNum = nextSave.gacha.legendaryPity + 1;
  const legendaryRate = getNextLegendaryRate(nextSave.gacha.legendaryPity);
  const epicRate = getNextEpicRate(nextSave.gacha.epicPity);
  const triggeredHardPity = nextPullNum >= GACHA_CONFIG.hardPityPull;
  const triggeredSoftPity = !triggeredHardPity && nextPullNum >= GACHA_CONFIG.softPityStartPull;
  const isFirstTutorialPull = nextSave.gacha.totalPulls === 0 && !triggeredHardPity;

  let rarity: Rarity;
  const roll = rng();

  if (isFirstTutorialPull) {
    // Tutorial first pull: strictly Blue (Rare 85%) or Purple (Epic 15%), never Common or Legendary
    rarity = roll < 0.15 ? 'epic' : 'rare';
  } else if (roll < legendaryRate) {
    rarity = 'legendary';
  } else if (nextSave.gacha.epicPity + 1 >= GACHA_CONFIG.epicPityMax) {
    rarity = 'epic';
  } else {
    const epicCut = legendaryRate + epicRate;
    const rem = Math.max(0, 1 - epicCut);
    const rareShare =
      GACHA_CONFIG.baseRates.rare /
      (GACHA_CONFIG.baseRates.rare + GACHA_CONFIG.baseRates.common);
    const rareCut = epicCut + rem * rareShare;
    if (roll < epicCut) rarity = 'epic';
    else if (roll < rareCut) rarity = 'rare';
    else rarity = 'common';
  }

  // Update pity counters
  nextSave.gacha.totalPulls += 1;
  if (rarity === 'legendary') {
    nextSave.gacha.legendaryPity = 0;
    nextSave.gacha.epicPity = 0;
    nextSave.gacha.legendariesPulled = legendariesPulled + 1;
  } else if (rarity === 'epic') {
    nextSave.gacha.legendaryPity += 1;
    nextSave.gacha.epicPity = 0;
  } else {
    nextSave.gacha.legendaryPity += 1;
    nextSave.gacha.epicPity += 1;
  }

  // Select unit (Unowned-first guarantee for Legendary and for the tutorial first pull)
  const pool = UNITS_BY_RARITY[rarity];
  let unitId: UnitId;
  if (rarity === 'legendary' || isFirstTutorialPull) {
    const unowned = pool.filter((id) => !nextSave.units[id].unlocked);
    const pickPool = unowned.length > 0 ? unowned : pool;
    unitId = pickPool[Math.floor(rng() * pickPool.length)];
  } else {
    unitId = pool[Math.floor(rng() * pool.length)];
  }

  const prog = nextSave.units[unitId];
  const isNew = !prog.unlocked;
  const isDuplicate = !isNew;
  let storedCopy = false;
  const rankedUpTo: UnitRank | null = null;
  let isOverflow = false;
  let bonusCoins: number = GACHA_CONFIG.pullBaseCoins[rarity];
  let refundCrystals = 0;

  if (isNew) {
    prog.unlocked = true;
    prog.level = 1;
    prog.rank = 0;
    prog.copies = 0;
    nextSave.activeDeck = normalizeActiveDeck(nextSave.activeDeck, nextSave.units);
  } else {
    const curCopies = prog.copies ?? 0;
    if (prog.rank + curCopies < MAX_UNIT_RANK) {
      prog.copies = curCopies + 1;
      storedCopy = true;
    } else {
      isOverflow = true;
      bonusCoins = GACHA_CONFIG.overflowCoins[rarity];
      refundCrystals = GACHA_CONFIG.overflowCrystals[rarity];
    }
  }

  nextSave.coins += bonusCoins;
  nextSave.crystals += refundCrystals;

  return {
    nextSave,
    result: {
      unitId,
      rarity,
      isNew,
      isDuplicate,
      storedCopy,
      rankedUpTo,
      isOverflow,
      bonusCoins,
      refundCrystals,
      triggeredSoftPity: rarity === 'legendary' && triggeredSoftPity,
      triggeredHardPity: rarity === 'legendary' && triggeredHardPity,
    },
  };
}

export function executeArmoryRequisition(
  save: SaveData,
  count: 1 | 10,
  rng: () => number = Math.random
): { nextSave: SaveData; results: GachaPullResult[] } | null {
  let current = structuredClone(save);

  const cost =
    count === 10 ? GACHA_CONFIG.tenPullCostCrystals : GACHA_CONFIG.singleCostCrystals;
  if (current.crystals < cost) return null;
  current.crystals -= cost;

  const results: GachaPullResult[] = [];
  for (let i = 0; i < count; i++) {
    const step = performSinglePull(current, rng);
    current = step.nextSave;
    results.push(step.result);
  }
  return { nextSave: current, results };
}
