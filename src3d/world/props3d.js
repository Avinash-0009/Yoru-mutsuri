import * as THREE from 'three';

function makeSignTexture(jp, en, accent) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181426';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(jp, 128, 46);
  ctx.fillStyle = '#f8f2e8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(en, 128, 76);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBoothFrame({ awningA, awningB, signJp, signEn, signAccent, width = 4.6, depth = 3.1 }) {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x4b2f23 });
  const counterTop = new THREE.MeshLambertMaterial({ color: 0x87563a });

  // Four corner posts
  const postGeo = new THREE.BoxGeometry(0.18, 3.05, 0.18);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(postGeo, wood);
      p.position.set(sx * (width / 2 - 0.15), 1.525, sz * (depth / 2 - 0.15));
      g.add(p);
    }
  }

  // Front wooden counter facing +Z local
  const front = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.96, depth - 0.4), wood);
  front.position.set(0, 0.48, 0.1);
  const top = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.12, depth - 0.1), counterTop);
  top.position.set(0, 1.0, 0.15);
  g.add(front, top);

  // Striped yatai awning
  const stripes = 6;
  const sw = (width + 0.5) / stripes;
  for (let i = 0; i < stripes; i++) {
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(sw, 0.16, depth + 0.9),
      new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? awningA : awningB })
    );
    s.position.set(-(width + 0.5) / 2 + sw * (i + 0.5), 3.05, 0.15);
    s.rotation.x = 0.22;
    g.add(s);
  }

  // Sign banner above front edge
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.05),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(signJp, signEn, signAccent) })
  );
  sign.position.set(0, 3.72, depth / 2 - 0.25);
  g.add(sign);

  // Small warm hanging lantern bulbs under front eaves
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe89e });
  for (const bx of [-width * 0.36, width * 0.36]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), bulbMat);
    bulb.position.set(bx, 2.55, depth / 2 + 0.2);
    g.add(bulb);
  }

  // Split Japanese noren curtains gently swaying under the front awning
  const norenGroup = new THREE.Group();
  norenGroup.position.set(0, 2.74, depth / 2 + 0.45);
  const panelCount = 4;
  const pw = (width - 0.8) / panelCount;
  for (let i = 0; i < panelCount; i++) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(pw - 0.14, 0.56, 0.04),
      new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? awningA : awningB })
    );
    panel.position.set(-(width - 0.8) / 2 + pw * (i + 0.5), -0.28, 0);
    norenGroup.add(panel);
  }
  g.add(norenGroup);
  g.userData.noren = norenGroup;

  return g;
}

export function createGoldfishBooth() {
  const g = buildBoothFrame({
    awningA: 0x2f74c9,
    awningB: 0xeef7ff,
    signJp: '金魚すくい',
    signEn: 'GOLDFISH [E]',
    signAccent: '#78d4ff',
  });

  // Glowing blue water basin seated cleanly on top of the counter
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.18, 2.2),
    new THREE.MeshBasicMaterial({ color: 0x1e9be0 })
  );
  water.position.set(0, 1.06, 0.2);
  g.add(water);

  // Tiny orange fish accents visible even from the avenue
  const fishMat = new THREE.MeshBasicMaterial({ color: 0xff6b3d });
  for (const [fx, fz] of [[-1.0, 0.3], [0.2, -0.2], [1.1, 0.4], [-0.3, 0.6]]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), fishMat);
    f.scale.set(1.6, 0.6, 0.8);
    f.position.set(fx, 1.16, fz);
    g.add(f);
  }

  return g;
}

export function createShootingBooth() {
  const g = buildBoothFrame({
    awningA: 0xcf342d,
    awningB: 0xffe2a3,
    signJp: '射的屋',
    signEn: 'SHOOTING [E]',
    signAccent: '#ffd470',
  });

  // Crimson back panel + prize shelves
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 2.0, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x6b2024 })
  );
  back.position.set(0, 2.0, -1.2);
  g.add(back);

  const shelfMat = new THREE.MeshLambertMaterial({ color: 0x5c3828 });
  for (const sy of [1.5, 2.15]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 0.45), shelfMat);
    s.position.set(0, sy, -0.95);
    g.add(s);
    const prizeCols = [0xff6b6b, 0xffd452, 0x7cc6fe];
    prizeCols.forEach((c, i) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.36, 0.25),
        new THREE.MeshLambertMaterial({ color: c })
      );
      box.position.set(-1.1 + i * 1.1, sy + 0.22, -0.95);
      g.add(box);
    });
  }

  return g;
}

