import * as THREE from 'three';
import { PALETTE, HIDDEN_COLLECTIBLES, WORLD_BOUNDS } from '../config.js';
import {
  createGlowTexture,
  createGrassTexture,
  createShojiTexture,
  createStoneStreetTexture,
} from './textures.js';
import {
  addWishStripToTree,
  createCoinMesh,
  createFoodBooth,
  createGoldfishBooth,
  createHiddenCollectibleMesh,
  createShopBooth,
  createShootingBooth,
  createWishTree3D,
} from './props3d.js';
import { Npc3D } from '../entities/Npc3D.js';
import { getQuestForNpc, state } from '../core/gameState.js';

export function buildFestivalWorld(scene, collisions) {
  const glowTex = createGlowTexture();
  const redGlowTex = createGlowTexture('rgba(255, 118, 86, 0.65)', 'rgba(220, 48, 40, 0.2)');
  const shojiTex = createShojiTexture();
  const grassTex = createGrassTexture();
  const stoneTex = createStoneStreetTexture();

  scene.background = new THREE.Color(PALETTE.skyTop);
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0085);

  // Brighter, richer bluish-green moonlight + warm lantern bounce (still only 3 lightweight lights for M1!)
  scene.add(new THREE.HemisphereLight(0x8be0dc, 0x6b4f3d, 1.55));
  const moon = new THREE.DirectionalLight(0xcff5ff, 1.25);
  moon.position.set(26, 34, 16);
  scene.add(moon);

  const plazaLight = new THREE.PointLight(0xffbd75, 32, 62, 1.3);
  plazaLight.position.set(0, 7.2, -12);
  scene.add(plazaLight);

  buildSkyDome(scene);
  const stars = buildStars(scene);
  buildGroundAndMultiStreets(scene, grassTex, stoneTex);
  const sea = buildOceanBayAndPier(scene, collisions, redGlowTex, glowTex);
  buildToriiGate(scene, collisions, 0, 5.5, 0, redGlowTex);
  buildFestivalBuildings(scene, collisions, shojiTex, glowTex);
  buildGrandShrine(scene, collisions, shojiTex, glowTex);
  const lanterns = buildInstancedLanterns(scene, collisions, glowTex, redGlowTex);
  const trees = buildTrees(scene, collisions);
  const petals = buildInstancedPetals(scene);
  const fireflies = buildFireflies(scene);
  const plazaDecor = buildPlazaDecor(scene, collisions);
  const interactables = buildInteractiveBooths(scene, collisions, glowTex);
  const coins = buildFestivalCoins(scene);
  const hidden = buildHiddenCollectibles(scene);
  const npcs = buildNpcs(scene);

  npcs.forEach((npc) => {
    interactables.push({
      id: 'npc',
      npc,
      x: npc.position.x,
      z: npc.position.z,
      radius: 2.8,
      prompt: `Press <kbd>E</kbd> — Talk to ${npc.name}`,
    });
  });

  return {
    interactables,
    coins,
    hidden,
    npcs,
    wishTree: interactables.wishTree,
    addWishVisual(colorHex, index) {
      addWishStripToTree(interactables.wishTree, colorHex, index);
    },
    update(time, dt) {
      const shimmer = 0.68 + Math.sin(time * 2.2) * 0.08 + Math.sin(time * 6.3) * 0.03;
      lanterns.haloMat.opacity = shimmer;
      lanterns.update(time);
      plazaLight.intensity = 31 + Math.sin(time * 3.4) * 2.2;
      stars.update(time);
      sea.update(time);
      fireflies.update(time);
      plazaDecor.update(time);

      // Gently sway noren curtains on festival booths
      for (const n of interactables.norens || []) {
        n.rotation.x = Math.sin(time * 2.1 + n.userData.phase) * 0.085;
      }
      void trees;

      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        if (!c.mesh.visible) continue;
        c.mesh.rotation.y += dt * 2.6;
        c.mesh.position.y = 0.95 + Math.sin(time * 2.8 + c.phase) * 0.14;
      }

      for (let i = 0; i < hidden.length; i++) {
        const h = hidden[i];
        if (!h.mesh.visible) continue;
        h.mesh.rotation.y += dt * 1.6;
        h.mesh.position.y = 0.92 + Math.sin(time * 2.2 + i) * 0.14;
      }

      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i];
        const qDef = getQuestForNpc(npc.name);
        npc.setQuestStatus(qDef ? state.quests[qDef.id]?.status : null);
        npc.update(dt);
      }

      for (let i = 0; i < interactables.length; i++) {
        const s = interactables[i];
        if (s.npc) {
          s.x = s.npc.position.x;
          s.z = s.npc.position.z;
        }
      }

      petals.update(time, dt);
    },
  };
}

function buildSkyDome(scene) {
  // Single lightweight CanvasTexture gradient sphere for a glowing bluish-green summer night sky
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#0a2033');   // deep zenith navy-teal
  grad.addColorStop(0.32, '#12394a');  // rich bluish-green night
  grad.addColorStop(0.5, '#256673');   // luminous teal horizon glow
  grad.addColorStop(0.62, '#1c4d5b');  // soft sea-mist band
  grad.addColorStop(1.0, '#102a38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(142, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(dome);
}

function buildStars(scene) {
  // Two lightweight twinkling star layers spread across the entire 360° upper sky dome
  const makeLayer = (count, size, color, minElev, opacity) => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 92 + Math.random() * 34;
      const theta = Math.random() * Math.PI * 2;
      const phi = minElev + Math.random() * (Math.PI * 0.48 - minElev);
      positions[i * 3] = r * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) + 4;
      positions[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta) - 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity, fog: false, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    return mat;
  };

  const smallMat = makeLayer(380, 0.72, 0xe8fbff, 0.08, 0.88);
  const brightMat = makeLayer(70, 1.35, 0xfff5d4, 0.14, 0.95);

  return {
    update(time) {
      smallMat.opacity = 0.78 + Math.sin(time * 1.3) * 0.12;
      brightMat.opacity = 0.82 + Math.sin(time * 2.1 + 1.2) * 0.16;
    },
  };
}

