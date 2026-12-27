import { CHARMS, HIDDEN_COLLECTIBLES, QUEST_DEFS, SHOP_ITEMS } from '../config.js';

const SAVE_KEY = 'yoru-matsuri-3d-save';
const LEGACY_V1_KEY = 'yoru-matsuri-3d-save-v1';
const SAVE_VERSION = 2;
const listeners = new Set();

function makeInitial() {
  const quests = {};
  for (const q of QUEST_DEFS) {
    quests[q.id] = { status: 'available', progress: 0 }; // available | active | ready | completed
  }
  return {
    version: SAVE_VERSION,
    coins: 25,
    score: 0,
    charms: [],
    collectedCoins: new Set(),
    hiddenFound: [], // array of HIDDEN_COLLECTIBLES ids
    inventory: [
      { id: 'k-ticket', name: 'Festival Pass', icon: '🎟️', desc: 'Your stamped entry pass for Yoru Matsuri.' },
    ],
    ownedCosmetics: [], // array of SHOP_ITEMS ids
    equippedCosmetics: [], // subset currently visible on Player3D
    quests,
    pierVisited: false,
    wishes: [],
    bests: { goldfish: 0, shooting: 0, food: 0 },
    playerPos: { x: 0, z: 14 },
    mode: 'menu',
    muted: false,
    musicEnabled: true,
    camSensitivity: 1.0,
    fireworksNotified: false,
    finaleCompleted: false,
  };
}

export const state = makeInitial();

function readRawSave() {
  try {
    return window.localStorage.getItem(SAVE_KEY) || window.localStorage.getItem(LEGACY_V1_KEY);
  } catch {
    return null;
  }
}

export function getSaveSummary() {
  const raw = readRawSave();
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    return {
      charms: Array.isArray(data.charms) ? data.charms.length : 0,
      score: Math.max(0, Number(data.score) || 0),
      coins: Math.max(0, Number(data.coins) || 0),
    };
  } catch {
    // Corrupted save data — handle safely
    return null;
  }
}

