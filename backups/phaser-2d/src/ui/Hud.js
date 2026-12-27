import { TOTAL_CHARMS } from '../config/constants.js';
import { gameState, getActiveQuestText, onStateChange } from '../state/gameState.js';
import { sound } from '../audio/sound.js';

export function createHud({ onInventory, onPause, onMuteChange } = {}) {
  const shell = document.getElementById('game-shell');
  const existing = document.getElementById('matsuri-hud');
  if (existing) existing.remove();

  const hud = document.createElement('div');
  hud.id = 'matsuri-hud';
  hud.innerHTML = `
    <div class="hud-top-bar">
      <div class="hud-top-left hud-card">
        <div class="hud-brand">
          <span class="hud-title">夜祭 YORU MATSURI</span>
          <span class="hud-zone" id="hud-zone">Torii Entrance</span>
        </div>
        <div class="hud-quest" id="hud-quest"></div>
      </div>

      <div class="hud-top-right">
        <div class="hud-stats hud-card">
          <div class="hud-stat">
            <span class="stat-label">Coins</span>
            <span class="stat-val gold" id="hud-coins">20</span>
          </div>
          <div class="hud-divider"></div>
          <div class="hud-stat">
            <span class="stat-label">Score</span>
            <span class="stat-val" id="hud-score">0</span>
          </div>
          <div class="hud-divider"></div>
          <div class="hud-stat">
            <span class="stat-label">Charms</span>
            <span class="stat-val gold" id="hud-charms">0/${TOTAL_CHARMS}</span>
          </div>
        </div>

        <div class="hud-actions">
          <button type="button" class="hud-btn" id="btn-inventory" title="Inventory (I)">Bag</button>
          <button type="button" class="hud-btn" id="btn-mute" title="Toggle Sound">SFX</button>
          <button type="button" class="hud-btn" id="btn-pause" title="Pause (Esc)">Pause</button>
        </div>
      </div>
    </div>

    <div class="hud-prompt hidden" id="hud-prompt"></div>
    <div class="hud-toast-stack" id="hud-toast-stack"></div>

    <div class="hud-bottom-hint hud-card" id="hud-bottom-hint">
      <kbd>WASD</kbd> / <kbd>Arrows</kbd> Move &nbsp;·&nbsp;
      <kbd>E</kbd> Interact &nbsp;·&nbsp;
      <kbd>I</kbd> Bag &nbsp;·&nbsp;
      <kbd>Esc</kbd> Pause
    </div>
  `;

  shell.appendChild(hud);

  const elCoins = hud.querySelector('#hud-coins');
  const elScore = hud.querySelector('#hud-score');
  const elCharms = hud.querySelector('#hud-charms');
  const elQuest = hud.querySelector('#hud-quest');
  const elZone = hud.querySelector('#hud-zone');
  const elPrompt = hud.querySelector('#hud-prompt');
  const elToasts = hud.querySelector('#hud-toast-stack');
  const btnInv = hud.querySelector('#btn-inventory');
  const btnMute = hud.querySelector('#btn-mute');
  const btnPause = hud.querySelector('#btn-pause');

  const sync = (state) => {
    elCoins.textContent = String(state.coins);
    elScore.textContent = String(state.score);
    elCharms.textContent = `${state.charms.length}/${TOTAL_CHARMS}`;
    elQuest.textContent = `Quest: ${getActiveQuestText()}`;
    btnMute.textContent = state.muted ? 'Mute' : 'SFX';
    btnMute.classList.toggle('muted', state.muted);
  };

  sync(gameState);
  const unsub = onStateChange(sync);

  btnInv.addEventListener('click', () => {
    sound.uiClick();
    if (onInventory) onInventory();
  });

  btnMute.addEventListener('click', () => {
    sound.toggleMute();
    sound.uiClick();
    sync(gameState);
    if (onMuteChange) onMuteChange(gameState.muted);
  });

  btnPause.addEventListener('click', () => {
    sound.uiClick();
    if (onPause) onPause();
  });

  return {
    setZone(name) {
      if (elZone.textContent !== name) elZone.textContent = name;
    },
    setPrompt(text) {
      if (!text) {
        elPrompt.classList.add('hidden');
        elPrompt.textContent = '';
      } else {
        elPrompt.innerHTML = text;
        elPrompt.classList.remove('hidden');
      }
    },
    toast(message, variant = 'info') {
      const node = document.createElement('div');
      node.className = `hud-toast ${variant}`;
      node.textContent = message;
      elToasts.appendChild(node);
      window.setTimeout(() => node.classList.add('show'), 10);
      window.setTimeout(() => {
        node.classList.remove('show');
        window.setTimeout(() => node.remove(), 320);
      }, 3200);
    },
    setVisible(visible) {
      hud.style.display = visible ? 'flex' : 'none';
    },
    setHintVisible(visible) {
      hud.querySelector('#hud-bottom-hint').style.display = visible ? 'block' : 'none';
    },
    destroy() {
      unsub();
      hud.remove();
    },
  };
}
