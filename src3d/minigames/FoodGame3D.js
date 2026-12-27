import * as THREE from 'three';
import { FOOD_MENU_3D } from '../config.js';
import { addCoins, addScore, hasCharm, state, unlockCharm } from '../core/gameState.js';
import { sound } from '../core/sound.js';
import { createDishMesh } from '../world/props3d.js';

const CUSTOMERS = [
  { name: 'Sakura Guest', robe: 0xc94f7c },
  { name: 'Taiko Drummer', robe: 0x3b6ea5 },
  { name: 'Shrine Visitor', robe: 0x4b9468 },
  { name: 'Lantern Maker', robe: 0xd98a36 },
];

/**
 * Complete self-contained 3D Food Serving Challenge (Yatai).
 * Click the matching 3D dish right on the wooden counter (or press keys 1–6)!
 */
export class FoodGame3D {
  constructor(domElement, onExit) {
    this.domElement = domElement;
    this.onExit = onExit;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f1620);

    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 35);
    this.camera.position.set(0, 3.05, 4.35);
    this.camera.lookAt(0, 1.05, -0.35);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.score = 0;
    this.correct = 0;
    this.wrong = 0;
    this.streak = 0;
    this.timeLeft = 45;
    this.ended = false;
    this.hovered = null;
    this.dishes = [];
    this.order = this.pickOrder();
    this.serveAnim = null;

    this.buildCounter();
    this.buildCustomer();
    this.spawnDishes();
    this.createHud();
    this.bindEvents();

    this.timerId = window.setInterval(() => {
      if (this.ended) return;
      this.timeLeft -= 1;
      this.updateHud();
      if (this.timeLeft <= 0) this.finish('Shift Complete!');
    }, 1000);
  }

  pickOrder(prevId = null) {
    const pool = prevId ? FOOD_MENU_3D.filter((d) => d.id !== prevId) : FOOD_MENU_3D;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  buildCounter() {
    this.scene.add(new THREE.HemisphereLight(0xffe9bf, 0x3b261c, 1.1));
    const lamp = new THREE.DirectionalLight(0xffdfb0, 0.9);
    lamp.position.set(2, 6, 4);
    this.scene.add(lamp);

    // Wooden yatai serving counter
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.25, 2.8),
      new THREE.MeshLambertMaterial({ color: 0x87563a })
    );
    top.position.set(0, 0.72, 0.2);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.0, 2.4),
      new THREE.MeshLambertMaterial({ color: 0x4b2f23 })
    );
    body.position.set(0, 0.1, 0.2);
    this.scene.add(top, body);

    // Overhead warm awning edge
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.22, 1.4),
        new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? 0xe0632f : 0xfff0d1 })
      );
      s.position.set(-3.5 + i * 1.0, 3.15, -1.6);
      this.scene.add(s);
    }
  }

  buildCustomer() {
    this.customer = new THREE.Group();
    const robeMat = new THREE.MeshLambertMaterial({ color: 0xc94f7c });
    this.custRobeMat = robeMat;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.05, 8), robeMat);
    torso.position.y = 1.18;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshLambertMaterial({ color: 0xffdfc4 }));
    head.position.y = 1.98;
    const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshLambertMaterial({ color: 0x221b2b }));
    hair.position.set(0, 2.08, -0.05);
    this.customer.add(torso, head, hair);
    this.customer.position.set(0, 0, -1.85);
    this.scene.add(this.customer);
  }

  spawnDishes() {
    // 2 rows x 3 columns of clickable 3D dishes right on the counter
    FOOD_MENU_3D.forEach((dish, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = -1.7 + col * 1.7;
      const z = -0.35 + row * 1.15;

      const mesh = createDishMesh(dish);
      mesh.position.set(x, 0.85, z);
      this.scene.add(mesh);

      // Invisible hit cylinder for super forgiving clicking
      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.72, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(x, 1.15, z);
      hit.userData.dish = dish;
      this.scene.add(hit);

      this.dishes.push({ dish, mesh, hit, basePos: mesh.position.clone() });
    });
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
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.dishes.map((d) => d.hit), false);
      if (hits.length > 0) this.serve(hits[0].object.userData.dish);
    };

    this._onKey = (e) => {
      if (this.ended) return;
      const found = FOOD_MENU_3D.find((d) => `Digit${d.key}` === e.code);
      if (found) {
        sound.unlock();
        this.serve(found);
      }
    };

    this.domElement.addEventListener('mousemove', this._onMove);
    this.domElement.addEventListener('mousedown', this._onDown);
    window.addEventListener('keydown', this._onKey);
  }

  serve(chosen) {
    const entry = this.dishes.find((d) => d.dish.id === chosen.id);
    if (chosen.id === this.order.id) {
      sound.ok();
      this.correct += 1;
      this.streak += 1;
      const pts = 15 + (this.streak > 1 ? Math.min(this.streak * 5, 20) : 0);
      this.score += pts;
      this.setFeedback(`Served ${chosen.name}! +${pts}${this.streak > 1 ? ` (${this.streak}x)` : ''}`, true);

      if (entry) this.serveAnim = { mesh: entry.mesh, base: entry.basePos, t: 0 };

      const cust = CUSTOMERS[(this.correct + this.wrong) % CUSTOMERS.length];
      this.custRobeMat.color.setHex(cust.robe);
      this.order = this.pickOrder(this.order.id);
      this.updateHud();
    } else {
      sound.bad();
      this.wrong += 1;
      this.streak = 0;
      this.timeLeft = Math.max(0, this.timeLeft - 3);
      this.setFeedback(`Wrong dish! Needed ${this.order.name} (-3s)`, false);
      this.updateHud();
      if (this.timeLeft <= 0) this.finish('Time is up!');
    }
  }

  createHud() {
    document.getElementById('mg3d-hud')?.remove();
    const el = document.createElement('div');
    el.id = 'mg3d-hud';
    el.className = 'mg3d-hud';
    el.innerHTML = `
      <div class="mg3d-bar">
        <div class="mg3d-title">屋台料理 · 3D Food Stall</div>
        <div class="mg3d-stats">
          <span>Served: <strong id="fd-c">0</strong>/4</span>
          <span>Missed: <strong id="fd-w">0</strong></span>
          <span>Score: <strong id="fd-s">0</strong></span>
          <span>Time: <strong id="fd-t">45s</strong></span>
          <button type="button" id="fd-exit">Exit</button>
        </div>
      </div>
      <div class="food-order-pill" id="fd-order"></div>
      <div class="mg3d-feedback" id="fd-fb"></div>
      <div class="mg3d-hint">Click the 3D dish on the counter (or press 1–6): 1 Takoyaki · 2 Ramen · 3 Taiyaki · 4 Kakigori · 5 Dango · 6 Okonomiyaki</div>
    `;
    document.getElementById('game-shell').appendChild(el);
    el.querySelector('#fd-exit').addEventListener('click', () => this.finish('Left stall'));
    this.updateHud();
  }

  setFeedback(msg, good) {
    const fb = document.getElementById('fd-fb');
    if (!fb) return;
    fb.textContent = msg;
    fb.className = `mg3d-feedback ${good ? 'good' : 'bad'}`;
  }

  updateHud() {
    const c = document.getElementById('fd-c');
    const w = document.getElementById('fd-w');
    const s = document.getElementById('fd-s');
    const t = document.getElementById('fd-t');
    const o = document.getElementById('fd-order');
    if (c) c.textContent = String(this.correct);
    if (w) w.textContent = String(this.wrong);
    if (s) s.textContent = String(this.score);
    if (t) t.textContent = `${Math.max(0, this.timeLeft)}s`;
    if (o) o.innerHTML = `Order: <strong>${this.order.name}</strong> (${this.order.jp}) — Press <kbd>${this.order.key}</kbd> or click plate`;
  }

  update(dt, time) {
    this.customer.position.y = Math.sin(time * 2.5) * 0.05;

    // Hover lift on 3D dishes
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.dishes.map((d) => d.hit), false);
    const hoveredDish = hits.length > 0 ? hits[0].object.userData.dish.id : null;

    for (const d of this.dishes) {
      if (this.serveAnim && this.serveAnim.mesh === d.mesh) continue;
      const targetY = d.dish.id === hoveredDish ? d.basePos.y + 0.16 : d.basePos.y;
      d.mesh.position.y = THREE.MathUtils.lerp(d.mesh.position.y, targetY, dt * 14);
      const targetScale = d.dish.id === hoveredDish ? 1.12 : 1.0;
      d.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), dt * 12);
    }

    if (this.serveAnim) {
      this.serveAnim.t += dt * 4.2;
      const p = Math.sin(Math.min(1, this.serveAnim.t) * Math.PI);
      this.serveAnim.mesh.position.z = this.serveAnim.base.z - p * 0.85;
      this.serveAnim.mesh.position.y = this.serveAnim.base.y + p * 0.35;
      if (this.serveAnim.t >= 1) {
        this.serveAnim.mesh.position.copy(this.serveAnim.base);
        this.serveAnim = null;
      }
    }
  }

  finish(reason) {
    if (this.ended) return;
    this.ended = true;
    window.clearInterval(this.timerId);

    const coinsEarned = this.correct * 6 + (this.correct >= 4 ? 10 : 0);
    if (coinsEarned > 0) addCoins(coinsEarned);
    if (this.score > 0) addScore(this.score);
    if (this.score > state.bests.food) state.bests.food = this.score;

    let unlocked = false;
    if (this.correct >= 4 && !hasCharm('nori')) {
      unlocked = unlockCharm('nori');
      sound.charm();
    }

    this.disposeListeners();
    document.getElementById('mg3d-hud')?.remove();

    this.onExit({
      title: '屋台料理 · Results',
      reason,
      stats: [
        ['Orders Served', this.correct],
        ['Wrong Dishes', this.wrong],
        ['Round Score', `+${this.score}`],
        ['Coins Earned', `+${coinsEarned}`],
      ],
      charmUnlocked: unlocked ? 'Nori Charm (味)' : null,
      hint: !hasCharm('nori') ? 'Serve 4+ correct orders to earn the Nori Charm.' : null,
      replayId: 'food',
    });
  }

  disposeListeners() {
    this.domElement.removeEventListener('mousemove', this._onMove);
    this.domElement.removeEventListener('mousedown', this._onDown);
    window.removeEventListener('keydown', this._onKey);
  }

  dispose() {
    this.ended = true;
    window.clearInterval(this.timerId);
    this.disposeListeners();
    document.getElementById('mg3d-hud')?.remove();
  }
}
