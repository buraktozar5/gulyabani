import { ArtDef, OUT, cel, svgDoc } from './svgkit';

/**
 * Weapons are drawn blade-up, handle down. Pivot = grip point (where the fist closes).
 * `trail` colours the swing swoosh; `glow` adds an additive aura; `particles` adds a per-weapon effect.
 */
export interface WeaponInfo {
  id: string;
  frame: string;
  nameTr: string;
  nameEn: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  trail: number;
  trailAlpha: number;
  glow?: number;
  particles?: 'embers' | 'souls' | 'violet';
  /** display scale relative to rig */
  scale: number;
}

export const WEAPONS: WeaponInfo[] = [
  { id: 'cleaver', frame: 'w_cleaver', nameTr: 'Paslı Satır', nameEn: 'Rusty Cleaver', rarity: 'common', trail: 0xffffff, trailAlpha: 0.85, scale: 1 },
  { id: 'boneaxe', frame: 'w_boneaxe', nameTr: 'Kemik Balta', nameEn: 'Bone Axe', rarity: 'common', trail: 0xf3ead0, trailAlpha: 0.85, scale: 1 },
  { id: 'flail', frame: 'w_mace', nameTr: 'Zincirli Gürz', nameEn: 'Chain Mace', rarity: 'rare', trail: 0x8fd0ff, trailAlpha: 0.9, scale: 1 },
  { id: 'emberblade', frame: 'w_ember', nameTr: 'Kor Kılıç', nameEn: 'Ember Blade', rarity: 'epic', trail: 0xff7a2a, trailAlpha: 1, glow: 0xff6a1a, particles: 'embers', scale: 1 },
  { id: 'scythe', frame: 'w_scythe', nameTr: 'Tapınak Tırpanı', nameEn: 'Temple Scythe', rarity: 'epic', trail: 0xb05cff, trailAlpha: 1, glow: 0x9a4dff, particles: 'violet', scale: 1.05 },
  { id: 'soulreaper', frame: 'w_reaper', nameTr: 'Ruh Biçen', nameEn: 'Soul Reaper', rarity: 'legendary', trail: 0x6affd8, trailAlpha: 1, glow: 0x3dffc4, particles: 'souls', scale: 1.08 },
];

const wood = (x: number, y: number, w: number, h: number) => cel(`wd${x}${y}`, `M${x} ${y} h${w} v${h} h${-w} Z`, '#6b4426',
  `<rect x="${x}" y="${y}" width="${w * 0.35}" height="${h}" fill="#8a5a33"/><rect x="${x + w * 0.65}" y="${y}" width="${w * 0.35}" height="${h}" fill="#45291a"/>`, 3.5);
const wrap = (x: number, y: number, w: number, n: number, gap = 7) => {
  let s = '';
  for (let i = 0; i < n; i++) s += `<path d="M${x - 1} ${y + i * gap} L${x + w + 1} ${y + i * gap + 4} L${x + w + 1} ${y + i * gap + 9} L${x - 1} ${y + i * gap + 5} Z" fill="#3b2a1e" stroke="${OUT}" stroke-width="1.6"/><path d="M${x} ${y + i * gap + 1} L${x + w} ${y + i * gap + 5}" stroke="#7a5a3e" stroke-width="1.4"/>`;
  return s;
};

function cleaver(): ArtDef {
  const w = 72, h = 150;
  const blade = 'M14 8 C26 4 50 4 62 8 L66 14 L62 22 L67 30 L62 40 L66 50 L61 60 L64 72 L58 92 C48 98 30 98 18 94 L16 60 Z';
  const inner = `
    <defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a5f63"/><stop offset="0.55" stop-color="#9aa1a5"/><stop offset="1" stop-color="#d9dfe2"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#mg)"/>
    <path d="M10 0 L24 0 L24 100 L10 100 Z" fill="#3e4245"/>
    <path d="M56 6 L70 12 L66 96 L54 96 Z" fill="#f4f8fa" opacity="0.75"/>
    <ellipse cx="34" cy="70" rx="12" ry="8" fill="#8a4a22" opacity="0.75"/>
    <ellipse cx="44" cy="30" rx="7" ry="5" fill="#9c5526" opacity="0.65"/>
    <ellipse cx="26" cy="44" rx="5" ry="9" fill="#7a3f1c" opacity="0.6"/>
    <circle cx="40" cy="78" r="2" fill="#5a2a12" opacity="0.8"/><circle cx="30" cy="22" r="1.5" fill="#5a2a12" opacity="0.8"/>
  `;
  const hole = `<circle cx="27" cy="18" r="5.5" fill="#1a1612" stroke="${OUT}" stroke-width="2.5"/>`;
  const rivets = `<circle cx="28" cy="86" r="2.6" fill="#c9cdd0" stroke="${OUT}" stroke-width="1.5"/><circle cx="44" cy="87" r="2.6" fill="#c9cdd0" stroke="${OUT}" stroke-width="1.5"/>`;
  const body = wood(30, 92, 13, 52) + wrap(30, 104, 13, 5) +
    `<circle cx="36.5" cy="146" r="4.5" fill="#2a1d14" stroke="${OUT}" stroke-width="2"/>` +
    cel('cb', blade, '#8d9397', inner, 4.5) + hole + rivets;
  return { name: 'w_cleaver', w, h, px: 36, py: 124, svg: svgDoc(w, h, body) };
}

