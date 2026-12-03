import Phaser from 'phaser';
import { ArtDef, OUT, cel, svgDoc } from './svgkit';
import { canvasTexture } from '../core/textures';
import { mulberry32 } from '../core/rng';

// ------------------------------------------------------------------ decor (SVG -> atlas)
function reeds(): ArtDef {
  const w = 70, h = 100;
  let s = '';
  const r = mulberry32(3);
  for (let i = 0; i < 9; i++) {
    const x = 14 + r() * 42, top = 10 + r() * 40, bend = (r() - 0.5) * 24;
    const col = i % 3 === 0 ? '#5e7a3a' : i % 3 === 1 ? '#3f5a2a' : '#7a9448';
    s += `<path d="M${x} 96 Q${x + bend * 0.3} ${(96 + top) / 2} ${x + bend} ${top}" stroke="${OUT}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M${x} 96 Q${x + bend * 0.3} ${(96 + top) / 2} ${x + bend} ${top}" stroke="${col}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    if (i % 3 === 0) s += `<rect x="${x + bend - 4}" y="${top - 2}" width="8" height="20" rx="4" fill="#5a3a22" stroke="${OUT}" stroke-width="2.5" transform="rotate(${bend * 0.8} ${x + bend} ${top + 8})"/>`;
  }
  return { name: 'd_reeds', w, h, px: 35, py: 94, svg: svgDoc(w, h, s) };
}

function rock(): ArtDef {
  const w = 90, h = 64;
  const d = 'M8 54 C4 40 14 22 30 16 C44 8 64 10 76 22 C86 32 88 46 82 56 C64 62 26 62 8 54 Z';
  const inner = `<path d="M0 44 C24 54 60 54 90 42 L90 64 L0 64 Z" fill="#2e3532"/>
    <path d="M28 18 C42 12 60 14 70 24 C56 22 42 24 30 30 Z" fill="#7d8a84"/>
    <path d="M10 30 C20 20 34 14 44 14 C36 22 28 28 20 40 Z" fill="#4e7a3a" opacity="0.9"/>
    <path d="M50 30 L58 40 L54 48" stroke="#2e3532" stroke-width="2" fill="none"/>`;
  return { name: 'd_rock', w, h, px: 45, py: 54, svg: svgDoc(w, h, cel('rk', d, '#56605b', inner, 4)) };
}

function mushrooms(): ArtDef {
  const w = 70, h = 60;
  const m = (x: number, y: number, s: number, id: string) => {
    const stem = `<path d="M${x - 4 * s} ${y} L${x - 3 * s} ${y - 16 * s} L${x + 3 * s} ${y - 16 * s} L${x + 4 * s} ${y} Z" fill="#d8e8c8" stroke="${OUT}" stroke-width="2.5"/>`;
    const cap = `M${x - 14 * s} ${y - 14 * s} C${x - 14 * s} ${y - 28 * s} ${x + 14 * s} ${y - 28 * s} ${x + 14 * s} ${y - 14 * s} C${x + 6 * s} ${y - 11 * s} ${x - 6 * s} ${y - 11 * s} ${x - 14 * s} ${y - 14 * s} Z`;
    return stem + cel(id, cap, '#5affa0', `<path d="M${x - 16 * s} ${y - 16 * s} L${x + 16 * s} ${y - 16 * s} L${x + 16 * s} ${y} L${x - 16 * s} ${y} Z" fill="#1fa86a"/><circle cx="${x - 4 * s}" cy="${y - 22 * s}" r="${2.5 * s}" fill="#eafff0"/><circle cx="${x + 6 * s}" cy="${y - 19 * s}" r="${1.8 * s}" fill="#eafff0"/>`, 2.5);
  };
  return { name: 'd_shroom', w, h, px: 35, py: 54, svg: svgDoc(w, h, m(48, 56, 0.8, 'm1') + m(26, 56, 1.2, 'm2') + m(56, 58, 0.55, 'm3')) };
}

function skull(): ArtDef {
  const w = 70, h = 46;
  const bone = (x1: number, y1: number, x2: number, y2: number) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="#e2d6b4" stroke-width="5" stroke-linecap="round"/>`;
  const sk = 'M22 30 C14 30 12 18 18 12 C24 4 40 4 46 12 C50 18 48 28 42 30 L40 38 L26 38 Z';
  const body = bone(6, 40, 62, 30) + bone(50, 42, 64, 18) +
    cel('sk', sk, '#e8dcbc', `<path d="M10 24 C20 30 40 30 52 24 L52 40 L10 40 Z" fill="#b8a880"/>`, 3.5) +
    `<ellipse cx="26" cy="20" rx="5" ry="5.5" fill="${OUT}"/><ellipse cx="39" cy="20" rx="5" ry="5.5" fill="${OUT}"/><path d="M31 26 L33 30 L35 26 Z" fill="${OUT}"/>
     <path d="M28 33 L28 38 M33 33 L33 38 M38 33 L38 38" stroke="${OUT}" stroke-width="1.6"/>`;
  return { name: 'd_skull', w, h, px: 35, py: 38, svg: svgDoc(w, h, body) };
}

function stump(): ArtDef {
  const w = 110, h = 100;
  const d = 'M22 92 C26 80 30 60 30 40 C30 30 26 22 30 14 L40 22 L44 8 L54 20 L64 6 L68 24 L80 16 C78 30 76 44 78 60 C80 76 86 86 96 92 C70 98 40 98 22 92 Z';
  const roots = `<path d="M24 92 C14 92 6 96 2 98 M92 92 C100 92 106 96 108 98" stroke="${OUT}" stroke-width="10" stroke-linecap="round"/><path d="M24 92 C14 92 6 96 2 98 M92 92 C100 92 106 96 108 98" stroke="#3a2a1e" stroke-width="5" stroke-linecap="round"/>`;
  const inner = `<path d="M0 0 L44 0 C40 40 40 70 48 100 L0 100 Z" fill="#2a1e15"/>
    <path d="M56 30 C58 50 58 70 62 90 M68 34 C68 50 70 70 74 88 M42 40 C42 56 42 72 44 90" stroke="#1d150f" stroke-width="2.5" fill="none"/>
    <path d="M62 26 C66 40 68 56 70 70" stroke="#6a5038" stroke-width="3" fill="none"/>
    <path d="M30 40 C40 46 50 44 58 50 C50 56 40 54 30 60 Z" fill="#4e7a3a" opacity="0.8"/>`;
  return { name: 'd_stump', w, h, px: 58, py: 94, svg: svgDoc(w, h, roots + cel('st', d, '#4a3726', inner, 4.5)) };
}

function lily(): ArtDef {
  const w = 60, h = 34;
  const body = `<path d="M30 17 L56 12 C58 24 44 32 30 32 C14 32 2 26 4 16 C6 6 20 2 30 2 C40 2 50 4 54 8 Z" fill="#2f6a3a" stroke="${OUT}" stroke-width="3"/>
  <path d="M30 17 L10 12 M30 17 L20 28 M30 17 L42 28" stroke="#1d4a26" stroke-width="2"/>
  <circle cx="20" cy="10" r="5" fill="#f0c8e0" stroke="${OUT}" stroke-width="2"/><circle cx="20" cy="10" r="2" fill="#ffe680"/>`;
  return { name: 'd_lily', w, h, px: 30, py: 17, svg: svgDoc(w, h, body) };
}

export function envParts(): ArtDef[] {
  return [reeds(), rock(), mushrooms(), skull(), stump(), lily()];
}

// ------------------------------------------------------------------ canvas-painted textures
/** Seamless swamp ground: every element is drawn 9 times with wrap offsets so edges tile perfectly. */
export function paintGroundTile(scene: Phaser.Scene, key: string, size = 512, seed = 7, pal = {
  base: '#18261c', dark: '#101c14', light: '#1f3024', moss: '#213426', mossLt: '#283e2c', water: '#0c1818', pebble: '#323d38',
}): void {
  canvasTexture(scene, key, size, size, (ctx, S) => {
    const r = mulberry32(seed);
    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, S, S);
    const wrapDraw = (x: number, y: number, rad: number, fn: (cx: number, cy: number) => void) => {
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const cx = x + ox, cy = y + oy;
        if (cx + rad < 0 || cy + rad < 0 || cx - rad > S || cy - rad > S) continue;
        fn(cx, cy);
      }
    };
    // large soft value blotches
    for (let i = 0; i < 40; i++) {
      const x = r() * S, y = r() * S, rad = 30 + r() * 90, col = r() < 0.5 ? pal.dark : pal.light;
      wrapDraw(x, y, rad, (cx, cy) => {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, col + 'aa');
        g.addColorStop(1, col + '00');
        ctx.fillStyle = g;
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      });
    }
    // murky puddles
    for (let i = 0; i < 4; i++) {
      const x = r() * S, y = r() * S, rx = 30 + r() * 30, ry = rx * 0.5;
      wrapDraw(x, y, rx + 6, (cx, cy) => {
        ctx.fillStyle = '#0a1210';
        ctx.beginPath(); ctx.ellipse(cx, cy + 3, rx + 4, ry + 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.water;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(150,220,190,0.18)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx - rx * 0.2, cy - ry * 0.3, rx * 0.5, ry * 0.3, 0, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
      });
    }
    // moss patches
    for (let i = 0; i < 14; i++) {
      const x = r() * S, y = r() * S, rad = 14 + r() * 30;
      wrapDraw(x, y, rad, (cx, cy) => {
        ctx.fillStyle = pal.moss;
        ctx.beginPath();
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2, rr = rad * (0.7 + ((k * 37) % 10) / 25);
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.6;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = pal.mossLt;
        ctx.beginPath(); ctx.ellipse(cx - rad * 0.2, cy - rad * 0.15, rad * 0.45, rad * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      });
    }
    // grass tufts
    for (let i = 0; i < 60; i++) {
      const x = r() * S, y = r() * S, n = 3 + Math.floor(r() * 4), hgt = 6 + r() * 10;
      const col = r() < 0.5 ? '#3a5530' : '#2c4426';
      wrapDraw(x, y, 20, (cx, cy) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let k = 0; k < n; k++) {
          const dx = (k - n / 2) * 3;
          ctx.beginPath(); ctx.moveTo(cx + dx, cy); ctx.quadraticCurveTo(cx + dx, cy - hgt * 0.6, cx + dx * 2.2, cy - hgt); ctx.stroke();
        }
      });
    }
    // pebbles
    for (let i = 0; i < 70; i++) {
      const x = r() * S, y = r() * S, rad = 1.5 + r() * 4;
      wrapDraw(x, y, rad + 2, (cx, cy) => {
        ctx.fillStyle = '#0b120e';
        ctx.beginPath(); ctx.ellipse(cx, cy + 1.5, rad + 1, rad * 0.7 + 1, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.pebble;
        ctx.beginPath(); ctx.ellipse(cx, cy, rad, rad * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      });
    }
  });
}