export function createFoodBooth() {
  const g = buildBoothFrame({
    awningA: 0xe0632f,
    awningB: 0xfff0d1,
    signJp: '屋台料理',
    signEn: 'FOOD STALL [E]',
    signAccent: '#ffbe6b',
  });

  // Griddle + glowing bowls on counter
  const griddle = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.12, 0.9),
    new THREE.MeshLambertMaterial({ color: 0x292933 })
  );
  griddle.position.set(-0.9, 1.1, 0.1);
  g.add(griddle);

  const plateMat = new THREE.MeshLambertMaterial({ color: 0xf5efe6 });
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.1, 8), plateMat);
    p.position.set(0.4 + i * 0.62, 1.1, 0.2);
    g.add(p);
  }

  return g;
}

export function createWishTree3D() {
  const g = new THREE.Group();
  const planter = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.65, 1.8),
    new THREE.MeshLambertMaterial({ color: 0x5c3c29 })
  );
  planter.position.y = 0.325;
  g.add(planter);

  // Bamboo stalks
  const stalkMat = new THREE.MeshLambertMaterial({ color: 0x4ca66b });
  const stalks = [
    [0, 2.7, 0, 0.08, 0.06],
    [0.32, 2.3, 0.2, -0.14, 0.09],
    [-0.3, 2.2, -0.18, 0.16, -0.08],
  ];
  for (const [x, h, z, rz, rx] of stalks) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, h * 2, 6), stalkMat);
    st.position.set(x, h * 0.92 + 0.3, z);
    st.rotation.set(rx, 0, rz);
    g.add(st);
  }

  // Lush bamboo leaf puffs
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x3b8f5c });
  const puffs = [
    [0, 4.9, 0, 1.2],
    [-0.9, 3.8, 0.3, 0.95],
    [0.95, 4.0, -0.2, 1.0],
    [0.15, 3.2, 0.8, 0.85],
    [-0.3, 4.2, -0.8, 0.9],
  ];
  for (const [x, y, z, r] of puffs) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leafMat);
    p.position.set(x, y, z);
    p.scale.set(1.2, 0.68, 1.1);
    g.add(p);
  }

  // Sign board
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 0.92),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('七夕笹', 'WISH TREE [E]', '#7cc6fe') })
  );
  sign.position.set(0, 5.95, 0);
  g.add(sign);

  // Starter tanzaku strips + container for player wishes
  const stripsGroup = new THREE.Group();
  g.add(stripsGroup);
  const starterCols = [0xff8fab, 0x7cc6fe, 0xffd470, 0x72e0a8, 0xc0a3ff];
  starterCols.forEach((col, i) => {
    const ang = (i / starterCols.length) * Math.PI * 2;
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.42, 0.03),
      new THREE.MeshBasicMaterial({ color: col })
    );
    strip.position.set(Math.cos(ang) * 0.95, 3.1 + (i % 2) * 0.45, Math.sin(ang) * 0.95);
    stripsGroup.add(strip);
  });

  g.userData.wishStrips = stripsGroup;
  g.userData.sign = sign;
  return g;
}

export function addWishStripToTree(wishTree, colorHex, index) {
  const group = wishTree?.userData?.wishStrips;
  if (!group) return;
  const col = new THREE.Color(colorHex);
  const ang = ((index * 1.17 + 0.4) % (Math.PI * 2));
  const r = 1.05 + (index % 2) * 0.22;
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.56, 0.04),
    new THREE.MeshBasicMaterial({ color: col })
  );
  strip.position.set(Math.cos(ang) * r, 2.55 + (index % 3) * 0.42, Math.sin(ang) * r);
  strip.rotation.y = -ang;
  group.add(strip);
}

