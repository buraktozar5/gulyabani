/**
 * ROGUELITE POWER CARDS — chosen on every level-up (3 random, weighted by rarity).
 */
export type Rarity = 'common' | 'rare' | 'epic';

export interface Stats {
  dmgMul: number; atkSpdMul: number; rangeMul: number; arcBonus: number;
  critChance: number; critMult: number; lifesteal: number; regen: number;
  hpMul: number; hookCdMul: number; hooks: number; chainDmg: boolean; devourBlast: boolean;
  thorns: number; speedMul: number; magnetMul: number; goldMul: number; revives: number; devourBonus: number;
}

export function baseStats(): Stats {
  return {
    dmgMul: 1, atkSpdMul: 1, rangeMul: 1, arcBonus: 0, critChance: 0.12, critMult: 2, lifesteal: 0, regen: 0,
    hpMul: 1, hookCdMul: 1, hooks: 1, chainDmg: false, devourBlast: false, thorns: 0, speedMul: 1, magnetMul: 1,
    goldMul: 1, revives: 0, devourBonus: 0,
  };
}

export interface CardDef {
  id: string;
  rarity: Rarity;
  /** icon: atlas frame in 'cast' or a standalone texture key (prefixed with '#') */
  icon: string;
  iconTint?: number;
  tr: [string, string];
  en: [string, string];
  /** max times it can be taken (default unlimited) */
  max?: number;
  apply: (s: Stats) => void;
}

