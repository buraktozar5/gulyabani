import { ArtDef, OUT, cel, furStrip, svgDoc } from './svgkit';

const glowEye = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="${c}" opacity="0.3"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.38}" fill="#fff"/>`;

/** Boss 1 — BATAKLIK ANASI: giant toad mother with a crown of glowing mushrooms. */
function toadMother(): ArtDef {
  const w = 240, h = 190;
  const body = 'M16 170 C4 130 18 82 60 60 C96 42 150 42 186 60 C226 82 236 130 226 170 C200 184 44 186 16 170 Z';
  const inner = `<path d="M0 136 C60 164 180 164 240 136 L240 190 L0 190 Z" fill="#3a4a18"/>
    <path d="M100 110 C140 102 196 112 216 140 C180 160 120 160 92 148 Z" fill="#d8c86a"/>
    <path d="M60 64 C96 48 146 48 178 62 C140 64 100 70 70 82 Z" fill="#a8b85a"/>
    ${[[50, 100, 9], [80, 80, 7], [40, 136, 7], [120, 76, 6], [64, 124, 5], [150, 84, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#55642a"/><circle cx="${x - 2}" cy="${y - 2}" r="${r * 0.4}" fill="#9aaa52"/>`).join('')}`;
  const legs = `<path d="M30 160 C10 164 0 176 6 186 L60 186 C60 172 50 162 30 160 Z" fill="#6a7a2e" stroke="${OUT}" stroke-width="4"/>
    <path d="M180 164 C200 166 222 176 226 186 L170 186 Z" fill="#6a7a2e" stroke="${OUT}" stroke-width="4"/>`;
  const mouth = `<path d="M130 124 C160 134 196 132 226 118" stroke="${OUT}" stroke-width="5" fill="none"/><path d="M200 126 C206 136 214 136 218 128" stroke="${OUT}" stroke-width="3" fill="#8e2b3d"/>`;
  const eyes = `<path d="M150 56 C150 34 176 30 184 48 Z" fill="#7a8a3a" stroke="${OUT}" stroke-width="4"/><path d="M186 66 C190 46 214 46 216 64 Z" fill="#7a8a3a" stroke="${OUT}" stroke-width="4"/>` +
    glowEye(168, 48, 8, '#ffb030') + `<ellipse cx="168" cy="48" rx="2.5" ry="7" fill="${OUT}"/>` + glowEye(202, 60, 6, '#ffb030') + `<ellipse cx="202" cy="60" rx="2" ry="5" fill="${OUT}"/>`;
  const shroom = (x: number, y: number, s: number) => `<path d="M${x - 3 * s} ${y} L${x - 2 * s} ${y - 10 * s} L${x + 2 * s} ${y - 10 * s} L${x + 3 * s} ${y} Z" fill="#d8e8c8" stroke="${OUT}" stroke-width="2.5"/>
    <path d="M${x - 11 * s} ${y - 9 * s} C${x - 11 * s} ${y - 22 * s} ${x + 11 * s} ${y - 22 * s} ${x + 11 * s} ${y - 9 * s} Z" fill="#5affa0" stroke="${OUT}" stroke-width="3"/><circle cx="${x - 3 * s}" cy="${y - 15 * s}" r="${2.2 * s}" fill="#eafff0"/>`;
  const drip = `<path d="M60 168 C60 178 66 182 66 172 M120 178 C120 188 126 188 126 178" stroke="#7dff6a" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>`;
  return { name: 'b_toad', w, h, px: 120, py: 182, svg: svgDoc(w, h, legs + cel('bt', body, '#7a8a3a', inner, 6) + mouth + eyes + shroom(90, 56, 1.4) + shroom(118, 50, 1) + shroom(66, 66, 0.9) + drip) };
}

/** Boss 2 — KEMİK DEVİ: towering bone colossus. */
function boneGiant(): ArtDef {
  const w = 220, h = 230;
  const B = '#e6dcc0', S = '#a8987a';
  const bone = (x1: number, y1: number, x2: number, y2: number, t = 14) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${OUT}" stroke-width="${t + 6}" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${B}" stroke-width="${t}" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${S}" stroke-width="${t * 0.3}" stroke-linecap="round" opacity="0.6" transform="translate(${t * 0.2} ${t * 0.2})"/>`;
  const legs = bone(86, 160, 74, 222, 16) + bone(130, 160, 142, 222, 16);
  const armB = bone(70, 82, 34, 130) + bone(34, 130, 30, 176, 12);
  const armF = bone(150, 82, 186, 128) + bone(186, 128, 196, 172, 12);
  const club = `<path d="M196 172 L208 112" stroke="${OUT}" stroke-width="14" stroke-linecap="round"/><path d="M196 172 L208 112" stroke="#6b4426" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="210" cy="100" rx="14" ry="22" fill="${B}" stroke="${OUT}" stroke-width="4"/>`;
  let ribs = '';
  for (let i = 0; i < 5; i++) ribs += `<path d="M110 ${78 + i * 15} C${76 - i * 2} ${74 + i * 15} ${70 - i * 2} ${96 + i * 15} ${90} ${100 + i * 14} M110 ${78 + i * 15} C${144 + i * 2} ${74 + i * 15} ${150 + i * 2} ${96 + i * 15} ${130} ${100 + i * 14}" stroke="${OUT}" stroke-width="11" fill="none"/><path d="M110 ${78 + i * 15} C${76 - i * 2} ${74 + i * 15} ${70 - i * 2} ${96 + i * 15} ${90} ${100 + i * 14} M110 ${78 + i * 15} C${144 + i * 2} ${74 + i * 15} ${150 + i * 2} ${96 + i * 15} ${130} ${100 + i * 14}" stroke="${B}" stroke-width="6" fill="none"/>`;
  const core = `<circle cx="110" cy="110" r="22" fill="#4ab8ff" opacity="0.35"/><circle cx="110" cy="110" r="11" fill="#9ae0ff"/>`;
  const spine = bone(110, 70, 110, 160, 12);
  const pelvis = `<path d="M80 156 C90 144 130 144 140 156 C134 170 86 170 80 156 Z" fill="${B}" stroke="${OUT}" stroke-width="4"/>`;
  const skull = cel('bg', 'M80 50 C72 24 90 4 112 4 C136 4 152 24 144 50 C140 62 132 66 128 76 L96 76 C92 66 84 62 80 50 Z', B, `<path d="M70 46 C92 58 132 58 154 46 L154 82 L70 82 Z" fill="${S}"/>`, 5) +
    `<ellipse cx="98" cy="40" rx="11" ry="12" fill="${OUT}"/><ellipse cx="126" cy="40" rx="11" ry="12" fill="${OUT}"/>` + glowEye(98, 41, 5, '#4ab8ff') + glowEye(126, 41, 5, '#4ab8ff') +
    `<path d="M100 66 L100 76 M108 66 L108 76 M116 66 L116 76 M124 66 L124 76" stroke="${OUT}" stroke-width="3"/>
     <path d="M84 20 C70 6 72 -6 80 -10 C80 4 88 12 94 14 Z M140 20 C154 6 152 -6 144 -10 C144 4 136 12 130 14 Z" fill="#c8b890" stroke="${OUT}" stroke-width="3" transform="translate(0 12)"/>`;
  return { name: 'b_bone', w, h, px: 110, py: 222, svg: svgDoc(w, h, armB + legs + pelvis + spine + core + ribs + skull + armF + club) };
}

