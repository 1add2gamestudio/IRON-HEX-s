import type { Rarity, UnitDef, UnitId } from '../types/game';

export const UNITS: Record<UnitId, UnitDef> = {
  // === WHITE (COMMON): Melee / Ranged / Healer ===
  trench_warden: {
    id: 'trench_warden',
    rarity: 'common',
    unitClass: 'melee',
    squadSize: 2,
    baseHp: 150,
    baseAtk: 13,
    attackCooldown: 1.0,
    range: 0.72,
    speed: 0.98,
    armor: 'heavy',
    rangedResist: 0.25,
    accentColor: '#69B578',
  },
  rivet_gunner: {
    id: 'rivet_gunner',
    rarity: 'common',
    unitClass: 'ranged',
    squadSize: 2,
    baseHp: 82,
    baseAtk: 16,
    attackCooldown: 0.9,
    range: 2.1,
    speed: 0.96,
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
    baseHp: 94,
    baseAtk: 16,
    attackCooldown: 1.1,
    range: 1.8,
    speed: 1.04,
    armor: 'light',
    healsAllies: true,
    accentColor: '#34D399',
  },

  // === BLUE (RARE): Melee / Ranged / Healer ===
  piston_lancer: {
    id: 'piston_lancer',
    rarity: 'rare',
    unitClass: 'melee',
    squadSize: 2,
    baseHp: 126,
    baseAtk: 24,
    attackCooldown: 0.85,
    range: 0.78,
    speed: 1.32,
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
    baseHp: 125,
    baseAtk: 20,
    attackCooldown: 1.1,
    range: 1.45,
    speed: 1.02,
    armor: 'light',
    splashRadius: 0.85,
    accentColor: '#F59E0B',
  },
  sapper_engineer: {
    id: 'sapper_engineer',
    rarity: 'rare',
    unitClass: 'healer',
    squadSize: 1,
    baseHp: 148,
    baseAtk: 28,
    attackCooldown: 1.2,
    range: 2.05,
    speed: 0.98,
    armor: 'light',
    healsAllies: true,
    healSpeedBuffSec: 2.4,
    accentColor: '#2DD4BF',
  },

  // === PURPLE (EPIC): Melee / Ranged / Healer ===
  aegis_automaton: {
    id: 'aegis_automaton',
    rarity: 'epic',
    unitClass: 'melee',
    squadSize: 1,
    baseHp: 365,
    baseAtk: 28,
    attackCooldown: 1.2,
    range: 0.8,
    speed: 0.78,
    armor: 'heavy',
    rangedResist: 0.25,
    accentColor: '#A855F7',
  },
  voltaic_sniper: {
    id: 'voltaic_sniper',
    rarity: 'epic',
    unitClass: 'ranged',
    squadSize: 1,
    baseHp: 96,
    baseAtk: 46,
    attackCooldown: 1.65,
    range: 3.0,
    speed: 0.94,
    armor: 'light',
    accentColor: '#38BDF8',
  },
  field_chirurgeon: {
    id: 'field_chirurgeon',
    rarity: 'epic',
    unitClass: 'healer',
    squadSize: 1,
    baseHp: 185,
    baseAtk: 30,
    attackCooldown: 1.35,
    range: 2.2,
    speed: 0.96,
    armor: 'light',
    healsAllies: true,
    healSplashRadius: 1.5,
    accentColor: '#34D399',
  },

  // === GOLD (LEGENDARY): Melee / Ranged / Healer ===
  siege_dreadnought: {
    id: 'siege_dreadnought',
    rarity: 'legendary',
    unitClass: 'melee',
    squadSize: 1,
    baseHp: 550,
    baseAtk: 58,
    attackCooldown: 1.5,
    range: 0.9,
    speed: 0.76,
    armor: 'siege',
    buildingDmgMult: 2.0,
    targetsBuildingsOnly: true,
    accentColor: '#FAD02C',
  },
  ironclad_mortar: {
    id: 'ironclad_mortar',
    rarity: 'legendary',
    unitClass: 'ranged',
    squadSize: 1,
    baseHp: 215,
    baseAtk: 68,
    attackCooldown: 2.2,
    range: 3.4,
    speed: 0.72,
    armor: 'siege',
    splashRadius: 1.15,
    buildingDmgMult: 1.35,
    accentColor: '#FDE047',
  },
  ash_inquisitor: {
    id: 'ash_inquisitor',
    rarity: 'legendary',
    unitClass: 'healer',
    squadSize: 1,
    baseHp: 345,
    baseAtk: 46,
    attackCooldown: 1.25,
    range: 2.45,
    speed: 1.02,
    armor: 'heavy',
    healsAllies: true,
    healSplashRadius: 2.0,
    healSpeedBuffSec: 2.6,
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

export const UNIT_UPGRADE_COINS = [0, 100, 220, 400, 650, 1000, 1450, 2050, 2900, 4000];
export const KEEP_UPGRADE_COINS = [0, 120, 250, 420, 680, 1050, 1550, 2200, 3100, 4300];

export const KEEP_BASE_HP = 1250;
export const KEEP_BASE_INCOME = 4.8;
export const BUILDING_STATS = {
  mineHp: 260,
  mineYieldBase: 20,
  mineInterval: 4.0,
  towerHp: 560,
  towerAtk: 34,
  towerRange: 6.2,
  towerCooldown: 0.72,
  towerSplashRadius: 0.75,
  keepAtk: 18,
  keepRange: 2.6,
  keepCooldown: 1.0,
  barracksHp: { 50: 280, 100: 380, 250: 540 } as Record<number, number>,
  barracksInterval: { 50: 6.2, 100: 6.0, 250: 6.4 } as Record<number, number>,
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
    passiveIncome: Number((KEEP_BASE_INCOME + (lv - 1) * 0.35).toFixed(2)),
  };
}

export function getUnlockedSquadSlots(_highestClearedStage?: number): number {
  return RARITY_SLOTS.length;
}
