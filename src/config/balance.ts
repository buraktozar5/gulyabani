/**
 * BALANCE — all gameplay numbers in a single file.
 * (Will be expanded in stages 2-4: enemies, bosses, cards, equipment, economy.)
 */
export const BALANCE = {
  player: {
    baseHp: 120,
    baseDamage: 14,
    moveSpeed: 230,
    attackRange: 115,
    attackArcDeg: 150,
    attackIntervalMs: 520,
    critChance: 0.08,
    critMult: 2,
  },
  hook: {
    cooldownMs: 3200,
    range: 520,
    speed: 1500,
    pullSpeed: 1100,
    devourThreshold: 0.35,
    devourHealPct: 0.12,
    devourXpMult: 2,
  },
  pickups: { magnetRadius: 140, magnetSpeed: 900 },
  world: { maxEnemies: 60 },
  offline: { maxHours: 8, goldPerMinute: 2 },
  ads: { interstitialMinRuns: 3, interstitialCooldownSec: 180 },
} as const;
