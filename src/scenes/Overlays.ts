import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { t, upper } from '../core/i18n';
import { makeButton, uiText } from '../core/ui';
import { Sfx } from '../core/sfx';
import { formatNum } from '../core/bus';
import { Meta } from '../core/meta';
import { Ads } from '../core/ads';
import { Save } from '../core/save';
import { DAILY_REWARDS, type Reward } from '../config/meta';
import { Iap } from '../core/iap';

/** Dim + panel that pops in. Returns the panel container (children use panel-local coords). */
function overlayBase(scene: Phaser.Scene, ph: number): Phaser.GameObjects.Container {
  const { width: w, height: h } = scene.scale;
  const dim = scene.add.rectangle(0, 0, w, h, 0x000000, 0.7).setOrigin(0).setInteractive();
  dim.setAlpha(0);
  scene.tweens.add({ targets: dim, alpha: 1, duration: 200 });
  const panel = scene.add.container(w / 2, h / 2, [scene.add.image(0, 0, 'panel').setDisplaySize(640, ph)]);
  panel.setScale(0.6).setAlpha(0);
  scene.tweens.add({ targets: panel, scale: 1, alpha: 1, duration: 320, ease: 'Back.out(2)' });
  Sfx.play('open');
  return panel;
}

function rewardIcons(scene: Phaser.Scene, r: Reward, x: number, y: number, size = 1): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const parts: [string, number][] = [];
  if (r.gold) parts.push(['gold', r.gold]);
  if (r.gems) parts.push(['gems', r.gems]);
  parts.forEach(([k, v], i) => {
    const yy = (i - (parts.length - 1) / 2) * 44 * size;
    c.add(k === 'gold' ? scene.add.image(-34 * size, yy, 'cast', 'i_coin').setScale(0.5 * 1.1 * size) : scene.add.image(-34 * size, yy, 'gem').setScale(0.55 * size));
    c.add(scene.add.text(-8 * size, yy, formatNum(v), { fontFamily: FONT_UI, fontSize: Math.round(28 * size) + 'px', color: '#fff', stroke: '#0b0f0c', strokeThickness: 6 }).setOrigin(0, 0.5));
  });
  return c;
}

/** Coins / gems burst toward the top of the screen. */
function burst(scene: Phaser.Scene, r: Reward, x: number, y: number): void {
  const n = Math.min(16, (r.gold ? 10 : 0) + (r.gems ? 6 : 0));
  for (let i = 0; i < n; i++) {
    const gem = r.gems && (!r.gold || i % 2);
    const im = gem ? scene.add.image(x, y, 'gem').setScale(0.5) : scene.add.image(x, y, 'cast', 'i_coin').setScale(0.5);
    scene.tweens.add({ targets: im, x: x + (Math.random() - 0.5) * 420, y: y - 120 - Math.random() * 260, angle: Math.random() * 360, duration: 380, ease: 'Quad.out' });
    scene.tweens.add({ targets: im, y: -60, alpha: 0.2, delay: 380 + i * 25, duration: 420, ease: 'Cubic.in', onComplete: () => im.destroy() });
  }
  Sfx.play('coin');
}

// ====================================================================== DAILY
export class DailyScene extends Phaser.Scene {
  private onClose?: () => void;
  constructor() { super('Daily'); }
  init(d: { onClose?: () => void }): void { this.onClose = d.onClose; }

