import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { JUICE } from '../config/juice';
import { t, upper } from '../core/i18n';
import { Save, type Settings } from '../core/save';
import { makeButton, setButtonLabel, uiText } from '../core/ui';
import { Ads } from '../core/ads';
import { PRIVACY_URL } from '../config/ads';
import { Sfx } from '../core/sfx';

/** Overlay settings panel — usable from Menu, Camp and (paused) Game. */
export class SettingsScene extends Phaser.Scene {
  private from = 'Menu';
  private resumeList: string[] = [];
  private panel!: Phaser.GameObjects.Container;

  constructor() { super('Settings'); }

  init(data: { from?: string; resume?: string[] }): void {
    this.from = data.from ?? 'Menu';
    this.resumeList = data.resume ?? [this.from];
  }

  create(): void {
    const { width: w, height: h } = this.scale;
    const dim = this.add.rectangle(0, 0, w, h, 0x000000, 0).setOrigin(0).setInteractive();
    this.tweens.add({ targets: dim, fillAlpha: 0.65, duration: 200 });

    const p = this.add.container(w / 2, h / 2);
    this.panel = p;
    p.add(this.add.image(0, 0, 'panel'));
    p.add(uiText(this, 0, -370, upper(t('settings')), 50, COLORS.textGold));

    const s = Save.data.settings;
    let y = -260;
    p.add(this.slider(y, t('sfx'), s.sfx, (v) => { s.sfx = v; }, true)); y += 120;
    p.add(this.slider(y, t('music'), s.music, (v) => { s.music = v; })); y += 120;
    p.add(this.toggle(y, t('haptics'), 'haptics')); y += 100;
    p.add(this.toggle(y, t('screenShake'), 'screenShake')); y += 100;

    const langLabel = () => (s.lang === 'auto' ? t('langAuto') : s.lang.toUpperCase());
    p.add(this.rowLabel(y, t('language')));
    const lb = makeButton(this, 160, y, langLabel(), { texture: 'btn-small', fontSize: 32, onClick: () => {
      const order: Settings['lang'][] = ['auto', 'tr', 'en'];
      s.lang = order[(order.indexOf(s.lang) + 1) % order.length];
      Save.save();
      this.scene.restart({ from: this.from, resume: this.resumeList });
    } });
    setButtonLabel(lb, langLabel());
    p.add(lb);

    // privacy: policy link + (EEA) consent options
    const link = (yy: number, label: string, fn: () => void) => {
      const tx = this.add.text(0, yy, label, { fontFamily: FONT_UI, fontSize: '26px', color: '#9fd0ff', stroke: '#0b0f0c', strokeThickness: 5 }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      tx.on('pointerup', fn);
      p.add(tx);
    };
    link(255, t('privacyPolicy'), () => window.open(PRIVACY_URL, '_blank'));
    if (Ads.privacyOptionsRequired) link(300, t('privacy'), () => void Ads.showPrivacyOptions());

    p.add(makeButton(this, 0, 375, upper(t('close')), { texture: 'btn-green', fontSize: 44, onClick: () => this.close() }));

    p.y = h + 500;
    this.tweens.add({ targets: p, y: h / 2, duration: JUICE.ui.panelSlideMs + 120, ease: 'Back.out(1.3)' });
  }

  private rowLabel(y: number, label: string): Phaser.GameObjects.Text {
    return this.add.text(-250, y, label, { fontFamily: FONT_UI, fontSize: '32px', color: COLORS.text, stroke: '#000', strokeThickness: 6 }).setOrigin(0, 0.5);
  }

  private slider(y: number, label: string, value: number, onChange: (v: number) => void, ping = false): Phaser.GameObjects.Container {
    const c = this.add.container(0, y);
    c.add(this.add.text(-250, -26, label, { fontFamily: FONT_UI, fontSize: '30px', color: COLORS.text, stroke: '#000', strokeThickness: 6 }).setOrigin(0, 0.5));
    const tw = 500, x0 = -250;
    const track = this.add.rectangle(x0, 26, tw, 16, 0x050806).setOrigin(0, 0.5).setStrokeStyle(3, 0x8f8467);
    const fill = this.add.rectangle(x0 + 3, 26, (tw - 6) * value, 10, COLORS.toxic).setOrigin(0, 0.5);
    const knob = this.add.circle(x0 + tw * value, 26, 22, 0xe8dcc0).setStrokeStyle(5, 0x0b0f0c);
    const pct = this.add.text(250, -26, `${Math.round(value * 100)}%`, { fontFamily: FONT_UI, fontSize: '28px', color: COLORS.textToxic, stroke: '#000', strokeThickness: 5 }).setOrigin(1, 0.5);
    c.add([track, fill, knob, pct]);
    const hit = this.add.rectangle(x0 - 20, 26, tw + 40, 70, 0, 0).setOrigin(0, 0.5).setInteractive();
    c.add(hit);
    const set = (px: number) => {
      const local = px - (this.panel.x + c.x + x0);
      const v = Phaser.Math.Clamp(Math.round((local / tw) * 20) / 20, 0, 1);
      knob.x = x0 + tw * v;
      fill.width = (tw - 6) * v;
      pct.setText(`${Math.round(v * 100)}%`);
      onChange(v);
    };
    let drag = false;
    hit.on('pointerdown', (ptr: Phaser.Input.Pointer) => { drag = true; set(ptr.x); });
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => { if (drag) set(ptr.x); });
    this.input.on('pointerup', () => {
      if (drag) { drag = false; Save.save(); if (ping) Sfx.play('toggle'); }
    });
    return c;
  }

  private toggle(y: number, label: string, key: 'haptics' | 'screenShake'): Phaser.GameObjects.Container {
    const c = this.add.container(0, y);
    c.add(this.rowLabel(0, label));
    const s = Save.data.settings;
    const bg = this.add.rectangle(190, 0, 120, 56, 0x050806).setStrokeStyle(4, 0x8f8467);
    const knob = this.add.circle(0, 0, 22, 0xe8dcc0).setStrokeStyle(4, 0x0b0f0c);
    const txt = this.add.text(0, 0, '', { fontFamily: FONT_UI, fontSize: '22px', color: '#fff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const paint = (anim: boolean) => {
      const on = s[key];
      bg.setFillStyle(on ? COLORS.toxicDark : 0x2a1512);
      const kx = on ? 220 : 160;
      if (anim) this.tweens.add({ targets: knob, x: kx, duration: 160, ease: 'Back.out(2)' });
      else knob.x = kx;
      txt.setText(on ? t('on') : t('off'));
      txt.x = on ? 160 : 220;
    };
    paint(false);
    bg.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      s[key] = !s[key];
      Save.save();
      Sfx.play('toggle');
      paint(true);
      if (key === 'haptics' && s.haptics) navigator.vibrate?.(20);
      if (key === 'screenShake' && s.screenShake) this.cameras.main.shake(150, 0.01);
    });
    c.add([bg, txt, knob]);
    return c;
  }

  private close(): void {
    this.tweens.add({
      targets: this.panel, y: this.scale.height + 500, duration: JUICE.ui.panelSlideMs, ease: 'Back.in(1.2)',
      onComplete: () => { this.scene.stop(); for (const k of this.resumeList) this.scene.resume(k); },
    });
  }
}
