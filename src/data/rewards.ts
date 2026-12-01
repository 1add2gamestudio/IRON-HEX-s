import type { BattleCgTier, RewardGrant, SaveData } from '../types/game';

export interface TaskDef {
  id: string;
  target: number;
  getValue: (save: SaveData) => number;
  reward: RewardGrant;
  cgTier?: BattleCgTier;
}

export interface RankDef {
  index: number;
  trophiesRequired: number;
  reward: RewardGrant;
}

export const STARTER_GIFT: RewardGrant = {
  coins: 300,
  crystals: 120,
  armoryKeys: 2,
};

export const NEWBIE_TASKS: TaskDef[] = [
  {
    id: 'task_win_1',
    target: 1,
    getValue: (s) => s.totalWins,
    reward: { coins: 200, armoryKeys: 1 },
  },
  {
    id: 'task_flip_12',
    target: 12,
    getValue: (s) => s.totalTilesFlipped,
    reward: { coins: 250, crystals: 60 },
  },
  {
    id: 'task_upgrade_1',
    target: 1,
    getValue: (s) => s.totalUpgrades,
    reward: { coins: 250, armoryKeys: 1 },
  },
  {
    id: 'task_pull_1',
    target: 1,
    getValue: (s) => s.gacha.totalPulls,
    reward: { coins: 300, crystals: 80 },
  },
  {
    id: 'task_checkmate_2',
    target: 2,
    getValue: (s) => s.totalCheckmates,
    reward: { coins: 400, armoryKeys: 1 },
  },
  {
    id: 'task_stage_4',
    target: 4,
    getValue: (s) => s.highestClearedStage,
    reward: { coins: 600, crystals: 150 },
  },
];

export const ACHIEVEMENTS: TaskDef[] = [
  {
    id: 'ach_flips_50',
    target: 50,
    getValue: (s) => s.totalTilesFlipped,
    reward: { coins: 400, crystals: 80 },
  },
  {
    id: 'ach_mines_20',
    target: 20,
    getValue: (s) => s.totalMinesBuilt,
    reward: { coins: 450, crystals: 100 },
  },
  {
    id: 'ach_wins_10',
    target: 10,
    getValue: (s) => s.totalWins,
    reward: { coins: 700, crystals: 150 },
  },
  {
    id: 'ach_checkmate_5',
    target: 5,
    getValue: (s) => s.totalCheckmates,
    reward: { coins: 600, crystals: 120 },
  },
  {
    id: 'ach_pulls_10',
    target: 10,
    getValue: (s) => s.gacha.totalPulls,
    reward: { coins: 800, crystals: 180 },
  },
  {
    id: 'ach_stage_10',
    target: 10,
    getValue: (s) => s.highestClearedStage,
    reward: { coins: 1200, crystals: 240 },
  },
  {
    id: 'ach_cg_victory_3',
    target: 1,
    cgTier: 'victory_3',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('victory_3') ? 1 : 0),
    reward: { coins: 400, crystals: 100 },
  },
  {
    id: 'ach_cg_victory_2',
    target: 1,
    cgTier: 'victory_2',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('victory_2') ? 1 : 0),
    reward: { coins: 300, crystals: 80 },
  },
  {
    id: 'ach_cg_victory_1',
    target: 1,
    cgTier: 'victory_1',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('victory_1') ? 1 : 0),
    reward: { coins: 350, crystals: 90 },
  },
  {
    id: 'ach_cg_defeat_1',
    target: 1,
    cgTier: 'defeat_1',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('defeat_1') ? 1 : 0),
    reward: { coins: 250, crystals: 60 },
  },
  {
    id: 'ach_cg_defeat_2',
    target: 1,
    cgTier: 'defeat_2',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('defeat_2') ? 1 : 0),
    reward: { coins: 250, crystals: 60 },
  },
  {
    id: 'ach_cg_defeat_3',
    target: 1,
    cgTier: 'defeat_3',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('defeat_3') ? 1 : 0),
    reward: { coins: 300, crystals: 80 },
  },
];

export const CHECK_IN_REWARDS: RewardGrant[] = [
  { coins: 200 },
  { crystals: 60 },
  { coins: 350 },
  { armoryKeys: 1 },
  { coins: 500 },
  { crystals: 90 },
  { crystals: 180, armoryKeys: 2 },
];

export const DAILY_CHEST_COOLDOWN_MS = 4 * 60 * 60 * 1000;
export const DAILY_CHEST_SPEEDUP_CRYSTALS = 40;
export const DAILY_CHEST_REWARD: RewardGrant = {
  coins: 260,
  crystals: 45,
};

export const CODEX_MILESTONES: Array<{ count: number; reward: RewardGrant }> = [
  { count: 4, reward: { coins: 300, crystals: 80 } },
  { count: 7, reward: { coins: 600, crystals: 140 } },
  { count: 10, reward: { coins: 1000, crystals: 240 } },
  { count: 12, reward: { coins: 2000, crystals: 480 } },
];

export const RANKS: RankDef[] = [
  { index: 0, trophiesRequired: 0, reward: { coins: 100 } },
  { index: 1, trophiesRequired: 5, reward: { coins: 400, crystals: 240 } }, // 2 pulls
  { index: 2, trophiesRequired: 10, reward: { coins: 800, crystals: 480 } }, // 4 pulls
  { index: 3, trophiesRequired: 15, reward: { coins: 1400, crystals: 720 } }, // 6 pulls
  { index: 4, trophiesRequired: 20, reward: { coins: 2500, crystals: 1200 } }, // 10 pulls
];

export const LEVEL_MILESTONES: Array<{ level: number; reward: RewardGrant }> = [
  { level: 1, reward: { coins: 150, crystals: 120 } }, // 1 pull
  { level: 2, reward: { coins: 250, crystals: 240 } }, // 2 pulls
  { level: 3, reward: { coins: 350, crystals: 360 } }, // 3 pulls
  { level: 4, reward: { coins: 500, crystals: 480 } }, // 4 pulls
  { level: 5, reward: { coins: 700, crystals: 600 } }, // 5 pulls
  { level: 6, reward: { coins: 900, crystals: 720 } }, // 6 pulls
  { level: 7, reward: { coins: 1150, crystals: 840 } }, // 7 pulls
  { level: 8, reward: { coins: 1450, crystals: 960 } }, // 8 pulls
  { level: 9, reward: { coins: 1800, crystals: 1080 } }, // 9 pulls
  { level: 10, reward: { coins: 2400, crystals: 1200 } }, // 10 pulls
];

export const WHEEL_SLICES: Array<{
  id: string;
  weight: number;
  jackpot?: boolean;
  reward: RewardGrant;
}> = [
  { id: 'w_coins_s', weight: 22, reward: { coins: 150 } },
  { id: 'w_crystals_s', weight: 16, reward: { crystals: 40 } },
  { id: 'w_coins_m', weight: 18, reward: { coins: 300 } },
  { id: 'w_key', weight: 9, reward: { armoryKeys: 1 } },
  { id: 'w_jackpot', weight: 4, jackpot: true, reward: { crystals: 240, coins: 500 } },
  { id: 'w_coins_l', weight: 12, reward: { coins: 450 } },
  { id: 'w_crystals_m', weight: 11, reward: { crystals: 90 } },
  { id: 'w_combo', weight: 8, reward: { coins: 220, crystals: 35 } },
];

export function xpRequiredForLevel(level: number): number {
  return 80 + (level - 1) * 65;
}
