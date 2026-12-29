import { Capacitor, registerPlugin } from '@capacitor/core';

/**
 * Native ads bridge (NbSDK / ExAdsFramework on iOS).
 * Game code only talks to this module. On web, isNativeAdsAvailable() is
 * false and callers fall back to the simulated overlay (dev only).
 * No IAP methods: remove-ads purchase is shelved (REMOVE_ADS_IAP_ENABLED).
 */
export interface AdsPlugin {
  showInterstitial(): Promise<{ shown: boolean; error?: string }>;
  showRewarded(): Promise<{ rewarded: boolean; error?: string }>;
}

const Ads = registerPlugin<AdsPlugin>('Ads');

export function isNativeAdsAvailable(): boolean {
  return Capacitor.isNativePlatform();
}

export async function showNativeInterstitial(): Promise<{ shown: boolean; error?: string }> {
  try {
    return await Ads.showInterstitial();
  } catch (e) {
    return { shown: false, error: String(e) };
  }
}

export async function showNativeRewarded(): Promise<{ rewarded: boolean; error?: string }> {
  try {
    return await Ads.showRewarded();
  } catch (e) {
    return { rewarded: false, error: String(e) };
  }
}
