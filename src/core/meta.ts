import { Save } from './save';
import { currentLang } from './i18n';
import { mulberry32 } from './rng';
import { baseStats, type Stats } from '../config/cards';
import {
  ACHIEVEMENTS, DAILY_REWARDS, OFFLINE, QUESTS, UPGRADES, WEAPON_STATS, applyWeaponStats, upgradeCost,
  type Reward, type StatKey, type UpgradeDef,
} from '../config/meta';

/** Local calendar day number (changes at local midnight). */
export function dayNumber(ts = Date.now()): number {
  const d = new Date(ts);
  return Math.floor((ts - d.getTimezoneOffset() * 60000) / 86400000);
}

export interface RunTally { kills: number; devours: number; bosses: number; gold: number; hooks: number; regions: number; maxLevel: number; world: number; gems: number }
export const emptyTally = (): RunTally => ({ kills: 0, devours: 0, bosses: 0, gold: 0, hooks: 0, regions: 0, maxLevel: 1, world: 1, gems: 0 });

const MAX_STATS: StatKey[] = ['maxLevel', 'world'];

/** All between-run progression logic (economy, daily, quests, achievements). Pure data, no UI. */
export const Meta = {
  // ---------------------------------------------------------------- wallet
  canAfford(r: Reward): boolean { return (r.gold ?? 0) <= Save.data.gold && (r.gems ?? 0) <= Save.data.gems; },
  give(r: Reward, mult = 1): void {
    Save.data.gold += Math.round((r.gold ?? 0) * mult);
    Save.data.gems += Math.round((r.gems ?? 0) * mult);
  },

  // ---------------------------------------------------------------- player build
  /** Stats a run starts with: camp upgrades + equipped weapon. */
  startStats(): Stats {
    const s = baseStats();
    for (const u of UPGRADES) {
      const l = Save.data.upgrades[u.id] ?? 0;
      if (l > 0) u.apply(s, l, { hp: 0, dmg: 0 });
    }
    applyWeaponStats(s, Save.data.weapon);
    return s;
  },
  upgradeLevel(u: UpgradeDef): number { return Save.data.upgrades[u.id] ?? 0; },
  buyUpgrade(u: UpgradeDef): boolean {
    const l = this.upgradeLevel(u);
    if (l >= u.max) return false;
    const c = upgradeCost(u, l);
    if (Save.data.gold < c) return false;
    Save.data.gold -= c;
    Save.data.upgrades[u.id] = l + 1;
    Save.save();
    return true;
  },
  owns(id: string): boolean { return Save.data.ownedWeapons.includes(id); },
  buyWeapon(id: string, withGems: boolean): boolean {
    const w = WEAPON_STATS[id];
    if (!w || this.owns(id) || Save.data.bestWorld < w.needWorld) return false;
    if (withGems) { if (!w.gems || Save.data.gems < w.gems) return false; Save.data.gems -= w.gems; }
    else { if (Save.data.gold < w.gold) return false; Save.data.gold -= w.gold; }
    Save.data.ownedWeapons.push(id);
    Save.data.weapon = id;
    Save.save();
    return true;
  },
  equip(id: string): void { if (this.owns(id)) { Save.data.weapon = id; Save.save(); } },

  // ---------------------------------------------------------------- stats & runs
  track(stat: StatKey, n: number): void {
    const st = Save.data.stats, q = Save.data.quests.progress;
    if (MAX_STATS.includes(stat)) { st[stat] = Math.max(st[stat] ?? 0, n); q[stat] = Math.max(q[stat] ?? 0, n); }
    else { st[stat] = (st[stat] ?? 0) + n; q[stat] = (q[stat] ?? 0) + n; }
  },
  commitRun(t: RunTally): void {
    this.ensureDay();
    this.track('runs', 1);
    (['kills', 'devours', 'bosses', 'gold', 'hooks', 'regions', 'maxLevel', 'world'] as (StatKey & keyof RunTally)[]).forEach((k) => this.track(k, t[k]));
    Save.data.gold += t.gold;
    Save.data.gems += t.gems;
    Save.data.runs++;
    Save.save();
  },

  // ---------------------------------------------------------------- daily reward
  daily(): { canClaim: boolean; index: number } {
    const today = dayNumber();
    const d = Save.data.daily;
    const continues = d.lastDay === today - 1;
    const index = d.lastDay === today ? (d.streak - 1) % 7 : continues ? d.streak % 7 : 0;
    return { canClaim: d.lastDay !== today, index };
  },
  claimDaily(mult = 1): Reward | null {
    const st = this.daily();
    if (!st.canClaim) return null;
    const today = dayNumber();
    const d = Save.data.daily;
    d.streak = d.lastDay === today - 1 ? d.streak + 1 : 1;
    d.lastDay = today;
    const r = DAILY_REWARDS[st.index];
    this.give(r, mult);
    Save.save();
    return r;
  },

  // ---------------------------------------------------------------- daily quests
  ensureDay(): void {
    const today = dayNumber();
    const q = Save.data.quests;
    if (q.day === today && q.list.every((it) => QUESTS.some((x) => x.id === it.id))) return;
    const r = mulberry32(today * 7919 + 13);
    const pool = [...QUESTS];
    const list: { id: string; target: number; claimed: boolean }[] = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      const k = Math.floor(r() * pool.length);
      const tpl = pool.splice(k, 1)[0];
      list.push({ id: tpl.id, target: tpl.targets[Math.min(i, tpl.targets.length - 1)], claimed: false });
    }
    Save.data.quests = { day: today, list, progress: {} };
    Save.save();
  },
  quests() {
    this.ensureDay();
    const q = Save.data.quests;
    const lang = currentLang();
    return q.list.map((it, i) => {
      const tpl = QUESTS.find((x) => x.id === it.id)!;
      const prog = Math.min(it.target, q.progress[tpl.stat] ?? 0);
      return { i, text: (lang === 'tr' ? tpl.tr : tpl.en).replace('{n}', String(it.target)), prog, target: it.target, done: prog >= it.target, claimed: it.claimed, reward: tpl.reward(it.target) };
    });
  },
  claimQuest(i: number): Reward | null {
    const q = this.quests()[i];
    if (!q || !q.done || q.claimed) return null;
    Save.data.quests.list[i].claimed = true;
    this.give(q.reward);
    Save.save();
    return q.reward;
  },

  // ---------------------------------------------------------------- achievements
  achievements() {
    const lang = currentLang();
    return ACHIEVEMENTS.map((a) => {
      const v = Math.min(a.target, Save.data.stats[a.stat] ?? (a.stat === 'world' ? Save.data.bestWorld : 0));
      const claimed = Save.data.achievements.includes(a.id);
      return { id: a.id, text: lang === 'tr' ? a.tr : a.en, prog: v, target: a.target, done: v >= a.target, claimed, reward: { gems: a.gems } as Reward };
    }).sort((a, b) => Number(a.claimed) - Number(b.claimed) || Number(b.done) - Number(a.done));
  },
  claimAchievement(id: string): Reward | null {
    const a = this.achievements().find((x) => x.id === id);
    if (!a || !a.done || a.claimed) return null;
    Save.data.achievements.push(id);
    this.give(a.reward);
    Save.save();
    return a.reward;
  },

  /** red-dot counters for the menu */
  pending(): { daily: boolean; quests: number; achievements: number } {
    return {
      daily: this.daily().canClaim,
      quests: this.quests().filter((q) => q.done && !q.claimed).length,
      achievements: this.achievements().filter((a) => a.done && !a.claimed).length,
    };
  },

  // ---------------------------------------------------------------- offline gold
  /** gold earned while the game was closed (consumed once) */
  takeOffline(): number {
    const min = Math.min(Save.offlineMinutes, OFFLINE.maxHours * 60);
    Save.offlineMinutes = 0;
    if (min < OFFLINE.minMinutes || Save.data.runs === 0) return 0;
    return Math.round(min * OFFLINE.goldPerMinute * (1 + (Save.data.bestWorld - 1) * OFFLINE.perWorld));
  },
};

export { upgradeCost };
