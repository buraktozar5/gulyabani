import { Music } from '../core/music';
import Phaser from 'phaser';
import { APP_VERSION, COLORS, FONT_TITLE, FONT_UI } from '../config/game';
import { t, upper } from '../core/i18n';
import { makeButton } from '../core/ui';
import { readSafeArea } from '../core/safeArea';
import { Sfx } from '../core/sfx';
import { Save } from '../core/save';
import { Meta } from '../core/meta';
import { currencyBar } from '../core/ui';

/** popups shown automatically at most once per app session */
const autoShown = { offline: false, daily: false };

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create(): void {
    const { width: w, height: h } = this.scale;
    const safe = readSafeArea(h);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    Music.play('menu');

    this.add.image(0, 0, 'menu-bg').setOrigin(0);

    // drifting fog
    for (let i = 0; i < 9; i++) {
      const f = this.add.image(Phaser.Math.Between(-100, w + 100), h * (0.55 + Math.random() * 0.35), 'fog')
        .setScale(3 + Math.random() * 2, 1 + Math.random() * 0.6).setAlpha(0.18 + Math.random() * 0.15).setBlendMode(Phaser.BlendModes.SCREEN);
      this.tweens.add({ targets: f, x: f.x + Phaser.Math.Between(120, 260) * (Math.random() < 0.5 ? -1 : 1), duration: Phaser.Math.Between(9000, 16000), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    // glowing eyes peeking from the dark treeline
    this.makeEyes(w * 0.3, h * 0.735, 0.8);
    this.makeEyes(w * 0.82, h * 0.69, 0.55);

    // fireflies
    this.add.particles(0, 0, 'spark', {
      x: { min: 0, max: w }, y: { min: h * 0.45, max: h * 0.92 },
      lifespan: { min: 3000, max: 6000 }, frequency: 160, quantity: 1,
      speedX: { min: -20, max: 20 }, speedY: { min: -30, max: 5 },
      scale: { start: 0.5, end: 0.1 }, alpha: { values: [0, 1, 0.6, 1, 0] },
      tint: [0xb6ff6a, 0x7dff6a, 0xe4ff9a], blendMode: 'ADD',
    });

    // title
    const ty = safe.top + h * 0.2;
    const titleGlow = this.add.image(w / 2, ty, 'glow').setScale(7, 2.2).setTint(COLORS.toxic).setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: titleGlow, alpha: 0.12, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const title = this.add.text(w / 2, ty, 'GULYABANİ', {
      fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '92px', color: '#efe3c2', stroke: '#0a0f0b', strokeThickness: 14,
    }).setOrigin(0.5).setShadow(0, 8, '#000', 6, true, true);
    const grad = title.context.createLinearGradient(0, 0, 0, title.height);
    grad.addColorStop(0.2, '#fff6dc');
    grad.addColorStop(0.65, '#cdbb8a');
    grad.addColorStop(1, '#7c6a42');
    title.setFill(grad);
    if (this.game.renderer.type === Phaser.WEBGL) title.preFX?.addGlow(0x7dff6a, 3, 0, false, 0.1, 12);
    this.tweens.add({ targets: title, scale: 1.03, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.add.text(w / 2, ty + 78, t('tagline'), {
      fontFamily: FONT_UI, fontSize: '30px', color: COLORS.textToxic, stroke: '#000', strokeThickness: 6,
    }).setOrigin(0.5);

    // buttons
    const by = h - safe.bottom - 330;
    const play = makeButton(this, w / 2, by, upper(t('play')), { texture: 'btn-green', fontSize: 58, onClick: () => this.go('Game') });
    const camp = makeButton(this, w / 2, by + 140, upper(t('camp')), { texture: 'btn-dark', fontSize: 44, onClick: () => this.go('Camp') });
    [play, camp].forEach((b, i) => {
      b.setScale(0);
      this.tweens.add({ targets: b, scale: 1, delay: 350 + i * 120, duration: 500, ease: 'Back.out(2)' });
    });
    this.tweens.add({ targets: play, y: by - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 900 });

    const gear = makeButton(this, w - safe.right - 70, safe.top + 70, '', { texture: 'btn-round', onClick: () => {
      Sfx.play('open');
      this.scene.launch('Settings', { from: 'Menu' });
      this.scene.pause();
    } });
    const gi = this.add.image(0, -4, 'gear').setScale(0.9);
    gear.add(gi);
    this.tweens.add({ targets: gi, angle: 360, duration: 12000, repeat: -1 });

    this.add.text(w - safe.right - 16, h - safe.bottom - 12, `v${APP_VERSION}`, { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.textDim })
      .setOrigin(1, 1).setAlpha(0.6);

    // vignette
    this.add.image(w / 2, h / 2, 'vignette').setDisplaySize(w * 1.1, h * 1.1).setAlpha(0.9);

    // currencies
    const bar = currencyBar(this, safe.left + 50, safe.top + 70);
    bar.refresh(Save.data.gold, Save.data.gems);

    // shop
    const shop = makeButton(this, w - safe.right - 190, safe.top + 70, '', { texture: 'btn-round', onClick: () => this.overlay('Shop', {}) });
    shop.add(this.add.image(0, -6, 'gem').setScale(0.95));
    shop.add(this.add.text(0, 56, t('shop'), { fontFamily: FONT_UI, fontSize: '18px', color: '#7ff0e0', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5));

    // daily chest button with a notification dot
    const pend = Meta.pending();
    const chest = makeButton(this, safe.left + 80, by - 10, '', { texture: 'btn-round', onClick: () => this.overlay('Daily', {}) });
    chest.add(this.add.image(0, -4, 'chest').setScale(0.62));
    chest.add(this.add.text(0, 62, t('daily').split(' ')[0], { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.textGold, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5));
    if (pend.daily) {
      const d = this.add.image(36, -36, 'dot');
      chest.add(d);
      this.tweens.add({ targets: chest, angle: { from: -6, to: 6 }, duration: 120, yoyo: true, repeat: 3, repeatDelay: 0, delay: 1200, loop: -1, loopDelay: 1800 });
    }
    if (pend.quests + pend.achievements > 0) camp.add(this.add.image(180, -36, 'dot'));

    // automatic popups: offline gold first, then the daily reward
    this.time.delayedCall(700, () => {
      if (!autoShown.offline) {
        autoShown.offline = true;
        const g = Meta.takeOffline();
        if (g > 0) {
          this.overlay('Reward', { title: t('offlineTitle'), body: t('offlineBody').replace('{n}', String(g)), reward: { gold: g } });
          return;
        }
      }
      if (!autoShown.daily && Meta.daily().canClaim && Save.data.runs > 0) { autoShown.daily = true; this.overlay('Daily', {}); }
    });

    this.input.once('pointerdown', () => Sfx.unlock());
    this.events.on(Phaser.Scenes.Events.RESUME, () => this.scene.restart());
  }

  private makeEyes(x: number, y: number, s: number): void {
    const parts: Phaser.GameObjects.GameObject[] = [];
    const glow = this.add.image(x, y, 'glow').setScale(1.4 * s, 0.7 * s).setTint(COLORS.toxic).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
    parts.push(glow);
    const eyes: Phaser.GameObjects.Ellipse[] = [];
    for (const dx of [-16, 16]) {
      const e = this.add.ellipse(x + dx * s, y, 18 * s, 9 * s, 0xc8ff9a).setAngle(dx < 0 ? 12 : -12);
      eyes.push(e);
    }
    const blink = () => {
      this.tweens.add({ targets: eyes, scaleY: 0.05, duration: 70, yoyo: true, onComplete: () => this.time.delayedCall(Phaser.Math.Between(1800, 5200), blink) });
    };
    this.time.delayedCall(Phaser.Math.Between(600, 2500), blink);
    this.tweens.add({ targets: glow, alpha: 0.25, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  /** open a modal overlay; the menu rebuilds itself afterwards (fresh counters / dots) */
  private overlay(key: string, data: object): void {
    this.scene.launch(key, { ...data, onClose: () => this.scene.restart() });
    this.scene.bringToTop(key);
  }

  private go(key: string): void {
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(key));
  }
}