export function createDishMesh(dish) {
  const g = new THREE.Group();
  // Ceramic plate / bowl
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.3, 0.14, 12),
    new THREE.MeshLambertMaterial({ color: dish.plateColor })
  );
  plate.position.y = 0.07;
  g.add(plate);

  const mainMat = new THREE.MeshLambertMaterial({ color: dish.color });
  const accentMat = new THREE.MeshLambertMaterial({ color: dish.accent });

  if (dish.id === 'takoyaki') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mainMat);
      ball.position.set(Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.14);
      g.add(ball);
    }
    const sauce = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 8), accentMat);
    sauce.position.y = 0.29;
    g.add(sauce);
  } else if (dish.id === 'ramen') {
    const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), mainMat);
    soup.position.y = 0.15;
    const naruto = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 8), accentMat);
    naruto.position.set(0.12, 0.21, 0.05);
    g.add(soup, naruto);
  } else if (dish.id === 'taiyaki') {
    const fish = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.28), mainMat);
    fish.position.y = 0.2;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 4), accentMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(0.3, 0.2, 0);
    g.add(fish, tail);
  } else if (dish.id === 'kakigori') {
    const ice = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.56, 10), mainMat);
    ice.position.y = 0.38;
    const syrup = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 10), accentMat);
    syrup.position.y = 0.53;
    g.add(ice, syrup);
  } else if (dish.id === 'dango') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.72, 5),
      new THREE.MeshLambertMaterial({ color: 0xe8c99b })
    );
    stick.rotation.z = Math.PI / 2;
    stick.position.y = 0.26;
    g.add(stick);
    [0xf5a6c2, 0xfff7ed, 0x79d48b].forEach((col, i) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshLambertMaterial({ color: col }));
      d.position.set(-0.2 + i * 0.2, 0.26, 0);
      g.add(d);
    });
  } else {
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 12), mainMat);
    cake.position.y = 0.18;
    const topping = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 8), accentMat);
    topping.position.y = 0.27;
    g.add(cake, topping);
  }

  return g;
}

export function createCoinMesh() {
  const g = new THREE.Group();
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.08, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd86b })
  );
  coin.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.045, 6, 12),
    new THREE.MeshBasicMaterial({ color: 0xffeeb0 })
  );
  g.add(coin, ring);
  return g;
}

export function createShopBooth() {
  const g = buildBoothFrame({
    awningA: 0x7c3b9c,
    awningB: 0xfff0ff,
    signJp: '雑貨屋',
    signEn: 'SHOP [E]',
    signAccent: '#f0b8ff',
  });

  // Displayed miniature fox mask & glowing lantern on counter
  const mask = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.38, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xfff5ee })
  );
  mask.position.set(-1.1, 1.32, 0.2);
  const fan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10),
    new THREE.MeshBasicMaterial({ color: 0xe8483c })
  );
  fan.rotation.x = Math.PI / 2;
  fan.position.set(0, 1.34, 0.2);
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.2, 0.44, 7),
    new THREE.MeshBasicMaterial({ color: 0xffc86b })
  );
  lantern.position.set(1.1, 1.3, 0.2);
  g.add(mask, fan, lantern);
  return g;
}

export function createHiddenCollectibleMesh(item) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: item.color });

  if (item.id === 'crane') {
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), mat);
    body.scale.set(1.3, 0.7, 0.8);
    const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 3), mat);
    wingL.rotation.z = Math.PI / 2.2;
    wingL.position.set(-0.35, 0.08, 0);
    const wingR = wingL.clone();
    wingR.rotation.z = -Math.PI / 2.2;
    wingR.position.x = 0.35;
    g.add(body, wingL, wingR);
  } else if (item.id === 'furin') {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff3d4 }));
    tag.position.y = -0.45;
    g.add(bell, tag);
  } else if (item.id === 'chasen') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.3, 8), new THREE.MeshLambertMaterial({ color: 0x87563a }));
    const bristles = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.42, 9), mat);
    bristles.position.y = 0.28;
    g.add(base, bristles);
  } else if (item.id === 'shell') {
    const shell = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.56, 7), mat);
    shell.rotation.z = Math.PI * 0.3;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    pearl.position.set(-0.18, 0.06, 0.18);
    g.add(shell, pearl);
  } else {
    // Mini Torii Keychain
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 6), mat);
    pL.position.x = -0.22;
    const pR = pL.clone();
    pR.position.x = 0.22;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.14), mat);
    top.position.y = 0.28;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.1), mat);
    mid.position.y = 0.1;
    g.add(pL, pR, top, mid);
  }

  // Subtle glowing ring underneath so explorers spot them!
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 16),
    new THREE.MeshBasicMaterial({ color: item.color, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.58;
  g.add(ring);

  return g;
}
