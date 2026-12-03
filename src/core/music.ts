import { Save } from './save';
import { audioGraph } from './sfx';
import { mulberry32 } from './rng';

/**
 * Procedural music (no audio files — CC0 by construction). A tiny step sequencer schedules
 * pad, bass, lead and drums ahead of time on the WebAudio clock. Each region has its own
 * key, tempo, timbre and groove; boss fights add an "intensity" layer on top of the same track.
 */
type Drums = 'none' | 'soft' | 'tribal' | 'heavy' | 'ritual';
interface Track {
  bpm: number;
  root: number; // MIDI note of the tonic
  scale: number[];
  /** chord roots as scale degrees, one per 2 bars */
  chords: number[];
  pad: { type: OscillatorType; cutoff: number; vol: number };
  lead: { type: OscillatorType; vol: number; density: number; oct: number; decay: number };
  bass: { type: OscillatorType; vol: number; pattern: number[] };
  drums: Drums;
  seed: number;
}

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const PHRYG = [0, 1, 3, 5, 7, 8, 10];
const HARM = [0, 2, 3, 5, 7, 8, 11];

export const TRACKS: Record<string, Track> = {
  menu: { bpm: 68, root: 50, scale: MINOR, chords: [0, 5, 3, 4], pad: { type: 'sawtooth', cutoff: 900, vol: 0.05 }, lead: { type: 'sine', vol: 0.07, density: 0.18, oct: 2, decay: 1.6 }, bass: { type: 'triangle', vol: 0.09, pattern: [0] }, drums: 'none', seed: 3 },
  swamp: { bpm: 84, root: 50, scale: MINOR, chords: [0, 5, 6, 4], pad: { type: 'sawtooth', cutoff: 1100, vol: 0.04 }, lead: { type: 'triangle', vol: 0.08, density: 0.3, oct: 2, decay: 0.5 }, bass: { type: 'triangle', vol: 0.12, pattern: [0, 6, 10] }, drums: 'soft', seed: 11 },
  bone: { bpm: 96, root: 52, scale: PHRYG, chords: [0, 1, 0, 6], pad: { type: 'triangle', cutoff: 1400, vol: 0.05 }, lead: { type: 'square', vol: 0.045, density: 0.34, oct: 2, decay: 0.22 }, bass: { type: 'square', vol: 0.06, pattern: [0, 3, 8, 11] }, drums: 'tribal', seed: 23 },
  cave: { bpm: 104, root: 45, scale: HARM, chords: [0, 5, 3, 4], pad: { type: 'sawtooth', cutoff: 700, vol: 0.05 }, lead: { type: 'sine', vol: 0.07, density: 0.26, oct: 3, decay: 0.9 }, bass: { type: 'sawtooth', vol: 0.06, pattern: [0, 2, 8, 10, 12] }, drums: 'heavy', seed: 37 },
  temple: { bpm: 76, root: 49, scale: MINOR, chords: [0, 3, 5, 4], pad: { type: 'sawtooth', cutoff: 1600, vol: 0.045 }, lead: { type: 'sine', vol: 0.08, density: 0.2, oct: 3, decay: 2.2 }, bass: { type: 'triangle', vol: 0.11, pattern: [0, 8] }, drums: 'ritual', seed: 41 },
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class MusicEngine {
  private bus: GainNode | null = null;
  private track: Track | null = null;
  private name = '';
  private step = 0;
  private next = 0;
  private timer: number | null = null;
  private motif: (number | null)[] = [];
  intensity = 0;

  play(name: string): void {
    if (name === this.name) return;
    const g = audioGraph();
    this.name = name;
    if (!g) return;
    const { ctx } = g;
    // fade the old bus out, start a new one
    if (this.bus) {
      const old = this.bus;
      old.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.setValueAtTime(old.gain.value, ctx.currentTime);
      old.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
      setTimeout(() => old.disconnect(), 1500);
    }
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(this.level(), ctx.currentTime + 1.5);
    bus.connect(g.out);
    this.bus = bus;
    this.track = TRACKS[name] ?? TRACKS.menu;
    this.step = 0;
    this.next = ctx.currentTime + 0.1;
    this.intensity = 0;
    this.buildMotif();
    if (this.timer === null) this.timer = window.setInterval(() => this.tick(), 30);
  }

  stop(): void {
    const g = audioGraph();
    if (g && this.bus) this.bus.gain.linearRampToValueAtTime(0, g.ctx.currentTime + 0.8);
    this.name = '';
  }

  setIntensity(v: number): void { this.intensity = v; }

  private level(): number { return 0.9 * Save.data.settings.music; }

  /** 32-step (2 bar) lead motif from the track seed: a loop that feels composed, not random */
  private buildMotif(): void {
    const t = this.track!;
    const r = mulberry32(t.seed);
    this.motif = [];
    let deg = 2;
    for (let i = 0; i < 32; i++) {
      const strong = i % 4 === 0;
      if (r() < t.lead.density * (strong ? 1.8 : 0.7)) {
        deg += Math.round((r() - 0.5) * 4);
        deg = Math.max(0, Math.min(9, deg));
        this.motif.push(deg);
      } else this.motif.push(null);
    }
  }

  private tick(): void {
    const g = audioGraph();
    if (!g || !this.track || !this.bus || !this.name) return;
    const { ctx } = g;
    if (ctx.state !== 'running') { this.next = ctx.currentTime + 0.1; return; }
    const target = this.level();
    if (Math.abs(this.bus.gain.value - target) > 0.01 && ctx.currentTime > this.next - 0.2) this.bus.gain.setTargetAtTime(target, ctx.currentTime, 0.2);
    const stepDur = 60 / this.track.bpm / 4;
    while (this.next < ctx.currentTime + 0.15) {
      this.schedule(this.step, this.next);
      this.next += stepDur;
      this.step++;
    }
  }

  private note(deg: number, oct = 0): number {
    const t = this.track!;
    const n = t.scale.length;
    const o = Math.floor(deg / n);
    return t.root + 12 * (oct + o) + t.scale[((deg % n) + n) % n];
  }

  private schedule(step: number, time: number): void {
    const t = this.track!;
    const g = audioGraph()!;
    const s16 = step % 16;
    const bar = Math.floor(step / 16);
    const chord = t.chords[Math.floor(bar / 2) % t.chords.length];
    const beat = 60 / t.bpm;
    const hi = this.intensity;

    // pad: new chord every 2 bars
    if (step % 32 === 0) {
      for (const d of [0, 2, 4]) this.pad(mtof(this.note(chord + d, 0)), time, beat * 8, t.pad);
    }
    // bass
    if (t.bass.pattern.includes(s16) || (hi > 0 && s16 % 4 === 0)) {
      const root = this.note(chord, -1);
      this.pluck(mtof(s16 === 8 && t.bass.pattern.length > 2 ? root + 7 : root), time, beat * 0.9, t.bass.type, t.bass.vol * (hi ? 1.3 : 1), 300 + hi * 500);
    }
    // lead motif (transposed with the chord)
    const m = this.motif[step % 32];
    if (m !== null && m !== undefined) {
      this.pluck(mtof(this.note(m + chord, t.lead.oct)), time, t.lead.decay, t.lead.type, t.lead.vol, 4000);
    }
    // drums
    const D = t.drums;
    if (D !== 'none') {
      const kick = D === 'heavy' ? [0, 6, 8, 11] : D === 'tribal' ? [0, 3, 8, 10] : D === 'ritual' ? [0, 10] : [0, 8];
      if (kick.includes(s16) || (hi > 0 && s16 % 4 === 0)) this.kick(time, D === 'heavy' ? 0.5 : 0.35);
      if (D === 'tribal' && (s16 === 4 || s16 === 12 || s16 === 14)) this.tom(time, s16 === 14 ? 180 : 130);
      if (D === 'ritual' && (s16 === 4 || s16 === 12)) this.tom(time, 90);
      if ((D === 'soft' || D === 'heavy') && (s16 === 4 || s16 === 12)) this.snare(time, D === 'heavy' ? 0.22 : 0.12);
      const hatEvery = hi > 0 ? 2 : D === 'heavy' ? 2 : 4;
      if (s16 % hatEvery === 2 % hatEvery) this.hat(time, D === 'ritual' ? 0.025 : 0.04);
    } else if (hi > 0 && s16 % 4 === 0) this.kick(time, 0.35);
    if (hi > 0 && (s16 === 4 || s16 === 12)) this.snare(time, 0.2);
    void g;
  }

  // ---------------------------------------------------------------- voices
  private env(gain: GainNode, time: number, v: number, a: number, dur: number): void {
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), time + a);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  }

  private pad(freq: number, time: number, dur: number, p: Track['pad']): void {
    const { ctx } = audioGraph()!;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = p.cutoff; f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(p.vol, time + dur * 0.3);
    g.gain.setValueAtTime(p.vol, time + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur * 1.05);
    for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = p.type; o.frequency.value = freq; o.detune.value = det;
      o.connect(f); o.start(time); o.stop(time + dur * 1.1);
    }
    f.connect(g).connect(this.bus!);
  }

  private pluck(freq: number, time: number, dur: number, type: OscillatorType, v: number, cutoff: number): void {
    const { ctx } = audioGraph()!;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, time); f.frequency.exponentialRampToValueAtTime(Math.max(200, cutoff * 0.25), time + dur);
    const g = ctx.createGain(); this.env(g, time, v, 0.006, dur);
    o.connect(f).connect(g).connect(this.bus!);
    o.start(time); o.stop(time + dur + 0.05);
  }

  private kick(time: number, v: number): void {
    const { ctx } = audioGraph()!;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, time); o.frequency.exponentialRampToValueAtTime(42, time + 0.18);
    const g = ctx.createGain(); this.env(g, time, v, 0.003, 0.32);
    o.connect(g).connect(this.bus!); o.start(time); o.stop(time + 0.4);
  }

  private tom(time: number, f0: number): void {
    const { ctx } = audioGraph()!;
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(f0, time); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, time + 0.25);
    const g = ctx.createGain(); this.env(g, time, 0.22, 0.004, 0.3);
    o.connect(g).connect(this.bus!); o.start(time); o.stop(time + 0.35);
  }

  private noiseHit(time: number, v: number, type: BiquadFilterType, freq: number, dur: number): void {
    const { ctx, noise } = audioGraph()!;
    const src = ctx.createBufferSource(); src.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.8;
    const g = ctx.createGain(); this.env(g, time, v, 0.002, dur);
    src.connect(f).connect(g).connect(this.bus!);
    src.start(time, Math.random() * 0.5); src.stop(time + dur + 0.05);
  }
  private snare(time: number, v: number): void { this.noiseHit(time, v, 'bandpass', 1800, 0.16); }
  private hat(time: number, v: number): void { this.noiseHit(time, v, 'highpass', 7000, 0.05); }
}

export const Music = new MusicEngine();

// pause audio entirely while the app is in the background
document.addEventListener('visibilitychange', () => {
  const g = audioGraph();
  if (!g) return;
  if (document.hidden) void g.ctx.suspend(); else void g.ctx.resume();
});
