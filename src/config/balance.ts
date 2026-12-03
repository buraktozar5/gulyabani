/**
 * BALANCE — all gameplay numbers in a single file.
 */
export type Behavior = 'walker' | 'hopper';

export interface EnemyDef {
  frame: string;
  hp: number;
  speed: number;
  radius: number;
  damage: number;
  attackRange: number;
  windupMs: number;
  cooldownMs: number;
  xp: number;
  gold: [number, number];
  meatChance: number;
  scale: number;
  behavior: Behavior;
  /** 0..1, how much knockback is resisted */
  heavy: number;
  goo: number;
}

export const BALANCE = {
  player: {
    baseHp: 120,
    baseDamage: 14,
    moveSpeed: 250,
    accel: 14,
    attackRange: 135,
    attackArcDeg: 160,
    attackIntervalMs: 560,
    critChance: 0.12,
    critMult: 2,
    iFramesMs: 350,
    hookDamage: 10,
  },
  hook: {
    cooldownMs: 3000,
    range: 560,
    speed: 1700,
    pullSpeed: 1250,
    devourThreshold: 0.35,
    devourHealPct: 0.12,
    devourXpMult: 2,
  },
  xp: {
    base: 8,
    growth: 1.35,
  },
  pickups: { magnetRadius: 150, magnetSpeed: 1100, meatHealPct: 0.08 },
  world: { maxEnemies: 60, arenaW: 2200, arenaH: 3000, testSpawnEveryMs: 1100, testMaxAlive: 34 },
  enemies: {
    ghoul: {
      frame: 'e_ghoul', hp: 110, speed: 100, radius: 30, damage: 15, attackRange: 88, windupMs: 380, cooldownMs: 1000,
      xp: 3, gold: [1, 3], meatChance: 0.12, scale: 0.92, behavior: 'walker', heavy: 0, goo: 0x7dff6a,
    },
    slime: {
      frame: 'e_slime', hp: 42, speed: 150, radius: 20, damage: 8, attackRange: 60, windupMs: 260, cooldownMs: 800,
      xp: 1, gold: [0, 1], meatChance: 0.04, scale: 0.85, behavior: 'hopper', heavy: 0, goo: 0x6ad83a,
    },
  } satisfies Record<string, EnemyDef>,
  offline: { maxHours: 8, goldPerMinute: 2 },
  ads: { interstitialMinRuns: 3, interstitialCooldownSec: 180 },
} as const;

export function xpForLevel(level: number): number {
  return Math.round(BALANCE.xp.base * Math.pow(level, BALANCE.xp.growth));
}