function buildGroundAndMultiStreets(scene, grassTex, stoneTex) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 120),
    new THREE.MeshLambertMaterial({ map: grassTex })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-12, 0, -16);
  scene.add(ground);

  // Shared stone material — seamless world-space UVs eliminate stretched seams & zero overlap kills z-fighting!
  const tileWorldSize = 4.2;
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.repeat.set(1, 1);
  const streetMat = new THREE.MeshLambertMaterial({ map: stoneTex });

  // Mathematically disjoint (non-overlapping) street rectangles covering the entire village cleanly
  const streets = [
    // 1. Central Lantern Plaza hub (x: -9..9, z: -18..-6)
    { x: 0, z: -12.0, w: 18.0, d: 12.0 },
    // 2. Main Ave South: Entrance -> Plaza south edge (x: -5.25..5.25, z: -6..23)
    { x: 0, z: 8.5, w: 10.5, d: 29.0 },
    // 3. Main Ave Mid: Plaza north edge -> North Loop south edge (x: -5.25..5.25, z: -25.9..-18)
    { x: 0, z: -21.95, w: 10.5, d: 7.9 },
    // 4. Main Ave North: North Loop north edge -> Grand Shrine (x: -5.25..5.25, z: -42..-33.1)
    { x: 0, z: -37.55, w: 10.5, d: 8.9 },
    // 5. West Game Street: Plaza west edge -> West Alley edge (x: -24.2..-9, z: -16.1..-7.9)
    { x: -16.6, z: -12.0, w: 15.2, d: 8.2 },
    // 6. East Yatai Street: Plaza east edge -> Seaside boardwalk west edge (x: 9..20.2, z: -16.1..-7.9)
    { x: 14.6, z: -12.0, w: 11.2, d: 8.2 },
    // 7. North Cross-Loop Alley: West Connector -> Boardwalk west edge (x: -17.8..20.2, z: -33.1..-25.9)
    { x: 1.2, z: -29.5, w: 38.0, d: 7.2 },
    // 8. West Connector Alley: West Street north edge -> North Loop north edge (x: -24.2..-17.8, z: -33.1..-16.1)
    { x: -21.0, z: -24.6, w: 6.4, d: 17.0 },
  ];

  for (const s of streets) {
    const geo = new THREE.PlaneGeometry(s.w, s.d);
    // Project UVs in world space so stone pavers line up seamlessly across every intersection
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      const wx = pos.getX(i) + s.x;
      const wz = -pos.getY(i) + s.z;
      uv.setXY(i, wx / tileWorldSize, -wz / tileWorldSize);
    }
    uv.needsUpdate = true;

    const mesh = new THREE.Mesh(geo, streetMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(s.x, 0.02, s.z);
    scene.add(mesh);
  }

  const fence = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 1.1, 78),
    new THREE.MeshLambertMaterial({ color: PALETTE.woodDark })
  );
  fence.position.set(WORLD_BOUNDS.minX - 0.5, 0.55, -16);
  scene.add(fence);
}

