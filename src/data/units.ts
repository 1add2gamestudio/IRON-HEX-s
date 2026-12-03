import type { Rarity, UnitDef, UnitId } from '../types/game';

export const UNITS: Record<UnitId, UnitDef> = {
  // === WHITE (COMMON · 1.0x Baseline): Melee / Ranged / Healer ===
  trench_warden: {
    id: 'trench_warden',
    rarity: 'common',
    unitClass: 'melee',
    squadSize: 2,
    baseHp: 210,
    baseAtk: 22,
    attackCooldown: 1.0,
    range: 0.72,
    speed: 0.68,
    armor: 'heavy',
    rangedResist: 0.25,
    accentColor: '#69B578',
  },
  rivet_gunner: {
    id: 'rivet_gunner',
    rarity: 'common',
    unitClass: 'ranged',
    squadSize: 2,
    baseHp: 92,
    baseAtk: 14,
    attackCooldown: 0.95,
    range: 2.55,
    speed: 0.68,
    armor: 'light',
    counterTag: 'light',
    counterMult: 1.25,
    accentColor: '#76C7B7',
  },
  scrap_hound: {
    id: 'scrap_hound',
    rarity: 'common',
    unitClass: 'healer',
    squadSize: 2,
    baseHp: 110,
    baseAtk: 20, // Heal per tick
    attackCooldown: 1.15,
    range: 2.0,
    speed: 0.72,
    armor: 'light',
    healsAllies: true,
    accentColor: '#34D399',
  },

  // === BLUE (RARE · ~1.5x Power Tier): Melee / Ranged / Healer ===
  piston_lancer: {
    id: 'piston_lancer',
    rarity: 'rare',
    unitClass: 'melee',
    squadSize: 2,
    baseHp: 270,
    baseAtk: 34,
    attackCooldown: 0.9,
    range: 0.8,
    speed: 0.9,
    armor: 'light',
    counterTag: 'heavy',
    counterMult: 1.3,
    accentColor: '#38BDF8',
  },
  cinder_trooper: {
    id: 'cinder_trooper',
    rarity: 'rare',
    unitClass: 'ranged',
    squadSize: 2,
    baseHp: 145,
    baseAtk: 22,
    attackCooldown: 1.1,
    range: 2.15,
    speed: 0.72,
    armor: 'light',
    splashRadius: 0.9,
    accentColor: '#F59E0B',
  },
  sapper_engineer: {
    id: 'sapper_engineer',
    rarity: 'rare',
    unitClass: 'healer',
    squadSize: 2,
    baseHp: 135,
    baseAtk: 26, // Heal per tick + haste (2-unit squad)
    attackCooldown: 1.15,
    range: 2.25,
    speed: 0.7,
    armor: 'light',
    healsAllies: true,
    healSpeedBuffSec: 2.6,
    accentColor: '#2DD4BF',
  },

  // === PURPLE (EPIC · ~2.4x Game-Changer Tier): Melee / Ranged / Healer ===
  aegis_automaton: {
    id: 'aegis_automaton',
    rarity: 'epic',
    unitClass: 'melee',
    squadSize: 1,
    baseHp: 780,
    baseAtk: 72,
    attackCooldown: 1.1,
    range: 0.85,
    speed: 0.58,
    armor: 'heavy',
    rangedResist: 0.3,
    accentColor: '#A855F7',
  },
  voltaic_sniper: {
    id: 'voltaic_sniper',
    rarity: 'epic',
    unitClass: 'ranged',
    squadSize: 1,
    baseHp: 210,
    baseAtk: 58,
    attackCooldown: 1.25,
    range: 3.65,
    speed: 0.66,
    armor: 'light',
    accentColor: '#38BDF8',
  },
  field_chirurgeon: {
    id: 'field_chirurgeon',
    rarity: 'epic',
    unitClass: 'healer',
    squadSize: 1,
    baseHp: 360,
    baseAtk: 54, // AoE heal per tick
    attackCooldown: 1.25,
    range: 2.4,
    speed: 0.68,
    armor: 'light',
    healsAllies: true,
    healSplashRadius: 1.75,
    accentColor: '#34D399',
  },

  // === GOLD (LEGENDARY · ~3.6x Tide-Turner Tier): Melee / Ranged / Healer ===
  siege_dreadnought: {
    id: 'siege_dreadnought',
    rarity: 'legendary',
    unitClass: 'melee',
    squadSize: 1,
    baseHp: 1380,
    baseAtk: 125,
    attackCooldown: 1.35,
    range: 0.95,
    speed: 0.56,
    armor: 'siege',
    buildingDmgMult: 2.2,
    targetsBuildingsOnly: true,
    accentColor: '#FAD02C',
  },
  ironclad_mortar: {
    id: 'ironclad_mortar',
    rarity: 'legendary',
    unitClass: 'ranged',
    squadSize: 1,
    baseHp: 460,
    baseAtk: 115,
    attackCooldown: 1.95,
    range: 4.2,
    speed: 0.54,
    armor: 'siege',
    splashRadius: 1.35,
    buildingDmgMult: 1.4,
    accentColor: '#FDE047',
  },
  ash_inquisitor: {
    id: 'ash_inquisitor',
    rarity: 'legendary',
    unitClass: 'healer',
    squadSize: 1,
    baseHp: 740,
    baseAtk: 92, // Wide golden AoE heal + haste
    attackCooldown: 1.15,
    range: 2.65,
    speed: 0.72,
    armor: 'heavy',
    healsAllies: true,
    healSplashRadius: 2.3,
    healSpeedBuffSec: 2.8,
    holyHeal: true,
    accentColor: '#FACC15',
  },
};