/** Thick crescent swoosh, bright leading edge fading to transparent tail. White, tinted per weapon. */
export function paintSwoosh(scene: Phaser.Scene, key: string): void {
  const S = 256;
  canvasTexture(scene, key, S, S, (ctx) => {
    const cx = S / 2, cy = S / 2;
    const steps = 90, arc = Math.PI * 1.1; // sweep from -arc/2 (tail) to +arc/2 (head)
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const a0 = -arc / 2 + arc * t, a1 = a0 + arc / steps + 0.01;
      const outer = S * 0.48;
      const thick = S * (0.05 + 0.3 * Math.pow(t, 1.4)) * (t > 0.92 ? (1 - (t - 0.92) / 0.08) * 0.7 + 0.3 : 1);
      const inner = outer - thick;
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, Math.pow(t, 1.3) * 1.1)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, outer, a0, a1);
      ctx.arc(cx, cy, inner, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }
    // bright rim on the outer edge
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, S * 0.475, arc * 0.1, arc / 2 - 0.05); ctx.stroke();
  });
}

export function paintHitStar(scene: Phaser.Scene, key: string): void {
  canvasTexture(scene, key, 128, 128, (ctx) => {
    ctx.translate(64, 64);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 60);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,230,0.9)');
    g.addColorStop(1, 'rgba(255,255,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    const n = 8;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2;
      const rr = i % 2 === 0 ? (i % 4 === 0 ? 62 : 44) : 12;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  });
}

/** Dark overlay with a soft hole in the middle = "light around the character". */
export function paintDarkness(scene: Phaser.Scene, key: string): void {
  canvasTexture(scene, key, 512, 512, (ctx, S) => {
    const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.08, S / 2, S / 2, S * 0.5);
    g.addColorStop(0, 'rgba(3,8,6,0)');
    g.addColorStop(0.3, 'rgba(3,8,6,0.18)');
    g.addColorStop(0.6, 'rgba(3,8,6,0.62)');
    g.addColorStop(1, 'rgba(3,8,6,0.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  });
}

export function paintOrb(scene: Phaser.Scene, key: string): void {
  canvasTexture(scene, key, 40, 40, (ctx) => {
    const g = ctx.createRadialGradient(17, 16, 1, 20, 20, 14);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#c8ffb0');
    g.addColorStop(1, '#2fb84a');
    ctx.fillStyle = '#0c1a10';
    ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(34, 20); ctx.lineTo(20, 38); ctx.lineTo(6, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(30, 20); ctx.lineTo(20, 34); ctx.lineTo(10, 20); ctx.closePath(); ctx.fill();
  });
}