function buildOceanBayAndPier(scene, collisions, redGlowTex, glowTex) {
  // Gently animated low-poly ocean surface (18x22 grid = silky smooth 60 FPS on M1!)
  const seaGeo = new THREE.PlaneGeometry(110, 150, 16, 20);
  const seaBasePos = new Float32Array(seaGeo.attributes.position.array);
  const seaMesh = new THREE.Mesh(
    seaGeo,
    new THREE.MeshLambertMaterial({
      color: 0x184766,
      emissive: 0x103147,
      emissiveIntensity: 0.85,
      flatShading: true,
    })
  );
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.set(81, -0.45, -16);
  scene.add(seaMesh);

  const moonGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 90),
    new THREE.MeshBasicMaterial({
      color: 0x6ea6ff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  moonGlow.rotation.x = -Math.PI / 2;
  moonGlow.position.set(46, -0.42, -16);
  scene.add(moonGlow);

  const moonOrb = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3d4 })
  );
  moonOrb.position.set(86, 28, -28);
  scene.add(moonOrb);

  const islandMat = new THREE.MeshBasicMaterial({ color: 0x0c142a });
  const hillA = new THREE.Mesh(new THREE.ConeGeometry(16, 11, 5), islandMat);
  hillA.position.set(78, 3.5, -42);
  hillA.scale.set(1.4, 1, 0.8);
  const hillB = new THREE.Mesh(new THREE.ConeGeometry(12, 8.5, 5), islandMat);
  hillB.position.set(82, 2.5, 16);
  hillB.scale.set(1.3, 1, 0.9);
  scene.add(hillA, hillB);

  const woodMat = new THREE.MeshLambertMaterial({ color: 0x5c3c29 });
  const railMat = new THREE.MeshLambertMaterial({ color: 0x3b261f });
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.25, 54), woodMat);
  boardwalk.position.set(23.2, -0.05, -14);
  const seawall = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.0, 56),
    new THREE.MeshLambertMaterial({ color: 0x3d4054 })
  );
  seawall.position.set(26.1, -0.3, -14);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.32, 10.6), woodMat);
  pier.position.set(30.4, 0.0, -12.0);
  scene.add(boardwalk, seawall, pier);

  const pileGeo = new THREE.CylinderGeometry(0.28, 0.32, 2.4, 6);
  for (const [px, pz] of [[28.5, -16.8], [34.2, -16.8], [28.5, -7.2], [34.2, -7.2]]) {
    const pile = new THREE.Mesh(pileGeo, railMat);
    pile.position.set(px, -0.6, pz);
    scene.add(pile);
  }

  const railNorth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 25), railMat);
  railNorth.position.set(26.0, 0.48, -29.8);
  const railSouth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 22), railMat);
  railSouth.position.set(26.0, 0.48, 4.2);
  const pRailN = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.9, 0.25), railMat);
  pRailN.position.set(30.4, 0.55, -17.2);
  const pRailS = pRailN.clone();
  pRailS.position.z = -6.8;
  const pRailE = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 10.6), railMat);
  pRailE.position.set(34.7, 0.55, -12.0);
  scene.add(railNorth, railSouth, pRailN, pRailS, pRailE);

  collisions.addBox(26.2, -31.5, 0.8, 29.0, 'coast-rail-n');
  collisions.addBox(26.2, 6.0, 0.8, 25.0, 'coast-rail-s');
  collisions.addBox(30.4, -17.4, 9.2, 0.6, 'pier-rail-n');
  collisions.addBox(30.4, -6.6, 9.2, 0.6, 'pier-rail-s');
  collisions.addBox(34.8, -12.0, 0.6, 11.2, 'pier-rail-e');

  // Red Seaside Torii Gate framing the Fireworks Pier entrance!
  buildToriiGate(scene, collisions, 26.2, -12.0, Math.PI / 2, redGlowTex);

  const rippleMat = new THREE.MeshBasicMaterial({ color: 0x6ea8e6, transparent: true, opacity: 0.22 });
  const ripples = [];
  for (let i = 0; i < 8; i++) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(4.5 + (i % 3) * 2.5, 0.35), rippleMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(34 + (i % 4) * 9, -0.38, -28 + i * 7.2);
    scene.add(r);
    ripples.push({ mesh: r, phase: i * 1.1, baseX: r.position.x });
  }

  const pierGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 8.5),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 })
  );
  pierGlow.rotation.x = -Math.PI / 2;
  pierGlow.position.set(31.0, 0.2, -12.0);
  scene.add(pierGlow);

  return {
    update(time) {
      moonGlow.material.opacity = 0.13 + Math.sin(time * 1.4) * 0.04;
      const posAttr = seaGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = seaBasePos[i * 3];
        const by = seaBasePos[i * 3 + 1];
        const wave = Math.sin(bx * 0.14 + time * 1.35) * 0.18 + Math.cos(by * 0.12 + time * 0.95) * 0.14;
        posAttr.setZ(i, wave);
      }
      posAttr.needsUpdate = true;

      for (const r of ripples) {
        r.mesh.position.x = r.baseX + Math.sin(time * 0.9 + r.phase) * 1.4;
      }
    },
  };
}

function buildToriiGate(scene, collisions, x, z, rotY, redGlowTex) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const redMat = new THREE.MeshLambertMaterial({ color: PALETTE.toriiRed });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e1922 });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xf4c96b });

  for (const sx of [-3.3, 3.3]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.54, 0.7, 8), darkMat);
    base.position.set(sx, 0.35, 0);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.8, 8), redMat);
    pillar.position.set(sx, 3.2, 0);
    g.add(base, pillar);

    const wx = x + sx * Math.cos(rotY);
    const wz = z - sx * Math.sin(rotY);
    collisions.addCircleAsBox(wx, wz, 0.52, 'torii-pillar');
  }

  const nuki = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.42, 0.36), redMat);
  nuki.position.set(0, 4.95, 0);
  const shimaki = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.48, 0.65), redMat);
  shimaki.position.set(0, 6.05, 0);
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.34, 0.92), darkMat);
  kasagi.position.set(0, 6.42, 0);
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.16), darkMat);
  plaque.position.set(0, 5.5, 0.12);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.18), goldMat);
  trim.position.set(0, 5.5, 0.13);
  g.add(nuki, shimaki, kasagi, plaque, trim);

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 5),
    new THREE.MeshBasicMaterial({ map: redGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.44 })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.05;
  g.add(glow);

  scene.add(g);
}

function createJapaneseBuilding({ width, depth, height, roofColor, awningColor, shojiTex, glowTex }) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshLambertMaterial({ color: PALETTE.plaster });
  const woodMat = new THREE.MeshLambertMaterial({ color: PALETTE.woodDark });
  const roofMat = new THREE.MeshLambertMaterial({ color: roofColor });
  const awningMat = new THREE.MeshLambertMaterial({ color: awningColor });
  const shojiMat = new THREE.MeshBasicMaterial({ map: shojiTex });

  const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.38, depth + 0.3), woodMat);
  base.position.y = 0.19;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = 0.38 + height / 2;
  g.add(base, body);

  const postGeo = new THREE.BoxGeometry(0.32, height + 0.1, 0.32);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(sx * (width / 2 - 0.05), 0.38 + height / 2, sz * (depth / 2 - 0.05));
      g.add(post);
    }
  }

  const winGeo = new THREE.PlaneGeometry(width * 0.34, height * 0.56);
  const winL = new THREE.Mesh(winGeo, shojiMat);
  winL.position.set(-width * 0.23, 0.38 + height * 0.48, depth / 2 + 0.03);
  const winR = winL.clone();
  winR.position.x = width * 0.23;
  g.add(winL, winR);

  // Flared curved Japanese kawara roof with upturned eaves & golden end caps
  const roofGroup = new THREE.Group();
  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.8, height * 0.68, 4), roofMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set((width / Math.max(width, depth)) * 1.18, 1, (depth / Math.max(width, depth)) * 1.18);
  mainRoof.position.y = 0.38 + height + height * 0.36;

  // Lower flared eave skirt giving that unmistakable curved anime roof silhouette
  const eaveSkirt = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.5, 0.18, depth + 1.5),
    roofMat
  );
  eaveSkirt.position.y = 0.38 + height + 0.05;

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.28, 0.36), woodMat);
  ridge.position.y = 0.38 + height + height * 0.66;

  const finMat = new THREE.MeshBasicMaterial({ color: 0xe8bd66 });
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.38), finMat);
    fin.position.set(sx * width * 0.46, 0.38 + height + height * 0.72, 0);
    roofGroup.add(fin);
  }
  roofGroup.add(mainRoof, eaveSkirt, ridge);
  g.add(roofGroup);

  // Soft grounded AO contact shadow beneath building
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 1.8, depth + 1.8),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.38, depthWrite: false })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.03;
  g.add(ao);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.22, 1.8), awningMat);
  awning.position.set(0, 2.75, depth / 2 + 0.75);
  awning.rotation.x = 0.24;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.1, 4.2),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.32 })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.05, depth / 2 + 1.8);
  g.add(awning, glow);

  return g;
}

