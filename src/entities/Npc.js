import Phaser from 'phaser';
import { DEPTH } from '../config/constants.js';

export class Npc extends Phaser.GameObjects.Sprite {
  constructor(scene, config) {
    super(scene, config.x, config.y, config.textureKey, 0);
    scene.add.existing(this);

    this.npcName = config.name;
    this.dialogues = config.dialogues || ['Happy festival!'];
    this.dialogueIndex = 0;
    this.patrol = config.patrol || null; // [{x, y}, ...]
    this.patrolIndex = 0;
    this.speed = config.speed || 58;
    this.pauseUntil = 0;
    this.textureKey = config.textureKey;

    this.shadow = scene.add
      .image(this.x, this.y + 18, 'shadow-soft')
      .setScale(0.62, 0.4)
      .setDepth(DEPTH.shadow);

    // Register walk animation once per NPC skin
    const animKey = `${this.textureKey}-walk`;
    if (!scene.anims.exists(animKey)) {
      scene.anims.create({
        key: animKey,
        frames: [
          { key: this.textureKey, frame: 1 },
          { key: this.textureKey, frame: 0 },
          { key: this.textureKey, frame: 2 },
          { key: this.textureKey, frame: 0 },
        ],
        frameRate: 5,
        repeat: -1,
      });
    }
    this.walkAnimKey = animKey;
    this.setDepth(DEPTH.actors + this.y);
  }

  getNextDialogue() {
    const line = this.dialogues[this.dialogueIndex % this.dialogues.length];
    this.dialogueIndex += 1;
    return line;
  }

  update(time, delta, frozen = false) {
    if (!this.patrol || this.patrol.length < 2 || frozen) {
      this.anims.stop();
      this.setFrame(0);
      this.shadow.setPosition(this.x, this.y + 18);
      this.setDepth(DEPTH.actors + this.y);
      return;
    }

    if (time < this.pauseUntil) {
      this.anims.stop();
      this.setFrame(0);
      return;
    }

    const target = this.patrol[this.patrolIndex];
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 6) {
      this.patrolIndex = (this.patrolIndex + 1) % this.patrol.length;
      this.pauseUntil = time + Phaser.Math.Between(1200, 2600);
      this.anims.stop();
      this.setFrame(0);
    } else {
      const step = (this.speed * delta) / 1000;
      this.x += (dx / dist) * Math.min(step, dist);
      this.y += (dy / dist) * Math.min(step, dist);
      this.play(this.walkAnimKey, true);
    }

    this.shadow.setPosition(this.x, this.y + 18);
    this.setDepth(DEPTH.actors + this.y);
  }
}
