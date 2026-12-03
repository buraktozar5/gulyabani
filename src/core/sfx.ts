import { Save } from './save';
import { JUICE } from '../config/juice';

/**
 * Tiny WebAudio synth for UI sounds. Full SFX/music system arrives in stage 5;
 * this keeps the same API (play(name)) so callers won't change.
 */
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (!ctx) {
    const C = window.AudioContext || (window as any).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number): void {
  const a = ac();
  if (!a) return;
  const v = vol * Save.data.settings.sfx;
  if (v <= 0) return;
  const jitter = 1 + (Math.random() * 2 - 1) * JUICE.audio.pitchJitter;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq * jitter, a.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo * jitter, a.currentTime + dur);
  g.gain.setValueAtTime(v, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + dur + 0.02);
}

export const Sfx = {
  unlock(): void { ac(); },
  play(name: 'click' | 'open' | 'toggle'): void {
    switch (name) {
      case 'click': tone(520, 0.08, 'triangle', 0.25, 260); break;
      case 'open': tone(220, 0.18, 'sine', 0.22, 440); break;
      case 'toggle': tone(700, 0.06, 'square', 0.12, 900); break;
    }
  },
};
