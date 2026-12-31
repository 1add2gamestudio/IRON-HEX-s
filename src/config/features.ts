/**
 * Global release feature flags.
 * Ads release (NbSDK, iOS): rewarded only, no interstitials.
 * Remove-ads IAP is shelved behind REMOVE_ADS_IAP_ENABLED (no entry points
 * are rendered while it is false); crystal IAP packs stay disabled too.
 */
export const MONETIZATION_ENABLED = true;
export const REMOVE_ADS_IAP_ENABLED = false;

export const FEATURES = {
  ENABLE_IAP: false,
  ENABLE_ADS: MONETIZATION_ENABLED,
} as const;