function buildFestivalBuildings(scene, collisions, shojiTex, glowTex) {
  const defs = [
    { name: 'West Machiya Inn', x: -11.5, z: 5.2, rotY: Math.PI / 2, width: 8.8, depth: 6.0, height: 4.1, roofColor: PALETTE.roofBlue, awningColor: 0xcf342d },
    { name: 'East Yatai Pavilion', x: 11.5, z: 3.4, rotY: -Math.PI / 2, width: 9.0, depth: 6.0, height: 3.9, roofColor: PALETTE.roofCrimson, awningColor: 0xe38b34 },
    { name: 'North-West Tea House', x: -13.0, z: -38.5, rotY: 0, width: 9.2, depth: 6.0, height: 4.3, roofColor: PALETTE.roofCharcoal, awningColor: 0x385e96 },
    { name: 'North-East Coastal House', x: 13.8, z: -38.5, rotY: 0, width: 9.2, depth: 6.0, height: 4.0, roofColor: PALETTE.roofBlue, awningColor: 0x9c3d47 },
  ];

  for (const d of defs) {
    const b = createJapaneseBuilding({ ...d, shojiTex, glowTex });
    b.position.set(d.x, 0, d.z);
    b.rotation.y = d.rotY;
    scene.add(b);
    const colW = Math.abs(Math.sin(d.rotY)) > 0.5 ? d.depth + 0.4 : d.width + 0.4;
    const colD = Math.abs(Math.sin(d.rotY)) > 0.5 ? d.width + 0.4 : d.depth + 0.4;
    collisions.addBox(d.x, d.z, colW, colD, d.name);
  }
}

function buildGrandShrine(scene, collisions, shojiTex, glowTex) {
  const sx = 0;
  const sz = -44;
  const g = new THREE.Group();
  g.position.set(sx, 0, sz);

  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x4c4f66 });
  const woodMat = new THREE.MeshLambertMaterial({ color: PALETTE.woodDark });
  const redMat = new THREE.MeshLambertMaterial({ color: PALETTE.toriiRed });
  const roofMat = new THREE.MeshLambertMaterial({ color: PALETTE.roofBlue });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd470 });
  const shojiMat = new THREE.MeshBasicMaterial({ map: shojiTex });

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 12), stoneMat);
  terrace.position.y = 0.7;
  g.add(terrace);

  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 0.9), woodMat);
    step.position.set(0, 0.175 + i * 0.35, 6.2 + (3 - i) * 0.7);
    g.add(step);
  }

  const hall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 5.2, 7.6), woodMat);
  hall.position.set(0, 4.0, -0.8);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.8), shojiMat);
  door.position.set(0, 3.4, 3.04);
  g.add(hall, door);

  for (const px of [-5.2, -2.9, 2.9, 5.2]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 5.3, 7), redMat);
    p.position.set(px, 4.0, 3.1);
    g.add(p);
  }

  const bell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), goldMat);
  bell.position.set(0, 5.3, 3.6);
  g.add(bell);

  const lGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.62, 6);
  const lMat = new THREE.MeshBasicMaterial({ color: 0xffe07a });
  for (const lx of [-3.9, -1.7, 1.7, 3.9]) {
    const lan = new THREE.Mesh(lGeo, lMat);
    lan.position.set(lx, 5.65, 4.05);
    g.add(lan);
  }

  // Curved sweeping Grand Shrine blue-tiled kawara roof with flared eave skirt
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(11.8, 3.6, 4), roofMat);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.scale.set(1.24, 1, 0.88);
  lowerRoof.position.set(0, 8.2, -0.6);
  const shrineEave = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.28, 10.6), roofMat);
  shrineEave.position.set(0, 6.72, -0.4);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.6, 0.9), new THREE.MeshLambertMaterial({ color: 0x111733 }));
  ridge.position.set(0, 9.88, -0.6);
  g.add(lowerRoof, shrineEave, ridge);

  for (const fx of [-5.6, 0, 5.6]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.8, 0.9), goldMat);
    fin.position.set(fx, 10.1, -0.6);
    g.add(fin);
  }

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42 })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.05, 8.5);
  g.add(glow);

  scene.add(g);
  collisions.addBox(sx, sz - 0.3, 16.4, 12.6, 'grand-shrine');
  collisions.addBox(sx, sz + 7.2, 5.8, 2.8, 'shrine-stairs');
}

