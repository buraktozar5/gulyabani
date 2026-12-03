import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { Bus, Pad, formatNum } from '../core/bus';
import { readSafeArea } from '../core/safeArea';
import { makeButton } from '../core/ui';
import { Sfx } from '../core/sfx';
import { t } from '../core/i18n';
import type { HudState } from './GameScene';
import type { WeaponInfo } from '../art/weapons';
import { ART_RES } from '../art/atlas';

/** HUD overlay on its own camera (never shakes): bars, counters, floating joystick, hook button. */
export class UIScene extends Phaser.Scene {
  private hpFill!: Phaser.GameObjects.Image;
  private hpTrail!: Phaser.GameObjects.Image;
  private hpText!: Phaser.GameObjects.Text;
  private xpFill!: Phaser.GameObjects.Image;
  private lvlText!: Phaser.GameObjects.Text;
  private lvlBadge!: Phaser.GameObjects.Container;
  private goldText!: Phaser.GameObjects.Text;
  private goldIcon!: Phaser.GameObjects.Image;
  private hookBtn!: Phaser.GameObjects.Container;
  private hookCd!: Phaser.GameObjects.Graphics;
  private hookReadyGlow!: Phaser.GameObjects.Image;
  private hurtVig!: Phaser.GameObjects.Image;
  private weaponIcon!: Phaser.GameObjects.Image;
  private joyBase!: Phaser.GameObjects.Image;
  private joyKnob!: Phaser.GameObjects.Image;
  private joyId = -1;
  private joyOrigin = new Phaser.Math.Vector2();
  private shown = { hp: -1, maxHp: -1, xp: -1, level: -1, gold: -1, ready: false };
  private trailW = 1;
  private goldShown = 0;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private barW = 300;

  constructor() { super('UI'); }

  create(): void {
    const { width: w, height: h } = this.scale;
    const safe = readSafeArea(h);
    const top = safe.top + 18, left = safe.left + 20;
    this.shown = { hp: -1, maxHp: -1, xp: -1, level: -1, gold: -1, ready: false };
    this.goldShown = 0;
    Pad.x = Pad.y = 0; Pad.active = false; Pad.hookPressed = false;

    this.add.image(w / 2, h / 2, 'vignette').setDisplaySize(w * 1.15, h * 1.1).setAlpha(0.7);
    this.hurtVig = this.add.image(w / 2, h / 2, 'vignette').setDisplaySize(w * 1.05, h * 1.05).setTint(0xff2020).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);

    // ---- HP bar
    const bx = left + 70, by = top + 34;
    this.add.image(bx - 8, by, 'bar-frame').setOrigin(0, 0.5);
    this.hpTrail = this.add.image(bx, by, 'bar-fill').setOrigin(0, 0.5).setTint(0xfff2d0);
    this.hpFill = this.add.image(bx, by, 'bar-fill').setOrigin(0, 0.5).setTint(0xe8392c);
    this.add.image(bx, by - 6, 'bar-gloss').setOrigin(0, 0.5).setAlpha(0.5);
    this.add.image(left + 38, by, 'heart').setScale(0.9);
    this.hpText = this.add.text(bx + this.barW / 2, by, '', { fontFamily: FONT_UI, fontSize: '24px', color: '#fff', stroke: '#140d09', strokeThickness: 5 }).setOrigin(0.5);

    // ---- XP bar + level badge
    const xy = by + 46;
    this.add.image(bx - 8, xy, 'bar-frame').setOrigin(0, 0.5).setScale(1, 0.62);
    this.xpFill = this.add.image(bx, xy, 'bar-fill').setOrigin(0, 0.5).setTint(0x6aff4a).setScale(0, 0.55);
    const badge = this.add.image(0, 0, 'badge');
    this.lvlText = this.add.text(0, -2, '1', { fontFamily: FONT_UI, fontSize: '30px', color: '#fff', stroke: '#140d09', strokeThickness: 6 }).setOrigin(0.5);
    this.lvlBadge = this.add.container(left + 38, xy + 2, [badge, this.lvlText]);

