import * as THREE from 'three';
import { PLAYER_CONFIG } from '../config.js';
import { createContactShadowTexture } from '../world/textures.js';

export class Player3D {
  constructor(scene, collisionWorld) {
    this.collisionWorld = collisionWorld;
    this.group = new THREE.Group();
    this.group.position.set(PLAYER_CONFIG.spawnX, 0, PLAYER_CONFIG.spawnZ);

    this.facingYaw = Math.PI; // Face north (-Z) toward the torii gate & shrine
    this.walkPhase = 0;
    this.keys = new Set();

    this.buildCharacterMesh();
    this.buildCosmeticAttachments();
    scene.add(this.group);

    this._onKeyDown = (e) => this.keys.add(e.code);
    this._onKeyUp = (e) => this.keys.delete(e.code);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  buildCharacterMesh() {
    // Low-poly anime-inspired summer yukata character (zero heavy rigs)
    const indigoMat = new THREE.MeshLambertMaterial({ color: 0x2e4a8c });
    const collarMat = new THREE.MeshLambertMaterial({ color: 0xf4f0e8 });
    const obiMat = new THREE.MeshLambertMaterial({ color: 0xd93f3b });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdfc4 });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x231b2b });
    const sandalMat = new THREE.MeshLambertMaterial({ color: 0x704632 });

    // Body container so bobbing/walk stays clean
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    // Legs / sandals
    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.2), sandalMat);
    this.legL.position.set(-0.13, 0.17, 0);
    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.2), sandalMat);
    this.legR.position.set(0.13, 0.17, 0);
    this.bodyGroup.add(this.legL, this.legR);

    // Lower yukata skirt (tapered low-poly cylinder)
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.72, 7), indigoMat);
    skirt.position.y = 0.62;
    this.bodyGroup.add(skirt);

    // White hem accent
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.08, 7), collarMat);
    hem.position.y = 0.32;
    this.bodyGroup.add(hem);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.34), indigoMat);
    torso.position.y = 1.18;
    this.bodyGroup.add(torso);

    // Collar V strip
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.05), collarMat);
    collar.position.set(0, 1.32, 0.16);
    this.bodyGroup.add(collar);

    // Vermilion obi sash + back bow
    const obi = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.38), obiMat);
    obi.position.y = 0.96;
    this.bodyGroup.add(obi);

    const obiBow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.12), obiMat);
    obiBow.position.set(0, 0.98, -0.22);
    this.bodyGroup.add(obiBow);

    // Arms with yukata sleeves
    this.armL = new THREE.Group();
    this.armL.position.set(-0.36, 1.36, 0);
    const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.22), indigoMat);
    sleeveL.position.y = -0.18;
    const handL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), skinMat);
    handL.position.y = -0.44;
    this.armL.add(sleeveL, handL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.36, 1.36, 0);
    const sleeveR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.22), indigoMat);
    sleeveR.position.y = -0.18;
    const handR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), skinMat);
    handR.position.y = -0.44;
    this.armR.add(sleeveR, handR);

    this.bodyGroup.add(this.armL, this.armR);

    // Head
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), skinMat);
    head.position.y = 1.72;
    this.bodyGroup.add(head);

    // Hair cap + cute festival hair ribbon knot
    const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), hairMat);
    hair.position.set(0, 1.79, -0.04);
    hair.scale.set(1.02, 0.9, 1.04);
    this.bodyGroup.add(hair);

    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.12), obiMat);
    ribbon.position.set(0, 1.88, -0.32);
    this.bodyGroup.add(ribbon);

    // Expressive eyes on front (+Z) so facing direction is unmistakable
    const eyeGeo = new THREE.BoxGeometry(0.055, 0.075, 0.04);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x16121c });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.09, 1.71, 0.25);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.09, 1.71, 0.25);
    this.bodyGroup.add(eyeL, eyeR);

    // Soft contact shadow blob (cheaper & cleaner than dynamic shadow maps on M1)
    const shadowMat = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    this.group.add(shadow);

    this.group.rotation.y = this.facingYaw;
  }

  buildCosmeticAttachments() {
    this.cosmetics = {};

    // 1. Kitsune Fox Mask perched on the side of the head
    const foxMask = new THREE.Group();
    const maskFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 0.08),
      new THREE.MeshLambertMaterial({ color: 0xfff8f0 })
    );
    const earGeo = new THREE.ConeGeometry(0.075, 0.16, 4);
    const earMat = new THREE.MeshLambertMaterial({ color: 0xd93f3b });
    const earL = new THREE.Mesh(earGeo, earMat);
    earL.position.set(-0.08, 0.18, 0);
    const earR = earL.clone();
    earR.position.x = 0.08;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.04, 0.09),
      earMat
    );
    stripe.position.set(0, 0.04, 0.01);
    foxMask.add(maskFace, earL, earR, stripe);
    foxMask.position.set(0.22, 1.92, 0.18);
    foxMask.rotation.set(-0.35, 0.45, -0.2);
    foxMask.visible = false;
    this.bodyGroup.add(foxMask);
    this.cosmetics['fox-mask'] = foxMask;

    // 2. Sakura Hairpin glowing gently in the hair
    const pin = new THREE.Group();
    const blossom = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xff9ec7 })
    );
    const goldDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffe07a })
    );
    goldDot.position.z = 0.08;
    pin.add(blossom, goldDot);
    pin.position.set(-0.24, 1.92, 0.08);
    pin.visible = false;
    this.bodyGroup.add(pin);
    this.cosmetics['sakura-pin'] = pin;

    // 3. Festival Uchiwa Fan carried in right hand
    const fan = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.28, 0.04),
      new THREE.MeshLambertMaterial({ color: 0xe6c280 })
    );
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12),
      new THREE.MeshBasicMaterial({ color: 0xe8483c })
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.y = 0.28;
    const fanRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.018, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe08a })
    );
    fanRim.rotation.y = Math.PI / 2;
    fanRim.position.y = 0.28;
    fan.add(handle, disc, fanRim);
    fan.position.set(0.06, -0.42, 0.16);
    fan.rotation.x = Math.PI * 0.4;
    fan.visible = false;
    this.armR.add(fan);
    this.cosmetics['uchiwa-fan'] = fan;

    // 4. Golden Obi Trim shimmering along the sash
    const goldObi = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.075, 0.41),
      new THREE.MeshBasicMaterial({ color: 0xffd86b })
    );
    goldObi.position.y = 0.96;
    goldObi.visible = false;
    this.bodyGroup.add(goldObi);
    this.cosmetics['gold-obi'] = goldObi;

    // 5. Spirit Mini Lantern floating beside shoulder
    const miniLantern = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.1, 0.24, 7),
      new THREE.MeshBasicMaterial({ color: 0xffbe66 })
    );
    const capT = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.04, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x24181a })
    );
    capT.position.y = 0.13;
    const capB = capT.clone();
    capB.position.y = -0.13;
    miniLantern.add(body, capT, capB);
    miniLantern.position.set(-0.62, 1.95, -0.05);
    miniLantern.visible = false;
    this.group.add(miniLantern);
    this.cosmetics['mini-lantern'] = miniLantern;
    this.miniLantern = miniLantern;
  }

  syncCosmetics(equippedIds) {
    if (!this.cosmetics) return;
    const set = new Set(equippedIds || []);
    for (const [id, mesh] of Object.entries(this.cosmetics)) {
      mesh.visible = set.has(id);
    }
  }

  get position() {
    return this.group.position;
  }

  update(dt, cameraYaw) {
    let inputForward = 0;
    let inputRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputRight -= 1;

    const moving = inputForward !== 0 || inputRight !== 0;

    if (moving) {
      // Camera-relative horizontal basis vectors
      const fwdX = -Math.sin(cameraYaw);
      const fwdZ = -Math.cos(cameraYaw);
      const rightX = Math.cos(cameraYaw);
      const rightZ = -Math.sin(cameraYaw);

      let moveX = fwdX * inputForward + rightX * inputRight;
      let moveZ = fwdZ * inputForward + rightZ * inputRight;
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;

      const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const speed = sprinting ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed;

      this.group.position.x += moveX * speed * dt;
      this.group.position.z += moveZ * speed * dt;

      // Resolve wall & obstacle collisions cleanly
      this.collisionWorld.resolve(this.group.position, PLAYER_CONFIG.radius);

      // Smoothly rotate character to face travel direction (+Z is character front)
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, PLAYER_CONFIG.turnSpeed * dt);
      this.group.rotation.y = this.facingYaw;

      // Crisp stylized walk cycle
      this.walkPhase += dt * (sprinting ? 13 : 9.5);
      const swing = Math.sin(this.walkPhase) * 0.42;
      this.armL.rotation.x = swing;
      this.armR.rotation.x = -swing;
      this.legL.rotation.x = -swing * 0.8;
      this.legR.rotation.x = swing * 0.8;
      this.bodyGroup.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.06;
    } else {
      // Relaxed idle pose
      this.armL.rotation.x *= 0.82;
      this.armR.rotation.x *= 0.82;
      this.legL.rotation.x *= 0.82;
      this.legR.rotation.x *= 0.82;
      this.bodyGroup.position.y *= 0.82;
    }

    if (this.miniLantern?.visible) {
      this._lanPhase = (this._lanPhase || 0) + dt * 2.6;
      this.miniLantern.position.y = 1.92 + Math.sin(this._lanPhase) * 0.12;
      this.miniLantern.rotation.y += dt * 0.9;
    }
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }
}
