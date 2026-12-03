import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

/**
 * Versioned save system. Data is stored in localStorage and, on Android, mirrored to
 * Capacitor Preferences (SharedPreferences — survives WebView storage clears). On load the
 * newer of the two snapshots wins.
 * Every structural change bumps SAVE_VERSION and adds a migration step — old saves never break.
 */
export const SAVE_VERSION = 2;
const KEY = 'gulyabani_save';

export type Lang = 'tr' | 'en';

export interface Settings {
  sfx: number; // 0..1
  music: number; // 0..1
  haptics: boolean;
  screenShake: boolean;
  lang: Lang | 'auto';
}

export interface SaveData {
  version: number;
  createdAt: number;
  lastSeen: number;
  settings: Settings;
  gold: number;
  gems: number;
  tutorialDone: boolean;
  runs: number;
  bestWorld: number;
  upgrades: Record<string, number>;
  // ---- v2: meta progression
  weapon: string;
  ownedWeapons: string[];
  /** lifetime counters (kills, devours, bosses…) */
  stats: Record<string, number>;
  achievements: string[];
  daily: { streak: number; lastDay: number };
  quests: { day: number; list: { id: string; target: number; claimed: boolean }[]; progress: Record<string, number> };
  adFree: boolean;
  purchases: string[];
}

function defaults(): SaveData {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeen: now,
    settings: { sfx: 0.8, music: 0.6, haptics: true, screenShake: true, lang: 'auto' },
    gold: 0,
    gems: 0,
    tutorialDone: false,
    runs: 0,
    bestWorld: 1,
    upgrades: {},
    weapon: 'cleaver',
    ownedWeapons: ['cleaver'],
    stats: {},
    achievements: [],
    daily: { streak: 0, lastDay: -1 },
    quests: { day: -1, list: [], progress: {} },
    adFree: false,
    purchases: [],
  };
}

/** migrations[n] upgrades a save from version n to n+1 */
const migrations: Record<number, (d: any) => any> = {
  // v1 -> v2: meta progression fields are filled from defaults by the deep merge below
  1: (d) => ({ ...d, version: 2 }),
};

function migrate(raw: any): SaveData {
  let d = raw;
  while (typeof d.version === 'number' && d.version < SAVE_VERSION && migrations[d.version]) {
    d = migrations[d.version](d);
  }
  // deep-merge with defaults so missing fields are always filled
  const base = defaults();
  return { ...base, ...d, settings: { ...base.settings, ...(d.settings ?? {}) }, version: SAVE_VERSION };
}

const native = () => Capacitor.isNativePlatform();

class SaveManager {
  data: SaveData = defaults();
  /** minutes the game was closed (measured once at boot, before anything re-saves) */
  offlineMinutes = 0;

  /** Boot-time load: localStorage + (on Android) Preferences, newest wins. */
  async loadAsync(): Promise<SaveData> {
    this.load();
    if (native()) {
      try {
        const { value } = await Preferences.get({ key: KEY });
        if (value) {
          const p = migrate(JSON.parse(value));
          if ((p.lastSeen ?? 0) > (this.data.lastSeen ?? 0)) this.data = p;
        }
      } catch (e) { console.warn('[save] preferences read failed', e); }
    }
    this.offlineMinutes = Math.max(0, (Date.now() - this.data.lastSeen) / 60000);
    return this.data;
  }

  load(): SaveData {
    try {
      const txt = localStorage.getItem(KEY);
      if (txt) this.data = migrate(JSON.parse(txt));
    } catch (e) {
      console.warn('[save] corrupted, backing up and resetting', e);
      try {
        const bad = localStorage.getItem(KEY);
        if (bad) localStorage.setItem(KEY + '_corrupt_' + Date.now(), bad);
      } catch { /* ignore */ }
      this.data = defaults();
    }
    return this.data;
  }

  save(): void {
    this.data.lastSeen = Date.now();
    try {
      const txt = JSON.stringify(this.data);
      localStorage.setItem(KEY, txt);
      if (native()) Preferences.set({ key: KEY, value: txt }).catch((e) => console.warn('[save] preferences write failed', e));
    } catch (e) {
      console.warn('[save] failed', e);
    }
  }

  reset(): void {
    this.data = defaults();
    this.save();
  }
}

export const Save = new SaveManager();
