/**
 * MONETIZATION IDs — replace the test IDs with your real AdMob / Play IDs here only.
 * The values below are Google's official TEST ids (safe to use during development).
 */
export const ADS_CONFIG = {
  useTestAds: true,
  appIdAndroid: 'ca-app-pub-3940256099942544~3347511713',
  rewardedAndroid: 'ca-app-pub-3940256099942544/5224354917',
  interstitialAndroid: 'ca-app-pub-3940256099942544/1033173712',
};

/**
 * In-app products. Create them in Play Console → Monetize → Products → In-app products
 * with EXACTLY these ids. Prices are set in Play Console; `fallbackPrice` is only shown on the web.
 * Nothing here is pay-to-win: gems buy what gold also buys (weapons) and cosmetic speed-ups.
 */
export interface IapProduct { id: string; consumable: boolean; gems?: number; gold?: number; removeAds?: boolean; fallbackPrice: string }
export const PRIVACY_URL = 'https://buraktozar5.github.io/gulyabani/privacy.html';

export const IAP_LIST: IapProduct[] = [
  { id: 'starter_pack', consumable: false, gems: 300, gold: 5000, removeAds: true, fallbackPrice: '₺89,99' },
  { id: 'remove_ads', consumable: false, removeAds: true, fallbackPrice: '₺59,99' },
  { id: 'gems_small', consumable: true, gems: 120, fallbackPrice: '₺29,99' },
  { id: 'gems_medium', consumable: true, gems: 650, fallbackPrice: '₺129,99' },
  { id: 'gems_large', consumable: true, gems: 1500, fallbackPrice: '₺249,99' },
];
