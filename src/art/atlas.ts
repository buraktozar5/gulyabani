import Phaser from 'phaser';
import type { ArtDef } from './svgkit';

/** Pixels per art unit. Parts are rasterised at 2x so they stay crisp when the character grows. */
export const ART_RES = 2;

function loadSvg(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

/**
 * Rasterises SVG parts and shelf-packs them into ONE texture atlas (one draw batch for the whole cast).
 * Each frame gets its pivot stored as custom data so sprites can use it as origin.
 */
export async function buildSvgAtlas(scene: Phaser.Scene, key: string, defs: ArtDef[], size = 2048, res = ART_RES): Promise<void> {
  const imgs = await Promise.all(defs.map((d) => loadSvg(d.svg)));
  const pad = 3;
  const items = defs.map((d, i) => ({ d, img: imgs[i], w: Math.ceil(d.w * res), h: Math.ceil(d.h * res) }))
    .sort((a, b) => b.h - a.h);
  let x = pad, y = pad, rowH = 0;
  const placed: { d: ArtDef; img: HTMLImageElement; x: number; y: number; w: number; h: number }[] = [];
  for (const it of items) {
    if (x + it.w + pad > size) { x = pad; y += rowH + pad; rowH = 0; }
    placed.push({ ...it, x, y });
    x += it.w + pad;
    rowH = Math.max(rowH, it.h);
  }
  const height = Phaser.Math.Pow2.GetNext(y + rowH + pad);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, size, height)!;
  const ctx = tex.getContext();
  for (const p of placed) ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
  tex.refresh();
  for (const p of placed) {
    const f = tex.add(p.d.name, 0, p.x, p.y, p.w, p.h)!;
    f.customData = { pivot: { x: p.d.px / p.d.w, y: p.d.py / p.d.h } };
  }
}

/** Create an image from an atlas frame using its authored pivot and 1/res scale. */
export function partImage(scene: Phaser.Scene, x: number, y: number, key: string, frame: string): Phaser.GameObjects.Image {
  const img = scene.add.image(x, y, key, frame);
  const pv = (img.frame.customData as any)?.pivot;
  if (pv) img.setOrigin(pv.x, pv.y);
  img.setScale(1 / ART_RES);
  return img;
}
