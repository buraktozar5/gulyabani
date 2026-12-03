import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { buttonTexture, canvasTexture, panelTexture, radialGlow, roundRectPath } from '../core/textures';
import { paintSwampBackdrop } from '../core/menuArt';
import { t } from '../core/i18n';
import { buildSvgAtlas } from '../art/atlas';
import { buildBitmapFont } from '../core/bitmapFont';
import { metaTextures } from '../core/metaArt';
import { gulyabaniParts } from '../art/gulyabani';
import { weaponParts } from '../art/weapons';
import { enemyParts } from '../art/enemies';
import { itemParts } from '../art/items';
import { bestiaryParts } from '../art/enemies2';
import { bossParts } from '../art/bosses';
import { env2Parts, paintCombatFx, paintGround2, paintPortal } from '../art/env2';
import { envParts, paintDarkness, paintGroundTile, paintHitStar, paintOrb, paintSwoosh } from '../art/env';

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
      () => paintGroundTile(this, 'ground_swamp'),
      () => paintGround2(this, 'ground_dirt', 'dirt', 7),
      () => paintGround2(this, 'ground_rock', 'rock', 11),
      () => paintGround2(this, 'ground_tiles', 'tiles', 13),
      () => { paintPortal(this); paintCombatFx(this); },
      () => { paintSwoosh(this, 'swoosh'); paintHitStar(this, 'hitstar'); paintDarkness(this, 'darkness'); paintOrb(this, 'orb'); },
      () => hudTextures(this),
      () => metaTextures(this),
      () => buildBitmapFont(this, 'dmgfont', FONT_UI, 56, 6, '0123456789KMBT.+-!/ ABCDEFGHIJKLMNOPQRSTUVWXYZİÜŞĞÖÇ'),
      () => {
        cardTexture(this, 'card-common', '#5a5446', '#2a2620', '#cfc6ae');
        cardTexture(this, 'card-rare', '#2a5a8a', '#10243a', '#7fd0ff');
        cardTexture(this, 'card-epic', '#6a2a9a', '#26103a', '#e0a0ff');
      },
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
      else {
        buildSvgAtlas(this, 'cast', [...gulyabaniParts(), ...weaponParts(), ...enemyParts(), ...itemParts(), ...envParts(), ...bestiaryParts(), ...bossParts(), ...env2Parts()]).then(() => {
          fill.width = barW;
          const dbg = new URLSearchParams(location.search).get('debug');
          this.scene.start(dbg === 'rig' ? 'RigDebug' : dbg === 'game' ? 'Game' : dbg === 'camp' ? 'Camp' : 'Menu');
        });
      }
    };
    step();
  }
}

