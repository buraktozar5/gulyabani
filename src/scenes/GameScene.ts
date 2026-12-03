import Phaser from 'phaser';
import { BALANCE, BOSSES, ENEMIES, REGIONS, xpForLevel, type BossDef, type EnemyDef, type EnemyId, type RegionDef } from '../config/balance';
import { JUICE } from '../config/juice';
import { Bus, Pad } from '../core/bus';
import { haptic } from '../core/haptics';
import { Sfx } from '../core/sfx';
import { Save } from '../core/save';
import { currentLang, t, upper } from '../core/i18n';
import { Meta, emptyTally, type RunTally } from '../core/meta';
import { mulberry32 } from '../core/rng';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Fx, DEPTH } from '../systems/Fx';
import { Hook } from '../systems/Hook';
import { Pickups } from '../systems/Pickups';
import { Telegraphs } from '../systems/Telegraphs';
import { Projectiles } from '../systems/Projectiles';
import { updateEnemyAI } from '../systems/EnemyAI';
import { updateBoss } from '../systems/BossAI';
import type { Arena } from '../systems/Arena';
import { WEAPONS } from '../art/weapons';
import { ART_RES } from '../art/atlas';
import { rollCards, type CardDef } from '../config/cards';

export interface HudState {
  hp: number; maxHp: number; xp: number; need: number; level: number; hookCd: number; hookMax: number; gold: number;
  quota: number; quotaMax: number;
  /** boss HP fraction, -1 when no boss is up */
  bossFrac: number;
  /** screen-space angle from the player to the open gate when it is off-screen, null otherwise */
  portalAng: number | null;
}

export interface RegionInfo { name: string; world: number; index: number }

type Phase = 'fight' | 'bossWarn' | 'boss' | 'portal' | 'transition';

const FLAT_DECOR = new Set(['d_lily', 'd_lava', 'd_rune']);

export class GameScene extends Phaser.Scene implements Arena {
  player!: Player;
  fx!: Fx;
  tele!: Telegraphs;
  proj!: Projectiles;
  hook!: Hook;
  hook2!: Hook;
  pickups!: Pickups;
  enemies: Enemy[] = [];
  bounds!: Phaser.Geom.Rectangle;
  private pendingLevels = 0;
  private goldFrac = 0;
  private camTarget = { x: 0, y: 0 };
  private look = { x: 0, y: 0 };
  private darkness!: Phaser.GameObjects.Image;
  private groundLight!: Phaser.GameObjects.Image;
  private ground!: Phaser.GameObjects.TileSprite;
  private fogs: Phaser.GameObjects.Image[] = [];
  private decor: Phaser.GameObjects.Image[] = [];
  private decorGlows: Phaser.GameObjects.Image[] = [];
  private ambient: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private spawnT = 0;
  private gold = 0;
  private kills = 0;
  private runTime = 0;
  private hud: HudState = { hp: 0, maxHp: 0, xp: 0, need: 0, level: 1, hookCd: 0, hookMax: 1, gold: 0, quota: 0, quotaMax: 1, bossFrac: -1, portalAng: null };
  private weaponIdx = 0;
  private weaponFxT = 0;
  private weaponGlow!: Phaser.GameObjects.Image;
  private v2 = new Phaser.Math.Vector2();
  // ---- progression
  private world = 1;
  private regionIdx = 0;
  private regionKills = 0;
  private regionTime = 0;
  private phase: Phase = 'fight';
  private boss: Enemy | null = null;
  private portal: Phaser.GameObjects.Container | null = null;
  private cullT = 0;
  private god = false;
  private tally: RunTally = emptyTally();
  private adRevived = false;
  /** tutorial step: -1 off, 0 move, 1 attack, 2 hook, 3 devour */
  private tut = -1;
  private tutMoved = 0;
  private tutKills = 0;

  constructor() { super('Game'); }

  get sc(): Phaser.Scene { return this; }
  get region(): RegionDef { return REGIONS[this.regionIdx]; }

  create(): void {
    const W = BALANCE.world.arenaW, H = BALANCE.world.arenaH;
    this.bounds = new Phaser.Geom.Rectangle(120, 160, W - 240, H - 320);
    this.enemies = [];
    this.fogs = []; this.decor = []; this.decorGlows = []; this.ambient = null;
    this.gold = 0; this.kills = 0; this.runTime = 0; this.spawnT = 0;
    this.boss = null; this.portal = null; this.phase = 'fight';
    this.tweens.timeScale = 1;

    // debug: ?debug=game&region=2&world=1&boss=1&god=1
    const qs = new URLSearchParams(location.search);
    this.world = Math.max(1, Number(qs.get('world') ?? 1) || 1);
    this.regionIdx = Phaser.Math.Clamp(Number(qs.get('region') ?? 0) || 0, 0, REGIONS.length - 1);
    this.god = qs.get('god') === '1';

    this.ground = this.add.tileSprite(0, 0, W, H, 'ground_swamp').setOrigin(0).setDepth(DEPTH.ground);
    this.fx = new Fx(this);
    this.tele = new Telegraphs(this);
    this.proj = new Projectiles(this);
    this.proj.onHitPlayer = (dmg, x, y) => this.hurtPlayer(dmg, x, y);
    this.proj.onPop = (x, y, tint) => { this.fx.glowFlash(x, y, tint, 0.7, 140); };

    this.player = new Player(this, W / 2, H / 2);
    this.player.onStep = (x, y) => { this.fx.dust.explode(3, x, y); };
    this.weaponGlow = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.7, 1.6).setAlpha(0.55).setVisible(false);
    this.player.rig.weaponC.addAt(this.weaponGlow, 0);
    this.weaponGlow.setPosition(0, -60);
    this.weaponIdx = Math.max(0, WEAPONS.findIndex((x) => x.id === (qs.get('weapon') ?? Save.data.weapon)));
    this.applyWeapon();
    // permanent camp upgrades + weapon stats
    const p0 = this.player;
    p0.stats = Meta.startStats();
    p0.maxHp = p0.hp = Math.round(BALANCE.player.baseHp * p0.stats.hpMul);
    this.tally = emptyTally();
    this.adRevived = false;
    this.tut = Save.data.tutorialDone ? -1 : 0;
    this.tutMoved = 0; this.tutKills = 0;

