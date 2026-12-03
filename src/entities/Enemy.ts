import Phaser from 'phaser';
import type { EnemyDef } from '../config/balance';
import { JUICE } from '../config/juice';
import { DEPTH } from '../systems/Fx';
import type { Tele } from '../systems/Telegraphs';

/**
 * Pooled enemy. Purely visual sprites + custom lightweight physics (no physics engine).
 * Behaviour lives in systems/EnemyAI.ts and systems/BossAI.ts.
 */
export class Enemy {
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  def!: EnemyDef;
  alive = false;
  x = 0; y = 0;
  vx = 0; vy = 0;
  kx = 0; ky = 0;
  hp = 1; maxHp = 1;
  dmgMult = 1;
  hopZ = 0; hopVz = 0; hopT = 0;
  attackT = 0;
  windT = 0;
  flashT = 0;
  stunT = 0;
  freezeT = 0;
  hooked = false;
  devouring = false;
  /** weakened enough to be devoured (glows green) */
  edible = false;
  sqx = 1; sqy = 1;
  facing = 1;
  bobT = Math.random() * 10;
  // behaviour state
  shield = 0;
  fuseT = 0;
  dashT = 0; dashX = 0; dashY = 0; dashHit = false;
  phaseT = 0; phasing = 0;
  weave = Math.random() * 10;
  tele: Tele | null = null;
  isBoss = false;
  /** boss AI scratch state */
  ai: any = null;
  private baseScale = 1;

  constructor(scene: Phaser.Scene) {
    this.shadow = scene.add.ellipse(0, 0, 60, 18, 0x000000, 0.35).setVisible(false);
    this.sprite = scene.add.image(0, 0, 'cast', 'e_ghoul').setVisible(false);
    this.glow = scene.add.image(0, 0, 'glow').setTint(0x7dff6a).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  }

  spawn(def: EnemyDef, x: number, y: number, hpMult = 1, dmgMult = 1): void {
    this.def = def;
    this.alive = true;
    this.x = x; this.y = y;
    this.vx = this.vy = this.kx = this.ky = 0;
    this.maxHp = this.hp = Math.round(def.hp * hpMult);
    this.dmgMult = dmgMult;
    this.attackT = Math.random() * Math.max(400, def.cooldownMs);
    this.windT = 0; this.flashT = 0; this.stunT = 0; this.freezeT = 0;
    this.hooked = false; this.devouring = false; this.edible = false;
    this.hopZ = 0; this.hopVz = 0; this.hopT = Math.random() * 600;
    this.shield = def.shieldHits ?? 0;
    this.fuseT = 0; this.dashT = 0; this.dashHit = false;
    this.phaseT = 2000 + Math.random() * 1500; this.phasing = 0;
    this.tele = null;
    this.isBoss = def.behavior === 'boss';
    this.ai = null;
    this.setFrame(def.frame);
    this.baseScale = 0.5 * def.scale;
    this.sprite.setVisible(true).setAlpha(1).clearTint().setAngle(0);
    this.shadow.setVisible(true).setAlpha(1).setSize(def.radius * 2.4, def.radius * 0.8);
    this.shadow.setOrigin(0.5);
    this.sqx = 0.2; this.sqy = 1.8;
    this.sync();
  }

  setFrame(frame: string): void {
    this.sprite.setFrame(frame);
    const pv = (this.sprite.frame.customData as any)?.pivot;
    if (pv) this.sprite.setOrigin(pv.x, pv.y);
  }

  kill(): void {
    this.alive = false;
    this.sprite.setVisible(false);
    this.shadow.setVisible(false);
    this.glow.setVisible(false);
    this.tele?.cancel();
    this.tele = null;
  }

  get frac(): number { return this.hp / this.maxHp; }
  get damage(): number { return Math.round(this.def.damage * this.dmgMult); }
  get intangible(): boolean { return this.phasing > 0; }

  hit(dmg: number, dirX: number, dirY: number, force: number): void {
    this.hp -= dmg;
    this.flashT = JUICE.flashMs;
    const k = force * (1 - this.def.heavy);
    this.kx += dirX * k;
    this.ky += dirY * k;
    this.sqx = 1.3; this.sqy = 0.74;
    if (this.isBoss) { this.sqx = 1.08; this.sqy = 0.94; }
  }

  sync(): void {
    const s = this.baseScale;
    const d = this.def;
    const walking = d.behavior === 'walker' || d.behavior === 'phaser' || d.behavior === 'dasher';
    const bob = walking && this.windT <= 0 ? Math.abs(Math.sin(this.bobT * 7)) * 4 : 0;
    const lean = walking && this.windT <= 0 ? Math.sin(this.bobT * 7) * 5 : 0;
    const hover = d.hover ? d.hover + Math.sin(this.bobT * 5) * 5 : 0;
    const wind = this.windT > 0 || this.fuseT > 0 ? 1 : 0;
    const jit = this.freezeT > 0 ? (Math.random() - 0.5) * 7 : 0;
    const z = this.hopZ + hover;
    this.sprite.setPosition(this.x + jit, this.y - z - bob);
    let sx = s * this.sqx * (1 + wind * 0.08), sy = s * this.sqy * (1 - wind * 0.06);
    if (this.fuseT > 0) { const pulse = 1 + Math.abs(Math.sin(this.fuseT * 0.025)) * 0.25; sx *= pulse; sy *= pulse; }
    if (this.dashT > 0) { sx *= 1.25; sy *= 0.85; }
    this.sprite.setScale(sx * this.facing, sy);
    this.sprite.setAngle(lean + (this.windT > 0 && !this.isBoss ? -10 * this.facing : 0) + (d.behavior === 'swarm' ? Math.sin(this.bobT * 18) * 10 : 0));
    this.sprite.setDepth(DEPTH.world + this.y);
    this.shadow.setPosition(this.x, this.y + 2).setDepth(DEPTH.world + this.y - 400);
    this.shadow.setScale(1 - Math.min(0.55, z / 140));
    this.sprite.setAlpha(this.phasing > 0 ? 0.18 : 1);
    this.glow.setVisible(this.edible && !this.devouring);
    if (this.edible) {
      const k = 0.5 + Math.sin(this.bobT * 9) * 0.5;
      this.glow.setPosition(this.x, this.y - 6).setScale(this.def.radius / 22, this.def.radius / 44).setAlpha(0.45 + k * 0.35).setDepth(DEPTH.world + this.y - 300);
    }
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    else if (this.fuseT > 0 && Math.sin(this.fuseT * 0.04) > 0) this.sprite.setTintFill(0xff5030);
    else if (this.windT > 0 && !this.isBoss) this.sprite.setTint(0xff9080);
    else if (this.edible) { const k = 0.5 + Math.sin(this.bobT * 9) * 0.5; this.sprite.setTint(Phaser.Display.Color.GetColor(150 + 60 * k, 255, 120 + 60 * k)); }
    else this.sprite.clearTint();
  }
}
