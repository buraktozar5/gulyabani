import Phaser from 'phaser';
import { PlayerRig, REST, POSES, lerpPose, type Pose } from '../entities/PlayerRig';
import { WEAPONS } from '../art/weapons';

/** ?debug=rig — shows the character in key poses for art review. */
export class RigDebugScene extends Phaser.Scene {
  constructor() { super('RigDebug'); }
  create(): void {
    this.cameras.main.setBackgroundColor(0x2a3a30);
    const q = new URLSearchParams(location.search);
    const names = (q.get('poses') ?? 'rest,aWind,aStrike,bWind,bStrike,hookThrow,devourOpen,devourGulp').split(',');
    const cols = Number(q.get('cols') ?? 2);
    const sc = Number(q.get('scale') ?? 1.6);
    names.forEach((n, i) => {
      const gw = 720 / cols; const x = gw / 2 + (i % cols) * gw, y = 260 + Math.floor(i / cols) * 300;
      const rig = new PlayerRig(this, x, y);
      rig.setGrowth(Number(q.get('lvl') ?? 1));
      rig.root.setScale(rig.root.scale * sc);
      rig.setWeapon(WEAPONS[(q.get('allw') ? i : Number(q.get('w') ?? 0)) % WEAPONS.length]);
      const p: Pose = { ...REST };
      if (n !== 'rest') lerpPose(REST, POSES[n], 1, p);
      rig.apply(p);
      this.add.text(x, y + 40, n, { fontSize: '22px', color: '#fff' }).setOrigin(0.5);
    });
  }
}
