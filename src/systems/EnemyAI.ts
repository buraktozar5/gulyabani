import Phaser from 'phaser';
import type { Enemy } from '../entities/Enemy';
import type { Arena } from './Arena';

/** Per-behaviour monster brains. Every function moves e.x/e.y and triggers attacks via the Arena. */
export function updateEnemyAI(A: Arena, e: Enemy, dt: number, ms: number): void {
  const p = A.player;
  const def = e.def;
  const dx = p.x - e.x, dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  if (Math.abs(dx) > 4 && e.dashT <= 0) e.facing = dx > 0 ? 1 : -1;
  const canAct = e.stunT <= 0 && !p.dead;
  const move = (sx: number, sy: number, speed: number) => { e.x += sx * speed * dt; e.y += sy * speed * dt; };

  switch (def.behavior) {
    // ------------------------------------------------------------ melee walker (+ optional ground slam)
    case 'walker': {
      e.bobT += dt * (e.stunT > 0 || e.windT > 0 ? 0 : 1);
      if (e.windT > 0) {
        e.windT -= ms;
        if (e.windT <= 0) {
          e.attackT = def.cooldownMs;
          e.sqx = 1.25; e.sqy = 0.8;
          if (def.slamRadius) {
            const ax = e.ai?.sx ?? e.x, ay = e.ai?.sy ?? e.y;
            A.fx.shake('small');
            A.fx.dust.explode(14, ax, ay);
            if (Math.hypot(p.x - ax, p.y - ay) < def.slamRadius + 20) A.hurtPlayer(e.damage, ax, ay, e);
          } else if (d < def.attackRange + 30) A.hurtPlayer(e.damage, e.x, e.y, e);
        }
      } else if (canAct) {
        if (d < def.attackRange && e.attackT <= 0) {
          e.windT = def.windupMs;
          if (def.slamRadius) {
            const sx = e.x + ux * def.attackRange * 0.55, sy = e.y + uy * def.attackRange * 0.55;
            e.ai = { sx, sy };
            e.tele = A.tele.circle(sx, sy, def.slamRadius, def.windupMs);
          }
        } else if (d > def.attackRange * 0.7) move(ux, uy, def.speed);
      }
      break;
    }
    // ------------------------------------------------------------ hopping slime
    case 'hopper': {
      e.hopT -= ms;
      if (e.hopZ > 0 || e.hopVz > 0) {
        e.hopVz -= 1500 * dt;
        e.hopZ += e.hopVz * dt;
        e.x += e.vx * dt; e.y += e.vy * dt;
        e.sqx = 0.85; e.sqy = 1.18;
        if (e.hopZ <= 0) {
          e.hopZ = 0; e.hopVz = 0; e.vx = e.vy = 0;
          e.sqx = 1.35; e.sqy = 0.7;
          if (d < def.attackRange + 10 && e.attackT <= 0 && !p.dead) { A.hurtPlayer(e.damage, e.x, e.y, e); e.attackT = def.cooldownMs; }
        }
      } else if (canAct) {
        if (e.hopT < 130 && e.hopT > 0) { e.sqx = 1.2; e.sqy = 0.78; }
        if (e.hopT <= 0) {
          const jump = Math.min(d, 170);
          e.vx = ux * jump / 0.5; e.vy = uy * jump / 0.5;
          e.hopVz = 380; e.hopZ = 0.01;
          e.hopT = 520 + Math.random() * 380;
        }
      }
      break;
    }
    // ------------------------------------------------------------ ranged spitters / casters
    case 'ranged':
    case 'caster': {
      e.bobT += dt;
      const keep = def.keepDist ?? 300;
      if (e.windT > 0) {
        e.windT -= ms;
        if (e.windT <= 0) {
          e.attackT = def.cooldownMs * (0.85 + Math.random() * 0.3);
          e.sqx = 1.2; e.sqy = 0.85;
          const ox = e.x + e.facing * 20, oy = e.y - 40 - (def.hover ?? 0);
          const ang = Math.atan2(p.y - 45 - oy, p.x - ox);
          if (def.behavior === 'caster') {
            for (const off of [-0.35, 0, 0.35]) A.proj.fire(ox, oy, ang + off, def.projSpeed ?? 230, e.damage, def.projTint ?? 0xc070ff, { homing: 1.6, life: 3.6, size: 1.15 });
          } else {
            // lead the target a little
            const t = d / (def.projSpeed ?? 400);
            const lead = Math.atan2(p.y + p.vy * t * 0.6 - 45 - oy, p.x + p.vx * t * 0.6 - ox);
            A.proj.fire(ox, oy, lead, def.projSpeed ?? 400, e.damage, def.projTint ?? 0x9dff4a, { life: 2.5 });
          }
          A.fx.glowFlash(ox, oy, def.projTint ?? 0xffffff, 0.8, 160);
        }
      } else if (canAct) {
        e.weave += dt;
        const strafe = Math.sin(e.weave * 0.9) * 0.6;
        if (d > keep + 50) move(ux - uy * strafe * 0.3, uy + ux * strafe * 0.3, def.speed);
        else if (d < keep - 70) move(-ux, -uy, def.speed * 0.9);
        else move(-uy * strafe, ux * strafe, def.speed * 0.5);
        if (d < def.attackRange && e.attackT <= 0) e.windT = def.windupMs;
      }
      break;
    }
    // ------------------------------------------------------------ fused skull bomb
    case 'exploder': {
      e.bobT += dt;
      if (e.fuseT > 0) {
        e.fuseT -= ms;
        move(ux, uy, def.speed * 0.25);
        e.tele?.moveTo(e.x, e.y);
        if (e.fuseT <= 0) { e.tele = null; A.explode(e); }
      } else if (canAct) {
        move(ux, uy, def.speed);
        if (d < def.attackRange) {
          e.fuseT = def.windupMs;
          e.tele = A.tele.circle(e.x, e.y, def.blastRadius ?? 110, def.windupMs);
        }
      }
      break;
    }
    // ------------------------------------------------------------ bone hound: telegraphed dash
    case 'dasher': {
      if (e.dashT > 0) {
        e.dashT -= ms;
        move(e.dashX, e.dashY, def.dashSpeed ?? 900);
        e.bobT += dt * 3;
        if (!e.dashHit && d < def.radius + 46) { e.dashHit = true; A.hurtPlayer(e.damage, e.x, e.y, e); }
        if (e.dashT <= 0) { e.attackT = def.cooldownMs; e.sqx = 1.3; e.sqy = 0.75; A.fx.dust.explode(5, e.x, e.y); }
      } else if (e.windT > 0) {
        e.windT -= ms;
        if (e.windT <= 0) { e.dashT = 380; e.dashHit = false; A.fx.dust.explode(6, e.x, e.y); }
      } else if (canAct) {
        e.bobT += dt;
        if (d < def.attackRange && e.attackT <= 0) {
          e.windT = def.windupMs;
          e.dashX = ux; e.dashY = uy;
          e.facing = ux > 0 ? 1 : -1;
          e.tele = A.tele.line(e.x, e.y - 10, Math.atan2(uy, ux), (def.dashSpeed ?? 900) * 0.4, 70, def.windupMs);
        } else {
          // circle around the player while waiting
          const orbit = d < 220 ? -1 : 1;
          move(ux * orbit * 0.6 - uy * 0.8, uy * orbit * 0.6 + ux * 0.8, def.speed * (e.attackT > 0 ? 0.7 : 1));
        }
      }
      break;
    }
    // ------------------------------------------------------------ bats: weaving swarm, contact bites
    case 'swarm': {
      e.bobT += dt;
      e.weave += dt * 5;
      const w = Math.sin(e.weave) * 0.9;
      move(ux - uy * w, uy + ux * w, def.speed * (e.attackT > 0 ? 0.6 : 1));
      if (d < def.radius + 36 && e.attackT <= 0 && !p.dead) {
        A.hurtPlayer(e.damage, e.x, e.y, e);
        e.attackT = def.cooldownMs;
        e.kx -= ux * 300; e.ky -= uy * 300;
      }
      break;
    }
    // ------------------------------------------------------------ wraith: phases out and reappears beside you
    case 'phaser': {
      e.bobT += dt;
      if (e.phasing > 0) {
        e.phasing -= ms;
        if (e.phasing <= 0) {
          const a = Math.random() * Math.PI * 2;
          e.x = Phaser.Math.Clamp(p.x + Math.cos(a) * 110, A.bounds.left, A.bounds.right);
          e.y = Phaser.Math.Clamp(p.y + Math.sin(a) * 110, A.bounds.top, A.bounds.bottom);
          e.windT = def.windupMs;
          A.fx.glowFlash(e.x, e.y - 40, 0x80f0ff, 1.4, 260);
        }
        break;
      }
      if (e.windT > 0) {
        e.windT -= ms;
        if (e.windT <= 0) { e.attackT = def.cooldownMs; if (d < def.attackRange + 30) A.hurtPlayer(e.damage, e.x, e.y, e); }
        break;
      }
      e.phaseT -= ms;
      if (canAct && e.phaseT <= 0 && d < 600) {
        e.phaseT = 2800 + Math.random() * 1500;
        e.phasing = 520;
        A.fx.glowFlash(e.x, e.y - 40, 0x80f0ff, 1.2, 220);
        break;
      }
      if (canAct) {
        if (d < def.attackRange && e.attackT <= 0) e.windT = def.windupMs;
        else if (d > def.attackRange * 0.7) move(ux, uy, def.speed);
      }
      break;
    }
  }
}
