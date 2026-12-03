import Phaser from 'phaser';
import { Save } from '../core/save';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  async create(): Promise<void> {
    await Save.loadAsync();
    // persist when the app goes to background (Android may kill it afterwards)
    document.addEventListener('visibilitychange', () => { if (document.hidden) Save.save(); });
    // Make sure web fonts are ready before any Text object is created.
    try {
      await Promise.race([
        Promise.all([
          document.fonts.load('40px "Lilita One"', 'GULYABANİ şğüöçı'),
          document.fonts.load('900 40px "Cinzel Decorative"', 'GULYABANİ'),
        ]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    } catch { /* fall back to system fonts */ }
    document.getElementById('boot-loader')?.remove();
    this.scene.start('Preload');
  }
}
