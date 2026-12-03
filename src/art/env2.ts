import Phaser from 'phaser';
import { ArtDef, OUT, cel, svgDoc } from './svgkit';
import { canvasTexture } from '../core/textures';
import { mulberry32 } from '../core/rng';

const B = '#e6dcc0', BS = '#a8987a';

// ---------------------------------------------------------------- BONE FOREST decor
function boneTree(): ArtDef {
  const w = 140, h = 190;
  const trunk = 'M58 186 C62 150 60 110 52 80 C46 60 38 44 26 30 L36 26 C48 40 58 54 64 70 C70 50 78 34 92 20 L100 26 C86 44 78 64 76 86 C74 120 78 156 84 186 Z';
  const branches = `<path d="M60 100 C40 90 24 92 10 80 M74 120 C96 110 112 112 128 98 M66 70 C70 50 64 30 70 10" stroke="${OUT}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M60 100 C40 90 24 92 10 80 M74 120 C96 110 112 112 128 98 M66 70 C70 50 64 30 70 10" stroke="${B}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const skulls = `<circle cx="12" cy="82" r="7" fill="${B}" stroke="${OUT}" stroke-width="2.5"/><circle cx="10" cy="81" r="1.8" fill="${OUT}"/><circle cx="15" cy="81" r="1.8" fill="${OUT}"/>
    <path d="M128 98 L128 116" stroke="#3a3a3a" stroke-width="2"/><circle cx="128" cy="120" r="6" fill="${B}" stroke="${OUT}" stroke-width="2.5"/>`;
  const inner = `<path d="M0 0 L60 0 C56 60 58 120 64 190 L0 190 Z" fill="${BS}"/><path d="M62 90 C64 120 66 150 70 180" stroke="#8a7a5e" stroke-width="2.5" fill="none"/>`;
  return { name: 'd_bonetree', w, h, px: 70, py: 184, svg: svgDoc(w, h, branches + cel('btr', trunk, B, inner, 5) + skulls) };
}
function ribs(): ArtDef {
  const w = 120, h = 70;
  let s = `<path d="M10 62 C40 56 80 56 112 62" stroke="${OUT}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M10 62 C40 56 80 56 112 62" stroke="${B}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < 5; i++) {
    const x = 22 + i * 19;
    s += `<path d="M${x} 60 C${x - 10} 40 ${x - 4} 16 ${x + 10} ${8 + i * 2}" stroke="${OUT}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M${x} 60 C${x - 10} 40 ${x - 4} 16 ${x + 10} ${8 + i * 2}" stroke="${B}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  }
  return { name: 'd_ribs', w, h, px: 60, py: 62, svg: svgDoc(w, h, s) };
}
function grave(): ArtDef {
  const w = 64, h = 84;
  const d = 'M8 80 L8 30 C8 10 56 10 56 30 L56 80 Z';
  const inner = `<path d="M34 0 L64 0 L64 84 L36 84 Z" fill="#4a4e56"/><path d="M24 34 L40 34 M32 26 L32 50" stroke="#2e3036" stroke-width="4"/><path d="M14 22 C22 14 36 12 46 18" stroke="#9aa0aa" stroke-width="3" fill="none"/>
    <path d="M8 66 C20 60 30 70 44 62 L56 70 L56 84 L8 84 Z" fill="#3a5030" opacity="0.8"/>`;
  return { name: 'd_grave', w, h, px: 32, py: 80, svg: svgDoc(w, h, cel('gv', d, '#6a6e78', inner, 4)) };
}

// ---------------------------------------------------------------- CRIMSON CAVE decor
function stalag(): ArtDef {
  const w = 80, h = 130;
  const d = 'M10 126 C14 100 24 60 36 8 C40 4 44 6 46 12 C54 50 64 96 72 126 Z';
  const inner = `<path d="M40 0 L80 0 L80 130 L44 130 C48 90 44 50 40 0 Z" fill="#3a1c18"/><path d="M30 60 C34 40 36 26 38 16" stroke="#a0584a" stroke-width="3" fill="none"/>
    <path d="M20 110 L30 100 L26 120" stroke="#ff6a1a" stroke-width="2.5" fill="none"/>`;
  const small = cel('st2', 'M54 126 C58 112 62 98 66 84 C70 98 74 112 78 126 Z', '#6a3a32', '<rect x="66" y="80" width="20" height="50" fill="#3a1c18"/>', 3);
  return { name: 'd_stalag', w, h, px: 40, py: 124, svg: svgDoc(w, h, cel('st', d, '#6a3a32', inner, 4) + small) };
}
function crystal(): ArtDef {
  const w = 80, h = 90;
  const c = (pts: string, id: string, col: string) => cel(id, pts, col, `<path d="M0 0 L40 0 L40 90 L0 90 Z" fill="#ffffff" opacity="0.25"/>`, 3);
  return { name: 'd_crystal', w, h, px: 40, py: 84, svg: svgDoc(w, h,
    c('M28 86 L20 40 L34 8 L46 40 L40 86 Z', 'cr1', '#ff3a4a') + c('M44 86 L48 52 L62 30 L68 56 L56 86 Z', 'cr2', '#e02a3a') + c('M12 86 L8 62 L18 48 L28 66 L24 86 Z', 'cr3', '#ff5a6a') +
    `<path d="M34 12 L32 40" stroke="#ffd0d0" stroke-width="2.5"/>`) };
}
function lavaPool(): ArtDef {
  const w = 130, h = 60;
  const d = 'M8 30 C6 14 30 6 60 8 C96 8 124 16 122 32 C120 48 90 54 60 52 C30 52 10 46 8 30 Z';
  const inner = `<defs><radialGradient id="lv" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#fff2a0"/><stop offset="0.4" stop-color="#ffa030"/><stop offset="1" stop-color="#c8300c"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#lv)"/><ellipse cx="44" cy="24" rx="10" ry="4" fill="#fff8d0" opacity="0.8"/><circle cx="86" cy="34" r="4" fill="#ffe080"/>`;
  return { name: 'd_lava', w, h, px: 65, py: 30, svg: svgDoc(w, h, cel('lp', d, '#ff8a2a', inner, 6, '#1a0c08')) };
}

