import Phaser from 'phaser';
import { t } from '../core/i18n';
import { buildStub } from './StubBase';

export class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOver'); }
  create(): void { buildStub(this, t('gameOver'), ''); }
}