function boneAxe(): ArtDef {
  const w = 84, h = 150;
  const handle = 'M36 30 C34 60 35 100 37 146 L46 146 C46 100 45 60 44 30 Z';
  const knob = '<circle cx="40" cy="28" r="9" fill="#e9dfc2" stroke="' + OUT + '" stroke-width="3.5"/><circle cx="41" cy="146" r="7" fill="#e9dfc2" stroke="' + OUT + '" stroke-width="3"/>';
  const head = 'M44 22 C58 10 78 16 82 34 C84 50 74 64 58 66 C52 58 48 50 44 44 Z';
  const headIn = `<path d="M44 44 C52 54 60 60 72 60 L84 70 L40 70 Z" fill="#b9a57c"/><path d="M58 18 C70 18 78 26 80 36" stroke="#fff8e4" stroke-width="4" fill="none"/>`;
  const head2 = 'M36 30 C26 22 12 26 8 38 C6 48 14 56 26 54 C30 48 34 42 36 38 Z';
  const body = cel('bh', handle, '#ddd0ae', `<rect x="40" y="0" width="10" height="150" fill="#a8956c"/>`, 3.5) +
    wrap(34, 108, 13, 4) + cel('ba', head, '#e6dabb', headIn, 4) + cel('bb', head2, '#d5c7a2', `<path d="M8 46 C16 52 24 54 36 48 L36 60 L0 60 Z" fill="#a8956c"/>`, 4) + knob +
    `<path d="M60 30 L66 40 M66 26 L72 36" stroke="#8e7b55" stroke-width="2"/>`;
  return { name: 'w_boneaxe', w, h, px: 41, py: 124, svg: svgDoc(w, h, body) };
}

