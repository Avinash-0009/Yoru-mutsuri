import { CHARMS, TOTAL_CHARMS } from '../config/constants.js';

const listeners = new Set();

function createInitialState() {
  return {
    coins: 20, // Small starter allowance so players can feel progression immediately
    score: 0,
    charms: [], // array of charm ids
    collectedCoinIds: [],
    wishes: [], // { text, color, date }
    inventory: [
      { id: 'map-fan', name: 'Festival Fan', icon: '🪭', desc: 'A painted paper uchiwa welcoming you to Yoru Matsuri.' },
    ],
    stats: {
      goldfishBest: 0,
      shootingBest: 0,
      foodBest: 0,
      fishCaughtTotal: 0,
      targetsHitTotal: 0,
      ordersServedTotal: 0,
    },
    playerPos: null,
    fireworksUnlockedNotified: false,
    finaleCompleted: false,
    modalOpen: false,
    paused: false,
    muted: false,
  };
}

export const gameState = createInitialState();

export function onStateChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitState() {
  for (const fn of listeners) {
    fn(gameState);
  }
}

export function resetGameState() {
  const next = createInitialState();
  Object.assign(gameState, next);
  emitState();
}

export function addCoins(amount) {
  gameState.coins = Math.max(0, gameState.coins + amount);
  emitState();
}

export function spendCoins(amount) {
  if (gameState.coins < amount) return false;
  gameState.coins -= amount;
  emitState();
  return true;
}

export function addScore(points) {
  gameState.score += points;
  emitState();
}

export function hasCharm(id) {
  return gameState.charms.includes(id);
}

export function unlockCharm(id) {
  if (hasCharm(id)) return false;
  const charm = CHARMS.find((c) => c.id === id);
  if (!charm) return false;
  gameState.charms.push(id);
  gameState.inventory.push({
    id: `charm-${id}`,
    name: charm.name,
    icon: charm.jp,
    desc: charm.source,
    isCharm: true,
    color: charm.color,
  });
  gameState.score += 150;
  emitState();
  return true;
}

export function addKeepsake(item) {
  if (gameState.inventory.some((i) => i.id === item.id)) return;
  gameState.inventory.push(item);
  emitState();
}

export function addWish(text, color) {
  gameState.wishes.push({
    text: text.trim(),
    color,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });
  emitState();
}

export function allCharmsCollected() {
  return gameState.charms.length >= TOTAL_CHARMS;
}

export function getActiveQuestText() {
  if (allCharmsCollected()) {
    return gameState.finaleCompleted
      ? 'Festival Complete! Revisit any stall or replay Fireworks.'
      : 'All 5 charms gathered! Head to the Northeast Fireworks Pier (E).';
  }

  const remaining = CHARMS.filter((c) => !hasCharm(c.id));
  return `${remaining[0].name}: ${remaining[0].hint}`;
}

export function setModalOpen(open) {
  gameState.modalOpen = open;
  emitState();
}

export function setPaused(paused) {
  gameState.paused = paused;
  emitState();
}
