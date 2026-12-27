import Phaser from 'phaser';
import './style.css';
import { GAME_CONFIG } from './config/constants.js';
import { BootScene } from './scenes/BootScene.js';
import { VillageScene } from './scenes/VillageScene.js';
import { GoldfishScene } from './scenes/GoldfishScene.js';
import { ShootingScene } from './scenes/ShootingScene.js';
import { FireworksScene } from './scenes/FireworksScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_CONFIG.width,
  height: GAME_CONFIG.height,
  backgroundColor: GAME_CONFIG.backgroundColor,
  pixelArt: false,
  antialias: true,
  roundPixels: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, VillageScene, GoldfishScene, ShootingScene, FireworksScene],
};

window.yoruMatsuri = new Phaser.Game(config);
