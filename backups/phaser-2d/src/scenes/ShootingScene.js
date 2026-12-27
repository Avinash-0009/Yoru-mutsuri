import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/constants.js';
import { addCoins, addScore, gameState, hasCharm, unlockCharm } from '../state/gameState.js';
import { sound } from '../audio/sound.js';

const TARGET_TYPES = [
  { label: 'Lantern', color: 0xff6b57, accent: 0xffdf94, pts: 10, w: 46, h: 52 },
  { label: 'Daruma', color: 0xd63038, accent: 0xfff5e6, pts: 20, w: 42, h: 46 },
  { label: 'Gold Fox', color: 0xffd452, accent: 0xfff7cc, pts: 35, w: 36, h: 40 },
];

export class ShootingScene extends Phaser.Scene {
  constructor() {
    super('ShootingScene');
  }

  init(data) {
    this.returnPos = data?.returnPos || { x: 350, y: 845 };
  }

  create() {
    this.roundScore = 0;
    this.hits = 0;
    this.ammo = 10;
    this.timeLeft = 35;
    this.ended = false;
    this.targets = [];

    this.cameras.main.fadeIn(260, 20, 12, 24);
    this.drawBooth();
    this.spawnShelves();
    this.createCrosshair();
    this.createOverlayHud();

    this.input.on('pointerdown', (ptr) => {
      if (this.ended) return;
      sound.unlock();
      this.fireShot(ptr.x, ptr.y);
    });

    this.timerEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.ended) return;
        this.timeLeft -= 1;
        this.updateHud();
        if (this.timeLeft <= 0) this.finishGame('Time is up!');
      },
    });

    this.events.once('shutdown', () => this.cleanupDom());
  }

  drawBooth() {
    // Deep warm red shooting gallery interior (inspired by reference image 1)
    this.add.rectangle(0, 0, GAME_CONFIG.width, GAME_CONFIG.height, 0x26121a).setOrigin(0);
    this.add.rectangle(48, 56, GAME_CONFIG.width - 96, 390, 0x6b2024).setOrigin(0);
    this.add.rectangle(48, 56, GAME_CONFIG.width - 96, 390).setOrigin(0).setStrokeStyle(6, 0x3b1e1b);

    // Striped roof banner
    for (let i = 0; i < 16; i++) {
      this.add.rectangle(i * 60, 0, 60, 26, i % 2 === 0 ? 0xcf342d : 0xffdf99).setOrigin(0);
    }

    // Wooden bottom counter ledge
    this.add.rectangle(0, 446, GAME_CONFIG.width, 94, 0x45291e).setOrigin(0);
    this.add.rectangle(0, 446, GAME_CONFIG.width, 14, 0x704533).setOrigin(0);

    // Three wooden target shelves
    this.shelfYs = [178, 286, 392];
    for (const y of this.shelfYs) {
      this.add.rectangle(100, y, GAME_CONFIG.width - 200, 14, 0x4d2d1d).setOrigin(0);
      this.add.rectangle(100, y, GAME_CONFIG.width - 200, 4, 0x875436).setOrigin(0);
    }

    // Glowing side fairy bulbs
    for (let y = 90; y <= 410; y += 64) {
      this.add.circle(68, y, 7, 0xffefad);
      this.add.circle(GAME_CONFIG.width - 68, y, 7, 0xffefad);
    }
  }

  spawnShelves() {
    const configs = [
      { row: 0, type: TARGET_TYPES[2], speed: 120, count: 3 },
      { row: 1, type: TARGET_TYPES[1], speed: -85, count: 4 },
      { row: 2, type: TARGET_TYPES[0], speed: 58, count: 4 },
    ];

    for (const cfg of configs) {
      const spacing = 640 / cfg.count;
      for (let i = 0; i < cfg.count; i++) {
        this.spawnTarget(160 + i * spacing, this.shelfYs[cfg.row], cfg.type, cfg.speed);
      }
    }
  }

  spawnTarget(x, shelfY, type, speed) {
    const container = this.add.container(x, shelfY - type.h / 2);
    const body = this.add.rectangle(0, 0, type.w, type.h, type.color).setStrokeStyle(2, 0x241418);
    const inner = this.add.circle(0, -4, type.w * 0.28, type.accent);
    const ptsLabel = this.add
      .text(0, type.h * 0.26, String(type.pts), {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#1b1116',
      })
      .setOrigin(0.5);

    container.add([body, inner, ptsLabel]);
    this.targets.push({ container, type, speed, knocked: false });
  }

  createCrosshair() {
    this.crosshair = this.add.container(GAME_CONFIG.width / 2, GAME_CONFIG.height / 2);
    const ring = this.add.circle(0, 0, 18, 0xffffff, 0).setStrokeStyle(2.5, 0xffe07a);
    const dot = this.add.circle(0, 0, 3, 0xff5d6c);
    const h1 = this.add.rectangle(-22, 0, 12, 2, 0xffe07a);
    const h2 = this.add.rectangle(22, 0, 12, 2, 0xffe07a);
    const v1 = this.add.rectangle(0, -22, 2, 12, 0xffe07a);
    const v2 = this.add.rectangle(0, 22, 2, 12, 0xffe07a);
    this.crosshair.add([ring, dot, h1, h2, v1, v2]);
    this.crosshair.setDepth(100);
  }

  createOverlayHud() {
    this.cleanupDom();
    const wrap = document.createElement('div');
    wrap.id = 'shooting-hud';
    wrap.className = 'minigame-overlay';
    wrap.innerHTML = `
      <div class="mg-bar">
        <div class="mg-title">射的屋 · Shooting Gallery</div>
        <div class="mg-stats">
          <span>Score: <strong id="sh-score">0</strong> / 60</span>
          <span>Hits: <strong id="sh-hits">0</strong></span>
          <span>Ammo: <strong id="sh-ammo">10</strong></span>
          <span>Time: <strong id="sh-time">35s</strong></span>
          <button type="button" class="mg-exit" id="sh-exit">Exit</button>
        </div>
      </div>
      <div class="mg-hint">Aim with your mouse & click to shoot corks! Gold Fox = 35 pts · Daruma = 20 · Lantern = 10</div>
    `;
    document.getElementById('game-shell').appendChild(wrap);
    wrap.querySelector('#sh-exit').addEventListener('click', () => {
      if (!this.ended) this.finishGame('Left stall');
    });
  }

  updateHud() {
    const s = document.getElementById('sh-score');
    const h = document.getElementById('sh-hits');
    const a = document.getElementById('sh-ammo');
    const t = document.getElementById('sh-time');
    if (s) s.textContent = String(this.roundScore);
    if (h) h.textContent = String(this.hits);
    if (a) a.textContent = String(this.ammo);
    if (t) t.textContent = `${Math.max(0, this.timeLeft)}s`;
  }

  fireShot(px, py) {
    if (this.ammo <= 0 || py < 46 || py > 442) return;

    this.ammo -= 1;
    sound.corkShot();
    this.cameras.main.shake(90, 0.004);

    // Muzzle flash ring at shot location (scale tween for smooth Intel UHD performance)
    const pop = this.add.circle(px, py, 8, 0xfff0c4, 0.9);
    this.tweens.add({ targets: pop, scale: 3.5, alpha: 0, duration: 220, onComplete: () => pop.destroy() });

    let hitTarget = null;
    for (const t of this.targets) {
      if (t.knocked) continue;
      const halfW = t.type.w / 2 + 6;
      const halfH = t.type.h / 2 + 6;
      if (
        Math.abs(px - t.container.x) <= halfW &&
        Math.abs(py - t.container.y) <= halfH
      ) {
        hitTarget = t;
        break;
      }
    }

    if (hitTarget) {
      hitTarget.knocked = true;
      this.hits += 1;
      this.roundScore += hitTarget.type.pts;
      sound.targetHit();

      const label = this.add
        .text(hitTarget.container.x, hitTarget.container.y - 24, `+${hitTarget.type.pts}`, {
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#ffe07a',
          stroke: '#1b1116',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(90);
      this.tweens.add({ targets: label, y: label.y - 36, alpha: 0, duration: 680, onComplete: () => label.destroy() });

      this.tweens.add({
        targets: hitTarget.container,
        angle: Phaser.Math.Between(-90, 90),
        y: hitTarget.container.y + 42,
        alpha: 0,
        duration: 300,
      });

      // Respawn target after brief moment
      this.time.delayedCall(2000, () => {
        if (this.ended) return;
        hitTarget.knocked = false;
        hitTarget.container.setAngle(0).setAlpha(1);
        hitTarget.container.y -= 42;
      });
    }

    this.updateHud();

    if (this.ammo <= 0) {
      this.time.delayedCall(450, () => this.finishGame('Out of cork ammo!'));
    }
  }

  update(time, delta) {
    const ptr = this.input.activePointer;
    if (this.crosshair) {
      this.crosshair.setPosition(ptr.x, ptr.y);
    }

    const dt = delta / 1000;
    for (const t of this.targets) {
      if (t.knocked) continue;
      t.container.x += t.speed * dt;
      if (t.container.x > GAME_CONFIG.width - 135) {
        t.container.x = GAME_CONFIG.width - 135;
        t.speed = -Math.abs(t.speed);
      } else if (t.container.x < 135) {
        t.container.x = 135;
        t.speed = Math.abs(t.speed);
      }
    }
  }

  finishGame(reason) {
    if (this.ended) return;
    this.ended = true;
    if (this.timerEvent) this.timerEvent.remove();

    const coinsEarned = this.hits * 4 + (this.roundScore >= 60 ? 14 : 0);
    if (coinsEarned > 0) addCoins(coinsEarned);
    if (this.roundScore > 0) addScore(this.roundScore);

    gameState.stats.targetsHitTotal += this.hits;
    if (this.roundScore > gameState.stats.shootingBest) {
      gameState.stats.shootingBest = this.roundScore;
    }

    let charmUnlocked = false;
    if (this.roundScore >= 60 && !hasCharm('yumi')) {
      charmUnlocked = unlockCharm('yumi');
      sound.charm();
    }

    this.cleanupDom();
    const backdrop = document.createElement('div');
    backdrop.id = 'shooting-result';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2>射的屋 · Results</h2>
            <p class="modal-sub">${reason}</p>
          </div>
        </div>

        <div class="result-grid">
          <div class="result-item"><span>Targets Hit</span><strong>${this.hits}</strong></div>
          <div class="result-item"><span>Round Score</span><strong>+${this.roundScore}</strong></div>
          <div class="result-item"><span>Coins Earned</span><strong class="gold">+${coinsEarned}</strong></div>
          <div class="result-item"><span>Best Score</span><strong>${gameState.stats.shootingBest}</strong></div>
        </div>

        ${
          charmUnlocked
            ? `<div class="charm-banner">✨ Unlocked <strong>Yumi Charm (弓)</strong>! (+150 bonus score)</div>`
            : !hasCharm('yumi')
            ? `<p class="modal-note">Score 60+ points in one round to earn the Yumi Charm.</p>`
            : `<p class="modal-note">Yumi Charm already collected — sharp aim!</p>`
        }

        <div class="modal-footer">
          <button type="button" class="btn-secondary" id="sh-replay">Play Again</button>
          <button type="button" class="btn-primary" id="sh-return">Return to Village</button>
        </div>
      </div>
    `;
    document.getElementById('game-shell').appendChild(backdrop);

    backdrop.querySelector('#sh-replay').addEventListener('click', () => {
      sound.uiClick();
      backdrop.remove();
      this.scene.restart({ returnPos: this.returnPos });
    });

    backdrop.querySelector('#sh-return').addEventListener('click', () => {
      sound.uiClick();
      backdrop.remove();
      this.scene.start('VillageScene', {
        returnPos: this.returnPos,
        toast: charmUnlocked
          ? { msg: 'Unlocked Yumi Charm (弓)!', variant: 'gold' }
          : coinsEarned > 0
          ? { msg: `Earned +${coinsEarned} coins at Shooting Gallery!`, variant: 'info' }
          : null,
      });
    });
  }

  cleanupDom() {
    document.getElementById('shooting-hud')?.remove();
    document.getElementById('shooting-result')?.remove();
  }
}
