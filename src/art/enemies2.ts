import { ArtDef, OUT, cel, furStrip, svgDoc } from './svgkit';

/** Full bestiary for regions 1-4 (facing right). */

const eyeGlow = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="${c}" opacity="0.35"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#fff"/>`;

// ============================================================ REGION 1 — SWAMP: toad spitter
function toad(): ArtDef {
  const w = 100, h = 76;
  const d = 'M8 64 C2 48 10 26 30 18 C46 12 64 14 76 22 C90 30 96 46 92 60 C88 70 18 72 8 64 Z';
  const inner = `<path d="M0 50 C30 62 70 62 100 50 L100 76 L0 76 Z" fill="#3e4a1e"/>
    <path d="M44 40 C60 38 82 44 90 56 C70 62 50 62 40 56 Z" fill="#d8c86a"/>
    <path d="M26 22 C40 16 56 16 66 22 C52 24 40 28 30 32 Z" fill="#a8b85a"/>
    <circle cx="24" cy="40" r="4" fill="#4e5a26"/><circle cx="36" cy="30" r="3" fill="#4e5a26"/><circle cx="18" cy="54" r="3" fill="#4e5a26"/>`;
  const legs = `<path d="M14 62 C6 64 2 70 6 74 L26 74 C26 68 22 64 14 62 Z" fill="#6a7a2e" stroke="${OUT}" stroke-width="3"/>
    <path d="M70 64 C76 66 84 70 86 74 L62 74 Z" fill="#6a7a2e" stroke="${OUT}" stroke-width="3"/>`;
  const face = `<path d="M60 48 C70 52 84 52 94 46" stroke="${OUT}" stroke-width="3" fill="none"/>
    <path d="M58 20 C58 10 70 8 74 16 Z" fill="#7a8a3a" stroke="${OUT}" stroke-width="3"/>
    ${eyeGlow(68, 20, 4, '#ffb030')}<ellipse cx="68" cy="20" rx="1.4" ry="3.5" fill="${OUT}"/>`;
  return { name: 'e_toad', w, h, px: 50, py: 72, svg: svgDoc(w, h, legs + cel('td', d, '#7a8a3a', inner, 4.5) + face) };
}

// ============================================================ REGION 2 — BONE FOREST
const BONE = '#e6dcc0', BONE_SH = '#a8987a';