/** Boss 3 — KOR DEVİ: magma giant with a molten core. */
function magmaGiant(): ArtDef {
  const w = 240, h = 220;
  const body = 'M50 206 C30 170 28 120 44 86 C60 50 96 34 130 36 C168 38 198 62 206 100 C214 140 204 180 190 206 Z';
  const lava = (d: string) => `<path d="${d}" stroke="#ff6a1a" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="${d}" stroke="#ffe080" stroke-width="2.5" fill="none" stroke-linejoin="round"/>`;
  const inner = `<path d="M0 150 C80 190 160 190 240 150 L240 220 L0 220 Z" fill="#241816"/>
    <path d="M70 60 C100 44 150 44 176 60 C140 58 104 64 80 78 Z" fill="#7a6458"/>
    ${lava('M80 80 L96 110 L84 134 L100 170')}${lava('M170 76 L160 104 L176 126 L164 160')}${lava('M126 150 L136 176 L126 200')}`;
  const coreG = `<circle cx="128" cy="116" r="34" fill="#ff6a1a" opacity="0.4"/><circle cx="128" cy="116" r="22" fill="#ffb040" stroke="${OUT}" stroke-width="4"/><circle cx="122" cy="110" r="9" fill="#fff4c0"/>`;
  const fist = (x: number, y: number, id: string) => cel(id, `M${x} ${y} C${x - 26} ${y} ${x - 32} ${y + 26} ${x - 22} ${y + 44} C${x - 8} ${y + 58} ${x + 22} ${y + 54} ${x + 30} ${y + 36} C${x + 36} ${y + 14} ${x + 22} ${y} ${x} ${y} Z`, '#5a4a42',
    `<path d="M${x - 36} ${y + 30} L${x + 36} ${y + 26} L${x + 36} ${y + 70} L${x - 36} ${y + 70} Z" fill="#241816"/>${lava(`M${x - 10} ${y + 10} L${x} ${y + 26} L${x + 12} ${y + 34}`)}`, 5);
  const head = cel('mh', 'M104 34 C98 10 150 6 156 30 C160 46 146 56 130 56 C116 56 106 48 104 34 Z', '#5a4a42', `<path d="M96 40 C116 54 146 54 166 40 L166 60 L96 60 Z" fill="#241816"/>`, 5) +
    glowEye(118, 30, 5, '#ffb030') + glowEye(142, 30, 5, '#ffb030') + `<path d="M118 46 L124 50 L130 46 L136 50 L142 46" stroke="#ff8a2a" stroke-width="3" fill="none"/>` +
    `<path d="M106 22 C90 12 86 -4 92 -8 C96 6 104 12 112 14 Z M154 22 C170 12 174 -4 168 -8 C164 6 156 12 148 14 Z" fill="#2a1d1a" stroke="${OUT}" stroke-width="3" transform="translate(0 10)"/>`;
  return { name: 'b_magma', w, h, px: 120, py: 208, svg: svgDoc(w, h, fist(36, 120, 'mf1') + cel('mb', body, '#5a4a42', inner, 6) + coreG + head + fist(206, 126, 'mf2')) };
}