export const CARDS: CardDef[] = [
  { id: 'dmg', rarity: 'common', icon: 'w_cleaver', tr: ['Keskin Satır', 'Hasar +15%'], en: ['Sharp Cleaver', 'Damage +15%'], apply: (s) => { s.dmgMul += 0.15; } },
  { id: 'dmg2', rarity: 'rare', icon: 'w_boneaxe', tr: ['Kemik Kıran', 'Hasar +30%'], en: ['Bone Breaker', 'Damage +30%'], apply: (s) => { s.dmgMul += 0.3; } },
  { id: 'atkspd', rarity: 'common', icon: 'w_mace', tr: ['Öfke', 'Saldırı hızı +12%'], en: ['Fury', 'Attack speed +12%'], apply: (s) => { s.atkSpdMul += 0.12; } },
  { id: 'atkspd2', rarity: 'rare', icon: 'w_ember', tr: ['Kudurmuş', 'Saldırı hızı +25%'], en: ['Frenzy', 'Attack speed +25%'], apply: (s) => { s.atkSpdMul += 0.25; } },
  { id: 'range', rarity: 'common', icon: 'w_scythe', tr: ['Uzun Kollar', 'Menzil +12%'], en: ['Long Arms', 'Range +12%'], max: 5, apply: (s) => { s.rangeMul += 0.12; } },
  { id: 'arc', rarity: 'rare', icon: '#swoosh', tr: ['Geniş Savuruş', 'Saldırı yayı +40°'], en: ['Wide Swing', 'Attack arc +40°'], max: 3, apply: (s) => { s.arcBonus += 40; } },
  { id: 'crit', rarity: 'common', icon: '#hitstar', iconTint: 0xffd23a, tr: ['Zayıf Nokta', 'Kritik şansı +8%'], en: ['Weak Spot', 'Crit chance +8%'], max: 6, apply: (s) => { s.critChance += 0.08; } },
  { id: 'critdmg', rarity: 'rare', icon: 'w_reaper', tr: ['Ölümcül Darbe', 'Kritik hasarı +60%'], en: ['Deadly Blow', 'Crit damage +60%'], apply: (s) => { s.critMult += 0.6; } },
  { id: 'lifesteal', rarity: 'rare', icon: '#heart', iconTint: 0xc070ff, tr: ['Kan Emici', 'Hasarın 4%\'ü kadar can çal'], en: ['Leech', 'Heal 4% of damage dealt'], max: 4, apply: (s) => { s.lifesteal += 0.04; } },
  { id: 'regen', rarity: 'common', icon: 'i_meat', tr: ['Bataklık Kanı', 'Saniyede +1.5 can yenile'], en: ['Swamp Blood', 'Regenerate 1.5 HP/s'], apply: (s) => { s.regen += 1.5; } },
  { id: 'maxhp', rarity: 'common', icon: '#heart', tr: ['Kalın Post', 'Maksimum can +20%'], en: ['Thick Hide', 'Max HP +20%'], apply: (s) => { s.hpMul += 0.2; } },
  { id: 'hookcd', rarity: 'common', icon: 'i_hook', tr: ['Hızlı Zincir', 'Kanca bekleme süresi -15%'], en: ['Quick Chain', 'Hook cooldown -15%'], max: 4, apply: (s) => { s.hookCdMul *= 0.85; } },
  { id: 'doublehook', rarity: 'epic', icon: 'i_hook', iconTint: 0x9dff8a, tr: ['Çift Kanca', 'Aynı anda 2 kanca fırlat'], en: ['Twin Hooks', 'Throw 2 hooks at once'], max: 1, apply: (s) => { s.hooks = 2; } },
  { id: 'chaindmg', rarity: 'rare', icon: 'i_link', tr: ['Dikenli Zincir', 'Zincir yolundaki herkese hasar verir, kanca hasarı x2'], en: ['Barbed Chain', 'Chain damages everything in its path, hook damage x2'], max: 1, apply: (s) => { s.chainDmg = true; } },
  { id: 'devourblast', rarity: 'epic', icon: 'g_jaw', iconTint: 0x9dff8a, tr: ['Zehirli Geğirme', 'Yutunca etrafa zehir patlaması'], en: ['Toxic Burp', 'Devouring releases a toxic blast'], max: 1, apply: (s) => { s.devourBlast = true; } },
  { id: 'hunger', rarity: 'rare', icon: 'g_jaw', tr: ['Doymak Bilmez', 'Yutma eşiği %35 → %50'], en: ['Insatiable', 'Devour threshold 35% → 50%'], max: 1, apply: (s) => { s.devourBonus += 0.15; } },
  { id: 'thorns', rarity: 'rare', icon: 'g_mane', tr: ['Dikenli Post', 'Sana vuran hasarının 2 katını yer'], en: ['Spiked Hide', 'Attackers take 2x your damage'], max: 3, apply: (s) => { s.thorns += 1; } },
  { id: 'speed', rarity: 'common', icon: 'g_leg', tr: ['Bataklık Koşucusu', 'Hareket hızı +10%'], en: ['Bog Runner', 'Move speed +10%'], max: 5, apply: (s) => { s.speedMul += 0.1; } },
  { id: 'magnet', rarity: 'common', icon: '#orb', tr: ['Açgözlü', 'Toplama alanı +40%'], en: ['Greedy', 'Pickup radius +40%'], max: 4, apply: (s) => { s.magnetMul += 0.4; } },
  { id: 'gold', rarity: 'common', icon: 'i_coin', tr: ['Hazine Kokusu', 'Altın +25%'], en: ['Treasure Scent', 'Gold +25%'], max: 5, apply: (s) => { s.goldMul += 0.25; } },
  { id: 'revive', rarity: 'epic', icon: 'g_eye', iconTint: 0x7dff6a, tr: ['Ölümsüz Efsane', 'Ölünce bir kez diril'], en: ['Undying Legend', 'Revive once on death'], max: 1, apply: (s) => { s.revives += 1; } },
];

export const RARITY_WEIGHT: Record<Rarity, number> = { common: 68, rare: 26, epic: 6 };
export const RARITY_COLOR: Record<Rarity, number> = { common: 0xcfc6ae, rare: 0x4ab8ff, epic: 0xc060ff };

/** Pick n distinct cards respecting max-stack and rarity weights (epics get likelier with level). */
export function rollCards(taken: Record<string, number>, level: number, n = 3): CardDef[] {
  const pool = CARDS.filter((c) => c.max === undefined || (taken[c.id] ?? 0) < c.max);
  const out: CardDef[] = [];
  const w = (c: CardDef) => RARITY_WEIGHT[c.rarity] * (c.rarity === 'epic' ? 1 + level * 0.06 : 1);
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, c) => a + w(c), 0);
    let r = Math.random() * total;
    let i = 0;
    while (r > w(pool[i])) { r -= w(pool[i]); i++; }
    out.push(pool[i]);
    pool.splice(i, 1);
  }
  return out;
}
