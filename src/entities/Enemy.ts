import Phaser from 'phaser';
import type { EnemyDef } from '../config/balance';
import { JUICE } from '../config/juice';
import { DEPTH } from '../systems/Fx';

/**
 * Pooled enemy. Purely visual sprites + custom lightweight physics (no physics engine):
 * velocity, knockback impulse, separation is done by the GameScene.
 */
export class Enemy {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  def!: EnemyDef;
  alive = false;
  x = 0; y = 0;
  vx = 0; vy = 0;
  kx = 0; ky = 0;
  hp = 1; maxHp = 1;
  hopZ = 0; hopVz = 0; hopT = 0;
  attackT = 0;
  windT = 0;
  flashT = 0;
  stunT = 0;
  /** local hit-stop: frozen in place with a jitter */
  freezeT = 0;
  hooked = false;
  devouring = false;
  sqx = 1; sqy = 1;
  facing = 1;
  bobT = Math.random() * 10;
  private baseScale = 1;

  constructor(scene: Phaser.Scene) {
    this.shadow = scene.add.ellipse(0, 0, 60, 18, 0x000000, 0.35).setVisible(false);
    this.sprite = scene.add.image(0, 0, 'cast', 'e_ghoul').setVisible(false);
  }

  spawn(def: EnemyDef, x: number, y: number, hpMult = 1): void {
    this.def = def;
    this.alive = true;
    this.x = x; this.y = y;
    this.vx = this.vy = this.kx = this.ky = 0;
    this.maxHp = this.hp = Math.round(def.hp * hpMult);
    this.attackT = Math.random() * def.cooldownMs;
    this.windT = 0; this.flashT = 0; this.stunT = 0; this.freezeT = 0;
    this.hooked = false; this.devouring = false;
    this.hopZ = 0; this.hopVz = 0; this.hopT = Math.random() * 600;
    this.sprite.setFrame(def.frame);
    const pv = (this.sprite.frame.customData as any)?.pivot;
    if (pv) this.sprite.setOrigin(pv.x, pv.y);
    this.baseScale = 0.5 * def.scale;
    this.sprite.setVisible(true).setAlpha(1).clearTint().setAngle(0);
    this.shadow.setVisible(true).setSize(def.radius * 2.4, def.radius * 0.8);
    // spawn pop
    this.sqx = 0.2; this.sqy = 1.8;
    this.sync();
  }

  kill(): void {
    this.alive = false;
    this.sprite.setVisible(false);
    this.shadow.setVisible(false);
  }

  get frac(): number { return this.hp / this.maxHp; }

  hit(dmg: number, dirX: number, dirY: number, force: number): void {
    this.hp -= dmg;
    this.flashT = JUICE.flashMs;
    const k = force * (1 - this.def.heavy);
    this.kx += dirX * k;
    this.ky += dirY * k;
    this.sqx = 1.35; this.sqy = 0.7;
    // normal hits do NOT interrupt an attack wind-up: monsters must be able to hit back
  }

  sync(): void {
    const s = this.baseScale;
    // bob while walking (cheap fake animation for single-sprite enemies)
    const bob = this.def.behavior === 'walker' ? Math.abs(Math.sin(this.bobT * 7)) * 4 : 0;
    const lean = this.def.behavior === 'walker' ? Math.sin(this.bobT * 7) * 5 : 0;
    const wind = this.windT > 0 ? 1 : 0;
    const jit = this.freezeT > 0 ? (Math.random() - 0.5) * 7 : 0;
    this.sprite.setPosition(this.x + jit, this.y - this.hopZ - bob);
    this.sprite.setScale(s * this.sqx * this.facing * (1 + wind * 0.08), s * this.sqy * (1 - wind * 0.06));
    this.sprite.setAngle(lean + (this.windT > 0 ? -10 * this.facing : 0));
    this.sprite.setDepth(DEPTH.world + this.y);
    this.shadow.setPosition(this.x, this.y + 2).setDepth(DEPTH.world + this.y - 200);
    const sh = 1 - Math.min(0.5, this.hopZ / 120);
    this.shadow.setScale(sh);
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    else if (this.windT > 0) this.sprite.setTint(0xff9080);
    else this.sprite.clearTint();
  }

}