export function saveGame() {
  try {
    const payload = {
      version: SAVE_VERSION,
      coins: state.coins,
      score: state.score,
      charms: state.charms,
      collectedCoins: Array.from(state.collectedCoins),
      hiddenFound: state.hiddenFound,
      inventory: state.inventory,
      ownedCosmetics: state.ownedCosmetics,
      equippedCosmetics: state.equippedCosmetics,
      quests: state.quests,
      pierVisited: state.pierVisited,
      wishes: state.wishes,
      bests: state.bests,
      playerPos: state.playerPos,
      muted: state.muted,
      musicEnabled: state.musicEnabled,
      camSensitivity: state.camSensitivity,
      fireworksNotified: state.fireworksNotified,
      finaleCompleted: state.finaleCompleted,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Storage full or restricted
  }
}

export function loadGame() {
  const raw = readRawSave();
  if (!raw) return { ok: false, corrupted: false };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') throw new Error('Invalid save shape');

    const base = makeInitial();
    const validCharmIds = new Set(CHARMS.map((c) => c.id));
    const validHiddenIds = new Set(HIDDEN_COLLECTIBLES.map((h) => h.id));
    const validShopIds = new Set(SHOP_ITEMS.map((s) => s.id));

    state.version = SAVE_VERSION;
    state.coins = Number.isFinite(Number(data.coins)) ? Math.max(0, Math.floor(Number(data.coins))) : 25;
    state.score = Number.isFinite(Number(data.score)) ? Math.max(0, Math.floor(Number(data.score))) : 0;
    state.charms = Array.isArray(data.charms)
      ? [...new Set(data.charms.filter((id) => validCharmIds.has(id)))]
      : [];
    state.collectedCoins = new Set(
      Array.isArray(data.collectedCoins) ? data.collectedCoins.filter((x) => typeof x === 'string') : []
    );
    state.hiddenFound = Array.isArray(data.hiddenFound)
      ? [...new Set(data.hiddenFound.filter((id) => validHiddenIds.has(id)))]
      : [];
    state.inventory = Array.isArray(data.inventory) && data.inventory.length
      ? data.inventory.filter((i) => i && typeof i.id === 'string' && typeof i.name === 'string')
      : base.inventory;
    state.ownedCosmetics = Array.isArray(data.ownedCosmetics)
      ? [...new Set(data.ownedCosmetics.filter((id) => validShopIds.has(id)))]
      : [];
    state.equippedCosmetics = Array.isArray(data.equippedCosmetics)
      ? [...new Set(data.equippedCosmetics.filter((id) => state.ownedCosmetics.includes(id)))]
      : [];

    state.quests = base.quests;
    if (data.quests && typeof data.quests === 'object') {
      for (const q of QUEST_DEFS) {
        const saved = data.quests[q.id];
        if (saved && ['available', 'active', 'ready', 'completed'].includes(saved.status)) {
          state.quests[q.id] = {
            status: saved.status,
            progress: Math.max(0, Math.min(q.goal, Number(saved.progress) || 0)),
          };
        }
      }
    }

    state.pierVisited = Boolean(data.pierVisited);
    state.wishes = Array.isArray(data.wishes)
      ? data.wishes.filter((w) => w && typeof w.text === 'string' && typeof w.color === 'string')
      : [];
    state.bests = {
      goldfish: Math.max(0, Number(data.bests?.goldfish) || 0),
      shooting: Math.max(0, Number(data.bests?.shooting) || 0),
      food: Math.max(0, Number(data.bests?.food) || 0),
    };
    if (data.playerPos && Number.isFinite(Number(data.playerPos.x)) && Number.isFinite(Number(data.playerPos.z))) {
      state.playerPos = { x: Number(data.playerPos.x), z: Number(data.playerPos.z) };
    }
    state.muted = Boolean(data.muted);
    state.musicEnabled = data.musicEnabled !== undefined ? Boolean(data.musicEnabled) : true;
    state.camSensitivity = Math.min(2.5, Math.max(0.3, Number(data.camSensitivity) || 1.0));
    state.fireworksNotified = Boolean(data.fireworksNotified);
    state.finaleCompleted = Boolean(data.finaleCompleted);

    recomputeQuestProgress();
    notify(false);
    return { ok: true, corrupted: false };
  } catch {
    // Safely recover from corrupted save data
    clearSave();
    resetState({ wipeSave: false });
    return { ok: false, corrupted: true };
  }
}

export function clearSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
    window.localStorage.removeItem(LEGACY_V1_KEY);
  } catch {
    // Safe ignore
  }
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify(persist = true) {
  if (persist && state.mode !== 'menu') saveGame();
  for (const fn of listeners) fn(state);
}

export function resetState({ wipeSave = false } = {}) {
  const keepAudio = { muted: state.muted, musicEnabled: state.musicEnabled, camSensitivity: state.camSensitivity };
  const next = makeInitial();
  Object.assign(state, next, keepAudio);
  if (wipeSave) clearSave();
  notify(false);
}

export function addCoins(n) {
  state.coins = Math.max(0, state.coins + n);
  notify();
}

export function spendCoins(n) {
  if (state.coins < n) return false;
  state.coins -= n;
  notify();
  return true;
}

export function addScore(n) {
  state.score += n;
  notify();
}

export function addInventoryItem(item) {
  if (!item || state.inventory.some((i) => i.id === item.id)) return false;
  state.inventory.push(item);
  notify();
  return true;
}

export function hasCharm(id) {
  return state.charms.includes(id);
}

export function unlockCharm(id) {
  if (hasCharm(id)) return false;
  state.charms.push(id);
  state.score += 150;
  recomputeQuestProgress();
  notify();
  return true;
}

export function allCharms() {
  return state.charms.length >= CHARMS.length;
}

