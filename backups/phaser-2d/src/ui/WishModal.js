import { addCoins, addKeepsake, addScore, addWish, hasCharm, setModalOpen, unlockCharm } from '../state/gameState.js';
import { sound } from '../audio/sound.js';

const PAPER_COLORS = [
  { id: 'pink', hex: '#ff8fab', label: 'Sakura Pink' },
  { id: 'blue', hex: '#7cc6fe', label: 'Starlight Blue' },
  { id: 'gold', hex: '#ffd470', label: 'Lantern Gold' },
  { id: 'mint', hex: '#72e0a8', label: 'Bamboo Mint' },
  { id: 'violet', hex: '#c0a3ff', label: 'Evening Violet' },
];

export function openWishModal({ onWishHung } = {}) {
  setModalOpen(true);
  const existing = document.getElementById('wish-modal-backdrop');
  if (existing) existing.remove();

  let selectedColor = PAPER_COLORS[1].hex;

  const backdrop = document.createElement('div');
  backdrop.id = 'wish-modal-backdrop';
  backdrop.className = 'modal-backdrop';

  const modal = document.createElement('div');
  modal.className = 'modal-card wish-modal';
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <h2>七夕 · Tanabata Wish Tree</h2>
        <p class="modal-sub">Write a wish on a paper tanzaku strip and tie it to the glowing bamboo tree.</p>
      </div>
      <button type="button" class="modal-close" id="wish-close" title="Close">✕</button>
    </div>

    <div class="wish-colors">
      ${PAPER_COLORS.map(
        (c, i) => `
        <button type="button" class="color-chip ${i === 1 ? 'selected' : ''}" data-color="${c.hex}" title="${c.label}" style="background:${c.hex}"></button>
      `
      ).join('')}
    </div>

    <div class="tanzaku-preview" id="tanzaku-preview" style="--strip:${selectedColor}">
      <div class="tanzaku-string"></div>
      <textarea id="wish-input" maxlength="60" placeholder="May the night sky always shine bright..."></textarea>
    </div>

    <div class="wish-error" id="wish-error"></div>

    <div class="modal-footer">
      <button type="button" class="btn-secondary" id="wish-cancel">Cancel</button>
      <button type="button" class="btn-primary" id="wish-submit">Tie Wish to Tree</button>
    </div>
  `;

  backdrop.appendChild(modal);
  document.getElementById('game-shell').appendChild(backdrop);

  const preview = modal.querySelector('#tanzaku-preview');
  const input = modal.querySelector('#wish-input');
  const errorEl = modal.querySelector('#wish-error');
  input.focus();

  const close = () => {
    sound.uiClick();
    backdrop.remove();
    setModalOpen(false);
  };

  modal.querySelector('#wish-close').addEventListener('click', close);
  modal.querySelector('#wish-cancel').addEventListener('click', close);

  modal.querySelectorAll('.color-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      modal.querySelectorAll('.color-chip').forEach((c) => c.classList.remove('selected'));
      chip.classList.add('selected');
      selectedColor = chip.dataset.color;
      preview.style.setProperty('--strip', selectedColor);
    });
  });

  modal.querySelector('#wish-submit').addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) {
      errorEl.textContent = 'Please write a short wish before hanging it.';
      input.focus();
      return;
    }

    addWish(text, selectedColor);
    addKeepsake({
      id: 'tanzaku-token',
      name: 'Tanabata Ribbon',
      icon: '🎋',
      desc: 'A memento tied beneath the festival bamboo.',
    });

    let charmUnlocked = false;
    let coinsEarned = 10;
    if (!hasCharm('hoshi')) {
      charmUnlocked = unlockCharm('hoshi');
      coinsEarned = 20;
    }
    addCoins(coinsEarned);
    addScore(40);
    sound.charm();

    modal.innerHTML = `
      <div class="modal-header">
        <div>
          <h2>Wish Hung Upon the Bamboo!</h2>
          <p class="modal-sub">Your paper strip sways gently beneath the summer stars.</p>
        </div>
      </div>

      <div class="hung-wish-card" style="--strip:${selectedColor}">
        "${escapeHtml(text)}"
      </div>

      ${
        charmUnlocked
          ? `<div class="charm-banner">✨ Unlocked <strong>Hoshi Charm (星)</strong>! (+150 bonus score & +20 coins)</div>`
          : `<p class="modal-note">Wish added to the tree! (+10 coins, +40 score)</p>`
      }

      <div class="modal-footer">
        <button type="button" class="btn-primary" id="wish-done">Return to Village</button>
      </div>
    `;

    modal.querySelector('#wish-done').addEventListener('click', () => {
      sound.uiClick();
      backdrop.remove();
      setModalOpen(false);
      if (onWishHung) onWishHung({ text, color: selectedColor, charmUnlocked });
    });
  });
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
