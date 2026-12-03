import Phaser from 'phaser';
import { FONT_UI } from '../config/game';
import { JUICE } from '../config/juice';
import { Save } from '../core/save';
import { formatNum } from '../core/bus';

export const DEPTH = { ground: -1000, decal: -900, world: 0, darkness: 90000, light: 90001, fx: 90002, text: 90010 };

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter;

/** Particle emitters, swoosh trails, decals, damage numbers, hit-stop and screen shake. */
export class Fx {
  sparks: Emitter;
  dust: Emitter;
  goo: Emitter;
  gooBig: Emitter;
  embers: Emitter;
  souls: Emitter;
  violet: Emitter;
  glints: Emitter;
  burst: Emitter;
  private swooshes: Phaser.GameObjects.Image[] = [];
  private swooshGlows: Phaser.GameObjects.Image[] = [];
  private stars: Phaser.GameObjects.Image[] = [];
  private splats: Phaser.GameObjects.Image[] = [];
  private texts: Phaser.GameObjects.Text[] = [];
  hitStopMs = 0;

  constructor(private scene: Phaser.Scene) {
    const s = scene;
    const mk = (key: string, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, depth = DEPTH.fx) => {
      const e = s.add.particles(0, 0, key, { emitting: false, ...cfg });
      e.setDepth(depth);
      return e;
    };
    this.sparks = mk('spark', {
      speed: { min: 260, max: 620 }, lifespan: { min: 160, max: 320 }, scale: { start: 0.55, end: 0 },
      tint: [0xffffff, 0xfff0a0, 0xffd060], blendMode: 'ADD', gravityY: 300,
    });
    this.dust = mk('fog', {
      speed: { min: 20, max: 70 }, angle: { min: 180, max: 360 }, lifespan: { min: 350, max: 600 },
      scale: { start: 0.12, end: 0.3 }, alpha: { start: 0.5, end: 0 }, tint: 0x6a5a40,
    }, DEPTH.world - 1);
    this.goo = mk('cast', {
      frame: 'fx_chunk', speed: { min: 180, max: 520 }, lifespan: { min: 380, max: 700 },
      scale: { start: 0.55, end: 0.15 }, rotate: { min: 0, max: 360 }, gravityY: 900, tint: [0x7dff6a, 0x4ad83a, 0xb6ff8a],
    });
    this.gooBig = mk('spark', {
      speed: { min: 60, max: 260 }, lifespan: { min: 400, max: 800 }, scale: { start: 1.4, end: 0 },
      alpha: { start: 0.9, end: 0 }, tint: [0x7dff6a, 0x3dff9a], blendMode: 'ADD',
    });
    this.embers = mk('spark', {
      speedY: { min: -120, max: -40 }, speedX: { min: -40, max: 40 }, lifespan: { min: 300, max: 600 },
      scale: { start: 0.4, end: 0 }, tint: [0xffb040, 0xff6a1a, 0xffe080], blendMode: 'ADD',
    });
    this.souls = mk('spark', {
      speedY: { min: -90, max: -30 }, speedX: { min: -30, max: 30 }, lifespan: { min: 400, max: 800 },
      scale: { start: 0.5, end: 0 }, tint: [0x6affd8, 0xd8fff4], blendMode: 'ADD',
    });
    this.violet = mk('spark', {
      speedY: { min: -60, max: -20 }, speedX: { min: -30, max: 30 }, lifespan: { min: 300, max: 600 },
      scale: { start: 0.45, end: 0 }, tint: [0xb05cff, 0xe8c8ff], blendMode: 'ADD',
    });
    this.glints = mk('spark', {
      speed: { min: 40, max: 160 }, lifespan: { min: 250, max: 450 }, scale: { start: 0.45, end: 0 },
      tint: [0xffe680, 0xffffff], blendMode: 'ADD',
    });
    this.burst = mk('spark', {
      speed: { min: 300, max: 800 }, lifespan: { min: 300, max: 700 }, scale: { start: 0.9, end: 0 },
      tint: [0x7dff6a, 0xd8ffb0, 0xffffff], blendMode: 'ADD',
    });
  }

  // ------------------------------------------------------------- feel primitives
  hitStop(ms: number): void { this.hitStopMs = Math.max(this.hitStopMs, ms); }

  shake(kind: keyof typeof JUICE.shake): void {
    if (!Save.data.settings.screenShake) return;
    const [d, i] = JUICE.shake[kind];
    this.scene.cameras.main.shake(d, i, true);
  }

