import Phaser from 'phaser';
import type { BossDef, BossPattern } from '../config/balance';
import type { Enemy } from '../entities/Enemy';
import type { Arena } from './Arena';
import { Sfx } from '../core/sfx';
import { BALANCE } from '../config/balance';

export interface BossTune { tele: number; cd: number; count: number; proj: number }

interface BossState {
  cd: number;
  busy: boolean;
  queue: BossPattern[];
  phase2: boolean;
  tune?: BossTune;
  // jump
  jx?: number; jy?: number; jfx?: number; jfy?: number; jt?: number; jdur?: number;
  // charge
  cdx?: number; cdy?: number; ct?: number; chit?: boolean;
  // spiral
  st?: number; sa?: number; sacc?: number;
}

/**
 * Boss brain: walks towards the player and cycles through its attack patterns.
 * Every attack is telegraphed by red zones; at 50% HP the boss enters phase 2 (faster, denser).
 */
export function updateBoss(A: Arena, b: Enemy, dt: number, ms: number): void {
  const def = b.def as BossDef;
  const p = A.player;
  if (!b.ai) b.ai = { cd: 1600, busy: false, queue: [], phase2: false } as BossState;
  const s = b.ai as BossState;
  if (!s.tune) s.tune = BALANCE.world.bossTune[0];
  const dx = p.x - b.x, dy = p.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.bobT += dt;
  if (!s.phase2 && b.frac < 0.5) {
    s.phase2 = true;
    A.fx.shake('boss');
    A.fx.glowFlash(b.x, b.y - 100, def.color, 5, 600);
    Sfx.play('levelup');
  }
  const speedMul = s.phase2 ? 1.25 : 1;

  // ---- ongoing pattern motions
  if (s.jt !== undefined) {
    s.jt += ms;
    const k = Math.min(1, s.jt / s.jdur!);
    b.x = Phaser.Math.Linear(s.jfx!, s.jx!, k);
    b.y = Phaser.Math.Linear(s.jfy!, s.jy!, k);
    b.hopZ = Math.sin(k * Math.PI) * 260;
    b.sqx = 0.9; b.sqy = 1.12;
    if (k >= 1) {
      s.jt = undefined; b.hopZ = 0; b.sqx = 1.3; b.sqy = 0.75;
      impact(A, b, s.jx!, s.jy!, 170, def.damage);
    }
    return;
  }
  if (s.ct !== undefined) {
    s.ct -= ms;
    b.x += s.cdx! * 1150 * dt; b.y += s.cdy! * 1150 * dt;
    b.facing = s.cdx! > 0 ? 1 : -1;
    if (b.bobT % 0.05 < dt) A.fx.dust.explode(3, b.x, b.y);
    if (!s.chit && d < def.radius + 50) { s.chit = true; A.hurtPlayer(Math.round(def.damage * b.dmgMult), b.x, b.y, b); }
    const out = b.x < A.bounds.left || b.x > A.bounds.right || b.y < A.bounds.top || b.y > A.bounds.bottom;
    if (s.ct <= 0 || out) {
      s.ct = undefined; s.busy = false; s.cd = 700 * s.tune.cd;
      b.x = Phaser.Math.Clamp(b.x, A.bounds.left, A.bounds.right); b.y = Phaser.Math.Clamp(b.y, A.bounds.top, A.bounds.bottom);
      A.fx.shake('crit');
    }
    return;
  }
  if (s.st !== undefined) {
    s.st -= ms;
    s.sacc! += ms;
    const every = (s.phase2 ? 70 : 100) / s.tune.count;
    while (s.sacc! >= every) {
      s.sacc! -= every;
      s.sa! += 0.33;
      for (let k = 0; k < 4; k++) A.proj.fire(b.x, b.y - 110, s.sa! + (k * Math.PI) / 2, 240 * s.tune.proj, Math.round(def.damage * 0.6 * b.dmgMult), def.color, { life: 4, size: 1.1 });
    }
    if (s.st <= 0) { s.st = undefined; s.busy = false; s.cd = 900 * s.tune.cd; }
    return;
  }

  // ---- idle: approach (no contact damage: only telegraphed attacks hurt)
  if (!s.busy) {
    if (Math.abs(dx) > 10) b.facing = dx > 0 ? 1 : -1;
    if (d > def.radius + 70) { b.x += (dx / d) * def.speed * speedMul * dt; b.y += (dy / d) * def.speed * speedMul * dt; }
    s.cd -= ms * speedMul;
    if (s.cd <= 0) {
      if (s.queue.length === 0) s.queue = Phaser.Utils.Array.Shuffle([...def.patterns]);
      start(A, b, s, s.queue.shift()!);
    }
  }
}

function impact(A: Arena, b: Enemy, x: number, y: number, r: number, dmg: number): void {
  const def = b.def as BossDef;
  A.fx.shake('boss');
  A.fx.dust.explode(26, x, y);
  A.fx.splat(x, y, def.goo, 2.5);
  A.fx.glowFlash(x, y, def.color, r / 40, 300);
  Sfx.play('hurt');
  const p = A.player;
  if (Math.hypot(p.x - x, (p.y - y) / 0.62) < r + 20) A.hurtPlayer(Math.round(dmg * b.dmgMult), x, y, b);
  (b.ai as BossState).busy = false;
  (b.ai as BossState).cd = ((b.ai as BossState).phase2 ? 600 : 1000) * ((b.ai as BossState).tune?.cd ?? 1);
}