// ---------------------------------------------------------------- BLACK TEMPLE decor
function pillar(): ArtDef {
  const w = 80, h = 170;
  const d = 'M14 166 L14 30 L8 24 L8 12 L72 12 L72 24 L66 30 L66 120 L58 112 L60 140 L66 150 L66 166 Z';
  const inner = `<path d="M44 0 L80 0 L80 170 L46 170 Z" fill="#1c1a24"/><path d="M26 34 L26 160 M40 34 L40 160 M54 34 L54 120" stroke="#1c1a24" stroke-width="3"/>
    <path d="M10 14 L70 14" stroke="#6a6878" stroke-width="3"/><path d="M14 140 C24 132 34 146 46 136 L66 150 L66 170 L14 170 Z" fill="#2a3a2a" opacity="0.7"/>`;
  return { name: 'd_pillar', w, h, px: 40, py: 164, svg: svgDoc(w, h, cel('pl', d, '#3a3846', inner, 4.5) + `<path d="M30 70 L38 76 L34 88" stroke="#b070ff" stroke-width="2.5" fill="none"/>`) };
}
function candles(): ArtDef {
  const w = 70, h = 70;
  const c = (x: number, hh: number) => `<rect x="${x - 5}" y="${66 - hh}" width="10" height="${hh}" rx="3" fill="#e8dcc0" stroke="${OUT}" stroke-width="2.5"/>
    <path d="M${x - 5} ${70 - hh} C${x - 3} ${74 - hh} ${x + 3} ${74 - hh} ${x + 5} ${70 - hh}" fill="#d8ccb0"/>
    <path d="M${x} ${52 - hh + 12} C${x + 5} ${58 - hh + 12} ${x + 4} ${64 - hh + 12} ${x} ${66 - hh + 12} C${x - 4} ${64 - hh + 12} ${x - 5} ${58 - hh + 12} ${x} ${52 - hh + 12} Z" fill="#c070ff"/>
    <path d="M${x} ${57 - hh + 12} C${x + 2} ${60 - hh + 12} ${x + 2} ${63 - hh + 12} ${x} ${64 - hh + 12} C${x - 2} ${63 - hh + 12} ${x - 2} ${60 - hh + 12} ${x} ${57 - hh + 12} Z" fill="#fff"/>`;
  return { name: 'd_candles', w, h, px: 35, py: 66, svg: svgDoc(w, h, `<ellipse cx="35" cy="66" rx="30" ry="5" fill="#d8ccb0" opacity="0.6"/>` + c(18, 26) + c(52, 34) + c(34, 44)) };
}
function statue(): ArtDef {
  const w = 100, h = 140;
  const base = cel('sbs', 'M14 136 L14 110 L86 110 L86 136 Z', '#3a3846', '<rect x="50" y="100" width="40" height="40" fill="#1c1a24"/>', 4);
  const body = 'M26 110 C20 90 24 66 34 52 C40 44 60 44 66 52 C76 66 80 90 74 110 Z';
  const wings = `<path d="M34 60 C16 48 6 30 10 14 C20 26 26 30 34 34 Z M66 60 C84 48 94 30 90 14 C80 26 74 30 66 34 Z" fill="#2e2c38" stroke="${OUT}" stroke-width="3.5" stroke-linejoin="round"/>`;
  const head = cel('sh', 'M36 50 C32 34 42 24 50 24 C58 24 68 34 64 50 C60 56 40 56 36 50 Z', '#4a4856', '', 3.5) +
    `<path d="M38 30 L32 16 L44 26 Z M62 30 L68 16 L56 26 Z" fill="#4a4856" stroke="${OUT}" stroke-width="2.5"/><circle cx="44" cy="40" r="2.6" fill="#c070ff"/><circle cx="56" cy="40" r="2.6" fill="#c070ff"/>`;
  return { name: 'd_statue', w, h, px: 50, py: 134, svg: svgDoc(w, h, wings + base + cel('sb2', body, '#4a4856', '<rect x="52" y="40" width="40" height="80" fill="#2e2c38"/>', 4) + head) };
}
function runeCircle(): ArtDef {
  const w = 140, h = 80;
  let runes = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, x = 70 + Math.cos(a) * 52, y = 40 + Math.sin(a) * 26;
    runes += `<path d="M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x} ${y + 2}" stroke="#d8a0ff" stroke-width="2.4"/>`;
  }
  return { name: 'd_rune', w, h, px: 70, py: 40, svg: svgDoc(w, h, `<ellipse cx="70" cy="40" rx="64" ry="34" fill="none" stroke="#9a4dff" stroke-width="4"/>
    <ellipse cx="70" cy="40" rx="44" ry="22" fill="none" stroke="#9a4dff" stroke-width="2.5"/><path d="M70 18 L88 52 L52 52 Z" fill="none" stroke="#c070ff" stroke-width="2.5"/>${runes}`) };
}

