import Phaser from 'phaser';

/** Global event bus between GameScene and UIScene. */
export const Bus = new Phaser.Events.EventEmitter();

/** Virtual gamepad state written by the UI scene, read by the player. */
export const Pad = { x: 0, y: 0, active: false, hookPressed: false };

export function formatNum(n: number): string {
  n = Math.round(n);
  if (n < 1000) return String(n);
  const units = ['K', 'M', 'B', 'T'];
  let u = -1;
  let v = n;
  while (v >= 1000 && u < units.length - 1) { v /= 1000; u++; }
  return (v >= 100 ? v.toFixed(0) : v.toFixed(1)).replace(/\.0$/, '') + units[u];
}