/** Boss 4 — KARA RAHİP: floating antlered priest with a void staff. */
function priest(): ArtDef {
  const w = 200, h = 240;
  const tatter = furStrip([40, 190], [56, 236], [140, 236], [160, 190], { n: 9, len: 18, thick: 6, seed: 401, side: -1, sweep: 0.15 });
  const robe = 'M40 196 C34 150 40 104 58 76 C72 56 128 56 142 76 C160 104 166 150 160 196 Z';
  const inner = `<path d="M0 0 L78 0 C68 80 70 150 86 240 L0 240 Z" fill="#160c22"/>
    <path d="M98 80 L100 196" stroke="#b070ff" stroke-width="4"/><path d="M60 120 C80 130 120 130 140 120" stroke="#6a3a9a" stroke-width="4" fill="none"/>
    <circle cx="100" cy="150" r="10" fill="none" stroke="#c890ff" stroke-width="3"/>`;
  const mask = cel('pm', 'M74 70 C68 44 82 26 100 26 C118 26 132 44 126 70 C118 82 82 82 74 70 Z', '#e6dcc0', `<path d="M66 60 C84 74 116 74 134 60 L134 86 L66 86 Z" fill="#a8987a"/>`, 4.5) +
    `<path d="M84 50 L96 54 L84 58 Z M116 50 L104 54 L116 58 Z" fill="#05030a"/>` + glowEye(90, 54, 3, '#c070ff') + glowEye(110, 54, 3, '#c070ff') +
    `<path d="M92 68 L108 68" stroke="${OUT}" stroke-width="2.5"/>`;
  const antler = (dir: 1 | -1) => {
    const x = 100 + dir * 18;
    const d = `M${x} 34 C${x + dir * 14} 20 ${x + dir * 22} 8 ${x + dir * 20} -6 M${x + dir * 12} 22 C${x + dir * 26} 18 ${x + dir * 34} 10 ${x + dir * 38} 2 M${x + dir * 18} 10 C${x + dir * 28} 2 ${x + dir * 30} -4 ${x + dir * 30} -12`;
    return `<path d="${d}" stroke="${OUT}" stroke-width="9" fill="none" stroke-linecap="round" transform="translate(0 16)"/><path d="${d}" stroke="#2a1d1a" stroke-width="5" fill="none" stroke-linecap="round" transform="translate(0 16)"/>`;
  };
  const staff = `<path d="M172 214 L176 60" stroke="${OUT}" stroke-width="11" stroke-linecap="round"/><path d="M172 214 L176 60" stroke="#2a1d1a" stroke-width="6" stroke-linecap="round"/>
    <path d="M164 64 C162 44 190 44 188 64" stroke="${OUT}" stroke-width="8" fill="none"/><path d="M164 64 C162 44 190 44 188 64" stroke="#5a5a6a" stroke-width="4" fill="none"/>
    <circle cx="176" cy="50" r="22" fill="#9a4dff" opacity="0.35"/><circle cx="176" cy="50" r="12" fill="#c890ff" stroke="${OUT}" stroke-width="3"/><circle cx="172" cy="46" r="5" fill="#fff"/>`;
  const hand = `<circle cx="168" cy="120" r="9" fill="#cbb8a8" stroke="${OUT}" stroke-width="3"/>`;
  return { name: 'b_priest', w, h, px: 100, py: 230, svg: svgDoc(w, h, `<path d="${tatter}" fill="#160c22" stroke="${OUT}" stroke-width="4"/>` + cel('pr', robe, '#2e1a40', inner, 5) + antler(-1) + antler(1) + mask + staff + hand) };
}

export function bossParts(): ArtDef[] {
  return [toadMother(), boneGiant(), magmaGiant(), priest()];
}
