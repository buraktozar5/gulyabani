import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { Bus, Pad, formatNum } from '../core/bus';
import { readSafeArea } from '../core/safeArea';
import { makeButton } from '../core/ui';
import { Sfx } from '../core/sfx';
import { t, upper } from '../core/i18n';
import type { HudState, RegionInfo } from './GameScene';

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
  private joyBase!: Phaser.GameObjects.Image;
  private joyKnob!: Phaser.GameObjects.Image;
  private joyId = -1;
  private joyOrigin = new Phaser.Math.Vector2();
  private shown = { hp: -1, maxHp: -1, xp: -1, level: -1, gold: -1, ready: false };
  private trailW = 1;
  private goldShown = 0;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private barW = 300;
  private quotaBox!: Phaser.GameObjects.Container;
  private quotaFill!: Phaser.GameObjects.Image;
  private quotaText!: Phaser.GameObjects.Text;
  private bossBox!: Phaser.GameObjects.Container;
  private bossFill!: Phaser.GameObjects.Image;
  private bossTrail!: Phaser.GameObjects.Image;
  private bossName!: Phaser.GameObjects.Text;
  private bossTrailW = 1;
  private arrow!: Phaser.GameObjects.Container;
  private shownQuota = -1;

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
    const onGold = (x: number, y: number, n = 1) => this.flyIcon(x, y, true, n);
    const onXp = (x: number, y: number) => this.flyIcon(x, y, false);
    const onHurt = () => {
      this.hurtVig.setAlpha(0.75);
      this.tweens.add({ targets: this.hurtVig, alpha: 0, duration: 420 });
    };
    const onLevel = (lv: number) => this.onLevel(lv);
    const onTut = (n: number) => this.tutorial(n);
    this.buildProgressUi(w, h, top);
    const onRegion = (r: RegionInfo) => this.banner(r);
    const onWarn = (name: string) => this.bossWarn(name);
    const onBossUp = (name: string) => this.showBoss(name);
    const onBossDead = () => this.bossDead();
    const onPortal = () => this.bigText(t('gateOpen'), h * 0.4, 34, COLORS.textToxic, 2200);
    Bus.on('region', onRegion); Bus.on('boss-warn', onWarn); Bus.on('boss-up', onBossUp); Bus.on('boss-dead', onBossDead); Bus.on('portal-open', onPortal);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      Bus.off('region', onRegion); Bus.off('boss-warn', onWarn); Bus.off('boss-up', onBossUp); Bus.off('boss-dead', onBossDead); Bus.off('portal-open', onPortal);
    });
    Bus.on('hud', onHud); Bus.on('gold-fly', onGold); Bus.on('xp-fly', onXp); Bus.on('player-hurt', onHurt); Bus.on('levelup', onLevel); Bus.on('tut', onTut);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      Bus.off('hud', onHud); Bus.off('gold-fly', onGold); Bus.off('xp-fly', onXp); Bus.off('player-hurt', onHurt); Bus.off('levelup', onLevel); Bus.off('tut', onTut);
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
    if (this.bossBox.visible) {
      const bt = this.bossFill.scaleX;
      this.bossTrailW = this.bossTrailW > bt ? Math.max(bt, this.bossTrailW - delta * 0.00035) : bt;
      this.bossTrail.scaleX = this.bossTrailW;
    }
    if (this.arrow.visible) (this.arrow.getAt(0) as Phaser.GameObjects.Image).setScale(1 + Math.sin(_t * 0.012) * 0.15);
  }

  // ---------------------------------------------------------------- tutorial
  private tutBox: Phaser.GameObjects.Container | null = null;
  private tutExtras: Phaser.GameObjects.GameObject[] = [];

  private tutorial(n: number): void {
    const { width: w, height: h } = this.scale;
    const clear = () => {
      for (const o of this.tutExtras) { this.tweens.killTweensOf(o); o.destroy(); }
      this.tutExtras = [];
      if (this.tutBox) { const b = this.tutBox; this.tutBox = null; this.tweens.add({ targets: b, alpha: 0, y: b.y + 30, duration: 200, onComplete: () => b.destroy() }); }
    };
    clear();
    const key = (['tutMove', 'tutAttack', 'tutHook', 'tutDevour', 'tutDone'] as const)[n];
    if (!key) return;
    const y = n >= 2 ? h * 0.6 : h * 0.66;
    const tx = this.add.text(0, 0, t(key), { fontFamily: FONT_UI, fontSize: '34px', color: '#fff', stroke: '#0b0f0c', strokeThickness: 7, align: 'center' }).setOrigin(0.5).setLineSpacing(6);
    const bg = this.add.rectangle(0, 0, Math.max(420, tx.width + 60), tx.height + 40, 0x0b0f0c, 0.72).setStrokeStyle(3, 0x9dff8a, 0.8);
    const box = this.add.container(w / 2, y + 30, [bg, tx]).setAlpha(0);
    this.tweens.add({ targets: box, alpha: 1, y, duration: 260, ease: 'Back.out(2)' });
    this.tutBox = box;
    Sfx.play('open');
    if (n === 0) {
      // a ghost thumb that drags on the left side
      const hand = this.add.circle(w * 0.28, h * 0.78, 34, 0xffffff, 0.75).setStrokeStyle(5, 0x0b0f0c);
      const ring = this.add.image(w * 0.28, h * 0.78, 'joy-base').setAlpha(0.6).setScale(0.8);
      this.tweens.add({ targets: hand, x: { from: w * 0.28 - 60, to: w * 0.28 + 60 }, y: { from: h * 0.78 + 20, to: h * 0.78 - 40 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tutExtras.push(ring, hand);
    } else if (n === 2 || n === 3) {
      // point at the hook button
      const hb = this.hookBtn;
      const ring = this.add.circle(hb.x, hb.y, 110).setStrokeStyle(8, 0x9dff8a).setFillStyle(0x9dff8a, 0.08);
      this.tweens.add({ targets: ring, scale: 1.18, alpha: 0.4, duration: 500, yoyo: true, repeat: -1 });
      const arrow = this.add.text(hb.x - 150, hb.y - 140, '➘', { fontFamily: FONT_UI, fontSize: '90px', color: '#9dff8a', stroke: '#0b0f0c', strokeThickness: 8 }).setOrigin(0.5);
      this.tweens.add({ targets: arrow, x: arrow.x + 24, y: arrow.y + 24, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tutExtras.push(ring, arrow);
    } else if (n === 4) {
      this.time.delayedCall(1800, () => { if (this.tutBox === box) clear(); });
    }
  }

  // ---------------------------------------------------------------- region / boss UI
  private buildProgressUi(w: number, h: number, top: number): void {
    const y = top + 150;
    // kill quota bar (fills up until the warden comes)
    const frame = this.add.image(0, 0, 'bar-frame').setScale(0.95, 0.55);
    this.quotaFill = this.add.image(-142, 0, 'bar-fill').setOrigin(0, 0.5).setTint(0xc8a050).setScale(0, 0.45);
    const skull = this.add.image(-168, 0, 'cast', 'd_skull').setScale(0.5 * 0.55);
    this.quotaText = this.add.text(0, 0, '', { fontFamily: FONT_UI, fontSize: '18px', color: '#fff', stroke: '#140d09', strokeThickness: 4 }).setOrigin(0.5);
    this.quotaBox = this.add.container(w / 2, y, [frame, this.quotaFill, skull, this.quotaText]);

    // boss bar
    const bw = 560;
    const bframe = this.add.image(0, 0, 'bar-frame').setDisplaySize(bw + 36, 46);
    this.bossTrail = this.add.image(-bw / 2, 0, 'bar-fill').setOrigin(0, 0.5).setTint(0xfff2d0).setDisplaySize(bw, 30);
    this.bossFill = this.add.image(-bw / 2, 0, 'bar-fill').setOrigin(0, 0.5).setTint(0xb02aff).setDisplaySize(bw, 30);
    const gloss = this.add.image(-bw / 2, -7, 'bar-gloss').setOrigin(0, 0.5).setDisplaySize(bw, 8).setAlpha(0.45);
    this.bossName = this.add.text(0, -42, '', { fontFamily: FONT_UI, fontSize: '30px', color: '#ffd8d0', stroke: '#140d09', strokeThickness: 7 }).setOrigin(0.5);
    const skullL = this.add.image(-bw / 2 - 26, 0, 'cast', 'd_skull').setScale(0.5 * 0.7);
    this.bossBox = this.add.container(w / 2, y + 16, [bframe, this.bossTrail, this.bossFill, gloss, skullL, this.bossName]).setVisible(false);
    // remember base scales so scaleX can be driven as a 0..1 fraction
    this.bossFill.setData('sx', this.bossFill.scaleX);
    this.bossTrail.setData('sx', this.bossTrail.scaleX);

    // portal arrow
    const g = this.add.graphics();
    g.fillStyle(0x0b0f0c, 1); g.fillTriangle(30, 0, -18, -24, -18, 24);
    g.fillStyle(0x9dff8a, 1); g.fillTriangle(22, 0, -12, -17, -12, 17);
    const gl = this.add.image(0, 0, 'glow').setTint(0x7dff6a).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2).setAlpha(0.6);
    this.arrow = this.add.container(0, 0, [gl, g]).setVisible(false);
    void h;
  }

  private banner(r: RegionInfo): void {
    const { width: w, height: h } = this.scale;
    this.quotaBox.setVisible(true); this.bossBox.setVisible(false);
    this.shownQuota = -1;
    const sub = this.add.text(w / 2, h * 0.3 - 54, `${t('world')} ${r.world}  ·  ${r.index + 1}/4`, { fontFamily: FONT_UI, fontSize: '30px', color: COLORS.textGold, stroke: '#140d09', strokeThickness: 7 }).setOrigin(0.5).setAlpha(0);
    const name = this.add.text(w / 2, h * 0.3, r.name, { fontFamily: FONT_UI, fontSize: '66px', color: '#f4ecd4', stroke: '#140d09', strokeThickness: 12 }).setOrigin(0.5).setScale(1.6).setAlpha(0).setShadow(0, 6, '#000', 6, true, true);
    const line = this.add.rectangle(w / 2, h * 0.3 + 50, 10, 4, 0xc8a050).setAlpha(0);
    this.tweens.add({ targets: name, scale: 1, alpha: 1, duration: 450, ease: 'Back.out(1.6)' });
    this.tweens.add({ targets: sub, alpha: 1, duration: 300, delay: 200 });
    this.tweens.add({ targets: line, alpha: 1, width: 420, duration: 500, delay: 250, ease: 'Cubic.out' });
    this.tweens.add({ targets: [name, sub, line], alpha: 0, delay: 2300, duration: 500, onComplete: () => { name.destroy(); sub.destroy(); line.destroy(); } });
  }

  private bigText(s: string, y: number, size: number, color: string, life: number): Phaser.GameObjects.Text {
    const { width: w } = this.scale;
    const tx = this.add.text(w / 2, y, s, { fontFamily: FONT_UI, fontSize: size + 'px', color, stroke: '#140d09', strokeThickness: Math.round(size / 5), align: 'center' }).setOrigin(0.5).setScale(0);
    this.tweens.add({ targets: tx, scale: 1, duration: 380, ease: 'Back.out(2.5)' });
    this.tweens.add({ targets: tx, alpha: 0, delay: life, duration: 400, onComplete: () => tx.destroy() });
    return tx;
  }

  private bossWarn(name: string): void {
    const { height: h } = this.scale;
    this.quotaBox.setVisible(false);
    const a = this.bigText(t('bossIncoming'), h * 0.32, 64, '#ff4a3a', 1900);
    this.tweens.add({ targets: a, alpha: 0.35, duration: 180, yoyo: true, repeat: 4, delay: 380 });
    this.bigText(upper(name), h * 0.32 + 70, 34, '#ffd8d0', 1900);
    this.hurtVig.setAlpha(0);
    this.tweens.add({ targets: this.hurtVig, alpha: 0.6, duration: 280, yoyo: true, repeat: 3 });
  }

  private showBoss(name: string): void {
    this.quotaBox.setVisible(false);
    this.bossName.setText(upper(name));
    this.bossBox.setVisible(true).setAlpha(0).setScale(0.6);
    this.bossFill.scaleX = this.bossFill.getData('sx');
    this.bossTrailW = this.bossTrail.getData('sx');
    this.tweens.add({ targets: this.bossBox, alpha: 1, scale: 1, duration: 400, ease: 'Back.out(2)' });
  }

  private bossDead(): void {
    const { height: h } = this.scale;
    this.tweens.add({ targets: this.bossBox, alpha: 0, duration: 400, onComplete: () => this.bossBox.setVisible(false) });
    this.bigText(t('bossDefeated'), h * 0.3, 64, COLORS.textGold, 2000);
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
    if (s.quota !== this.shownQuota) {
      this.shownQuota = s.quota;
      this.tweens.add({ targets: this.quotaFill, scaleX: 0.95 * Math.min(1, s.quota / s.quotaMax), duration: 160 });
      this.quotaText.setText(`${s.quota} / ${s.quotaMax}`);
    }
    if (s.bossFrac >= 0 && this.bossBox.visible) {
      const f = s.bossFrac;
      const bx = this.bossFill.getData('sx') as number;
      this.bossFill.scaleX = bx * f;
    }
    if (s.portalAng !== null) {
      const { width: w, height: h } = this.scale;
      const cx = w / 2, cy = h / 2;
      const ux = Math.cos(s.portalAng), uy = Math.sin(s.portalAng);
      const mx = w / 2 - 70, my = h / 2 - 160;
      const k = Math.min(mx / Math.abs(ux || 1e-6), my / Math.abs(uy || 1e-6));
      this.arrow.setVisible(true).setPosition(cx + ux * k, cy + uy * k).setRotation(s.portalAng);
    } else this.arrow.setVisible(false);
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

  private flyIcon(x: number, y: number, gold: boolean, amount = 1): void {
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
          this.goldShown += amount;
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
