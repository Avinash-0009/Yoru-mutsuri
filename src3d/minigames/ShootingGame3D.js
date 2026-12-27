import * as THREE from 'three';
import { addCoins, addScore, hasCharm, state, unlockCharm } from '../core/gameState.js';
import { sound } from '../core/sound.js';

const TIERS = [
  { name: 'Lantern', color: 0xff6b57, accent: 0xffe49c, pts: 10, w: 0.72, h: 0.82 },
  { name: 'Daruma', color: 0xd9303b, accent: 0xfff5ea, pts: 20, w: 0.66, h: 0.76 },
  { name: 'Gold Fox', color: 0xffd452, accent: 0xfff7cc, pts: 35, w: 0.56, h: 0.68 },
];

/**
 * Complete self-contained 3D Shooting Gallery (Shateki) mini-game.
 * Aim with mouse raycast against 3D sliding targets, shoot flying corks!
 */
export class ShootingGame3D {
  constructor(domElement, onExit) {
    this.domElement = domElement;
    this.onExit = onExit;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x22101a);

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 40);
    this.camera.position.set(0, 2.2, 6.2);
    this.camera.lookAt(0, 2.1, -2.0);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(0, 0);

    this.score = 0;
    this.hits = 0;
    this.ammo = 10;
    this.timeLeft = 35;
    this.ended = false;
    this.targets = [];
    this.corks = [];
    this.shake = 0;

    this.buildBooth();
    this.spawnTargets();
    this.createHud();
    this.bindEvents();

    this.timerId = window.setInterval(() => {
      if (this.ended) return;
      this.timeLeft -= 1;
      this.updateHud();
      if (this.timeLeft <= 0) this.finish('Time is up!');
    }, 1000);
  }

  buildBooth() {
    this.scene.add(new THREE.HemisphereLight(0xffe0b2, 0x3b1720, 1.0));
    const frontLight = new THREE.DirectionalLight(0xfff1cc, 0.95);
    frontLight.position.set(2, 5, 6);
    this.scene.add(frontLight);

    // Back crimson wall
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 7),
      new THREE.MeshLambertMaterial({ color: 0x6b1f24 })
    );
    back.position.set(0, 2.6, -2.5);
    this.scene.add(back);

    // Front wooden counter ledge
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(12, 1.2, 1.4),
      new THREE.MeshLambertMaterial({ color: 0x4d2e1e })
    );
    counter.position.set(0, 0.2, 3.2);
    this.scene.add(counter);

    // 3 Wooden prize shelves
    const shelfMat = new THREE.MeshLambertMaterial({ color: 0x73462c });
    this.shelfYs = [1.2, 2.45, 3.7];
    for (const sy of this.shelfYs) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.16, 0.9), shelfMat);
      shelf.position.set(0, sy, -1.8);
      this.scene.add(shelf);
    }

    // Fairy bulbs lining sides
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffefad });
    for (const sx of [-5.2, 5.2]) {
      for (const by of [1.2, 2.6, 4.0]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), bulbMat);
        b.position.set(sx, by, -1.5);
        this.scene.add(b);
      }
    }

    // Small 3D cork gun silhouette resting at bottom center
    this.gun = new THREE.Group();
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 1.6, 8),
      new THREE.MeshLambertMaterial({ color: 0x3b241d })
    );
    barrel.rotation.x = Math.PI / 2;
    this.gun.add(barrel);
    this.gun.position.set(0, 1.05, 4.2);
    this.scene.add(this.gun);
  }

  spawnTargets() {
    const rows = [
      { row: 2, tier: TIERS[2], speed: 2.35, count: 3 },
      { row: 1, tier: TIERS[1], speed: -1.65, count: 4 },
      { row: 0, tier: TIERS[0], speed: 1.15, count: 4 },
    ];
    for (const r of rows) {
      const span = 6.8;
      for (let i = 0; i < r.count; i++) {
        const x = -span / 2 + (i + 0.5) * (span / r.count);
        this.createTarget(x, this.shelfYs[r.row], r.tier, r.speed);
      }
    }
  }

  createTarget(x, shelfY, tier, speed) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(tier.w, tier.h, 0.36),
      new THREE.MeshLambertMaterial({ color: tier.color })
    );
    const badge = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.w * 0.28, tier.w * 0.28, 0.4, 10),
      new THREE.MeshBasicMaterial({ color: tier.accent })
    );
    badge.rotation.x = Math.PI / 2;
    badge.position.y = 0.08;
    g.add(body, badge);
    g.position.set(x, shelfY + tier.h / 2 + 0.08, -1.75);
    this.scene.add(g);

    const t = {
      mesh: g,
      body,
      tier,
      speed,
      baseY: g.position.y,
      knocked: false,
      fallTimer: 0,
    };
    body.userData.target = t;
    badge.userData.target = t;
    this.targets.push(t);
  }

  bindEvents() {
    this._onMove = (e) => {
      const rect = this.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    this._onDown = (e) => {
      if (this.ended || e.button !== 0) return;
      sound.unlock();
      this.fire();
    };

    this.domElement.addEventListener('mousemove', this._onMove);
    this.domElement.addEventListener('mousedown', this._onDown);
  }

  fire() {
    if (this.ammo <= 0) return;
    this.ammo -= 1;
    this.shake = 0.14;
    sound.shot();

    // Launch visible 3D cork projectile toward aimed point
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const dir = this.raycaster.ray.direction.clone();
    const cork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.18, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe09e })
    );
    cork.position.copy(this.gun.position);
    cork.lookAt(this.gun.position.clone().add(dir));
    this.scene.add(cork);
    this.corks.push({ mesh: cork, vel: dir.multiplyScalar(28), life: 0.45 });

    // Hitscan check for crisp fair aiming
    const meshes = [];
    for (const t of this.targets) {
      if (!t.knocked) meshes.push(t.body);
    }
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const target = hits[0].object.userData.target;
      if (target && !target.knocked) {
        target.knocked = true;
        target.fallTimer = 2.0;
        this.hits += 1;
        this.score += target.tier.pts;
        sound.hit();
        this.setFeedback(`+${target.tier.pts} ${target.tier.name}!`, true);
      }
    } else {
      this.setFeedback('Missed!', false);
    }

    this.updateHud();
    if (this.ammo <= 0) {
      window.setTimeout(() => this.finish('Out of cork ammo!'), 420);
    }
  }

  createHud() {
    document.getElementById('mg3d-hud')?.remove();
    const el = document.createElement('div');
    el.id = 'mg3d-hud';
    el.className = 'mg3d-hud crosshair-cursor';
    el.innerHTML = `
      <div class="mg3d-bar">
        <div class="mg3d-title">射的屋 · 3D Shooting Gallery</div>
        <div class="mg3d-stats">
          <span>Score: <strong id="sh-s">0</strong>/60</span>
          <span>Hits: <strong id="sh-h">0</strong></span>
          <span>Ammo: <strong id="sh-a">10</strong></span>
          <span>Time: <strong id="sh-t">35s</strong></span>
          <button type="button" id="sh-exit">Exit</button>
        </div>
      </div>
      <div class="mg3d-feedback" id="sh-fb"></div>
      <div class="mg3d-hint">Aim with mouse & click to shoot 3D targets! Gold Fox = 35 · Daruma = 20 · Lantern = 10</div>
    `;
    document.getElementById('game-shell').appendChild(el);
    el.querySelector('#sh-exit').addEventListener('click', () => this.finish('Left stall'));
  }

  setFeedback(msg, good) {
    const fb = document.getElementById('sh-fb');
    if (!fb) return;
    fb.textContent = msg;
    fb.className = `mg3d-feedback ${good ? 'good' : 'bad'}`;
  }

  updateHud() {
    const s = document.getElementById('sh-s');
    const h = document.getElementById('sh-h');
    const a = document.getElementById('sh-a');
    const t = document.getElementById('sh-t');
    if (s) s.textContent = String(this.score);
    if (h) h.textContent = String(this.hits);
    if (a) a.textContent = String(this.ammo);
    if (t) t.textContent = `${Math.max(0, this.timeLeft)}s`;
  }

  update(dt) {
    // Rotate 3D cork gun subtly toward aim
    this.gun.rotation.y = -this.pointer.x * 0.45;
    this.gun.rotation.x = this.pointer.y * 0.25;

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.x = (Math.random() - 0.5) * this.shake;
      this.camera.position.y = 2.2 + (Math.random() - 0.5) * this.shake;
    } else {
      this.camera.position.set(0, 2.2, 6.2);
    }

    for (const t of this.targets) {
      if (t.knocked) {
        t.mesh.rotation.x = THREE.MathUtils.lerp(t.mesh.rotation.x, -Math.PI / 2, dt * 10);
        t.mesh.position.y = THREE.MathUtils.lerp(t.mesh.position.y, t.baseY - 0.35, dt * 8);
        t.fallTimer -= dt;
        if (t.fallTimer <= 0 && !this.ended) {
          t.knocked = false;
          t.mesh.rotation.x = 0;
          t.mesh.position.y = t.baseY;
        }
        continue;
      }
      t.mesh.position.x += t.speed * dt;
      if (t.mesh.position.x > 4.1) {
        t.mesh.position.x = 4.1;
        t.speed = -Math.abs(t.speed);
      } else if (t.mesh.position.x < -4.1) {
        t.mesh.position.x = -4.1;
        t.speed = Math.abs(t.speed);
      }
    }

    for (let i = this.corks.length - 1; i >= 0; i--) {
      const c = this.corks[i];
      c.life -= dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.corks.splice(i, 1);
      }
    }
  }

  finish(reason) {
    if (this.ended) return;
    this.ended = true;
    window.clearInterval(this.timerId);

    const coinsEarned = this.hits * 4 + (this.score >= 60 ? 14 : 0);
    if (coinsEarned > 0) addCoins(coinsEarned);
    if (this.score > 0) addScore(this.score);
    if (this.score > state.bests.shooting) state.bests.shooting = this.score;

    let unlocked = false;
    if (this.score >= 60 && !hasCharm('yumi')) {
      unlocked = unlockCharm('yumi');
      sound.charm();
    }

    this.disposeListeners();
    document.getElementById('mg3d-hud')?.remove();

    this.onExit({
      title: '射的屋 · Results',
      reason,
      stats: [
        ['Targets Hit', this.hits],
        ['Round Score', `+${this.score}`],
        ['Coins Earned', `+${coinsEarned}`],
        ['Best', state.bests.shooting],
      ],
      charmUnlocked: unlocked ? 'Yumi Charm (弓)' : null,
      hint: !hasCharm('yumi') ? 'Score 60+ points in one round for the Yumi Charm.' : null,
      replayId: 'shooting',
    });
  }

  disposeListeners() {
    this.domElement.removeEventListener('mousemove', this._onMove);
    this.domElement.removeEventListener('mousedown', this._onDown);
  }

  dispose() {
    this.ended = true;
    window.clearInterval(this.timerId);
    this.disposeListeners();
    document.getElementById('mg3d-hud')?.remove();
  }
}