  // ------------------------------------------------------------- swoosh trail
  swoosh(x: number, y: number, angle: number, radius: number, tint: number, alpha: number, mirrored: boolean, glow?: number): void {
    let i = this.swooshes.findIndex((s) => !s.visible);
    if (i < 0) {
      this.swooshes.push(this.scene.add.image(0, 0, 'swoosh').setDepth(DEPTH.fx - 1));
      this.swooshGlows.push(this.scene.add.image(0, 0, 'swoosh').setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fx - 1));
      i = this.swooshes.length - 1;
    }
    const sw = this.swooshes[i], gl = this.swooshGlows[i];
    const scale = (radius * 2) / 256 * 1.08;
    const dir = mirrored ? -1 : 1;
    const ys = 0.78; // flatten for the 3/4 top-down view
    for (const im of [sw, gl]) {
      im.setVisible(true).setPosition(x, y).setScale(scale * 0.8, scale * 0.8 * dir * ys);
      im.rotation = angle - dir * 0.9;
      this.scene.tweens.killTweensOf(im);
    }
    sw.setTint(tint).setAlpha(alpha * 0.9);
    gl.setTint(glow ?? tint).setAlpha(glow !== undefined ? 1 : 0.55).setScale(sw.scaleX * 1.06, sw.scaleY * 1.06);
    this.scene.tweens.add({
      targets: [sw, gl], rotation: angle + dir * 0.25, scaleX: scale, scaleY: scale * dir * ys, duration: 95, ease: 'Cubic.out',
      onComplete: () => this.scene.tweens.add({ targets: [sw, gl], alpha: 0, duration: 150, onComplete: () => { sw.setVisible(false); gl.setVisible(false); } }),
    });
    if (glow !== undefined) this.glowFlash(x + Math.cos(angle) * radius * 0.7, y + Math.sin(angle) * radius * 0.7, glow, 1.6);
  }

  glowFlash(x: number, y: number, tint: number, scale: number, ms = 220): void {
    const g = this.scene.add.image(x, y, 'glow').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.light).setScale(scale).setAlpha(0.8);
    this.scene.tweens.add({ targets: g, alpha: 0, scale: scale * 1.6, duration: ms, onComplete: () => g.destroy() });
  }

  hitStar(x: number, y: number, crit: boolean): void {
    let st = this.stars.find((s) => !s.visible);
    if (!st) {
      st = this.scene.add.image(0, 0, 'hitstar').setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fx);
      this.stars.push(st);
    }
    const s = crit ? 1.2 : 0.75;
    st.setVisible(true).setPosition(x, y).setScale(s * 0.4).setAlpha(1).setRotation(Math.random() * Math.PI).setTint(crit ? 0xfff080 : 0xffffff);
    this.scene.tweens.add({ targets: st, scale: s, alpha: 0, duration: crit ? 200 : 140, ease: 'Quad.out', onComplete: () => st!.setVisible(false) });
    this.sparks.explode(crit ? 14 : 7, x, y);
  }

  splat(x: number, y: number, tint: number, size = 1): void {
    let sp = this.splats.find((s) => !s.visible);
    if (!sp) {
      if (this.splats.length > 40) sp = this.splats.shift()!;
      else sp = this.scene.add.image(0, 0, 'cast', 'fx_splat').setDepth(DEPTH.decal);
      this.splats.push(sp);
    }
    this.scene.tweens.killTweensOf(sp);
    sp.setVisible(true).setPosition(x, y).setTint(tint).setAlpha(0.75).setRotation((Math.random() - 0.5) * 0.6)
      .setScale(0.1, 0.06);
    const sx = (0.45 + Math.random() * 0.25) * size;
    this.scene.tweens.add({ targets: sp, scaleX: sx, scaleY: sx * 0.62, duration: 160, ease: 'Back.out(2)' });
    this.scene.tweens.add({ targets: sp, alpha: 0, delay: 7000, duration: 2500, onComplete: () => sp!.setVisible(false) });
  }

  // ------------------------------------------------------------- damage numbers
  number(x: number, y: number, value: number | string, kind: 'normal' | 'crit' | 'devour' | 'heal' | 'player' | 'xp'): void {
    let t = this.texts.find((s) => !s.visible);
    if (!t) {
      t = this.scene.add.text(0, 0, '', { fontFamily: FONT_UI, fontSize: '34px', color: '#fff', stroke: '#140d09', strokeThickness: 7 })
        .setOrigin(0.5).setDepth(DEPTH.text);
      this.texts.push(t);
    }
    const str = typeof value === 'number' ? formatNum(value) : value;
    const style = {
      normal: { c: '#ffffff', s: 34 }, crit: { c: '#ffd23a', s: 50 }, devour: { c: '#9dff6a', s: 58 },
      heal: { c: '#7dff8a', s: 34 }, player: { c: '#ff5a4a', s: 38 }, xp: { c: '#c8ffb0', s: 28 },
    }[kind];
    this.scene.tweens.killTweensOf(t);
    t.setVisible(true).setText(kind === 'crit' ? str + '!' : str).setColor(style.c).setFontSize(style.s)
      .setPosition(x + (Math.random() - 0.5) * 30, y).setAlpha(1).setScale(0.2).setAngle((Math.random() - 0.5) * 12);
    const rise = JUICE.damageNumbers.riseY * (kind === 'devour' ? 1.3 : 1);
    this.scene.tweens.add({ targets: t, scale: kind === 'crit' || kind === 'devour' ? 1.25 : 1.05, duration: 110, ease: 'Back.out(3)' });
    this.scene.tweens.add({ targets: t, y: y - rise, duration: JUICE.damageNumbers.lifeMs, ease: 'Cubic.out' });
    this.scene.tweens.add({
      targets: t, alpha: 0, scale: 0.7, delay: JUICE.damageNumbers.lifeMs * 0.6, duration: JUICE.damageNumbers.lifeMs * 0.4,
      onComplete: () => t!.setVisible(false),
    });
  }

  /** Column of light + rising sparkles around the player on level-up. */
  lightPillar(x: number, y: number): void {
    const col = this.scene.add.image(x, y - 200, 'glow').setTint(0x9dff6a).setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.light).setScale(0.5, 0.1).setAlpha(0.95);
    this.scene.tweens.add({ targets: col, scaleX: 1.6, scaleY: 7, duration: 220, ease: 'Cubic.out' });
    this.scene.tweens.add({ targets: col, alpha: 0, scaleX: 0.4, delay: 450, duration: 450, onComplete: () => col.destroy() });
    const ring = this.scene.add.image(x, y, 'glow').setTint(0xd8ffb0).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.light).setScale(0.5, 0.2);
    this.scene.tweens.add({ targets: ring, scaleX: 6, scaleY: 2.2, alpha: 0, duration: 600, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    this.burst.explode(40, x, y - 60);
  }
}
