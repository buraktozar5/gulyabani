import Phaser from 'phaser';
import { COLORS, FONT_UI } from '../config/game';
import { currentLang, t, upper } from '../core/i18n';
import { currencyBar, makeButton, scrollArea, setButtonLabel, uiText } from '../core/ui';
import { readSafeArea } from '../core/safeArea';
import { Save } from '../core/save';
import { Sfx } from '../core/sfx';
import { Pad, formatNum } from '../core/bus';
import { Meta, upgradeCost } from '../core/meta';
import { UPGRADES, WEAPON_STATS, type Reward } from '../config/meta';
import { WEAPONS } from '../art/weapons';
import { ART_RES } from '../art/atlas';
import { Player } from '../entities/Player';

type Tab = 'upgrades' | 'weapons' | 'quests';
const RARITY_COL: Record<string, string> = { common: '#e8dcc0', rare: '#7fd0ff', epic: '#e0a0ff', legendary: '#ffd76a' };

/** Camp: permanent upgrades, weapon shop/equip (with a live preview), daily quests and achievements. */
export class CampScene extends Phaser.Scene {
  private tab: Tab = 'upgrades';
  private list!: ReturnType<typeof scrollArea>;
  private bar!: ReturnType<typeof currencyBar>;
  private tabs: Record<Tab, Phaser.GameObjects.Container> = {} as any;
  private dots: Partial<Record<Tab, Phaser.GameObjects.Image>> = {};
  private preview!: Player;
  private previewGlow!: Phaser.GameObjects.Image;
  private previewName!: Phaser.GameObjects.Text;
  private listTop = 0;
  private listH = 0;
  private bounds = new Phaser.Geom.Rectangle(-1e5, -1e5, 2e5, 2e5);

  constructor() { super('Camp'); }

  init(data: { tab?: Tab }): void { this.tab = data?.tab ?? this.tab ?? 'upgrades'; }

  create(): void {
    const { width: w, height: h } = this.scale;
    const safe = readSafeArea(h);
    const top = safe.top + 16;
    Pad.x = Pad.y = 0; Pad.active = false;
    this.cameras.main.fadeIn(250, 0, 0, 0);
    this.add.image(0, 0, 'menu-bg').setOrigin(0).setTint(0x7a8a7a);
    this.add.rectangle(0, 0, w, h, 0x000000, 0.35).setOrigin(0);
    this.add.image(w / 2, h / 2, 'vignette').setDisplaySize(w * 1.1, h * 1.1);

    // header
    const back = makeButton(this, safe.left + 62, top + 48, '', { texture: 'btn-round', onClick: () => this.leave() });
    back.setScale(0.85);
    back.add(this.add.text(0, -6, '◀', { fontFamily: FONT_UI, fontSize: '44px', color: '#e8dcc0', stroke: '#0b0f0c', strokeThickness: 6 }).setOrigin(0.5));
    uiText(this, w / 2 - 40, top + 46, upper(t('camp')), 54, COLORS.textGold);
    this.bar = currencyBar(this, w - safe.right - 360, top + 112);
    this.bar.refresh(Save.data.gold, Save.data.gems);

    // tabs
    const ty = top + 192;
    (['upgrades', 'weapons', 'quests'] as Tab[]).forEach((k, i) => {
      const label = k === 'upgrades' ? t('tabUpgrades') : k === 'weapons' ? t('tabWeapons') : t('tabQuests');
      const b = makeButton(this, w / 2 + (i - 1) * 226, ty, label, { texture: 'btn-tab', fontSize: 30, onClick: () => this.show(k) });
      this.tabs[k] = b;
      if (k === 'quests') { const d = this.add.image(96, -30, 'dot').setVisible(false); b.add(d); this.dots.quests = d; }
    });

    this.listTop = ty + 60;
    this.listH = h - safe.bottom - 20 - this.listTop;

    // live preview for the weapons tab
    this.previewGlow = this.add.image(w / 2, this.listTop + 150, 'glow').setTint(0x7dff6a).setBlendMode(Phaser.BlendModes.ADD).setScale(4, 2.6).setAlpha(0.25);
    this.preview = new Player(this, w / 2, this.listTop + 255);
    this.preview.rig.setGrowth(10);
    this.previewName = uiText(this, w / 2, this.listTop + 290, '', 34, '#fff');

    this.list = scrollArea(this, w / 2, this.listTop, 660, this.listH);
    this.show(this.tab, true);
  }

  update(_t: number, delta: number): void {
    if (this.preview.rig.root.visible) this.preview.update(Math.min(delta, 50) / 1000, this.bounds);
  }

