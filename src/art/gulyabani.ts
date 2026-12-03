import { ArtDef, OUT, cel, furHatch, furStrip, svgDoc } from './svgkit';

/**
 * GULYABANİ — hand-authored cel-shaded parts (facing right, 3/4 view).
 * Palette: dark brown/black fur, bone horns & tusks, toxic green eyes, green moonlight rim.
 */
export const PAL = {
  fur: '#4b3426', furSh: '#2c1d14', furLt: '#6f4e37', furHi: '#8a6446',
  mane: '#1d140e', maneLt: '#3a291d', rim: '#9fdc8c',
  chest: '#6b553f', chestLt: '#8b7154',
  skin: '#4f3d31', skinSh: '#33261d', skinLt: '#6c5646', snout: '#5e4a3b',
  horn: '#c9b98f', hornSh: '#7d6c4c', hornLt: '#f3e9cb', hornDk: '#594c35',
  tooth: '#efe5c8', toothSh: '#b3a17a',
  mouth: '#3a0d17', tongue: '#8e2b3d',
  claw: '#e2d6b6',
};

const rim = (d: string, w = 3, o = 0.75) => `<path d="${d}" fill="none" stroke="${PAL.rim}" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`;

// ---------------------------------------------------------------- TORSO
function torso(): ArtDef {
  const w = 124, h = 116;
  const d = 'M42 108 C28 100 16 82 11 60 C7 38 20 15 44 8 C64 2 88 7 103 20 C117 33 118 54 107 68 C99 78 91 84 85 92 C80 102 72 109 60 111 C53 112 47 111 42 108 Z';
  const inner = `
    <path d="M0 56 C22 76 52 86 74 90 C90 93 104 86 124 78 L124 116 L0 116 Z" fill="${PAL.furSh}"/>
    <path d="M0 0 L24 0 C15 32 19 64 44 108 L0 116 Z" fill="${PAL.furSh}"/>
    <path d="M58 16 C80 13 98 24 106 42 C93 36 77 32 62 32 C53 30 50 20 58 16 Z" fill="${PAL.furLt}"/>
    <path d="M70 18 C84 18 96 26 101 34 C90 30 80 28 72 27 Z" fill="${PAL.furHi}" opacity="0.8"/>
    <path d="M90 40 C104 46 110 58 104 70 C96 80 88 88 80 100 C80 84 78 64 72 52 C76 44 82 39 90 40 Z" fill="${PAL.chest}"/>
    <path d="M88 44 C96 52 98 62 96 72 C92 64 88 56 84 50 Z" fill="${PAL.chestLt}"/>
    ${furHatch(22, 30, 60, 60, 26, PAL.furSh, 11, 2.2, 10, 1.9)}
    ${furHatch(56, 20, 40, 18, 10, PAL.furHi, 12, 1.6, 8, 0.2)}
    ${furHatch(76, 56, 20, 40, 9, PAL.chestLt, 13, 1.6, 7, 1.4)}
    ${rim('M42 108 C28 100 16 82 11 60 C7 38 20 15 44 8', 5)}
  `;
  return { name: 'g_torso', w, h, px: 58, py: 102, svg: svgDoc(w, h, cel('t', d, PAL.fur, inner, 5)) };
}

// ---------------------------------------------------------------- MANE (shaggy back fur, secondary motion)
function mane(): ArtDef {
  const w = 120, h = 96;
  const strip = furStrip([16, 92], [2, 60], [20, 22], [78, 18], { n: 11, len: 20, thick: 7, seed: 5, side: 1, sweep: 0.55 });
  const strip2 = furStrip([28, 88], [18, 60], [32, 34], [74, 30], { n: 8, len: 12, thick: 5, seed: 9, side: 1, sweep: 0.5 });
  const body = `
    <path d="${strip}" fill="${PAL.mane}" stroke="${OUT}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="${strip2}" fill="${PAL.maneLt}" opacity="0.9"/>
    <path d="M24 70 C18 52 26 36 44 28" fill="none" stroke="${PAL.rim}" stroke-width="2.5" opacity="0.55" stroke-linecap="round"/>
    ${furHatch(26, 34, 40, 40, 12, '#000', 21, 1.6, 8, 2.2)}
  `;
  return { name: 'g_mane', w, h, px: 60, py: 60, svg: svgDoc(w, h, body) };
}

