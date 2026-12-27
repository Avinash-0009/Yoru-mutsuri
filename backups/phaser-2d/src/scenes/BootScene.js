import Phaser from 'phaser';
import { generateWorldTextures } from '../world/textures.js';
import { generateVillageExtras } from '../world/villageTextures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    generateWorldTextures(this);
    generateVillageExtras(this);
    this.registerPlayerAnimations();
    this.scene.start('VillageScene');
  }

  registerPlayerAnimations() {
    const directions = [
      { key: 'down', row: 0 },
      { key: 'up', row: 1 },
      { key: 'left', row: 2 },
      { key: 'right', row: 3 },
    ];

    for (const { key, row } of directions) {
      const base = row * 3;

      if (!this.anims.exists(`player-idle-${key}`)) {
        this.anims.create({
          key: `player-idle-${key}`,
          frames: [{ key: 'player', frame: base }],
          frameRate: 1,
          repeat: -1,
        });
      }

      if (!this.anims.exists(`player-walk-${key}`)) {
        this.anims.create({
          key: `player-walk-${key}`,
          frames: [
            { key: 'player', frame: base + 1 },
            { key: 'player', frame: base },
            { key: 'player', frame: base + 2 },
            { key: 'player', frame: base },
          ],
          frameRate: 8,
          repeat: -1,
        });
      }
    }
  }
}
