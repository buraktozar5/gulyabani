import Phaser from 'phaser';
import { FONT_UI } from '../config/game';
import { JUICE } from '../config/juice';
import { Sfx } from './sfx';
import { formatNum } from './bus';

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

/** Gold + gem counters (top bar). Call refresh() after spending. */
export function currencyBar(scene: Phaser.Scene, x: number, y: number) {
  const mk = (ix: number, key: string, frame: string | undefined, sc: number) => {
    const bg = scene.add.rectangle(ix + 62, y, 170, 52, 0x000000, 0.45).setStrokeStyle(2, 0x8f8467, 0.6);
    const ic = frame ? scene.add.image(ix, y, key, frame).setScale(sc) : scene.add.image(ix, y, key).setScale(sc);
    const tx = scene.add.text(ix + 34, y, '0', { fontFamily: FONT_UI, fontSize: '32px', color: '#fff', stroke: '#0b0f0c', strokeThickness: 6 }).setOrigin(0, 0.5);
    return { bg, ic, tx };
  };
  const g = mk(x, 'cast', 'i_coin', 0.5 * 1.3);
  const m = mk(x + 196, 'gem', undefined, 0.7);
  return {
    gold: g, gems: m,
    refresh(gold: number, gems: number, pop = false) {
      g.tx.setText(formatNum(gold)); m.tx.setText(formatNum(gems));
      if (pop) scene.tweens.add({ targets: [g.tx, m.tx], scale: 1.25, duration: 90, yoyo: true });
    },
  };
}

/**
 * Vertical drag-scroll area with a mask and inertia. Rows go into `content`.
 * `tapOk()` tells button handlers whether the release was a tap (not a drag) inside the area.
 */
export function scrollArea(scene: Phaser.Scene, x: number, y: number, w: number, h: number) {
  const content = scene.add.container(x, y);
  const shape = scene.make.graphics({}, false).fillRect(x - w / 2, y, w, h);
  content.setMask(shape.createGeometryMask());
  let height = 0, sy = 0, vel = 0, dragging = false, moved = 0, lastY = 0;
  const clamp = () => { const min = Math.min(0, h - height); if (sy > 0) sy = 0; if (sy < min) sy = min; };
  scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
    if (p.x > x - w / 2 && p.x < x + w / 2 && p.y > y && p.y < y + h) { dragging = true; moved = 0; lastY = p.y; vel = 0; }
  });
  scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
    if (!dragging || !p.isDown) return;
    const dy = p.y - lastY; lastY = p.y; moved += Math.abs(dy);
    sy += dy; vel = dy;
    content.y = y + sy;
  });
  scene.input.on('pointerup', () => { dragging = false; });
  scene.events.on('update', () => {
    if (!dragging) { sy += vel; vel *= 0.92; if (Math.abs(vel) < 0.1) vel = 0; }
    const before = sy; clamp(); if (before !== sy) vel = 0;
    content.y = y + sy;
  });
  return {
    content,
    setHeight(hh: number) { height = hh; clamp(); },
    tapOk(): boolean {
      const p = scene.input.activePointer;
      return moved < 14 && p.y > y && p.y < y + h;
    },
    reset() { sy = 0; vel = 0; content.y = y; },
  };
}
