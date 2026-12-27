import * as THREE from 'three';
import './style.css';
import { RENDER_CONFIG, WORLD_BOUNDS } from './config.js';
import { CollisionWorld } from './core/collisions.js';
import { PerfMonitor } from './core/perfMonitor.js';
import {
  acceptQuest,
  addCoins,
  addScore,
  allCharms,
  claimQuest,
  collectHidden,
  getQuestForNpc,
  loadGame,
  recomputeQuestProgress,
  resetState,
  saveGame,
  state,
} from './core/gameState.js';
import { sound } from './core/sound.js';
import { Player3D } from './entities/Player.js';
import { FollowCamera } from './entities/FollowCamera.js';
import { buildFestivalWorld } from './world/festivalWorld.js';
import { GoldfishGame3D } from './minigames/GoldfishGame3D.js';
import { ShootingGame3D } from './minigames/ShootingGame3D.js';
import { FoodGame3D } from './minigames/FoodGame3D.js';
import { FireworksShow3D } from './minigames/FireworksShow3D.js';
import { createHud3D } from './ui/hud3d.js';
import { showMainMenu, showSettingsModal } from './ui/mainMenu.js';
import { createMiniMap } from './ui/miniMap.js';
import { openConfirmModal, openInventoryDrawer, openShopModal } from './ui/shopAndInventory.js';

