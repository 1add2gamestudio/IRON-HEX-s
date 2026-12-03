import { normalizeActiveDeck } from '../core/metaRules';
import { UNIT_LIST } from '../data/units';
import { DEFAULT_LOCALE } from '../i18n';
import type { OwnedUnitProgress, SaveData, UnitId } from '../types/game';

const STORAGE_KEY = 'iron_hex_save_v2';
const LEGACY_STORAGE_KEYS = ['iron_hex_save_v1'];

export function createDefaultSave(now = Date.now()): SaveData {
  const units = {} as Record<UnitId, OwnedUnitProgress>;
  for (const def of UNIT_LIST) {
    const starter = def.id === 'trench_warden' || def.id === 'rivet_gunner' || def.id === 'scrap_hound';
    units[def.id] = {
      unlocked: starter,
      level: 1,
      rank: 0,
      copies: 0,
    };
  }

  return {
    version: 2,
    locale: DEFAULT_LOCALE,
    coins: 180,
    crystals: 120,
    xp: 0,
    level: 1,
    trophies: 0,
    keepLevel: 1,
    highestClearedStage: 0,
    selectedStage: 1,
    consecutiveLosses: 0,
    totalMatches: 0,
    totalWins: 0,
    totalCheckmates: 0,
    totalTilesFlipped: 0,
    totalMinesBuilt: 0,
    totalUpgrades: 0,
    tutorialCompleted: false,
    tutorialSkipped: false,
    metaGuideSkipped: false,
    unlockedCgs: [],
    activeDeck: ['trench_warden'],
    units,
    gacha: {
      epicPity: 0,
      legendaryPity: 0,
      totalPulls: 0,
      legendariesPulled: 0,
    },
    starterGiftClaimed: false,
    claimedTasks: [],
    claimedAchievements: [],
    claimedCodexMilestones: [],
    claimedLevelMilestones: [],
    claimedRankMilestones: [],
    checkInDay: 0,
    lastCheckInDate: null,
    dailyChestReadyAt: now, // First chest ready immediately!
    dailyWheelDate: null,
    dailyWheelAdUsedDate: null,
    purchasedStarterPack: false,
    noAdsPurchased: false,
    monthlyPassExpiresAt: 0,
    lastMonthlyClaimDate: null,
    levelFundPurchased: false,
    claimedLevelFundLevels: [],
    dailyShopSeedDate: null,
    dailyShopPurchasedIds: [],
    settings: {
      sfxVolume: 0.65,
      bgmVolume: 0.4,
      muted: false,
      hapticsEnabled: true,
      audioTheme: 'foundry',
    },
  };
}

export function loadSave(): SaveData {
  if (typeof window === 'undefined') return createDefaultSave();
  try {
    for (const oldKey of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(oldKey);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData> & { armoryKeys?: number };
    const base = createDefaultSave();
    const migratedUnits = { ...base.units };
    if (parsed.units) {
      for (const def of UNIT_LIST) {
        const rawUnit = parsed.units[def.id] as
          | (Partial<OwnedUnitProgress> & { blueprints?: number })
          | undefined;
        if (!rawUnit) continue;
        const legacyBp = typeof rawUnit.blueprints === 'number' ? rawUnit.blueprints : 0;
        const inferredRank =
          typeof rawUnit.rank === 'number'
            ? (Math.max(0, Math.min(2, rawUnit.rank)) as 0 | 1 | 2)
            : legacyBp >= 60
              ? 2
              : legacyBp >= 20
                ? 1
                : 0;
        migratedUnits[def.id] = {
          unlocked: Boolean(rawUnit.unlocked),
          level: typeof rawUnit.level === 'number' ? Math.max(1, rawUnit.level) : 1,
          rank: inferredRank,
          copies: typeof rawUnit.copies === 'number' ? Math.max(0, Math.floor(rawUnit.copies)) : 0,
        };
      }
    }
    const { armoryKeys: legacyArmoryKeys, ...restParsed } = parsed;
    const legacyKeyCrystals =
      typeof legacyArmoryKeys === 'number' && legacyArmoryKeys > 0
        ? Math.floor(legacyArmoryKeys) * 120
        : 0;
    const baseCrystals = typeof restParsed.crystals === 'number' ? restParsed.crystals : base.crystals;
    const rawDeck = Array.isArray(restParsed.activeDeck) ? restParsed.activeDeck : base.activeDeck;
    const mergedSettings = { ...base.settings, ...(restParsed.settings ?? {}) };
    if (
      mergedSettings.audioTheme !== 'foundry' &&
      mergedSettings.audioTheme !== 'jazz' &&
      mergedSettings.audioTheme !== 'synth'
    ) {
      mergedSettings.audioTheme = 'foundry';
    }
    return {
      ...base,
      ...restParsed,
      crystals: baseCrystals + legacyKeyCrystals,
      activeDeck: normalizeActiveDeck(rawDeck, migratedUnits),
      unlockedCgs: Array.isArray(restParsed.unlockedCgs) ? restParsed.unlockedCgs : [],
      units: migratedUnits,
      gacha: { ...base.gacha, ...(restParsed.gacha ?? {}) },
      settings: mergedSettings,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSave(current?: SaveData): SaveData {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      for (const oldKey of LEGACY_STORAGE_KEYS) {
        window.localStorage.removeItem(oldKey);
      }
    } catch {
      // Ignore storage errors
    }
  }
  const fresh = createDefaultSave();
  if (current) {
    fresh.locale = current.locale;
    fresh.settings = { ...current.settings };
  }
  persistSave(fresh);
  return fresh;
}