  private leave(): void {
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Menu'));
  }

  private show(tab: Tab, first = false): void {
    if (!first && tab !== this.tab) Sfx.play('open');
    this.tab = tab;
    for (const k of Object.keys(this.tabs) as Tab[]) {
      const b = this.tabs[k];
      (b.getAt(0) as Phaser.GameObjects.Image).setTexture(k === tab ? 'btn-tab-on' : 'btn-tab');
    }
    const p = Meta.pending();
    this.dots.quests?.setVisible(p.quests + p.achievements > 0);
    const wpn = tab === 'weapons';
    this.preview.rig.root.setVisible(wpn);
    this.previewGlow.setVisible(wpn);
    this.previewName.setVisible(wpn);
    this.rebuild();
  }

  private rebuild(keepScroll = false): void {
    const c = this.list.content;
    const oldY = c.y;
    c.removeAll(true);
    if (!keepScroll) this.list.reset();
    let y = 0;
    if (this.tab === 'upgrades') y = this.buildUpgrades();
    else if (this.tab === 'weapons') y = this.buildWeapons();
    else y = this.buildQuests();
    this.list.setHeight(y + 30);
    if (keepScroll) c.y = oldY;
    this.bar.refresh(Save.data.gold, Save.data.gems);
  }

  private row(y: number): Phaser.GameObjects.Container {
    const r = this.add.container(0, y + 75, [this.add.image(0, 0, 'row')]);
    this.list.content.add(r);
    return r;
  }

  private icon(r: Phaser.GameObjects.Container, frame: string, tint?: number, scale = 0.5): Phaser.GameObjects.Image {
    r.add(this.add.image(-250, -3, 'socket'));
    const im = frame.startsWith('#') ? this.add.image(-250, -3, frame.slice(1)) : this.add.image(-250, -3, 'cast', frame);
    if (!frame.startsWith('#')) {
      const fw = im.frame.width / ART_RES, fh = im.frame.height / ART_RES;
      im.setScale(Math.min(1, 80 / Math.max(fw, fh)) / ART_RES * 2 * scale);
    } else im.setScale(Math.min(80 / im.width, 80 / im.height));
    if (tint) im.setTint(tint);
    r.add(im);
    return im;
  }

  private text(r: Phaser.GameObjects.Container, x: number, y: number, s: string, size: number, color: string): Phaser.GameObjects.Text {
    const tx = this.add.text(x, y, s, { fontFamily: FONT_UI, fontSize: size + 'px', color, stroke: '#0b0f0c', strokeThickness: Math.max(4, size / 6) }).setOrigin(0, 0.5);
    r.add(tx);
    return tx;
  }

  private priceButton(r: Phaser.GameObjects.Container, x: number, y: number, price: number, gem: boolean, enabled: boolean, onBuy: () => void, scale = 1): void {
    const b = makeButton(this, x, y, '', { texture: enabled ? (gem ? 'btn-gem' : 'btn-buy') : 'btn-buy-off', fontSize: 34, onClick: () => {
      if (!this.list.tapOk()) return;
      if (!enabled) { this.cameras.main.shake(120, 0.004); Sfx.play('hurt'); return; }
      onBuy();
    } });
    setButtonLabel(b, formatNum(price));
    const lbl = b.getData('label') as Phaser.GameObjects.Text;
    lbl.setX(18).setFontSize(price >= 10000 ? 30 : 34);
    b.add(gem ? this.add.image(-58, -6, 'gem').setScale(0.55) : this.add.image(-58, -6, 'cast', 'i_coin').setScale(0.5 * 1.05));
    b.setScale(scale);
    r.add(b);
  }

  private flash(r: Phaser.GameObjects.Container): void {
    Sfx.play('levelup');
    const g = this.add.image(0, 0, 'row').setTintFill(0xd8ffb0).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
    r.add(g);
    this.tweens.add({ targets: g, alpha: 0, duration: 400, onComplete: () => g.destroy() });
    this.tweens.add({ targets: r, scale: 1.04, duration: 90, yoyo: true });
  }