function start(A: Arena, b: Enemy, s: BossState, pat: BossPattern): void {
  const def = b.def as BossDef;
  const p = A.player;
  s.busy = true;
  const T = s.tune!;
  const fast = (s.phase2 ? 0.85 : 1) * T.tele;
  const cnt = (n: number, min = 1) => Math.max(min, Math.round(n * T.count));
  const done = (cd: number) => { s.busy = false; s.cd = cd * T.cd; };
  b.windT = 0;
  switch (pat) {
    case 'jump': {
      const tx = p.x, ty = p.y, dur = 1000 * fast;
      A.tele.circle(tx, ty, 170, dur);
      Object.assign(s, { jx: tx, jy: ty, jfx: b.x, jfy: b.y, jt: 0, jdur: dur });
      break;
    }
    case 'slam': {
      const a = Math.atan2(p.y - b.y, p.x - b.x);
      const sx = b.x + Math.cos(a) * 140, sy = b.y + Math.sin(a) * 140;
      b.sqx = 0.9; b.sqy = 1.15;
      A.tele.circle(sx, sy, 190, 850 * fast, () => { b.sqx = 1.3; b.sqy = 0.75; impact(A, b, sx, sy, 190, def.damage); });
      break;
    }
    case 'charge': {
      const a = Math.atan2(p.y - b.y, p.x - b.x);
      const len = 900;
      A.tele.line(b.x, b.y - 20, a, len, 150, 800 * fast, () => { Object.assign(s, { cdx: Math.cos(a), cdy: Math.sin(a), ct: len / 1150 * 1000, chit: false }); });
      b.sqx = 1.15; b.sqy = 0.9;
      break;
    }
    case 'rain': {
      const n = cnt(s.phase2 ? 12 : 8, 3);
      for (let i = 0; i < n; i++) {
        const rx = i === 0 ? p.x : p.x + (Math.random() - 0.5) * 520;
        const ry = i === 0 ? p.y : p.y + (Math.random() - 0.5) * 700;
        A.sc.time.delayedCall(i * 90, () => {
          A.tele.circle(rx, ry, 85, 1100 * fast, () => {
            A.fx.glowFlash(rx, ry - 10, def.color, 2, 240);
            A.fx.gooBig.explode(5, rx, ry);
            A.fx.dust.explode(6, rx, ry);
            A.fx.shake('small');
            if (Math.hypot(A.player.x - rx, (A.player.y - ry) / 0.62) < 95) A.hurtPlayer(Math.round(def.damage * 0.8 * b.dmgMult), rx, ry, b);
          });
        });
      }
      A.sc.time.delayedCall(n * 90 + 1100 * fast, () => done(900));
      break;
    }
    case 'ring': {
      b.windT = 500;
      A.fx.glowFlash(b.x, b.y - 110, def.color, 3, 500);
      const waves = T.count < 0.7 ? (s.phase2 ? 2 : 1) : s.phase2 ? 3 : 2;
      for (let w = 0; w < waves; w++) {
        A.sc.time.delayedCall(500 + w * 450, () => {
          const n = cnt(18, 10), off = w * 0.17;
          for (let i = 0; i < n; i++) A.proj.fire(b.x, b.y - 100, off + (i / n) * Math.PI * 2, 300 * T.proj, Math.round(def.damage * 0.6 * b.dmgMult), def.color, { life: 3.5, size: 1.2 });
          b.sqx = 1.2; b.sqy = 0.85;
          Sfx.play('hookThrow');
        });
      }
      A.sc.time.delayedCall(500 + waves * 450, () => done(900));
      break;
    }
    case 'spiral': {
      Object.assign(s, { st: 2200, sa: Math.random() * 6, sacc: 0 });
      break;
    }
    case 'summon': {
      const n = cnt(s.phase2 ? 6 : 4, 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const sx = b.x + Math.cos(a) * 170, sy = b.y + Math.sin(a) * 120;
        A.tele.circle(sx, sy, 50, 650, () => {
          const m = A.spawnEnemy(def.summon, sx, sy);
          if (m) A.fx.glowFlash(sx, sy - 30, def.color, 1.5, 300);
        });
      }
      A.sc.time.delayedCall(800, () => done(1400));
      break;
    }
    case 'blink': {
      b.phasing = 450;
      A.fx.glowFlash(b.x, b.y - 100, def.color, 3, 300);
      A.sc.time.delayedCall(450, () => {
        const a = Math.random() * Math.PI * 2;
        b.x = Phaser.Math.Clamp(p.x + Math.cos(a) * 260, A.bounds.left, A.bounds.right);
        b.y = Phaser.Math.Clamp(p.y + Math.sin(a) * 260, A.bounds.top, A.bounds.bottom);
        b.phasing = 0;
        A.fx.glowFlash(b.x, b.y - 100, def.color, 3, 300);
        const tx = A.player.x, ty = A.player.y;
        A.tele.circle(tx, ty, 160, 750 * fast, () => impact(A, b, tx, ty, 160, def.damage));
      });
      break;
    }
  }
}