export function env2Parts(): ArtDef[] {
  return [boneTree(), ribs(), grave(), stalag(), crystal(), lavaPool(), pillar(), candles(), statue(), runeCircle()];
}

// ---------------------------------------------------------------- ground tiles per region
export type GroundStyle = 'dirt' | 'rock' | 'tiles';

export function paintGround2(scene: Phaser.Scene, key: string, style: GroundStyle, seed: number): void {
  const S = 512;
  canvasTexture(scene, key, S, S, (ctx) => {
    const r = mulberry32(seed);
    const wrap = (x: number, y: number, rad: number, fn: (cx: number, cy: number) => void) => {
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const cx = x + ox, cy = y + oy;
        if (cx + rad < 0 || cy + rad < 0 || cx - rad > S || cy - rad > S) continue;
        fn(cx, cy);
      }
    };
    const blotch = (n: number, cols: string[], rmin: number, rmax: number) => {
      for (let i = 0; i < n; i++) {
        const x = r() * S, y = r() * S, rad = rmin + r() * (rmax - rmin), col = cols[Math.floor(r() * cols.length)];
        wrap(x, y, rad, (cx, cy) => {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00');
          ctx.fillStyle = g; ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        });
      }
    };
    if (style === 'dirt') {
      ctx.fillStyle = '#2a2a2e'; ctx.fillRect(0, 0, S, S);
      blotch(40, ['#1e1e24', '#34343a', '#2a2c34'], 30, 110);
      // bone fragments + pale roots
      for (let i = 0; i < 40; i++) {
        const x = r() * S, y = r() * S, l = 6 + r() * 14, a = r() * Math.PI;
        wrap(x, y, 20, (cx, cy) => {
          ctx.strokeStyle = '#0e0e10'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); ctx.stroke();
          ctx.strokeStyle = '#a8a090'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); ctx.stroke();
        });
      }
      for (let i = 0; i < 60; i++) {
        const x = r() * S, y = r() * S;
        wrap(x, y, 16, (cx, cy) => {
          ctx.strokeStyle = r() < 0.5 ? '#4a4a3e' : '#3a3c34'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 3, cy - 6, cx + 6, cy - 12); ctx.stroke();
        });
      }
    } else if (style === 'rock') {
      ctx.fillStyle = '#2a1614'; ctx.fillRect(0, 0, S, S);
      blotch(40, ['#1c0e0c', '#3a201c', '#341a16'], 30, 110);
      // glowing cracks
      for (let i = 0; i < 9; i++) {
        let x = r() * S, y = r() * S;
        const pts: [number, number][] = [[x, y]];
        for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; pts.push([x, y]); }
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
          ctx.beginPath(); pts.forEach(([px, py], j) => (j ? ctx.lineTo(px + ox, py + oy) : ctx.moveTo(px + ox, py + oy)));
          ctx.strokeStyle = 'rgba(255,90,20,0.35)'; ctx.lineWidth = 7; ctx.stroke();
          ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      for (let i = 0; i < 70; i++) {
        const x = r() * S, y = r() * S, rad = 2 + r() * 5;
        wrap(x, y, rad + 2, (cx, cy) => {
          ctx.fillStyle = '#120806'; ctx.beginPath(); ctx.ellipse(cx, cy + 1.5, rad + 1, rad * 0.7 + 1, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#4a2a24'; ctx.beginPath(); ctx.ellipse(cx, cy, rad, rad * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        });
      }
    } else {
      // temple flagstones
      ctx.fillStyle = '#121018'; ctx.fillRect(0, 0, S, S);
      const T = 64;
      for (let ty = 0; ty < S; ty += T) for (let tx = 0; tx < S; tx += T) {
        const off = (ty / T) % 2 ? T / 2 : 0;
        const x = tx + off;
        const shade = 22 + Math.floor(r() * 12);
        for (const ox of [-S, 0]) {
          ctx.fillStyle = `rgb(${shade + 4},${shade},${shade + 10})`;
          ctx.fillRect(x + ox + 2, ty + 2, T - 4, T - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + ox + 2, ty + 2, T - 4, 4);
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + ox + 2, ty + T - 8, T - 4, 6);
        }
      }
      blotch(26, ['#0a0810', '#2a1a3a'], 30, 100);
      for (let i = 0; i < 14; i++) {
        const x = r() * S, y = r() * S;
        wrap(x, y, 20, (cx, cy) => {
          ctx.strokeStyle = '#06050a'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 8, cy + 6); ctx.lineTo(cx + 6, cy + 16); ctx.stroke();
        });
      }
    }
  });
}

