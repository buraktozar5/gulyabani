import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { RARITY_COLOR, type CardDef } from '../config/cards';
import { currentLang, t, upper } from '../core/i18n';
import { Sfx } from '../core/sfx';
import { haptic } from '../core/haptics';

interface Data { cards: CardDef[]; level: number; onPick: (c: CardDef) => void }

/** Roguelite card pick: 3 cards flip in, rare/epic glow, tap one to take it. */
export class LevelUpScene extends Phaser.Scene {
  private picked = false;
  constructor() { super('LevelUp'); }

  create(data: Data): void {
    const { width: w, height: h } = this.scale;
    this.picked = false;
    const dim = this.add.rectangle(0, 0, w, h, 0x020604, 0).setOrigin(0).setInteractive();
    this.tweens.add({ targets: dim, fillAlpha: 0.72, duration: 220 });

    const ray = this.add.image(w / 2, h * 0.2, 'glow').setTint(0x9dff6a).setBlendMode(Phaser.BlendModes.ADD).setScale(6, 2.5).setAlpha(0);
    this.tweens.add({ targets: ray, alpha: 0.35, duration: 300 });
    const title = this.add.text(w / 2, h * 0.2, t('levelUp'), { fontFamily: FONT_UI, fontSize: '66px', color: '#d8ffb0', stroke: '#0b2a0b', strokeThickness: 12 })
      .setOrigin(0.5).setScale(0).setShadow(0, 6, '#000', 4, true, true);
    this.tweens.add({ targets: title, scale: 1, duration: 420, ease: 'Back.out(3)' });
    const sub = this.add.text(w / 2, h * 0.2 + 70, t('chooseCard'), { fontFamily: FONT_UI, fontSize: '34px', color: COLORS.textGold, stroke: '#140d09', strokeThickness: 7 })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, delay: 200, duration: 250 });

    const cw = 214, gap = 14;
    const n = data.cards.length;
    const x0 = w / 2 - ((n - 1) * (cw + gap)) / 2;
    const cy = h * 0.53;
    const lang = currentLang();
    const containers: Phaser.GameObjects.Container[] = [];

    data.cards.forEach((c, i) => {
      const col = RARITY_COLOR[c.rarity];
      const parts: Phaser.GameObjects.GameObject[] = [];
      let glow: Phaser.GameObjects.Image | null = null;
      if (c.rarity !== 'common') {
        glow = this.add.image(0, 0, 'glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setScale(3, 4).setAlpha(0.55);
        parts.push(glow);
      }
      parts.push(this.add.image(0, 0, 'card-' + c.rarity));
      parts.push(this.add.text(0, -138, t(('rarity_' + c.rarity) as any), { fontFamily: FONT_UI, fontSize: '20px', color: '#ffffff', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
      parts.push(this.add.image(0, -58, 'glow').setTint(col).setAlpha(0.35).setScale(1.3));
      const icon = c.icon.startsWith('#') ? this.add.image(0, -58, c.icon.slice(1)) : this.add.image(0, -58, 'cast', c.icon);
      const maxDim = Math.max(icon.width, icon.height);
      icon.setScale(Math.min(1.6, 104 / maxDim));
      if (c.icon === 'w_scythe' || c.icon.startsWith('w_')) icon.setAngle(30);
      if (c.iconTint !== undefined) icon.setTint(c.iconTint);
      parts.push(icon);
      const [name, desc] = lang === 'tr' ? c.tr : c.en;
      parts.push(this.add.text(0, 22, upper(name), { fontFamily: FONT_UI, fontSize: '26px', color: '#fff6dc', stroke: '#140d09', strokeThickness: 6, align: 'center', wordWrap: { width: 188 } }).setOrigin(0.5));
      parts.push(this.add.text(0, 94, desc, { fontFamily: FONT_UI, fontSize: '21px', color: '#cfe8c4', align: 'center', wordWrap: { width: 184 }, lineSpacing: 2 }).setOrigin(0.5));
      const cont = this.add.container(x0 + i * (cw + gap), h + 300, parts);
      cont.setSize(cw, 330);
      containers.push(cont);

      // flip in: fly up from below spinning around its vertical axis
      cont.scaleX = -1; cont.angle = -20 + i * 10;
      this.tweens.add({ targets: cont, y: cy, angle: 0, duration: 520, delay: 250 + i * 110, ease: 'Back.out(1.4)' });
      this.tweens.add({ targets: cont, scaleX: 1, duration: 520, delay: 250 + i * 110, ease: 'Cubic.out', onStart: () => Sfx.play('open') });
      if (glow) this.tweens.add({ targets: glow, alpha: 0.2, scaleX: 3.4, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (c.rarity === 'epic') {
        const em = this.add.particles(0, 0, 'spark', {
          x: { min: -100, max: 100 }, y: { min: -160, max: 160 }, lifespan: 900, frequency: 70, speedY: { min: -60, max: -20 },
          scale: { start: 0.5, end: 0 }, tint: [col, 0xffffff], blendMode: 'ADD',
        });
        cont.addAt(em, 1);
      }

      cont.setInteractive({ useHandCursor: true });
      cont.on('pointerdown', () => {
        if (this.picked || this.time.now - startT < 700) return;
        this.tweens.add({ targets: cont, scale: 0.94, duration: 60 });
      });
      cont.on('pointerup', () => {
        if (this.picked || this.time.now - startT < 700) return;
        this.pick(c, cont, containers, data);
      });
    });
    const startT = this.time.now;
  }

  private pick(c: CardDef, chosen: Phaser.GameObjects.Container, all: Phaser.GameObjects.Container[], data: Data): void {
    this.picked = true;
    Sfx.play('levelup');
    haptic(30, true);
    const { width: w, height: h } = this.scale;
    for (const o of all) {
      if (o === chosen) continue;
      this.tweens.add({ targets: o, y: h + 400, angle: (o.x < chosen.x ? -1 : 1) * 30, alpha: 0, duration: 380, ease: 'Back.in(1.5)' });
    }
    const flash = this.add.image(chosen.x, chosen.y, 'glow').setTint(RARITY_COLOR[c.rarity]).setBlendMode(Phaser.BlendModes.ADD).setScale(1).setAlpha(1);
    this.tweens.add({ targets: flash, scale: 7, alpha: 0, duration: 500 });
    this.tweens.add({ targets: chosen, x: w / 2, y: h * 0.5, scale: 1.2, duration: 300, ease: 'Back.out(2)' });
    this.tweens.add({
      targets: chosen, scale: 0.2, alpha: 0, y: h * 0.62, delay: 520, duration: 260, ease: 'Back.in(2)',
      onComplete: () => { this.scene.stop(); data.onPick(c); },
    });
  }
}
