import Phaser from 'phaser';
import {
  DEPTH,
  GAME_CONFIG,
  PLAYER_CONFIG,
  SHRINE_OFFERING_COST,
  WORLD,
} from '../config/constants.js';
import { Player } from '../entities/Player.js';
import { Npc } from '../entities/Npc.js';
import {
  addCoins,
  addScore,
  allCharmsCollected,
  gameState,
  hasCharm,
  resetGameState,
  setModalOpen,
} from '../state/gameState.js';
import { sound } from '../audio/sound.js';
import { createHud } from '../ui/Hud.js';
import { openFoodChallenge } from '../ui/FoodModal.js';
import { openWishModal } from '../ui/WishModal.js';
import {
  closePauseModal,
  openDialogueModal,
  openInventoryModal,
  openPauseModal,
  openShrineModal,
} from '../ui/Overlays.js';

export class VillageScene extends Phaser.Scene {
  constructor() {
    super('VillageScene');
  }

  create(data = {}) {
    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.height);
    this.obstacles = this.physics.add.staticGroup();
    this.swayingLanterns = [];
    this.interactables = [];
    this.npcs = [];
    this.coinPickups = [];
    this.wishRibbonGroup = this.add.group();
    this.activeInteractable = null;

    this.buildGroundAndStreets();
    this.buildWaterfrontAndPier();
    this.buildShrineDistrict();
    this.buildCentralPlaza();
    this.buildWestGameAlley();
    this.buildEastFoodAndWishDistrict();
    this.buildSouthToriiEntrance();
    this.buildLanternStrings();
    this.buildStoneLanterns();
    this.buildTreesAndBorder();
    this.buildCoins();
    this.buildNpcs();
    this.renderSavedWishesOnTree();
    this.buildAmbientPetals();

    // Player spawn (restore position when returning from mini-games!)
    const startX = data.returnPos?.x ?? gameState.playerPos?.x ?? PLAYER_CONFIG.spawnX;
    const startY = data.returnPos?.y ?? gameState.playerPos?.y ?? PLAYER_CONFIG.spawnY;
    this.player = new Player(this, startX, startY);
    this.physics.add.collider(this.player, this.obstacles);

    // Smooth camera follow clamped to village world bounds
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.fadeIn(420, 12, 17, 36);

    // Key bindings
    this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyI = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.keyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.input.once('pointerdown', () => sound.unlock());
    this.input.keyboard.once('keydown', () => sound.unlock());

    // HUD
    this.hud = createHud({
      onInventory: () => this.toggleInventory(),
      onPause: () => this.togglePause(),
    });

    // If coming back from a mini-game with a reward summary toast
    if (data.toast) {
      this.hud.toast(data.toast.msg, data.toast.variant || 'gold');
    }
    this.checkFireworksUnlockedToast();

    // Subtle minimap / district signposts drawn inside world corner
    this.buildMiniMap();

