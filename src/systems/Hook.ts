import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import type { Enemy } from '../entities/Enemy';
import { DEPTH } from './Fx';

type State = 'idle' | 'fly' | 'pull' | 'retract';

/**
 * Chain hook: individually drawn links that ripple while flying and snap taut while pulling.
 */
export class Hook {
  state: State = 'idle';
  cd = 0;
  private links: Phaser.GameObjects.Image[] = [];
  private head: Phaser.GameObjects.Image;
  private hx = 0; private hy = 0;
  private ox = 0; private oy = 0;
  private dirX = 1; private dirY = 0;
  private traveled = 0;
  private t = 0;
  target: Enemy | null = null;
  onCatch?: (e: Enemy) => void;
  onArrive?: (e: Enemy) => void;

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < 46; i++) {
      this.links.push(scene.add.image(0, 0, 'cast', i % 2 ? 'i_link2' : 'i_link').setScale(0.5 * 0.85).setVisible(false).setDepth(DEPTH.fx - 5));
    }
    this.head = scene.add.image(0, 0, 'cast', 'i_hook').setScale(0.5 * 1.1).setVisible(false).setDepth(DEPTH.fx - 4);
    const pv = (this.head.frame.customData as any)?.pivot;
    if (pv) this.head.setOrigin(pv.x, pv.y);
  }

  /** let go of the current target (e.g. bosses are too heavy to pull) */
  release(): void {
    if (this.target) this.target.hooked = false;
    this.target = null;
    if (this.state !== 'idle') this.state = 'retract';
  }

  get ready(): boolean { return this.state === 'idle' && this.cd <= 0; }

  fire(ox: number, oy: number, angle: number, target: Enemy | null, cooldownMs: number = BALANCE.hook.cooldownMs): void {
    this.state = 'fly';
    this.ox = ox; this.oy = oy;
    this.hx = ox; this.hy = oy;
    this.dirX = Math.cos(angle); this.dirY = Math.sin(angle);
    this.traveled = 0;
    this.t = 0;
    this.target = target;
    this.cd = cooldownMs;
    this.head.setVisible(true);
  }

  /** origin = player's back hand (moves with the player) */
  update(dt: number, ox: number, oy: number): void {
    this.cd -= dt * 1000;
    if (this.state === 'idle') return;
    this.t += dt;
    this.ox = ox; this.oy = oy;
    const H = BALANCE.hook;
    if (this.state === 'fly') {
      if (this.target && this.target.alive) {
        // home in on target
        const dx = this.target.x - this.hx, dy = this.target.y - 30 - this.hy;
        const d = Math.hypot(dx, dy) || 1;
        this.dirX = dx / d; this.dirY = dy / d;
        const step = H.speed * dt;
        if (d <= step + this.target.def.radius * 0.6) {
          this.hx = this.target.x; this.hy = this.target.y - 30;
          this.state = 'pull';
          this.target.hooked = true;
          this.onCatch?.(this.target);
        } else { this.hx += this.dirX * step; this.hy += this.dirY * step; }
      } else {
        const step = H.speed * dt;
        this.hx += this.dirX * step; this.hy += this.dirY * step;
        this.traveled += step;
        if (this.traveled >= H.range * 0.8) this.state = 'retract';
      }
    } else if (this.state === 'pull') {
      const e = this.target;
      if (!e || !e.alive) { this.state = 'retract'; }
      else {
        const dx = ox - e.x, dy = oy + 30 - e.y;
        const d = Math.hypot(dx, dy) || 1;
        const step = H.pullSpeed * dt;
        if (d <= 70 + step) {
          this.state = 'idle';
          e.hooked = false;
          this.hide();
          this.onArrive?.(e);
          return;
        }
        e.x += (dx / d) * step; e.y += (dy / d) * step;
        e.kx = e.ky = 0;
        this.hx = e.x; this.hy = e.y - 30;
        this.dirX = -dx / d; this.dirY = -dy / d;
      }
    } else if (this.state === 'retract') {
      const dx = ox - this.hx, dy = oy - this.hy;
      const d = Math.hypot(dx, dy) || 1;
      const step = H.speed * 1.1 * dt;
      if (d <= step) { this.state = 'idle'; this.hide(); return; }
      this.hx += (dx / d) * step; this.hy += (dy / d) * step;
      this.dirX = -dx / d; this.dirY = -dy / d;
    }
    this.draw();
  }

  private hide(): void {
    this.head.setVisible(false);
    for (const l of this.links) l.setVisible(false);
  }

  private draw(): void {
    const dx = this.hx - this.ox, dy = this.hy - this.oy;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const spacing = 12;
    const n = Math.min(this.links.length, Math.floor(len / spacing));
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    // ripple: strong while flying out, taut (tiny jitter) while pulling
    const amp = this.state === 'fly' ? 16 * Math.max(0.25, 1 - this.t * 2.2) : this.state === 'pull' ? 1.5 : 7;
    for (let i = 0; i < this.links.length; i++) {
      const l = this.links[i];
      if (i >= n) { l.setVisible(false); continue; }
      const f = (i + 0.5) / Math.max(1, n);
      const env = Math.sin(f * Math.PI);
      const wave = Math.sin(f * 9 - this.t * 32) * amp * env;
      const px = this.ox + dx * f + nx * wave;
      const py = this.oy + dy * f + ny * wave;
      // local slope of the wave for link rotation
      const slope = Math.cos(f * 9 - this.t * 32) * amp * env * 9 / Math.max(1, len);
      l.setVisible(true).setPosition(px, py).setRotation(ang + Math.PI / 2 + Math.atan(slope));
    }
    this.head.setPosition(this.hx, this.hy).setRotation(ang - Math.PI / 2);
  }
}