function skeleton(shield: boolean): ArtDef {
  const w = 100, h = 116;
  const bone = (x1: number, y1: number, x2: number, y2: number, t = 7) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${OUT}" stroke-width="${t + 4}" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${BONE}" stroke-width="${t}" stroke-linecap="round"/>`;
  const sword = `<path d="M22 70 L8 22 L14 20 L28 68 Z" fill="#8d9397" stroke="${OUT}" stroke-width="3"/><path d="M16 74 L34 64" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/><path d="M16 74 L34 64" stroke="#6b4426" stroke-width="4" stroke-linecap="round"/>`;
  const legs = bone(40, 78, 34, 110) + bone(54, 78, 60, 110) + `<ellipse cx="32" cy="111" rx="8" ry="4" fill="${BONE}" stroke="${OUT}" stroke-width="2.5"/><ellipse cx="63" cy="111" rx="8" ry="4" fill="${BONE}" stroke="${OUT}" stroke-width="2.5"/>`;
  const spine = bone(47, 40, 47, 80, 6);
  let ribs = '';
  for (let i = 0; i < 4; i++) ribs += `<path d="M47 ${46 + i * 8} C${34 - i} ${44 + i * 8} ${32 - i} ${52 + i * 8} 40 ${56 + i * 8} M47 ${46 + i * 8} C${60 + i} ${44 + i * 8} ${62 + i} ${52 + i * 8} 54 ${56 + i * 8}" stroke="${OUT}" stroke-width="6" fill="none"/><path d="M47 ${46 + i * 8} C${34 - i} ${44 + i * 8} ${32 - i} ${52 + i * 8} 40 ${56 + i * 8} M47 ${46 + i * 8} C${60 + i} ${44 + i * 8} ${62 + i} ${52 + i * 8} 54 ${56 + i * 8}" stroke="${BONE}" stroke-width="3" fill="none"/>`;
  const pelvis = `<path d="M36 78 C40 72 54 72 58 78 C56 84 38 84 36 78 Z" fill="${BONE}" stroke="${OUT}" stroke-width="3"/>`;
  const skull = cel('sks', 'M34 30 C30 16 40 6 52 6 C64 6 72 16 68 30 C66 36 62 38 60 42 L44 42 C42 38 36 36 34 30 Z', BONE, `<path d="M30 28 C40 34 60 34 72 28 L72 46 L30 46 Z" fill="${BONE_SH}"/>`, 3.5) +
    eyeGlow(46, 22, 4.5, '#6ad8ff') + eyeGlow(60, 22, 4, '#6ad8ff') + `<path d="M46 36 L48 42 M52 36 L52 42 M57 36 L56 42" stroke="${OUT}" stroke-width="2"/>`;
  const arm = bone(56, 48, 74, 66, 6);
  const shieldSvg = shield ? cel('shd', 'M60 40 C76 36 92 42 94 56 C96 74 84 88 72 92 C62 84 56 70 58 52 Z', '#6b4a2a',
    `<path d="M76 38 L76 92" stroke="#4a301a" stroke-width="4"/><path d="M58 64 L96 64" stroke="#4a301a" stroke-width="4"/><circle cx="76" cy="64" r="7" fill="#9aa1a5" stroke="${OUT}" stroke-width="2.5"/><path d="M62 44 C70 40 80 40 88 44" stroke="#8a6440" stroke-width="3" fill="none"/>`, 4) : '';
  return { name: shield ? 'e_skel' : 'e_skel2', w, h, px: 48, py: 112, svg: svgDoc(w, h, sword + legs + pelvis + spine + ribs + skull + arm + shieldSvg) };
}

function hound(): ArtDef {
  const w = 116, h = 76;
  const bone = (x1: number, y1: number, x2: number, y2: number, t = 6) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${OUT}" stroke-width="${t + 4}" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${BONE}" stroke-width="${t}" stroke-linecap="round"/>`;
  const legs = bone(30, 40, 22, 72) + bone(40, 42, 44, 72) + bone(70, 40, 66, 72) + bone(80, 40, 88, 72);
  const spine = `<path d="M12 30 C30 22 60 22 84 30" stroke="${OUT}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M12 30 C30 22 60 22 84 30" stroke="${BONE}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  let ribs = '';
  for (let i = 0; i < 5; i++) { const x = 36 + i * 8; ribs += `<path d="M${x} 26 C${x - 6} 36 ${x - 2} 46 ${x + 4} 48" stroke="${OUT}" stroke-width="6" fill="none"/><path d="M${x} 26 C${x - 6} 36 ${x - 2} 46 ${x + 4} 48" stroke="${BONE}" stroke-width="3" fill="none"/>`; }
  const tail = `<path d="M12 30 C4 26 2 16 6 10" stroke="${OUT}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M12 30 C4 26 2 16 6 10" stroke="${BONE}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const skull = cel('hs', 'M80 26 C84 14 98 12 106 18 L114 30 C114 36 106 40 98 40 L86 40 C80 38 78 32 80 26 Z', BONE,
    `<path d="M78 34 C90 38 104 38 116 32 L116 44 L78 44 Z" fill="${BONE_SH}"/>`, 3.5) +
    `<path d="M88 40 L92 46 L95 40 L99 46 L102 40 L106 45 L109 38" fill="${BONE}" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>` +
    eyeGlow(94, 24, 3.5, '#ff4a3a') + `<path d="M84 14 L80 4 L90 12 Z" fill="${BONE}" stroke="${OUT}" stroke-width="2.5"/>`;
  return { name: 'e_hound', w, h, px: 56, py: 72, svg: svgDoc(w, h, tail + legs + spine + ribs + skull) };
}

