import { ArtDef, OUT, cel, furStrip, svgDoc } from './svgkit';

/** Stage-2 test enemies (stage 3 adds the full bestiary). Drawn facing right. */

function ghoul(): ArtDef {
  const w = 96, h = 112;
  const body = 'M30 104 C22 90 20 70 24 54 C28 36 40 22 56 20 C70 18 80 28 80 42 C80 56 72 64 70 76 C68 88 66 98 62 104 Z';
  const inner = `
    <path d="M0 60 C24 74 50 78 96 70 L96 112 L0 112 Z" fill="#4d5e4a"/>
    <path d="M0 0 L30 0 C24 30 24 70 36 112 L0 112 Z" fill="#4d5e4a"/>
    <path d="M50 24 C64 22 74 30 76 42 C66 36 56 34 48 36 Z" fill="#a9c29a"/>
    <path d="M34 60 Q46 64 58 60 M34 70 Q46 74 58 70 M36 80 Q46 84 56 80" stroke="#3a4838" stroke-width="2.2" fill="none"/>
  `;
  const rags = furStrip([26, 96], [30, 108], [52, 112], [64, 98], { n: 6, len: 10, thick: 3, seed: 81, side: -1, sweep: 0.1 });
  const head = 'M52 30 C50 16 60 6 72 8 C84 10 90 20 88 30 C86 40 76 44 66 42 C58 40 53 36 52 30 Z';
  const headIn = `<path d="M50 30 C60 38 76 40 92 32 L92 50 L50 50 Z" fill="#5f7259"/>`;
  const eyes = `<ellipse cx="74" cy="24" rx="4.5" ry="3" fill="#fff6a0"/><ellipse cx="84" cy="23" rx="3" ry="2.4" fill="#fff6a0"/>
    <path d="M70 34 L73 38 L76 34 L79 38 L82 34" stroke="${OUT}" stroke-width="1.6" fill="#e8e0c0"/>`;
  const armBack = cel('gab', 'M40 46 C30 56 22 70 18 84 C16 90 22 92 26 88 C32 76 40 66 48 58 Z', '#6e8466', '', 3.5);
  const claws = (x: number, y: number) => [0, 5, 10].map((o) => `<path d="M${x + o} ${y} C${x + o - 2} ${y + 6} ${x + o - 1} ${y + 10} ${x + o + 2} ${y + 13} C${x + o + 2} ${y + 8} ${x + o + 3} ${y + 4} ${x + o + 4} ${y} Z" fill="#e6dcc0" stroke="${OUT}" stroke-width="1.4"/>`).join('');
  const armFront = cel('gaf', 'M60 46 C70 56 78 68 82 82 C84 88 78 92 74 86 C70 76 62 66 54 58 Z', '#8da283', `<path d="M60 46 C66 52 72 60 76 70" stroke="#b5cba6" stroke-width="3" fill="none"/>`, 3.5);
  const svg = svgDoc(w, h, armBack + claws(16, 86) + `<path d="${rags}" fill="#3e4a36" stroke="${OUT}" stroke-width="3"/>` + cel('gb', body, '#7f9576', inner, 4.5) + cel('gh', head, '#8fa685', headIn, 4) + eyes + armFront + claws(74, 84));
  return { name: 'e_ghoul', w, h, px: 46, py: 106, svg };
}

function slime(): ArtDef {
  const w = 72, h = 60;
  const d = 'M6 50 C2 34 14 10 36 8 C58 6 70 30 66 50 C60 56 14 57 6 50 Z';
  const inner = `
    <defs><radialGradient id="sg1" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stop-color="#c8ff7a"/><stop offset="0.6" stop-color="#6ad83a"/><stop offset="1" stop-color="#2f8a22"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#sg1)"/>
    <path d="M0 40 C20 50 50 50 72 40 L72 60 L0 60 Z" fill="#2a7a1e" opacity="0.8"/>
    <ellipse cx="24" cy="20" rx="9" ry="5" fill="#ffffff" opacity="0.65" transform="rotate(-25 24 20)"/>
    <circle cx="48" cy="40" r="3" fill="#a8ff70" opacity="0.7"/><circle cx="16" cy="38" r="2" fill="#a8ff70" opacity="0.7"/>
  `;
  const face = `<ellipse cx="40" cy="28" rx="6" ry="7" fill="#fff"/><ellipse cx="54" cy="28" rx="5" ry="6" fill="#fff"/>
    <circle cx="42" cy="29" r="3" fill="${OUT}"/><circle cx="55" cy="29" r="2.6" fill="${OUT}"/>
    <path d="M38 40 C44 46 54 46 60 40 L57 44 L54 41 L51 45 L48 41 L45 45 L42 41 Z" fill="${OUT}"/>`;
  return { name: 'e_slime', w, h, px: 36, py: 52, svg: svgDoc(w, h, cel('sl', d, '#6ad83a', inner, 4) + face) };
}

export function enemyParts(): ArtDef[] {
  return [ghoul(), slime()];
}
