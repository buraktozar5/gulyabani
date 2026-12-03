import Phaser from 'phaser';
import { partImage } from '../art/atlas';
import { WEAPONS, type WeaponInfo } from '../art/weapons';

export const ATLAS = 'cast';

/** All animatable joint values of the Gulyabani skeleton (degrees / art units). */
export interface Pose {
  bodyX: number; bodyY: number; bodyRot: number; bodySX: number; bodySY: number;
  headRot: number; jaw: number;
  shF: number; elF: number; wrF: number;
  shB: number; elB: number;
  legF: number; legN: number; liftF: number; liftN: number;
  tail: number; mane: number;
}

export const REST: Pose = {
  bodyX: 0, bodyY: 0, bodyRot: 0, bodySX: 1, bodySY: 1,
  headRot: 0, jaw: 0,
  shF: -10, elF: -50, wrF: 130,
  shB: 10, elB: -20,
  legF: 0, legN: 0, liftF: 0, liftN: 0,
  tail: 0, mane: 0,
};

/** Key poses for the 3-phase attacks (A = overhead chop, B = rising back-swing) and other actions. */
export const POSES: Record<string, Partial<Pose>> = {
  aWind: { shF: 150, elF: -40, wrF: 120, bodyRot: -8, headRot: -6, bodySX: 0.96, bodySY: 1.04 },
  aStrike: { shF: 300, elF: -10, wrF: 200, bodyRot: 12, headRot: 8, bodySX: 1.08, bodySY: 0.92 },
  bWind: { shF: 70, elF: -30, wrF: 230, bodyRot: 6, headRot: 4, bodySX: 0.97, bodySY: 1.03 },
  bStrike: { shF: -95, elF: -15, wrF: 200, bodyRot: -10, headRot: -8, bodySX: 1.07, bodySY: 0.93 },
  hookWind: { shB: 120, elB: -30, bodyRot: -6 },
  hookThrow: { shB: -95, elB: -5, bodyRot: 8, headRot: 6, shF: 50, elF: -40, wrF: 130 },
  devourOpen: { jaw: 50, headRot: -18, bodyRot: -8, bodySX: 0.95, bodySY: 1.06 },
  devourGulp: { jaw: 0, headRot: 6, bodyRot: 4, bodySX: 1.22, bodySY: 0.84 },
  hurt: { bodyRot: -14, headRot: -10, bodyX: -6 },
};

const BACK_TINT = 0x8a8a8a;

/**
 * Hierarchical sprite rig. Everything is positioned in "art units" (SVG viewBox units),
 * the root container scales it into the world. Facing is a horizontal flip of the root.
 */
export class PlayerRig {
  root: Phaser.GameObjects.Container;
  private flip: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Container;
  head: Phaser.GameObjects.Container;
  jaw: Phaser.GameObjects.Image;
  shoulderF: Phaser.GameObjects.Container;
  elbowF: Phaser.GameObjects.Container;
  weaponC: Phaser.GameObjects.Container;
  weapon: Phaser.GameObjects.Image;
  shoulderB: Phaser.GameObjects.Container;
  elbowB: Phaser.GameObjects.Container;
  handB: Phaser.GameObjects.Image;
  legF: Phaser.GameObjects.Image;
  legN: Phaser.GameObjects.Image;
  tail: Phaser.GameObjects.Image;
  mane: Phaser.GameObjects.Image;
  eyes: Phaser.GameObjects.Image[] = [];
  eyeGlows: Phaser.GameObjects.Image[] = [];
  hornN: Phaser.GameObjects.Image;
  hornF: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  all: Phaser.GameObjects.Image[] = [];
  facing = 1;
  weaponInfo: WeaponInfo = WEAPONS[0];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    const s = scene;
    const P = (px: number, py: number, f: string, tint?: number) => {
      const im = partImage(s, px, py, ATLAS, f);
      if (tint) im.setTint(tint);
      this.all.push(im);
      return im;
    };

    this.root = s.add.container(x, y);
    this.shadow = s.add.ellipse(0, 0, 120, 34, 0x000000, 0.38);
    this.flip = s.add.container(0, 0);
    this.root.add([this.shadow, this.flip]);

    // legs (hip pivots)
    this.legF = P(-14, -50, 'g_leg', BACK_TINT);
    this.legN = P(10, -50, 'g_leg');

    // body (pivot at hip)
    this.body = s.add.container(2, -44);
    this.tail = P(-40, -14, 'g_tail');

    this.shoulderB = s.add.container(-6, -74);
    const uaB = P(0, 0, 'g_uarm', BACK_TINT);
    this.elbowB = s.add.container(0, 40);
    const faB = P(0, 0, 'g_farm', BACK_TINT);
    this.handB = P(2, 48, 'g_fist', BACK_TINT);
    this.elbowB.add([faB, this.handB]);
    this.shoulderB.add([uaB, this.elbowB]);

    const torso = P(0, 0, 'g_torso');
    this.mane = P(-12, -60, 'g_mane');