function skullBomb(): ArtDef {
  const w = 70, h = 84;
  const flame = `<path d="M35 4 C44 14 46 22 40 30 C38 24 34 22 32 26 C28 20 30 12 35 4 Z" fill="#ff7a1a"/><path d="M35 12 C40 18 40 24 37 28 C35 24 33 24 32 26 C31 20 32 16 35 12 Z" fill="#ffe080"/>`;
  const sk = 'M14 50 C8 34 18 22 35 22 C52 22 62 34 56 50 C54 58 48 62 46 70 L24 70 C22 62 16 58 14 50 Z';
  const inner = `<path d="M6 52 C20 60 50 60 64 52 L64 76 L6 76 Z" fill="${BONE_SH}"/>
    <path d="M30 26 L34 36 L28 44" stroke="#ff8a2a" stroke-width="2.5" fill="none"/><path d="M48 30 L44 40" stroke="#ff8a2a" stroke-width="2" fill="none"/>`;
  const face = `<ellipse cx="26" cy="46" rx="7" ry="8" fill="${OUT}"/><ellipse cx="44" cy="46" rx="7" ry="8" fill="${OUT}"/>
    ${eyeGlow(26, 47, 3, '#ffb030')}${eyeGlow(44, 47, 3, '#ffb030')}
    <path d="M28 64 L28 70 M35 64 L35 70 M42 64 L42 70" stroke="${OUT}" stroke-width="2.4"/>`;
  return { name: 'e_bomb', w, h, px: 35, py: 74, svg: svgDoc(w, h, flame + cel('sb', sk, BONE, inner, 4) + face) };
}

// ============================================================ REGION 3 — CRIMSON CAVE
function imp(): ArtDef {
  const w = 86, h = 90;
  const wings = `<path d="M30 40 C14 26 4 30 2 44 C10 40 14 46 12 52 C20 46 24 52 26 56 Z" fill="#5a1a1a" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>`;
  const body = 'M26 84 C22 70 22 56 28 46 C34 38 50 38 56 46 C62 56 60 72 54 84 Z';
  const head = 'M26 36 C22 22 32 12 44 12 C56 12 64 22 60 36 C58 44 50 48 42 48 C34 48 28 44 26 36 Z';
  const horns = `<path d="M30 18 C24 10 24 4 28 2 C30 8 34 12 36 16 Z M54 16 C58 8 64 4 68 6 C64 10 60 16 58 20 Z" fill="#2a1414" stroke="${OUT}" stroke-width="2.5"/>`;
  const fireball = `<circle cx="72" cy="56" r="13" fill="#ff6a1a" opacity="0.5"/><circle cx="72" cy="56" r="9" fill="#ffb040"/><circle cx="70" cy="54" r="4.5" fill="#fff4c0"/>`;
  const arm = `<path d="M50 52 C58 54 64 56 68 58" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/><path d="M50 52 C58 54 64 56 68 58" stroke="#c43a2a" stroke-width="5" stroke-linecap="round"/>`;
  const svg = wings + cel('ib', body, '#c43a2a', `<path d="M0 66 C20 74 50 74 86 66 L86 90 L0 90 Z" fill="#7a1e14"/>`, 4) +
    cel('ih', head, '#d8483a', `<path d="M20 34 C34 44 52 44 66 34 L66 50 L20 50 Z" fill="#8a2418"/>`, 4) + horns +
    eyeGlow(40, 28, 3.2, '#ffe060') + eyeGlow(52, 28, 3, '#ffe060') + `<path d="M38 38 C44 42 50 42 56 38" stroke="${OUT}" stroke-width="2" fill="none"/>` + arm + fireball;
  return { name: 'e_imp', w, h, px: 42, py: 86, svg: svgDoc(w, h, svg) };
}

function golem(): ArtDef {
  const w = 130, h = 124;
  const body = 'M30 112 C18 92 16 64 26 44 C36 24 58 16 80 20 C102 24 116 44 114 70 C112 92 102 108 92 114 Z';
  const cracks = `<path d="M50 40 L58 56 L52 70 L62 88 M80 34 L76 50 L86 62 L80 80 M96 60 L104 74" stroke="#ff7a1a" stroke-width="4" fill="none" stroke-linejoin="round"/>
    <path d="M50 40 L58 56 L52 70 L62 88 M80 34 L76 50 L86 62 L80 80 M96 60 L104 74" stroke="#ffe080" stroke-width="1.6" fill="none" stroke-linejoin="round"/>`;
  const inner = `<path d="M0 80 C40 100 90 100 130 80 L130 124 L0 124 Z" fill="#2a1d1a"/><path d="M40 28 C60 20 84 22 98 32 C80 30 62 32 46 40 Z" fill="#7a6458"/>${cracks}`;
  const fist = (x: number, y: number, id: string) => cel(id, `M${x} ${y} C${x - 14} ${y} ${x - 18} ${y + 14} ${x - 12} ${y + 24} C${x - 4} ${y + 32} ${x + 12} ${y + 30} ${x + 16} ${y + 20} C${x + 20} ${y + 8} ${x + 12} ${y} ${x} ${y} Z`, '#5a4a42', `<path d="M${x - 20} ${y + 18} L${x + 20} ${y + 14} L${x + 20} ${y + 40} L${x - 20} ${y + 40} Z" fill="#2a1d1a"/>`, 4);
  const head = cel('gh', 'M66 10 C62 0 86 -2 90 8 C94 18 88 26 78 26 C70 26 66 18 66 10 Z', '#5a4a42', '', 4) + eyeGlow(82, 14, 3.5, '#ffb030');
  const svg = fist(20, 70, 'gf1') + cel('gb', body, '#5a4a42', inner, 5) + head + fist(110, 74, 'gf2');
  return { name: 'e_golem', w, h, px: 66, py: 116, svg: svgDoc(w, h, svg, 0, 0) };
}

