import Phaser from 'phaser';
import { BALANCE, xpForLevel, type EnemyDef } from '../config/balance';
import { JUICE } from '../config/juice';
import { Bus, Pad } from '../core/bus';
import { haptic } from '../core/haptics';
import { Sfx } from '../core/sfx';
import { Save } from '../core/save';
import { t } from '../core/i18n';
import { mulberry32 } from '../core/rng';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Fx, DEPTH } from '../systems/Fx';
import { Hook } from '../systems/Hook';
import { Pickups } from '../systems/Pickups';
import { WEAPONS } from '../art/weapons';
import { ART_RES } from '../art/atlas';
import { rollCards, type CardDef } from '../config/cards';

export interface HudState {
  hp: number; maxHp: number; xp: number; need: number; level: number; hookCd: number; hookMax: number; gold: number;
}

export class GameScene extends Phaser.Scene {
  player!: Player;
  fx!: Fx;
  hook!: Hook;
  hook2!: Hook;
  private pendingLevels = 0;
  private goldFrac = 0;
  pickups!: Pickups;
  enemies: Enemy[] = [];
  bounds!: Phaser.Geom.Rectangle;
  private camTarget = { x: 0, y: 0 };
  private look = { x: 0, y: 0 };
  private darkness!: Phaser.GameObjects.Image;
  private groundLight!: Phaser.GameObjects.Image;
  private fogs: Phaser.GameObjects.Image[] = [];
  private fireflies!: Phaser.GameObjects.Particles.ParticleEmitter;
  private spawnT = 0;
  private gold = 0;
  private kills = 0;
  private runTime = 0;
  private hud: HudState = { hp: 0, maxHp: 0, xp: 0, need: 0, level: 1, hookCd: 0, hookMax: 1, gold: 0 };
  private weaponIdx = 0;
  private weaponFxT = 0;
  private weaponGlow!: Phaser.GameObjects.Image;
  private v2 = new Phaser.Math.Vector2();

  constructor() { super('Game'); }

  create(): void {
    const W = BALANCE.world.arenaW, H = BALANCE.world.arenaH;
    this.bounds = new Phaser.Geom.Rectangle(120, 160, W - 240, H - 320);
    this.enemies = [];
    this.gold = 0; this.kills = 0; this.runTime = 0; this.spawnT = 0;
    this.tweens.timeScale = 1;

    this.buildWorld(W, H);

    this.fx = new Fx(this);
    this.player = new Player(this, W / 2, H / 2);
    this.player.onStep = (x, y) => { this.fx.dust.explode(3, x, y); };
    this.weaponGlow = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.7, 1.6).setAlpha(0.55).setVisible(false);
    this.player.rig.weaponC.addAt(this.weaponGlow, 0);
    this.weaponGlow.setPosition(0, -60);
    this.weaponIdx = 0;
    this.applyWeapon();

    for (let i = 0; i < BALANCE.world.maxEnemies; i++) this.enemies.push(new Enemy(this));
    this.hook = new Hook(this);
    this.hook2 = new Hook(this);
    for (const h of [this.hook, this.hook2]) {
      h.onCatch = (e) => this.onHookCatch(e);
      h.onArrive = (e) => this.onHookArrive(e);
    }
    this.pendingLevels = 0;
    this.goldFrac = 0;
    this.pickups = new Pickups(this);
    this.pickups.onCollect = (k, v, x, y) => this.onCollect(k, v, x, y);

    // camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H);
    this.camTarget.x = this.player.x; this.camTarget.y = this.player.y - 60;
    cam.startFollow(this.camTarget, false, JUICE.camera.lerp, JUICE.camera.lerp);
    cam.fadeIn(350, 0, 0, 0);

