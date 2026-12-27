import { clearSave, getSaveSummary, saveGame, state } from '../core/gameState.js';
import { sound } from '../core/sound.js';

export function showMainMenu({ onPlay, onContinue, onSensitivityChange } = {}) {
  document.getElementById('main-menu')?.remove();
  const summary = getSaveSummary();

  const overlay = document.createElement('div');
  overlay.id = 'main-menu';
  overlay.className = 'menu-overlay';
  overlay.innerHTML = `
    <div class="menu-card">
      <div class="menu-jp">夜祭り</div>
      <h1 class="menu-title">YORU MATSURI</h1>
      <p class="menu-sub">The Japanese Festival of Lights</p>
      <div class="menu-divider"></div>

      <div class="menu-buttons">
        <button type="button" class="menu-btn primary" id="mm-play">Play Festival</button>
        <button type="button" class="menu-btn" id="mm-continue" ${summary ? '' : 'disabled'}>
          ${summary ? `Continue (${summary.charms}/5 Charms · ${summary.score} pts)` : 'Continue (No Save)'}
        </button>
        <button type="button" class="menu-btn" id="mm-settings">Settings</button>
        <button type="button" class="menu-btn" id="mm-credits">Credits</button>
      </div>

      <div class="menu-foot">Three.js · Optimized for Apple M1 &amp; 8 GB RAM</div>
    </div>
  `;

  document.getElementById('game-shell').appendChild(overlay);

  const dismiss = (cb) => {
    sound.unlock();
    sound.click();
    document.getElementById('settings-modal')?.remove();
    document.getElementById('credits-modal')?.remove();
    overlay.classList.add('fade-out');
    window.setTimeout(() => {
      overlay.remove();
      if (cb) cb();
    }, 340);
  };

  overlay.querySelector('#mm-play').addEventListener('click', () => dismiss(onPlay));
  overlay.querySelector('#mm-continue').addEventListener('click', () => {
    if (!summary) return;
    dismiss(onContinue);
  });
  overlay.querySelector('#mm-settings').addEventListener('click', () => {
    sound.unlock();
    sound.click();
    document.getElementById('credits-modal')?.remove();
    showSettingsModal({ onSensitivityChange, allowClearSave: true, onSaveCleared: () => {
      const btn = overlay.querySelector('#mm-continue');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Continue (No Save)';
      }
    } });
  });
  overlay.querySelector('#mm-credits').addEventListener('click', () => {
    sound.unlock();
    sound.click();
    document.getElementById('settings-modal')?.remove();
    showCreditsModal();
  });

  return overlay;
}

export function showSettingsModal({ onSensitivityChange, allowClearSave = false, onSaveCleared = null, onClose = null } = {}) {
  document.getElementById('settings-modal')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'settings-modal';
  wrap.className = 'modal3d-bg';
  wrap.innerHTML = `
    <div class="modal3d-card">
      <h2>設定 · Settings</h2>
      <p class="m-sub">Audio and camera preferences are saved automatically.</p>

      <div class="set-row">
        <span>Master Sound (SFX &amp; Music)</span>
        <button type="button" class="m-btn ${state.muted ? '' : 'primary'}" id="set-sfx">${state.muted ? 'Muted' : 'On'}</button>
      </div>
      <div class="set-row">
        <span>Ambient Festival Music</span>
        <button type="button" class="m-btn ${state.musicEnabled ? 'primary' : ''}" id="set-music">${state.musicEnabled ? 'On' : 'Off'}</button>
      </div>
      <div class="set-row column">
        <label for="set-sens">Camera Sensitivity <strong id="set-sens-val">${state.camSensitivity.toFixed(1)}×</strong></label>
        <input id="set-sens" type="range" min="0.4" max="2.2" step="0.1" value="${state.camSensitivity}" />
      </div>

      ${
        allowClearSave
          ? `<div class="set-row">
              <span>Saved Progress</span>
              <button type="button" class="m-btn danger" id="set-clear">Delete Save</button>
            </div>`
          : ''
      }

      <div class="m-actions">
        <button type="button" class="m-btn primary" id="set-done">Done</button>
      </div>
    </div>
  `;
  document.getElementById('game-shell').appendChild(wrap);

  wrap.querySelector('#set-sfx').addEventListener('click', (e) => {
    state.muted = !state.muted;
    sound.click();
    saveGame();
    e.currentTarget.textContent = state.muted ? 'Muted' : 'On';
    e.currentTarget.classList.toggle('primary', !state.muted);
  });

  wrap.querySelector('#set-music').addEventListener('click', (e) => {
    sound.setMusic(!state.musicEnabled);
    sound.click();
    saveGame();
    e.currentTarget.textContent = state.musicEnabled ? 'On' : 'Off';
    e.currentTarget.classList.toggle('primary', state.musicEnabled);
  });

  const sensSlider = wrap.querySelector('#set-sens');
  const sensVal = wrap.querySelector('#set-sens-val');
  sensSlider.addEventListener('input', () => {
    const v = Number(sensSlider.value);
    state.camSensitivity = v;
    sensVal.textContent = `${v.toFixed(1)}×`;
    saveGame();
    if (onSensitivityChange) onSensitivityChange(v);
  });

  wrap.querySelector('#set-clear')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.confirmed !== '1') {
      btn.dataset.confirmed = '1';
      btn.textContent = 'Click again to confirm';
      return;
    }
    clearSave();
    btn.textContent = 'Save Deleted';
    btn.disabled = true;
    if (onSaveCleared) onSaveCleared();
  });

  wrap.querySelector('#set-done').addEventListener('click', () => {
    sound.click();
    wrap.remove();
    if (onClose) onClose();
  });
}

export function showCreditsModal() {
  document.getElementById('credits-modal')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'credits-modal';
  wrap.className = 'modal3d-bg';
  wrap.innerHTML = `
    <div class="modal3d-card">
      <h2>Credits · 夜祭り</h2>
      <p class="m-sub">YORU MATSURI — The Festival of Lights</p>
      <div class="credits-list">
        <div><strong>Design &amp; Code</strong><span>Three.js · Vite · Vanilla JavaScript</span></div>
        <div><strong>3D Art &amp; Textures</strong><span>100% procedural low-poly geometry &amp; Canvas textures</span></div>
        <div><strong>Audio</strong><span>Synthesized Web Audio pentatonic festival soundtrack &amp; SFX</span></div>
        <div><strong>Optimization</strong><span>InstancedMesh, 720p cap &amp; contact shadows for M1 8 GB</span></div>
      </div>
      <div class="m-actions">
        <button type="button" class="m-btn primary" id="cr-close">Close</button>
      </div>
    </div>
  `;
  document.getElementById('game-shell').appendChild(wrap);
  wrap.querySelector('#cr-close').addEventListener('click', () => {
    sound.click();
    wrap.remove();
  });
}
