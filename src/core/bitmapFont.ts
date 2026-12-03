import Phaser from 'phaser';

/**
 * Builds a BitmapFont at runtime from a web font (white fill + dark outline).
 * BitmapText never re-renders a canvas or re-uploads a texture, so spawning many
 * damage numbers per frame costs nothing (Text objects caused frame spikes on phones).
 */
export function buildBitmapFont(scene: Phaser.Scene, key: string, family: string, size: number, stroke: number, chars: string): void {
  const pad = stroke + 2;
  const measure = document.createElement('canvas').getContext('2d')!;
  measure.font = `${size}px ${family}`;
  const glyphs = [...new Set([...chars])];
  const cellH = Math.ceil(size * 1.3) + pad * 2;
  const texW = 1024;
  let x = 0, y = 0;
  const placed: { ch: string; x: number; y: number; w: number; adv: number }[] = [];
  for (const ch of glyphs) {
    const adv = Math.ceil(measure.measureText(ch).width);
    const w = adv + pad * 2;
    if (x + w > texW) { x = 0; y += cellH; }
    placed.push({ ch, x, y, w, adv });
    x += w + 1;
  }
  const texH = Phaser.Math.Pow2.GetNext(y + cellH);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, texW, texH)!;
  const ctx = tex.getContext();
  ctx.font = `${size}px ${family}`;
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke * 2;
  ctx.strokeStyle = '#140d09';
  ctx.fillStyle = '#ffffff';
  for (const p of placed) {
    ctx.strokeText(p.ch, p.x + pad, p.y + pad + size * 0.08);
    ctx.fillText(p.ch, p.x + pad, p.y + pad + size * 0.08);
  }
  tex.refresh();

  const data: any = { font: key, size, lineHeight: cellH, retroFont: false, chars: {} };
  for (const p of placed) {
    const code = p.ch.charCodeAt(0);
    const u0 = p.x / texW, v0 = p.y / texH, u1 = (p.x + p.w) / texW, v1 = (p.y + cellH) / texH;
    data.chars[code] = {
      x: p.x, y: p.y, width: p.w, height: cellH, centerX: Math.floor(p.w / 2), centerY: Math.floor(cellH / 2),
      xOffset: 0, yOffset: 0, xAdvance: p.adv + Math.round(stroke * 0.6), data: {}, kerning: {}, u0, v0, u1, v1,
    };
    const f = tex.add(p.ch, 0, p.x, p.y, p.w, cellH);
    f?.setUVs(p.w, cellH, u0, v0, u1, v1);
  }
  scene.cache.bitmapFont.add(key, { data, texture: key, frame: null });
}