    for (let i = 0; i < BALANCE.world.maxEnemies; i++) this.enemies.push(new Enemy(this));
    this.hook = new Hook(this);
    this.hook2 = new Hook(this);
    for (const h of [this.hook, this.hook2]) {
      h.onCatch = (e) => this.onHookCatch(e, h);
      h.onArrive = (e) => this.onHookArrive(e);
    }
    this.pendingLevels = 0;
    this.goldFrac = 0;
    this.pickups = new Pickups(this);
    this.pickups.onCollect = (k, v, x, y) => this.onCollect(k, v, x, y);
    this.pickups.magnetRadius = BALANCE.pickups.magnetRadius * this.player.stats.magnetMul;

    // camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H);
    cam.setZoom(1);
    this.camTarget.x = this.player.x; this.camTarget.y = this.player.y - 60;
    cam.startFollow(this.camTarget, false, JUICE.camera.lerp, JUICE.camera.lerp);
    cam.fadeIn(350, 0, 0, 0);

    // darkness / light around the monster
    this.darkness = this.add.image(0, 0, 'darkness').setDepth(DEPTH.darkness).setScale(5.2);
    this.groundLight = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.decal + 1).setScale(5, 3).setAlpha(0.13);
    for (let i = 0; i < 7; i++) {
      const f = this.add.image(W / 2 + (Math.random() - 0.5) * 900, H / 2 + (Math.random() - 0.5) * 1600, 'fog')
        .setScale(4 + Math.random() * 3, 1.6 + Math.random()).setAlpha(0.13).setBlendMode(Phaser.BlendModes.SCREEN).setDepth(DEPTH.darkness - 1);
      f.setData('vx', 10 + Math.random() * 20);
      this.fogs.push(f);
    }

    this.scene.launch('UI');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene.stop('UI');
      Bus.removeAllListeners('ui-hook');
    });
    if (this.tut === 0) this.time.delayedCall(900, () => { if (this.tut === 0) Bus.emit('tut', 0); });

    this.loadRegion();
    if (qs.get('boss') === '1') this.regionKills = this.region.quota;
    // initial monsters so there is something to hit right away
    for (let i = 0; i < 3; i++) this.spawnGroup(true);
  }

  // ------------------------------------------------------------------ regions
  /** Rebuild ground, decor, ambient FX and lighting for the current region. */
  private loadRegion(): void {
    const R = this.region;
    const W = BALANCE.world.arenaW, H = BALANCE.world.arenaH;
    this.regionKills = 0;
    this.regionTime = 0;
    this.phase = 'fight';
    this.spawnT = 1500;
    this.cameras.main.setBackgroundColor(R.bg);
    this.ground.setTexture('ground_' + R.ground);
    for (const d of this.decor) d.destroy();
    for (const g of this.decorGlows) { this.tweens.killTweensOf(g); g.destroy(); }
    this.decor = []; this.decorGlows = [];

    const r = mulberry32(42 + this.regionIdx * 977 + this.world * 31);
    const place = (frame: string, x: number, y: number, s: number, glow?: number) => {
      const im = this.add.image(x, y, 'cast', frame);
      const pv = (im.frame.customData as any)?.pivot;
      if (pv) im.setOrigin(pv.x, pv.y);
      im.setScale((s / ART_RES) * (r() < 0.5 ? -1 : 1), s / ART_RES).setDepth(FLAT_DECOR.has(frame) ? DEPTH.decal : y);
      this.decor.push(im);
      if (frame === 'd_rock' && this.regionIdx > 0) im.setTint([0, 0xb8bcc8, 0xd09a8a, 0x9a90b8][this.regionIdx]);
      if (glow !== undefined) {
        const g = this.add.image(x, y - 20 * s, 'glow').setTint(glow).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.light).setScale(1.4 * s).setAlpha(0.35);
        this.tweens.add({ targets: g, alpha: 0.14, scale: 1.15 * s, duration: 1200 + r() * 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.decorGlows.push(g);
      }
      return im;
    };
    const table = R.decor;
    const total = table.reduce((a, b) => a + b[1], 0);
    for (let i = 0; i < 170; i++) {
      let pick = r() * total, k = 0;
      while (pick > table[k][1]) { pick -= table[k][1]; k++; }
      const x = 60 + r() * (W - 120), y = 60 + r() * (H - 120);
      if (Math.abs(x - W / 2) < 170 && Math.abs(y - H / 2) < 170) continue;
      const [frame, , sc, glow] = table[k];
      place(frame, x, y, sc * (0.8 + r() * 0.5), glow);
    }
    // dense border so the arena edge reads as a wall
    const bf = () => R.border[Math.floor(r() * R.border.length)];
    for (let x = 0; x < W; x += 80) {
      place(bf(), x + r() * 30, 100 + r() * 50, 1.1 + r() * 0.4);
      place(bf(), x + r() * 30, H - 40 - r() * 50, 1.1 + r() * 0.4);
    }
    for (let y = 0; y < H; y += 80) {
      place(bf(), 40 + r() * 50, y + r() * 30, 1.1 + r() * 0.4);
      place(bf(), W - 40 - r() * 50, y + r() * 30, 1.1 + r() * 0.4);
    }

    for (const f of this.fogs) f.setTint(R.fogTint).setAlpha(R.ambient === 'embers' ? 0.08 : 0.13);
    this.groundLight.setTint(R.lightTint);

    this.ambient?.destroy();
    const base = { x: { min: -420, max: 420 }, y: { min: -800, max: 800 }, tint: R.ambientTint };
    const cfg: Record<RegionDef['ambient'], Phaser.Types.GameObjects.Particles.ParticleEmitterConfig> = {
      fireflies: { ...base, lifespan: { min: 2500, max: 5000 }, frequency: 140, speedX: { min: -25, max: 25 }, speedY: { min: -25, max: 10 }, scale: { start: 0.45, end: 0.1 }, alpha: { values: [0, 1, 0.5, 1, 0] }, blendMode: 'ADD' },
      ash: { ...base, lifespan: { min: 4000, max: 7000 }, frequency: 70, speedX: { min: 10, max: 40 }, speedY: { min: 25, max: 60 }, scale: { min: 0.6, max: 1.2 }, rotate: { min: 0, max: 360 }, alpha: { values: [0, 0.55, 0.55, 0] } },
      embers: { ...base, lifespan: { min: 2000, max: 4000 }, frequency: 60, speedX: { min: -20, max: 20 }, speedY: { min: -90, max: -35 }, scale: { start: 0.4, end: 0 }, alpha: { values: [0, 1, 0.8, 0] }, blendMode: 'ADD' },
      motes: { ...base, lifespan: { min: 3000, max: 6000 }, frequency: 110, speedX: { min: -15, max: 15 }, speedY: { min: -30, max: -5 }, scale: { start: 0.5, end: 0.05 }, alpha: { values: [0, 0.9, 0.4, 0.9, 0] }, blendMode: 'ADD' },
    };
    this.ambient = this.add.particles(this.player.x, this.player.y, R.ambient === 'ash' ? 'flake' : 'spark', cfg[R.ambient]).setDepth(DEPTH.light);
    this.cullDecor(true);

    const info: RegionInfo = { name: currentLang() === 'tr' ? R.nameTr : R.nameEn, world: this.world, index: this.regionIdx };
    this.time.delayedCall(400, () => Bus.emit('region', info));
  }

  /** Hide decor far outside the camera (cheap visibility culling). */
  private cullDecor(force = false): void {
    if (!force && --this.cullT > 0) return;
    this.cullT = 8;
    const v = this.cameras.main.worldView;
    const mx = 260, myTop = 120, myBot = 420;
    const l = v.x - mx, rr = v.right + mx, tp = v.y - myTop, bt = v.bottom + myBot;
    for (const d of this.decor) d.setVisible(d.x > l && d.x < rr && d.y > tp && d.y < bt);
    for (const g of this.decorGlows) g.setVisible(g.x > l && g.x < rr && g.y > tp && g.y < bt);
  }

  private applyWeapon(): void {
    const w = WEAPONS[this.weaponIdx];
    this.player.rig.setWeapon(w);
    this.weaponGlow.setVisible(!!w.glow);
    if (w.glow) this.weaponGlow.setTint(w.glow);
    Bus.emit('weapon', w);
  }

  // ------------------------------------------------------------------ difficulty
  private hpMult(): number {
    const W = BALANCE.world;
    return Math.pow(W.worldHpMult, this.world - 1) * (1 + this.regionIdx * 0.25) * (1 + this.regionTime * W.rampHpPerSec);
  }
  private dmgMult(): number {
    const W = BALANCE.world;
    return Math.pow(W.worldDmgMult, this.world - 1) * (1 + this.regionIdx * 0.15) * (1 + this.regionTime * W.rampDmgPerSec);
  }

  // ------------------------------------------------------------------ spawning
  private aliveCount(): number { let n = 0; for (const e of this.enemies) if (e.alive) n++; return n; }

  private pickEnemy(): EnemyDef {
    const list = this.region.enemies;
    const total = list.reduce((a, b) => a + b[1], 0);
    let r = Math.random() * total;
    for (const [id, w] of list) { if ((r -= w) <= 0) return ENEMIES[id]; }
    return ENEMIES[list[0][0]];
  }

  private spawnGroup(near = false): void {
    const maxAlive = BALANCE.world.baseMaxAlive + this.regionIdx * BALANCE.world.maxAlivePerRegion;
    const alive = this.aliveCount();
    if (alive >= maxAlive) return;
    const def = this.pickEnemy();
    const ramp = Math.floor(this.regionTime / 40);
    const swarmy = def.behavior === 'hopper' || def.behavior === 'swarm';
    let n = (swarmy ? 4 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2)) + ramp;
    if (def.id === 'golem' || def.id === 'knight') n = Math.min(n, 2);
    n = Math.min(n, maxAlive - alive);
    const a = Math.random() * Math.PI * 2;
    const dist = near ? 400 + Math.random() * 260 : 720 + Math.random() * 200;
    const cx = Phaser.Math.Clamp(this.player.x + Math.cos(a) * dist, this.bounds.left, this.bounds.right);
    const cy = Phaser.Math.Clamp(this.player.y + Math.sin(a) * dist, this.bounds.top, this.bounds.bottom);
    for (let i = 0; i < n; i++) this.spawnDef(def, cx + (Math.random() - 0.5) * 140, cy + (Math.random() - 0.5) * 140);
  }

  private spawnDef(def: EnemyDef, x: number, y: number, hpMul = this.hpMult(), dmgMul = this.dmgMult()): Enemy | null {
    const e = this.enemies.find((q) => !q.alive);
    if (!e) return null;
    e.spawn(def, Phaser.Math.Clamp(x, this.bounds.left, this.bounds.right), Phaser.Math.Clamp(y, this.bounds.top, this.bounds.bottom), hpMul, dmgMul);
    return e;
  }

  /** Arena API — used by boss summons. */
  spawnEnemy(id: EnemyId, x: number, y: number): Enemy | null {
    if (this.aliveCount() >= BALANCE.world.maxEnemies - 4) return null;
    return this.spawnDef(ENEMIES[id], x, y);
  }

  // ------------------------------------------------------------------ boss flow
  private startBossWarning(): void {
    this.phase = 'bossWarn';
    const B = BOSSES[this.region.boss];
    Bus.emit('boss-warn', currentLang() === 'tr' ? B.nameTr : B.nameEn);
    Sfx.play('hurt');
    haptic(80, true);
    this.time.delayedCall(2300, () => this.spawnBoss());
  }

  private spawnBoss(): void {
    if (this.player.dead) return;
    const def = BOSSES[this.region.boss] as BossDef;
    const p = this.player;
    const x = Phaser.Math.Clamp(p.x, this.bounds.left + 150, this.bounds.right - 150);
    const y = Phaser.Math.Clamp(p.y - 380, this.bounds.top + 100, this.bounds.bottom);
    // the boss is never placed through the pool's "full" guard: free the oldest minion if needed
    let e = this.enemies.find((q) => !q.alive);
    if (!e) { e = this.enemies.find((q) => !q.devouring && !q.hooked)!; e.kill(); }
    const W = BALANCE.world;
    e.spawn(def, x, y - 400, Math.pow(W.worldHpMult, this.world - 1), Math.pow(W.worldDmgMult, this.world - 1));
    // entrance: drops from the sky onto a telegraphed spot
    e.ai = { cd: 1800, busy: true, queue: [], phase2: false, jx: x, jy: y, jfx: x, jfy: y - 400, jt: 0, jdur: 1100 };
    this.tele.circle(x, y, 170, 1100);
    this.boss = e;
    this.phase = 'boss';
    this.cameras.main.zoomTo(JUICE.camera.bossZoom, 900, 'Sine.easeInOut');
    Bus.emit('boss-up', currentLang() === 'tr' ? def.nameTr : def.nameEn);
  }

  private onBossDead(b: Enemy): void {
    const { x, y } = b;
    const def = b.def as BossDef;
    this.boss = null;
    this.phase = 'portal';
    this.tele.clear();
    this.proj.clear();
    this.fx.shake('boss');
    haptic(120, true);
    this.fx.lightPillar(x, y);
    this.fx.glowFlash(x, y - 100, def.color, 8, 900);
    this.fx.gooBig.explode(40, x, y - 80);
    this.fx.burst.explode(50, x, y - 80);
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 120, () => this.fx.splat(x + (Math.random() - 0.5) * 220, y + (Math.random() - 0.5) * 120, def.goo, 2 + Math.random()));
    Sfx.play('levelup');
    this.cameras.main.zoomTo(1, 1200, 'Sine.easeInOut');
    // remaining minions melt away
    for (const e of this.enemies) {
      if (!e.alive || e.devouring) continue;
      this.fx.goo.explode(8, e.x, e.y - 30);
      this.fx.splat(e.x, e.y, e.def.goo, e.def.scale);
      e.kill();
    }
    this.dropLoot(x, y, def, 1);
    Bus.emit('boss-dead');
    this.time.delayedCall(1300, () => this.openPortal(x, y - 260));
  }

  private openPortal(x: number, y: number): void {
    x = Phaser.Math.Clamp(x, this.bounds.left + 120, this.bounds.right - 120);
    y = Phaser.Math.Clamp(y, this.bounds.top + 120, this.bounds.bottom - 120);
    const tint = (BOSSES[this.region.boss] as BossDef).color;
    const back = this.add.image(0, 0, 'glow').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(4.5, 3).setAlpha(0.5);
    const ring = this.add.image(0, 0, 'portal').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2, 0.75);
    const ring2 = this.add.image(0, 0, 'portal').setBlendMode(Phaser.BlendModes.ADD).setScale(0.8, 0.5).setAlpha(0.7);
    const c = this.add.container(x, y, [back, ring, ring2]).setDepth(DEPTH.decal + 10).setScale(0);
    this.tweens.add({ targets: c, scale: 1, duration: 700, ease: 'Back.out(2)' });
    this.tweens.add({ targets: ring, angle: 360, duration: 4000, repeat: -1 });
    this.tweens.add({ targets: ring2, angle: -360, duration: 2600, repeat: -1 });
    this.tweens.add({ targets: back, alpha: 0.25, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.portal = c;
    this.fx.lightPillar(x, y);
    Sfx.play('open');
    Bus.emit('portal-open');
  }

  private enterPortal(): void {
    if (!this.portal) return;
    this.phase = 'transition';
    const p = this.player;
    const px = this.portal.x, py = this.portal.y;
    Sfx.play('gulp');
    this.tweens.add({ targets: p.rig.root, x: px, y: py + 10, scale: 0.01, angle: 540, duration: 520, ease: 'Cubic.in' });
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.portal?.destroy(); this.portal = null;
      this.regionIdx++;
      this.tally.regions++;
      if (this.regionIdx >= REGIONS.length) {
        this.regionIdx = 0;
        this.world++;
        if (this.world > Save.data.bestWorld) { Save.data.bestWorld = this.world; Save.save(); }
      }
      for (const e of this.enemies) if (e.alive) e.kill();
      this.pickups.collectAll();
      p.x = BALANCE.world.arenaW / 2; p.y = BALANCE.world.arenaH / 2; p.vx = p.vy = 0;
      this.tweens.killTweensOf(p.rig.root);
      p.rig.root.setAngle(0);
      p.rig.setGrowth(p.level);
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * BALANCE.world.regionHeal));
      this.camTarget.x = p.x; this.camTarget.y = p.y - 60;
      this.cameras.main.centerOn(p.x, p.y - 60);
      this.loadRegion();
      this.cameras.main.fadeIn(500, 0, 0, 0);
      for (let i = 0; i < 3; i++) this.spawnGroup(true);
    });
  }

  // ------------------------------------------------------------------ main loop
  update(_time: number, delta: number): void {
    this.tweens.timeScale = 1;
    const dt = Math.min(delta, 50) / 1000;
    const ms = dt * 1000;
    const p = this.player;
    if (p.stats.regen > 0 && !p.dead) p.hp = Math.min(p.maxHp, p.hp + p.stats.regen * dt);
    this.runTime += dt;
    if (this.phase !== 'transition') this.regionTime += dt;

    if (Pad.hookPressed) { Pad.hookPressed = false; if (this.phase !== 'transition') this.tryHook(); }

    if (this.phase !== 'transition') p.update(dt, this.bounds);
    if (this.tut === 0 && (this.tutMoved += Math.hypot(p.vx, p.vy) * dt) > 350) this.tutStep(1);
    if (!p.dead && this.phase !== 'transition') this.autoAttack();
    this.updateEnemies(dt, ms);
    this.tele.update(dt);
    this.proj.update(dt, p.x, p.y, !p.dead && this.phase !== 'transition');
    const hp = this.handPos();
    this.hook.update(dt, hp[0], hp[1]);
    this.hook2.update(dt, hp[0], hp[1]);
    this.pickups.update(dt, p.x, p.y);

    // ---- director
    if (this.phase === 'fight' && !p.dead) {
      this.spawnT -= ms;
      if (this.spawnT <= 0) { this.spawnT = BALANCE.world.spawnEveryMs; this.spawnGroup(); }
      if (this.regionKills >= this.region.quota) this.startBossWarning();
    }
    if (this.phase === 'portal' && this.portal && !p.dead) {
      if (Math.hypot(p.x - this.portal.x, (p.y - this.portal.y) * 1.4) < 90) this.enterPortal();
    }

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
    this.ambient?.setPosition(p.x, p.y);
    for (const f of this.fogs) {
      f.x += f.getData('vx') * dt;
      if (f.x - p.x > 900) f.x -= 1800;
      if (p.x - f.x > 900) f.x += 1800;
      if (f.y - p.y > 1300) f.y -= 2600;
      if (p.y - f.y > 1300) f.y += 2600;
    }
    this.cullDecor();

    const h = this.hud;
    h.hp = p.hp; h.maxHp = p.maxHp; h.xp = p.xp; h.need = xpForLevel(p.level);
    h.level = p.level; h.hookCd = Math.max(0, this.hook.cd); h.hookMax = BALANCE.hook.cooldownMs * p.stats.hookCdMul; h.gold = this.gold;
    h.quota = Math.min(this.regionKills, this.region.quota); h.quotaMax = this.region.quota;
    h.bossFrac = this.boss && this.boss.alive ? Math.max(0, this.boss.frac) : -1;
    h.portalAng = null;
    if (this.portal) {
      const v = this.cameras.main.worldView;
      if (!v.contains(this.portal.x, this.portal.y)) h.portalAng = Math.atan2(this.portal.y - p.y, this.portal.x - p.x);
    }
    Bus.emit('hud', h);
  }

  private handPos(): [number, number] {
    const v = this.player.rig.backHandWorld(this.v2);
    return [v.x, v.y];
  }

  // ------------------------------------------------------------------ combat
  private targetable(e: Enemy): boolean {
    return e.alive && !e.devouring && !e.hooked && !e.intangible && e.hopZ < 140;
  }

  private nearestEnemy(range: number, filter?: (e: Enemy) => boolean): Enemy | null {
    let best: Enemy | null = null, bd = range * range;
    for (const e of this.enemies) {
      if (!this.targetable(e)) continue;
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
      if (!this.targetable(e)) continue;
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
      // only crits shake / vibrate — constant micro-shakes on every swing read as stutter
      if (anyCrit) { this.fx.shake('crit'); haptic(20); }
      Sfx.play(anyCrit ? 'crit' : 'hit');
    }
  }

  /** Arena API */
  damageEnemy(e: Enemy, dmg: number, dirX: number, dirY: number, force?: number): void {
    this.hitEnemy(e, dmg, false, dirX, dirY, force);
  }

  private hitEnemy(e: Enemy, dmg: number, crit: boolean, dx: number, dy: number, force?: number): void {
    if (!e.alive || e.devouring) return;
    // shields soak most of the damage until they break
    if (e.shield > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.25));
      e.shield--;
      this.fx.sparks.explode(6, e.x + e.facing * 20, e.y - 40 * e.def.scale);
      if (e.shield <= 0 && e.def.brokenFrame) {
        e.setFrame(e.def.brokenFrame);
        this.fx.sparks.explode(18, e.x, e.y - 40);
        this.fx.number(e.x, e.y - 110, currentLang() === 'tr' ? 'KIRILDI!' : 'BROKEN!', 'crit');
        Sfx.play('crit');
      }
    }
    e.hit(dmg, dx, dy, force ?? (crit ? JUICE.knockback.crit : JUICE.knockback.normal));
    const ls = this.player.stats.lifesteal;
    if (ls > 0 && !this.player.dead) this.player.hp = Math.min(this.player.maxHp, this.player.hp + dmg * ls);
    const hy = e.y - 40 * e.def.scale - (e.isBoss ? 80 : 0);
    this.fx.hitStar(e.x - dx * 10, hy, crit);
    this.fx.number(e.x + (e.isBoss ? (Math.random() - 0.5) * 80 : 0), hy - 30, dmg, crit ? 'crit' : 'normal');
    if (e.hp <= 0) this.killEnemy(e, dx, dy);
  }

  private killEnemy(e: Enemy, dx: number, dy: number): void {
    const { x, y } = e;
    const def = e.def;
    if (e.isBoss) {
      this.ghostPop(e); e.kill(); this.kills++;
      this.tally.bosses++;
      const gems = 2 + this.world;
      this.tally.gems += gems;
      this.time.delayedCall(700, () => this.fx.number(this.player.x, this.player.y - 220, `+${gems} ${upper(t('gemsEarned'))}`, 'heal'));
      this.onBossDead(e);
      return;
    }
    e.kill();
    this.kills++;
    if (this.phase === 'fight') this.regionKills++;
    if (this.tut === 1 && ++this.tutKills >= 3) this.tutStep(2);
    this.ghostPop(e);
    this.fx.goo.explode(12, x + dx * 10, y - 30);
    this.fx.gooBig.explode(5, x, y - 30);
    this.fx.splat(x + dx * 20, y + dy * 10, def.goo, def.scale);
    Sfx.play('squish');
    // a popped bomb still bursts — but only hurts other monsters
    if (def.behavior === 'exploder') this.blastAt(x, y, def.blastRadius ?? 110, e.damage * 1.5, 0xffa040, false);
    this.dropLoot(x, y, def, 1);
  }

  /** death pop: white ghost copy bursts outward */
  private ghostPop(e: Enemy): void {
    const ghost = this.add.image(e.sprite.x, e.sprite.y, 'cast', e.sprite.frame.name).setOrigin(e.sprite.originX, e.sprite.originY)
      .setScale(e.sprite.scaleX, e.sprite.scaleY).setTintFill(0xffffff).setDepth(e.sprite.depth);
    this.tweens.add({ targets: ghost, scaleX: ghost.scaleX * 1.5, scaleY: ghost.scaleY * 0.4, alpha: 0, duration: e.isBoss ? 500 : 140, ease: 'Quad.out', onComplete: () => ghost.destroy() });
  }

  private dropLoot(x: number, y: number, def: EnemyDef, mult: number): void {
    const xp = Math.round(def.xp * mult);
    const orbs = Math.min(def.behavior === 'boss' ? 20 : 6, xp);
    for (let i = 0; i < orbs; i++) this.pickups.spawn('xp', x, y - 20, xp / orbs);
    const wg = Math.pow(BALANCE.world.worldGoldMult, this.world - 1);
    const g = Math.round(Phaser.Math.Between(def.gold[0], def.gold[1]) * mult * wg);
    const coins = Math.min(def.behavior === 'boss' ? 40 : 12, g);
    for (let i = 0; i < coins; i++) this.pickups.spawn('gold', x, y - 20, g / coins);
    if (Math.random() < def.meatChance) this.pickups.spawn('meat', x, y - 20, 1);
  }

  /** Arena API: a fused bomb goes off. */
  explode(e: Enemy): void {
    if (!e.alive) return;
    const { x, y } = e;
    const r = e.def.blastRadius ?? 110;
    e.kill();
    this.blastAt(x, y, r, e.damage, 0xffa040, true);
  }

  private blastAt(x: number, y: number, r: number, dmg: number, tint: number, hurtsPlayer: boolean): void {
    this.fx.glowFlash(x, y - 20, tint, r / 35, 360);
    this.fx.embers.explode(24, x, y - 20);
    this.fx.dust.explode(14, x, y);
    this.fx.splat(x, y, 0x3a2a1a, r / 60);
    this.fx.shake('crit');
    Sfx.play('hurt');
    const p = this.player;
    if (hurtsPlayer && Math.hypot(p.x - x, p.y - y) < r + 26) this.hurtPlayer(Math.round(dmg), x, y);
    for (const o of this.enemies) {
      if (!o.alive || o.devouring || o.isBoss) continue;
      const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1;
      if (d < r + o.def.radius) this.hitEnemy(o, Math.round(dmg), false, dx / d, dy / d, 380);
    }
  }

  private updateEnemies(dt: number, ms: number): void {
    const p = this.player;
    const list = this.enemies;
    for (const e of list) {
      if (!e.alive || e.devouring) continue;
      e.flashT -= ms;
      e.stunT -= ms; e.attackT -= ms;
      const rk = Math.min(1, dt * 12);
      e.sqx += (1 - e.sqx) * rk; e.sqy += (1 - e.sqy) * rk;
      e.x += e.kx * dt; e.y += e.ky * dt;
      const kd = Math.exp(-9 * dt);
      e.kx *= kd; e.ky *= kd;
      if (e.hooked || this.phase === 'transition') { e.sync(); continue; }
      if (e.isBoss) updateBoss(this, e, dt, ms);
      else updateEnemyAI(this, e, dt, ms);
    }

    // separation (cheap O(n²), n ≤ 60) + keep away from the player body
    const n = list.length;
    for (let i = 0; i < n; i++) {
      const a = list[i];
      if (!a.alive || a.devouring) continue;
      if (a.hooked || a.intangible) { a.sync(); continue; }
      for (let j = i + 1; j < n; j++) {
        const b = list[j];
        if (!b.alive || b.devouring || b.hooked || b.intangible) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = (a.def.radius + b.def.radius) * 0.9;
        const d2 = dx * dx + dy * dy;
        if (d2 < min * min && d2 > 0.01) {
          const d = Math.sqrt(d2), push = min - d;
          const ux = dx / d, uy = dy / d;
          // bosses shove minions but are never shoved themselves
          const wa = a.isBoss ? 0 : b.isBoss ? 1 : 0.5, wb = 1 - wa;
          a.x -= ux * push * wa; a.y -= uy * push * wa; b.x += ux * push * wb; b.y += uy * push * wb;
        }
      }
      if (a.hopZ < 40) {
        const dx = a.x - p.x, dy = a.y - p.y;
        const min = a.def.radius + 34;
        const d2 = dx * dx + dy * dy;
        if (d2 < min * min && d2 > 0.01) {
          const d = Math.sqrt(d2);
          if (a.isBoss) { p.x = a.x - (dx / d) * min; p.y = a.y - (dy / d) * min; }
          else { a.x = p.x + (dx / d) * min; a.y = p.y + (dy / d) * min; }
        }
      }
      a.x = Phaser.Math.Clamp(a.x, this.bounds.left - 60, this.bounds.right + 60);
      a.y = Phaser.Math.Clamp(a.y, this.bounds.top - 60, this.bounds.bottom + 60);
      a.sync();
    }
  }

  /** Arena API */
  hurtPlayer(dmg: number, fromX: number, fromY: number, attacker?: Enemy): void {
    const p = this.player;
    if (p.iFrames > 0 || p.dead || this.phase === 'transition') return;
    if (this.god) dmg = 0;
    p.hp -= dmg;
    p.iFrames = BALANCE.player.iFramesMs;
    p.rig.setTintFill(0xffffff);
    this.time.delayedCall(60, () => p.rig.setTintFill(0xff3b30));
    this.time.delayedCall(130, () => p.rig.setTintFill(null));
    p.startHurt();
    const dx = p.x - fromX, dy = p.y - fromY, d = Math.hypot(dx, dy) || 1;
    p.vx += (dx / d) * 260; p.vy += (dy / d) * 260;
    this.fx.shake('playerHit');
    this.fx.number(p.x, p.y - 150, dmg, 'player');
    haptic(JUICE.haptics.hurtMs, true);
    Sfx.play('hurt');
    Bus.emit('player-hurt');
    if (p.stats.thorns > 0 && attacker && attacker.alive) {
      const dx2 = attacker.x - p.x, dy2 = attacker.y - p.y, d2 = Math.hypot(dx2, dy2) || 1;
      this.hitEnemy(attacker, Math.round(p.damage * p.stats.dmgMul * 2 * p.stats.thorns), false, dx2 / d2, dy2 / d2);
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
      this.tele.clear();
      p.startDeath(() => this.onDeath());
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
      this.tally.hooks++;
    });
  }

  private onHookCatch(e: Enemy, h: Hook): void {
    Sfx.play('hookHit');
    this.fx.hitStar(e.x, e.y - 30, false);
    e.flashT = 90;
    haptic(15);
    const p = this.player;
    if (this.tut === 2) this.tutStep(3);
    if (e.isBoss) {
      // far too heavy to drag: the hook bites and lets go
      h.release();
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      this.hitEnemy(e, (BALANCE.player.hookDamage + Math.round(p.damage * p.stats.dmgMul)) * (p.stats.chainDmg ? 2 : 1), false, dx / d, dy / d, 0);
      return;
    }
    if (p.stats.chainDmg) {
      // barbed chain: damage everything along the segment player -> target
      const ax = p.x, ay = p.y, bx = e.x, by = e.y;
      const L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      for (const o of this.enemies) {
        if (!this.targetable(o) || o === e) continue;
        const tt = Phaser.Math.Clamp(((o.x - ax) * (bx - ax) + (o.y - ay) * (by - ay)) / L2, 0, 1);
        const qx = ax + (bx - ax) * tt, qy = ay + (by - ay) * tt;
        if ((o.x - qx) ** 2 + (o.y - qy) ** 2 < (o.def.radius + 30) ** 2) {
          const dx = o.x - qx, dy = o.y - qy, d = Math.hypot(dx, dy) || 1;
          this.hitEnemy(o, Math.round(p.damage * p.stats.dmgMul), false, dx / d, dy / d);
        }
      }
    }
    // being hooked cancels any wind-up / fuse
    e.windT = 0; e.fuseT = 0; e.dashT = 0; e.tele?.cancel(); e.tele = null;
  }

  private onHookArrive(e: Enemy): void {
    const p = this.player;
    if (!e.alive) return;
    const busy = p.action?.kind === 'devour';
    if (!busy && (this.tut >= 2 || e.frac <= BALANCE.hook.devourThreshold + p.stats.devourBonus)) {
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
    e.tele?.cancel(); e.tele = null;
    p.setFacing(e.x - p.x);
    const start = { x: e.sprite.x, y: e.sprite.y, sx: e.sprite.scaleX, sy: e.sprite.scaleY };
    const prox = { t: 0 };
    p.startDevour(() => {
      // GULP
      e.kill();
      this.kills++;
      this.tally.devours++;
      if (this.phase === 'fight') this.regionKills++;
      if (this.tut >= 2) this.tutStep(4);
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
      Bus.emit('gold-fly', sx, sy - 40, add);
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
    if (this.phase === 'transition') { this.time.delayedCall(600, () => this.openCards()); return; }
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

  /** Radial toxic explosion (burp card, revive). */
  private blast(x: number, y: number, radius: number, dmg: number): void {
    this.fx.glowFlash(x, y, 0x7dff6a, radius / 40, 450);
    this.fx.burst.explode(40, x, y);
    this.fx.gooBig.explode(20, x, y);
    this.fx.splat(x, y + 20, 0x5aff4a, 2.2);
    this.fx.shake('crit');
    for (const e of this.enemies) {
      if (!this.targetable(e)) continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      if (d < radius + e.def.radius) this.hitEnemy(e, Math.round(dmg), false, dx / d, dy / d, e.isBoss ? 0 : 420);
    }
  }

  private tutStep(n: number): void {
    if (this.tut < 0 || n <= this.tut) return;
    this.tut = n;
    Bus.emit('tut', n);
    if (n >= 4) { this.tut = -1; Save.data.tutorialDone = true; Save.save(); }
  }

  /** Death: offer one rewarded-ad revive per run, otherwise game over. */
  private onDeath(): void {
    if (this.adRevived) { this.gameOver(); return; }
    this.adRevived = true;
    Pad.x = Pad.y = 0;
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('Revive', {
      onRevive: () => {
        this.scene.resume('UI');
        this.scene.resume();
        const p = this.player;
        p.revive(0.6);
        this.cameras.main.zoomTo(this.boss ? JUICE.camera.bossZoom : 1, 500, 'Sine.easeOut');
        this.fx.lightPillar(p.x, p.y);
        this.fx.shake('devour');
        this.fx.number(p.x, p.y - 170, t('revived'), 'devour');
        Sfx.play('levelup');
        this.blast(p.x, p.y, 300, p.damage * 4);
        this.proj.clear();
      },
      onGiveUp: () => { this.scene.resume('UI'); this.scene.resume(); this.gameOver(); },
    });
    this.scene.bringToTop('Revive');
  }

  private gameOver(): void {
    const tl = this.tally;
    tl.kills = this.kills; tl.gold = this.gold; tl.maxLevel = this.player.level; tl.world = this.world;
    Meta.commitRun(tl);
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('GameOver', { gold: this.gold, kills: this.kills, level: this.player.level, time: this.runTime, world: this.world, region: this.regionIdx, gems: tl.gems });
    });
  }
}