    // ---- gold counter + pause
    const pause = makeButton(this, w - safe.right - 62, top + 48, '', { texture: 'btn-round', onClick: () => this.pauseGame() });
    pause.setScale(0.85);
    pause.add(this.add.image(0, -4, 'pause-icon'));
    this.goldIcon = this.add.image(w - safe.right - 136, top + 44, 'cast', 'i_coin').setScale(0.5 * 1.5);
    this.goldText = this.add.text(w - safe.right - 162, top + 42, '0', { fontFamily: FONT_UI, fontSize: '40px', color: COLORS.textGold, stroke: '#140d09', strokeThickness: 7 }).setOrigin(1, 0.5);

    // ---- weapon test button (stage 2 only — equipment system replaces it)
    const wb = makeButton(this, w - safe.right - 62, top + 150, '', { texture: 'btn-round', onClick: () => Bus.emit('ui-weapon') });
    wb.setScale(0.85);
    this.weaponIcon = this.add.image(0, -4, 'cast', 'w_cleaver').setScale(0.5 * 0.42).setAngle(35);
    wb.add(this.weaponIcon);
    this.add.text(w - safe.right - 62, top + 206, t('weaponTest'), { fontFamily: FONT_UI, fontSize: '16px', color: COLORS.textDim, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);

    // ---- HOOK button
    const hx = w - safe.right - 128, hy = h - safe.bottom - 170;
    this.hookReadyGlow = this.add.image(hx, hy, 'glow').setTint(0x7dff6a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.6).setAlpha(0);
    const hb = this.add.image(0, 0, 'btn-hook');
    const hi = this.add.image(-4, -4, 'cast', 'i_hook').setScale(0.5 * 1.7).setAngle(-25);
    this.hookCd = this.add.graphics();
    const label = this.add.text(0, 66, t('hook'), { fontFamily: FONT_UI, fontSize: '22px', color: '#fff', stroke: '#140d09', strokeThickness: 5 }).setOrigin(0.5);
    this.hookBtn = this.add.container(hx, hy, [hb, hi, this.hookCd, label]);
    this.hookBtn.setSize(200, 200).setInteractive(new Phaser.Geom.Circle(0, 0, 105), Phaser.Geom.Circle.Contains);
    this.hookBtn.on('pointerdown', () => {
      Pad.hookPressed = true;
      this.tweens.add({ targets: this.hookBtn, scale: 0.88, duration: 60, yoyo: true, ease: 'Quad.out' });
    });

    // ---- floating joystick (left ~60% of the screen)
    this.joyBase = this.add.image(0, 0, 'joy-base').setAlpha(0);
    this.joyKnob = this.add.image(0, 0, 'joy-knob').setAlpha(0);
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      Sfx.unlock();
      if (this.joyId !== -1 || over.length > 0) return;
      if (ptr.x > w * 0.62 && ptr.y > h * 0.55) return; // right-bottom belongs to the action buttons
      this.joyId = ptr.id;
      this.joyOrigin.set(ptr.x, ptr.y);
      this.joyBase.setPosition(ptr.x, ptr.y).setAlpha(0.85).setScale(0.7);
      this.joyKnob.setPosition(ptr.x, ptr.y).setAlpha(1);
      this.tweens.add({ targets: this.joyBase, scale: 1, duration: 120, ease: 'Back.out(2)' });
      Pad.active = true;
    });
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (ptr.id !== this.joyId) return;
      const R = 92;
      let dx = ptr.x - this.joyOrigin.x, dy = ptr.y - this.joyOrigin.y;
      const d = Math.hypot(dx, dy);
      if (d > R * 1.6) {
        // drag the base along when the thumb slides far (feels better on phones)
        const pull = d - R * 1.6;
        this.joyOrigin.x += (dx / d) * pull; this.joyOrigin.y += (dy / d) * pull;
        this.joyBase.setPosition(this.joyOrigin.x, this.joyOrigin.y);
        dx = ptr.x - this.joyOrigin.x; dy = ptr.y - this.joyOrigin.y;
      }
      const dd = Math.hypot(dx, dy);
      const k = dd > R ? R / dd : 1;
      this.joyKnob.setPosition(this.joyOrigin.x + dx * k, this.joyOrigin.y + dy * k);
      const mag = Math.min(1, dd / R);
      const dz = 0.12;
      const m = mag < dz ? 0 : (mag - dz) / (1 - dz);
      Pad.x = dd > 0 ? (dx / dd) * m : 0;
      Pad.y = dd > 0 ? (dy / dd) * m : 0;
    });
    const release = (ptr: Phaser.Input.Pointer) => {
      if (ptr.id !== this.joyId) return;
      this.joyId = -1;
      Pad.x = Pad.y = 0; Pad.active = false;
      this.tweens.add({ targets: [this.joyBase, this.joyKnob], alpha: 0, duration: 160 });
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);

    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.joyId = -1;
      Pad.x = Pad.y = 0; Pad.active = false;
      this.joyBase.setAlpha(0); this.joyKnob.setAlpha(0);
    });

    // keyboard for desktop testing
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE') as Record<string, Phaser.Input.Keyboard.Key>;
    this.keys.SPACE.on('down', () => { Pad.hookPressed = true; });

    // bus
    const onHud = (s: HudState) => this.onHud(s);
    const onGold = (x: number, y: number) => this.flyIcon(x, y, true);
    const onXp = (x: number, y: number) => this.flyIcon(x, y, false);
    const onHurt = () => {
      this.hurtVig.setAlpha(0.75);
      this.tweens.add({ targets: this.hurtVig, alpha: 0, duration: 420 });
    };
    const onLevel = (lv: number) => this.onLevel(lv);
    const onWeapon = (wi: WeaponInfo) => { this.weaponIcon.setFrame(wi.frame); this.weaponIcon.setScale((0.42 / ART_RES) * (wi.id === 'scythe' ? 0.85 : 1)); };
    Bus.on('hud', onHud); Bus.on('gold-fly', onGold); Bus.on('xp-fly', onXp); Bus.on('player-hurt', onHurt); Bus.on('levelup', onLevel); Bus.on('weapon', onWeapon);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      Bus.off('hud', onHud); Bus.off('gold-fly', onGold); Bus.off('xp-fly', onXp); Bus.off('player-hurt', onHurt); Bus.off('levelup', onLevel); Bus.off('weapon', onWeapon);
    });
  }

  update(_t: number, delta: number): void {
    // keyboard fallback
    if (this.joyId === -1) {
      const k = this.keys;
      const x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
      const y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
      const d = Math.hypot(x, y) || 1;
      Pad.x = x / d; Pad.y = y / d; Pad.active = x !== 0 || y !== 0;
    }
    // HP damage trail catches up slowly
    const target = this.hpFill.scaleX;
    if (this.trailW > target) this.trailW = Math.max(target, this.trailW - delta * 0.0006);
    else this.trailW = target;
    this.hpTrail.scaleX = this.trailW;
  }

  private onHud(s: HudState): void {
    if (s.hp !== this.shown.hp || s.maxHp !== this.shown.maxHp) {
      const f = Phaser.Math.Clamp(s.hp / s.maxHp, 0, 1);
      if (s.hp > this.shown.hp && this.shown.hp >= 0) this.trailW = f;
      this.hpFill.scaleX = f;
      this.hpText.setText(`${formatNum(Math.ceil(s.hp))} / ${formatNum(s.maxHp)}`);
      this.shown.hp = s.hp; this.shown.maxHp = s.maxHp;
    }
    if (s.xp !== this.shown.xp) {
      const f = Phaser.Math.Clamp(s.xp / s.need, 0, 1);
      this.tweens.add({ targets: this.xpFill, scaleX: f, duration: 150, ease: 'Quad.out' });
      this.shown.xp = s.xp;
    }
    if (s.level !== this.shown.level) { this.lvlText.setText(String(s.level)); this.shown.level = s.level; }
    // hook cooldown sweep
    const g = this.hookCd;
    g.clear();
    const ready = s.hookCd <= 0;
    if (!ready) {
      const f = s.hookCd / s.hookMax;
      g.fillStyle(0x000000, 0.6);
      g.slice(0, 0, 86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, false);
      g.fillPath();
    }
    if (ready && !this.shown.ready) {
      this.tweens.add({ targets: this.hookBtn, scale: 1.12, duration: 110, yoyo: true, ease: 'Quad.out' });
      this.hookReadyGlow.setAlpha(0.7);
      this.tweens.add({ targets: this.hookReadyGlow, alpha: 0.18, duration: 500 });
    }
    this.shown.ready = ready;
  }

  private flyIcon(x: number, y: number, gold: boolean): void {
    const target = gold ? this.goldIcon : this.lvlBadge;
    const ic = gold ? this.add.image(x, y, 'cast', 'i_coin').setScale(0.5 * 1.1) : this.add.image(x, y, 'orb').setScale(0.6);
    const cx = (x + target.x) / 2 + (Math.random() - 0.5) * 200, cy = Math.min(y, target.y) + 80 + Math.random() * 80;
    const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x, y), new Phaser.Math.Vector2(cx, cy), new Phaser.Math.Vector2(target.x, target.y));
    const prox = { t: 0 };
    const pt = new Phaser.Math.Vector2();
    this.tweens.add({
      targets: prox, t: 1, duration: 420 + Math.random() * 120, ease: 'Cubic.in',
      onUpdate: () => { curve.getPoint(prox.t, pt); ic.setPosition(pt.x, pt.y); },
      onComplete: () => {
        ic.destroy();
        this.tweens.killTweensOf(target);
        target.setScale(gold ? 0.5 * 1.5 : 1);
        this.tweens.add({ targets: target, scale: (gold ? 0.5 * 1.5 : 1) * 1.35, duration: 70, yoyo: true, ease: 'Quad.out' });
        if (gold) {
          this.goldShown++;
          this.goldText.setText(formatNum(this.goldShown));
          this.tweens.add({ targets: this.goldText, scale: 1.25, duration: 70, yoyo: true });
        }
      },
    });
  }

  private onLevel(lv: number): void {
    const { width: w, height: h } = this.scale;
    const txt = this.add.text(w / 2, h * 0.32, t('levelUp'), { fontFamily: FONT_UI, fontSize: '64px', color: '#d8ffb0', stroke: '#0b2a0b', strokeThickness: 12 })
      .setOrigin(0.5).setScale(0).setShadow(0, 6, '#000', 4, true, true);
    const sub = this.add.text(w / 2, h * 0.32 + 64, `${t('level')} ${lv}`, { fontFamily: FONT_UI, fontSize: '38px', color: COLORS.textGold, stroke: '#140d09', strokeThickness: 8 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: txt, scale: 1, duration: 380, ease: 'Back.out(3)' });
    this.tweens.add({ targets: sub, alpha: 1, delay: 150, duration: 200 });
    this.tweens.add({ targets: [txt, sub], alpha: 0, y: '-=40', delay: 1300, duration: 400, onComplete: () => { txt.destroy(); sub.destroy(); } });
    this.tweens.add({ targets: this.lvlBadge, scale: 1.5, duration: 150, yoyo: true, ease: 'Quad.out' });
  }

  private pauseGame(): void {
    Pad.x = Pad.y = 0;
    this.scene.pause('Game');
    this.scene.pause();
    this.scene.launch('Settings', { from: 'Game', resume: ['Game', 'UI'] });
    this.scene.bringToTop('Settings');
  }
}
