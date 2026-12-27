import Phaser from 'phaser';
import { GAME_CONFIG, TOTAL_CHARMS } from '../config/constants.js';
import { gameState, resetGameState } from '../state/gameState.js';
import { sound } from '../audio/sound.js';

const FW_COLORS = [0xffd470, 0xff6b8b, 0x7cc6fe, 0x9bffb0, 0xc79bff, 0xff9d52, 0xffffff];

export class FireworksScene extends Phaser.Scene {
  constructor() {
    super('FireworksScene');
  }

  create() {
    gameState.finaleCompleted = true;
    this.sparks = [];
    this.cameras.main.fadeIn(600, 8, 10, 24);

    this.drawSeasideSilhouette();

    // Gentle sparkle star texture generated once for lightweight particles
    if (!this.textures.exists('fw-dot')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(5, 5, 5);
      g.generateTexture('fw-dot', 10, 10);
      g.destroy();
    }

    // Immediate opening salvo + ongoing choreographed bursts
    this.time.delayedCall(250, () => this.launchRocket(260, 150));
    this.time.delayedCall(650, () => this.launchRocket(690, 130));
    this.time.delayedCall(1050, () => this.launchRocket(480, 115));

    this.showTimer = this.time.addEvent({
      delay: 950,
      loop: true,
      callback: () => {
        const tx = Phaser.Math.Between(140, GAME_CONFIG.width - 140);
        const ty = Phaser.Math.Between(82, 240);
        this.launchRocket(tx, ty);
      },
    });

    // Click anywhere in sky to launch bonus fireworks!
    this.input.on('pointerdown', (ptr) => {
      sound.unlock();
      if (ptr.y < 360) this.launchRocket(ptr.x, ptr.y);
    });

    // Show celebratory completion overlay after opening burst
    this.createFinaleOverlay();
    this.events.once('shutdown', () => {
      document.getElementById('finale-overlay')?.remove();
    });
  }

  drawSeasideSilhouette() {
    // Twilight-to-midnight gradient sky (inspired by reference image 4)
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x090e26, 0x090e26, 0x262854, 0x3b2c5c, 1);
    sky.fillRect(0, 0, GAME_CONFIG.width, 360);

    // Distant twilight stars
    for (let i = 0; i < 48; i++) {
      this.add.circle(
        Phaser.Math.Between(12, GAME_CONFIG.width - 12),
        Phaser.Math.Between(12, 240),
        Phaser.Math.FloatBetween(0.8, 1.8),
        0xffffff,
        Phaser.Math.FloatBetween(0.3, 0.9)
      );
    }

    // Soft moonlit ocean bay
    const water = this.add.graphics();
    water.fillGradientStyle(0x1b2952, 0x1b2952, 0x0c1830, 0x0c1830, 1);
    water.fillRect(0, 360, GAME_CONFIG.width, 180);

    // Distant mountain ridge silhouette
    const hill = this.add.graphics();
    hill.fillStyle(0x121833, 1);
    hill.beginPath();
    hill.moveTo(0, 360);
    hill.lineTo(120, 312);
    hill.lineTo(270, 338);
    hill.lineTo(410, 300);
    hill.lineTo(540, 342);
    hill.lineTo(740, 294);
    hill.lineTo(960, 340);
    hill.lineTo(960, 360);
    hill.closePath();
    hill.fill();

    // Foreground Torii Gate & Pier lanterns silhouette
    this.add.image(480, 386, 'torii-gate').setScale(0.72).setOrigin(0.5, 0.92).setDepth(5);
    const pier = this.add.graphics().setDepth(4);
    pier.fillStyle(0x181321);
    pier.fillRect(0, 392, GAME_CONFIG.width, 148);
    pier.fillStyle(0x302336);
    pier.fillRect(0, 388, GAME_CONFIG.width, 8);

