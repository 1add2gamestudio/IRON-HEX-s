import { MONETIZATION_ENABLED } from '../config/features';
import type { SaveData } from '../types/game';

/** Crystals granted per completed rewarded ad (single pull costs 120). */
export const REWARDED_CRYSTALS = 30;
/** Daily cap for the free-crystals rewarded placement. */
export const REWARDED_CRYSTALS_DAILY_CAP = 5;
/** Interstitial pacing: at most one per this interval, and not every battle. */
export const INTERSTITIAL_MIN_INTERVAL_MS = 60_000;
export const INTERSTITIAL_EVERY_N_LOBBY_RETURNS = 2;
export const INTERSTITIAL_MIN_STAGE = 3;

const KEY_LAST_INTERSTITIAL = 'ironhex.ads.lastInterstitialAt';
const KEY_LOBBY_RETURNS = 'ironhex.ads.lobbyReturnsSinceInterstitial';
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

/**
 * Decide (and record) whether returning to the lobby after a battle shows
 * an interstitial: ads on, past onboarding stages, every other return,
 * and at least 60s since the last one.
 */
export function shouldShowLobbyInterstitial(save: SaveData, stageId: number, now = Date.now()): boolean {
  if (!MONETIZATION_ENABLED || save.noAdsPurchased) return false;
  if (stageId < INTERSTITIAL_MIN_STAGE) return false;
  const returns = readNum(KEY_LOBBY_RETURNS) + 1;
  if (returns < INTERSTITIAL_EVERY_N_LOBBY_RETURNS) {
    writeNum(KEY_LOBBY_RETURNS, returns);
    return false;
  }
  if (now - readNum(KEY_LAST_INTERSTITIAL) < INTERSTITIAL_MIN_INTERVAL_MS) {
    writeNum(KEY_LOBBY_RETURNS, returns);
    return false;
  }
  writeNum(KEY_LOBBY_RETURNS, 0);
  writeNum(KEY_LAST_INTERSTITIAL, now);
  return true;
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
