import { FOOD_MENU } from '../config/constants.js';
import { addCoins, addScore, gameState, hasCharm, setModalOpen, unlockCharm } from '../state/gameState.js';
import { sound } from '../audio/sound.js';

const CUSTOMERS = ['Festival Girl', 'Lantern Maker', 'Traveler', 'Taiko Drummer', 'Shrine Guest'];

export function openFoodChallenge({ onFinish } = {}) {
  setModalOpen(true);
  const existing = document.getElementById('food-modal-backdrop');
  if (existing) existing.remove();

  const durationSec = 45;
  let timeLeft = durationSec;
  let correct = 0;
  let wrong = 0;
  let streak = 0;
  let roundScore = 0;
  let active = true;
  let currentOrder = pickOrder();
  let timerId = null;

  function pickOrder(prevId = null) {
    const pool = prevId ? FOOD_MENU.filter((f) => f.id !== prevId) : FOOD_MENU;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const backdrop = document.createElement('div');
  backdrop.id = 'food-modal-backdrop';
  backdrop.className = 'modal-backdrop';

  const modal = document.createElement('div');
  modal.className = 'modal-card food-modal';
  backdrop.appendChild(modal);
  document.getElementById('game-shell').appendChild(backdrop);

  function renderPlay() {
    const customer = CUSTOMERS[(correct + wrong) % CUSTOMERS.length];
    modal.innerHTML = `
      <div class="modal-header">
        <div>
          <h2>屋台料理 · Yatai Food Challenge</h2>
          <p class="modal-sub">Serve the exact dish each festival guest orders! Goal: 4+ correct for the Nori Charm.</p>
        </div>
        <button type="button" class="modal-close" id="food-quit" title="Close">✕</button>
      </div>

      <div class="mini-hud-row">
        <span class="mini-pill">Time: <strong id="food-time">${timeLeft}s</strong></span>
        <span class="mini-pill good">Served: <strong>${correct}</strong></span>
        <span class="mini-pill bad">Missed: <strong>${wrong}</strong></span>
        <span class="mini-pill gold">Score: <strong>${roundScore}</strong></span>
      </div>

      <div class="food-order-box">
        <div class="food-customer-tag">${customer} asks:</div>
        <div class="food-order-main">
          <span class="food-order-emoji">${currentOrder.emoji}</span>
          <div>
            <div class="food-order-name">"One ${currentOrder.name}, please!"</div>
            <div class="food-order-jp">${currentOrder.jp}</div>
          </div>
        </div>
      </div>

      <div class="food-grid">
        ${FOOD_MENU.map(
          (item) => `
          <button type="button" class="food-plate" data-food="${item.id}" style="--plate-accent:${item.color}">
            <span class="plate-emoji">${item.emoji}</span>
            <span class="plate-name">${item.name}</span>
            <span class="plate-jp">${item.jp}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="food-feedback" id="food-feedback">&nbsp;</div>
    `;

    modal.querySelector('#food-quit').addEventListener('click', () => finish(true));

    modal.querySelectorAll('.food-plate').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!active) return;
        const chosen = btn.dataset.food;
        const fb = modal.querySelector('#food-feedback');
        if (chosen === currentOrder.id) {
          sound.correctOrder();
          correct += 1;
          streak += 1;
          const pts = 15 + (streak > 1 ? Math.min(streak * 5, 20) : 0);
          roundScore += pts;
          currentOrder = pickOrder(currentOrder.id);
          renderPlay();
          const newFb = modal.querySelector('#food-feedback');
          newFb.textContent = streak > 1 ? `Delicious! +${pts} pts (${streak}x streak)` : `Served! +${pts} pts`;
          newFb.className = 'food-feedback good';
        } else {
          sound.wrongOrder();
          wrong += 1;
          streak = 0;
          timeLeft = Math.max(0, timeLeft - 3);
          btn.classList.add('shake');
          if (fb) {
            fb.textContent = 'Wrong dish! -3s penalty';
            fb.className = 'food-feedback bad';
          }
          const tEl = modal.querySelector('#food-time');
          if (tEl) tEl.textContent = `${timeLeft}s`;
          if (timeLeft <= 0) finish(false);
        }
      });
    });
  }

  function finish(aborted) {
    if (!active) return;
    active = false;
    window.clearInterval(timerId);

    const coinsEarned = aborted ? Math.min(correct * 4, 12) : correct * 6 + (correct >= 4 ? 10 : 0);
    if (coinsEarned > 0) addCoins(coinsEarned);
    if (roundScore > 0) addScore(roundScore);

    gameState.stats.ordersServedTotal += correct;
    if (roundScore > gameState.stats.foodBest) gameState.stats.foodBest = roundScore;

    let charmUnlocked = false;
    if (!aborted && correct >= 4 && !hasCharm('nori')) {
      charmUnlocked = unlockCharm('nori');
      sound.charm();
    }

    modal.innerHTML = `
      <div class="modal-header">
        <div>
          <h2>${correct >= 4 ? 'Festival Shift Complete!' : 'Shift Over'}</h2>
          <p class="modal-sub">The Yatai crowd loved the warm food.</p>
        </div>
      </div>

      <div class="result-grid">
        <div class="result-item"><span>Correct Orders</span><strong>${correct}</strong></div>
        <div class="result-item"><span>Incorrect</span><strong>${wrong}</strong></div>
        <div class="result-item"><span>Round Score</span><strong>+${roundScore}</strong></div>
        <div class="result-item"><span>Coins Earned</span><strong class="gold">+${coinsEarned}</strong></div>
      </div>

      ${
        charmUnlocked
          ? `<div class="charm-banner">✨ Unlocked <strong>Nori Charm (味)</strong>! (+150 bonus score)</div>`
          : !hasCharm('nori')
          ? `<p class="modal-note">Serve at least 4 correct orders to earn the Nori Charm.</p>`
          : `<p class="modal-note">Nori Charm already collected — great extra coins!</p>`
      }

      <div class="modal-footer">
        <button type="button" class="btn-secondary" id="food-replay">Play Again</button>
        <button type="button" class="btn-primary" id="food-return">Return to Village</button>
      </div>
    `;

    modal.querySelector('#food-replay').addEventListener('click', () => {
      sound.uiClick();
      backdrop.remove();
      openFoodChallenge({ onFinish });
    });

    modal.querySelector('#food-return').addEventListener('click', () => {
      sound.uiClick();
      backdrop.remove();
      setModalOpen(false);
      if (onFinish) onFinish({ charmUnlocked, coinsEarned, score: roundScore });
    });
  }

  renderPlay();

  timerId = window.setInterval(() => {
    if (!active) return;
    timeLeft -= 1;
    const tEl = modal.querySelector('#food-time');
    if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
    if (timeLeft <= 0) finish(false);
  }, 1000);
}