function buildInstancedLanterns(scene, collisions, glowTex, redGlowTex) {
  const spans = [
    { x1: -6, z1: -1.5, x2: 6, z2: -1.5, count: 6 },
    { x1: -6, z1: -22, x2: 6, z2: -22, count: 6 },
    { x1: -12, z1: -17, x2: -12, z2: -7, count: 5 },
    { x1: 12, z1: -17, x2: 12, z2: -7, count: 5 },
    { x1: 22.8, z1: -26, x2: 22.8, z2: -16, count: 5 },
  ];
  const totalHanging = spans.reduce((s, r) => s + r.count, 0);

  const lanternGeo = new THREE.CylinderGeometry(0.22, 0.2, 0.56, 7);
  const lanternMat = new THREE.MeshBasicMaterial({ color: PALETTE.lanternRed });
  const lanterns = new THREE.InstancedMesh(lanternGeo, lanternMat, totalHanging);

  const haloGeo = new THREE.PlaneGeometry(1.7, 1.7);
  const haloMat = new THREE.MeshBasicMaterial({
    map: redGlowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  const halos = new THREE.InstancedMesh(haloGeo, haloMat, totalHanging);

  const postGeo = new THREE.CylinderGeometry(0.14, 0.17, 6.4, 6);
  const postMat = new THREE.MeshLambertMaterial({ color: PALETTE.woodDark });
  const posts = new THREE.InstancedMesh(postGeo, postMat, spans.length * 2);

  const cableMat = new THREE.LineBasicMaterial({ color: 0x201824 });
  const dummy = new THREE.Object3D();
  let lIdx = 0;
  let pIdx = 0;

  const lanternMeta = [];
  for (const sp of spans) {
    for (const [px, pz] of [[sp.x1, sp.z1], [sp.x2, sp.z2]]) {
      dummy.position.set(px, 3.2, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      posts.setMatrixAt(pIdx++, dummy.matrix);
      collisions.addCircleAsBox(px, pz, 0.32, 'lantern-post');
    }

    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push(
        new THREE.Vector3(
          THREE.MathUtils.lerp(sp.x1, sp.x2, t),
          6.2 - Math.sin(t * Math.PI) * 0.48,
          THREE.MathUtils.lerp(sp.z1, sp.z2, t)
        )
      );
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cableMat));

    for (let i = 0; i < sp.count; i++) {
      const t = (i + 0.5) / sp.count;
      const lx = THREE.MathUtils.lerp(sp.x1, sp.x2, t);
      const lz = THREE.MathUtils.lerp(sp.z1, sp.z2, t);
      const ly = 6.2 - Math.sin(t * Math.PI) * 0.48 - 0.36;
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      lanterns.setMatrixAt(lIdx, dummy.matrix);
      halos.setMatrixAt(lIdx, dummy.matrix);
      lanternMeta.push({ x: lx, y: ly, z: lz, phase: lIdx * 0.65 });
      lIdx += 1;
    }
  }
  scene.add(lanterns, halos, posts);

  const stoneSpots = [
    [-4.6, 11.5], [4.6, 11.5],
    [-4.6, -34.0], [4.6, -34.0],
    [-22.0, -7.2], [-22.0, -16.8],
    [21.4, -5.0], [21.4, -18.5],
    [33.6, -16.2], [33.6, -7.8],
  ];

  const baseGeo = new THREE.BoxGeometry(0.9, 1.4, 0.9);
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x62667a });
  const roofGeo = new THREE.ConeGeometry(0.85, 0.55, 4);
  const fireGeo = new THREE.BoxGeometry(0.46, 0.42, 0.46);
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xffe08c });
  const groundGlowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.45,
  });

  const sBases = new THREE.InstancedMesh(baseGeo, stoneMat, stoneSpots.length);
  const sRoofs = new THREE.InstancedMesh(roofGeo, stoneMat, stoneSpots.length);
  const sFires = new THREE.InstancedMesh(fireGeo, fireMat, stoneSpots.length);
  const sPools = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.2, 4.2), groundGlowMat, stoneSpots.length);

  stoneSpots.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 0.7, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    sBases.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sx, 2.0, sz);
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.updateMatrix();
    sRoofs.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sx, 1.56, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    sFires.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sx, 0.04, sz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    sPools.setMatrixAt(i, dummy.matrix);

    collisions.addCircleAsBox(sx, sz, 0.56, 'stone-lantern');
  });
  scene.add(sBases, sRoofs, sFires, sPools);

  const swayDummy = new THREE.Object3D();
  return {
    lanterns,
    halos,
    haloMat,
    update(time) {
      for (let i = 0; i < lanternMeta.length; i++) {
        const m = lanternMeta[i];
        swayDummy.position.set(m.x, m.y, m.z);
        swayDummy.rotation.set(0, 0, Math.sin(time * 1.9 + m.phase) * 0.085);
        swayDummy.updateMatrix();
        lanterns.setMatrixAt(i, swayDummy.matrix);
      }
      lanterns.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildTrees(scene, collisions) {
  const sakuraPositions = [
    [-7.8, 12.5], [7.8, 11.2],
    [-19.5, 2.5], [-10.5, -23.5],
    [10.8, -23.5], [18.5, 5.5],
    [-22.0, -37.5], [22.0, -36.5],
  ];
  const pinePositions = [
    [-23, 12], [-25, -4], [-25, -24],
    [18, 13], [-8, -48], [8, -48],
    [17, -45], [-21, -45],
  ];

  const dummy = new THREE.Object3D();
  const sTrunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6);
  const sTrunkMat = new THREE.MeshLambertMaterial({ color: 0x3b2429 });
  const sCanopyGeo = new THREE.IcosahedronGeometry(2.3, 1);
  const sCanopyMat = new THREE.MeshLambertMaterial({ color: PALETTE.sakuraPink });

  const sTrunks = new THREE.InstancedMesh(sTrunkGeo, sTrunkMat, sakuraPositions.length);
  const sCanopies = new THREE.InstancedMesh(sCanopyGeo, sCanopyMat, sakuraPositions.length * 3);
  const sUnderMat = new THREE.MeshLambertMaterial({ color: PALETTE.sakuraDeep });
  const sUnder = new THREE.InstancedMesh(sCanopyGeo, sUnderMat, sakuraPositions.length);

  sakuraPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 1.6, z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.updateMatrix();
    sTrunks.setMatrixAt(i, dummy.matrix);

    // Main top blossom puff + two flanking clusters for lush layered anime silhouettes
    const puffs = [
      [0, 4.35, 0, 1.15, 0.78, 1.08],
      [-1.05, 3.7, 0.65, 0.76, 0.56, 0.76],
      [1.02, 3.85, -0.58, 0.72, 0.54, 0.74],
    ];
    puffs.forEach(([ox, oy, oz, sx, sy, sz], k) => {
      dummy.position.set(x + ox, oy, z + oz);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0, i * 0.7 + k, 0);
      dummy.updateMatrix();
      sCanopies.setMatrixAt(i * 3 + k, dummy.matrix);
    });

    // Deeper rose underside blossom puff
    dummy.position.set(x, 3.38, z);
    dummy.scale.set(1.08, 0.42, 1.05);
    dummy.updateMatrix();
    sUnder.setMatrixAt(i, dummy.matrix);

    collisions.addCircleAsBox(x, z, 0.65, 'sakura-tree');
  });

  const pTrunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.2, 5);
  const pConeGeo = new THREE.ConeGeometry(2.3, 5.8, 6);
  const pConeMat = new THREE.MeshLambertMaterial({ color: PALETTE.pineGreen });

  const pTrunks = new THREE.InstancedMesh(pTrunkGeo, sTrunkMat, pinePositions.length);
  const pCones = new THREE.InstancedMesh(pConeGeo, pConeMat, pinePositions.length * 2);

  pinePositions.forEach(([x, z], i) => {
    const sc = 0.85 + (i % 3) * 0.16;
    dummy.position.set(x, 1.1 * sc, z);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(i, dummy.matrix);

    // Lower & upper conifer tiers for richer low-poly pine silhouette
    dummy.position.set(x, 3.6 * sc, z);
    dummy.scale.set(sc * 1.08, sc * 0.72, sc * 1.08);
    dummy.updateMatrix();
    pCones.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(x, 5.5 * sc, z);
    dummy.scale.set(sc * 0.76, sc * 0.7, sc * 0.76);
    dummy.updateMatrix();
    pCones.setMatrixAt(i * 2 + 1, dummy.matrix);

    collisions.addCircleAsBox(x, z, 0.75 * sc, 'pine-tree');
  });

  scene.add(sTrunks, sCanopies, sUnder, pTrunks, pCones);
}