// ===== HIDDEN COLLECTIBLES =====
export function collectHidden(id) {
  if (state.hiddenFound.includes(id)) return null;
  const def = HIDDEN_COLLECTIBLES.find((h) => h.id === id);
  if (!def) return null;
  state.hiddenFound.push(id);
  addInventoryItem({ id: `hidden-${def.id}`, name: def.name, icon: def.icon, desc: def.desc });
  state.coins += 20;
  state.score += 60;
  recomputeQuestProgress();
  notify();
  return def;
}

// ===== SHOP & COSMETICS =====
export function ownsCosmetic(id) {
  return state.ownedCosmetics.includes(id);
}

export function isCosmeticEquipped(id) {
  return state.equippedCosmetics.includes(id);
}

export function buyCosmetic(id) {
  const item = SHOP_ITEMS.find((s) => s.id === id);
  if (!item || ownsCosmetic(id)) return { ok: false, reason: 'Already owned.' };
  if (state.coins < item.price) return { ok: false, reason: 'Not enough coins.' };
  state.coins -= item.price;
  state.ownedCosmetics.push(id);
  if (!state.equippedCosmetics.includes(id)) state.equippedCosmetics.push(id);
  addInventoryItem({ id: `cos-${item.id}`, name: item.name, icon: item.icon, desc: item.desc });
  notify();
  return { ok: true, item };
}

export function toggleCosmetic(id) {
  if (!ownsCosmetic(id)) return false;
  const idx = state.equippedCosmetics.indexOf(id);
  if (idx >= 0) state.equippedCosmetics.splice(idx, 1);
  else state.equippedCosmetics.push(id);
  notify();
  return idx < 0;
}

// ===== QUEST MANAGER =====
export function recomputeQuestProgress() {
  const check = {
    'q-goldfish': state.charms.includes('koi') || state.bests.goldfish >= 40 ? 1 : 0,
    'q-shooting': state.charms.includes('yumi') || state.bests.shooting >= 60 ? 1 : 0,
    'q-food': state.charms.includes('nori') || state.bests.food >= 60 ? 1 : 0,
    'q-relics': Math.min(3, state.hiddenFound.length),
    'q-sea': (state.wishes.length > 0 ? 1 : 0) + (state.pierVisited ? 1 : 0),
  };
  for (const q of QUEST_DEFS) {
    const qs = state.quests[q.id];
    if (!qs || qs.status === 'completed') continue;
    qs.progress = Math.min(q.goal, check[q.id] || 0);
    if (qs.progress >= q.goal && qs.status === 'active') {
      qs.status = 'ready';
    }
  }
}

export function acceptQuest(questId) {
  const qs = state.quests[questId];
  if (!qs || qs.status !== 'available') return false;
  qs.status = 'active';
  recomputeQuestProgress();
  notify();
  return true;
}

export function claimQuest(questId) {
  const def = QUEST_DEFS.find((q) => q.id === questId);
  const qs = state.quests[questId];
  if (!def || !qs || qs.status !== 'ready') return null;
  qs.status = 'completed';
  state.coins += def.rewardCoins;
  state.score += 100;
  if (def.rewardItem) addInventoryItem(def.rewardItem);
  notify();
  return def;
}

export function getQuestForNpc(npcName) {
  return QUEST_DEFS.find((q) => q.npc === npcName) || null;
}

export function getQuestText() {
  if (allCharms()) {
    return state.finaleCompleted
      ? 'Festival Complete! Replay Fireworks anytime [F].'
      : 'All 5 Charms gathered! Visit Wish Tree or Seaside Pier [F].';
  }
  const active = QUEST_DEFS.find((q) => state.quests[q.id]?.status === 'ready' || state.quests[q.id]?.status === 'active');
  if (active) {
    const qs = state.quests[active.id];
    return qs.status === 'ready'
      ? `Quest Ready! Return to ${active.npc} for "${active.title}"`
      : `${active.title} (${qs.progress}/${active.goal}): ${active.desc}`;
  }
  const next = CHARMS.find((c) => !hasCharm(c.id));
  return `${next.name}: ${next.hint}`;
}
