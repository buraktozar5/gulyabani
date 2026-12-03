import { Save } from './save';
import { BALANCE } from '../config/balance';

/**
 * Ads facade. Stage 4: a fake "TEST AD" overlay so every reward flow can be tried in the browser.
 * Stage 6 swaps the internals for @capacitor-community/admob (rewarded + interstitial) — callers don't change.
 */
let lastInterstitial = 0;

function fakeAd(label: string, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.92);color:#9dff8a;display:flex;flex-direction:column;align-items:center;justify-content:center;font:28px "Lilita One",sans-serif;gap:14px';
    el.innerHTML = `<div>${label}</div><div style="font-size:18px;color:#ccc">(test)</div>`;
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); resolve(true); }, ms);
  });
}

export const Ads = {
  /** Rewarded video. Resolves true only if the reward was earned. */
  async rewarded(): Promise<boolean> {
    return fakeAd('▶ REKLAM / AD', 1400);
  },
  /** Interstitial between hunts: never before run N, never more often than the cooldown, never if ads were removed. */
  async maybeInterstitial(): Promise<void> {
    if (Save.data.adFree) return;
    if (Save.data.runs < BALANCE.ads.interstitialMinRuns) return;
    const now = Date.now();
    if (now - lastInterstitial < BALANCE.ads.interstitialCooldownSec * 1000) return;
    lastInterstitial = now;
    await fakeAd('REKLAM / AD', 1000);
  },
};