function mace(): ArtDef {
  const w = 76, h = 150;
  let spikes = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cx = 38 + Math.cos(a) * 18, cy = 30 + Math.sin(a) * 18;
    const tx = 38 + Math.cos(a) * 32, ty = 30 + Math.sin(a) * 32;
    const px = Math.cos(a + Math.PI / 2) * 6, py = Math.sin(a + Math.PI / 2) * 6;
    spikes += `<path d="M${cx + px} ${cy + py} L${tx} ${ty} L${cx - px} ${cy - py} Z" fill="#c8d0d6" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  const ball = `<circle cx="38" cy="30" r="20" fill="#7d868c" stroke="${OUT}" stroke-width="4"/><circle cx="31" cy="23" r="7" fill="#d8e0e5" opacity="0.8"/><path d="M22 40 C30 48 46 48 54 40" stroke="#4a5257" stroke-width="4" fill="none"/>`;
  let chain = '';
  for (let i = 0; i < 4; i++) chain += `<ellipse cx="38" cy="${56 + i * 10}" rx="${i % 2 ? 2.5 : 5}" ry="6" fill="none" stroke="${OUT}" stroke-width="5"/><ellipse cx="38" cy="${56 + i * 10}" rx="${i % 2 ? 2.5 : 5}" ry="6" fill="none" stroke="#b9c2c8" stroke-width="2.4"/>`;
  const body = wood(32, 94, 12, 52) + wrap(32, 106, 12, 5) + `<rect x="29" y="90" width="18" height="8" rx="2" fill="#8d969c" stroke="${OUT}" stroke-width="2.5"/>` + chain + spikes + ball;
  return { name: 'w_mace', w, h, px: 38, py: 124, svg: svgDoc(w, h, body) };
}

function ember(): ArtDef {
  const w = 60, h = 150;
  const blade = 'M30 2 L42 22 L40 98 L20 98 L18 22 Z';
  const inner = `
    <defs><linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset="0.35" stop-color="#ff9a2a"/><stop offset="1" stop-color="#b8300c"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#eg)"/>
    <path d="M30 2 L30 98 L20 98 L18 22 Z" fill="#7a1e08" opacity="0.45"/>
    <path d="M26 30 C30 40 24 50 30 60 C34 70 28 80 31 92" stroke="#fff4c0" stroke-width="2.5" fill="none" opacity="0.9"/>
    <path d="M36 20 L38 96" stroke="#fff6d0" stroke-width="2" opacity="0.7"/>
  `;
  const guard = cel('eg2', 'M6 98 C14 92 46 92 54 98 C50 106 10 106 6 98 Z', '#3a2a24', `<path d="M6 98 C20 96 40 96 54 98" stroke="#ff8a2a" stroke-width="2"/>`, 3.5);
  const body = wood(25, 104, 10, 40) + wrap(25, 108, 10, 5) + `<circle cx="30" cy="145" r="5" fill="#ff7a2a" stroke="${OUT}" stroke-width="2.5"/>` + cel('eb', blade, '#ff8a2a', inner, 4) + guard;
  return { name: 'w_ember', w, h, px: 30, py: 126, svg: svgDoc(w, h, body) };
}

function scythe(): ArtDef {
  const w = 110, h = 156;
  const pole = 'M50 18 C48 60 49 110 51 152 L59 152 C59 110 58 60 58 18 Z';
  const blade = 'M54 16 C70 4 96 6 106 26 C96 20 80 20 70 26 C64 30 60 34 58 38 Z';
  const bladeIn = `
    <defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8d6ff"/><stop offset="0.5" stop-color="#a070e0"/><stop offset="1" stop-color="#4a2a7a"/></linearGradient></defs>
    <rect width="${w}" height="40" fill="url(#sg)"/><path d="M60 14 C74 8 92 10 102 22" stroke="#fff" stroke-width="2.5" fill="none" opacity="0.85"/>`;
  const blade2 = 'M54 16 C40 6 18 10 8 30 C18 24 32 24 42 30 C48 34 52 38 54 40 Z';
  const runes = `<circle cx="54" cy="70" r="5" fill="#b77cff" stroke="${OUT}" stroke-width="2"/><circle cx="54" cy="70" r="2" fill="#fff"/>`;
  const body = cel('sp', pole, '#3a2a40', `<rect x="54" y="0" width="6" height="160" fill="#22182a"/>`, 3.5) + wrap(48, 112, 13, 5) +
    cel('sb', blade, '#a070e0', bladeIn, 4) + cel('sb2', blade2, '#8a5cd0', bladeIn, 4) + `<path d="M46 12 L62 12 L60 22 L48 22 Z" fill="#6a5a74" stroke="${OUT}" stroke-width="2.5"/>` + runes;
  return { name: 'w_scythe', w, h, px: 54, py: 128, svg: svgDoc(w, h, body) };
}

function reaper(): ArtDef {
  const w = 96, h = 156;
  const blade = 'M46 6 C64 2 86 14 90 40 C88 66 70 86 50 96 C56 80 60 64 58 48 C56 34 52 22 46 6 Z';
  const inner = `
    <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eafff8"/><stop offset="0.4" stop-color="#6affd8"/><stop offset="1" stop-color="#127a6a"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#rg)"/>
    <path d="M52 10 C70 10 84 24 86 42" stroke="#ffffff" stroke-width="3" fill="none"/>
    <path d="M60 30 C66 44 64 60 56 76" stroke="#0b4a40" stroke-width="2.5" fill="none" opacity="0.6"/>
    <circle cx="70" cy="44" r="4" fill="#ffffff" opacity="0.9"/>
  `;
  const back = 'M46 12 C30 16 20 28 18 42 C26 36 36 34 44 36 Z';
  const shaft = 'M42 20 L50 20 L50 150 L42 150 Z';
  const skull = `<path d="M34 90 C34 80 58 80 58 90 C58 98 54 102 52 104 L40 104 C38 102 34 98 34 90 Z" fill="#e9e2cc" stroke="${OUT}" stroke-width="3"/>
    <circle cx="41" cy="92" r="3.5" fill="#3dffc4"/><circle cx="51" cy="92" r="3.5" fill="#3dffc4"/>`;
  const body = cel('rs', shaft, '#1c2a2a', `<rect x="46" width="4" height="160" fill="#0e1616"/>`, 3.5) + wrap(40, 114, 12, 4) +
    cel('rb2', back, '#4ad0b0', `<rect width="60" height="60" fill="#2a9a84"/>`, 3.5) + cel('rb', blade, '#6affd8', inner, 4) + skull +
    `<circle cx="46" cy="152" r="5" fill="#3dffc4" stroke="${OUT}" stroke-width="2.5"/>`;
  return { name: 'w_reaper', w, h, px: 46, py: 128, svg: svgDoc(w, h, body) };
}

export function weaponParts(): ArtDef[] {
  return [cleaver(), boneAxe(), mace(), ember(), scythe(), reaper()];
}