  create(): void {
    const panel = overlayBase(this, 960);
    const st = Meta.daily();
    panel.add(uiText(this, 0, -420, upper(t('daily')), 50, COLORS.textGold));
    panel.add(this.add.image(0, -320, 'chest').setScale(1.1));
    // 7 tiles: 4 + 3
    DAILY_REWARDS.forEach((r, i) => {
      const row = i < 4 ? 0 : 1;
      const col = row === 0 ? i : i - 4;
      const n = row === 0 ? 4 : 3;
      const x = (col - (n - 1) / 2) * 138, y = -170 + row * 190;
      const past = st.canClaim ? i < st.index : i <= st.index;
      const cur = st.canClaim && i === st.index;
      const tile = this.add.rectangle(x, y, 124, 172, cur ? 0x3a5a2a : 0x161e18).setStrokeStyle(4, cur ? 0x9dff8a : i === 6 ? 0xffd76a : 0x4a5a46);
      panel.add(tile);
      panel.add(this.add.text(x, y - 66, `${t('day')} ${i + 1}`, { fontFamily: FONT_UI, fontSize: '22px', color: cur ? '#d8ffb0' : COLORS.textDim, stroke: '#0b0f0c', strokeThickness: 4 }).setOrigin(0.5));
      panel.add(rewardIcons(this, r, x + 8, y + 12, 0.8));
      if (past) {
        panel.add(this.add.rectangle(x, y, 124, 172, 0x000000, 0.55));
        panel.add(this.add.text(x, y, '✔', { fontFamily: FONT_UI, fontSize: '64px', color: '#9dff8a', stroke: '#0b0f0c', strokeThickness: 8 }).setOrigin(0.5));
      }
      if (cur) this.tweens.add({ targets: tile, scaleX: 1.06, scaleY: 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    if (st.canClaim) {
      const claim = (mult: number) => {
        const r = Meta.claimDaily(mult);
        if (r) burst(this, { gold: r.gold && r.gold * mult, gems: r.gems && r.gems * mult }, this.scale.width / 2, this.scale.height / 2 - 170);
        this.time.delayedCall(700, () => this.close());
      };
      panel.add(makeButton(this, 0, 250, t('claim'), { texture: 'btn-green', fontSize: 48, onClick: () => claim(1) }));
      let busy = false;
      panel.add(makeButton(this, 0, 372, t('x2ad'), { texture: 'btn-ad', fontSize: 40, color: '#3a1a00', onClick: async () => {
        if (busy) return; busy = true;
        if (await Ads.rewarded()) claim(2); else busy = false;
      } }));
    } else {
      panel.add(uiText(this, 0, 250, t('comeBack'), 36, COLORS.textToxic));
      panel.add(makeButton(this, 0, 372, upper(t('close')), { texture: 'btn-dark', fontSize: 40, onClick: () => this.close() }));
    }
  }

  private close(): void {
    this.scene.stop();
    this.onClose?.();
  }
}

// ====================================================================== GENERIC REWARD (offline gold…)
export class RewardScene extends Phaser.Scene {
  private d!: { title: string; body: string; reward: Reward; onClose?: () => void };
  constructor() { super('Reward'); }
  init(d: RewardScene['d']): void { this.d = d; }

  create(): void {
    const panel = overlayBase(this, 700);
    panel.add(uiText(this, 0, -290, this.d.title, 44, COLORS.textGold));
    panel.add(this.add.image(0, -170, 'chest').setScale(1.2));
    panel.add(uiText(this, 0, -40, this.d.body, 30, COLORS.text).setLineSpacing(8));
    panel.add(rewardIcons(this, this.d.reward, 0, 60, 1.3));
    const give = (mult: number) => {
      Meta.give(this.d.reward, mult);
      Save.save();
      burst(this, this.d.reward, this.scale.width / 2, this.scale.height / 2 + 60);
      this.time.delayedCall(700, () => { this.scene.stop(); this.d.onClose?.(); });
    };
    let busy = false;
    panel.add(makeButton(this, 0, 170, t('collect'), { texture: 'btn-green', fontSize: 46, onClick: () => { if (!busy) { busy = true; give(1); } } }));
    panel.add(makeButton(this, 0, 285, t('x2ad'), { texture: 'btn-ad', fontSize: 40, color: '#3a1a00', onClick: async () => {
      if (busy) return; busy = true;
      if (await Ads.rewarded()) give(2); else busy = false;
    } }));
  }
}

// ====================================================================== REVIVE (rewarded ad)
export class ReviveScene extends Phaser.Scene {
  private d!: { onRevive: () => void; onGiveUp: () => void };
  constructor() { super('Revive'); }
  init(d: ReviveScene['d']): void { this.d = d; }

  create(): void {
    const panel = overlayBase(this, 640);
    panel.add(uiText(this, 0, -250, t('reviveQ'), 50, COLORS.textGold));
    const ring = this.add.graphics();
    panel.add(ring);
    const num = uiText(this, 0, -90, '5', 90, '#fff');
    panel.add(num);
    let left = 5000, done = false;
    const finish = (revive: boolean) => {
      if (done) return; done = true;
      this.scene.stop();
      if (revive) this.d.onRevive(); else this.d.onGiveUp();
    };
    this.events.on('update', (_t: number, dt: number) => {
      if (done || busy) return;
      left -= dt;
      num.setText(String(Math.max(0, Math.ceil(left / 1000))));
      ring.clear();
      ring.lineStyle(12, 0x9dff8a, 1);
      ring.beginPath(); ring.arc(0, -90, 80, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / 5000), false); ring.strokePath();
      if (left <= 0) finish(false);
    });
    let busy = false;
    panel.add(makeButton(this, 0, 90, t('revive'), { texture: 'btn-ad', fontSize: 44, color: '#3a1a00', onClick: async () => {
      if (busy) return; busy = true;
      finish(await Ads.rewarded());
    } }));
    panel.add(makeButton(this, 0, 215, t('noThanks'), { texture: 'btn-dark', fontSize: 32, onClick: () => { if (!busy) finish(false); } }));
  }
}

// ====================================================================== SHOP (in-app purchases)
export class ShopScene extends Phaser.Scene {
  private onClose?: () => void;
  constructor() { super('Shop'); }
  init(d: { onClose?: () => void }): void { this.onClose = d.onClose; }

  create(): void {
    const { height: h } = this.scale;
    const ph = Math.min(h - 120, 1180);
    const panel = overlayBase(this, ph);
    const top = -ph / 2;
    panel.add(uiText(this, 0, top + 60, t('shop'), 54, COLORS.textGold));
    const list = Iap.visible();
    const rowH = Math.min(170, (ph - 300) / list.length);
    let busy = false;
    list.forEach((p, i) => {
      const y = top + 150 + i * rowH + rowH / 2 - 10;
      const starter = p.id === 'starter_pack';
      const bg = this.add.image(0, y, 'row').setDisplaySize(580, rowH - 14);
      if (starter) bg.setTint(0xffe0a0);
      panel.add(bg);
      const icon = p.removeAds && !p.gems ? this.add.text(-230, y, '🚫', { fontSize: '54px' }).setOrigin(0.5)
        : starter ? this.add.image(-230, y, 'chest').setScale(0.7) : this.add.image(-230, y, 'gem').setScale(0.8 + i * 0.12);
      panel.add(icon);
      panel.add(this.add.text(-170, y - 22, t(('iap_' + p.id) as any), { fontFamily: FONT_UI, fontSize: '30px', color: starter ? COLORS.textGold : '#fff', stroke: '#0b0f0c', strokeThickness: 6 }).setOrigin(0, 0.5));
      panel.add(this.add.text(-170, y + 18, t(('iap_' + p.id + '_d') as any), { fontFamily: FONT_UI, fontSize: '19px', color: COLORS.text, stroke: '#0b0f0c', strokeThickness: 4, wordWrap: { width: 270 } }).setOrigin(0, 0.5));
      if (starter) {
        const tag = uiText(this, 205, y - rowH / 2 + 14, t('bestValue'), 18, '#3a1a00').setStroke('#ffd76a', 6);
        panel.add(tag);
      }
      const b = makeButton(this, 205, y, Iap.price(p), { texture: 'btn-buy', fontSize: 26, color: starter ? COLORS.textGold : '#fffbe8', onClick: async () => {
        if (busy) return; busy = true;
        const ok = await Iap.buy(p);
        busy = false;
        if (ok) {
          burst(this, { gold: p.gold, gems: p.gems ?? (p.removeAds ? undefined : 1) }, this.scale.width / 2, this.scale.height / 2);
          const ty = uiText(this, this.scale.width / 2, this.scale.height / 2, t('thanks'), 64, COLORS.textToxic).setScale(0);
          this.tweens.add({ targets: ty, scale: 1, duration: 300, ease: 'Back.out(2)', yoyo: true, hold: 700, onComplete: () => this.scene.restart({ onClose: this.onClose }) });
        }
      } });
      b.setScale(0.8);
      if (starter) (b.list[0] as Phaser.GameObjects.Image).setTint(0xffc54a);
      panel.add(b);
    });
    const rb = this.add.text(0, ph / 2 - 160, t('restore'), { fontFamily: FONT_UI, fontSize: '24px', color: COLORS.textDim }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    rb.on('pointerup', async () => {
      const n = await Iap.restore();
      rb.setText(t('restored').replace('{n}', String(n)));
    });
    panel.add(rb);
    panel.add(makeButton(this, 0, ph / 2 - 80, upper(t('close')), { texture: 'btn-dark', fontSize: 38, onClick: () => { this.scene.stop(); this.onClose?.(); } }));
  }
}
