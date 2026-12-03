import Phaser from 'phaser';
import { DEPTH } from './Fx';

interface Proj {
  img: Phaser.GameObjects.Image;
  core: Phaser.GameObjects.Image;
  x: number; y: number; vx: number; vy: number;
  life: number; dmg: number; homing: number; speed: number; r: number;
  active: boolean;
}

/** Pooled enemy projectiles (spit, fireballs, void orbs). */
export class Projectiles {
  private list: Proj[] = [];
  onHitPlayer?: (dmg: number, x: number, y: number) => void;
  onPop?: (x: number, y: number, tint: number) => void;

  constructor(private scene: Phaser.Scene) {}

  fire(x: number, y: number, angle: number, speed: number, dmg: number, tint: number, opts: { homing?: number; life?: number; size?: number } = {}): void {
    let p = this.list.find((q) => !q.active);
    if (!p) {
      if (this.list.length > 160) return;
      p = {
        img: this.scene.add.image(0, 0, 'proj').setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fx - 2),
        core: this.scene.add.image(0, 0, 'proj').setDepth(DEPTH.fx - 2),
        x: 0, y: 0, vx: 0, vy: 0, life: 0, dmg: 0, homing: 0, speed: 0, r: 16, active: false,
      };
      this.list.push(p);
    }
    const size = opts.size ?? 1;
    Object.assign(p, { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: opts.life ?? 3, dmg, homing: opts.homing ?? 0, speed, r: 14 * size, active: true });
    p.img.setVisible(true).setTint(tint).setScale(1.3 * size).setAlpha(1);
    p.core.setVisible(true).setTint(0xffffff).setScale(0.45 * size).setAlpha(1);
  }

  update(dt: number, px: number, py: number, playerAlive: boolean): void {
    for (const p of this.list) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.homing > 0) {
        const want = Math.atan2(py - 50 - p.y, px - p.x);
        const cur = Math.atan2(p.vy, p.vx);
        const na = Phaser.Math.Angle.RotateTo(cur, want, p.homing * dt);
        p.vx = Math.cos(na) * p.speed; p.vy = Math.sin(na) * p.speed;
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const pulse = 1 + Math.sin(p.life * 30) * 0.12;
      p.img.setPosition(p.x, p.y).setScale(p.r / 14 * 1.3 * pulse);
      p.core.setPosition(p.x, p.y);
      const dx = px - p.x, dy = py - 45 - p.y;
      if (playerAlive && dx * dx + dy * dy < (p.r + 26) ** 2) {
        this.kill(p);
        this.onHitPlayer?.(p.dmg, p.x, p.y);
        continue;
      }
      if (p.life <= 0) this.kill(p);
    }
  }

  private kill(p: Proj): void {
    p.active = false;
    p.img.setVisible(false);
    p.core.setVisible(false);
    this.onPop?.(p.x, p.y, p.img.tintTopLeft);
  }

  clear(): void { for (const p of this.list) if (p.active) { p.active = false; p.img.setVisible(false); p.core.setVisible(false); } }
}