  // ---------------------------------------------------------------- upgrades
  private buildUpgrades(): number {
    const lang = currentLang();
    let y = 0;
    for (const u of UPGRADES) {
      const r = this.row(y);
      const lvl = Meta.upgradeLevel(u);
      const [name, desc] = lang === 'tr' ? u.tr : u.en;
      this.icon(r, u.icon, u.iconTint, 0.9);
      this.text(r, -180, -36, name, 32, COLORS.textGold);
      const fmt = (l: number) => (Math.round(u.per * l * 10) / 10).toString();
      const vi = desc.search(/[+-]?\{v\}/);
      if (vi < 0) this.text(r, -180, 6, desc, 22, COLORS.text);
      else {
        const label = desc.slice(0, vi).trim();
        const val = desc.slice(vi);
        const cur = lvl > 0 ? val.replace('{v}', fmt(lvl)) : '0';
        const line = lvl < u.max ? `${label}:  ${cur} » ${val.replace('{v}', fmt(lvl + 1))}` : `${label}:  ${cur}`;
        this.text(r, -180, 6, line, 22, COLORS.text);
      }
      // level pips
      const pips = Math.min(u.max, 10);
      const filled = Math.round((lvl / u.max) * pips);
      for (let i = 0; i < pips; i++) r.add(this.add.rectangle(-178 + i * 22, 42, 16, 10, i < filled ? 0x9dff8a : 0x2a322c).setStrokeStyle(2, 0x0b0f0c));
      this.text(r, -178 + pips * 22 + 6, 42, `${lvl}/${u.max}`, 20, COLORS.textDim);
      if (lvl >= u.max) {
        const m = this.text(r, 215, 0, t('max'), 38, COLORS.textToxic); m.setOrigin(0.5);
      } else {
        const cost = upgradeCost(u, lvl);
        this.priceButton(r, 215, 2, cost, false, Save.data.gold >= cost, () => {
          if (Meta.buyUpgrade(u)) { this.rebuild(true); this.flash(this.list.content.getAt(UPGRADES.indexOf(u)) as Phaser.GameObjects.Container); this.bar.refresh(Save.data.gold, Save.data.gems, true); }
        });
      }
      y += 160;
    }
    return y;
  }

  // ---------------------------------------------------------------- weapons
  private buildWeapons(): number {
    const lang = currentLang();
    const eq = WEAPONS.find((x) => x.id === Save.data.weapon) ?? WEAPONS[0];
    this.preview.rig.setWeapon(eq);
    this.previewName.setText(lang === 'tr' ? eq.nameTr : eq.nameEn).setColor(RARITY_COL[eq.rarity]);
    this.previewGlow.setTint(eq.glow ?? 0x7dff6a);
    let y = 330; // space for the live preview
    // a transparent spacer so drags on the preview area still scroll
    WEAPONS.forEach((wi, idx) => {
      const st = WEAPON_STATS[wi.id];
      const r = this.row(y);
      const owned = Meta.owns(wi.id);
      const locked = Save.data.bestWorld < st.needWorld;
      const ic = this.icon(r, wi.frame, undefined, 1.25);
      ic.setAngle(35);
      if (locked) ic.setTint(0x222222);
      this.text(r, -180, -40, lang === 'tr' ? wi.nameTr : wi.nameEn, 32, RARITY_COL[wi.rarity]);
      const bits = [`${t('dmg')} x${st.dmg.toFixed(2)}`, `${t('spd')} x${st.atkSpd.toFixed(2)}`, `${t('rng')} x${st.range.toFixed(2)}`];
      if (st.crit) bits.push(`Krit +${Math.round(st.crit * 100)}%`);
      if (st.arc) bits.push(`${lang === 'tr' ? 'Yay' : 'Arc'} +${st.arc}°`);
      if (st.lifesteal) bits.push(`${lang === 'tr' ? 'Can çalma' : 'Lifesteal'} ${Math.round(st.lifesteal * 100)}%`);
      for (let i = 0; i < bits.length; i += 2) this.text(r, -180, -4 + (i / 2) * 26, bits.slice(i, i + 2).join('  ·  '), 19, i ? COLORS.textToxic : COLORS.text);
      if (owned) {
        const isEq = Save.data.weapon === wi.id;
        const b = makeButton(this, 215, 2, isEq ? t('equipped') : t('equip'), { texture: isEq ? 'btn-buy-off' : 'btn-tab-on', fontSize: 28, onClick: () => {
          if (!this.list.tapOk() || isEq) return;
          Meta.equip(wi.id); Sfx.play('hookHit'); this.rebuild(true);
          this.tweens.add({ targets: this.preview.rig.root, scaleY: this.preview.rig.root.scaleY * 1.1, duration: 90, yoyo: true });
        } });
        r.add(b);
      } else if (locked) {
        const l = this.text(r, 215, 0, t('lockedWorld').replace('{n}', String(st.needWorld)), 22, '#ff9a8a'); l.setOrigin(0.5);
      } else {
        this.priceButton(r, 215, -30, st.gold, false, Save.data.gold >= st.gold, () => { if (Meta.buyWeapon(wi.id, false)) this.afterBuy(idx); }, 0.78);
        this.priceButton(r, 215, 36, st.gems, true, Save.data.gems >= st.gems, () => { if (Meta.buyWeapon(wi.id, true)) this.afterBuy(idx); }, 0.78);
      }
      y += 160;
    });
    return y;
  }

