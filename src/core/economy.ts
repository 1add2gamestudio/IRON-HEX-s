import { BUILDING_STATS, UNITS } from '../data/units';
import type { BuildingState, HexTile, Rarity, TileCost, UnitId } from '../types/game';

export interface FlipResolution {
  outcome: 'mine' | 'barracks' | 'tower' | 'empty' | 'cache';
  building: BuildingState | null;
  goldRefund: number;
  unitId?: UnitId;
  fallbackBoosted?: boolean;
}

export interface EconomyContext {
  owner: 'player' | 'enemy';
  deck: UnitId[];
  playerMineBias: number; // 0.50..0.85 hidden luck bias
  consecutiveEmptyMystery: number;
  enemyStatMult: number;
  nextBuildingId: () => string;
  rng: () => number;
}

const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary'];

function pickUnitForTier(
  tier: TileCost,
  deck: UnitId[],
  rng: () => number
): { unitId: UnitId; fallbackBoosted: boolean } {
  const safeDeck = deck.length > 0 ? deck : (['trench_warden'] as UnitId[]);
  const roll = rng();
  let targetRarity: Rarity = 'common';

  // Exact tier drop probabilities:
  // 50g:  65% common / 28% rare / 7% epic
  // 100g: 10% common / 55% rare / 30% epic / 5% legendary
  // 250g: 45% epic / 55% legendary
  if (tier === 250) {
    targetRarity = roll < 0.55 ? 'legendary' : 'epic';
  } else if (tier === 100) {
    if (roll < 0.05) targetRarity = 'legendary';
    else if (roll < 0.35) targetRarity = 'epic';
    else if (roll < 0.9) targetRarity = 'rare';
    else targetRarity = 'common';
  } else {
    if (roll < 0.07) targetRarity = 'epic';
    else if (roll < 0.35) targetRarity = 'rare';
    else targetRarity = 'common';
  }

  // 1. Exact rarity match in deck
  const exact = safeDeck.filter((id) => UNITS[id].rarity === targetRarity);
  if (exact.length > 0) {
    return {
      unitId: exact[Math.floor(rng() * exact.length)],
      fallbackBoosted: false,
    };
  }

  // 2. Strictly downward fallback to highest unlocked rarity below targetRarity
  const targetIdx = RARITY_ORDER.indexOf(targetRarity);
  for (let idx = targetIdx - 1; idx >= 0; idx--) {
    const lowerMatches = safeDeck.filter((id) => UNITS[id].rarity === RARITY_ORDER[idx]);
    if (lowerMatches.length > 0) {
      return {
        unitId: lowerMatches[Math.floor(rng() * lowerMatches.length)],
        fallbackBoosted: true,
      };
    }
  }

  // 3. Safety fallback if deck only has rarities higher than rolled
  for (let idx = targetIdx + 1; idx < RARITY_ORDER.length; idx++) {
    const higherMatches = safeDeck.filter((id) => UNITS[id].rarity === RARITY_ORDER[idx]);
    if (higherMatches.length > 0) {
      return {
        unitId: higherMatches[Math.floor(rng() * higherMatches.length)],
        fallbackBoosted: false,
      };
    }
  }

  return { unitId: safeDeck[0], fallbackBoosted: false };
}

