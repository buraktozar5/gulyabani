/** Logical resolution. Width is fixed; height adapts to the device aspect ratio. */
export const GAME_WIDTH = 720;
export const MIN_HEIGHT = 1180; // ~16:10.5 tablets
export const MAX_HEIGHT = 1620; // ~20:9 tall phones

export function computeGameHeight(): number {
  const ratio = window.innerHeight / Math.max(1, window.innerWidth);
  return Math.round(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, GAME_WIDTH * ratio)));
}

export const FONT_UI = '"Lilita One", "Arial Black", sans-serif';
export const FONT_TITLE = '"Cinzel Decorative", "Times New Roman", serif';

export const COLORS = {
  bg: 0x050a08,
  toxic: 0x7dff6a,
  toxicDark: 0x2c8a2a,
  bone: 0xe8dcc0,
  gold: 0xffc94a,
  danger: 0xff4a3d,
  panel: 0x101a14,
  panelEdge: 0x3a5a3a,
  text: '#f2ead6',
  textDim: '#9fb19a',
  textToxic: '#9dff8a',
  textGold: '#ffd76a',
} as const;

export const APP_VERSION = '0.6.0';
