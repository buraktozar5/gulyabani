/**
 * META PROGRESSION — everything bought / earned between runs lives here:
 * weapon stats & prices, camp upgrades, daily rewards, quest templates, achievements.
 */
import type { Stats } from './cards';

// ------------------------------------------------------------------ weapons
export interface WeaponStats {
  id: string;
  /** price in gold (0 = owned from the start) */
  gold: number;
  /** alternative price in gems (0 = not sold for gems) */
  gems: number;
  dmg: number;
  atkSpd: number;
  range: number;
  crit: number;
  arc: number;
  lifesteal: number;
  /** world you must have reached to buy it */
  needWorld: number;
}

export const WEAPON_STATS: Record<string, WeaponStats> = {
  cleaver: { id: 'cleaver', gold: 0, gems: 0, dmg: 1, atkSpd: 1, range: 1, crit: 0, arc: 0, lifesteal: 0, needWorld: 1 },
  boneaxe: { id: 'boneaxe', gold: 800, gems: 40, dmg: 1.2, atkSpd: 0.97, range: 1.05, crit: 0, arc: 0, lifesteal: 0, needWorld: 1 },
  flail: { id: 'flail', gold: 2500, gems: 100, dmg: 1.3, atkSpd: 0.92, range: 1.2, crit: 0, arc: 20, lifesteal: 0, needWorld: 1 },
  emberblade: { id: 'emberblade', gold: 6000, gems: 220, dmg: 1.5, atkSpd: 1.08, range: 1.05, crit: 0.06, arc: 0, lifesteal: 0, needWorld: 2 },
  scythe: { id: 'scythe', gold: 14000, gems: 450, dmg: 1.7, atkSpd: 1, range: 1.3, crit: 0.04, arc: 40, lifesteal: 0, needWorld: 2 },
  soulreaper: { id: 'soulreaper', gold: 32000, gems: 900, dmg: 1.95, atkSpd: 1.05, range: 1.25, crit: 0.06, arc: 20, lifesteal: 0.03, needWorld: 3 },
};

export function applyWeaponStats(s: Stats, id: string): void {
  const w = WEAPON_STATS[id] ?? WEAPON_STATS.cleaver;
  s.dmgMul *= w.dmg; s.atkSpdMul *= w.atkSpd; s.rangeMul *= w.range;
  s.critChance += w.crit; s.arcBonus += w.arc; s.lifesteal += w.lifesteal;
}

// ------------------------------------------------------------------ camp upgrades
export interface UpgradeDef {
  id: string;
  icon: string;
  iconTint?: number;
  max: number;
  baseCost: number;
  growth: number;
  tr: [string, string];
  en: [string, string];
  /** value per level used in the description (e.g. 6 -> "+6%") */
  per: number;
  apply: (s: Stats, lvl: number, base: { hp: number; dmg: number }) => void;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'might', icon: 'w_cleaver', max: 25, baseCost: 60, growth: 1.22, per: 6, tr: ['Pençe Gücü', 'Hasar +{v}%'], en: ['Claw Might', 'Damage +{v}%'], apply: (s, l) => { s.dmgMul += 0.06 * l; } },
  { id: 'hide', icon: '#heart', max: 25, baseCost: 60, growth: 1.22, per: 8, tr: ['Kalın Deri', 'Maks. can +{v}%'], en: ['Thick Skin', 'Max HP +{v}%'], apply: (s, l) => { s.hpMul += 0.08 * l; } },
  { id: 'fang', icon: '#hitstar', iconTint: 0xffd23a, max: 10, baseCost: 150, growth: 1.35, per: 2, tr: ['Sivri Diş', 'Kritik şansı +{v}%'], en: ['Sharp Fang', 'Crit chance +{v}%'], apply: (s, l) => { s.critChance += 0.02 * l; } },
  { id: 'chain', icon: 'g_jaw', iconTint: 0x9dff8a, max: 10, baseCost: 120, growth: 1.3, per: 4, tr: ['Demir Mide', 'Yutma bekleme -{v}%'], en: ['Iron Gut', 'Devour cooldown -{v}%'], apply: (s, l) => { s.hookCdMul *= 1 - 0.04 * l; } },
  { id: 'hunger', icon: 'g_jaw', max: 10, baseCost: 140, growth: 1.3, per: 2, tr: ['Açlık', 'Yutma eşiği +{v}%'], en: ['Hunger', 'Devour threshold +{v}%'], apply: (s, l) => { s.devourBonus += 0.02 * l; } },
  { id: 'swift', icon: 'g_leg', max: 10, baseCost: 100, growth: 1.3, per: 3, tr: ['Bataklık Adımı', 'Hareket hızı +{v}%'], en: ['Bog Stride', 'Move speed +{v}%'], apply: (s, l) => { s.speedMul += 0.03 * l; } },
  { id: 'regen', icon: 'i_meat', max: 10, baseCost: 120, growth: 1.3, per: 0.5, tr: ['Leş Yiyen', 'Saniyede +{v} can'], en: ['Scavenger', 'Regenerate +{v} HP/s'], apply: (s, l) => { s.regen += 0.5 * l; } },
  { id: 'greed', icon: 'i_coin', max: 20, baseCost: 80, growth: 1.25, per: 6, tr: ['Açgözlülük', 'Altın +{v}%'], en: ['Greed', 'Gold +{v}%'], apply: (s, l) => { s.goldMul += 0.06 * l; } },
  { id: 'magnet', icon: '#orb', max: 10, baseCost: 70, growth: 1.25, per: 10, tr: ['Koku Alma', 'Toplama alanı +{v}%'], en: ['Keen Nose', 'Pickup radius +{v}%'], apply: (s, l) => { s.magnetMul += 0.1 * l; } },
  { id: 'undying', icon: 'g_eye', iconTint: 0x7dff6a, max: 1, baseCost: 20000, growth: 1, per: 1, tr: ['Kara Büyü', 'Her koşuda 1 kez diril'], en: ['Dark Pact', 'Revive once every run'], apply: (s, l) => { s.revives += l; } },
];

