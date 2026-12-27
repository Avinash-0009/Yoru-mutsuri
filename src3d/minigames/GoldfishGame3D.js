import * as THREE from 'three';
import { addCoins, addScore, hasCharm, state, unlockCharm } from '../core/gameState.js';
import { sound } from '../core/sound.js';

const BASIN = { w: 6.4, d: 3.9 };
const FISH_TIERS = [
  { name: 'Red', color: 0xff5a36, pts: 10, speed: 1.55, wear: 13, scale: 1.0 },
  { name: 'Calico', color: 0xffe4d6, pts: 15, speed: 1.95, wear: 15, scale: 1.08 },
  { name: 'Gold Koi', color: 0xffd452, pts: 25, speed: 2.35, wear: 19, scale: 1.24 },
];

/**
 * Complete self-contained 3D Goldfish Catching (Kingyo Sukui) mini-game.
 * Uses a dedicated clean Three.js scene rendered on the same WebGLRenderer
 * so performance stays locked at 60 FPS on M1 with zero world interference.
 */
export class GoldfishGame3D {
  constructor(domElement, onExit) {
    this.domElement = domElement;
    this.onExit = onExit;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161224);

    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 40);
    this.camera.position.set(0, 6.2, 3.6);
    this.camera.lookAt(0, 0, 0.15);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.hitPoint = new THREE.Vector3();

    this.score = 0;
    this.caught = 0;
    this.durability = 100;
    this.timeLeft = 40;
    this.ended = false;
    this.dipAnim = 0;
    this.fishes = [];
    this.ripples = [];

    this.buildStage();
    this.spawnFishes(11);
    this.createScoop();
    this.createHud();
    this.bindEvents();

    this.timerId = window.setInterval(() => {
      if (this.ended) return;
      this.timeLeft -= 1;
      this.updateHud();
      if (this.timeLeft <= 0) this.finish('Time is up!');
    }, 1000);
  }

  buildStage() {
    this.scene.add(new THREE.HemisphereLight(0xd4eeff, 0x3b2a22, 1.15));
    const key = new THREE.DirectionalLight(0xfff1cc, 0.9);
    key.position.set(3, 8, 4);
    this.scene.add(key);

    // Wooden booth deck surrounding tub
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.4, 7),
      new THREE.MeshLambertMaterial({ color: 0x3a251d })
    );
    deck.position.y = -0.35;
    this.scene.add(deck);

    // Wooden tub rim walls
    const rimMat = new THREE.MeshLambertMaterial({ color: 0x6e4736 });
    const walls = [
      [0, 0.12, -BASIN.d / 2 - 0.18, BASIN.w + 0.72, 0.56, 0.36],
      [0, 0.12, BASIN.d / 2 + 0.18, BASIN.w + 0.72, 0.56, 0.36],
      [-BASIN.w / 2 - 0.18, 0.12, 0, 0.36, 0.56, BASIN.d],
      [BASIN.w / 2 + 0.18, 0.12, 0, 0.36, 0.56, BASIN.d],
    ];
    for (const [x, y, z, w, h, d] of walls) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rimMat);
      m.position.set(x, y, z);
      this.scene.add(m);
    }

    // Bright summer blue water surface
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(BASIN.w, BASIN.d),
      new THREE.MeshLambertMaterial({ color: 0x1e9be0 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0;
    this.scene.add(water);

    // Soft caustic rings inside water
    const causticMat = new THREE.MeshBasicMaterial({ color: 0x8ae0ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide });
    for (const [cx, cz, r] of [[-1.6, -0.5, 0.9], [1.4, 0.6, 1.1]]) {
      const c = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r, 20), causticMat);
      c.rotation.x = -Math.PI / 2;
      c.position.set(cx, 0.01, cz);
      this.scene.add(c);
    }

    // Side metal bowl for caught fish
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.45, 0.36, 16),
      new THREE.MeshLambertMaterial({ color: 0x454d63 })
    );
    bowl.position.set(-4.2, 0.16, 0.2);
    const bowlWater = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 16),
      new THREE.MeshBasicMaterial({ color: 0x2ba4e8 })
    );
    bowlWater.rotation.x = -Math.PI / 2;
    bowlWater.position.set(-4.2, 0.35, 0.2);
    this.scene.add(bowl, bowlWater);
  }

  spawnFishes(count) {
    for (let i = 0; i < count; i++) {
      this.spawnOne(i < 2 ? FISH_TIERS[2] : i < 5 ? FISH_TIERS[1] : FISH_TIERS[0]);
    }
  }

  spawnOne(tier) {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: tier.color });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16 * tier.scale, 8, 6), mat);
    body.scale.set(1.75, 0.68, 0.78);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13 * tier.scale, 0.26 * tier.scale, 4), mat);
    tail.rotation.z = -Math.PI / 2;
    tail.position.x = -0.28 * tier.scale;
    g.add(body, tail);

    const x = (Math.random() - 0.5) * (BASIN.w - 1.0);
    const z = (Math.random() - 0.5) * (BASIN.d - 0.8);
    g.position.set(x, 0.08, z);
    this.scene.add(g);

    this.fishes.push({
      mesh: g,
      tail,
      tier,
      angle: Math.random() * Math.PI * 2,
      turnTimer: 0.7 + Math.random() * 1.3,
      phase: Math.random() * 6,
      caught: false,
    });
  }

  createScoop() {
    this.scoop = new THREE.Group();
    this.scoopPaper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.03, 18),
      new THREE.MeshBasicMaterial({ color: 0xfbf7ee, transparent: true, opacity: 0.78 })
    );
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.49, 0.045, 8, 20),
      new THREE.MeshLambertMaterial({ color: 0xff6e5a })
    );
    rim.rotation.x = Math.PI / 2;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.06, 1.15),
      new THREE.MeshLambertMaterial({ color: 0xf0c97a })
    );
    handle.position.z = 0.95;
    this.scoop.add(this.scoopPaper, rim, handle);
    this.scoop.position.set(0, 0.22, 0);
    this.scene.add(this.scoop);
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
      this.tryScoop();
    };

    this.domElement.addEventListener('mousemove', this._onMove);
    this.domElement.addEventListener('mousedown', this._onDown);
  }

  tryScoop() {
    this.dipAnim = 1;
    sound.splash();

    // Expanding 3D water ripple ring
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.36, 20),
      new THREE.MeshBasicMaterial({ color: 0xcff4ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(this.scoop.position.x, 0.03, this.scoop.position.z);
    this.scene.add(ripple);
    this.ripples.push({ mesh: ripple, life: 0.55 });

    // Check nearest goldfish under scoop
    let hit = null;
    let bestD = 0.78;
    for (const f of this.fishes) {
      if (f.caught) continue;
      const d = Math.hypot(f.mesh.position.x - this.scoop.position.x, f.mesh.position.z - this.scoop.position.z);
      if (d < bestD) {
        bestD = d;
        hit = f;
      }
    }

    if (hit) {
      hit.caught = true;
      this.caught += 1;
      this.score += hit.tier.pts;
      this.durability = Math.max(0, this.durability - hit.tier.wear);
      sound.coin();

      // Move caught fish to bowl
      hit.mesh.position.set(-4.2 + (Math.random() - 0.5) * 0.45, 0.42, 0.2 + (Math.random() - 0.5) * 0.45);
      hit.mesh.scale.setScalar(0.75);

      this.setFeedback(`+${hit.tier.pts} ${hit.tier.name}!`, true);
      window.setTimeout(() => {
        if (!this.ended) this.spawnOne(Math.random() < 0.22 ? FISH_TIERS[2] : Math.random() < 0.55 ? FISH_TIERS[1] : FISH_TIERS[0]);
      }, 650);
    } else {
      this.durability = Math.max(0, this.durability - 16);
      this.setFeedback('Splash! Poi weakened', false);
    }

    this.updateHud();
    if (this.durability <= 0) {
      sound.tear();
      window.setTimeout(() => this.finish('Your paper poi tore!'), 220);
    }
  }

  createHud() {
    document.getElementById('mg3d-hud')?.remove();
    const el = document.createElement('div');
    el.id = 'mg3d-hud';
    el.className = 'mg3d-hud';
    el.innerHTML = `
      <div class="mg3d-bar">
        <div class="mg3d-title">金魚すくい · 3D Goldfish Catching</div>
        <div class="mg3d-stats">
          <span>Score: <strong id="gf-s">0</strong>/40</span>
          <span>Caught: <strong id="gf-c">0</strong></span>
          <span>Time: <strong id="gf-t">40s</strong></span>
          <span>Poi: <span class="dur-bar"><i id="gf-d" style="width:100%"></i></span></span>
          <button type="button" id="gf-exit">Exit</button>
        </div>
      </div>
      <div class="mg3d-feedback" id="gf-fb"></div>
      <div class="mg3d-hint">Move mouse over the 3D water basin & left-click to scoop! Gold Koi = 25 · Calico = 15 · Red = 10</div>
    `;
    document.getElementById('game-shell').appendChild(el);
    el.querySelector('#gf-exit').addEventListener('click', () => this.finish('Left stall'));
  }

  setFeedback(msg, good) {
    const fb = document.getElementById('gf-fb');
    if (!fb) return;
    fb.textContent = msg;
    fb.className = `mg3d-feedback ${good ? 'good' : 'bad'}`;
  }

  updateHud() {
    const s = document.getElementById('gf-s');
    const c = document.getElementById('gf-c');
    const t = document.getElementById('gf-t');
    const d = document.getElementById('gf-d');
    if (s) s.textContent = String(this.score);
    if (c) c.textContent = String(this.caught);
    if (t) t.textContent = `${Math.max(0, this.timeLeft)}s`;
    if (d) {
      d.style.width = `${Math.max(0, this.durability)}%`;
      d.style.background = this.durability > 50 ? '#63d69b' : this.durability > 25 ? '#ffd470' : '#ff6b78';
    }
    if (this.scoopPaper) {
      this.scoopPaper.material.opacity = THREE.MathUtils.clamp(this.durability / 125, 0.14, 0.8);
    }
  }

  update(dt, time) {
    // Raycast mouse onto 3D water plane
    this.raycaster.setFromCamera(this.pointer, this.camera);
    if (this.raycaster.ray.intersectPlane(this.waterPlane, this.hitPoint)) {
      const tx = THREE.MathUtils.clamp(this.hitPoint.x, -BASIN.w / 2 + 0.45, BASIN.w / 2 - 0.45);
      const tz = THREE.MathUtils.clamp(this.hitPoint.z, -BASIN.d / 2 + 0.45, BASIN.d / 2 - 0.45);
      this.scoop.position.x = THREE.MathUtils.lerp(this.scoop.position.x, tx, Math.min(1, dt * 16));
      this.scoop.position.z = THREE.MathUtils.lerp(this.scoop.position.z, tz, Math.min(1, dt * 16));
    }

    if (this.dipAnim > 0) {
      this.dipAnim = Math.max(0, this.dipAnim - dt * 5);
      this.scoop.position.y = 0.22 - Math.sin(this.dipAnim * Math.PI) * 0.2;
    }

    // Animate swimming 3D goldfish
    for (const f of this.fishes) {
      if (f.caught) {
        f.tail.rotation.y = Math.sin(time * 8 + f.phase) * 0.35;
        continue;
      }
      f.turnTimer -= dt;
      if (f.turnTimer <= 0) {
        f.angle += (Math.random() - 0.5) * 1.4;
        f.turnTimer = 0.65 + Math.random() * 1.4;
      }
      f.mesh.position.x += Math.cos(f.angle) * f.tier.speed * dt;
      f.mesh.position.z += Math.sin(f.angle) * f.tier.speed * dt;

      const hx = BASIN.w / 2 - 0.45;
      const hz = BASIN.d / 2 - 0.45;
      if (Math.abs(f.mesh.position.x) > hx) {
        f.angle = Math.PI - f.angle;
        f.mesh.position.x = THREE.MathUtils.clamp(f.mesh.position.x, -hx, hx);
      }
      if (Math.abs(f.mesh.position.z) > hz) {
        f.angle = -f.angle;
        f.mesh.position.z = THREE.MathUtils.clamp(f.mesh.position.z, -hz, hz);
      }
      f.mesh.rotation.y = -f.angle;
      f.tail.rotation.y = Math.sin(time * 10 + f.phase) * 0.38;
    }

    // Expanding water ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        this.ripples.splice(i, 1);
      } else {
        r.mesh.scale.addScalar(dt * 3.6);
        r.mesh.material.opacity = r.life * 1.6;
      }
    }
  }

  finish(reason) {
    if (this.ended) return;
    this.ended = true;
    window.clearInterval(this.timerId);

    const coinsEarned = this.caught * 4 + (this.score >= 40 ? 12 : 0);
    if (coinsEarned > 0) addCoins(coinsEarned);
    if (this.score > 0) addScore(this.score);
    if (this.score > state.bests.goldfish) state.bests.goldfish = this.score;

    let unlocked = false;
    if (this.score >= 40 && !hasCharm('koi')) {
      unlocked = unlockCharm('koi');
      sound.charm();
    }

    this.disposeListeners();
    document.getElementById('mg3d-hud')?.remove();

    this.onExit({
      title: '金魚すくい · Results',
      reason,
      stats: [
        ['Fish Caught', this.caught],
        ['Round Score', `+${this.score}`],
        ['Coins Earned', `+${coinsEarned}`],
        ['Best', state.bests.goldfish],
      ],
      charmUnlocked: unlocked ? 'Koi Charm (鯉)' : null,
      hint: !hasCharm('koi') ? 'Score 40+ points in one round for the Koi Charm.' : null,
      replayId: 'goldfish',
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
