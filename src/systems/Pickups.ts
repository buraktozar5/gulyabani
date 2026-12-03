import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { DEPTH } from './Fx';

export type PickupKind = 'xp' | 'gold' | 'meat';

interface Pickup {
  img: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image | null;
  kind: PickupKind;
  value: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number;
  homing: boolean;
  speed: number;
  active: boolean;
}

/** XP gems, gold coins and meat: pop out with a bouncy arc, then get magnet-pulled into the player. */
export class Pickups {
  private list: Pickup[] = [];
  magnetRadius: number = BALANCE.pickups.magnetRadius;
  onCollect?: (kind: PickupKind, value: number, x: number, y: number) => void;

  constructor(private scene: Phaser.Scene) {}

  spawn(kind: PickupKind, x: number, y: number, value: number): void {
    let p = this.list.find((q) => !q.active && q.kind === kind);
    if (!p) {
      const img = kind === 'xp' ? this.scene.add.image(0, 0, 'orb') : this.scene.add.image(0, 0, 'cast', kind === 'gold' ? 'i_coin' : 'i_meat');
      const glow = kind !== 'meat' ? this.scene.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD)
        .setTint(kind === 'xp' ? 0x7dff6a : 0xffc94a).setScale(0.45).setAlpha(0.6).setDepth(DEPTH.light) : null;
      p = { img, glow, kind, value, x, y, z: 0, vx: 0, vy: 0, vz: 0, age: 0, homing: false, speed: 0, active: true };
      this.list.push(p);
    }
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 140;
    Object.assign(p, { kind, value, x, y, z: 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: 260 + Math.random() * 200, age: 0, homing: false, speed: 0, active: true });
    p.img.setVisible(true).setScale(kind === 'xp' ? 0.75 : 0.5 * 1.1).setAlpha(1);
    p.glow?.setVisible(true);
  }

  update(dt: number, px: number, py: number): void {
    const mr2 = this.magnetRadius * this.magnetRadius;
    for (const p of this.list) {
      if (!p.active) continue;
      p.age += dt;
      if (!p.homing) {
        // bouncy pop arc
        p.vz -= 1400 * dt;
        p.z += p.vz * dt;
        if (p.z <= 0) { p.z = 0; p.vz = -p.vz * 0.4; if (Math.abs(p.vz) < 60) p.vz = 0; p.vx *= 0.6; p.vy *= 0.6; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt;
        const dx = px - p.x, dy = py - 50 - p.y;
        if (p.age > 0.35 && dx * dx + dy * dy < mr2) { p.homing = true; p.speed = 200; }
      } else {
        p.speed = Math.min(BALANCE.pickups.magnetSpeed * 1.5, p.speed + 2600 * dt);
        const dx = px - p.x, dy = py - 50 - p.y;
        const d = Math.hypot(dx, dy) || 1;
        p.z += (0 - p.z) * Math.min(1, 10 * dt);
        if (d < 26 + p.speed * dt) {
          p.active = false;
          p.img.setVisible(false);
          p.glow?.setVisible(false);
          this.onCollect?.(p.kind, p.value, p.x, p.y);
          continue;
        }
        p.x += (dx / d) * p.speed * dt; p.y += (dy / d) * p.speed * dt;
      }
      const spin = p.kind === 'gold' ? Math.abs(Math.cos(p.age * 8)) : 1;
      const bob = p.homing || p.z > 0 ? 0 : Math.sin(p.age * 5) * 3 + 3;
      p.img.setPosition(p.x, p.y - p.z - bob).setDepth(DEPTH.world + p.y);
      if (p.kind === 'gold') p.img.scaleX = 0.55 * Math.max(0.2, spin);
      p.glow?.setPosition(p.x, p.y - p.z - bob);
    }
  }

  /** Vacuum everything on screen (used after boss / for testing). */
  collectAll(): void { for (const p of this.list) if (p.active) { p.homing = true; p.speed = 400; } }
}