  private afterBuy(idx: number): void {
    this.rebuild(true);
    this.flash(this.list.content.getAt(idx) as Phaser.GameObjects.Container);
    this.bar.refresh(Save.data.gold, Save.data.gems, true);
    const root = this.preview.rig.root;
    const g = this.add.image(root.x, root.y - 80, 'glow').setTint(0xffd76a).setBlendMode(Phaser.BlendModes.ADD).setScale(1);
    this.tweens.add({ targets: g, scale: 6, alpha: 0, duration: 600, onComplete: () => g.destroy() });
  }

  // ---------------------------------------------------------------- quests & achievements
  private buildQuests(): number {
    const { width: w } = this.scale;
    let y = 0;
    const header = (s: string, sub?: string) => {
      const tx = this.add.text(-300, y + 26, s, { fontFamily: FONT_UI, fontSize: '36px', color: COLORS.textGold, stroke: '#0b0f0c', strokeThickness: 7 }).setOrigin(0, 0.5);
      this.list.content.add(tx);
      if (sub) this.list.content.add(this.add.text(300, y + 30, sub, { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.textDim }).setOrigin(1, 0.5));
      y += 62;
    };
    void w;
    const entry = (text: string, prog: number, target: number, done: boolean, claimed: boolean, reward: Reward, onClaim: () => void) => {
      const r = this.row(y);
      r.add(this.add.image(-250, -3, 'socket'));
      const gem = !!reward.gems;
      r.add(gem ? this.add.image(-250, -16, 'gem').setScale(0.9) : this.add.image(-250, -16, 'cast', 'i_coin').setScale(0.5 * 1.4));
      const amt = this.add.text(-250, 28, '+' + formatNum(gem ? reward.gems! : reward.gold!), { fontFamily: FONT_UI, fontSize: '24px', color: '#fff', stroke: '#0b0f0c', strokeThickness: 5 }).setOrigin(0.5);
      r.add(amt);
      const tx = this.text(r, -180, -26, text, 24, claimed ? COLORS.textDim : COLORS.text);
      tx.setWordWrapWidth(300);
      // progress bar
      const bw = 290;
      r.add(this.add.rectangle(-180, 34, bw, 18, 0x0b0f0c).setOrigin(0, 0.5));
      r.add(this.add.rectangle(-178, 34, (bw - 4) * Math.min(1, prog / target), 12, done ? 0x9dff8a : 0xc8a050).setOrigin(0, 0.5));
      const pt = this.add.text(-180 + bw / 2, 34, `${formatNum(prog)} / ${formatNum(target)}`, { fontFamily: FONT_UI, fontSize: '16px', color: '#fff', stroke: '#0b0f0c', strokeThickness: 4 }).setOrigin(0.5);
      r.add(pt);
      if (claimed) { const c = this.text(r, 215, 0, '✔ ' + t('claimed'), 24, COLORS.textToxic); c.setOrigin(0.5); r.setAlpha(0.6); }
      else {
        const b = makeButton(this, 215, 2, t('claim'), { texture: done ? 'btn-buy' : 'btn-buy-off', fontSize: 34, onClick: () => {
          if (!this.list.tapOk()) return;
          if (!done) { Sfx.play('hurt'); return; }
          onClaim();
          Sfx.play('coin');
          this.rebuild(true);
          this.bar.refresh(Save.data.gold, Save.data.gems, true);
          const p = Meta.pending(); this.dots.quests?.setVisible(p.quests + p.achievements > 0);
        } });
        r.add(b);
        if (done) this.tweens.add({ targets: b, scale: 1.07, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      y += 160;
    };
    header(t('dailyQuests'), t('questsReset'));
    for (const q of Meta.quests()) entry(q.text, q.prog, q.target, q.done, q.claimed, q.reward, () => Meta.claimQuest(q.i));
    y += 20;
    header(t('achievements'));
    for (const a of Meta.achievements()) entry(a.text, a.prog, a.target, a.done, a.claimed, a.reward, () => Meta.claimAchievement(a.id));
    return y;
  }
}
