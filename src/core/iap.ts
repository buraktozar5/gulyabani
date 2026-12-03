import { Capacitor } from '@capacitor/core';
import { Save } from './save';
import { IAP_LIST, type IapProduct } from '../config/ads';

/**
 * In-app purchases via Google Play Billing (@capgo/native-purchases).
 * Non-consumables (remove ads, starter pack) are restored from Play on every launch.
 * On the web test link purchases are simulated (clearly marked TEST) so the shop can be tried.
 */
const native = () => Capacitor.isNativePlatform();
type Mod = typeof import('@capgo/native-purchases');
let mod: Mod | null = null;
const lib = async () => (mod ??= await import('@capgo/native-purchases'));
const prices: Record<string, string> = {};

function grant(p: IapProduct): void {
  if (p.gems) Save.data.gems += p.gems;
  if (p.gold) Save.data.gold += p.gold;
  if (p.removeAds) Save.data.adFree = true;
  if (!p.consumable && !Save.data.purchases.includes(p.id)) Save.data.purchases.push(p.id);
  Save.save();
}

function fakeCheckout(p: IapProduct): Promise<boolean> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.92);color:#ffd76a;display:flex;flex-direction:column;align-items:center;justify-content:center;font:26px "Lilita One",sans-serif;gap:12px;text-align:center';
    el.innerHTML = `<div>TEST SATIN ALMA<br>${p.id}</div><div style="font-size:18px;color:#ccc">(web test — gerçek ödeme yok)</div>`;
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); resolve(true); }, 1200);
  });
}

export const Iap = {
  products: IAP_LIST,

  owned(id: string): boolean { return Save.data.purchases.includes(id); },
  price(p: IapProduct): string { return prices[p.id] ?? p.fallbackPrice; },
  /** products still worth showing in the shop */
  visible(): IapProduct[] {
    return IAP_LIST.filter((p) => p.consumable || (!this.owned(p.id) && !(p.id === 'remove_ads' && Save.data.adFree)));
  },

  /** Load localized prices and restore owned non-consumables. */
  async init(): Promise<void> {
    if (!native()) return;
    try {
      const { NativePurchases, PURCHASE_TYPE } = await lib();
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) return;
      const { products } = await NativePurchases.getProducts({ productIdentifiers: IAP_LIST.map((p) => p.id), productType: PURCHASE_TYPE.INAPP });
      for (const pr of products) if (pr.priceString) prices[pr.identifier] = pr.priceString;
      await this.restore(true);
    } catch (e) { console.warn('[iap] init failed', e); }
  },

  /** Re-grant non-consumables bought earlier (new phone, reinstall). */
  async restore(silent = false): Promise<number> {
    if (!native()) return 0;
    let n = 0;
    try {
      const { NativePurchases, PURCHASE_TYPE } = await lib();
      const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
      for (const t of purchases) {
        const p = IAP_LIST.find((x) => x.id === t.productIdentifier);
        if (!p || p.consumable || (t.purchaseState && t.purchaseState !== '1')) continue;
        if (!this.owned(p.id)) {
          // restoring must not hand out the starter pack's gems/gold twice on the same save
          if (p.removeAds) Save.data.adFree = true;
          Save.data.purchases.push(p.id);
          n++;
        }
      }
      if (n) Save.save();
    } catch (e) { if (!silent) console.warn('[iap] restore failed', e); }
    return n;
  },

  async buy(p: IapProduct): Promise<boolean> {
    if (!p.consumable && this.owned(p.id)) return false;
    if (!native()) {
      if (!(await fakeCheckout(p))) return false;
      grant(p);
      return true;
    }
    try {
      const { NativePurchases, PURCHASE_TYPE } = await lib();
      const t = await NativePurchases.purchaseProduct({ productIdentifier: p.id, productType: PURCHASE_TYPE.INAPP, isConsumable: p.consumable, quantity: 1 });
      if (t.purchaseState && t.purchaseState !== '1') return false; // pending (e.g. cash payment) — granted on a later restore
      grant(p);
      return true;
    } catch (e) {
      console.warn('[iap] purchase failed / cancelled', e);
      return false;
    }
  },
};
