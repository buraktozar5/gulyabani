import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { buttonTexture, canvasTexture, panelTexture, radialGlow } from '../core/textures';
import { paintSwampBackdrop } from '../core/menuArt';
import { t } from '../core/i18n';

/** Generates every procedural texture (later: SVG -> atlas) behind a progress bar. */
export class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }

  create(): void {
    const { width: w, height: h } = this.scale;
    const barW = 420;
    this.add.text(w / 2, h / 2 - 50, t('loading'), { fontFamily: FONT_UI, fontSize: '34px', color: COLORS.textToxic }).setOrigin(0.5);
    this.add.rectangle(w / 2, h / 2, barW + 8, 26, 0x000000).setStrokeStyle(3, 0x8f8467);
    const fill = this.add.rectangle(w / 2 - barW / 2, h / 2, 0, 18, COLORS.toxic).setOrigin(0, 0.5);

    const jobs: (() => void)[] = [
      () => buttonTexture(this, 'btn-green', 400, 110, '#9cff5a', '#2f9a2a', '#d8ffb0'),
      () => buttonTexture(this, 'btn-dark', 400, 96, '#4a5a46', '#1c2620', '#8f8467'),
      () => buttonTexture(this, 'btn-small', 220, 84, '#4a5a46', '#1c2620', '#8f8467'),
      () => buttonTexture(this, 'btn-round', 100, 100, '#4a5a46', '#1c2620', '#8f8467'),
      () => panelTexture(this, 'panel', 620, 880),
      () => radialGlow(this, 'glow', 128, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]),
      () => radialGlow(this, 'fog', 256, [[0, 'rgba(200,255,220,0.5)'], [0.5, 'rgba(160,220,190,0.18)'], [1, 'rgba(0,0,0,0)']]),
      () => radialGlow(this, 'spark', 32, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]),
      () => canvasTexture(this, 'vignette', 512, 512, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.28, s / 2, s / 2, s * 0.72);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.85)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      }),
      () => canvasTexture(this, 'menu-bg', w, h, (ctx) => paintSwampBackdrop(ctx, w, h)),
      () => canvasTexture(this, 'gear', 64, 64, (ctx) => {
        ctx.translate(32, 32);
        ctx.fillStyle = '#e8dcc0';
        for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-6, -28, 12, 14); }
        ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1c2620';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      }),
    ];

    let i = 0;
    const step = () => {
      jobs[i++]();
      fill.width = (barW * i) / jobs.length;
      if (i < jobs.length) this.time.delayedCall(0, step);
      else this.time.delayedCall(120, () => this.scene.start('Menu'));
    };
    step();
  }
}
