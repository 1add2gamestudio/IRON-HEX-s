import { FEATURES } from '../config/features';
import { applyRewardGrant } from '../core/metaRules';
import { SHOP_PRODUCTS, type ShopProductDef } from '../data/shop';
import type { SaveData } from '../types/game';

export type RewardedAdPlacement =
  | 'chest_speedup'
  | 'double_battle_coins'
  | 'wheel_extra_spin'
  | 'loss_supply_crate';

export type InterstitialPlacement = 'post_victory' | 'post_defeat';

export interface MonetizationService {
  shouldShowInterstitial: (save: SaveData, stageId: number) => boolean;
  applySimulatedPurchase: (save: SaveData, productId: string, now?: number) => SaveData | null;
  getProduct: (productId: string) => ShopProductDef | undefined;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const monetizationService: MonetizationService = {
  shouldShowInterstitial(save: SaveData, stageId: number): boolean {
    if (!FEATURES.ENABLE_ADS) return false;
    if (save.noAdsPurchased) return false;
    if (stageId <= 2) return false; // Never interrupt onboarding stages
    return save.totalMatches > 0 && save.totalMatches % 2 === 0;
  },

  getProduct(productId: string): ShopProductDef | undefined {
    return SHOP_PRODUCTS.find((p) => p.id === productId);
  },

  applySimulatedPurchase(save: SaveData, productId: string, now = Date.now()): SaveData | null {
    if (!FEATURES.ENABLE_IAP) return null;
    const prod = SHOP_PRODUCTS.find((p) => p.id === productId);
    if (!prod) return null;

    if (prod.kind === 'starter' && save.purchasedStarterPack) return null;
    if (prod.kind === 'no_ads' && save.noAdsPurchased) return null;
    if (prod.kind === 'level_fund' && save.levelFundPurchased) return null;

    const next = applyRewardGrant(save, prod.reward);
    if (prod.kind === 'starter') next.purchasedStarterPack = true;
    if (prod.kind === 'no_ads') next.noAdsPurchased = true;
    if (prod.kind === 'monthly') {
      const baseTime = Math.max(now, next.monthlyPassExpiresAt);
      next.monthlyPassExpiresAt = baseTime + THIRTY_DAYS_MS;
    }
    if (prod.kind === 'level_fund') next.levelFundPurchased = true;

    return next;
  },
};
