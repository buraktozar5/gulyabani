import Phaser from 'phaser';

/** Helpers that paint procedural textures with Canvas2D (gradients, soft glows) into the texture manager. */
export function canvasTexture(
  scene: Phaser.Scene, key: string, w: number, h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  draw(ctx, w, h);
  tex.refresh();
}

export function radialGlow(scene: Phaser.Scene, key: string, size: number, stops: [number, string][]): void {
  canvasTexture(scene, key, size, size, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Chunky mobile-game button: dark outline, gradient body, top highlight, bottom bevel. */
export function buttonTexture(
  scene: Phaser.Scene, key: string, w: number, h: number, top: string, bottom: string, edge: string,
): void {
  canvasTexture(scene, key, w, h + 10, (ctx) => {
    const r = Math.min(28, h / 2.4);
    // drop shadow / bevel
    roundRectPath(ctx, 3, 10, w - 6, h - 4, r);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fill();
    // outline
    roundRectPath(ctx, 2, 2, w - 4, h - 4, r);
    ctx.fillStyle = '#0b0f0c';
    ctx.fill();
    // body
    const g = ctx.createLinearGradient(0, 6, 0, h - 6);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    roundRectPath(ctx, 7, 7, w - 14, h - 14, r - 4);
    ctx.fillStyle = g;
    ctx.fill();
    // inner edge
    ctx.lineWidth = 3;
    ctx.strokeStyle = edge;
    ctx.stroke();
    // gloss
    ctx.save();
    roundRectPath(ctx, 7, 7, w - 14, h - 14, r - 4);
    ctx.clip();
    const gl = ctx.createLinearGradient(0, 7, 0, h * 0.5);
    gl.addColorStop(0, 'rgba(255,255,255,0.38)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(12, 9, w - 24, h * 0.42);
    ctx.restore();
  });
}

/** Dark ornate panel with bone-coloured frame. */
export function panelTexture(scene: Phaser.Scene, key: string, w: number, h: number): void {
  canvasTexture(scene, key, w, h, (ctx) => {
    const r = 30;
    roundRectPath(ctx, 0, 0, w, h, r);
    ctx.fillStyle = '#060807';
    ctx.fill();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1d2a21');
    g.addColorStop(1, '#0c130f');
    roundRectPath(ctx, 6, 6, w - 12, h - 12, r - 5);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#8f8467';
    ctx.stroke();
    roundRectPath(ctx, 14, 14, w - 28, h - 28, r - 10);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(143,132,103,0.35)';
    ctx.stroke();
    // corner rivets
    for (const [x, y] of [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]]) {
      const rg = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 7);
      rg.addColorStop(0, '#f3e8c8');
      rg.addColorStop(1, '#5a5038');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
