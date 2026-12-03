import Phaser from 'phaser';
import { FONT_UI } from '../config/game';
import { JUICE } from '../config/juice';
import { Sfx } from './sfx';

export interface ButtonOpts {
  texture?: string;
  fontSize?: number;
  color?: string;
  onClick: () => void;
}

/** Juicy button: squashes on press, springs back, plays a click. */
export function makeButton(scene: Phaser.Scene, x: number, y: number, label: string, opts: ButtonOpts): Phaser.GameObjects.Container {
  const img = scene.add.image(0, 0, opts.texture ?? 'btn-green');
  const txt = scene.add.text(0, -6, label, {
    fontFamily: FONT_UI,
    fontSize: `${opts.fontSize ?? 44}px`,
    color: opts.color ?? '#fffbe8',
    stroke: '#0b0f0c',
    strokeThickness: 8,
  }).setOrigin(0.5).setShadow(0, 4, '#000', 0, true, true);
  const c = scene.add.container(x, y, [img, txt]);
  c.setSize(img.width, img.height);
  c.setInteractive({ useHandCursor: true });
  c.setData('label', txt);
  let pressed = false;
  c.on('pointerdown', () => {
    pressed = true;
    scene.tweens.add({ targets: c, scale: JUICE.ui.pressScale, duration: JUICE.ui.pressMs, ease: 'Quad.out' });
  });
  const release = (fire: boolean) => {
    if (!pressed) return;
    pressed = false;
    scene.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.out(3)' });
    if (fire) {
      Sfx.play('click');
      opts.onClick();
    }
  };
  c.on('pointerup', () => release(true));
  c.on('pointerout', () => release(false));
  return c;
}

export function setButtonLabel(c: Phaser.GameObjects.Container, label: string): void {
  (c.getData('label') as Phaser.GameObjects.Text).setText(label);
}

export function uiText(scene: Phaser.Scene, x: number, y: number, s: string, size = 32, color = '#f2ead6'): Phaser.GameObjects.Text {
  return scene.add.text(x, y, s, {
    fontFamily: FONT_UI, fontSize: `${size}px`, color, stroke: '#0b0f0c', strokeThickness: Math.max(4, size / 6), align: 'center',
  }).setOrigin(0.5);
}
