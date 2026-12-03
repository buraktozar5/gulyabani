/**
 * Versioned save system. Data is stored in localStorage now; in stage 4/6 the same
 * snapshot is mirrored to Capacitor Preferences on Android (more durable than WebView storage).
 * Every structural change bumps SAVE_VERSION and adds a migration step — old saves never break.
 */
export const SAVE_VERSION = 1;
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
  };
}

/** migrations[n] upgrades a save from version n to n+1 */
const migrations: Record<number, (d: any) => any> = {
  // 1: (d) => ({ ...d, newField: 0, version: 2 }),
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

class SaveManager {
  data: SaveData = defaults();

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
      localStorage.setItem(KEY, JSON.stringify(this.data));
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