/** Swirling gate that opens after a boss dies. */
export function paintPortal(scene: Phaser.Scene): void {
  canvasTexture(scene, 'portal', 256, 256, (ctx, S) => {
    const c = S / 2;
    const g = ctx.createRadialGradient(c, c, 4, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(200,255,200,0.9)');
    g.addColorStop(0.6, 'rgba(60,200,120,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.6 - i * 0.1})`; ctx.lineWidth = 6 - i;
      ctx.beginPath();
      for (let t = 0; t < 1; t += 0.02) {
        const a = t * Math.PI * 3 + i * (Math.PI * 2 / 5), rr = 20 + t * 100;
        const x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr;
        if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** Projectile: bright core + soft halo (white, tinted per enemy). Telegraph decals. */
export function paintCombatFx(scene: Phaser.Scene): void {
  canvasTexture(scene, 'proj', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
  canvasTexture(scene, 'tele-ring', 256, 256, (ctx, S) => {
    const c = S / 2;
    ctx.fillStyle = 'rgba(255,40,30,0.18)'; ctx.beginPath(); ctx.arc(c, c, c - 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,60,40,0.95)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c, c, c - 6, 0, Math.PI * 2); ctx.stroke();
  });
  canvasTexture(scene, 'tele-fill', 256, 256, (ctx, S) => {
    const c = S / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,60,40,0.15)'); g.addColorStop(0.85, 'rgba(255,60,40,0.4)'); g.addColorStop(1, 'rgba(255,90,60,0.7)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, c - 6, 0, Math.PI * 2); ctx.fill();
  });
  canvasTexture(scene, 'tele-rect', 64, 64, (ctx) => {
    ctx.fillStyle = 'rgba(255,40,30,0.25)'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(255,60,40,0.95)'; ctx.fillRect(0, 0, 64, 4); ctx.fillRect(0, 60, 64, 4);
  });
  canvasTexture(scene, 'flake', 16, 16, (ctx) => {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(8, 8, 6, 3, 0.5, 0, Math.PI * 2); ctx.fill();
  });
}
