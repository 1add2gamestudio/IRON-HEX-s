/**
 * Global release feature flags.
 * V1 launch ships 100% free with all IAP and ads disabled.
 * Flip these flags to true when ready to re-enable monetization.
 */
export const FEATURES = {
  ENABLE_IAP: false,
  ENABLE_ADS: false,
} as const;
