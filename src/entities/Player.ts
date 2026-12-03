import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { Pad } from '../core/bus';
import { baseStats, type Stats } from '../config/cards';
import { PlayerRig, REST, POSES, lerpPose, type Pose } from './PlayerRig';

type Ease = (t: number) => number;
const E = Phaser.Math.Easing;

interface Seg { to: Partial<Pose> | 'base'; dur: number; ease: Ease }
interface Action {
  kind: 'attack' | 'hook' | 'devour' | 'hurt' | 'death';
  t: number;
  segs: Seg[];
  total: number;
  /** callbacks fired once when t passes the given time (ms) */
  events: { at: number; fn: () => void; done?: boolean }[];
  moveMul: number;
}

/**
 * Player logic + procedural animation layer. The rig is driven every frame by:
 *   base locomotion pose (idle breathing / walk cycle)  +  action timeline (attack, hook, devour…)
 */
export class Player {
  rig: PlayerRig;
  x: number; y: number;
  vx = 0; vy = 0;
  maxHp: number = BALANCE.player.baseHp;
  hp: number = BALANCE.player.baseHp;
  damage: number = BALANCE.player.baseDamage;
  level = 1;
  xp = 0;
  attackCd = 0;
  combo = 0;
  iFrames = 0;
  dead = false;
  action: Action | null = null;
  aimAngle = 0;
  stats: Stats = baseStats();
  taken: Record<string, number> = {};
  /** local hit-stop: the action timeline (weapon swing) pauses, movement keeps going */
  swingPause = 0;
  private t = 0;
  private walkPhase = 0;
  private walkAmt = 0;
  private lastStepSign = 1;
  private blinkT = 2;
  private pose: Pose = { ...REST };
  private tmp: Pose = { ...REST };
  onStep?: (x: number, y: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.x = x; this.y = y;
    this.rig = new PlayerRig(scene, x, y);
    this.rig.setGrowth(1);
  }

  get busy(): boolean { return !!this.action && this.action.kind !== 'hurt'; }

  // ---------------------------------------------------------------- actions
  play(kind: Action['kind'], segs: Seg[], events: Action['events'] = [], moveMul = 0.6): void {
    this.action = { kind, t: 0, segs, total: segs.reduce((a, s) => a + s.dur, 0), events, moveMul };
  }

  startAttack(angle: number, onStrike: () => void): void {
    this.aimAngle = angle;
    const a = this.combo % 2 === 0;
    this.combo++;
    this.setFacing(Math.cos(angle));
    const wind = POSES[a ? 'aWind' : 'bWind'];
    const strike = POSES[a ? 'aStrike' : 'bStrike'];
    this.play('attack', [
      { to: wind, dur: 115, ease: E.Quadratic.Out },
      { to: strike, dur: 65, ease: E.Expo.In },
      { to: strike, dur: 60, ease: E.Linear },
      { to: 'base', dur: 190, ease: E.Cubic.InOut },
    ], [{ at: 115, fn: onStrike }], 1); // no slowdown while swinging (felt like a hitch)
  }

  startHook(angle: number, onThrow: () => void): void {
    this.setFacing(Math.cos(angle));
    this.play('hook', [
      { to: POSES.hookWind, dur: 90, ease: E.Quadratic.Out },
      { to: POSES.hookThrow, dur: 70, ease: E.Expo.Out },
      { to: POSES.hookThrow, dur: 160, ease: E.Linear },
      { to: 'base', dur: 180, ease: E.Cubic.InOut },
    ], [{ at: 120, fn: onThrow }], 1);
  }

  startDevour(onGulp: () => void, onBurp: () => void): void {
    this.play('devour', [
      { to: POSES.devourOpen, dur: 130, ease: E.Back.Out },
      { to: POSES.devourOpen, dur: 170, ease: E.Linear },
      { to: POSES.devourGulp, dur: 70, ease: E.Expo.In },
      { to: POSES.devourGulp, dur: 150, ease: E.Linear },
      { to: { ...POSES.devourOpen, jaw: 22, headRot: 14, bodySX: 0.94, bodySY: 1.08 }, dur: 90, ease: E.Quadratic.Out },
      { to: 'base', dur: 260, ease: E.Elastic.Out },
    ], [{ at: 300, fn: onGulp }, { at: 560, fn: onBurp }], 0.35);
  }

  startHurt(): void {
    if (this.action && this.action.kind !== 'hurt') return; // don't cancel attacks, flash is enough
    this.play('hurt', [
      { to: POSES.hurt, dur: 60, ease: E.Quadratic.Out },
      { to: 'base', dur: 220, ease: E.Back.Out },
    ], [], 1);
  }

  startDeath(onDone: () => void): void {
    this.dead = true;
    this.play('death', [
      { to: { bodyY: 18, bodyRot: 10, headRot: 20, legF: -70, legN: -60, liftF: -6, liftN: -6, shF: 20, shB: 30, jaw: 20 }, dur: 380, ease: E.Bounce.Out },
      { to: { bodyY: 18, bodyRot: 10, headRot: 20, legF: -70, legN: -60, liftF: -6, liftN: -6, shF: 20, shB: 30, jaw: 20 }, dur: 250, ease: E.Linear },
      { to: { bodyY: 36, bodyRot: 82, headRot: 30, legF: -80, legN: -70, liftF: -8, liftN: -8, shF: 120, shB: 140, jaw: 30, bodySX: 1.05, bodySY: 0.9 }, dur: 420, ease: E.Bounce.Out },
      { to: { bodyY: 36, bodyRot: 82, headRot: 30, legF: -80, legN: -70, liftF: -8, liftN: -8, shF: 120, shB: 140, jaw: 30, bodySX: 1.05, bodySY: 0.9 }, dur: 9999, ease: E.Linear },
    ], [{ at: 1250, fn: onDone }], 0);
  }