/** HUD art: hook button, joystick, bars, icons. */
function hudTextures(scene: Phaser.Scene): void {
  canvasTexture(scene, 'btn-hook', 210, 210, (ctx) => {
    const c = 105;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.arc(c, c + 6, 98, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b0f0c';
    ctx.beginPath(); ctx.arc(c, c, 98, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(0, 10, 0, 200);
    g.addColorStop(0, '#5a6a58'); g.addColorStop(1, '#1a241c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(c, c, 90, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#8f8467';
    ctx.beginPath(); ctx.arc(c, c, 86, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(157,255,138,0.6)';
    ctx.beginPath(); ctx.arc(c, c, 78, 0, Math.PI * 2); ctx.stroke();
    const gl = ctx.createLinearGradient(0, 15, 0, 100);
    gl.addColorStop(0, 'rgba(255,255,255,0.3)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.ellipse(c, 60, 66, 40, 0, 0, Math.PI * 2); ctx.fill();
  });
  canvasTexture(scene, 'joy-base', 220, 220, (ctx) => {
    ctx.fillStyle = 'rgba(10,20,14,0.45)';
    ctx.beginPath(); ctx.arc(110, 110, 104, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(232,220,192,0.55)';
    ctx.beginPath(); ctx.arc(110, 110, 100, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(157,255,138,0.35)';
    ctx.beginPath(); ctx.arc(110, 110, 70, 0, Math.PI * 2); ctx.stroke();
  });
  canvasTexture(scene, 'joy-knob', 110, 110, (ctx) => {
    ctx.fillStyle = '#0b0f0c';
    ctx.beginPath(); ctx.arc(55, 55, 50, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(45, 40, 4, 55, 55, 46);
    g.addColorStop(0, '#f4ecd4'); g.addColorStop(1, '#8f8467');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(55, 55, 44, 0, Math.PI * 2); ctx.fill();
  });
  canvasTexture(scene, 'bar-frame', 318, 40, (ctx) => {
    roundRectPath(ctx, 0, 0, 318, 40, 14); ctx.fillStyle = '#0b0f0c'; ctx.fill();
    roundRectPath(ctx, 4, 4, 310, 32, 11); ctx.fillStyle = '#2a1512'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#8f8467'; ctx.stroke();
  });
  canvasTexture(scene, 'bar-fill', 300, 26, (ctx) => {
    roundRectPath(ctx, 0, 0, 300, 26, 10);
    const g = ctx.createLinearGradient(0, 0, 0, 26);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#e0e0e0'); g.addColorStop(1, '#9a9a9a');
    ctx.fillStyle = g; ctx.fill();
  });
  canvasTexture(scene, 'bar-gloss', 300, 8, (ctx) => {
    roundRectPath(ctx, 6, 0, 288, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
  });
  canvasTexture(scene, 'heart', 64, 60, (ctx) => {
    const path = () => { ctx.beginPath(); ctx.moveTo(32, 54); ctx.bezierCurveTo(4, 36, 2, 14, 16, 8); ctx.bezierCurveTo(26, 4, 32, 12, 32, 16); ctx.bezierCurveTo(32, 12, 38, 4, 48, 8); ctx.bezierCurveTo(62, 14, 60, 36, 32, 54); ctx.closePath(); };
    path(); ctx.lineWidth = 8; ctx.strokeStyle = '#140d09'; ctx.stroke();
    const g = ctx.createLinearGradient(0, 6, 0, 54); g.addColorStop(0, '#ff6a5a'); g.addColorStop(1, '#a8160e');
    path(); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(20, 18, 6, 4, -0.6, 0, Math.PI * 2); ctx.fill();
  });
  canvasTexture(scene, 'badge', 76, 76, (ctx) => {
    ctx.fillStyle = '#0b0f0c'; ctx.beginPath(); ctx.arc(38, 38, 36, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(0, 4, 0, 72); g.addColorStop(0, '#7dff6a'); g.addColorStop(1, '#1f6a1a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(38, 38, 30, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#d8ffb0'; ctx.stroke();
  });
  canvasTexture(scene, 'pause-icon', 40, 44, (ctx) => {
    ctx.fillStyle = '#e8dcc0'; ctx.strokeStyle = '#0b0f0c'; ctx.lineWidth = 4;
    for (const x of [6, 24]) { roundRectPath(ctx, x, 4, 11, 36, 3); ctx.stroke(); ctx.fill(); }
  });
}

function cardTexture(scene: Phaser.Scene, key: string, top: string, bottom: string, edge: string): void {
  canvasTexture(scene, key, 214, 330, (ctx, w, h) => {
    roundRectPath(ctx, 0, 0, w, h, 22); ctx.fillStyle = '#080a08'; ctx.fill();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    roundRectPath(ctx, 6, 6, w - 12, h - 12, 18); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = edge; ctx.stroke();
    // ribbon
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRectPath(ctx, 30, 13, w - 60, 30, 10); ctx.fill();
    // icon socket
    const r = ctx.createRadialGradient(w / 2, 107, 10, w / 2, 107, 64);
    r.addColorStop(0, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = r; ctx.beginPath(); ctx.arc(w / 2, 107, 62, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = edge; ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1;
    // description panel
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRectPath(ctx, 16, 210, w - 32, 104, 12); ctx.fill();
    // gloss
    const gl = ctx.createLinearGradient(0, 6, 0, 120);
    gl.addColorStop(0, 'rgba(255,255,255,0.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    roundRectPath(ctx, 10, 8, w - 20, 110, 16); ctx.fillStyle = gl; ctx.fill();
  });
}