export function upgradeCost(u: UpgradeDef, lvl: number): number {
  return Math.round(u.baseCost * Math.pow(u.growth, lvl) / 10) * 10;
}

// ------------------------------------------------------------------ daily rewards (7-day streak)
export interface Reward { gold?: number; gems?: number }
export const DAILY_REWARDS: Reward[] = [
  { gold: 150 }, { gold: 250 }, { gems: 10 }, { gold: 500 }, { gold: 800 }, { gems: 25 }, { gold: 2000, gems: 50 },
];

// ------------------------------------------------------------------ daily quests
export type StatKey = 'kills' | 'devours' | 'bosses' | 'runs' | 'gold' | 'hooks' | 'regions' | 'maxLevel' | 'world';

export interface QuestTemplate {
  id: string;
  stat: StatKey;
  /** targets by difficulty tier */
  targets: number[];
  tr: string;
  en: string;
  reward: (target: number) => Reward;
}

export const QUESTS: QuestTemplate[] = [
  { id: 'kill', stat: 'kills', targets: [80, 150, 300], tr: '{n} canavar öldür', en: 'Kill {n} monsters', reward: (n) => ({ gold: n * 2 }) },
  { id: 'devour', stat: 'devours', targets: [10, 20, 35], tr: '{n} canavar yut', en: 'Devour {n} monsters', reward: (n) => ({ gold: n * 15 }) },
  { id: 'boss', stat: 'bosses', targets: [1, 2, 3], tr: '{n} bekçi yen', en: 'Defeat {n} wardens', reward: (n) => ({ gems: 5 * n }) },
  { id: 'runs', stat: 'runs', targets: [2, 3, 5], tr: '{n} kez avlan', en: 'Play {n} hunts', reward: (n) => ({ gold: n * 80 }) },
  { id: 'gold', stat: 'gold', targets: [300, 600, 1200], tr: 'Avlarda {n} altın topla', en: 'Collect {n} gold in hunts', reward: (n) => ({ gold: Math.round(n / 2) }) },
  { id: 'level', stat: 'maxLevel', targets: [8, 12, 16], tr: 'Bir avda seviye {n} ol', en: 'Reach level {n} in one hunt', reward: (n) => ({ gold: n * 25 }) },
  { id: 'region', stat: 'regions', targets: [1, 2, 4], tr: '{n} kapıdan geç', en: 'Pass through {n} gates', reward: (n) => ({ gems: 4 * n }) },
];

// ------------------------------------------------------------------ achievements (lifetime)
export interface AchievementDef { id: string; stat: StatKey; target: number; gems: number; tr: string; en: string }

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'k100', stat: 'kills', target: 100, gems: 5, tr: 'Acemi Avcı: 100 canavar', en: 'Novice Hunter: 100 kills' },
  { id: 'k1000', stat: 'kills', target: 1000, gems: 15, tr: 'Bataklık Dehşeti: 1.000 canavar', en: 'Bog Terror: 1,000 kills' },
  { id: 'k10000', stat: 'kills', target: 10000, gems: 50, tr: 'Kıyamet: 10.000 canavar', en: 'Doom: 10,000 kills' },
  { id: 'd10', stat: 'devours', target: 10, gems: 5, tr: 'İlk Lokma: 10 yutma', en: 'First Bite: 10 devours' },
  { id: 'd200', stat: 'devours', target: 200, gems: 20, tr: 'Doymak Bilmez: 200 yutma', en: 'Bottomless: 200 devours' },
  { id: 'd2000', stat: 'devours', target: 2000, gems: 60, tr: 'Kara Delik: 2.000 yutma', en: 'Black Hole: 2,000 devours' },
  { id: 'b1', stat: 'bosses', target: 1, gems: 10, tr: 'Bekçi Avcısı: ilk bekçi', en: 'Warden Hunter: first warden' },
  { id: 'b10', stat: 'bosses', target: 10, gems: 30, tr: 'Bekçi Kâbusu: 10 bekçi', en: 'Warden Nightmare: 10 wardens' },
  { id: 'w2', stat: 'world', target: 2, gems: 25, tr: 'Öte Dünya: Dünya 2\'ye ulaş', en: 'Beyond: reach World 2' },
  { id: 'w3', stat: 'world', target: 3, gems: 50, tr: 'Derinlik: Dünya 3\'e ulaş', en: 'The Deep: reach World 3' },
  { id: 'w5', stat: 'world', target: 5, gems: 100, tr: 'Efsane: Dünya 5\'e ulaş', en: 'Legend: reach World 5' },
  { id: 'l20', stat: 'maxLevel', target: 20, gems: 15, tr: 'Dev Gibi: bir avda seviye 20', en: 'Giant: level 20 in one hunt' },
  { id: 'l40', stat: 'maxLevel', target: 40, gems: 40, tr: 'Titan: bir avda seviye 40', en: 'Titan: level 40 in one hunt' },
  { id: 'g10k', stat: 'gold', target: 10000, gems: 20, tr: 'Hazine Avcısı: toplam 10.000 altın', en: 'Treasure Hunter: 10,000 gold total' },
  { id: 'r25', stat: 'runs', target: 25, gems: 15, tr: 'Israrcı: 25 av', en: 'Relentless: 25 hunts' },
];

export const OFFLINE = { maxHours: 8, minMinutes: 5, goldPerMinute: 1.5, perWorld: 0.5 };
