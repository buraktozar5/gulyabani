import Phaser from 'phaser';
import { DEPTH } from './Fx';

export interface Tele {
  cancel(): void;
  /** move a circle telegraph (e.g. follows a fused bomb) */
  moveTo(x: number, y: number): void;
}

interface Item {
  ring: Phaser.GameObjects.Image;
  fill: Phaser.GameObjects.Image;
  kind: 'circle' | 'line';
  t: number; dur: number;
  w: number; h: number;
  done?: () => void;
  active: boolean;
}

/**
 * Red ground warnings ("danger zones"): a ring/rect that fills up over the wind-up time,
 * then fires its callback. Driven by the scene's dt so pausing the game pauses them too.
 */
export class Telegraphs {
  private items: Item[] = [];
  constructor(private scene: Phaser.Scene) {}

  private get(kind: 'circle' | 'line'): Item {
    let it = this.items.find((i) => !i.active && i.kind === kind);
    if (!it) {
      const tex = kind === 'circle' ? ['tele-ring', 'tele-fill'] : ['tele-rect', 'tele-rect'];
      it = {
        ring: this.scene.add.image(0, 0, tex[0]).setDepth(DEPTH.decal + 5),
        fill: this.scene.add.image(0, 0, tex[1]).setDepth(DEPTH.decal + 6),
        kind, t: 0, dur: 1, w: 1, h: 1, active: false,
      };
      if (kind === 'line') { it.ring.setOrigin(0, 0.5); it.fill.setOrigin(0, 0.5).setTint(0xff5030); }
      this.items.push(it);
    }
    return it;
  }

  circle(x: number, y: number, r: number, ms: number, done?: () => void): Tele {
    const it = this.get('circle');
    Object.assign(it, { t: 0, dur: ms, w: r, h: r * 0.62, done, active: true });
    const s = (r * 2) / 256;
    it.ring.setVisible(true).setPosition(x, y).setScale(s, s * 0.62).setAlpha(0);
    it.fill.setVisible(true).setPosition(x, y).setScale(0).setAlpha(0.9);
    this.scene.tweens.add({ targets: it.ring, alpha: 1, duration: 120 });
    return this.handle(it);
  }

  line(x: number, y: number, angle: number, len: number, width: number, ms: number, done?: () => void): Tele {
    const it = this.get('line');
    Object.assign(it, { t: 0, dur: ms, w: len, h: width, done, active: true });
    it.ring.setVisible(true).setPosition(x, y).setRotation(angle).setScale(len / 64, width / 64).setAlpha(0);
    it.fill.setVisible(true).setPosition(x, y).setRotation(angle).setScale(0, width / 64).setAlpha(0.55);
    this.scene.tweens.add({ targets: it.ring, alpha: 1, duration: 120 });
    return this.handle(it);
  }

  private handle(it: Item): Tele {
    return {
      cancel: () => { if (it.active) this.hide(it); },
      moveTo: (x, y) => { it.ring.setPosition(x, y); it.fill.setPosition(x, y); },
    };
  }

  private hide(it: Item): void {
    it.active = false;
    it.ring.setVisible(false);
    it.fill.setVisible(false);
  }

  update(dt: number): void {
    for (const it of this.items) {
      if (!it.active) continue;
      it.t += dt * 1000;
      const k = Math.min(1, it.t / it.dur);
      if (it.kind === 'circle') {
        const s = (it.w * 2) / 256 * k;
        it.fill.setScale(s, s * 0.62);
      } else {
        it.fill.scaleX = (it.w / 64) * k;
      }
      // flash in the last 15%
      if (k > 0.85) it.ring.setAlpha(Math.sin(it.t * 0.06) > 0 ? 1 : 0.4);
      if (k >= 1) {
        const cb = it.done;
        this.hide(it);
        cb?.();
      }
    }
  }

  clear(): void { for (const it of this.items) if (it.active) this.hide(it); }
}
