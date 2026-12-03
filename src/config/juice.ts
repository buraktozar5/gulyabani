/**
 * GAME FEEL / JUICE settings — every "feel" number lives here so it can be tuned in one place.
 */
export const JUICE = {
  /**
   * Local hit-stop: only the struck enemies freeze (with a jitter) and the weapon swing pauses
   * for a moment. Player movement and the camera NEVER stop, so it reads as impact, not lag.
   * All 0 by request: any freeze (global or local) felt like stutter on phones.
   * Impact now comes from flash, knockback, squash, sparks and shake only.
   */
  hitStop: {
    enemyNormalMs: 0,
    enemyCritMs: 0,
    swingNormalMs: 0,
    swingCritMs: 0,
    devourSwingMs: 0,
    bossMs: 0,
    globalMs: 0,
  },
  shake: {
    // [durationMs, intensity] — intensity is a fraction of the camera size
    small: [70, 0.0022] as [number, number],
    crit: [120, 0.0055] as [number, number],
    devour: [200, 0.01] as [number, number],
    boss: [260, 0.018] as [number, number],
    playerHit: [160, 0.01] as [number, number],
  },
  knockback: { normal: 110, crit: 260, heavyResist: 0.35 },
  flashMs: 70,
  damageNumbers: { riseY: 70, lifeMs: 650, critScale: 1.6 },
  camera: { lerp: 0.12, lookAhead: 70, bossZoom: 0.82, zoom: 1 },
  haptics: { hitMs: 12, devourMs: 40, hurtMs: 60 },
  audio: { pitchJitter: 0.08 },
  ui: { pressScale: 0.92, pressMs: 70, panelSlideMs: 260 },
} as const;