// ---------------------------------------------------------------- HEAD (skull without jaw)
function head(): ArtDef {
  const w = 108, h = 84;
  const d = 'M16 54 C8 40 13 22 30 14 C45 7 63 9 73 19 C81 25 92 30 97 41 C100 49 95 58 86 60 L58 62 C44 66 25 64 16 54 Z';
  const inner = `
    <path d="M0 40 C18 52 40 58 60 58 C76 58 90 54 108 50 L108 84 L0 84 Z" fill="${PAL.skinSh}"/>
    <path d="M0 0 L22 0 C12 22 14 42 26 64 L0 84 Z" fill="${PAL.skinSh}"/>
    <path d="M38 13 C52 9 66 12 72 20 C60 18 48 20 38 24 C34 20 34 15 38 13 Z" fill="${PAL.skinLt}"/>
    <path d="M74 30 C84 32 94 38 96 46 C88 44 80 42 72 42 Z" fill="${PAL.snout}"/>
    <path d="M80 33 C88 35 93 39 95 43" stroke="${PAL.skinLt}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M54 30 C62 25 74 25 84 31 C76 32 68 34 60 38 C56 36 53 33 54 30 Z" fill="${OUT}" opacity="0.85"/>
    ${rim('M16 54 C8 40 13 22 30 14 C40 9 50 8 58 9', 4)}
  `;
  // nostrils + wrinkles + upper teeth row (visible when jaw opens)
  const extra = `
    <ellipse cx="91" cy="44" rx="3" ry="2" fill="${OUT}"/>
    <path d="M70 46 C74 50 80 51 86 50" stroke="${OUT}" stroke-width="2" fill="none" opacity="0.6"/>
    <path d="M60 60 L63 66 L66 60 L69 66 L72 60 L75 65 L78 60 L81 64 L84 60 Z" fill="${PAL.tooth}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>
  `;
  // shaggy fur on the back of the head
  const fur = furStrip([30, 58], [14, 50], [10, 30], [30, 14], { n: 7, len: 13, thick: 4, seed: 33, side: 1, sweep: 0.6 });
  const body = `<path d="${fur}" fill="${PAL.mane}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>` + cel('h', d, PAL.skin, inner, 5) + extra;
  return { name: 'g_head', w, h, px: 30, py: 58, svg: svgDoc(w, h, body) };
}

// ---------------------------------------------------------------- JAW with tusks
function jaw(): ArtDef {
  const w = 76, h = 64, vy = -26;
  const d = 'M6 10 C22 6 46 4 62 8 C67 14 62 25 51 29 C37 33 19 31 8 23 C4 19 3 13 6 10 Z';
  const inner = `
    <path d="M0 20 C20 26 44 26 76 18 L76 40 L0 40 Z" fill="${PAL.skinSh}"/>
    <path d="M18 9 C32 7 48 7 58 10 C48 12 32 13 20 13 Z" fill="${PAL.skinLt}"/>
  `;
  const teeth = `<path d="M24 9 L27 3 L30 8 L33 2 L36 8 L39 3 L42 8 Z" fill="${PAL.tooth}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`;
  // big near tusk + smaller far tusk (curving up and slightly back)
  const tusk = (x: number, s: number, id: string) => {
    const td = `M${x} 10 C${x - 2 * s} ${10 - 10 * s} ${x - 1 * s} ${10 - 22 * s} ${x + 6 * s} ${10 - 30 * s} C${x + 6 * s} ${10 - 20 * s} ${x + 9 * s} ${10 - 10 * s} ${x + 11 * s} 10 Z`;
    return cel(id, td, PAL.tooth, `<path d="M${x + 6 * s} ${10 - 30 * s} C${x + 7 * s} ${10 - 18 * s} ${x + 9 * s} ${10 - 8 * s} ${x + 12 * s} 10 L${x + 20} 12 L${x + 20} ${-30} Z" fill="${PAL.toothSh}"/>`, 3);
  };
  const body = tusk(60, 0.75, 'tk2') + cel('j', d, PAL.skin, inner, 4.5) + teeth + tusk(46, 1, 'tk1');
  return { name: 'g_jaw', w, h, px: 8, py: 12 - vy, svg: svgDoc(w, h, body, 0, vy) };
}