export const UNIT_LIST: UnitDef[] = Object.values(UNITS);

export const RARITY_SLOTS: readonly Rarity[] = ['common', 'rare', 'epic', 'legendary'];

export const UNITS_BY_RARITY: Record<Rarity, UnitId[]> = {
  common: ['trench_warden', 'rivet_gunner', 'scrap_hound'],
  rare: ['piston_lancer', 'cinder_trooper', 'sapper_engineer'],
  epic: ['aegis_automaton', 'voltaic_sniper', 'field_chirurgeon'],
  legendary: ['siege_dreadnought', 'ironclad_mortar', 'ash_inquisitor'],
};

export const MAX_UNIT_LEVEL = 10;
export const MAX_UNIT_RANK = 2;
export const MAX_KEEP_LEVEL = 10;

// 3-Tier Inflection Jump Curves (~1 upgrade per 2 stages across 20 stages):
// Tier 1 (Lv.1->4): light starter cost | Tier 2 (Lv.4->7): sharp mid-game jump | Tier 3 (Lv.7->10): endgame jump
export const UNIT_UPGRADE_COINS = [0, 120, 220, 360, 1000, 1700, 2700, 5800, 9600, 15000];
export const KEEP_UPGRADE_COINS = [0, 150, 280, 450, 1200, 2000, 3200, 6800, 11000, 17000];

export const KEEP_BASE_HP = 1900;
export const KEEP_BASE_INCOME = 2.6;
export const BUILDING_STATS = {
  mineHp: 320,
  mineYieldBase: 14,
  mineInterval: 5.5,
  towerHp: 680,
  towerAtk: 42,
  towerRange: 6.2,
  towerCooldown: 0.72,
  towerSplashRadius: 0.8,
  keepAtk: 34,
  keepRange: 3.4,
  keepCooldown: 0.85,
  barracksHp: { 50: 340, 100: 460, 250: 640 } as Record<number, number>,
  barracksInterval: { 50: 9.5, 100: 10.2, 250: 11.0 } as Record<number, number>,
  barracksStatMult: { 50: 1.0, 100: 1.15, 250: 1.35 } as Record<number, number>,
};

const RANK_LABELS: Record<Rarity, readonly [string, string, string]> = {
  common: ['C', 'C+', 'C++'],
  rare: ['B', 'B+', 'B++'],
  epic: ['A', 'A+', 'A++'],
  legendary: ['S', 'SS', 'SSS'],
};

export function getUnitRankLabel(rarity: Rarity, rank: number): string {
  const clamped = Math.max(0, Math.min(MAX_UNIT_RANK, Math.floor(rank)));
  return RANK_LABELS[rarity][clamped];
}

export function getUnitRankStatMult(rank: number): number {
  if (rank >= 2) return 1.4;
  if (rank === 1) return 1.18;
  return 1.0;
}

export function getUnitRankCooldownMult(rank: number): number {
  return rank >= 2 ? 0.88 : 1.0;
}

export function getUnitScaledStats(
  id: UnitId,
  level: number,
  rank = 0
): { hp: number; atk: number; cooldownMult: number } {
  const def = UNITS[id];
  const lv = Math.max(1, Math.min(MAX_UNIT_LEVEL, level));
  const rankMult = getUnitRankStatMult(rank);
  return {
    hp: Math.round(def.baseHp * (1 + (lv - 1) * 0.1) * rankMult),
    atk: Math.round(def.baseAtk * (1 + (lv - 1) * 0.09) * rankMult),
    cooldownMult: getUnitRankCooldownMult(rank),
  };
}

export function getKeepStats(level: number): { maxHp: number; passiveIncome: number } {
  const lv = Math.max(1, Math.min(MAX_KEEP_LEVEL, level));
  return {
    maxHp: Math.round(KEEP_BASE_HP * (1 + (lv - 1) * 0.085)),
    passiveIncome: Number((KEEP_BASE_INCOME + (lv - 1) * 0.2).toFixed(2)),
  };
}

export function getUnlockedSquadSlots(_highestClearedStage?: number): number {
  return RARITY_SLOTS.length;
}