    // head container (pivot at neck)
    this.head = s.add.container(32, -66);
    this.hornF = P(30, -42, 'g_horn', 0x9a9080);
    const mouth = P(26, -6, 'g_mouth');
    const headImg = P(0, 0, 'g_head');
    this.jaw = P(20, -6, 'g_jaw');
    this.hornN = P(0, -44, 'g_horn');
    const eyeN = P(34, -27, 'g_eye');
    const eyeF = P(50, -28, 'g_eye');
    eyeF.setScale(eyeF.scaleX * 0.75);
    this.eyes = [eyeN, eyeF];
    for (const e of this.eyes) {
      const g = s.add.image(e.x, e.y, 'glow').setTint(0x7dff6a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.75).setScale(0.32);
      this.eyeGlows.push(g);
    }
    this.head.add([this.hornF, mouth, headImg, this.jaw, this.hornN, ...this.eyes, ...this.eyeGlows]);

    // front arm: shoulder -> elbow -> hand (weapon sits under the fist)
    this.shoulderF = s.add.container(28, -62);
    const uaF = P(0, 0, 'g_uarm');
    this.elbowF = s.add.container(0, 40);
    const faF = P(0, 0, 'g_farm');
    this.weaponC = s.add.container(2, 48);
    this.weapon = P(0, 0, WEAPONS[0].frame);
    const fist = P(0, 0, 'g_fist');
    this.weaponC.add([this.weapon, fist]);
    this.elbowF.add([faF, this.weaponC]);
    this.shoulderF.add([uaF, this.elbowF]);

    this.body.add([this.tail, this.shoulderB, torso, this.mane, this.head, this.shoulderF]);
    this.flip.add([this.legF, this.legN, this.body]);
    this.setWeapon(WEAPONS[0]);
    this.apply(REST);
  }

  setWeapon(w: WeaponInfo): void {
    this.weaponInfo = w;
    this.weapon.setFrame(w.frame);
    const pv = (this.weapon.frame.customData as any)?.pivot;
    if (pv) this.weapon.setOrigin(pv.x, pv.y);
    this.weapon.setScale(0.5 * 1.45 * w.scale);
  }

  setFacing(dir: number): void {
    this.facing = dir < 0 ? -1 : 1;
    this.flip.scaleX = this.facing;
  }

  /** Grow the monster: overall size, horn length, eye intensity. */
  setGrowth(level: number): void {
    const g = Math.min(1 + (level - 1) * 0.035, 1.55);
    this.root.setScale(0.82 * g);
    const h = Math.min(0.62 + (level - 1) * 0.045, 1.05);
    this.hornN.setScale(0.5 * h);
    this.hornF.setScale(0.5 * h * 0.85);
    const e = Math.min(0.3 + level * 0.02, 0.6);
    this.eyeGlows.forEach((gl) => gl.setScale(e));
  }

  apply(p: Pose): void {
    this.body.setPosition(2 + p.bodyX, -44 + p.bodyY);
    this.body.setRotation(Phaser.Math.DegToRad(p.bodyRot));
    this.body.setScale(p.bodySX, p.bodySY);
    this.head.setRotation(Phaser.Math.DegToRad(p.headRot));
    this.jaw.setRotation(Phaser.Math.DegToRad(p.jaw));
    this.shoulderF.setRotation(Phaser.Math.DegToRad(p.shF));
    this.elbowF.setRotation(Phaser.Math.DegToRad(p.elF));
    this.weaponC.setRotation(Phaser.Math.DegToRad(p.wrF));
    this.shoulderB.setRotation(Phaser.Math.DegToRad(p.shB));
    this.elbowB.setRotation(Phaser.Math.DegToRad(p.elB));
    this.legF.setRotation(Phaser.Math.DegToRad(p.legF));
    this.legN.setRotation(Phaser.Math.DegToRad(p.legN));
    this.legF.y = -50 - p.liftF;
    this.legN.y = -50 - p.liftN;
    this.tail.setRotation(Phaser.Math.DegToRad(p.tail));
    this.mane.setRotation(Phaser.Math.DegToRad(p.mane));
  }

  /** World position of the back hand (chain origin) and the weapon tip. */
  backHandWorld(out = new Phaser.Math.Vector2()): Phaser.Math.Vector2 {
    const m = this.handB.getWorldTransformMatrix();
    return out.set(m.tx, m.ty);
  }

  mouthWorld(out = new Phaser.Math.Vector2()): Phaser.Math.Vector2 {
    const m = this.jaw.getWorldTransformMatrix();
    return out.set(m.tx, m.ty);
  }

  setTintFill(color: number | null): void {
    for (const im of this.all) {
      if (color === null) {
        im.clearTint();
      } else im.setTintFill(color);
    }
    if (color === null) {
      this.legF.setTint(BACK_TINT);
      this.shoulderB.each((c: any) => c.setTint?.(BACK_TINT));
      this.elbowB.each((c: any) => c.setTint?.(BACK_TINT));
      this.hornF.setTint(0x9a9080);
    }
  }

  destroy(): void { this.root.destroy(); }
}

export function lerpPose(a: Pose, b: Partial<Pose>, t: number, out: Pose): Pose {
  for (const k in a) {
    const key = k as keyof Pose;
    const bv = b[key];
    out[key] = bv === undefined ? a[key] : a[key] + (bv - a[key]) * t;
  }
  return out;
}