function init() {
  const container = document.getElementById('game-container');
  container.innerHTML = '';

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    RENDER_CONFIG.fov,
    16 / 9,
    RENDER_CONFIG.near,
    RENDER_CONFIG.far
  );

  let activeMini = null;
  let cinematicTime = 0;
  let inCinematic = false;
  let saveTimer = 0;

  function applyResize() {
    const rect = container.getBoundingClientRect();
    const cssW = Math.max(320, rect.width);
    const cssH = Math.max(180, rect.height);
    const rawDpr = Math.min(window.devicePixelRatio || 1, RENDER_CONFIG.maxPixelRatio);
    const scale = Math.min(1, RENDER_CONFIG.maxWidth / (cssW * rawDpr), RENDER_CONFIG.maxHeight / (cssH * rawDpr));

    renderer.setPixelRatio(rawDpr * scale);
    renderer.setSize(cssW, cssH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const aspect = cssW / cssH;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    if (activeMini?.camera) {
      activeMini.camera.aspect = aspect;
      activeMini.camera.updateProjectionMatrix();
    }
  }
  applyResize();
  window.addEventListener('resize', applyResize);

  const collisions = new CollisionWorld(WORLD_BOUNDS);
  const world = buildFestivalWorld(scene, collisions);
  const player = new Player3D(scene, collisions);
  const followCam = new FollowCamera(camera, renderer.domElement, collisions);
  const fireworks = new FireworksShow3D(scene);
  const perf = new PerfMonitor(renderer);
  const miniMap = createMiniMap();

  const hudBadge = document.querySelector('.hud-badge');
  const camPanel = document.querySelector('.cam-panel');
  const controlsBar = document.querySelector('.hud-controls');
  const sensInput = document.getElementById('cam-sens');
  const sensVal = document.getElementById('cam-sens-val');
  const resetBtn = document.getElementById('cam-reset');
  const camReadout = document.getElementById('cam-readout');
  const elYaw = document.getElementById('cam-yaw');
  const elPitch = document.getElementById('cam-pitch');
  const elZoom = document.getElementById('cam-zoom');

  function applySensitivityUI(v) {
    followCam.setSensitivity(v);
    state.camSensitivity = v;
    if (sensInput) sensInput.value = String(v);
    if (sensVal) sensVal.textContent = `${v.toFixed(1)}×`;
  }

  function setUiMode(mode) {
    if (mode !== 'explore') player.clearInput();
    const showExplore = mode === 'explore';
    const showHudRoot = mode === 'explore' || mode === 'modal' || mode === 'paused' || mode === 'fireworks';
    hud.setRootVisible(showHudRoot);
    hud.setExploreVisible(showExplore);
    miniMap.setVisible(showExplore);
    if (hudBadge) hudBadge.style.display = mode === 'menu' || mode === 'minigame' ? 'none' : 'block';
    if (camPanel) camPanel.style.display = showExplore ? 'flex' : 'none';
    if (controlsBar) controlsBar.style.display = showExplore ? 'block' : 'none';
  }

  function syncCoinsAndWishesFromState() {
    world.coins.forEach((c) => {
      c.mesh.visible = !state.collectedCoins.has(c.id);
    });
    world.hidden.forEach((h) => {
      h.mesh.visible = !state.hiddenFound.includes(h.id);
    });
    const strips = world.wishTree?.userData?.wishStrips;
    if (strips) {
      while (strips.children.length > 5) strips.remove(strips.children[strips.children.length - 1]);
      state.wishes.forEach((w, idx) => world.addWishVisual(w.color, idx));
    }
    player.position.set(state.playerPos.x, 0, state.playerPos.z);
    player.syncCosmetics(state.equippedCosmetics);
    applySensitivityUI(state.camSensitivity);
  }

  function openBag() {
    if (state.mode !== 'explore') return;
    state.mode = 'modal';
    setUiMode('modal');
    openInventoryDrawer({
      onCosmeticsChanged: () => player.syncCosmetics(state.equippedCosmetics),
      onClose: () => {
        state.mode = 'explore';
        setUiMode('explore');
      },
    });
  }

  function checkFireworksReady() {
    if (allCharms() && !state.fireworksNotified) {
      state.fireworksNotified = true;
      saveGame();
      sound.charm();
      hud.toast('All 5 charms gathered! Visit Wish Tree or Seaside Pier [F]!', true);
    }
  }

  function launchMiniGame(id) {
    if (activeMini) {
      activeMini.dispose();
      activeMini = null;
    }
    state.mode = id;
    followCam.stopOrbit();
    setUiMode('minigame');
    hud.setPrompt('');

    const onExit = (result) => {
      activeMini?.dispose();
      activeMini = null;
      state.mode = 'modal';
      setUiMode('modal');
      hud.showResult(result, () => {
        state.mode = 'explore';
        setUiMode('explore');
        if (result.charmUnlocked) hud.showCharmCelebration(result.charmUnlocked);
        checkFireworksReady();
      });
    };

    if (id === 'goldfish') activeMini = new GoldfishGame3D(renderer.domElement, onExit);
    else if (id === 'shooting') activeMini = new ShootingGame3D(renderer.domElement, onExit);
    else if (id === 'food') activeMini = new FoodGame3D(renderer.domElement, onExit);

    if (activeMini?.camera) {
      activeMini.camera.aspect = camera.aspect;
      activeMini.camera.updateProjectionMatrix();
    }
  }

  function startFireworksFinale() {
    if (activeMini) {
      activeMini.dispose();
      activeMini = null;
    }
    document.getElementById('modal3d')?.remove();
    document.getElementById('dialogue3d')?.remove();

    state.finaleCompleted = true;
    state.mode = 'fireworks';
    inCinematic = true;
    cinematicTime = 0;
    followCam.stopOrbit();
    setUiMode('fireworks');

    // Move player to the scenic Seaside Fireworks Pier overlooking the ocean bay
    player.position.set(30.2, 0, -12.0);
    player.group.rotation.y = Math.PI / 2;
    state.playerPos = { x: 30.2, z: -12.0 };
    saveGame();

    sound.unlock();
    sound.finaleFanfare();
    fireworks.start();

    hud.showFinaleCard({
      onExplore: () => {
        inCinematic = false;
        state.mode = 'explore';
        setUiMode('explore');
        followCam.targetYaw = -Math.PI / 2;
        followCam.targetPitch = 0.1;
        followCam.targetDistance = 10.5;
      },
      onReplay: () => {
        inCinematic = false;
        fireworks.stop();
        resetState({ wipeSave: true });
        syncCoinsAndWishesFromState();
        followCam.reset();
        state.mode = 'explore';
        setUiMode('explore');
        hud.toast('New festival begun beneath the stars!', true);
      },
    });
  }

  function openPause() {
    if (state.mode !== 'explore') return;
    state.mode = 'paused';
    followCam.stopOrbit();
    setUiMode('paused');
    hud.showPauseMenu({
      onResume: () => {
        state.mode = 'explore';
        setUiMode('explore');
      },
      onSettings: () => {
        showSettingsModal({
          onSensitivityChange: applySensitivityUI,
          onClose: () => {
            state.mode = 'explore';
            openPause();
          },
        });
      },
      onMainMenu: () => {
        state.playerPos = { x: player.position.x, z: player.position.z };
        saveGame();
        openMenu();
      },
      onRestart: () => {
        openConfirmModal({
          title: 'Reset All Progress?',
          message: 'This clears your coins, charms, quests, cosmetics, and wishes permanently.',
          confirmLabel: 'Reset Festival',
          onConfirm: () => {
            fireworks.stop();
            resetState({ wipeSave: true });
            syncCoinsAndWishesFromState();
            followCam.reset();
            state.mode = 'explore';
            setUiMode('explore');
            hud.toast('Restarted festival journey.');
          },
          onCancel: () => {
            state.mode = 'explore';
            openPause();
          },
        });
      },
    });
  }

  function openMenu() {
    inCinematic = false;
    fireworks.stop();
    state.mode = 'menu';
    setUiMode('menu');
    showMainMenu({
      onSensitivityChange: applySensitivityUI,
      onPlay: () => {
        resetState({ wipeSave: true });
        syncCoinsAndWishesFromState();
        followCam.reset();
        state.mode = 'explore';
        setUiMode('explore');
        hud.toast('Welcome to Yoru Matsuri! Collect all 5 magical charms!', true);
      },
      onContinue: () => {
        const res = loadGame();
        syncCoinsAndWishesFromState();
        state.mode = 'explore';
        setUiMode('explore');
        if (res.corrupted) {
          hud.toast('Previous save was corrupted — started fresh safely.');
        } else {
          hud.toast(`Welcome back! Charms: ${state.charms.length}/5 · Relics: ${state.hiddenFound.length}/5`, true);
        }
      },
    });
  }

  // Click sky during active fireworks show to launch extra 3D bursts over the sea
  renderer.domElement.addEventListener('mousedown', (e) => {
    if (!fireworks.active || e.button !== 0) return;
    if (state.mode === 'explore' || state.mode === 'fireworks') {
      fireworks.launchOverSea();
    }
  });

  const hud = createHud3D({
    onOpenBag: openBag,
    onOpenPause: openPause,
    onStartFireworks: startFireworksFinale,
    onReplayMini: (id) => launchMiniGame(id),
  });

  let nearestSpot = null;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyP') perf.toggle();

    if (e.code === 'Escape') {
      if (state.mode === 'explore') {
        openPause();
      } else if (state.mode === 'paused') {
        document.getElementById('modal3d')?.remove();
        document.getElementById('settings-modal')?.remove();
        state.mode = 'explore';
        setUiMode('explore');
      } else if (state.mode === 'modal') {
        document.getElementById('modal3d')?.remove();
        document.getElementById('dialogue3d')?.remove();
        state.mode = 'explore';
        setUiMode('explore');
      }
      return;
    }

    if (e.code === 'KeyI') {
      if (state.mode === 'explore') {
        openBag();
      } else if (state.mode === 'modal' && document.querySelector('.inv-tabs')) {
        document.getElementById('modal3d')?.remove();
        state.mode = 'explore';
        setUiMode('explore');
      }
      return;
    }

    if (e.code === 'KeyF' && allCharms() && state.mode === 'explore') {
      startFireworksFinale();
      return;
    }

    if (e.code === 'KeyE' && state.mode === 'modal' && document.getElementById('dialogue3d')) {
      document.getElementById('dialogue3d')?.remove();
      state.mode = 'explore';
      setUiMode('explore');
      return;
    }

    if (e.code === 'KeyE' && state.mode === 'explore' && nearestSpot) {
      e.preventDefault();
      sound.click();
      if (nearestSpot.id === 'goldfish' || nearestSpot.id === 'shooting' || nearestSpot.id === 'food') {
        launchMiniGame(nearestSpot.id);
      } else if (nearestSpot.id === 'shop') {
        state.mode = 'modal';
        setUiMode('modal');
        openShopModal({
          onCosmeticsChanged: () => player.syncCosmetics(state.equippedCosmetics),
          onClose: () => {
            state.mode = 'explore';
            setUiMode('explore');
          },
        });
      } else if (nearestSpot.id === 'wish') {
        state.mode = 'modal';
        setUiMode('modal');
        hud.showWishModal({
          onHung: ({ color, unlocked }) => {
            world.addWishVisual(color, state.wishes.length - 1);
            state.mode = 'explore';
            setUiMode('explore');
            if (unlocked) hud.showCharmCelebration('Hoshi Charm (星)');
            else hud.toast('Wish tied to the seaside bamboo tree!');
            checkFireworksReady();
          },
          onCeremony: ({ color }) => {
            world.addWishVisual(color, state.wishes.length - 1);
            startFireworksFinale();
          },
          onClose: () => {
            state.mode = 'explore';
            setUiMode('explore');
          },
        });
      } else if (nearestSpot.id === 'pier') {
        if (!state.pierVisited) {
          state.pierVisited = true;
          recomputeQuestProgress();
          saveGame();
        }
        if (allCharms()) {
          startFireworksFinale();
        } else {
          hud.toast(`Gather all 5 charms (${state.charms.length}/5) to unlock Seaside Fireworks!`);
          fireworks.launchOverSea();
        }
      } else if (nearestSpot.id === 'npc' && nearestSpot.npc) {
        const npc = nearestSpot.npc;
        const qDef = getQuestForNpc(npc.name);
        const qs = qDef ? state.quests[qDef.id] : null;
        let dialogueText = npc.nextLine().replace(/^[^:]+:\s*"|"\s*$/g, '');
        let actionLabel = null;
        let onAction = null;

        if (qDef && qs?.status === 'available') {
          dialogueText = `Quest "${qDef.title}": ${qDef.desc} (Reward: +${qDef.rewardCoins} coins & ${qDef.rewardItem.name})`;
          actionLabel = 'Accept Quest';
          onAction = () => {
            acceptQuest(qDef.id);
            state.mode = 'explore';
            setUiMode('explore');
            hud.toast(`Accepted Quest: ${qDef.title}!`, true);
          };
        } else if (qDef && qs?.status === 'ready') {
          dialogueText = `Amazing work! Here is your reward for "${qDef.title}"!`;
          actionLabel = `Claim +${qDef.rewardCoins} Coins`;
          onAction = () => {
            const claimed = claimQuest(qDef.id);
            sound.charm();
            state.mode = 'explore';
            setUiMode('explore');
            if (claimed) hud.showCharmCelebration(`${claimed.rewardItem.icon} ${claimed.rewardItem.name}`);
          };
        }

        state.mode = 'modal';
        setUiMode('modal');
        hud.showDialogue({
          speaker: npc.name,
          robeColor: npc.robeHex,
          obiColor: npc.obiHex,
          text: dialogueText,
          actionLabel,
          onAction,
          onClose: () => {
            state.mode = 'explore';
            setUiMode('explore');
          },
        });
      } else if (nearestSpot.id === 'shrine') {
        state.mode = 'modal';
        setUiMode('modal');
        hud.showShrineModal({
          onBlessed: (unlocked) => {
            state.mode = 'explore';
            setUiMode('explore');
            if (unlocked) hud.showCharmCelebration('Kagura Charm (神)');
            checkFireworksReady();
          },
          onLaunchFireworks: startFireworksFinale,
          onClose: () => {
            state.mode = 'explore';
            setUiMode('explore');
          },
        });
      }
    }
  });

  if (sensInput && sensVal) {
    sensInput.addEventListener('input', () => {
      const value = Number(sensInput.value);
      applySensitivityUI(value);
      saveGame();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => followCam.reset());
  }
  const padModeBtn = document.getElementById('cam-pad-mode');
  if (padModeBtn) {
    padModeBtn.addEventListener('click', () => {
      const next = !followCam.trackpadOrbit;
      followCam.setTrackpadOrbit(next);
      padModeBtn.textContent = next ? '2-Finger: Orbit' : '2-Finger: Zoom';
    });
  }

  window.yoruMatsuri3D = {
    player,
    followCam,
    renderer,
    collisions,
    launchMiniGame,
    startFireworksFinale,
    state,
    getPosition: () => ({
      x: Number(player.position.x.toFixed(2)),
      y: Number(player.position.y.toFixed(2)),
      z: Number(player.position.z.toFixed(2)),
    }),
  };

  // Start on the animated Main Menu floating over the live 3D village!
  openMenu();

  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now * 0.001;

    if (activeMini) {
      activeMini.update(dt, elapsed);
      renderer.render(activeMini.scene, activeMini.camera);
      perf.update(dt);
      return;
    }

    if (state.mode === 'menu') {
      // Gentle scenic camera drift framing Torii Gate, Lantern Avenue & Shrine
      camera.position.set(Math.sin(elapsed * 0.2) * 5.2, 5.2 + Math.sin(elapsed * 0.14) * 0.6, 15.5);
      camera.lookAt(0, 3.2, -16);
      world.update(elapsed, dt);
      renderer.render(scene, camera);
      perf.update(dt);
      return;
    }

    if (inCinematic) {
      // Smooth cinematic sweep framing the Seaside Torii Pier & Fireworks over the Ocean Bay
      cinematicTime += dt;
      const sweep = Math.sin(cinematicTime * 0.28) * 5.5;
      camera.position.set(22.0 + Math.cos(cinematicTime * 0.18) * 2.2, 6.2 + Math.sin(cinematicTime * 0.25) * 1.1, -12 + sweep);
      camera.lookAt(46, 12.5, -13);
      world.update(elapsed, dt);
      fireworks.update(dt);
      renderer.render(scene, camera);
      perf.update(dt);
      return;
    }

    if (state.mode === 'explore') {
      player.update(dt, followCam.yaw);

      // Subtle dynamic FOV boost when sprinting with Shift
      const targetFov = player.isSprintingNow ? RENDER_CONFIG.fov + 4.0 : RENDER_CONFIG.fov;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }

      // Periodic autosave of player position every 5s
      saveTimer += dt;
      if (saveTimer > 5) {
        saveTimer = 0;
        state.playerPos = { x: player.position.x, z: player.position.z };
        saveGame();
      }

      for (const c of world.coins) {
        if (!c.mesh.visible) continue;
        const d = Math.hypot(player.position.x - c.x, player.position.z - c.z);
        if (d < 1.35) {
          c.mesh.visible = false;
          state.collectedCoins.add(c.id);
          addCoins(5);
          addScore(10);
          sound.coin();
          hud.toast('+5 Festival Coins!', true);
        }
      }

      for (const h of world.hidden) {
        if (!h.mesh.visible) continue;
        const d = Math.hypot(player.position.x - h.x, player.position.z - h.z);
        if (d < 1.65) {
          const found = collectHidden(h.id);
          if (found) {
            h.mesh.visible = false;
            sound.charm();
            hud.showCharmCelebration(`${found.icon} ${found.name} (+20 coins)`);
          }
        }
      }

      nearestSpot = null;
      let bestD = Infinity;
      for (const s of world.interactables) {
        const d = Math.hypot(player.position.x - s.x, player.position.z - s.z);
        if (d < s.radius && d < bestD) {
          bestD = d;
          nearestSpot = s;
        }
      }
      hud.setPrompt(nearestSpot ? nearestSpot.prompt : '');
      miniMap.update(player.position.x, player.position.z);
    }

    followCam.update(dt, player.position);
    world.update(elapsed, dt);
    fireworks.update(dt);

    if (elYaw && elPitch && elZoom) {
      const a = followCam.getAngles();
      elYaw.textContent = `${a.yawDeg}°`;
      elPitch.textContent = `${a.pitchDeg}°`;
      elZoom.textContent = `${a.distance.toFixed(1)}m`;
      camReadout?.classList.toggle('active', a.orbiting);
    }

    renderer.render(scene, camera);
    perf.update(dt);
  }
  requestAnimationFrame(animate);
}

init();
