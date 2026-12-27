import Phaser from 'phaser';
import { DEPTH, PLAYER_CONFIG } from '../config/constants.js';

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player', 0);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.facing = 'down';
    this.speed = PLAYER_CONFIG.speed;

    this.setCollideWorldBounds(true);
    this.body.setSize(PLAYER_CONFIG.bodyWidth, PLAYER_CONFIG.bodyHeight);
    this.body.setOffset(PLAYER_CONFIG.bodyOffsetX, PLAYER_CONFIG.bodyOffsetY);

    // Soft grounded shadow that tracks the player's feet
    this.shadow = scene.add
      .image(x, y + 18, 'shadow-soft')
      .setScale(0.68, 0.45)
      .setDepth(DEPTH.shadow);

    // Dual keyboard support: Arrow keys + WASD
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.wasd = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    this.play('player-idle-down');
  }

  update(locked = false) {
    if (locked) {
      this.setVelocity(0, 0);
      this.play(`player-idle-${this.facing}`, true);
      this.shadow.setPosition(this.x, this.y + 18);
      this.setDepth(DEPTH.actors + this.y);
      return;
    }

    let moveX = 0;
    let moveY = 0;

    if (this.cursors.left.isDown || this.wasd.left.isDown) moveX -= 1;
    if (this.cursors.right.isDown || this.wasd.right.isDown) moveX += 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) moveY -= 1;
    if (this.cursors.down.isDown || this.wasd.down.isDown) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      const length = Math.hypot(moveX, moveY);
      this.setVelocity((moveX / length) * this.speed, (moveY / length) * this.speed);

      if (Math.abs(moveX) > Math.abs(moveY)) {
        this.facing = moveX < 0 ? 'left' : 'right';
      } else {
        this.facing = moveY < 0 ? 'up' : 'down';
      }
      this.play(`player-walk-${this.facing}`, true);
    } else {
      this.setVelocity(0, 0);
      this.play(`player-idle-${this.facing}`, true);
    }

    this.shadow.setPosition(this.x, this.y + 18);
    this.setDepth(DEPTH.actors + this.y);
  }
}
