/** Crystals granted per completed rewarded ad (single pull costs 120). */
export const REWARDED_CRYSTALS = 30;
/** Daily cap for the free-crystals rewarded placement. */
export const REWARDED_CRYSTALS_DAILY_CAP = 5;
const KEY_REWARD_DAY = 'ironhex.ads.rewardedCrystalsDay';
const KEY_REWARD_COUNT = 'ironhex.ads.rewardedCrystalsCount';

function readNum(key: string): number {
  try {
    return Number(localStorage.getItem(key) ?? 0) || 0;
  } catch {
    return 0;
  }
}
function writeNum(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* storage unavailable: pacing degrades to in-memory defaults */
  }
}

export function rewardedCrystalsRemainingToday(now = new Date()): number {
  const day = now.toISOString().slice(0, 10);
  try {
    if (localStorage.getItem(KEY_REWARD_DAY) !== day) return REWARDED_CRYSTALS_DAILY_CAP;
  } catch {
    return REWARDED_CRYSTALS_DAILY_CAP;
  }
  return Math.max(0, REWARDED_CRYSTALS_DAILY_CAP - readNum(KEY_REWARD_COUNT));
}

export function recordRewardedCrystalsClaim(now = new Date()): void {
  const day = now.toISOString().slice(0, 10);
  let count = 0;
  try {
    if (localStorage.getItem(KEY_REWARD_DAY) === day) count = readNum(KEY_REWARD_COUNT);
    localStorage.setItem(KEY_REWARD_DAY, day);
  } catch {
    /* ignore */
  }
  writeNum(KEY_REWARD_COUNT, count + 1);
}

/** Daily cap for the settlement 2x-rewards rewarded placement. */
export const DOUBLE_REWARD_DAILY_CAP = 5;
const KEY_DOUBLE_DAY = "ironhex.ads.doubleRewardDay";
const KEY_DOUBLE_COUNT = "ironhex.ads.doubleRewardCount";

export function doubleRewardRemainingToday(now = new Date()): number {
  const day = now.toISOString().slice(0, 10);
  try {
    if (localStorage.getItem(KEY_DOUBLE_DAY) !== day) return DOUBLE_REWARD_DAILY_CAP;
  } catch {
    return DOUBLE_REWARD_DAILY_CAP;
  }
  return Math.max(0, DOUBLE_REWARD_DAILY_CAP - readNum(KEY_DOUBLE_COUNT));
}

export function recordDoubleRewardClaim(now = new Date()): void {
  const day = now.toISOString().slice(0, 10);
  let count = 0;
  try {
    if (localStorage.getItem(KEY_DOUBLE_DAY) === day) count = readNum(KEY_DOUBLE_COUNT);
    localStorage.setItem(KEY_DOUBLE_DAY, day);
  } catch { /* ignore */ }
  writeNum(KEY_DOUBLE_COUNT, count + 1);
}
