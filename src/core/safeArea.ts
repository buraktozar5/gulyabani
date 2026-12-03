import { GAME_WIDTH } from '../config/game';

export interface Insets { top: number; bottom: number; left: number; right: number }

/** Reads CSS env(safe-area-inset-*) and converts it to game units. */
export function readSafeArea(gameHeight: number): Insets {
  const probe = document.getElementById('safe-probe');
  if (!probe) return { top: 0, bottom: 0, left: 0, right: 0 };
  const r = probe.getBoundingClientRect();
  const sx = GAME_WIDTH / window.innerWidth;
  const sy = gameHeight / window.innerHeight;
  return {
    top: Math.max(0, r.top * sy),
    bottom: Math.max(0, (window.innerHeight - r.bottom) * sy),
    left: Math.max(0, r.left * sx),
    right: Math.max(0, (window.innerWidth - r.right) * sx),
  };
}
