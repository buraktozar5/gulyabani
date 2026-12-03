import { mulberry32 } from '../core/rng';

export const OUT = '#140d09';

export interface ArtDef {
  name: string;
  /** viewBox width/height (art units) */
  w: number;
  h: number;
  svg: string;
  /** pivot in art units (becomes the sprite origin) */
  px: number;
  py: number;
}

/** Wrap content in a full SVG document. */
export function svgDoc(w: number, h: number, body: string, vx = 0, vy = 0): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vx} ${vy} ${w} ${h}">${body}</svg>`;
}

/**
 * Cel-shaded shape: base fill, clipped inner detail (shadow/light/rim), thick dark outline on top.
 */
export function cel(id: string, d: string, base: string, inner: string, stroke = 5, outline = OUT): string {
  return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>
<path d="${d}" fill="${base}"/>
<g clip-path="url(#${id})">${inner}</g>
<path d="${d}" fill="none" stroke="${outline}" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

type P = [number, number];

function bez(p0: P, p1: P, p2: P, p3: P, t: number): P {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

/**
 * Shaggy fur strip along a cubic bezier: smooth inner edge, spiky outer edge pointing along the normal.
 * Returns a closed path.
 */
export function furStrip(p0: P, p1: P, p2: P, p3: P, opts: { n: number; len: number; thick: number; seed: number; side?: 1 | -1; sweep?: number }): string {
  const rnd = mulberry32(opts.seed);
  const side = opts.side ?? 1;
  const sweep = opts.sweep ?? 0.6;
  const inner: P[] = [];
  const outer: string[] = [];
  const N = opts.n;
  for (let i = 0; i <= N; i++) inner.push(bez(p0, p1, p2, p3, i / N));
  let d = `M${inner[0][0].toFixed(1)} ${inner[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const a = inner[i], b = inner[i + 1];
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const L = Math.hypot(tx, ty) || 1;
    const nx = (-ty / L) * side, ny = (tx / L) * side;
    const k = 0.6 + rnd() * 0.7;
    const len = opts.len * k * Math.sin(Math.PI * Math.min(1, (i + 0.5) / N * 1.05)) + opts.thick;
    // spike tip leans backwards along the strip (sweep)
    const tipX = (a[0] + b[0]) / 2 + nx * len - (tx / L) * len * sweep;
    const tipY = (a[1] + b[1]) / 2 + ny * len - (ty / L) * len * sweep;
    const midX = a[0] + nx * opts.thick, midY = a[1] + ny * opts.thick;
    outer.push(`Q${midX.toFixed(1)} ${midY.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)} Q${(b[0] + nx * opts.thick * 0.5).toFixed(1)} ${(b[1] + ny * opts.thick * 0.5).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`);
  }
  d += ' ' + outer.join(' ');
  // back along inner edge (slightly inset) to close
  for (let i = N; i >= 0; i--) {
    const p = inner[i];
    d += ` L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  }
  return d + ' Z';
}

/** Short curved fur hatching strokes scattered in a rectangle (for texture). */
export function furHatch(x: number, y: number, w: number, h: number, n: number, color: string, seed: number, width = 2, len = 9, angle = -0.5): string {
  const rnd = mulberry32(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w, py = y + rnd() * h;
    const a = angle + (rnd() - 0.5) * 0.6;
    const l = len * (0.6 + rnd() * 0.6);
    const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l;
    const cx = (px + ex) / 2 + Math.sin(a) * 3, cy = (py + ey) / 2 - Math.cos(a) * 3;
    s += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;
  }
  return s;
}
