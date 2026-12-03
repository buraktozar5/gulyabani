import type Phaser from 'phaser';
import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';
import type { Fx } from './Fx';
import type { Telegraphs } from './Telegraphs';
import type { Projectiles } from './Projectiles';
import type { EnemyId } from '../config/balance';

/** What AI code may do to the world (implemented by GameScene). */
export interface Arena {
  sc: Phaser.Scene;
  player: Player;
  enemies: Enemy[];
  fx: Fx;
  tele: Telegraphs;
  proj: Projectiles;
  bounds: Phaser.Geom.Rectangle;
  hurtPlayer(dmg: number, fromX: number, fromY: number, attacker?: Enemy): void;
  damageEnemy(e: Enemy, dmg: number, dirX: number, dirY: number, force?: number): void;
  spawnEnemy(id: EnemyId, x: number, y: number): Enemy | null;
  explode(e: Enemy): void;
}