function buildInstancedPetals(scene) {
  const count = 52;
  const geo = new THREE.PlaneGeometry(0.18, 0.1);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffcce2,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.82,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const data = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    data.push({
      x: -24 + Math.random() * 52,
      y: 0.6 + Math.random() * 9.5,
      z: -42 + Math.random() * 58,
      speedY: 0.45 + Math.random() * 0.45,
      driftX: -0.35 - Math.random() * 0.25,
      phase: Math.random() * Math.PI * 2,
    });
  }
  scene.add(mesh);

  return {
    update(time, dt) {
      for (let i = 0; i < count; i++) {
        const p = data[i];
        p.y -= p.speedY * dt;
        p.x += (p.driftX + Math.sin(time + p.phase) * 0.22) * dt;
        if (p.y < 0.2) {
          p.y = 8.5 + Math.random() * 2.5;
          p.x = -24 + Math.random() * 52;
        }
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(time * 1.4 + p.phase, time * 1.1 + p.phase, p.phase);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildFireflies(scene) {
  // Single draw call of warm golden summer fireflies near Wish Tree, Shrine & Sakura groves
  const count = 44;
  const positions = new Float32Array(count * 3);
  const meta = [];
  const zones = [
    [22.0, -24.5, 4.5], // Seaside Wish Tree
    [0, -36.5, 8.5],    // Grand Shrine approach
    [-12, -21.0, 6.0],  // West sakura grove
    [12, -20.5, 6.0],   // East yatai grove
  ];
  for (let i = 0; i < count; i++) {
    const [zx, zz, spread] = zones[i % zones.length];
    const x = zx + (Math.random() - 0.5) * spread * 2;
    const y = 1.1 + Math.random() * 3.4;
    const z = zz + (Math.random() - 0.5) * spread * 2;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    meta.push({ bx: x, by: y, bz: z, phase: Math.random() * Math.PI * 2, speed: 0.7 + Math.random() * 0.9 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffe885,
    size: 0.34,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new THREE.Points(geo, mat));

  return {
    update(time) {
      const attr = geo.attributes.position;
      for (let i = 0; i < count; i++) {
        const m = meta[i];
        attr.setXYZ(
          i,
          m.bx + Math.sin(time * m.speed + m.phase) * 0.75,
          m.by + Math.cos(time * m.speed * 0.8 + m.phase) * 0.45,
          m.bz + Math.sin(time * m.speed * 0.65 + m.phase * 1.3) * 0.75
        );
      }
      attr.needsUpdate = true;
      mat.opacity = 0.68 + Math.sin(time * 2.8) * 0.2;
    },
  };
}

function buildPlazaDecor(scene, collisions) {
  // Swaying vertical Japanese festival nobori banners framing Central Plaza corners
  const bannerMeta = [];
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x3b261f });
  const bannerSpots = [
    [-7.6, -7.2, 0xcf342d],
    [7.6, -7.2, 0x2f74c9],
    [-7.6, -16.8, 0xe07b34],
    [7.6, -16.8, 0xcf342d],
  ];
  bannerSpots.forEach(([x, z, col], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), poleMat);
    pole.position.set(x, 1.9, z);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.06), poleMat);
    arm.position.set(x + 0.36, 3.65, z);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 2.05, 0.04),
      new THREE.MeshBasicMaterial({ color: col })
    );
    cloth.position.set(x + 0.38, 2.6, z);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.22, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xffd875 })
    );
    trim.position.set(x + 0.38, 1.7, z);
    scene.add(pole, arm, cloth, trim);
    bannerMeta.push({ cloth, trim, phase: i * 1.1 });
  });

  // Compact ceremonial Taiko Drum Stand beside the Grand Shrine steps (zero sightline block!)
  const drumGroup = new THREE.Group();
  drumGroup.position.set(-5.8, 0, -34.8);
  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.72, 1.1),
    new THREE.MeshLambertMaterial({ color: 0x4b2f23 })
  );
  stand.position.y = 0.36;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.85, 14),
    new THREE.MeshLambertMaterial({ color: 0xa63028 })
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.y = 1.18;
  const skinMat = new THREE.MeshBasicMaterial({ color: 0xf5e2be });
  for (const sz of [-0.43, 0.43]) {
    const head = new THREE.Mesh(new THREE.CircleGeometry(0.54, 14), skinMat);
    head.position.set(0, 1.18, sz);
    if (sz < 0) head.rotation.y = Math.PI;
    drumGroup.add(head);
  }
  drumGroup.add(stand, barrel);
  scene.add(drumGroup);
  collisions.addCircleAsBox(-5.8, -34.8, 0.85, 'taiko-drum');

  return {
    update(time) {
      for (const b of bannerMeta) {
        const sway = Math.sin(time * 2.4 + b.phase) * 0.06;
        b.cloth.rotation.z = sway;
        b.trim.rotation.z = sway;
      }
    },
  };
}

