import { ArtDef, OUT, cel, svgDoc } from './svgkit';

function coin(): ArtDef {
  const w = 30, h = 30;
  const body = `<circle cx="15" cy="15" r="12" fill="#ffc94a" stroke="${OUT}" stroke-width="3"/>
  <circle cx="15" cy="15" r="7.5" fill="none" stroke="#c88a1a" stroke-width="2.5"/>
  <path d="M8 9 C11 6 15 5 19 6" stroke="#fff6c8" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  return { name: 'i_coin', w, h, px: 15, py: 15, svg: svgDoc(w, h, body) };
}

function meat(): ArtDef {
  const w = 46, h = 34;
  const d = 'M6 18 C6 8 18 3 28 6 C38 9 40 20 34 27 C28 33 14 33 8 27 C6 24 6 21 6 18 Z';
  const body = `<path d="M30 20 L42 12" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/><path d="M30 20 L42 12" stroke="#efe5c8" stroke-width="4" stroke-linecap="round"/>
  <circle cx="43" cy="9" r="4" fill="#efe5c8" stroke="${OUT}" stroke-width="2.5"/><circle cx="45" cy="14" r="3.5" fill="#efe5c8" stroke="${OUT}" stroke-width="2.5"/>` +
    cel('mt', d, '#c4523e', `<path d="M0 22 C14 30 30 28 40 20 L40 34 L0 34 Z" fill="#8a2e22"/><ellipse cx="17" cy="12" rx="6" ry="3" fill="#ff9a7a"/>`, 3.5);
  return { name: 'i_meat', w, h, px: 22, py: 18, svg: svgDoc(w, h, body) };
}

function link(): ArtDef {
  const w = 20, h = 30;
  const body = `<rect x="3" y="3" width="14" height="24" rx="7" fill="none" stroke="${OUT}" stroke-width="7"/>
  <rect x="3" y="3" width="14" height="24" rx="7" fill="none" stroke="#9aa3a8" stroke-width="3.5"/>
  <path d="M6 9 C6 6 8 5 10 5" stroke="#e8eef0" stroke-width="2" fill="none"/>`;
  return { name: 'i_link', w, h, px: 10, py: 15, svg: svgDoc(w, h, body) };
}

function linkSide(): ArtDef {
  const w = 12, h = 30;
  const body = `<rect x="3" y="2" width="6" height="26" rx="3" fill="#7d868c" stroke="${OUT}" stroke-width="3"/><path d="M5 6 L5 20" stroke="#e8eef0" stroke-width="1.5"/>`;
  return { name: 'i_link2', w, h, px: 6, py: 15, svg: svgDoc(w, h, body) };
}

function hook(): ArtDef {
  const w = 48, h = 60;
  const d = 'M22 4 L28 4 L28 34 C28 44 34 48 40 44 C42 40 40 36 38 34 L46 30 C50 40 46 54 34 56 C20 58 16 46 18 34 L22 34 Z';
  const body = `<circle cx="25" cy="6" r="5" fill="none" stroke="${OUT}" stroke-width="5"/><circle cx="25" cy="6" r="5" fill="none" stroke="#9aa3a8" stroke-width="2.5"/>` +
    cel('hk', d, '#8d969c', `<path d="M24 4 L24 40 C24 50 32 52 38 48" stroke="#e8eef0" stroke-width="2.5" fill="none"/><path d="M28 34 C28 44 34 48 40 44 L50 60 L10 60 Z" fill="#5a6166" opacity="0.6"/>`, 3.5) +
    `<path d="M38 34 L46 30 L44 38 Z" fill="#dfe6ea" stroke="${OUT}" stroke-width="2"/>` +
    cel('hk2', 'M18 34 L10 28 L14 40 Z', '#8d969c', '', 2.5);
  return { name: 'i_hook', w, h, px: 25, py: 8, svg: svgDoc(w, h, body) };
}

function splat(): ArtDef {
  const w = 120, h = 70;
  let blobs = '';
  const pts = [[60, 35, 34, 20], [26, 30, 12, 8], [96, 40, 14, 9], [40, 56, 10, 6], [84, 16, 9, 6], [18, 50, 6, 4], [104, 58, 6, 4], [70, 8, 5, 3]];
  for (const [x, y, rx, ry] of pts) blobs += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
  const body = `<g fill="#ffffff">${blobs}</g>`;
  return { name: 'fx_splat', w, h, px: 60, py: 35, svg: svgDoc(w, h, body) };
}

function chunk(): ArtDef {
  const w = 20, h = 20;
  return { name: 'fx_chunk', w, h, px: 10, py: 10, svg: svgDoc(w, h, `<path d="M3 10 C3 4 9 2 13 4 C18 6 18 13 14 16 C10 19 4 17 3 10 Z" fill="#ffffff" stroke="${OUT}" stroke-width="2.5"/>`) };
}

export function itemParts(): ArtDef[] {
  return [coin(), meat(), link(), linkSide(), hook(), splat(), chunk()];
}
