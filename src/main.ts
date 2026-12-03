import Phaser from 'phaser';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/lilita-one/latin-ext-400.css';
import '@fontsource/cinzel-decorative/latin-900.css';
import '@fontsource/cinzel-decorative/latin-ext-900.css';
import { GAME_WIDTH, computeGameHeight, COLORS } from './config/game';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { MenuScene } from './scenes/MenuScene';
import { SettingsScene } from './scenes/SettingsScene';
import { CampScene } from './scenes/CampScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { LevelUpScene } from './scenes/LevelUpScene';
import { GameOverScene } from './scenes/GameOverScene';
import { RigDebugScene } from './scenes/RigDebugScene';
import { DailyScene, RewardScene, ReviveScene, ShopScene } from './scenes/Overlays';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLORS.bg,
  width: GAME_WIDTH,
  height: computeGameHeight(),
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, powerPreference: 'high-performance', roundPixels: false },
  input: { activePointers: 3 },
  fps: { target: 60 },
  scene: [BootScene, PreloadScene, MenuScene, SettingsScene, CampScene, GameScene, UIScene, LevelUpScene, GameOverScene, RigDebugScene, DailyScene, RewardScene, ReviveScene, ShopScene],
});

(window as any).__game = game;
