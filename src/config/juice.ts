/**
 * GAME FEEL / JUICE settings — every "feel" number lives here so it can be tuned in one place.
 */
export const JUICE = {
  hitStop: {
    normalMs: 45,
    critMs: 70,
    bossMs: 85,
    devourMs: 120,
  },
  shake: {
    // [durationMs, intensity] — intensity is a fraction of the camera size
    small: [90, 0.004] as [number, number],
    crit: [140, 0.009] as [number, number],
    devour: [220, 0.014] as [number, number],
    boss: [260, 0.018] as [number, number],
    playerHit: [160, 0.01] as [number, number],
  },
  knockback: { normal: 220, crit: 360, heavyResist: 0.35 },
  flashMs: 70,
  damageNumbers: { riseY: 70, lifeMs: 650, critScale: 1.6 },
  camera: { lerp: 0.12, lookAhead: 70, bossZoom: 0.82, zoom: 1 },
  haptics: { hitMs: 12, devourMs: 40, hurtMs: 60 },
  audio: { pitchJitter: 0.08 },
  ui: { pressScale: 0.92, pressMs: 70, panelSlideMs: 260 },
} as const;
