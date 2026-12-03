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
  coins: 200,
  crystals: 120,
};

export const NEWBIE_TASKS: TaskDef[] = [
  {
    id: 'task_win_1',
    target: 1,
    getValue: (s) => s.totalWins,
    reward: { coins: 160, crystals: 40 },
  },
  {
    id: 'task_flip_12',
    target: 12,
    getValue: (s) => s.totalTilesFlipped,
    reward: { coins: 180, crystals: 30 },
  },
  {
    id: 'task_upgrade_1',
    target: 1,
    getValue: (s) => s.totalUpgrades,
    reward: { coins: 200, crystals: 40 },
  },
  {
    id: 'task_pull_1',
    target: 1,
    getValue: (s) => s.gacha.totalPulls,
    reward: { coins: 220, crystals: 40 },
  },
  {
    id: 'task_checkmate_2',
    target: 2,
    getValue: (s) => s.totalCheckmates,
    reward: { coins: 320, crystals: 50 },
  },
  {
    id: 'task_stage_4',
    target: 4,
    getValue: (s) => s.highestClearedStage,
    reward: { coins: 500, crystals: 60 },
  },
];

export const ACHIEVEMENTS: TaskDef[] = [
  {
    id: 'ach_flips_50',
    target: 50,
    getValue: (s) => s.totalTilesFlipped,
    reward: { coins: 350, crystals: 40 },
  },
  {
    id: 'ach_mines_20',
    target: 20,
    getValue: (s) => s.totalMinesBuilt,
    reward: { coins: 400, crystals: 50 },
  },
  {
    id: 'ach_wins_10',
    target: 10,
    getValue: (s) => s.totalWins,
    reward: { coins: 700, crystals: 80 },
  },
  {
    id: 'ach_checkmate_5',
    target: 5,
    getValue: (s) => s.totalCheckmates,
    reward: { coins: 600, crystals: 60 },
  },
  {
    id: 'ach_pulls_10',
    target: 10,
    getValue: (s) => s.gacha.totalPulls,
    reward: { coins: 800, crystals: 80 },
  },
  {
    id: 'ach_stage_10',
    target: 10,
    getValue: (s) => s.highestClearedStage,
    reward: { coins: 1500, crystals: 120 },
  },
  {
    id: 'ach_cg_victory_3',
    target: 1,
    cgTier: 'victory_3',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('victory_3') ? 1 : 0),
    reward: { coins: 360, crystals: 50 },
  },
  {
    id: 'ach_cg_victory_2',
    target: 1,
    cgTier: 'victory_2',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('victory_2') ? 1 : 0),
    reward: { coins: 260, crystals: 40 },
  },
  {
    id: 'ach_cg_victory_1',
    target: 1,
    cgTier: 'victory_1',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('victory_1') ? 1 : 0),
    reward: { coins: 300, crystals: 40 },
  },
  {
    id: 'ach_cg_defeat_1',
    target: 1,
    cgTier: 'defeat_1',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('defeat_1') ? 1 : 0),
    reward: { coins: 220, crystals: 30 },
  },
  {
    id: 'ach_cg_defeat_2',
    target: 1,
    cgTier: 'defeat_2',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('defeat_2') ? 1 : 0),
    reward: { coins: 220, crystals: 30 },
  },
  {
    id: 'ach_cg_defeat_3',
    target: 1,
    cgTier: 'defeat_3',
    getValue: (s) => ((s.unlockedCgs ?? []).includes('defeat_3') ? 1 : 0),
    reward: { coins: 260, crystals: 40 },
  },
];

export const CHECK_IN_REWARDS: RewardGrant[] = [
  { coins: 180 },
  { crystals: 30 },
  { coins: 320 },
  { crystals: 50 },
  { coins: 500 },
  { crystals: 40 },
  { crystals: 120 },
];

export const DAILY_CHEST_COOLDOWN_MS = 4 * 60 * 60 * 1000;
export const DAILY_CHEST_SPEEDUP_CRYSTALS = 40;
export const DAILY_CHEST_REWARD: RewardGrant = {
  coins: 180,
  crystals: 20,
};

export const CODEX_MILESTONES: Array<{ count: number; reward: RewardGrant }> = [
  { count: 4, reward: { coins: 250, crystals: 40 } },
  { count: 7, reward: { coins: 550, crystals: 80 } },
  { count: 10, reward: { coins: 1100, crystals: 140 } },
  { count: 12, reward: { coins: 2400, crystals: 300 } },
];

export const RANKS: RankDef[] = [
  { index: 0, trophiesRequired: 0, reward: { coins: 100 } },
  { index: 1, trophiesRequired: 5, reward: { coins: 400, crystals: 120 } }, // 1 pull
  { index: 2, trophiesRequired: 10, reward: { coins: 900, crystals: 240 } }, // 2 pulls
  { index: 3, trophiesRequired: 15, reward: { coins: 1800, crystals: 360 } }, // 3 pulls
  { index: 4, trophiesRequired: 20, reward: { coins: 3500, crystals: 600 } }, // 5 pulls
];

export const LEVEL_MILESTONES: Array<{ level: number; reward: RewardGrant }> = [
  { level: 1, reward: { coins: 120, crystals: 60 } },
  { level: 2, reward: { coins: 220, crystals: 80 } },
  { level: 3, reward: { coins: 360, crystals: 100 } },
  { level: 4, reward: { coins: 650, crystals: 120 } },
  { level: 5, reward: { coins: 1000, crystals: 150 } },
  { level: 6, reward: { coins: 1500, crystals: 180 } },
  { level: 7, reward: { coins: 2400, crystals: 220 } },
  { level: 8, reward: { coins: 3600, crystals: 260 } },
  { level: 9, reward: { coins: 5200, crystals: 300 } },
  { level: 10, reward: { coins: 7500, crystals: 480 } },
];

export const WHEEL_SLICES: Array<{
  id: string;
  weight: number;
  jackpot?: boolean;
  reward: RewardGrant;
}> = [
  { id: 'w_coins_s', weight: 24, reward: { coins: 120 } },
  { id: 'w_crystals_s', weight: 16, reward: { crystals: 20 } },
  { id: 'w_coins_m', weight: 18, reward: { coins: 240 } },
  { id: 'w_crystals_l', weight: 8, reward: { crystals: 60 } },
  { id: 'w_jackpot', weight: 3, jackpot: true, reward: { crystals: 120, coins: 400 } },
  { id: 'w_coins_l', weight: 12, reward: { coins: 380 } },
  { id: 'w_crystals_m', weight: 11, reward: { crystals: 40 } },
  { id: 'w_combo', weight: 8, reward: { coins: 180, crystals: 20 } },
];

export function xpRequiredForLevel(level: number): number {
  return 80 + (level - 1) * 65;
}
