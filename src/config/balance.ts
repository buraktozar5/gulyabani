/**
 * BALANCE — all gameplay numbers in a single file: player, hook, enemies, bosses, regions, worlds.
 */
export type Behavior = 'walker' | 'hopper' | 'ranged' | 'caster' | 'exploder' | 'dasher' | 'swarm' | 'phaser' | 'boss';

export interface EnemyDef {
  id: string;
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
  /** 0..1 knockback resistance */
  heavy: number;
  /** death goo / splat tint */
  goo: number;
  // optional behaviour parameters
  projSpeed?: number;
  projTint?: number;
  keepDist?: number;
  shieldHits?: number;
  brokenFrame?: string;
  hover?: number;
  blastRadius?: number;
  dashSpeed?: number;
  /** ground slam telegraph radius for heavy walkers */
  slamRadius?: number;
}

const E = (d: EnemyDef) => d;

export const ENEMIES = {
  // ---------------- SİSLİ BATAKLIK
  slime: E({ id: 'slime', frame: 'e_slime', hp: 42, speed: 150, radius: 20, damage: 8, attackRange: 60, windupMs: 260, cooldownMs: 800, xp: 1, gold: [0, 1], meatChance: 0.04, scale: 0.85, behavior: 'hopper', heavy: 0, goo: 0x6ad83a }),
  ghoul: E({ id: 'ghoul', frame: 'e_ghoul', hp: 110, speed: 100, radius: 30, damage: 15, attackRange: 88, windupMs: 380, cooldownMs: 1000, xp: 3, gold: [1, 3], meatChance: 0.12, scale: 0.92, behavior: 'walker', heavy: 0, goo: 0x7dff6a }),
  toad: E({ id: 'toad', frame: 'e_toad', hp: 70, speed: 90, radius: 28, damage: 12, attackRange: 420, windupMs: 520, cooldownMs: 2200, xp: 3, gold: [1, 2], meatChance: 0.1, scale: 0.9, behavior: 'ranged', heavy: 0.2, goo: 0x9acd32, projSpeed: 380, projTint: 0x9dff4a, keepDist: 300 }),
  // ---------------- KEMİK ORMANI
  skeleton: E({ id: 'skeleton', frame: 'e_skel', hp: 120, speed: 95, radius: 28, damage: 16, attackRange: 90, windupMs: 400, cooldownMs: 1100, xp: 4, gold: [1, 3], meatChance: 0.1, scale: 0.92, behavior: 'walker', heavy: 0.3, goo: 0xd8d0b0, shieldHits: 4, brokenFrame: 'e_skel2' }),
  hound: E({ id: 'hound', frame: 'e_hound', hp: 70, speed: 170, radius: 26, damage: 14, attackRange: 330, windupMs: 480, cooldownMs: 1700, xp: 3, gold: [1, 2], meatChance: 0.08, scale: 0.85, behavior: 'dasher', heavy: 0, goo: 0xd8d0b0, dashSpeed: 900 }),
  bomb: E({ id: 'bomb', frame: 'e_bomb', hp: 40, speed: 175, radius: 22, damage: 30, attackRange: 95, windupMs: 650, cooldownMs: 0, xp: 2, gold: [0, 2], meatChance: 0.05, scale: 0.8, behavior: 'exploder', heavy: 0, goo: 0xffa040, blastRadius: 120, hover: 18 }),
  // ---------------- KIZIL MAĞARA
  imp: E({ id: 'imp', frame: 'e_imp', hp: 85, speed: 115, radius: 24, damage: 14, attackRange: 440, windupMs: 450, cooldownMs: 1900, xp: 4, gold: [1, 3], meatChance: 0.08, scale: 0.85, behavior: 'ranged', heavy: 0, goo: 0xff6a3a, projSpeed: 430, projTint: 0xff7a2a, keepDist: 320, hover: 14 }),
  golem: E({ id: 'golem', frame: 'e_golem', hp: 380, speed: 60, radius: 44, damage: 28, attackRange: 120, windupMs: 700, cooldownMs: 1600, xp: 8, gold: [3, 6], meatChance: 0.3, scale: 0.9, behavior: 'walker', heavy: 0.85, goo: 0xff8a3a, slamRadius: 120 }),
  bat: E({ id: 'bat', frame: 'e_bat', hp: 34, speed: 210, radius: 18, damage: 8, attackRange: 44, windupMs: 0, cooldownMs: 700, xp: 1, gold: [0, 1], meatChance: 0.02, scale: 0.8, behavior: 'swarm', heavy: 0, goo: 0xc04060, hover: 40 }),
  // ---------------- KARA TAPINAK
  cultist: E({ id: 'cultist', frame: 'e_cultist', hp: 110, speed: 95, radius: 24, damage: 16, attackRange: 460, windupMs: 600, cooldownMs: 2400, xp: 5, gold: [1, 3], meatChance: 0.1, scale: 0.92, behavior: 'caster', heavy: 0.1, goo: 0xb070ff, projSpeed: 230, projTint: 0xc070ff, keepDist: 340 }),
  knight: E({ id: 'knight', frame: 'e_knight', hp: 260, speed: 80, radius: 34, damage: 26, attackRange: 105, windupMs: 520, cooldownMs: 1300, xp: 8, gold: [2, 5], meatChance: 0.2, scale: 0.92, behavior: 'walker', heavy: 0.6, goo: 0x9a60ff, shieldHits: 7, brokenFrame: 'e_knight2' }),
  wraith: E({ id: 'wraith', frame: 'e_wraith', hp: 95, speed: 135, radius: 26, damage: 18, attackRange: 80, windupMs: 300, cooldownMs: 1200, xp: 5, gold: [1, 3], meatChance: 0.1, scale: 0.9, behavior: 'phaser', heavy: 0, goo: 0x80f0ff, hover: 16 }),
} satisfies Record<string, EnemyDef>;