function bat(): ArtDef {
  const w = 96, h = 56;
  const wing = (dir: 1 | -1) => {
    const x = 48;
    return `<path d="M${x} 24 C${x + dir * 14} 10 ${x + dir * 32} 6 ${x + dir * 46} 14 C${x + dir * 40} 18 ${x + dir * 40} 26 ${x + dir * 44} 32 C${x + dir * 34} 28 ${x + dir * 28} 34 ${x + dir * 28} 40 C${x + dir * 22} 32 ${x + dir * 14} 34 ${x + dir * 10} 38 Z" fill="#3a1e2a" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>`;
  };
  const body = cel('bt', 'M38 26 C38 14 58 14 58 26 C58 38 52 46 48 46 C44 46 38 38 38 26 Z', '#5a2e3e', `<path d="M30 34 L66 34 L66 50 L30 50 Z" fill="#3a1e2a"/>`, 3.5);
  const ears = `<path d="M40 18 L38 6 L46 15 Z M56 18 L58 6 L50 15 Z" fill="#5a2e3e" stroke="${OUT}" stroke-width="2.5"/>`;
  return { name: 'e_bat', w, h, px: 48, py: 46, svg: svgDoc(w, h, wing(-1) + wing(1) + ears + body + eyeGlow(44, 26, 2.6, '#ff3a3a') + eyeGlow(53, 26, 2.6, '#ff3a3a') + `<path d="M44 34 L46 38 L48 34 L50 38 L52 34" fill="#fff" stroke="${OUT}" stroke-width="1.4"/>`) };
}

// ============================================================ REGION 4 — BLACK TEMPLE
function cultist(): ArtDef {
  const w = 80, h = 108;
  const robe = 'M18 104 C16 80 20 56 28 40 C34 30 48 28 56 36 C66 50 70 76 66 104 Z';
  const inner = `<path d="M0 0 L34 0 C28 40 30 70 38 108 L0 108 Z" fill="#1c1028"/>
    <path d="M42 50 L44 104" stroke="#6a3a9a" stroke-width="3"/><path d="M20 98 L66 98" stroke="#b07aff" stroke-width="3" opacity="0.7"/>`;
  const hood = cel('ch', 'M22 40 C18 22 28 8 42 8 C56 8 64 22 62 40 C56 46 28 46 22 40 Z', '#3a2050', `<path d="M14 30 C28 40 52 40 70 30 L70 48 L14 48 Z" fill="#1c1028"/>`, 4) +
    `<path d="M30 26 C32 38 52 38 54 26 C50 20 34 20 30 26 Z" fill="#05030a"/>` + eyeGlow(38, 30, 2.6, '#c070ff') + eyeGlow(48, 30, 2.6, '#c070ff');
  const orb = `<circle cx="68" cy="60" r="14" fill="#9a4dff" opacity="0.4"/><circle cx="68" cy="60" r="8" fill="#c890ff"/><circle cx="66" cy="58" r="3.5" fill="#fff"/>`;
  const hand = `<circle cx="62" cy="64" r="5" fill="#cbb8a8" stroke="${OUT}" stroke-width="2.5"/>`;
  return { name: 'e_cultist', w, h, px: 42, py: 104, svg: svgDoc(w, h, cel('cr', robe, '#3a2050', inner, 4) + hood + hand + orb) };
}

