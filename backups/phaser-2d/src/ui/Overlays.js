import { CHARMS, SHRINE_OFFERING_COST } from '../config/constants.js';
import {
  addScore,
  gameState,
  hasCharm,
  setModalOpen,
  setPaused,
  spendCoins,
  unlockCharm,
} from '../state/gameState.js';
import { sound } from '../audio/sound.js';

function closeOverlayById(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

export function openInventoryModal() {
  if (document.getElementById('inventory-modal-backdrop')) return;
  setModalOpen(true);

  const backdrop = document.createElement('div');
  backdrop.id = 'inventory-modal-backdrop';
  backdrop.className = 'modal-backdrop';

  const charmCards = CHARMS.map((c) => {
    const unlocked = hasCharm(c.id);
    return `
      <div class="charm-slot ${unlocked ? 'unlocked' : 'locked'}" style="--charm:${c.color}">
        <div class="charm-kanji">${unlocked ? c.jp : '？'}</div>
        <div class="charm-meta">
          <strong>${c.name}</strong>
          <span>${unlocked ? 'Collected' : c.hint}</span>
        </div>
      </div>
    `;
  }).join('');

  const keepsakes = gameState.inventory
    .filter((i) => !i.isCharm)
    .map(
      (i) => `
      <div class="keepsake-item">
        <span class="keepsake-icon">${i.icon}</span>
        <div><strong>${i.name}</strong><p>${i.desc}</p></div>
      </div>
    `
    )
    .join('');

  const wishesHtml = gameState.wishes.length
    ? gameState.wishes
        .map(
          (w) => `<div class="wish-log-item" style="border-left-color:${w.color}">"${escapeHtml(w.text)}" <span>${w.time}</span></div>`
        )
        .join('')
    : '<p class="modal-note">No wishes hung yet. Visit the Tanabata Wish Tree in the East Garden.</p>';

  backdrop.innerHTML = `
    <div class="modal-card inventory-modal">
      <div class="modal-header">
        <div>
          <h2>Festival Bag & Quest Progress</h2>
          <p class="modal-sub">Charms collected: ${gameState.charms.length} / ${CHARMS.length} · Coins: ${gameState.coins} · Score: ${gameState.score}</p>
        </div>
        <button type="button" class="modal-close" id="inv-close">✕</button>
      </div>

      <h3 class="section-label">Magical Festival Charms</h3>
      <div class="charm-grid">${charmCards}</div>

      <h3 class="section-label">Mini-Game High Scores</h3>
      <div class="result-grid compact">
        <div class="result-item"><span>Goldfish Best</span><strong>${gameState.stats.goldfishBest}</strong></div>
        <div class="result-item"><span>Shooting Best</span><strong>${gameState.stats.shootingBest}</strong></div>
        <div class="result-item"><span>Food Best</span><strong>${gameState.stats.foodBest}</strong></div>
        <div class="result-item"><span>Fish Caught</span><strong>${gameState.stats.fishCaughtTotal}</strong></div>
      </div>

      <h3 class="section-label">Keepsakes</h3>
      <div class="keepsake-list">${keepsakes}</div>

      <h3 class="section-label">Tanabata Wishes</h3>
      <div class="wish-log">${wishesHtml}</div>

      <div class="modal-footer">
        <button type="button" class="btn-primary" id="inv-done">Close Bag</button>
      </div>
    </div>
  `;

  document.getElementById('game-shell').appendChild(backdrop);

  const close = () => {
    sound.uiClick();
    backdrop.remove();
    setModalOpen(false);
  };
  backdrop.querySelector('#inv-close').addEventListener('click', close);
  backdrop.querySelector('#inv-done').addEventListener('click', close);
}

export function openPauseModal({ onResume, onReturnEntrance, onRestart } = {}) {
  if (document.getElementById('pause-modal-backdrop')) return;
  setPaused(true);

  const backdrop = document.createElement('div');
  backdrop.id = 'pause-modal-backdrop';
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-card pause-modal">
      <div class="modal-header">
        <div>
          <h2>Paused · 夜祭</h2>
          <p class="modal-sub">Take a breath beneath the glowing lanterns.</p>
        </div>
      </div>

      <div class="pause-controls-list">
        <div><kbd>WASD</kbd> / <kbd>Arrows</kbd> — Walk around the village</div>
        <div><kbd>E</kbd> — Play stalls, read dialogue, make wishes & launch fireworks</div>
        <div><kbd>I</kbd> — Open Festival Bag & Charm Tracker</div>
        <div><kbd>Esc</kbd> — Pause / Resume</div>
      </div>

      <div class="pause-buttons">
        <button type="button" class="btn-primary" id="pause-resume">Resume Festival</button>
        <button type="button" class="btn-secondary" id="pause-entrance">Warp to Torii Entrance</button>
        <button type="button" class="btn-danger" id="pause-restart">Restart Game</button>
      </div>
    </div>
  `;

  document.getElementById('game-shell').appendChild(backdrop);

  const close = () => {
    sound.uiClick();
    backdrop.remove();
    setPaused(false);
  };

  backdrop.querySelector('#pause-resume').addEventListener('click', () => {
    close();
    if (onResume) onResume();
  });

  backdrop.querySelector('#pause-entrance').addEventListener('click', () => {
    close();
    if (onReturnEntrance) onReturnEntrance();
  });

  backdrop.querySelector('#pause-restart').addEventListener('click', () => {
    close();
    if (onRestart) onRestart();
  });
}

export function closePauseModal() {
  closeOverlayById('pause-modal-backdrop');
  setPaused(false);
}

export function openDialogueModal({ speaker, text, actionLabel = null, onAction = null }) {
  setModalOpen(true);
  closeOverlayById('dialogue-modal-backdrop');

  const backdrop = document.createElement('div');
  backdrop.id = 'dialogue-modal-backdrop';
  backdrop.className = 'modal-backdrop dialogue-backdrop';
  backdrop.innerHTML = `
    <div class="dialogue-box">
      <div class="dialogue-speaker">${speaker}</div>
      <p class="dialogue-text">${escapeHtml(text)}</p>
      <div class="dialogue-actions">
        ${actionLabel ? `<button type="button" class="btn-primary" id="dlg-action">${actionLabel}</button>` : ''}
        <button type="button" class="btn-secondary" id="dlg-close">${actionLabel ? 'Later' : 'Close (E)'}</button>
      </div>
    </div>
  `;

  document.getElementById('game-shell').appendChild(backdrop);

  const close = () => {
    sound.uiClick();
    backdrop.remove();
    setModalOpen(false);
  };

  backdrop.querySelector('#dlg-close').addEventListener('click', close);
  if (actionLabel && onAction) {
    backdrop.querySelector('#dlg-action').addEventListener('click', () => {
      backdrop.remove();
      setModalOpen(false);
      onAction();
    });
  }
}

export function openShrineModal({ onBlessed } = {}) {
  setModalOpen(true);
  closeOverlayById('shrine-modal-backdrop');

  const already = hasCharm('kagura');
  const canAfford = gameState.coins >= SHRINE_OFFERING_COST;

  const backdrop = document.createElement('div');
  backdrop.id = 'shrine-modal-backdrop';
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-card shrine-modal">
      <div class="modal-header">
        <div>
          <h2>大社 · Grand Shrine Offering</h2>
          <p class="modal-sub">Toss coins into the offering box and ring the sacred suzu bell.</p>
        </div>
        <button type="button" class="modal-close" id="shrine-close">✕</button>
      </div>

      ${
        already
          ? `<div class="charm-banner">✨ You already received the <strong>Kagura Charm (神)</strong>. May good fortune follow you!</div>`
          : `
            <p class="modal-note">Offering required: <strong class="gold">${SHRINE_OFFERING_COST} coins</strong> (You have <strong>${gameState.coins}</strong> coins).</p>
            <p class="modal-note">Tip: Gather glowing festival coins along the streets or play mini-games at the stalls!</p>
          `
      }

      <div class="modal-footer">
        <button type="button" class="btn-secondary" id="shrine-leave">Leave</button>
        ${
          !already
            ? `<button type="button" class="btn-primary" id="shrine-offer" ${canAfford ? '' : 'disabled'}>Offer ${SHRINE_OFFERING_COST} Coins & Ring Bell</button>`
            : ''
        }
      </div>
    </div>
  `;

  document.getElementById('game-shell').appendChild(backdrop);

  const close = () => {
    sound.uiClick();
    backdrop.remove();
    setModalOpen(false);
  };

  backdrop.querySelector('#shrine-close').addEventListener('click', close);
  backdrop.querySelector('#shrine-leave').addEventListener('click', close);

  const offerBtn = backdrop.querySelector('#shrine-offer');
  if (offerBtn) {
    offerBtn.addEventListener('click', () => {
      if (!spendCoins(SHRINE_OFFERING_COST)) return;
      sound.shrineBell();
      const unlocked = unlockCharm('kagura');
      addScore(50);
      if (unlocked) sound.charm();

      backdrop.querySelector('.modal-card').innerHTML = `
        <div class="modal-header">
          <div>
            <h2>The Sacred Bell Rings!</h2>
            <p class="modal-sub">A warm golden light drifts down from the shrine eaves.</p>
          </div>
        </div>
        <div class="charm-banner">✨ Unlocked <strong>Kagura Charm (神)</strong>! (+150 bonus score)</div>
        <div class="modal-footer">
          <button type="button" class="btn-primary" id="shrine-ok">Return to Village</button>
        </div>
      `;
      backdrop.querySelector('#shrine-ok').addEventListener('click', () => {
        sound.uiClick();
        backdrop.remove();
        setModalOpen(false);
        if (onBlessed) onBlessed();
      });
    });
  }
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
