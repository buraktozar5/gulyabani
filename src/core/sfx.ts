import { Save } from './save';
import { JUICE } from '../config/juice';

/**
 * Procedural WebAudio sound effects (no files, CC0 by construction).
 * Every play has a small random pitch shift so repeated hits never sound identical.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function ac(): AudioContext | null {
  if (!ctx) {
    const C = window.AudioContext || (window as any).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

const jit = () => 1 + (Math.random() * 2 - 1) * JUICE.audio.pitchJitter;

function vol(v: number): number { return v * Save.data.settings.sfx; }

function tone(freq: number, dur: number, type: OscillatorType, v: number, slideTo?: number, delay = 0): void {
  const a = ac();
  if (!a || !master || vol(v) <= 0) return;
  const t0 = a.currentTime + delay;
  const j = jit();
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq * j, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo * j), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol(v), t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(dur: number, v: number, filter: BiquadFilterType, f0: number, f1?: number, q = 1, delay = 0): void {
  const a = ac();
  if (!a || !master || !noiseBuf || vol(v) <= 0) return;
  const t0 = a.currentTime + delay;
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  src.playbackRate.value = jit();
  const f = a.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0 * jit(), t0);
  if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol(v), t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + dur + 0.05);
}

export type SfxName = 'click' | 'open' | 'toggle' | 'swing' | 'hit' | 'crit' | 'hookThrow' | 'hookHit' | 'gulp' | 'burp'
  | 'coin' | 'xp' | 'levelup' | 'hurt' | 'squish' | 'step' | 'heal';

export const Sfx = {
  unlock(): void { ac(); },
  play(name: SfxName): void {
    switch (name) {
      case 'click': tone(520, 0.08, 'triangle', 0.25, 260); break;
      case 'open': tone(220, 0.18, 'sine', 0.22, 440); break;
      case 'toggle': tone(700, 0.06, 'square', 0.12, 900); break;
      case 'swing': noise(0.16, 0.22, 'bandpass', 600, 2400, 1.2); break;
      case 'hit':
        tone(140, 0.12, 'sine', 0.5, 50);
        noise(0.08, 0.35, 'lowpass', 2200, 400, 0.8);
        break;
      case 'crit':
        tone(170, 0.18, 'sine', 0.6, 40);
        noise(0.12, 0.45, 'lowpass', 4000, 300, 0.8);
        tone(1400, 0.12, 'triangle', 0.12, 700);
        break;
      case 'hookThrow':
        for (let i = 0; i < 5; i++) noise(0.03, 0.15, 'highpass', 3000 + i * 300, undefined, 2, i * 0.035);
        noise(0.2, 0.12, 'bandpass', 900, 2000, 1);
        break;
      case 'hookHit':
        tone(900, 0.12, 'square', 0.12, 300);
        noise(0.06, 0.3, 'highpass', 2500, undefined, 1);
        break;
      case 'gulp':
        tone(320, 0.22, 'sine', 0.5, 70);
        tone(160, 0.18, 'triangle', 0.3, 60, 0.08);
        break;
      case 'burp': {
        const a = ac();
        if (!a || !master || vol(0.35) <= 0) break;
        const t0 = a.currentTime;
        const o = a.createOscillator(); o.type = 'sawtooth';
        const lfo = a.createOscillator(); lfo.frequency.value = 28;
        const lg = a.createGain(); lg.gain.value = 25;
        lfo.connect(lg).connect(o.frequency);
        o.frequency.setValueAtTime(110 * jit(), t0);
        o.frequency.exponentialRampToValueAtTime(70, t0 + 0.4);
        const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
        const g = a.createGain();
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol(0.35), t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
        o.connect(f).connect(g).connect(master);
        o.start(t0); lfo.start(t0); o.stop(t0 + 0.45); lfo.stop(t0 + 0.45);
        break;
      }
      case 'coin': tone(1320, 0.07, 'square', 0.08); tone(1760, 0.12, 'square', 0.08, undefined, 0.05); break;
      case 'xp': tone(880 + Math.random() * 400, 0.08, 'sine', 0.12, 1600); break;
      case 'heal': tone(500, 0.2, 'sine', 0.18, 900); break;
      case 'levelup': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.2, undefined, i * 0.08)); break;
      case 'hurt': tone(110, 0.2, 'sawtooth', 0.25, 50); noise(0.1, 0.3, 'lowpass', 900, 200); break;
      case 'squish': noise(0.18, 0.35, 'lowpass', 1400, 150, 3); tone(90, 0.15, 'sine', 0.3, 40); break;
      case 'step': noise(0.05, 0.08, 'lowpass', 500, 150, 1); break;
    }
  },
};

/** Shared audio graph for the music engine. */
export function audioGraph(): { ctx: AudioContext; out: AudioNode; noise: AudioBuffer } | null {
  const a = ac();
  if (!a || !master || !noiseBuf) return null;
  return { ctx: a, out: master, noise: noiseBuf };
}