export type EnemyId = keyof typeof ENEMIES;

export type BossPattern = 'slam' | 'jump' | 'charge' | 'rain' | 'ring' | 'spiral' | 'summon' | 'blink';

export interface BossDef extends EnemyDef {
  nameTr: string;
  nameEn: string;
  patterns: BossPattern[];
  summon: EnemyId;
  color: number;
}

const BOSS_BASE = { attackRange: 0, windupMs: 0, cooldownMs: 0, meatChance: 1, behavior: 'boss' as Behavior };

export const BOSSES = {
  toadMother: { ...BOSS_BASE, id: 'toadMother', frame: 'b_toad', nameTr: 'BATAKLIK ANASI', nameEn: 'BOG MOTHER', hp: 4200, speed: 70, radius: 90, damage: 26, xp: 60, gold: [30, 40], scale: 0.95, heavy: 1, goo: 0x7dff6a, patterns: ['jump', 'rain', 'ring', 'summon'], summon: 'slime', color: 0x9dff4a } as BossDef,
  boneGiant: { ...BOSS_BASE, id: 'boneGiant', frame: 'b_bone', nameTr: 'KEMİK DEVİ', nameEn: 'BONE COLOSSUS', hp: 6200, speed: 80, radius: 80, damage: 32, xp: 90, gold: [40, 55], scale: 1, heavy: 1, goo: 0xd8d0b0, patterns: ['slam', 'charge', 'rain', 'summon'], summon: 'skeleton', color: 0x9ae0ff } as BossDef,
  magmaGiant: { ...BOSS_BASE, id: 'magmaGiant', frame: 'b_magma', nameTr: 'KOR DEVİ', nameEn: 'EMBER TITAN', hp: 8600, speed: 75, radius: 92, damage: 38, xp: 130, gold: [55, 75], scale: 1, heavy: 1, goo: 0xff7a2a, patterns: ['ring', 'rain', 'charge', 'slam'], summon: 'imp', color: 0xff7a2a } as BossDef,
  priest: { ...BOSS_BASE, id: 'priest', frame: 'b_priest', nameTr: 'KARA RAHİP', nameEn: 'BLACK PRIEST', hp: 11000, speed: 90, radius: 70, damage: 42, xp: 180, gold: [80, 100], scale: 1, heavy: 1, goo: 0xb070ff, patterns: ['spiral', 'blink', 'rain', 'summon', 'ring'], summon: 'cultist', color: 0xc070ff, hover: 24 } as BossDef,
} satisfies Record<string, BossDef>;

export type BossId = keyof typeof BOSSES;

