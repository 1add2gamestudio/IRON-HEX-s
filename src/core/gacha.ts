import { GACHA_CONFIG } from '../data/shop';
import { MAX_UNIT_RANK, UNITS_BY_RARITY } from '../data/units';
import type { GachaPullResult, Rarity, SaveData, UnitId, UnitRank } from '../types/game';
import { normalizeActiveDeck } from './metaRules';

/**
 * Computes exact Legendary probability for the NEXT pull (1-indexed).
 *
 * First Legendary (`isFirstGold === true`, boosted curve):
 * - Pulls 1..10:  3.5%/pull  (~30.0% cumulative early surprise within 10 pulls)
 * - Pulls 11..19: 19.5%/pull (~60.1% cumulative in the teens -> 90.1% by pull 19)
 * - Pulls 20..29: 19.5% + 8.0%/pull ramp (~9.9% tail)
 * - Pull 30:      100% hard pity
 *
 * Second Legendary onward (`isFirstGold === false`, standard curve):
 * - Pulls 1..17:  1.8% base
 * - Pulls 18..29: +8.0% per pull soft-pity ramp
 * - Pull 30:      100% hard pity
 */
export function getNextLegendaryRate(
  currentLegendaryPity: number,
  isFirstGold = false
): number {
  const nextPullNum = currentLegendaryPity + 1;
  if (nextPullNum >= GACHA_CONFIG.hardPityPull) return 1.0;

  if (isFirstGold) {
    const fg = GACHA_CONFIG.firstGold;
    if (nextPullNum <= fg.earlyEndPull) return fg.earlyRate;
    if (nextPullNum <= fg.boostEndPull) return fg.boostRate;
    const lateSteps = nextPullNum - fg.boostEndPull;
    return Math.min(1.0, fg.boostRate + lateSteps * fg.lateStep);
  }

  if (nextPullNum >= GACHA_CONFIG.softPityStartPull) {
    const steps = nextPullNum - GACHA_CONFIG.softPityStartPull + 1;
    return Math.min(1.0, GACHA_CONFIG.baseRates.legendary + steps * GACHA_CONFIG.softPityStep);
  }
  return GACHA_CONFIG.baseRates.legendary;
}

export function performSinglePull(
  save: SaveData,
  rng: () => number = Math.random
): { nextSave: SaveData; result: GachaPullResult } {
  const nextSave: SaveData = structuredClone(save);
  const legendariesPulled = nextSave.gacha.legendariesPulled ?? 0;
  const isFirstGold = legendariesPulled === 0;
  const nextPullNum = nextSave.gacha.legendaryPity + 1;
  const legendaryRate = getNextLegendaryRate(nextSave.gacha.legendaryPity, isFirstGold);
  const triggeredHardPity = nextPullNum >= GACHA_CONFIG.hardPityPull;
  const softStart = isFirstGold
    ? GACHA_CONFIG.firstGold.boostStartPull
    : GACHA_CONFIG.softPityStartPull;
  const triggeredSoftPity = !triggeredHardPity && nextPullNum >= softStart;

  let rarity: Rarity;
  const roll = rng();

  if (roll < legendaryRate) {
    rarity = 'legendary';
  } else if (nextSave.gacha.epicPity + 1 >= GACHA_CONFIG.epicPityMax) {
    rarity = 'epic';
  } else {
    const epicCut = legendaryRate + GACHA_CONFIG.baseRates.epic;
    const rareCut = epicCut + GACHA_CONFIG.baseRates.rare;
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

  // Select unit (Unowned-first guarantee for Legendary until all 3 owned!)
  const pool = UNITS_BY_RARITY[rarity];
  let unitId: UnitId;
  if (rarity === 'legendary') {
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
  useKeysFirst: boolean,
  rng: () => number = Math.random
): { nextSave: SaveData; results: GachaPullResult[] } | null {
  let current = structuredClone(save);

  if (count === 1 && useKeysFirst && current.armoryKeys > 0) {
    current.armoryKeys -= 1;
  } else {
    const cost =
      count === 10 ? GACHA_CONFIG.tenPullCostCrystals : GACHA_CONFIG.singleCostCrystals;
    if (current.crystals < cost) return null;
    current.crystals -= cost;
  }

  const results: GachaPullResult[] = [];
  for (let i = 0; i < count; i++) {
    const step = performSinglePull(current, rng);
    current = step.nextSave;
    results.push(step.result);
  }
  return { nextSave: current, results };
}