function buildInteractiveBooths(scene, collisions, glowTex) {
  const spots = [];
  const norens = [];
  const trackNoren = (booth, phase) => {
    if (booth?.userData?.noren) {
      booth.userData.noren.userData.phase = phase;
      norens.push(booth.userData.noren);
    }
  };

  // 1. Goldfish Catching Stall (West Game Street, north side)
  const gf = createGoldfishBooth();
  gf.position.set(-14.0, 0, -18.5);
  gf.rotation.y = 0;
  scene.add(gf);
  trackNoren(gf, 0.2);
  collisions.addBox(-14.0, -18.5, 4.7, 3.2, 'goldfish-stall');
  spots.push({
    id: 'goldfish',
    x: -14.0,
    z: -15.4,
    radius: 3.3,
    prompt: 'Press <kbd>E</kbd> — Goldfish Catching (3D)',
  });

  // 2. Shooting Gallery Stall (West Game Street, south side)
  const sh = createShootingBooth();
  sh.position.set(-14.0, 0, -5.2);
  sh.rotation.y = Math.PI;
  scene.add(sh);
  trackNoren(sh, 1.4);
  collisions.addBox(-14.0, -5.2, 4.7, 3.2, 'shooting-stall');
  spots.push({
    id: 'shooting',
    x: -14.0,
    z: -8.3,
    radius: 3.3,
    prompt: 'Press <kbd>E</kbd> — Shooting Gallery (3D)',
  });

  // 3. Food Stall Yatai (East Yatai Street, north side)
  const fd = createFoodBooth();
  fd.position.set(13.8, 0, -18.5);
  fd.rotation.y = 0;
  scene.add(fd);
  trackNoren(fd, 2.5);
  collisions.addBox(13.8, -18.5, 4.7, 3.2, 'food-stall');
  spots.push({
    id: 'food',
    x: 13.8,
    z: -15.4,
    radius: 3.3,
    prompt: 'Press <kbd>E</kbd> — Yatai Food Stall (3D)',
  });

  // 3b. Kuro's Festival Shop (East Yatai Street, south side facing north!)
  const shop = createShopBooth();
  shop.position.set(13.8, 0, -5.2);
  shop.rotation.y = Math.PI;
  scene.add(shop);
  trackNoren(shop, 3.6);
  collisions.addBox(13.8, -5.2, 4.7, 3.2, 'shop-stall');
  spots.push({
    id: 'shop',
    x: 13.8,
    z: -8.3,
    radius: 3.3,
    prompt: 'Press <kbd>E</kbd> — Kuro’s Festival Shop',
  });

  // 4. Tanabata Wish Tree RIGHT BY THE SEA (East Coastal Boardwalk overlooking waves!)
  const wishTree = createWishTree3D();
  wishTree.position.set(23.5, 0, -24.5);
  wishTree.rotation.y = -Math.PI / 2;
  scene.add(wishTree);
  collisions.addCircleAsBox(23.5, -24.5, 1.05, 'wish-tree');
  const wishGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.36 })
  );
  wishGlow.rotation.x = -Math.PI / 2;
  wishGlow.position.set(23.5, 0.08, -24.5);
  scene.add(wishGlow);
  spots.push({
    id: 'wish',
    x: 21.8,
    z: -24.5,
    radius: 3.8,
    prompt: 'Press <kbd>E</kbd> — Hang a Wish by the Sea',
  });

  // 5. Grand Shrine Offering Box
  spots.push({
    id: 'shrine',
    x: 0,
    z: -34.2,
    radius: 4.4,
    prompt: 'Press <kbd>E</kbd> — Grand Shrine Offering',
  });

  // 6. Seaside Fireworks Pier Trigger
  spots.push({
    id: 'pier',
    x: 31.2,
    z: -12.0,
    radius: 4.2,
    prompt: 'Press <kbd>E</kbd> — Seaside Fireworks over the Ocean!',
  });

  state.wishes.forEach((w, idx) => addWishStripToTree(wishTree, w.color, idx));

  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.36,
  });
  for (const [gx, gz] of [[-14.0, -16.0], [-14.0, -7.8], [13.8, -16.0]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.8), poolMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(gx, 0.04, gz);
    scene.add(p);
  }

  spots.wishTree = wishTree;
  spots.norens = norens;
  return spots;
}

