import type { RewardGrant, UnitId } from '../types/game';

export const GACHA_CONFIG = {
  singleCostCrystals: 120,
  tenPullCostCrystals: 1200, // No 10-pull discount per Director lock
  // ~6 Whites + ~4 Blues per 10-pull, with thrilling Epic (25 pity) & Legendary (50 pity) milestones
  baseRates: {
    common: 0.58,
    rare: 0.37,
    epic: 0.042,
    legendary: 0.008,
  },
  epicSoftPityStartPull: 18,
  epicSoftPityStep: 0.1,
  epicPityMax: 25,
  softPityStartPull: 36, // 1-indexed pull where +6.5% soft-pity ramp begins
  softPityStep: 0.065,
  hardPityPull: 50,
  // Every single pull grants bonus military coins (even new unlocks & rank-ups)
  pullBaseCoins: {
    common: 60,
    rare: 120,
    epic: 280,
    legendary: 600,
  },
  // Overflow conversion when unit is already max rank (C++ / B++ / A++ / SSS)
  overflowCoins: {
    common: 220,
    rare: 450,
    epic: 1100,
    legendary: 2800,
  },
  overflowCrystals: {
    common: 15,
    rare: 30,
    epic: 80,
    legendary: 240,
  },
} as const;

export interface ShopProductDef {
  id: string;
  priceUsd: string;
  kind: 'starter' | 'no_ads' | 'monthly' | 'level_fund' | 'crystals';
  reward: RewardGrant;
}

export const SHOP_PRODUCTS: ShopProductDef[] = [
  {
    id: 'prod_starter',
    priceUsd: '$1.99',
    kind: 'starter',
    reward: { coins: 800, crystals: 480, unitId: 'cinder_trooper' },
  },
  {
    id: 'prod_no_ads',
    priceUsd: '$4.99',
    kind: 'no_ads',
    reward: { crystals: 180 },
  },
  {
    id: 'prod_monthly',
    priceUsd: '$4.99',
    kind: 'monthly',
    reward: { crystals: 240 }, // + 40 Crystals/day for 30 days + 15% battle coins
  },
  {
    id: 'prod_level_fund',
    priceUsd: '$6.99',
    kind: 'level_fund',
    reward: { crystals: 120 }, // + 900 Crystals across Lv.2/4/6/8/10
  },
  {
    id: 'prod_crystals_1',
    priceUsd: '$0.99',
    kind: 'crystals',
    reward: { crystals: 120 },
  },
  {
    id: 'prod_crystals_2',
    priceUsd: '$4.99',
    kind: 'crystals',
    reward: { crystals: 650 },
  },
  {
    id: 'prod_crystals_3',
    priceUsd: '$9.99',
    kind: 'crystals',
    reward: { crystals: 1380 },
  },
  {
    id: 'prod_crystals_4',
    priceUsd: '$19.99',
    kind: 'crystals',
    reward: { crystals: 2880 },
  },
];

export const LEVEL_FUND_REWARDS: Array<{ level: number; crystals: number }> = [
  { level: 2, crystals: 120 },
  { level: 4, crystals: 160 },
  { level: 6, crystals: 180 },
  { level: 8, crystals: 200 },
  { level: 10, crystals: 240 },
];

export interface BlackMarketOffer {
  id: string;
  unitId: UnitId;
  costCrystals: number;
}

export const BLACK_MARKET_POOL: BlackMarketOffer[] = [
  { id: 'bm_aegis', unitId: 'aegis_automaton', costCrystals: 600 },
  { id: 'bm_sniper', unitId: 'voltaic_sniper', costCrystals: 600 },
  { id: 'bm_chirurgeon', unitId: 'field_chirurgeon', costCrystals: 600 },
  { id: 'bm_dreadnought', unitId: 'siege_dreadnought', costCrystals: 1800 },
  { id: 'bm_inquisitor', unitId: 'ash_inquisitor', costCrystals: 1800 },
  { id: 'bm_mortar', unitId: 'ironclad_mortar', costCrystals: 1800 },
];

export const COIN_EXCHANGE_OFFERS: Array<{ id: string; crystals: number; coins: number }> = [
  { id: 'cx_small', crystals: 60, coins: 450 },
  { id: 'cx_large', crystals: 240, coins: 2000 },
];
