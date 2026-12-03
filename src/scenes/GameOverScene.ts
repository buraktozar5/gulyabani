import { Music } from '../core/music';
import Phaser from 'phaser';
import { COLORS } from '../config/game';
import { t, upper } from '../core/i18n';
import { makeButton, uiText } from '../core/ui';
import { formatNum } from '../core/bus';
import { Ads } from '../core/ads';
import { Save } from '../core/save';

export class GameOverScene extends Phaser.Scene {
  private leaving = false;
  constructor() { super('GameOver'); }

  create(data: { gold?: number; kills?: number; level?: number; time?: number; world?: number; region?: number; gems?: number }): void {
    const { width: w, height: h } = this.scale;
    this.leaving = false;
    Music.play('menu');
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.add.image(0, 0, 'menu-bg').setOrigin(0).setTint(0x996666);
    this.add.image(w / 2, h / 2, 'vignette').setDisplaySize(w * 1.1, h * 1.1);
    const title = uiText(this, w / 2, h * 0.2, t('gameOver'), 88, '#ff7a5a').setScale(0);
    this.tweens.add({ targets: title, scale: 1, duration: 600, ease: 'Back.out(2)' });
    this.add.image(w / 2, h * 0.47, 'panel').setScale(0.9, 0.56);
    const secs = Math.floor(data.time ?? 0);
    const rows: [string, string][] = [
      [t('world'), `${data.world ?? 1} · ${(data.region ?? 0) + 1}/4`],
      [t('level'), String(data.level ?? 1)],
      [t('kills'), formatNum(data.kills ?? 0)],
      [t('gold'), '+' + formatNum(data.gold ?? 0)],
      [t('gemsEarned'), '+' + formatNum(data.gems ?? 0)],
      [t('time'), `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
    ];
    const rowsText: Phaser.GameObjects.Text[] = [];
    rows.forEach(([k, v], i) => {
      const y = h * 0.45 - 170 + i * 68;
      const a = uiText(this, w / 2 - 200, y, k, 36, COLORS.text).setOrigin(0, 0.5).setAlpha(0);
      const b = uiText(this, w / 2 + 200, y, v, 40, i === 3 ? COLORS.textGold : i === 4 ? '#7ff0e0' : COLORS.textToxic).setOrigin(1, 0.5).setAlpha(0);
      rowsText.push(b);
      this.tweens.add({ targets: [a, b], alpha: 1, x: '+=0', delay: 400 + i * 120, duration: 250 });
    });
    // rewarded: double the gold of this hunt
    const goldRow = h * 0.45 - 170 + 3 * 68;
    const adY = h * 0.47 + 300;
    const btnY = Math.max(h * 0.75, adY + 140);
    if ((data.gold ?? 0) > 0) {
      let used = false;
      const b = makeButton(this, w / 2, adY, t('x2ad'), { texture: 'btn-ad', fontSize: 40, color: '#3a1a00', onClick: async () => {
        if (used) return; used = true;
        if (!(await Ads.rewarded())) { used = false; return; }
        Save.data.gold += data.gold ?? 0;
        Save.save();
        const tx = uiText(this, w / 2 + 200, goldRow, '+' + formatNum((data.gold ?? 0) * 2), 44, COLORS.textGold).setOrigin(1, 0.5).setScale(1.6);
        this.tweens.add({ targets: tx, scale: 1, duration: 300, ease: 'Back.out(3)' });
        rowsText[3]?.setVisible(false);
        b.setVisible(false);
      } });
      b.setScale(0);
      this.tweens.add({ targets: b, scale: 1, delay: 1000, duration: 400, ease: 'Back.out(2)' });
    }
    makeButton(this, w / 2, btnY, upper(t('retry')), { texture: 'btn-green', fontSize: 52, onClick: () => this.go('Game') });
    makeButton(this, w / 2, btnY + 125, upper(t('menu')), { texture: 'btn-dark', fontSize: 40, onClick: () => this.go('Menu') });
  }

  private async go(k: string): Promise<void> {
    if (this.leaving) return;
    this.leaving = true;
    await Ads.maybeInterstitial();
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(k));
  }
}