    // darkness / light around the monster
    this.darkness = this.add.image(0, 0, 'darkness').setDepth(DEPTH.darkness).setScale(5.2);
    this.groundLight = this.add.image(0, 0, 'glow').setTint(0xb8ffc8).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.decal + 1).setScale(5, 3).setAlpha(0.13);

    this.scene.launch('UI');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene.stop('UI');
      Bus.removeAllListeners('ui-hook');
      Bus.removeAllListeners('ui-weapon');
    });
    Bus.on('ui-weapon', () => { this.weaponIdx = (this.weaponIdx + 1) % WEAPONS.length; this.applyWeapon(); });

    // initial monsters so there is something to hit right away
    for (let i = 0; i < 4; i++) this.spawnGroup(true);
  }

  // ------------------------------------------------------------------ world
  private buildWorld(W: number, H: number): void {
    this.add.tileSprite(0, 0, W, H, 'ground_swamp').setOrigin(0).setDepth(DEPTH.ground);
    const r = mulberry32(42);
    const glowShroom = (x: number, y: number) => {
      const g = this.add.image(x, y - 14, 'glow').setTint(0x5affa0).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.light).setScale(1.3).setAlpha(0.35);
      this.tweens.add({ targets: g, alpha: 0.15, scale: 1.1, duration: 1200 + r() * 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    };
    const place = (frame: string, x: number, y: number, s: number) => {
      const im = this.add.image(x, y, 'cast', frame);
      const pv = (im.frame.customData as any)?.pivot;
      if (pv) im.setOrigin(pv.x, pv.y);
      im.setScale((s / ART_RES) * (r() < 0.5 ? -1 : 1), s / ART_RES).setDepth(frame === 'd_lily' ? DEPTH.decal : y);
      if (frame === 'd_shroom') glowShroom(x, y);
      return im;
    };
    const table: [string, number, number][] = [['d_reeds', 6, 1], ['d_rock', 2, 1], ['d_shroom', 2, 0.9], ['d_skull', 1.5, 0.9], ['d_stump', 1, 1], ['d_lily', 2, 1]];
    const total = table.reduce((a, b) => a + b[1], 0);
    for (let i = 0; i < 170; i++) {
      let pick = r() * total, k = 0;
      while (pick > table[k][1]) { pick -= table[k][1]; k++; }
      const x = 60 + r() * (W - 120), y = 60 + r() * (H - 120);
      if (Math.abs(x - W / 2) < 160 && Math.abs(y - H / 2) < 160) continue;
      place(table[k][0], x, y, table[k][2] * (0.8 + r() * 0.5));
    }
    // dense border so the arena edge reads as a wall of dead trees and reeds
    for (let x = 0; x < W; x += 70) {
      place(r() < 0.4 ? 'd_stump' : 'd_reeds', x + r() * 30, 90 + r() * 50, 1.2 + r() * 0.5);
      place(r() < 0.4 ? 'd_stump' : 'd_reeds', x + r() * 30, H - 40 - r() * 50, 1.2 + r() * 0.5);
    }
    for (let y = 0; y < H; y += 70) {
      place(r() < 0.4 ? 'd_stump' : 'd_reeds', 40 + r() * 50, y + r() * 30, 1.2 + r() * 0.5);
      place(r() < 0.4 ? 'd_stump' : 'd_reeds', W - 40 - r() * 50, y + r() * 30, 1.2 + r() * 0.5);
    }
    // drifting ground fog
    for (let i = 0; i < 7; i++) {
      const f = this.add.image(W / 2 + (r() - 0.5) * 900, H / 2 + (r() - 0.5) * 1600, 'fog')
        .setScale(4 + r() * 3, 1.6 + r()).setAlpha(0.13).setBlendMode(Phaser.BlendModes.SCREEN).setDepth(DEPTH.darkness - 1);
      f.setData('vx', 10 + r() * 20);
      this.fogs.push(f);
    }
    this.fireflies = this.add.particles(0, 0, 'spark', {
      x: { min: -420, max: 420 }, y: { min: -800, max: 800 }, lifespan: { min: 2500, max: 5000 }, frequency: 140,
      speedX: { min: -25, max: 25 }, speedY: { min: -25, max: 10 }, scale: { start: 0.45, end: 0.1 },
      alpha: { values: [0, 1, 0.5, 1, 0] }, tint: [0xb6ff6a, 0x7dff6a, 0xe4ff9a], blendMode: 'ADD',
    }).setDepth(DEPTH.light);
  }

  private applyWeapon(): void {
    const w = WEAPONS[this.weaponIdx];
    this.player.rig.setWeapon(w);
    this.weaponGlow.setVisible(!!w.glow);
    if (w.glow) this.weaponGlow.setTint(w.glow);
    Bus.emit('weapon', w);
  }

  // ------------------------------------------------------------------ spawning
  private spawnGroup(near = false): void {
    const alive = this.enemies.filter((e) => e.alive).length;
    if (alive >= BALANCE.world.testMaxAlive) return;
    const defs = BALANCE.enemies;
    const useSlime = Math.random() < 0.55;
    const def: EnemyDef = useSlime ? defs.slime : defs.ghoul;
    const ramp = Math.floor(this.runTime / 45);
    const n = (useSlime ? 4 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 2)) + ramp;
    const a = Math.random() * Math.PI * 2;
    const dist = near ? 380 + Math.random() * 300 : 760 + Math.random() * 200;
    const cx = Phaser.Math.Clamp(this.player.x + Math.cos(a) * dist, this.bounds.left, this.bounds.right);
    const cy = Phaser.Math.Clamp(this.player.y + Math.sin(a) * dist, this.bounds.top, this.bounds.bottom);
    for (let i = 0; i < n; i++) {
      const e = this.enemies.find((q) => !q.alive);
      if (!e) return;
      e.spawn(def, cx + (Math.random() - 0.5) * 120, cy + (Math.random() - 0.5) * 120, 1 + this.runTime / 100);
    }
  }

  // ------------------------------------------------------------------ main loop
  update(_time: number, delta: number): void {
    // HIT-STOP: freeze the world for a few frames on impact
    if (this.fx.hitStopMs > 0) {
      this.fx.hitStopMs -= delta;
      this.tweens.timeScale = 0.02;
      return;
    }
    this.tweens.timeScale = 1;
    if (this.player.stats.regen > 0 && !this.player.dead) this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.stats.regen * Math.min(delta, 50) / 1000);
    const dt = Math.min(delta, 50) / 1000;
    const ms = dt * 1000;
    this.runTime += dt;
    const p = this.player;

    if (Pad.hookPressed) { Pad.hookPressed = false; this.tryHook(); }

    p.update(dt, this.bounds);
    if (!p.dead) this.autoAttack();
    this.updateEnemies(dt, ms);
    const hp = this.handPos();
    this.hook.update(dt, hp[0], hp[1]);
    this.hook2.update(dt, hp[0], hp[1]);
    this.pickups.update(dt, p.x, p.y);

    this.spawnT -= ms;
    if (this.spawnT <= 0 && !p.dead) { this.spawnT = BALANCE.world.testSpawnEveryMs; this.spawnGroup(); }

    // weapon particles (embers / souls / violet)
    const w = WEAPONS[this.weaponIdx];
    if (w.particles) {
      this.weaponFxT -= ms;
      if (this.weaponFxT <= 0) {
        this.weaponFxT = 45;
        const m = p.rig.weapon.getWorldTransformMatrix();
        const tip = m.transformPoint(0, -70 * ART_RES, this.v2);
        const em = w.particles === 'embers' ? this.fx.embers : w.particles === 'souls' ? this.fx.souls : this.fx.violet;
        em.explode(1, tip.x + (Math.random() - 0.5) * 20, tip.y + (Math.random() - 0.5) * 20);
      }
    }

    // camera: smooth follow + look-ahead in the movement direction
    const spd = BALANCE.player.moveSpeed;
    this.look.x += ((p.vx / spd) * JUICE.camera.lookAhead - this.look.x) * Math.min(1, dt * 3);
    this.look.y += ((p.vy / spd) * JUICE.camera.lookAhead - this.look.y) * Math.min(1, dt * 3);
    this.camTarget.x = p.x + this.look.x;
    this.camTarget.y = p.y - 60 + this.look.y;

    this.darkness.setPosition(p.x, p.y - 50);
    this.groundLight.setPosition(p.x, p.y - 10);
    this.fireflies.setPosition(p.x, p.y);
    for (const f of this.fogs) {
      f.x += f.getData('vx') * dt;
      if (f.x - p.x > 900) f.x -= 1800;
      if (f.y - p.y > 1300) f.y -= 2600;
      if (p.y - f.y > 1300) f.y += 2600;
    }

    this.hud.hp = p.hp; this.hud.maxHp = p.maxHp; this.hud.xp = p.xp; this.hud.need = xpForLevel(p.level);
    this.hud.level = p.level; this.hud.hookCd = Math.max(0, this.hook.cd); this.hud.hookMax = BALANCE.hook.cooldownMs; this.hud.gold = this.gold;
    Bus.emit('hud', this.hud);
  }

  /** enemies hit harder the longer you survive */
  private dmgScale(): number { return 1 + this.runTime / 150; }

  private handPos(): [number, number] {
    const v = this.player.rig.backHandWorld(this.v2);
    return [v.x, v.y];
  }

  // ------------------------------------------------------------------ combat
  private nearestEnemy(range: number, filter?: (e: Enemy) => boolean): Enemy | null {
    let best: Enemy | null = null, bd = range * range;
    for (const e of this.enemies) {
      if (!e.alive || e.devouring || e.hooked) continue;
      if (filter && !filter(e)) continue;
      const dx = e.x - this.player.x, dy = e.y - this.player.y;
      const d = dx * dx + dy * dy - e.def.radius * e.def.radius;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  private autoAttack(): void {
    const p = this.player;
    if (p.busy || p.attackCd > 0) return;
    const target = this.nearestEnemy(BALANCE.player.attackRange * p.stats.rangeMul);
    if (!target) return;
    p.attackCd = BALANCE.player.attackIntervalMs / p.stats.atkSpdMul;
    const ang = Math.atan2(target.y - p.y, target.x - p.x);
    const mirrored = p.combo % 2 === 1;
    p.startAttack(ang, () => this.strike(ang, mirrored));
  }

  private strike(ang: number, mirrored: boolean): void {
    const p = this.player;
    const w = WEAPONS[this.weaponIdx];
    const R = BALANCE.player.attackRange * p.stats.rangeMul;
    this.fx.swoosh(p.x + Math.cos(ang) * 10, p.y - 45 + Math.sin(ang) * 10, ang, R * 0.95, w.trail, w.trailAlpha, mirrored, w.glow);
    Sfx.play('swing');
    const half = Phaser.Math.DegToRad(Math.min(360, BALANCE.player.attackArcDeg + p.stats.arcBonus) / 2);
    let anyHit = false, anyCrit = false;
    for (const e of this.enemies) {
      if (!e.alive || e.devouring || e.hooked) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > R + e.def.radius) continue;
      const da = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - ang));
      if (d > e.def.radius + 20 && da > half) continue;
      const crit = Math.random() < p.stats.critChance;
      const dmg = Math.round(p.damage * p.stats.dmgMul * (crit ? p.stats.critMult : 1) * (0.9 + Math.random() * 0.2));
      this.hitEnemy(e, dmg, crit, dx / (d || 1), dy / (d || 1));
      anyHit = true; anyCrit ||= crit;
    }
    if (anyHit) {
      p.swingPause = anyCrit ? JUICE.hitStop.swingCritMs : JUICE.hitStop.swingNormalMs;
      if (JUICE.hitStop.globalMs > 0) this.fx.hitStop(JUICE.hitStop.globalMs);
      // only crits shake / vibrate — constant micro-shakes on every swing read as stutter
      if (anyCrit) { this.fx.shake('crit'); haptic(20); }
      Sfx.play(anyCrit ? 'crit' : 'hit');
    }
  }

  private hitEnemy(e: Enemy, dmg: number, crit: boolean, dx: number, dy: number, force?: number): void {
    e.hit(dmg, dx, dy, force ?? (crit ? JUICE.knockback.crit : JUICE.knockback.normal));
    e.freezeT = crit ? JUICE.hitStop.enemyCritMs : JUICE.hitStop.enemyNormalMs;
    const ls = this.player.stats.lifesteal;
    if (ls > 0 && !this.player.dead) this.player.hp = Math.min(this.player.maxHp, this.player.hp + dmg * ls);
    const hy = e.y - 40 * e.def.scale;
    this.fx.hitStar(e.x - dx * 10, hy, crit);
    this.fx.number(e.x, hy - 30, dmg, crit ? 'crit' : 'normal');
    if (e.hp <= 0) this.killEnemy(e, dx, dy);
  }

  private killEnemy(e: Enemy, dx: number, dy: number): void {
    const { x, y } = e;
    const def = e.def;
    e.kill();
    this.kills++;
    // death pop: ghost copy bursts outward
    const ghost = this.add.image(e.sprite.x, e.sprite.y, 'cast', def.frame).setOrigin(e.sprite.originX, e.sprite.originY)
      .setScale(e.sprite.scaleX, e.sprite.scaleY).setTintFill(0xffffff).setDepth(e.sprite.depth);
    this.tweens.add({ targets: ghost, scaleX: ghost.scaleX * 1.5, scaleY: ghost.scaleY * 0.4, alpha: 0, duration: 140, ease: 'Quad.out', onComplete: () => ghost.destroy() });
    this.fx.goo.explode(12, x + dx * 10, y - 30);
    this.fx.gooBig.explode(5, x, y - 30);
    this.fx.splat(x + dx * 20, y + dy * 10, def.goo, def.scale);
    Sfx.play('squish');
    this.dropLoot(x, y, def, 1);
  }

  private dropLoot(x: number, y: number, def: EnemyDef, mult: number): void {
    const xp = Math.round(def.xp * mult);
    const orbs = Math.min(6, xp);
    for (let i = 0; i < orbs; i++) this.pickups.spawn('xp', x, y - 20, xp / orbs);
    const g = Phaser.Math.Between(def.gold[0], def.gold[1]) * mult;
    for (let i = 0; i < g; i++) this.pickups.spawn('gold', x, y - 20, 1);
    if (Math.random() < def.meatChance) this.pickups.spawn('meat', x, y - 20, 1);
  }

  private updateEnemies(dt: number, ms: number): void {
    const p = this.player;
    const list = this.enemies;
    for (const e of list) {
      if (!e.alive || e.devouring) continue;
      e.flashT -= ms;
      if (e.freezeT > 0) { e.freezeT -= ms; e.sync(); continue; }
      e.stunT -= ms; e.attackT -= ms;
      // relax squash & stretch
      const rk = Math.min(1, dt * 12);
      e.sqx += (1 - e.sqx) * rk; e.sqy += (1 - e.sqy) * rk;
      // knockback impulse decays
      e.x += e.kx * dt; e.y += e.ky * dt;
      const kd = Math.exp(-9 * dt);
      e.kx *= kd; e.ky *= kd;
      if (e.hooked) { e.sync(); continue; }

      const dx = p.x - e.x, dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 4) e.facing = dx > 0 ? 1 : -1;
      const def = e.def;

      if (def.behavior === 'walker') {
        e.bobT += dt * (e.stunT > 0 || e.windT > 0 ? 0 : 1);
        if (e.windT > 0) {
          e.windT -= ms;
          if (e.windT <= 0) {
            e.attackT = def.cooldownMs;
            e.sqx = 1.25; e.sqy = 0.8;
            if (d < def.attackRange + 30) this.hurtPlayer(Math.round(def.damage * this.dmgScale()), e);
          }
        } else if (e.stunT <= 0) {
          if (d < def.attackRange && e.attackT <= 0 && !p.dead) e.windT = def.windupMs;
          else if (d > def.attackRange * 0.7) { e.x += (dx / d) * def.speed * dt; e.y += (dy / d) * def.speed * dt; }
        }
      } else {
        // hopper: anticipation squash -> leap -> splat landing
        e.hopT -= ms;
        if (e.hopZ > 0 || e.hopVz > 0) {
          e.hopVz -= 1500 * dt;
          e.hopZ += e.hopVz * dt;
          e.x += e.vx * dt; e.y += e.vy * dt;
          e.sqx = 0.85; e.sqy = 1.18;
          if (e.hopZ <= 0) {
            e.hopZ = 0; e.hopVz = 0; e.vx = e.vy = 0;
            e.sqx = 1.35; e.sqy = 0.7;
            if (d < def.attackRange + 10 && e.attackT <= 0 && !p.dead) { this.hurtPlayer(Math.round(def.damage * this.dmgScale()), e); e.attackT = def.cooldownMs; }
          }
        } else if (e.stunT <= 0) {
          if (e.hopT < 130 && e.hopT > 0) { e.sqx = 1.2; e.sqy = 0.78; }
          if (e.hopT <= 0) {
            const jump = Math.min(d, 170);
            const tAir = 0.5;
            e.vx = (dx / d) * jump / tAir; e.vy = (dy / d) * jump / tAir;
            e.hopVz = 380; e.hopZ = 0.01;
            e.hopT = 520 + Math.random() * 380;
          }
        }
      }
    }

    // separation (cheap O(n²), n ≤ 60) + keep away from the player body
    const n = list.length;
    for (let i = 0; i < n; i++) {
      const a = list[i];
      if (!a.alive || a.devouring || a.hooked || a.freezeT > 0) continue;
      for (let j = i + 1; j < n; j++) {
        const b = list[j];
        if (!b.alive || b.devouring || b.hooked) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = (a.def.radius + b.def.radius) * 0.9;
        const d2 = dx * dx + dy * dy;
        if (d2 < min * min && d2 > 0.01) {
          const d = Math.sqrt(d2), push = (min - d) * 0.5;
          const ux = dx / d, uy = dy / d;
          a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
        }
      }
      const dx = a.x - p.x, dy = a.y - p.y;
      const min = a.def.radius + 34;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2);
        a.x = p.x + (dx / d) * min; a.y = p.y + (dy / d) * min;
      }
      a.x = Phaser.Math.Clamp(a.x, this.bounds.left - 60, this.bounds.right + 60);
      a.y = Phaser.Math.Clamp(a.y, this.bounds.top - 60, this.bounds.bottom + 60);
      a.sync();
    }
  }

  private hurtPlayer(dmg: number, from: Enemy): void {
    const p = this.player;
    if (p.iFrames > 0 || p.dead) return;
    p.hp -= dmg;
    p.iFrames = BALANCE.player.iFramesMs;
    p.rig.setTintFill(0xffffff);
    this.time.delayedCall(60, () => p.rig.setTintFill(0xff3b30));
    this.time.delayedCall(130, () => p.rig.setTintFill(null));
    p.startHurt();
    const dx = p.x - from.x, dy = p.y - from.y, d = Math.hypot(dx, dy) || 1;
    p.vx += (dx / d) * 260; p.vy += (dy / d) * 260;
    this.fx.shake('playerHit');
    this.fx.number(p.x, p.y - 150, dmg, 'player');
    haptic(JUICE.haptics.hurtMs, true);
    Sfx.play('hurt');
    Bus.emit('player-hurt');
    if (p.stats.thorns > 0 && from.alive) {
      const dx2 = from.x - p.x, dy2 = from.y - p.y, d2 = Math.hypot(dx2, dy2) || 1;
      this.hitEnemy(from, Math.round(p.damage * p.stats.dmgMul * 2 * p.stats.thorns), false, dx2 / d2, dy2 / d2);
    }
    if (p.hp <= 0 && p.stats.revives > 0) {
      p.stats.revives--;
      p.hp = Math.round(p.maxHp * 0.5);
      p.iFrames = 2200;
      this.fx.lightPillar(p.x, p.y);
      this.fx.shake('devour');
      this.fx.number(p.x, p.y - 170, t('revived'), 'devour');
      Sfx.play('levelup');
      this.blast(p.x, p.y, 260, p.damage * 3);
      return;
    }
    if (p.hp <= 0) {
      p.hp = 0;
      p.startDeath(() => this.gameOver());
      this.fx.shake('boss');
      this.cameras.main.zoomTo(1.25, 900, 'Sine.easeInOut');
    }
  }

  // ------------------------------------------------------------------ hook & devour
  private tryHook(): void {
    const p = this.player;
    if (!this.hook.ready || p.dead || (p.action && p.action.kind === 'devour')) return;
    const target = this.nearestEnemy(BALANCE.hook.range);
    const target2 = p.stats.hooks > 1 && target ? this.nearestEnemy(BALANCE.hook.range, (e) => e !== target) : null;
    const cd = BALANCE.hook.cooldownMs * p.stats.hookCdMul;
    let ang: number;
    if (target) ang = Math.atan2(target.y - p.y, target.x - p.x);
    else if (Pad.active && (Pad.x || Pad.y)) ang = Math.atan2(Pad.y, Pad.x);
    else ang = p.rig.facing > 0 ? 0 : Math.PI;
    p.action = null;
    p.startHook(ang, () => {
      const [hx, hy] = this.handPos();
      this.hook.fire(hx, hy, ang, target, cd);
      if (p.stats.hooks > 1 && this.hook2.state === 'idle') {
        const a2 = target2 ? Math.atan2(target2.y - p.y, target2.x - p.x) : ang + 0.6;
        this.hook2.fire(hx, hy, a2, target2, cd);
      }
      Sfx.play('hookThrow');
    });
  }

  private onHookCatch(e: Enemy): void {
    Sfx.play('hookHit');
    this.fx.hitStar(e.x, e.y - 30, false);
    e.flashT = 90;
    haptic(15);
    const p = this.player;
    if (p.stats.chainDmg) {
      // barbed chain: damage everything along the segment player -> target
      const ax = p.x, ay = p.y, bx = e.x, by = e.y;
      const L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      for (const o of this.enemies) {
        if (!o.alive || o === e || o.devouring || o.hooked) continue;
        const tt = Phaser.Math.Clamp(((o.x - ax) * (bx - ax) + (o.y - ay) * (by - ay)) / L2, 0, 1);
        const qx = ax + (bx - ax) * tt, qy = ay + (by - ay) * tt;
        if ((o.x - qx) ** 2 + (o.y - qy) ** 2 < (o.def.radius + 30) ** 2) {
          const dx = o.x - qx, dy = o.y - qy, d = Math.hypot(dx, dy) || 1;
          this.hitEnemy(o, Math.round(p.damage * p.stats.dmgMul), false, dx / d, dy / d);
        }
      }
    }
  }

  private onHookArrive(e: Enemy): void {
    const p = this.player;
    const busy = p.action?.kind === 'devour';
    if (!busy && e.frac <= BALANCE.hook.devourThreshold + p.stats.devourBonus) {
      this.devour(e);
    } else {
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      const hd = (BALANCE.player.hookDamage + Math.round(p.damage * p.stats.dmgMul * 0.5)) * (p.stats.chainDmg ? 2 : 1);
      this.hitEnemy(e, hd, false, dx / d, dy / d, 120);
      e.stunT = 700;
      Sfx.play('hit');
    }
  }

  private devour(e: Enemy): void {
    const p = this.player;
    e.devouring = true;
    e.hooked = false;
    p.setFacing(e.x - p.x);
    const start = { x: e.sprite.x, y: e.sprite.y, sx: e.sprite.scaleX, sy: e.sprite.scaleY };
    const prox = { t: 0 };
    p.startDevour(() => {
      // GULP
      e.kill();
      this.kills++;
      p.swingPause = JUICE.hitStop.devourSwingMs;
      if (p.stats.devourBlast) this.blast(p.x + p.rig.facing * 30, p.y - 20, 210, p.damage * p.stats.dmgMul * 2.5);
      this.fx.shake('devour');
      haptic(JUICE.haptics.devourMs, true);
      Sfx.play('gulp');
      const m = p.rig.mouthWorld(this.v2);
      this.fx.number(m.x, m.y - 60, t('devoured'), 'devour');
      this.fx.burst.explode(16, m.x, m.y);
      const heal = Math.round(p.maxHp * BALANCE.hook.devourHealPct);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.time.delayedCall(250, () => this.fx.number(p.x + 40, p.y - 120, '+' + heal, 'heal'));
    }, () => {
      // BURP
      Sfx.play('burp');
      const m = p.rig.mouthWorld(this.v2);
      this.fx.gooBig.explode(18, m.x + p.rig.facing * 20, m.y);
      this.fx.burst.explode(26, m.x + p.rig.facing * 20, m.y);
      this.fx.glowFlash(m.x + p.rig.facing * 20, m.y, 0x7dff6a, 2.5, 380);
      this.fx.shake('small');
      this.dropLoot(p.x + p.rig.facing * 40, p.y, e.def, BALANCE.hook.devourXpMult);
    });
    // victim is sucked into the open mouth, shrinking and spinning
    this.tweens.add({
      targets: prox, t: 1, duration: 280, delay: 40, ease: 'Cubic.in',
      onUpdate: () => {
        const m = p.rig.mouthWorld(this.v2);
        const k = prox.t;
        e.sprite.setPosition(Phaser.Math.Linear(start.x, m.x, k), Phaser.Math.Linear(start.y, m.y + 10, k) - Math.sin(k * Math.PI) * 30);
        e.sprite.setScale(start.sx * (1 - k * 0.85) * (1 + Math.sin(k * 20) * 0.1), start.sy * (1 - k * 0.85));
        e.sprite.setAngle(k * 300 * p.rig.facing);
        e.sprite.setDepth(p.y + 1);
        e.shadow.setAlpha(1 - k);
      },
    });
  }

  // ------------------------------------------------------------------ loot & levels
  private onCollect(kind: string, value: number, x: number, y: number): void {
    const p = this.player;
    const cam = this.cameras.main;
    const sx = (x - cam.worldView.x) * cam.zoom, sy = (y - cam.worldView.y) * cam.zoom;
    if (kind === 'gold') {
      this.goldFrac += value * p.stats.goldMul;
      const add = Math.floor(this.goldFrac);
      this.goldFrac -= add;
      this.gold += add;
      Sfx.play('coin');
      this.fx.glints.explode(4, x, y - 40);
      Bus.emit('gold-fly', sx, sy - 40);
    } else if (kind === 'meat') {
      const heal = Math.round(p.maxHp * BALANCE.pickups.meatHealPct);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      Sfx.play('heal');
      this.fx.number(p.x, p.y - 140, '+' + heal, 'heal');
    } else {
      p.xp += value;
      Sfx.play('xp');
      Bus.emit('xp-fly', sx, sy - 40);
      let need = xpForLevel(p.level);
      while (p.xp >= need) {
        p.xp -= need;
        this.levelUp();
        need = xpForLevel(p.level);
      }
    }
  }

  private levelUp(): void {
    const p = this.player;
    const from = p.level;
    p.level++;
    p.damage += 2;
    p.maxHp += 6;
    p.hp = Math.min(p.maxHp, p.hp + 20);
    const g = { v: from };
    this.tweens.add({ targets: g, v: p.level, duration: 500, ease: 'Back.out(3)', onUpdate: () => p.rig.setGrowth(g.v) });
    this.fx.lightPillar(p.x, p.y);
    this.fx.shake('crit');
    haptic(40, true);
    Sfx.play('levelup');
    Bus.emit('levelup', p.level);
    this.pendingLevels++;
    if (this.pendingLevels === 1) this.time.delayedCall(450, () => this.openCards());
  }

  /** Pause the hunt and show 3 power cards. */
  private openCards(): void {
    if (this.pendingLevels <= 0 || this.player.dead) { this.pendingLevels = 0; return; }
    const p = this.player;
    const cards = rollCards(p.taken, p.level);
    Pad.x = Pad.y = 0;
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('LevelUp', { cards, level: p.level, onPick: (c: CardDef) => this.applyCard(c) });
    this.scene.bringToTop('LevelUp');
  }

  private applyCard(c: CardDef): void {
    const p = this.player;
    const oldMul = p.stats.hpMul;
    c.apply(p.stats);
    p.taken[c.id] = (p.taken[c.id] ?? 0) + 1;
    if (p.stats.hpMul !== oldMul) {
      const add = Math.round(p.maxHp * (p.stats.hpMul / oldMul - 1));
      p.maxHp += add; p.hp += add;
    }
    this.pickups.magnetRadius = BALANCE.pickups.magnetRadius * p.stats.magnetMul;
    this.pendingLevels--;
    this.scene.resume('UI');
    this.scene.resume();
    if (this.pendingLevels > 0) this.time.delayedCall(250, () => this.openCards());
  }

  /** Radial explosion (toxic burp, revive). */
  private blast(x: number, y: number, radius: number, dmg: number): void {
    this.fx.glowFlash(x, y, 0x7dff6a, radius / 40, 450);
    this.fx.burst.explode(40, x, y);
    this.fx.gooBig.explode(20, x, y);
    this.fx.splat(x, y + 20, 0x5aff4a, 2.2);
    this.fx.shake('crit');
    for (const e of this.enemies) {
      if (!e.alive || e.devouring || e.hooked) continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      if (d < radius + e.def.radius) this.hitEnemy(e, Math.round(dmg), false, dx / d, dy / d, 420);
    }
  }

  private gameOver(): void {
    Save.data.gold += this.gold;
    Save.data.runs++;
    Save.save();
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('GameOver', { gold: this.gold, kills: this.kills, level: this.player.level, time: this.runTime });
    });
  }
}
