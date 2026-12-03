import { mulberry32 } from './rng';

/** Procedurally painted swamp backdrop for the title screen (Canvas2D, layered silhouettes + fog). */
export function paintSwampBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rnd = mulberry32(1337);

  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0a1a1c');
  sky.addColorStop(0.35, '#0f2a26');
  sky.addColorStop(0.62, '#0b1c17');
  sky.addColorStop(1, '#040807');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // moon + halo
  const mx = w * 0.72, my = h * 0.16;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, w * 0.6);
  halo.addColorStop(0, 'rgba(190,255,200,0.35)');
  halo.addColorStop(0.2, 'rgba(120,200,150,0.12)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  const moon = ctx.createRadialGradient(mx - 14, my - 14, 4, mx, my, 62);
  moon.addColorStop(0, '#f6ffe8');
  moon.addColorStop(0.7, '#cfe8c4');
  moon.addColorStop(1, '#9fc4a0');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(mx, my, 60, 0, Math.PI * 2);
  ctx.fill();
  // craters
  ctx.fillStyle = 'rgba(120,150,120,0.25)';
  for (const [dx, dy, r] of [[-18, -10, 12], [16, 14, 9], [6, -26, 6], [-6, 22, 7]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill();
  }

  // stars
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w, y = rnd() * h * 0.45;
    ctx.fillStyle = `rgba(220,255,230,${0.2 + rnd() * 0.6})`;
    ctx.fillRect(x, y, rnd() < 0.15 ? 2 : 1, rnd() < 0.15 ? 2 : 1);
  }

  const layers = [
    { base: h * 0.62, color: '#123029', fog: 'rgba(90,150,120,0.16)', scale: 0.55, count: 7 },
    { base: h * 0.70, color: '#0b2019', fog: 'rgba(70,130,100,0.18)', scale: 0.8, count: 5 },
    { base: h * 0.80, color: '#050f0b', fog: 'rgba(50,100,80,0.20)', scale: 1.15, count: 4 },
  ];

  for (const L of layers) {
    // ground mound
    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, L.base);
    for (let x = 0; x <= w; x += 40) ctx.lineTo(x, L.base - Math.sin(x * 0.01 + L.scale * 7) * 18 * L.scale - rnd() * 8);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    // trees
    for (let i = 0; i < L.count; i++) {
      const x = (i + 0.2 + rnd() * 0.6) * (w / L.count);
      drawDeadTree(ctx, rnd, x, L.base + 6, (240 + rnd() * 160) * L.scale, (16 + rnd() * 8) * L.scale, L.color);
    }
    // reeds
    ctx.strokeStyle = L.color;
    for (let i = 0; i < 40 * L.scale; i++) {
      const x = rnd() * w, hh = (20 + rnd() * 40) * L.scale;
      ctx.lineWidth = 2 * L.scale;
      ctx.beginPath();
      ctx.moveTo(x, L.base + 10);
      ctx.quadraticCurveTo(x + (rnd() - 0.5) * 10, L.base - hh * 0.5, x + (rnd() - 0.5) * 18, L.base - hh);
      ctx.stroke();
    }
    // fog band
    const fg = ctx.createLinearGradient(0, L.base - 120 * L.scale, 0, L.base + 40);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.7, L.fog);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, L.base - 120 * L.scale, w, 160 * L.scale);
  }

  // swamp water with moon reflection
  const wy = h * 0.86;
  const water = ctx.createLinearGradient(0, wy, 0, h);
  water.addColorStop(0, '#0d2420');
  water.addColorStop(1, '#030605');
  ctx.fillStyle = water;
  ctx.fillRect(0, wy, w, h - wy);
  for (let i = 0; i < 26; i++) {
    const y = wy + 8 + i * ((h - wy) / 26);
    const len = (60 - i * 1.8) * (0.6 + rnd() * 0.8);
    ctx.fillStyle = `rgba(190,255,200,${0.22 - i * 0.007})`;
    ctx.fillRect(mx - len / 2 + (rnd() - 0.5) * 20, y, len, 2);
  }
  // lily pads
  for (let i = 0; i < 9; i++) {
    const x = rnd() * w, y = wy + 20 + rnd() * (h - wy - 30);
    ctx.fillStyle = '#16362a';
    ctx.beginPath();
    ctx.ellipse(x, y, 18 + rnd() * 12, 6 + rnd() * 3, 0, 0.3, Math.PI * 2);
    ctx.lineTo(x, y);
    ctx.fill();
  }
}

function drawDeadTree(ctx: CanvasRenderingContext2D, rnd: () => number, x: number, y: number, height: number, width: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  // roots
  for (let i = 0; i < 4; i++) {
    const dir = i < 2 ? -1 : 1;
    ctx.lineWidth = width * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y - width);
    ctx.quadraticCurveTo(x + dir * width * 1.5, y - width * 0.3, x + dir * width * (2 + rnd() * 1.5), y + 6);
    ctx.stroke();
  }
  branch(ctx, rnd, x, y, -Math.PI / 2 + (rnd() - 0.5) * 0.2, height, width, 0);
}

function branch(ctx: CanvasRenderingContext2D, rnd: () => number, x: number, y: number, ang: number, len: number, wid: number, depth: number): void {
  const segs = 4;
  let cx = x, cy = y, a = ang;
  const sl = len / segs;
  for (let s = 0; s < segs; s++) {
    a += (rnd() - 0.5) * 0.45;
    const nx = cx + Math.cos(a) * sl, ny = cy + Math.sin(a) * sl;
    const w = wid * (1 - (s / segs) * 0.6);
    ctx.lineWidth = Math.max(1, w);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    // hanging moss
    if (depth >= 1 && rnd() < 0.35) {
      ctx.lineWidth = 1.2;
      const ml = 20 + rnd() * 50;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.bezierCurveTo(nx + 4, ny + ml * 0.3, nx - 4, ny + ml * 0.6, nx + (rnd() - 0.5) * 6, ny + ml);
      ctx.stroke();
    }
    if (depth < 3 && s >= 1 && rnd() < 0.55) {
      const side = rnd() < 0.5 ? -1 : 1;
      branch(ctx, rnd, nx, ny, a + side * (0.5 + rnd() * 0.6), len * (0.35 + rnd() * 0.25), w * 0.55, depth + 1);
    }
    cx = nx; cy = ny;
  }
}
