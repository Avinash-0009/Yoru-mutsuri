import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/constants.js';
import { addCoins, addScore, gameState, hasCharm, unlockCharm } from '../state/gameState.js';
import { sound } from '../audio/sound.js';

const BASIN = { x: 130, y: 108, w: 700, h: 372 };
const FISH_TYPES = [
  { name: 'Red', color: 0xff5e36, tail: 0xff8b5e, pts: 10, speed: 68, wear: 13, scale: 1.0 },
  { name: 'Calico', color: 0xffe4d6, tail: 0xff6247, pts: 15, speed: 84, wear: 15, scale: 1.05 },
  { name: 'Golden Koi', color: 0xffd452, tail: 0xfff0a3, pts: 25, speed: 106, wear: 19, scale: 1.18 },
];

export class GoldfishScene extends Phaser.Scene {
  constructor() {
    super('GoldfishScene');
  }

  init(data) {
    this.returnPos = data?.returnPos || { x: 590, y: 845 };
  }

  create() {
    this.roundScore = 0;
    this.caught = 0;
    this.durability = 100;
    this.timeLeft = 40;
    this.ended = false;
    this.fishes = [];
    this.dipping = false;

    this.cameras.main.fadeIn(260, 10, 20, 42);
    this.drawBoothAndBasin();
    this.spawnFishes(11);
    this.createScoop();
    this.createOverlayHud();

    this.input.on('pointerdown', (pointer) => {
      if (this.ended || this.dipping) return;
      sound.unlock();
      this.tryScoop(pointer.x, pointer.y);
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

  drawBoothAndBasin() {
    // Warm wooden stall floor backdrop
    this.add.rectangle(0, 0, GAME_CONFIG.width, GAME_CONFIG.height, 0x1e1624).setOrigin(0);

    // Subtle striped awning bar at top
    for (let i = 0; i < 16; i++) {
      this.add.rectangle(i * 60, 0, 60, 22, i % 2 === 0 ? 0x2f74c9 : 0xeef7ff).setOrigin(0);
    }

    // Wooden basin rim
    const rim = this.add.graphics();
    rim.fillStyle(0x472d22);
    rim.fillRoundedRect(BASIN.x - 16, BASIN.y - 16, BASIN.w + 32, BASIN.h + 32, 18);
    rim.fillStyle(0x6e4736);
    rim.fillRoundedRect(BASIN.x - 10, BASIN.y - 10, BASIN.w + 20, BASIN.h + 20, 14);

    // Vibrant summer blue water tub (inspired by reference image 3)
    const water = this.add.graphics();
    water.fillStyle(0x1680c7);
    water.fillRoundedRect(BASIN.x, BASIN.y, BASIN.w, BASIN.h, 10);
    water.fillStyle(0x2fa2e6, 0.85);
    water.fillRoundedRect(BASIN.x + 18, BASIN.y + 18, BASIN.w - 36, BASIN.h - 36, 12);

    // Soft water caustic sheen stripes
    water.fillStyle(0x8ae0ff, 0.16);
    water.fillEllipse(340, 210, 220, 60);
    water.fillEllipse(650, 350, 260, 74);

    // Side metal bowl showing caught goldfish
    this.bowlGfx = this.add.circle(68, 290, 40, 0x2c3242).setStrokeStyle(4, 0x7c859e);
    this.add.circle(68, 290, 32, 0x2491d4);
    this.add.text(68, 348, 'Bowl', { fontSize: '12px', color: '#cfd8eb' }).setOrigin(0.5);
  }

  spawnFishes(count) {
    for (let i = 0; i < count; i++) {
      this.spawnOneFish(i < 2 ? FISH_TYPES[2] : i < 5 ? FISH_TYPES[1] : FISH_TYPES[0]);
    }
  }

  spawnOneFish(type) {
    const x = Phaser.Math.Between(BASIN.x + 50, BASIN.x + BASIN.w - 50);
    const y = Phaser.Math.Between(BASIN.y + 50, BASIN.y + BASIN.h - 50);
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);

    const g = this.add.container(x, y);
    const shadow = this.add.ellipse(3, 6, 30 * type.scale, 13 * type.scale, 0x083459, 0.35);
    const tail = this.add.triangle(-15 * type.scale, 0, 0, -7 * type.scale, 0, 7 * type.scale, -12 * type.scale, 0, type.tail);
    const body = this.add.ellipse(0, 0, 28 * type.scale, 13 * type.scale, type.color);
    const eye1 = this.add.circle(8 * type.scale, -3 * type.scale, 2, 0x1a1524);
    const eye2 = this.add.circle(8 * type.scale, 3 * type.scale, 2, 0x1a1524);
    g.add([shadow, tail, body, eye1, eye2]);
    g.setRotation(angle);

    this.fishes.push({
      container: g,
      tail,
      type,
      angle,
      turnTimer: Phaser.Math.Between(700, 1900),
      phase: Math.random() * 6,
      caught: false,
    });
  }

  createScoop() {
    this.scoop = this.add.container(GAME_CONFIG.width / 2, GAME_CONFIG.height / 2);
    const handle = this.add.rectangle(-42, 0, 44, 9, 0xf2c97d).setStrokeStyle(1, 0x7d5724);
    const paper = this.add.circle(0, 0, 27, 0xfaf7f0, 0.72).setStrokeStyle(4, 0xff705c);
    this.scoopPaper = paper;
    this.scoop.add([handle, paper]);
    this.scoop.setDepth(50);
  }

  createOverlayHud() {
    this.cleanupDom();
    const wrap = document.createElement('div');
    wrap.id = 'goldfish-hud';
    wrap.className = 'minigame-overlay';
    wrap.innerHTML = `
      <div class="mg-bar">
        <div class="mg-title">金魚すくい · Goldfish Catching</div>
        <div class="mg-stats">
          <span>Score: <strong id="gf-score">0</strong> / 40</span>
          <span>Caught: <strong id="gf-caught">0</strong></span>
          <span>Time: <strong id="gf-time">40s</strong></span>
          <span class="dur-wrap">Poi: <span class="dur-track"><i id="gf-dur" style="width:100%"></i></span></span>
          <button type="button" class="mg-exit" id="gf-exit">Exit</button>
        </div>
      </div>
      <div class="mg-hint">Click inside the blue water basin to scoop goldfish before your paper poi tears!</div>
    `;
    document.getElementById('game-shell').appendChild(wrap);
    wrap.querySelector('#gf-exit').addEventListener('click', () => {
      if (!this.ended) this.finishGame('Left stall');
    });
  }

  updateHud() {
    const s = document.getElementById('gf-score');
    const c = document.getElementById('gf-caught');
    const t = document.getElementById('gf-time');
    const d = document.getElementById('gf-dur');
    if (s) s.textContent = String(this.roundScore);
    if (c) c.textContent = String(this.caught);
    if (t) t.textContent = `${Math.max(0, this.timeLeft)}s`;
    if (d) {
      d.style.width = `${Math.max(0, this.durability)}%`;
      d.style.background = this.durability > 50 ? '#63d69b' : this.durability > 25 ? '#ffd470' : '#ff5d6c';
    }
    if (this.scoopPaper) {
      this.scoopPaper.setFillStyle(0xfaf7f0, Phaser.Math.Clamp(this.durability / 130, 0.16, 0.78));
    }
  }

  tryScoop(px, py) {
    if (
      px < BASIN.x ||
      px > BASIN.x + BASIN.w ||
      py < BASIN.y ||
      py > BASIN.y + BASIN.h
    ) {
      return;
    }

    this.dipping = true;
    sound.splash();

    // Ripple ring effect (scale tween for smooth Intel UHD performance)
    const ripple = this.add.circle(px, py, 14, 0xffffff, 0).setStrokeStyle(2.5, 0xcff4ff, 0.9);
    this.tweens.add({
      targets: ripple,
      scale: 3.4,
      alpha: 0,
      duration: 420,
      onComplete: () => ripple.destroy(),
    });

    this.tweens.add({
      targets: this.scoop,
      scale: 0.88,
      duration: 95,
      yoyo: true,
      onComplete: () => {
        this.dipping = false;
      },
    });

    // Find closest fish inside scoop radius
    let hit = null;
    let bestD = 38;
    for (const f of this.fishes) {
      if (f.caught) continue;
      const d = Phaser.Math.Distance.Between(px, py, f.container.x, f.container.y);
      if (d < bestD) {
        bestD = d;
        hit = f;
      }
    }

    if (hit) {
      hit.caught = true;
      this.caught += 1;
      this.roundScore += hit.type.pts;
      this.durability = Math.max(0, this.durability - hit.type.wear);
      sound.coin();

      this.floatingText(hit.container.x, hit.container.y - 16, `+${hit.type.pts} ${hit.type.name}`, '#ffe07a');

      // Move caught fish smoothly to the metal bowl
      this.tweens.add({
        targets: hit.container,
        x: 68 + Phaser.Math.Between(-14, 14),
        y: 290 + Phaser.Math.Between(-14, 14),
        scale: 0.65,
        duration: 420,
      });

      // Spawn a replacement fish so basin stays lively
      this.time.delayedCall(600, () => {
        if (!this.ended) {
          this.spawnOneFish(Math.random() < 0.22 ? FISH_TYPES[2] : Math.random() < 0.5 ? FISH_TYPES[1] : FISH_TYPES[0]);
        }
      });
    } else {
      // Empty scoop still dampens and weakens paper
      this.durability = Math.max(0, this.durability - 16);
      this.floatingText(px, py - 12, 'Splash! Poi weakened', '#ff9aa2');
    }

    this.updateHud();

    if (this.durability <= 0) {
      sound.scoopBreak();
      this.time.delayedCall(260, () => this.finishGame('Your paper poi tore!'));
    }
  }

  floatingText(x, y, msg, color) {
    const txt = this.add
      .text(x, y, msg, {
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#0d1a2e',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(80);
    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 750,
      onComplete: () => txt.destroy(),
    });
  }

  update(time, delta) {
    const ptr = this.input.activePointer;
    if (this.scoop) {
      this.scoop.setPosition(
        Phaser.Math.Clamp(ptr.x, BASIN.x, BASIN.x + BASIN.w),
        Phaser.Math.Clamp(ptr.y, BASIN.y, BASIN.y + BASIN.h)
      );
    }

    const dt = delta / 1000;
    const t = time * 0.01;
    for (const f of this.fishes) {
      if (f.caught) {
        f.tail.setScale(1, 0.8 + Math.sin(t + f.phase) * 0.15);
        continue;
      }

      f.turnTimer -= delta;
      if (f.turnTimer <= 0) {
        f.angle += Phaser.Math.FloatBetween(-0.9, 0.9);
        f.turnTimer = Phaser.Math.Between(650, 1800);
      }

      const vx = Math.cos(f.angle) * f.type.speed;
      const vy = Math.sin(f.angle) * f.type.speed;
      f.container.x += vx * dt;
      f.container.y += vy * dt;

      // Keep inside basin walls
      const pad = 28;
      if (f.container.x < BASIN.x + pad || f.container.x > BASIN.x + BASIN.w - pad) {
        f.angle = Math.PI - f.angle;
        f.container.x = Phaser.Math.Clamp(f.container.x, BASIN.x + pad, BASIN.x + BASIN.w - pad);
      }
      if (f.container.y < BASIN.y + pad || f.container.y > BASIN.y + BASIN.h - pad) {
        f.angle = -f.angle;
        f.container.y = Phaser.Math.Clamp(f.container.y, BASIN.y + pad, BASIN.y + BASIN.h - pad);
      }

      f.container.setRotation(f.angle);
      f.tail.rotation = Math.sin(t * 1.4 + f.phase) * 0.25;
    }
  }

  finishGame(reason) {
    if (this.ended) return;
    this.ended = true;
    if (this.timerEvent) this.timerEvent.remove();

    const coinsEarned = this.caught * 4 + (this.roundScore >= 40 ? 12 : 0);
    if (coinsEarned > 0) addCoins(coinsEarned);
    if (this.roundScore > 0) addScore(this.roundScore);

    gameState.stats.fishCaughtTotal += this.caught;
    if (this.roundScore > gameState.stats.goldfishBest) {
      gameState.stats.goldfishBest = this.roundScore;
    }

    let charmUnlocked = false;
    if (this.roundScore >= 40 && !hasCharm('koi')) {
      charmUnlocked = unlockCharm('koi');
      sound.charm();
    }

    this.cleanupDom();
    const backdrop = document.createElement('div');
    backdrop.id = 'goldfish-result';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2>金魚すくい · Results</h2>
            <p class="modal-sub">${reason}</p>
          </div>
        </div>

        <div class="result-grid">
          <div class="result-item"><span>Fish Caught</span><strong>${this.caught}</strong></div>
          <div class="result-item"><span>Round Score</span><strong>+${this.roundScore}</strong></div>
          <div class="result-item"><span>Coins Earned</span><strong class="gold">+${coinsEarned}</strong></div>
          <div class="result-item"><span>Best Score</span><strong>${gameState.stats.goldfishBest}</strong></div>
        </div>

        ${
          charmUnlocked
            ? `<div class="charm-banner">✨ Unlocked <strong>Koi Charm (鯉)</strong>! (+150 bonus score)</div>`
            : !hasCharm('koi')
            ? `<p class="modal-note">Score 40+ points in one round to earn the Koi Charm.</p>`
            : `<p class="modal-note">Koi Charm already collected — nice bonus haul!</p>`
        }

        <div class="modal-footer">
          <button type="button" class="btn-secondary" id="gf-replay">Play Again</button>
          <button type="button" class="btn-primary" id="gf-return">Return to Village</button>
        </div>
      </div>
    `;
    document.getElementById('game-shell').appendChild(backdrop);

    backdrop.querySelector('#gf-replay').addEventListener('click', () => {
      sound.uiClick();
      backdrop.remove();
      this.scene.restart({ returnPos: this.returnPos });
    });

    backdrop.querySelector('#gf-return').addEventListener('click', () => {
      sound.uiClick();
      backdrop.remove();
      this.scene.start('VillageScene', {
        returnPos: this.returnPos,
        toast: charmUnlocked
          ? { msg: 'Unlocked Koi Charm (鯉)!', variant: 'gold' }
          : coinsEarned > 0
          ? { msg: `Earned +${coinsEarned} coins at Goldfish Stall!`, variant: 'info' }
          : null,
      });
    });
  }

  cleanupDom() {
    document.getElementById('goldfish-hud')?.remove();
    document.getElementById('goldfish-result')?.remove();
  }
}