function mouth(): ArtDef {
  const w = 60, h = 34;
  const body = `<path d="M4 6 C20 2 44 2 56 6 C58 18 48 30 30 31 C14 31 4 20 4 6 Z" fill="${PAL.mouth}" stroke="${OUT}" stroke-width="3"/>
  <path d="M14 22 C22 14 38 14 46 20 C42 28 22 30 14 22 Z" fill="${PAL.tongue}"/>`;
  return { name: 'g_mouth', w, h, px: 10, py: 6, svg: svgDoc(w, h, body) };
}

// ---------------------------------------------------------------- HORN (big, curls forward)
function horn(): ArtDef {
  const w = 96, h = 100;
  const d = 'M10 92 C2 70 2 44 14 26 C26 8 50 2 70 8 C82 12 90 22 90 34 C84 26 74 22 64 24 C50 27 40 38 37 54 C35 68 38 80 40 92 C30 96 18 96 10 92 Z';
  const rings = [0.18, 0.32, 0.46, 0.6, 0.73].map((t, i) => {
    const y = 92 - t * 80;
    return `<path d="M${-2 + t * 20} ${y + 6} Q${20 + t * 10} ${y - 4} ${44 + t * 6} ${y - 4 + i}" stroke="${PAL.hornSh}" stroke-width="2.6" fill="none" opacity="0.8"/>`;
  }).join('');
  const inner = `
    <defs><linearGradient id="hg" x1="0" y1="1" x2="0.6" y2="0"><stop offset="0" stop-color="${PAL.hornDk}"/><stop offset="0.45" stop-color="${PAL.horn}"/><stop offset="1" stop-color="${PAL.hornLt}"/></linearGradient></defs>
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#hg)"/>
    <path d="M37 54 C40 38 50 27 64 24 C74 22 84 26 90 34 L96 100 L40 100 Z" fill="${PAL.hornSh}" opacity="0.55"/>
    <path d="M12 80 C8 60 12 40 22 28 C30 18 44 12 58 11" stroke="${PAL.hornLt}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.9"/>
    ${rings}
  `;
  return { name: 'g_horn', w, h, px: 24, py: 90, svg: svgDoc(w, h, cel('hn', d, PAL.horn, inner, 4.5)) };
}

function eye(): ArtDef {
  const w = 22, h = 14;
  const body = `<path d="M2 8 C6 2 16 1 20 5 C17 11 8 13 2 8 Z" fill="#eaffc0" stroke="${OUT}" stroke-width="2"/>
  <ellipse cx="12" cy="7" rx="3" ry="3.4" fill="#57d43e"/><ellipse cx="12.5" cy="6.4" rx="1.2" ry="1.6" fill="#ffffff"/>`;
  return { name: 'g_eye', w, h, px: 11, py: 7, svg: svgDoc(w, h, body) };
}

// ---------------------------------------------------------------- ARMS
function upperArm(): ArtDef {
  const w = 48, h = 60;
  const d = 'M8 12 C8 3 22 0 32 4 C42 8 42 22 38 36 C35 46 33 52 26 55 C18 57 12 52 11 44 C9 34 8 22 8 12 Z';
  const inner = `
    <path d="M0 0 L16 0 C14 20 16 40 22 60 L0 60 Z" fill="${PAL.furSh}"/>
    <path d="M24 6 C34 8 38 16 37 26 C32 20 28 14 22 12 Z" fill="${PAL.furLt}"/>
    ${furHatch(12, 14, 24, 36, 10, PAL.furSh, 41, 1.8, 8, 1.6)}
  `;
  const tuft = furStrip([10, 46], [14, 56], [26, 58], [36, 46], { n: 5, len: 7, thick: 3, seed: 44, side: 1, sweep: 0.2 });
  const body = cel('ua', d, PAL.fur, inner, 4.5) + `<path d="${tuft}" fill="${PAL.mane}" stroke="${OUT}" stroke-width="3"/>`;
  return { name: 'g_uarm', w, h, px: 23, py: 10, svg: svgDoc(w, h, body) };
}

function forearm(): ArtDef {
  const w = 52, h = 62;
  const d = 'M14 6 C20 2 30 2 36 6 C42 18 46 34 46 46 C46 56 38 60 26 60 C14 60 8 54 9 44 C10 30 10 16 14 6 Z';
  const inner = `
    <path d="M0 0 L18 0 C14 22 14 42 20 62 L0 62 Z" fill="${PAL.furSh}"/>
    <path d="M28 8 C36 14 41 26 42 38 C36 30 32 20 26 14 Z" fill="${PAL.furLt}"/>
    ${furHatch(14, 12, 28, 40, 12, PAL.furSh, 51, 1.8, 8, 1.7)}
  `;
  return { name: 'g_farm', w, h, px: 25, py: 8, svg: svgDoc(w, h, cel('fa', d, PAL.fur, inner, 4.5)) };
}

