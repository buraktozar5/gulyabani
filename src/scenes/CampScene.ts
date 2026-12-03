import Phaser from 'phaser';
import { t, upper } from '../core/i18n';
import { buildStub } from './StubBase';

export class CampScene extends Phaser.Scene {
  constructor() { super('Camp'); }
  create(): void { buildStub(this, upper(t('camp')), t('campStub')); }
}
