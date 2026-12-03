import { Capacitor } from '@capacitor/core';
import { Save } from './save';
import { BALANCE } from '../config/balance';
import { ADS_CONFIG } from '../config/ads';

/**
 * Ads facade.
 *  - Android: Google AdMob via @capacitor-community/admob, with the UMP consent flow (GDPR/EEA)
 *    run once at startup. Rewarded: 2x gold, revive, 2x daily. Interstitial: only between hunts,
 *    never before run 3, at most every 3 minutes, never after "remove ads". No banners.
 *  - Web (test link): a fake "TEST AD" overlay so every reward flow can still be tried.
 */
const native = () => Capacitor.isNativePlatform();
let lastInterstitial = 0;
let ready = false;
let canRequest = true;
let privacyRequired = false;
let rewardLoaded = false;
let interLoaded = false;

type AdMobMod = typeof import('@capacitor-community/admob');
let mod: AdMobMod | null = null;
async function admob(): Promise<AdMobMod> {
  if (!mod) mod = await import('@capacitor-community/admob');
  return mod;
}

function fakeAd(label: string, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.92);color:#9dff8a;display:flex;flex-direction:column;align-items:center;justify-content:center;font:28px "Lilita One",sans-serif;gap:14px';
    el.innerHTML = `<div>${label}</div><div style="font-size:18px;color:#ccc">(test)</div>`;
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); resolve(true); }, ms);
  });
}

async function preloadReward(): Promise<void> {
  if (!ready || !canRequest || rewardLoaded) return;
  try {
    const { AdMob } = await admob();
    await AdMob.prepareRewardVideoAd({ adId: ADS_CONFIG.rewardedAndroid, isTesting: ADS_CONFIG.useTestAds });
    rewardLoaded = true;
  } catch (e) { console.warn('[ads] reward load failed', e); }
}

async function preloadInterstitial(): Promise<void> {
  if (!ready || !canRequest || interLoaded || Save.data.adFree) return;
  try {
    const { AdMob } = await admob();
    await AdMob.prepareInterstitial({ adId: ADS_CONFIG.interstitialAndroid, isTesting: ADS_CONFIG.useTestAds });
    interLoaded = true;
  } catch (e) { console.warn('[ads] interstitial load failed', e); }
}

export const Ads = {
  /** Call once at boot (Android): consent form if required, then SDK init and preloading. */
  async init(): Promise<void> {
    if (!native() || ready) return;
    try {
      const { AdMob, AdmobConsentStatus } = await admob();
      await AdMob.initialize({ initializeForTesting: ADS_CONFIG.useTestAds });
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) info = await AdMob.showConsentForm();
      canRequest = info.canRequestAds;
      privacyRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
      ready = true;
      void preloadReward();
      void preloadInterstitial();
    } catch (e) {
      console.warn('[ads] init failed', e);
    }
  },

  /** GDPR: users in the EEA must be able to change their choice (Settings → Privacy). */
  get privacyOptionsRequired(): boolean { return privacyRequired; },
  async showPrivacyOptions(): Promise<void> {
    if (!native()) return;
    try {
      const { AdMob } = await admob();
      await AdMob.showPrivacyOptionsForm();
      const info = await AdMob.requestConsentInfo();
      canRequest = info.canRequestAds;
    } catch (e) { console.warn('[ads] privacy form failed', e); }
  },

  /** Rewarded video. Resolves true only if the reward was earned. */
  async rewarded(): Promise<boolean> {
    if (!native()) return fakeAd('▶ REKLAM / AD', 1400);
    if (!ready) await this.init();
    try {
      if (!rewardLoaded) await preloadReward();
      if (!rewardLoaded) return false;
      const { AdMob } = await admob();
      rewardLoaded = false;
      const item = await AdMob.showRewardVideoAd();
      void preloadReward();
      return !!item && (item.amount ?? 1) > 0;
    } catch (e) {
      console.warn('[ads] reward show failed', e);
      rewardLoaded = false;
      void preloadReward();
      return false;
    }
  },

  /** Interstitial between hunts: never before run N, never more often than the cooldown, never if ads were removed. */
  async maybeInterstitial(): Promise<void> {
    if (Save.data.adFree) return;
    if (Save.data.runs < BALANCE.ads.interstitialMinRuns) return;
    const now = Date.now();
    if (now - lastInterstitial < BALANCE.ads.interstitialCooldownSec * 1000) return;
    if (!native()) { lastInterstitial = now; await fakeAd('REKLAM / AD', 1000); return; }
    if (!interLoaded) { void preloadInterstitial(); return; }
    try {
      const { AdMob } = await admob();
      interLoaded = false;
      lastInterstitial = now;
      await AdMob.showInterstitial();
    } catch (e) { console.warn('[ads] interstitial failed', e); }
    void preloadInterstitial();
  },
};