    // Warm string of lanterns framing the sky
    for (let i = 0; i < 11; i++) {
      const lx = 50 + i * 86;
      const ly = 36 + Math.sin((i / 10) * Math.PI) * 26;
      this.add.image(lx, ly, 'lantern-red').setScale(0.7).setDepth(8);
    }
  }

  launchRocket(targetX, targetY) {
    sound.fireworkLaunch();
    const color = Phaser.Utils.Array.GetRandom(FW_COLORS);
    const startX = targetX + Phaser.Math.Between(-50, 50);
    const rocket = this.add.circle(startX, 370, 3.5, 0xfff5d1).setDepth(12);

    this.tweens.add({
      targets: rocket,
      x: targetX,
      y: targetY,
      duration: 460,
      ease: 'Quad.easeOut',
      onComplete: () => {
        rocket.destroy();
        this.explode(targetX, targetY, color);
      },
    });
  }

  explode(x, y, color) {
    sound.fireworkBoom();

    // Bright bloom flash
    const flash = this.add.circle(x, y, 22, color, 0.72).setBlendMode(Phaser.BlendModes.ADD).setDepth(14);
    this.tweens.add({ targets: flash, scale: 3.4, alpha: 0, duration: 480, onComplete: () => flash.destroy() });

    // Water reflection shimmer
    const refl = this.add
      .ellipse(x, 422, 84, 18, color, 0.28)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(6);
    this.tweens.add({ targets: refl, alpha: 0, scaleX: 1.5, duration: 920, onComplete: () => refl.destroy() });

    // Lightweight burst ring of sparkles (capped for smooth Intel UHD FPS)
    const count = 26;
    const secondary = Phaser.Utils.Array.GetRandom(FW_COLORS);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.1, 0.1);
      const speed = Phaser.Math.FloatBetween(75, 165);
      const dot = this.add
        .image(x, y, 'fw-dot')
        .setTint(i % 4 === 0 ? secondary : color)
        .setScale(Phaser.Math.FloatBetween(0.45, 0.85))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(15);

      this.sparks.push({
        dot,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        life: Phaser.Math.FloatBetween(0.9, 1.45),
        maxLife: 1.45,
      });
    }
  }

  update(time, delta) {
    const dt = delta / 1000;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        s.dot.destroy();
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy += 90 * dt; // gentle gravity droop like real fireworks
      s.dot.x += s.vx * dt;
      s.dot.y += s.vy * dt;
      s.vx *= 0.985;
      s.dot.setAlpha(Math.max(0, s.life / s.maxLife));
    }
  }

  createFinaleOverlay() {
    document.getElementById('finale-overlay')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'finale-overlay';
    wrap.className = 'finale-overlay';
    wrap.innerHTML = `
      <div class="finale-card">
        <div class="finale-kicker">夜祭 · FESTIVAL COMPLETE</div>
        <h1>Grand Fireworks Finale!</h1>
        <p class="finale-sub">All ${TOTAL_CHARMS} magical charms illuminate the summer sky. Click anywhere in the sky to launch more fireworks!</p>

        <div class="result-grid compact">
          <div class="result-item"><span>Total Score</span><strong class="gold">${gameState.score}</strong></div>
          <div class="result-item"><span>Coins Left</span><strong class="gold">${gameState.coins}</strong></div>
          <div class="result-item"><span>Wishes Hung</span><strong>${gameState.wishes.length}</strong></div>
          <div class="result-item"><span>Charms</span><strong class="gold">${gameState.charms.length}/${TOTAL_CHARMS}</strong></div>
        </div>

        <div class="modal-footer center">
          <button type="button" class="btn-secondary" id="fw-explore">Explore Village</button>
          <button type="button" class="btn-primary" id="fw-restart">Play Again</button>
        </div>
      </div>
    `;
    document.getElementById('game-shell').appendChild(wrap);

    wrap.querySelector('#fw-explore').addEventListener('click', () => {
      sound.uiClick();
      wrap.remove();
      this.scene.start('VillageScene', {
        returnPos: { x: 1700, y: 205 },
        toast: { msg: 'Congratulations! All festival stalls remain open.', variant: 'gold' },
      });
    });

    wrap.querySelector('#fw-restart').addEventListener('click', () => {
      sound.uiClick();
      wrap.remove();
      resetGameState();
      this.scene.start('VillageScene');
    });
  }
}