export interface RegionDef {
  id: string;
  nameTr: string;
  nameEn: string;
  ground: 'swamp' | 'dirt' | 'rock' | 'tiles';
  bg: number;
  /** [frame, weight, scale, glowTint?] */
  decor: [string, number, number, number?][];
  border: string[];
  ambient: 'fireflies' | 'ash' | 'embers' | 'motes';
  ambientTint: number[];
  fogTint: number;
  lightTint: number;
  enemies: [EnemyId, number][];
  boss: BossId;
  quota: number;
}

export const REGIONS: RegionDef[] = [
  {
    id: 'swamp', nameTr: 'SİSLİ BATAKLIK', nameEn: 'MISTY SWAMP', ground: 'swamp', bg: 0x0b140f,
    decor: [['d_reeds', 6, 1], ['d_rock', 2, 1], ['d_shroom', 2, 0.9, 0x5affa0], ['d_skull', 1.5, 0.9], ['d_stump', 1, 1], ['d_lily', 2, 1]],
    border: ['d_stump', 'd_reeds'], ambient: 'fireflies', ambientTint: [0xb6ff6a, 0x7dff6a, 0xe4ff9a], fogTint: 0xc8ffdc, lightTint: 0xb8ffc8,
    enemies: [['slime', 5], ['ghoul', 3], ['toad', 2]], boss: 'toadMother', quota: 45,
  },
  {
    id: 'bone', nameTr: 'KEMİK ORMANI', nameEn: 'BONE FOREST', ground: 'dirt', bg: 0x0e0f14,
    decor: [['d_bonetree', 2, 1], ['d_ribs', 2, 0.9], ['d_grave', 3, 0.9], ['d_skull', 3, 1], ['d_rock', 2, 1]],
    border: ['d_bonetree', 'd_grave'], ambient: 'ash', ambientTint: [0xcfd4dc, 0x9aa0aa], fogTint: 0xb0c8ff, lightTint: 0xc8d8ff,
    enemies: [['skeleton', 4], ['hound', 3], ['bomb', 2]], boss: 'boneGiant', quota: 55,
  },
  {
    id: 'cave', nameTr: 'KIZIL MAĞARA', nameEn: 'CRIMSON CAVE', ground: 'rock', bg: 0x140806,
    decor: [['d_stalag', 4, 1], ['d_crystal', 2, 0.9, 0xff3a4a], ['d_lava', 1.5, 1, 0xff7a2a], ['d_rock', 2, 1], ['d_skull', 1, 0.9]],
    border: ['d_stalag'], ambient: 'embers', ambientTint: [0xffb040, 0xff6a1a, 0xffe080], fogTint: 0xff9a6a, lightTint: 0xffc8a0,
    enemies: [['bat', 5], ['imp', 3], ['golem', 1.5]], boss: 'magmaGiant', quota: 60,
  },
  {
    id: 'temple', nameTr: 'KARA TAPINAK', nameEn: 'BLACK TEMPLE', ground: 'tiles', bg: 0x08060c,
    decor: [['d_pillar', 3, 1], ['d_candles', 3, 0.9, 0xc070ff], ['d_statue', 1.5, 1], ['d_rune', 1.5, 1, 0x9a4dff], ['d_skull', 1, 0.9]],
    border: ['d_pillar', 'd_statue'], ambient: 'motes', ambientTint: [0xb05cff, 0xe8c8ff], fogTint: 0xc8a0ff, lightTint: 0xd8c0ff,
    enemies: [['cultist', 3], ['knight', 2], ['wraith', 3]], boss: 'priest', quota: 65,
  },
];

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
  xp: { base: 8, growth: 1.35 },
  pickups: { magnetRadius: 150, magnetSpeed: 1100, meatHealPct: 0.08 },
  world: {
    maxEnemies: 60, arenaW: 2200, arenaH: 3000,
    spawnEveryMs: 1100, baseMaxAlive: 22, maxAlivePerRegion: 4,
    /** enemy HP/damage multiplier per world (World 2 = x1.8 …) */
    worldHpMult: 1.8, worldDmgMult: 1.35, worldGoldMult: 1.6,
    /** in-region ramp: HP +x per second spent in the region */
    rampHpPerSec: 1 / 120, rampDmgPerSec: 1 / 200,
    regionHeal: 0.35,
  },
  offline: { maxHours: 8, goldPerMinute: 2 },
  ads: { interstitialMinRuns: 3, interstitialCooldownSec: 180 },
} as const;

export function xpForLevel(level: number): number {
  return Math.round(BALANCE.xp.base * Math.pow(level, BALANCE.xp.growth));
}