function buildFestivalCoins(scene) {
  const coords = [
    [0, 10.5], [0, 3.0], [-3.5, -12.0], [3.5, -12.0],
    [-10.5, -12.0], [-18.5, -12.0], [10.0, -12.0], [18.5, -12.0],
    [23.2, -20.0], [23.2, -29.0], [29.8, -12.0],
    [0, -24.5], [-10.0, -29.5], [10.0, -29.5],
  ];
  return coords.map(([x, z], idx) => {
    const id = `coin-${idx}`;
    const mesh = createCoinMesh();
    mesh.position.set(x, 0.95, z);
    mesh.visible = !state.collectedCoins.has(id);
    scene.add(mesh);
    return { id, mesh, x, z, phase: idx * 0.65 };
  });
}

function buildHiddenCollectibles(scene) {
  return HIDDEN_COLLECTIBLES.map((item) => {
    const mesh = createHiddenCollectibleMesh(item);
    mesh.position.set(item.x, 0.92, item.z);
    mesh.visible = !state.hiddenFound.includes(item.id);
    scene.add(mesh);
    return { ...item, mesh };
  });
}

function buildNpcs(scene) {
  return [
    new Npc3D(scene, {
      name: 'Kuro (Shopkeeper)',
      x: 16.5,
      z: -7.5,
      rotY: -0.9,
      robeColor: 0x5c2f7a,
      obiColor: 0xf0b8ff,
      lines: [
        'Welcome to my festival shop! Step up to the counter to buy masks, hairpins, fans & mini lanterns.',
        'Every item shows up right on your yukata — and saves automatically!',
      ],
    }),
    new Npc3D(scene, {
      name: 'Hana (Guide)',
      x: 3.4,
      z: 9.2,
      rotY: -0.6,
      robeColor: 0xb8374a,
      obiColor: 0xffd470,
      lines: [
        'Welcome to Yoru Matsuri! Go West for Goldfish & Shooting games, East for Food & the Seaside Wish Tree!',
        'Gather all 5 charms to launch grand fireworks right off the East Sea Pier!',
      ],
    }),
    new Npc3D(scene, {
      name: 'Miko (Shrine)',
      x: 4.5,
      z: -33.2,
      rotY: -0.8,
      robeColor: 0xf5efe6,
      obiColor: 0xd6302f,
      lines: [
        'Offer 50 coins at the shrine steps to receive the sacred Kagura Charm.',
        'The sea breeze carries every wish tied to the bamboo tree out beneath the moon!',
      ],
    }),
    new Npc3D(scene, {
      name: 'Kenji',
      x: -3.2,
      z: -10.5,
      robeColor: 0x3b6ea5,
      obiColor: 0xf5d07a,
      speed: 2.2,
      patrol: [
        { x: -3.2, z: -10.5 },
        { x: 4.5, z: -10.5 },
        { x: 4.5, z: -26.5 },
        { x: -3.2, z: -26.5 },
      ],
      lines: [
        'This village has so many lantern streets tonight!',
        'Did you see the fireworks pier past the red Torii gate by the sea?',
      ],
    }),
    new Npc3D(scene, {
      name: 'Aoi',
      x: -9.0,
      z: -12.8,
      robeColor: 0x5c4799,
      obiColor: 0xf29cb8,
      speed: 2.0,
      patrol: [
        { x: -9.0, z: -12.8 },
        { x: -20.5, z: -12.8 },
        { x: -20.5, z: -29.0 },
        { x: -9.0, z: -29.0 },
      ],
      lines: [
        'Golden Koi in the goldfish tub are worth 25 points!',
        'Try hitting the Gold Fox targets on the top shelf in Shooting Gallery.',
      ],
    }),
    new Npc3D(scene, {
      name: 'Ren',
      x: 11.0,
      z: -11.5,
      robeColor: 0x387860,
      obiColor: 0xe6a650,
      speed: 2.0,
      patrol: [
        { x: 11.0, z: -11.5 },
        { x: 22.8, z: -11.5 },
        { x: 22.8, z: -21.0 },
        { x: 22.8, z: -11.5 },
      ],
      lines: [
        'The view of the moonlit ocean from the fireworks pier is breathtaking.',
        'I tied my Tanabata wish on the bamboo tree right beside the waves!',
      ],
    }),
    new Npc3D(scene, {
      name: 'Yuki',
      x: 24.4,
      z: -21.0,
      rotY: Math.PI / 2,
      robeColor: 0xc95f7c,
      obiColor: 0x8ad4ff,
      lines: [
        'Listen to the waves beneath the boardwalk... press E near the Wish Tree to tie yours!',
        'When all 5 charms shine, walk through the seaside Torii gate to launch fireworks over the bay.',
      ],
    }),
  ];
}
