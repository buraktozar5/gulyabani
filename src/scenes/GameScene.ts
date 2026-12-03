import Phaser from 'phaser';
import { t, upper } from '../core/i18n';
import { buildStub } from './StubBase';

/** Main gameplay scene (world, player, enemies). Stage 2 replaces this stub. */
export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }
  create(): void {
    buildStub(this, upper(t('play')), t('gameStub'));
    this.scene.launch('UI');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop('UI'));
  }
}
