import Phaser from 'phaser';
import { COLORS } from '../config/game';
import { t, upper } from '../core/i18n';
import { makeButton, uiText } from '../core/ui';
import { readSafeArea } from '../core/safeArea';

/** Shared look for scenes that are scaffolded in stage 1 and filled in later stages. */
export function buildStub(scene: Phaser.Scene, title: string, body: string, back = 'Menu'): void {
  const { width: w, height: h } = scene.scale;
  const safe = readSafeArea(h);
  scene.cameras.main.fadeIn(300, 0, 0, 0);
  scene.add.image(0, 0, 'menu-bg').setOrigin(0).setTint(0x8899aa);
  scene.add.image(w / 2, h / 2, 'vignette').setDisplaySize(w * 1.1, h * 1.1);
  scene.add.image(w / 2, h / 2 - 40, 'panel').setScale(1, 0.54);
  uiText(scene, w / 2, h / 2 - 220, title, 58, COLORS.textGold);
  uiText(scene, w / 2, h / 2 - 60, body, 32, COLORS.text).setLineSpacing(10);
  makeButton(scene, w / 2, h / 2 + 120, upper(t('back')), {
    texture: 'btn-dark', fontSize: 42,
    onClick: () => {
      scene.cameras.main.fadeOut(200, 0, 0, 0);
      scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => scene.scene.start(back));
    },
  });
  scene.add.text(w / 2, h - safe.bottom - 40, t('comingSoon'), { fontFamily: 'sans-serif', fontSize: '20px', color: COLORS.textDim }).setOrigin(0.5);
}