function makeBuilding(
  kind: 'mine' | 'barracks' | 'tower',
  owner: 'player' | 'enemy',
  tier: TileCost,
  enemyStatMult: number,
  nextId: () => string,
  unitId?: UnitId
): BuildingState {
  const hpMult = owner === 'enemy' ? enemyStatMult : 1;
  if (kind === 'mine') {
    const baseHp =
      tier >= 250 ? BUILDING_STATS.mineHp + 220 : tier >= 100 ? BUILDING_STATS.mineHp + 90 : BUILDING_STATS.mineHp;
    return {
      id: nextId(),
      kind: 'mine',
      owner,
      hp: Math.round(baseHp * hpMult),
      maxHp: Math.round(baseHp * hpMult),
      tier,
      timer: 1.5, // First gold tick arrives quickly for snappy feedback
      interval: BUILDING_STATS.mineInterval,
      hitFlash: 0,
    };
  }
  if (kind === 'tower') {
    const baseHp = BUILDING_STATS.towerHp + (tier >= 100 ? 160 : 0);
    return {
      id: nextId(),
      kind: 'tower',
      owner,
      hp: Math.round(baseHp * hpMult),
      maxHp: Math.round(baseHp * hpMult),
      tier,
      timer: 0.2,
      interval: BUILDING_STATS.towerCooldown,
      hitFlash: 0,
      aimAngle: owner === 'player' ? -Math.PI / 2 : Math.PI / 2,
      recoil: 0,
    };
  }
  const baseHp = BUILDING_STATS.barracksHp[tier] ?? 280;
  const interval = BUILDING_STATS.barracksInterval[tier] ?? 13.5;
  return {
    id: nextId(),
    kind: 'barracks',
    owner,
    hp: Math.round(baseHp * hpMult),
    maxHp: Math.round(baseHp * hpMult),
    tier,
    unitId,
    timer: interval * 0.75, // Spawns opening wave promptly (~3.4-4.0s) after flip
    interval,
    hitFlash: 0,
  };
}

export function resolveTileFlip(tile: HexTile, ctx: EconomyContext): FlipResolution {
  // Mystery ? 25g tile: ~70% empty with 3-empty hard pity & hidden player mine boost
  if (tile.intent === 'mystery') {
    const mineBonus = ctx.owner === 'player' ? (ctx.playerMineBias - 0.5) * 0.22 : -0.02;
    const hitPity = ctx.owner === 'player' && ctx.consecutiveEmptyMystery >= 3;
    const roll = ctx.rng();
    const emptyThreshold = hitPity ? 0 : Math.max(0.55, 0.7 - mineBonus);

    if (roll < emptyThreshold) {
      return { outcome: 'empty', building: null, goldRefund: 5 };
    }
    const rewardRoll = ctx.rng();
    const mineCut = 0.28 + mineBonus;
    if (rewardRoll < mineCut) {
      return {
        outcome: 'mine',
        building: makeBuilding('mine', ctx.owner, 50, ctx.enemyStatMult, ctx.nextBuildingId),
        goldRefund: 0,
      };
    }
    if (rewardRoll < mineCut + 0.44) {
      const picked = pickUnitForTier(50, ctx.deck, ctx.rng);
      return {
        outcome: 'barracks',
        building: makeBuilding('barracks', ctx.owner, 50, ctx.enemyStatMult, ctx.nextBuildingId, picked.unitId),
        goldRefund: 0,
        unitId: picked.unitId,
        fallbackBoosted: picked.fallbackBoosted,
      };
    }
    if (rewardRoll < mineCut + 0.62) {
      return {
        outcome: 'tower',
        building: makeBuilding('tower', ctx.owner, 50, ctx.enemyStatMult, ctx.nextBuildingId),
        goldRefund: 0,
      };
    }
    return { outcome: 'cache', building: null, goldRefund: 50 };
  }

  // Explicitly marked Gold Mine tiles always construct a Gold Mine
  if (tile.intent === 'mine') {
    return {
      outcome: 'mine',
      building: makeBuilding('mine', ctx.owner, tile.cost, ctx.enemyStatMult, ctx.nextBuildingId),
      goldRefund: 0,
    };
  }

  if (tile.intent === 'tower') {
    return {
      outcome: 'tower',
      building: makeBuilding('tower', ctx.owner, tile.cost, ctx.enemyStatMult, ctx.nextBuildingId),
      goldRefund: 0,
    };
  }

  const picked = pickUnitForTier(tile.cost, ctx.deck, ctx.rng);
  return {
    outcome: 'barracks',
    building: makeBuilding('barracks', ctx.owner, tile.cost, ctx.enemyStatMult, ctx.nextBuildingId, picked.unitId),
    goldRefund: 0,
    unitId: picked.unitId,
    fallbackBoosted: picked.fallbackBoosted,
  };
}

export function getMineYield(tier: TileCost | 0, isOverclock: boolean): number {
  let base = BUILDING_STATS.mineYieldBase;
  if (tier >= 250) base = 34;
  else if (tier >= 100) base = 19;
  return isOverclock ? Math.round(base * 1.5) : base;
}