/** Fist with claws — drawn ON TOP of the weapon handle so the grip reads correctly. */
function fist(): ArtDef {
  const w = 44, h = 40;
  const d = 'M6 14 C6 6 14 2 24 3 C34 4 40 10 40 20 C40 30 34 36 24 37 C14 38 6 32 6 22 Z';
  const inner = `
    <path d="M0 22 C12 30 28 32 44 26 L44 40 L0 40 Z" fill="${PAL.skinSh}"/>
    <path d="M14 6 C22 4 32 6 36 12 C28 11 20 11 14 13 Z" fill="${PAL.skinLt}"/>
    <path d="M22 4 L22 30 M30 6 L31 31" stroke="${OUT}" stroke-width="2" opacity="0.7"/>
  `;
  const claws = [14, 22, 30].map((x) =>
    `<path d="M${x} 34 C${x + 2} 40 ${x + 6} 42 ${x + 9} 40 C${x + 7} 38 ${x + 6} 36 ${x + 6} 33 Z" fill="${PAL.claw}" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>`).join('');
  return { name: 'g_fist', w, h, px: 22, py: 20, svg: svgDoc(w, h, cel('fs', d, PAL.skin, inner, 4) + claws) };
}

// ---------------------------------------------------------------- LEG
function leg(): ArtDef {
  const w = 64, h = 62;
  const d = 'M10 10 C12 2 30 0 36 8 C40 16 38 26 36 32 C40 36 44 42 52 44 C60 46 62 54 56 57 C44 60 26 60 16 56 C10 54 12 46 16 40 C12 30 8 20 10 10 Z';
  const inner = `
    <path d="M0 0 L18 0 C14 18 16 32 20 46 L0 62 Z" fill="${PAL.furSh}"/>
    <path d="M0 50 C20 54 40 54 64 50 L64 62 L0 62 Z" fill="${PAL.skinSh}"/>
    <path d="M22 4 C30 4 36 10 36 18 C30 14 26 10 20 9 Z" fill="${PAL.furLt}"/>
    ${furHatch(14, 10, 22, 26, 8, PAL.furSh, 61, 1.8, 7, 1.7)}
  `;
  const claws = [40, 48, 56].map((x) =>
    `<path d="M${x} 52 C${x + 4} 52 ${x + 8} 55 ${x + 9} 60 C${x + 5} 58 ${x + 2} 58 ${x} 57 Z" fill="${PAL.claw}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`).join('');
  const tuft = furStrip([16, 38], [24, 44], [32, 42], [40, 36], { n: 4, len: 6, thick: 3, seed: 66, side: -1, sweep: 0.1 });
  return { name: 'g_leg', w, h, px: 24, py: 8, svg: svgDoc(w, h, cel('lg', d, PAL.fur, inner, 4.5) + `<path d="${tuft}" fill="${PAL.mane}" stroke="${OUT}" stroke-width="2.5"/>` + claws) };
}

// ---------------------------------------------------------------- TAIL
function tail(): ArtDef {
  const w = 80, h = 56;
  const d = 'M74 12 C60 8 44 14 34 24 C26 32 18 34 10 30 C14 40 26 44 36 38 C46 32 58 26 74 22 Z';
  const tuft = furStrip([30, 30], [20, 22], [8, 20], [2, 30], { n: 6, len: 12, thick: 6, seed: 71, side: -1, sweep: 0.3 });
  const body = cel('tl', d, PAL.fur, `<path d="M0 30 C30 40 50 30 80 20 L80 56 L0 56 Z" fill="${PAL.furSh}"/>`, 4) +
    `<path d="${tuft}" fill="${PAL.mane}" stroke="${OUT}" stroke-width="3.5" stroke-linejoin="round"/>`;
  return { name: 'g_tail', w, h, px: 72, py: 16, svg: svgDoc(w, h, body) };
}

export function gulyabaniParts(): ArtDef[] {
  return [torso(), mane(), head(), jaw(), mouth(), horn(), eye(), upperArm(), forearm(), fist(), leg(), tail()];
}