    this.events.once('shutdown', () => {
      if (this.hud) this.hud.destroy();
      if (this.syncNpcInteractables) this.events.off('postupdate', this.syncNpcInteractables);
    });
  }

  update(time, delta) {
    // Handle quick keyboard UI shortcuts
    if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
      if (gameState.modalOpen) {
        this.closeActiveDomModal();
      } else {
        this.togglePause();
      }
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyI) && !gameState.paused) {
      this.toggleInventory();
      return;
    }

    const locked = gameState.modalOpen || gameState.paused;
    this.player.update(locked);

    // Update walking NPCs
    for (let i = 0; i < this.npcs.length; i++) {
      this.npcs[i].update(time, delta, locked);
    }

    // Swaying lanterns & glowing coins
    const t = time * 0.002;
    for (let i = 0; i < this.swayingLanterns.length; i++) {
      const item = this.swayingLanterns[i];
      item.sprite.setRotation(Math.sin(t + item.phase) * 0.075);
      if (item.glow) item.glow.setAlpha(0.62 + Math.sin(t * 1.4 + item.phase) * 0.12);
    }

    for (let i = 0; i < this.coinPickups.length; i++) {
      const c = this.coinPickups[i];
      if (!c.active) continue;
      c.y = c.baseY + Math.sin(t * 2.4 + c.phase) * 3.5;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, c.x, c.baseY);
      if (!locked && dist < 30) {
        this.collectCoin(c);
      }
    }

    // Update fireworks pier beacon when all 5 charms are ready
    if (this.pierGlow) {
      const ready = allCharmsCollected();
      this.pierGlow.setAlpha(ready ? 0.55 + Math.sin(t * 3.2) * 0.25 : 0.18);
      this.pierGlow.setScale(ready ? 1.85 + Math.sin(t * 2.6) * 0.15 : 1.0);
    }

    // Update district zone label & proximity interact prompt
    this.hud.setZone(this.getZoneName(this.player.x, this.player.y));
    this.updateMinimap();

    if (locked) {
      this.hud.setPrompt('');
      return;
    }

    this.activeInteractable = this.findNearestInteractable();
    if (this.activeInteractable) {
      this.hud.setPrompt(this.activeInteractable.prompt);
      if (Phaser.Input.Keyboard.JustDown(this.keyE)) {
        this.activeInteractable.action();
      }
    } else {
      this.hud.setPrompt('');
    }
  }

  closeActiveDomModal() {
    const ids = [
      'inventory-modal-backdrop',
      'dialogue-modal-backdrop',
      'shrine-modal-backdrop',
      'wish-modal-backdrop',
    ];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) {
        el.remove();
        setModalOpen(false);
        return;
      }
    }
  }

  toggleInventory() {
    if (gameState.paused) return;
    const existing = document.getElementById('inventory-modal-backdrop');
    if (existing) {
      existing.remove();
      setModalOpen(false);
    } else if (!gameState.modalOpen) {
      openInventoryModal();
    }
  }

  togglePause() {
    if (gameState.paused) {
      closePauseModal();
      return;
    }
    openPauseModal({
      onReturnEntrance: () => {
        this.player.setPosition(PLAYER_CONFIG.spawnX, PLAYER_CONFIG.spawnY);
        this.hud.toast('Returned to the Torii Entrance.');
      },
      onRestart: () => {
        resetGameState();
        this.scene.restart({ returnPos: { x: PLAYER_CONFIG.spawnX, y: PLAYER_CONFIG.spawnY } });
      },
    });
  }

  addStaticCollider(x, y, width, height) {
    const zone = this.add.zone(x, y, width, height);
    this.physics.add.existing(zone, true);
    this.obstacles.add(zone);
    return zone;
  }

  registerInteractable({ x, y, radius = 84, prompt, action, badgeText = null, badgeColor = '#ffd470' }) {
    const item = { x, y, radius, prompt, action };
    this.interactables.push(item);

    if (badgeText) {
      const text = this.add
        .text(x, y - 56, badgeText, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'system-ui, sans-serif',
          color: '#121528',
          backgroundColor: badgeColor,
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overhead + 40);
      this.tweens.add({
        targets: text,
        y: text.y - 5,
        duration: 1400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    return item;
  }

  findNearestInteractable() {
    let best = null;
    let bestDist = Infinity;
    for (const item of this.interactables) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  getZoneName(x, y) {
    if (y < 360 && x > 1420) return 'Seaside Fireworks Pier';
    if (y < 580) return 'Grand Shrine Grounds';
    if (x < 820) return 'Game Alley (West)';
    if (x > 1420) return 'Food & Wish Garden (East)';
    if (y > 1160) return 'Torii Entrance';
    return 'Central Lantern Plaza';
  }

  savePlayerPosition() {
    gameState.playerPos = { x: this.player.x, y: this.player.y };
  }

  checkFireworksUnlockedToast() {
    if (allCharmsCollected() && !gameState.fireworksUnlockedNotified) {
      gameState.fireworksUnlockedNotified = true;
      sound.charm();
      this.hud.toast('All 5 charms gathered! Head to the Northeast Fireworks Pier!', 'gold');
    }
  }

  // ===== WORLD BUILDING =====

  buildGroundAndStreets() {
    this.add
      .tileSprite(0, 0, WORLD.width, WORLD.height, 'tile-grass')
      .setOrigin(0, 0)
      .setDepth(DEPTH.ground);

    // Cobblestone road network connecting all 5 districts cleanly
    const streets = [
      // Central North-South main avenue (Torii -> Plaza -> Shrine)
      { x: 1008, y: 240, w: 224, h: 1320 },
      // Wide Central Plaza square around Taiko stage
      { x: 820, y: 760, w: 600, h: 320 },
      // West Game Alley road
      { x: 240, y: 820, w: 620, h: 192 },
      // West upper loop connecting toward waterfront
      { x: 340, y: 310, w: 140, h: 530 },
      { x: 340, y: 280, w: 720, h: 120 },
      // East Food & Tanabata avenue
      { x: 1380, y: 820, w: 640, h: 192 },
      // East upper road connecting to Fireworks Pier
      { x: 1620, y: 260, w: 150, h: 580 },
      { x: 1180, y: 280, w: 580, h: 120 },
    ];

    for (const s of streets) {
      this.add
        .tileSprite(s.x, s.y, s.w, s.h, 'tile-stone')
        .setOrigin(0, 0)
        .setDepth(DEPTH.ground + 1);
    }

    // Subtle stepping border accent along plaza center
    const deco = this.add.graphics().setDepth(DEPTH.ground + 2);
    deco.lineStyle(3, 0x26293d, 0.72);
    deco.strokeRect(820, 760, 600, 320);
  }

  buildWaterfrontAndPier() {
    const waterH = 156;
    this.add
      .tileSprite(0, 0, WORLD.width, waterH, 'tile-water')
      .setOrigin(0, 0)
      .setDepth(DEPTH.ground + 1);

    // Wooden coastal boardwalk
    this.add
      .tileSprite(0, waterH, WORLD.width, 56, 'tile-wood')
      .setOrigin(0, 0)
      .setDepth(DEPTH.ground + 2);

    // Fireworks Pier jutting slightly into the bay (East-North)
    this.add
      .tileSprite(1540, 82, 320, 128, 'tile-wood')
      .setOrigin(0, 0)
      .setDepth(DEPTH.ground + 3);

    // Pier railing
    const rail = this.add.graphics().setDepth(DEPTH.ground + 4);
    rail.fillStyle(0x52372f);
    rail.fillRect(0, waterH - 8, 1540, 8);
    rail.fillRect(1860, waterH - 8, WORLD.width - 1860, 8);
    rail.fillRect(1540, 76, 320, 8);
    rail.fillRect(1540, 76, 8, 84);
    rail.fillRect(1852, 76, 8, 84);

    // Colliders keeping player out of the bay water
    this.addStaticCollider(770, waterH - 6, 1540, 18);
    this.addStaticCollider(2050, waterH - 6, 380, 18);
    this.addStaticCollider(1700, 74, 320, 16);
    this.addStaticCollider(1538, 120, 14, 90);
    this.addStaticCollider(1862, 120, 14, 90);

    // Fireworks Pier sign & glowing launch circle
    this.add.image(1700, 188, 'prop-fw-sign').setDepth(DEPTH.actors + 188);
    this.pierGlow = this.add
      .image(1700, 142, 'glow-warm')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.lightPool);

    this.registerInteractable({
      x: 1700,
      y: 162,
      radius: 105,
      badgeText: 'FIREWORKS',
      badgeColor: '#ffd470',
      prompt: allCharmsCollected()
        ? 'Press <kbd>E</kbd> to launch the Grand Fireworks!'
        : `Press <kbd>E</kbd> — Fireworks Pier (${gameState.charms.length}/5 Charms)`,
      action: () => {
        if (allCharmsCollected()) {
          this.savePlayerPosition();
          sound.fireworkLaunch();
          this.cameras.main.fadeOut(380, 8, 10, 24);
          this.time.delayedCall(380, () => {
            this.scene.start('FireworksScene');
          });
        } else {
          openDialogueModal({
            speaker: 'Fireworks Pier',
            text: `The coastal mortars are ready for the finale! Collect all 5 Magical Festival Charms (${gameState.charms.length}/5 gathered) to ignite the sky.`,
          });
        }
      },
    });
  }

  buildShrineDistrict() {
    const sx = 1120;
    const sy = 430;

    // Shrine building
    this.add.image(sx, sy, 'building-shrine').setOrigin(0.5, 0.85).setDepth(DEPTH.actors + sy);
    this.add
      .image(sx, sy - 40, 'glow-warm')
      .setScale(2.1, 1.35)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.45)
      .setDepth(DEPTH.lightPool);

    // Solid building collider
    this.addStaticCollider(sx, sy - 66, 260, 118);

    // Interactive offering box spot right in front of the shrine stairs
    this.registerInteractable({
      x: sx,
      y: sy + 30,
      radius: 95,
      badgeText: 'SHRINE',
      badgeColor: '#ffd470',
      prompt: hasCharm('kagura')
        ? 'Press <kbd>E</kbd> to visit Grand Shrine'
        : `Press <kbd>E</kbd> to offer ${SHRINE_OFFERING_COST} coins (Kagura Charm)`,
      action: () => {
        openShrineModal({
          onBlessed: () => {
            this.hud.toast('Unlocked Kagura Charm (神)!', 'gold');
            this.checkFireworksUnlockedToast();
          },
        });
      },
    });

    // Flanking blue machiya houses north-west & north-east
    this.placeHouse(650, 410, 'house-blue');
    this.placeHouse(1510, 470, 'house-red');
  }

  buildCentralPlaza() {
    // Center landmark: Taiko Yagura stage
    const tx = 1120;
    const ty = 920;
    this.add.image(tx, ty, 'prop-stage').setOrigin(0.5, 0.88).setDepth(DEPTH.actors + ty);
    this.add
      .image(tx, ty - 28, 'glow-warm')
      .setScale(1.6, 1.0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.38)
      .setDepth(DEPTH.lightPool);
    this.addStaticCollider(tx, ty - 26, 178, 60);

    // Decorative festival benches framing the stage
    const benches = [
      [910, 990],
      [1330, 990],
    ];
    for (const [bx, by] of benches) {
      this.add.image(bx, by, 'prop-bench').setDepth(DEPTH.actors + by);
      this.addStaticCollider(bx, by, 64, 20);
    }

    // Secondary decorative mask stall in north corner of plaza
    this.placeStall(910, 740, 'stall-mask', {
      radius: 82,
      prompt: 'Press <kbd>E</kbd> to admire Fox Masks',
      action: () =>
        openDialogueModal({
          speaker: 'Mask Stall (お面屋)',
          text: 'Hand-painted kitsune masks gleam under the lanterns. "Keep exploring — the game stalls lie West, food & wishes lie East, and the Grand Shrine stands North!"',
        }),
    });

    this.placeStall(1330, 740, 'stall-mask', {
      radius: 82,
      prompt: 'Press <kbd>E</kbd> to check Festival Tips',
      action: () =>
        openDialogueModal({
          speaker: 'Festival Lantern Board',
          text: 'Earn 5 charms to launch the seaside fireworks: Goldfish (West), Shooting (West), Food Stall (East), Wish Tree (East), and Grand Shrine (North).',
        }),
    });
  }

  buildWestGameAlley() {
    // Goldfish Catching Stall (Kingyo Sukui)
    this.placeStall(590, 815, 'stall-goldfish', {
      badgeText: 'GOLDFISH',
      badgeColor: '#78d2ff',
      radius: 95,
      prompt: 'Press <kbd>E</kbd> to play Goldfish Catching',
      action: () => {
        this.savePlayerPosition();
        sound.uiClick();
        this.cameras.main.fadeOut(280, 10, 20, 42);
        this.time.delayedCall(280, () => {
          this.scene.start('GoldfishScene', {
            returnPos: { x: this.player.x, y: this.player.y },
          });
        });
      },
    });

    // Shooting Gallery Stall (Shateki)
    this.placeStall(350, 815, 'stall-shooting', {
      badgeText: 'SHOOTING',
      badgeColor: '#ff9078',
      radius: 95,
      prompt: 'Press <kbd>E</kbd> to play Shooting Gallery',
      action: () => {
        this.savePlayerPosition();
        sound.uiClick();
        this.cameras.main.fadeOut(280, 20, 12, 24);
        this.time.delayedCall(280, () => {
          this.scene.start('ShootingScene', {
            returnPos: { x: this.player.x, y: this.player.y },
          });
        });
      },
    });

    // Cozy machiya houses lining the south edge of Game Alley
    this.placeHouse(380, 1130, 'house-blue');
    this.placeHouse(640, 1130, 'house-red');
  }

  buildEastFoodAndWishDistrict() {
    // Food Stall (Yatai)
    this.placeStall(1570, 815, 'stall-food', {
      badgeText: 'FOOD STALL',
      badgeColor: '#ffb86b',
      radius: 95,
      prompt: 'Press <kbd>E</kbd> to start Food Challenge',
      action: () => {
        sound.uiClick();
        openFoodChallenge({
          onFinish: ({ charmUnlocked, coinsEarned }) => {
            if (charmUnlocked) {
              this.hud.toast('Unlocked Nori Charm (味)!', 'gold');
              this.checkFireworksUnlockedToast();
            } else if (coinsEarned > 0) {
              this.hud.toast(`Earned +${coinsEarned} festival coins!`);
            }
          },
        });
      },
    });

    // Tanabata Wish Tree in lush East Garden
    const wx = 1900;
    const wy = 835;
    this.add.image(wx, wy, 'tree-wish').setOrigin(0.5, 0.92).setDepth(DEPTH.actors + wy);
    this.add
      .image(wx, wy - 64, 'glow-sakura')
      .setScale(1.4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.55)
      .setDepth(DEPTH.lightPool);
    this.addStaticCollider(wx, wy - 12, 54, 24);

    this.registerInteractable({
      x: wx,
      y: wy + 18,
      radius: 100,
      badgeText: 'WISH TREE',
      badgeColor: '#7cc6fe',
      prompt: 'Press <kbd>E</kbd> to hang a Tanabata Wish',
      action: () => {
        sound.uiClick();
        openWishModal({
          onWishHung: ({ charmUnlocked }) => {
            this.renderSavedWishesOnTree();
            if (charmUnlocked) {
              this.hud.toast('Unlocked Hoshi Charm (星)!', 'gold');
              this.checkFireworksUnlockedToast();
            } else {
              this.hud.toast('Your wish now sways on the bamboo tree!');
            }
          },
        });
      },
    });

    // Traditional machiya houses framing East Garden
    this.placeHouse(1590, 1130, 'house-red');
    this.placeHouse(1860, 1130, 'house-blue');
  }

  renderSavedWishesOnTree() {
    this.wishRibbonGroup.clear(true, true);
    const wx = 1900;
    const wy = 835;
    gameState.wishes.slice(-6).forEach((w, idx) => {
      const offsetX = -46 + idx * 18;
      const offsetY = -104 + (idx % 2) * 18;
      const colNum = Phaser.Display.Color.HexStringToColor(w.color).color;
      const strip = this.add
        .rectangle(wx + offsetX, wy + offsetY, 9, 24, colNum)
        .setStrokeStyle(1, 0xffffff, 0.65)
        .setDepth(DEPTH.actors + wy + 10);
      this.wishRibbonGroup.add(strip);
    });
  }

  placeHouse(x, y, textureKey) {
    this.add.image(x, y, textureKey).setOrigin(0.5, 0.9).setDepth(DEPTH.actors + y);
    this.add
      .image(x, y - 34, 'glow-warm')
      .setScale(1.15, 0.72)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.28)
      .setDepth(DEPTH.lightPool);
    this.addStaticCollider(x, y - 40, 168, 72);
  }

  placeStall(x, y, textureKey, interactConfig) {
    this.add.image(x, y, textureKey).setOrigin(0.5, 0.9).setDepth(DEPTH.actors + y);
    this.add
      .image(x, y - 24, 'glow-warm')
      .setScale(1.3, 0.85)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.45)
      .setDepth(DEPTH.lightPool);
    this.addStaticCollider(x, y - 36, 164, 68);
    if (interactConfig) {
      this.registerInteractable({
        x,
        y: y + 20,
        radius: interactConfig.radius || 90,
        prompt: interactConfig.prompt,
        action: interactConfig.action,
        badgeText: interactConfig.badgeText,
        badgeColor: interactConfig.badgeColor,
      });
    }
  }

  buildSouthToriiEntrance() {
    const cx = 1120;
    const gateY = 1230;
    this.add.image(cx, gateY, 'torii-gate').setOrigin(0.5, 0.92).setDepth(DEPTH.actors + gateY + 60);
    this.add
      .image(cx, gateY - 8, 'glow-red')
      .setScale(1.8, 0.95)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.32)
      .setDepth(DEPTH.lightPool);
    this.addStaticCollider(cx - 72, gateY - 12, 24, 24);
    this.addStaticCollider(cx + 72, gateY - 12, 24, 24);
  }

  buildLanternStrings() {
    const cable = this.add.graphics().setDepth(DEPTH.overhead - 10);
    cable.lineStyle(2, 0x261d24, 0.92);

    const strings = [
      { leftX: 880, rightX: 1360, y: 630, count: 6 },
      { leftX: 880, rightX: 1360, y: 1120, count: 6 },
      { leftX: 300, rightX: 760, y: 920, count: 5 },
      { leftX: 1480, rightX: 1940, y: 920, count: 5 },
      { leftX: 920, rightX: 1320, y: 1410, count: 5 },
    ];

    for (const s of strings) {
      cable.beginPath();
      cable.moveTo(s.leftX, s.y - 44);
      cable.lineTo((s.leftX + s.rightX) / 2, s.y - 34);
      cable.lineTo(s.rightX, s.y - 44);
      cable.strokePath();

      for (const px of [s.leftX, s.rightX]) {
        this.add.image(px, s.y + 34, 'lantern-post').setOrigin(0.5, 0.96).setDepth(DEPTH.actors + s.y + 34);
        this.addStaticCollider(px, s.y + 24, 14, 14);
      }

      for (let i = 0; i < s.count; i++) {
        const t = (i + 0.5) / s.count;
        const lx = Phaser.Math.Linear(s.leftX + 16, s.rightX - 16, t);
        const ly = s.y - 42 + Math.sin(t * Math.PI) * 10;
        const sprite = this.add.image(lx, ly, 'lantern-red').setOrigin(0.5, 0.08).setDepth(DEPTH.overhead);
        const glow = this.add
          .image(lx, ly + 42, 'glow-warm')
          .setScale(0.7, 0.52)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.55)
          .setDepth(DEPTH.lightPool);
        this.swayingLanterns.push({ sprite, glow, phase: i * 0.8 + s.y * 0.01 });
      }
    }
  }

  buildStoneLanterns() {
    const spots = [
      [980, 560], [1260, 560],
      [980, 1295], [1260, 1295],
      [1520, 250], [1880, 250],
      [810, 825], [1425, 825],
      [250, 960], [2020, 960],
    ];
    for (const [x, y] of spots) {
      this.add.image(x, y, 'lantern-stone').setOrigin(0.5, 0.9).setDepth(DEPTH.actors + y);
      this.add
        .image(x, y - 16, 'glow-warm')
        .setScale(0.85, 0.6)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.65)
        .setDepth(DEPTH.lightPool);
      this.addStaticCollider(x, y - 6, 26, 18);
    }
  }

  buildTreesAndBorder() {
    const trees = [
      // Outer west forest
      [110, 320, 'pine'], [140, 490, 'sakura'], [100, 680, 'pine'],
      [110, 980, 'pine'], [140, 1240, 'sakura'], [240, 1410, 'pine'],
      // Outer east forest
      [2120, 320, 'pine'], [2090, 490, 'sakura'], [2130, 680, 'pine'],
      [2110, 980, 'pine'], [2090, 1240, 'sakura'], [1980, 1410, 'pine'],
      // South forest framing entrance
      [480, 1430, 'pine'], [680, 1410, 'sakura'], [880, 1430, 'pine'],
      [1360, 1430, 'pine'], [1560, 1410, 'sakura'], [1760, 1430, 'pine'],
      // Shrine & garden sakura highlights
      [860, 440, 'sakura'], [1380, 440, 'sakura'],
      [780, 1220, 'sakura'], [1460, 1220, 'sakura'],
      [1820, 560, 'pine'], [1980, 620, 'sakura'],
      [250, 560, 'pine'], [530, 620, 'sakura'],
    ];

    for (const [x, y, type] of trees) {
      this.add
        .image(x, y, type === 'sakura' ? 'tree-sakura' : 'tree-pine')
        .setOrigin(0.5, 0.9)
        .setDepth(DEPTH.actors + y);
      if (type === 'sakura') {
        this.add
          .image(x, y - 54, 'glow-sakura')
          .setScale(1.1)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.42)
          .setDepth(DEPTH.lightPool);
      }
      this.addStaticCollider(x, y - 10, 32, 20);
    }
  }

  buildCoins() {
    const spots = [
      // Entrance trail
      [1080, 1260], [1160, 1200], [1120, 1110],
      // Central plaza
      [960, 880], [1280, 880], [1120, 740],
      // West Game Alley
      [720, 910], [490, 910], [390, 600], [440, 340],
      // East Food & Wish Garden
      [1480, 910], [1740, 910], [1900, 980], [1700, 560],
      // North road & pier
      [820, 330], [1400, 330], [1640, 220], [1760, 220],
    ];

    spots.forEach(([x, y], idx) => {
      const id = `coin-${idx}`;
      if (gameState.collectedCoinIds.includes(id)) return;
      const coin = this.add.image(x, y, 'item-coin').setDepth(DEPTH.actors + y);
      coin.coinId = id;
      coin.baseY = y;
      coin.phase = idx * 0.7;
      this.coinPickups.push(coin);
    });
  }

  collectCoin(coin) {
    coin.setActive(false).setVisible(false);
    gameState.collectedCoinIds.push(coin.coinId);
    addCoins(5);
    addScore(10);
    sound.coin();

    const pop = this.add
      .text(coin.x, coin.y - 12, '+5', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffe07a',
        stroke: '#1b1422',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overhead + 20);
    this.tweens.add({
      targets: pop,
      y: pop.y - 28,
      alpha: 0,
      duration: 680,
      onComplete: () => pop.destroy(),
    });
  }

  buildNpcs() {
    const defs = [
      {
        name: 'Hana (Festival Guide)',
        textureKey: 'npc-guide',
        x: 1205,
        y: 1295,
        dialogues: [
          'Welcome to Yoru Matsuri! Collect 5 magical charms to unlock the grand seaside fireworks finale.',
          'West Alley has Goldfish Catching & Shooting Gallery. East Garden has the Food Stall & Wish Tree. The Shrine is straight North!',
        ],
      },
      {
        name: 'Miko (Shrine Maiden)',
        textureKey: 'npc-miko',
        x: 1225,
        y: 485,
        dialogues: [
          'Greetings, traveler. Offer 50 festival coins at the offering box to receive the sacred Kagura Charm.',
          'Need more coins? Pick up gleaming coins along the streets or win rewards at the mini-game stalls!',
        ],
      },
      {
        name: 'Kenji (Stroll Visitor)',
        textureKey: 'npc-visitor-a',
        x: 920,
        y: 860,
        patrol: [{ x: 920, y: 860 }, { x: 1320, y: 860 }, { x: 1320, y: 1030 }, { x: 920, y: 1030 }],
        speed: 52,
        dialogues: [
          'The taiko plaza looks magical tonight! Did you try the goldfish scoop stall yet?',
          'I heard a wish hung on the Tanabata bamboo tree glows beneath the stars.',
        ],
      },
      {
        name: 'Aoi (Stroll Visitor)',
        textureKey: 'npc-visitor-b',
        x: 680,
        y: 930,
        patrol: [{ x: 680, y: 930 }, { x: 320, y: 930 }],
        speed: 48,
        dialogues: [
          'Goldfish move quickly, so scoop calmly before your paper poi tears!',
          'The golden targets in Shateki are worth the most points.',
        ],
      },
      {
        name: 'Ren (Food Lover)',
        textureKey: 'npc-vendor',
        x: 1460,
        y: 940,
        patrol: [{ x: 1460, y: 940 }, { x: 1810, y: 940 }],
        speed: 46,
        dialogues: [
          'The Yatai takoyaki smells amazing! Help serve 4 guests cleanly to win the Nori Charm.',
          'After gathering every charm, follow the lanterns north-east to the Fireworks Pier!',
        ],
      },
    ];

    for (const def of defs) {
      const npc = new Npc(this, def);
      this.npcs.push(npc);
      // NPCs are interactable if player approaches & presses E
      this.interactables.push({
        x: npc.x,
        y: npc.y,
        radius: 62,
        prompt: `Press <kbd>E</kbd> to talk to ${npc.name.split(' ')[0]}`,
        action: () =>
          openDialogueModal({
            speaker: npc.name,
            text: npc.getNextDialogue(),
          }),
        npcRef: npc,
      });
    }

    // Keep interactable coordinates synced for patrolling NPCs
    this.syncNpcInteractables = () => {
      for (const item of this.interactables) {
        if (item.npcRef) {
          item.x = item.npcRef.x;
          item.y = item.npcRef.y;
        }
      }
    };
    this.events.on('postupdate', this.syncNpcInteractables);
  }

  buildAmbientPetals() {
    this.add
      .particles(0, 0, 'petal', {
        x: { min: 0, max: WORLD.width },
        y: { min: 80, max: WORLD.height - 60 },
        speedX: { min: -28, max: -10 },
        speedY: { min: 14, max: 32 },
        rotate: { min: 0, max: 360 },
        scale: { start: 0.72, end: 0.42 },
        alpha: { start: 0.85, end: 0 },
        lifespan: 6800,
        frequency: 240,
        maxParticles: 34,
      })
      .setDepth(DEPTH.particles);
  }

  buildMiniMap() {
    const mapW = 132;
    const mapH = Math.round((WORLD.height / WORLD.width) * mapW);
    const padX = GAME_CONFIG.width - mapW - 14;
    const padY = GAME_CONFIG.height - mapH - 42;

    this.mmBox = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.prompt);
    this.mmBox.fillStyle(0x0c1124, 0.78);
    this.mmBox.fillRoundedRect(padX, padY, mapW, mapH, 6);
    this.mmBox.lineStyle(1, 0xffd470, 0.45);
    this.mmBox.strokeRoundedRect(padX, padY, mapW, mapH, 6);

    const sx = mapW / WORLD.width;
    const sy = mapH / WORLD.height;
    // Key destination dots on minimap
    const landmarks = [
      { x: 590, y: 815, c: 0x78d2ff }, // Goldfish
      { x: 350, y: 815, c: 0xff8678 }, // Shooting
      { x: 1570, y: 815, c: 0xffb86b }, // Food
      { x: 1900, y: 835, c: 0x7cc6fe }, // Wish Tree
      { x: 1120, y: 430, c: 0xffd470 }, // Shrine
      { x: 1700, y: 145, c: 0xff62a8 }, // Fireworks Pier
    ];
    for (const l of landmarks) {
      this.mmBox.fillStyle(l.c, 0.95);
      this.mmBox.fillCircle(padX + l.x * sx, padY + l.y * sy, 3);
    }

    this.mmMeta = { padX, padY, sx, sy };
    this.mmPlayerDot = this.add
      .circle(padX + 10, padY + 10, 3.2, 0xffffff)
      .setScrollFactor(0)
      .setDepth(DEPTH.prompt + 1);
  }

  updateMinimap() {
    if (!this.mmPlayerDot) return;
    this.mmPlayerDot.setPosition(
      this.mmMeta.padX + this.player.x * this.mmMeta.sx,
      this.mmMeta.padY + this.player.y * this.mmMeta.sy
    );
  }
}