function knight(shield: boolean): ArtDef {
  const w = 110, h = 126;
  const legs = `<path d="M38 96 L34 122 L48 122 L50 96 Z M58 96 L60 122 L74 122 L70 96 Z" fill="#2a2a34" stroke="${OUT}" stroke-width="3.5" stroke-linejoin="round"/>`;
  const body = 'M30 98 C26 76 28 54 36 42 C44 32 66 32 74 42 C82 54 84 76 80 98 Z';
  const inner = `<path d="M0 0 L46 0 C40 40 42 70 50 126 L0 126 Z" fill="#1a1a22"/><path d="M40 50 C50 46 62 46 72 50" stroke="#6a6a7a" stroke-width="3" fill="none"/>
    <path d="M44 60 L66 60 L62 80 L48 80 Z" fill="#3a2a50"/><circle cx="55" cy="68" r="4" fill="#b070ff"/>`;
  const helm = cel('kh', 'M38 36 C34 18 44 6 56 6 C68 6 76 18 72 36 C66 42 44 42 38 36 Z', '#3a3a46', `<path d="M30 30 C44 38 64 38 80 30 L80 44 L30 44 Z" fill="#1a1a22"/><path d="M48 10 C56 8 64 12 68 18" stroke="#8a8a9a" stroke-width="2.5" fill="none"/>`, 4) +
    `<path d="M42 24 L70 24 L68 30 L44 30 Z" fill="#05030a"/>` + eyeGlow(52, 27, 2.2, '#b070ff') + eyeGlow(62, 27, 2.2, '#b070ff') +
    `<path d="M40 16 C30 10 26 0 30 -4 C34 4 40 8 44 10 Z M70 16 C80 10 84 0 80 -4 C76 4 70 8 66 10 Z" fill="#d8ccb0" stroke="${OUT}" stroke-width="2.5" transform="translate(0 8)"/>`;
  const sword = `<path d="M20 90 L10 30 L16 28 L28 88 Z" fill="#5a5a6a" stroke="${OUT}" stroke-width="3"/><path d="M14 30 L22 88" stroke="#b070ff" stroke-width="1.5"/><path d="M12 94 L34 86" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/>`;
  const sh = shield ? cel('ks', 'M66 40 L104 44 L102 92 C96 108 84 116 78 118 C70 110 64 96 64 80 Z', '#2e2e3a',
    `<path d="M84 44 L82 116" stroke="#1a1a22" stroke-width="4"/><path d="M76 66 L96 66 M86 56 L86 80" stroke="#b070ff" stroke-width="3"/><path d="M68 44 L102 48" stroke="#7a7a8a" stroke-width="3"/>`, 4.5) : '';
  return { name: shield ? 'e_knight' : 'e_knight2', w, h, px: 55, py: 122, svg: svgDoc(w, h, sword + legs + cel('kb', body, '#3a3a46', inner, 4.5) + helm + sh) };
}

function wraith(): ArtDef {
  const w = 90, h = 104;
  const cloak = furStrip([16, 40], [8, 70], [30, 104], [70, 96], { n: 8, len: 14, thick: 4, seed: 91, side: -1, sweep: 0.3 });
  const body = 'M18 80 C12 56 18 30 36 20 C52 12 70 22 74 40 C78 58 72 78 62 92 C48 90 30 90 18 80 Z';
  const inner = `<path d="M0 60 C30 80 60 80 90 60 L90 104 L0 104 Z" fill="#2a5a6a" opacity="0.8"/><path d="M40 24 C54 20 66 28 70 40 C58 34 48 32 38 34 Z" fill="#a8f0ff" opacity="0.8"/>`;
  const face = `<path d="M44 36 C46 50 66 50 68 36 C62 30 50 30 44 36 Z" fill="#05101a"/>` + eyeGlow(52, 40, 2.6, '#a0ffff') + eyeGlow(62, 40, 2.4, '#a0ffff');
  const claw = `<path d="M70 56 C80 58 86 62 88 68 M70 60 C78 64 82 70 82 76 M68 64 C74 70 76 76 74 82" stroke="${OUT}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M70 56 C80 58 86 62 88 68 M70 60 C78 64 82 70 82 76 M68 64 C74 70 76 76 74 82" stroke="#d0f8ff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  return { name: 'e_wraith', w, h, px: 44, py: 96, svg: svgDoc(w, h, `<path d="${cloak}" fill="#1e4050" opacity="0.85" stroke="${OUT}" stroke-width="3"/>` + cel('wr', body, '#4a8a9a', inner, 4) + face + claw) };
}

export function bestiaryParts(): ArtDef[] {
  return [toad(), skeleton(true), skeleton(false), hound(), skullBomb(), imp(), golem(), bat(), cultist(), knight(true), knight(false), wraith()];
}