  /** Rewarded-ad revive: stand back up with a share of max HP and long invulnerability. */
  revive(hpFrac: number): void {
    this.dead = false;
    this.action = null;
    this.hp = Math.round(this.maxHp * hpFrac);
    this.iFrames = 2500;
    this.vx = this.vy = 0;
  }

  setFacing(dx: number): void {
    if (Math.abs(dx) > 0.05) this.rig.setFacing(dx);
  }

  // ---------------------------------------------------------------- per frame
  update(dt: number, bounds: Phaser.Geom.Rectangle): void {
    const ms = dt * 1000;
    this.t += dt;
    this.attackCd -= ms;
    this.iFrames -= ms;

    // movement with acceleration smoothing
    const mul = this.action ? this.action.moveMul : 1;
    const sp = BALANCE.player.moveSpeed * this.stats.speedMul * mul * (this.dead ? 0 : 1);
    const tx = Pad.x * sp, ty = Pad.y * sp;
    const k = 1 - Math.exp(-BALANCE.player.accel * dt);
    this.vx += (tx - this.vx) * k;
    this.vy += (ty - this.vy) * k;
    this.x = Phaser.Math.Clamp(this.x + this.vx * dt, bounds.left, bounds.right);
    this.y = Phaser.Math.Clamp(this.y + this.vy * dt, bounds.top, bounds.bottom);
    if (!this.action || this.action.kind === 'hurt') this.setFacing(this.vx / 60);

    const speed = Math.hypot(this.vx, this.vy);
    const targetWalk = Math.min(1, speed / (BALANCE.player.moveSpeed * 0.6));
    this.walkAmt += (targetWalk - this.walkAmt) * (1 - Math.exp(-10 * dt));
    this.walkPhase += dt * (6 + speed * 0.022);

    this.animate(dt);
    this.rig.root.setPosition(this.x, this.y);
    this.rig.root.setDepth(this.y);
  }

  private animate(dt: number): void {
    const p = this.pose;
    Object.assign(p, REST);
    const t = this.t, w = this.walkAmt, ph = this.walkPhase;
    const s = Math.sin(ph), c = Math.cos(ph);

    // idle breathing (body inflates and settles)
    const br = Math.sin(t * 2.3);
    p.bodySY = 1 + br * 0.028 * (1 - w * 0.6);
    p.bodySX = 1 - br * 0.016 * (1 - w * 0.6);
    p.headRot = Math.sin(t * 2.3 + 0.6) * 2.5;
    p.tail = Math.sin(t * 2.1) * 9 + s * 12 * w;
    p.shB = REST.shB + br * 3;
    p.shF = REST.shF + br * 2;

    // heavy walk: bob, squash on each footfall, legs swing, arms counter-swing
    const footfall = Math.abs(c);
    p.bodyY = -Math.abs(s) * 7 * w;
    p.bodySY *= 1 - footfall * 0.06 * w + Math.abs(s) * 0.03 * w;
    p.bodySX *= 1 + footfall * 0.05 * w;
    p.bodyRot = 5 * w + Math.sin(ph * 2) * 1.5 * w;
    p.legN = s * 32 * w;
    p.legF = -s * 32 * w;
    p.liftN = Math.max(0, -c) * 9 * w;
    p.liftF = Math.max(0, c) * 9 * w;
    p.shB += -s * 30 * w;
    p.shF += s * 10 * w;
    p.headRot += -Math.abs(s) * 3 * w;

    // footstep event (sign change of sin)
    const sign = s >= 0 ? 1 : -1;
    if (sign !== this.lastStepSign && w > 0.35) {
      this.onStep?.(this.x + (sign > 0 ? 14 : -10) * this.rig.facing, this.y + 2);
    }
    this.lastStepSign = sign;

    // action overlay
    const a = this.action;
    if (a) {
      if (this.swingPause > 0) this.swingPause -= dt * 1000;
      else a.t += dt * 1000;
      for (const ev of a.events) if (!ev.done && a.t >= ev.at) { ev.done = true; ev.fn(); }
      if (a.t >= a.total && a.kind !== 'death') {
        this.action = null;
      } else {
        // walk segments
        let acc = 0;
        let from: Pose = { ...p };
        const base = { ...p };
        for (const sg of a.segs) {
          const to: Pose = sg.to === 'base' ? base : lerpPose(from, sg.to, 1, { ...from });
          if (a.t <= acc + sg.dur) {
            const k = sg.ease(Phaser.Math.Clamp((a.t - acc) / sg.dur, 0, 1));
            lerpPose(from, to, k, this.tmp);
            Object.assign(p, this.tmp);
            // keep legs walking during upper-body actions
            if (a.kind !== 'death') { p.legN = base.legN; p.legF = base.legF; p.liftN = base.liftN; p.liftF = base.liftF; }
            break;
          }
          acc += sg.dur;
          from = to;
        }
      }
    }

    // secondary motion: mane lags behind body rotation
    p.mane = -p.bodyRot * 0.5 + Math.sin(t * 1.7) * 3 - Math.abs(s) * 4 * w;

    // blink
    this.blinkT -= dt;
    const blink = this.blinkT < 0.09 && this.blinkT > 0;
    if (this.blinkT <= 0) this.blinkT = 2 + Math.random() * 3.5;
    for (const e of this.rig.eyes) e.scaleY = (blink ? 0.08 : 1) * Math.abs(e.scaleX);

    this.rig.apply(p);
  }
}
