import Phaser from 'phaser';
import { buttonTexture, canvasTexture, roundRectPath } from './textures';

/** Textures for the camp / meta screens: gem, chest, list rows, tabs, red dot. */
export function metaTextures(scene: Phaser.Scene): void {
  canvasTexture(scene, 'gem', 64, 64, (ctx) => {
    const P = (pts: number[][], fill: string) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    ctx.lineJoin = 'round';
    ctx.beginPath(); [[32, 4], [56, 22], [32, 60], [8, 22]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
    ctx.lineWidth = 7; ctx.strokeStyle = '#140d09'; ctx.stroke();
    P([[32, 4], [56, 22], [32, 60], [8, 22]], '#3fd6c0');
    P([[32, 4], [44, 22], [20, 22]], '#b8fff2');
    P([[8, 22], [20, 22], [32, 60]], '#24a89a');
    P([[56, 22], [44, 22], [32, 60]], '#1a7f78');
    P([[20, 22], [44, 22], [32, 60]], '#5ff0d8');
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(24, 15, 4, 2.5, -0.6, 0, Math.PI * 2); ctx.fill();
  });
  canvasTexture(scene, 'chest', 120, 100, (ctx) => {
    ctx.lineJoin = 'round';
    const out = (f: () => void, fill: string, lw = 6) => { f(); ctx.lineWidth = lw; ctx.strokeStyle = '#140d09'; ctx.stroke(); ctx.fillStyle = fill; ctx.fill(); };
    out(() => roundRectPath(ctx, 10, 44, 100, 50, 8), '#7a4a26');
    out(() => { ctx.beginPath(); ctx.moveTo(10, 50); ctx.quadraticCurveTo(10, 10, 60, 10); ctx.quadraticCurveTo(110, 10, 110, 50); ctx.closePath(); }, '#9a5e30');
    ctx.fillStyle = '#c8a050';
    for (const x of [24, 88]) { ctx.fillRect(x, 14, 9, 78); }
    ctx.fillRect(10, 46, 100, 7);
    out(() => roundRectPath(ctx, 50, 38, 20, 26, 4), '#ffd76a', 4);
    ctx.fillStyle = '#140d09'; ctx.fillRect(58, 48, 4, 9);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(46, 22, 22, 6, -0.1, 0, Math.PI * 2); ctx.fill();
  });
  canvasTexture(scene, 'dot', 34, 34, (ctx) => {
    ctx.fillStyle = '#140d09'; ctx.beginPath(); ctx.arc(17, 17, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(17, 17, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(13, 12, 4, 0, Math.PI * 2); ctx.fill();
  });
  canvasTexture(scene, 'row', 640, 150, (ctx, w, h) => {
    roundRectPath(ctx, 0, 4, w, h - 4, 22); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill();
    roundRectPath(ctx, 0, 0, w, h - 6, 22); ctx.fillStyle = '#0b0f0c'; ctx.fill();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2c3a2e'); g.addColorStop(1, '#161e18');
    roundRectPath(ctx, 5, 5, w - 10, h - 16, 18); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(200,190,150,.45)'; ctx.stroke();
  });
  canvasTexture(scene, 'socket', 110, 110, (ctx) => {
    const r = ctx.createRadialGradient(55, 50, 6, 55, 55, 52);
    r.addColorStop(0, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = r; ctx.beginPath(); ctx.arc(55, 55, 50, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(200,190,150,.5)'; ctx.stroke();
  });
  buttonTexture(scene, 'btn-buy', 190, 84, '#9cff5a', '#2f9a2a', '#d8ffb0');
  buttonTexture(scene, 'btn-buy-off', 190, 84, '#5a5a52', '#2a2a26', '#8a8a80');
  buttonTexture(scene, 'btn-gem', 190, 84, '#6ff0e0', '#1a8a80', '#c8fff6');
  buttonTexture(scene, 'btn-tab', 214, 84, '#4a5a46', '#1c2620', '#8f8467');
  buttonTexture(scene, 'btn-tab-on', 214, 84, '#e8c060', '#8a5a1a', '#fff0b0');
  buttonTexture(scene, 'btn-ad', 330, 96, '#ffd76a', '#c07a10', '#fff2c0');
}
