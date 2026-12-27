import { CHARMS, SHRINE_OFFERING_COST } from '../config.js';
import {
  addCoins,
  addScore,
  allCharms,
  getQuestText,
  hasCharm,
  spendCoins,
  state,
  subscribe,
  unlockCharm,
} from '../core/gameState.js';
import { sound } from '../core/sound.js';

export function createHud3D({
  onOpenBag,
  onOpenPause,
  onStartFireworks,
  onToggleMute,
  onReplayMini,
} = {}) {
  document.getElementById('hud3d')?.remove();
  const root = document.createElement('div');
  root.id = 'hud3d';
  root.innerHTML = `
    <div class="hud3d-stats">
      <span>Coins <strong class="gold" id="h3-coins">25</strong></span>
      <span>Score <strong id="h3-score">0</strong></span>
      <span>Charms <strong class="gold" id="h3-charms">0/5</strong></span>
      <button type="button" id="h3-bag">Bag [I]</button>
      <button type="button" id="h3-sfx">SFX</button>
      <button type="button" id="h3-pause">Pause [Esc]</button>
      <button type="button" id="h3-fw" class="hidden gold-btn">Fireworks [F]</button>
    </div>
    <div class="hud3d-quest-wrap" id="h3-quest-wrap">
      <div class="charm-pip-bar" id="h3-pips"></div>
      <div class="hud3d-quest" id="h3-quest"></div>
    </div>
    <div class="hud3d-prompt hidden" id="h3-prompt"></div>
    <div class="hud3d-toasts" id="h3-toasts"></div>
  `;
  document.getElementById('game-shell').appendChild(root);

  const elCoins = root.querySelector('#h3-coins');
  const elScore = root.querySelector('#h3-score');
  const elCharms = root.querySelector('#h3-charms');
  const elQuest = root.querySelector('#h3-quest');
  const elPips = root.querySelector('#h3-pips');
  const elQuestWrap = root.querySelector('#h3-quest-wrap');
  const elPrompt = root.querySelector('#h3-prompt');
  const elToasts = root.querySelector('#h3-toasts');
  const btnBag = root.querySelector('#h3-bag');
  const btnSfx = root.querySelector('#h3-sfx');
  const btnPause = root.querySelector('#h3-pause');
  const btnFw = root.querySelector('#h3-fw');

  const sync = (st) => {
    elCoins.textContent = String(st.coins);
    elScore.textContent = String(st.score);
    elCharms.textContent = `${st.charms.length}/${CHARMS.length}`;
    elQuest.textContent = getQuestText();
    elPips.innerHTML = CHARMS.map((c) => {
      const ok = st.charms.includes(c.id);
      return `<span class="charm-pip ${ok ? 'ok' : ''}" style="--cc:${c.color}" title="${c.name}">${ok ? c.jp : '·'}</span>`;
    }).join('');
    btnSfx.textContent = st.muted ? 'Mute' : 'SFX';
    btnFw.classList.toggle('hidden', !allCharms());
  };
  sync(state);
  subscribe(sync);

  btnBag.addEventListener('click', () => {
    sound.click();
    if (onOpenBag) onOpenBag();
  });
  btnSfx.addEventListener('click', () => {
    sound.toggleMute();
    sound.click();
    sync(state);
    if (onToggleMute) onToggleMute();
  });
  btnPause.addEventListener('click', () => {
    sound.click();
    if (onOpenPause) onOpenPause();
  });
  btnFw.addEventListener('click', () => {
    sound.click();
    if (onStartFireworks) onStartFireworks();
  });

  return {
    setRootVisible(visible) {
      root.style.display = visible ? 'block' : 'none';
    },
    setPrompt(html) {
      if (!html) elPrompt.classList.add('hidden');
      else {
        elPrompt.innerHTML = html;
        elPrompt.classList.remove('hidden');
      }
    },
    setExploreVisible(visible) {
      elQuestWrap.style.display = visible ? 'flex' : 'none';
      if (!visible) elPrompt.classList.add('hidden');
    },
    toast(msg, gold = false) {
      const d = document.createElement('div');
      d.className = `toast3d ${gold ? 'gold' : ''}`;
      d.textContent = msg;
      elToasts.appendChild(d);
      setTimeout(() => d.classList.add('show'), 10);
      setTimeout(() => {
        d.classList.remove('show');
        setTimeout(() => d.remove(), 260);
      }, 3000);
    },
    showCharmCelebration(charmLabel) {
      document.getElementById('charm-pop')?.remove();
      const pop = document.createElement('div');
      pop.id = 'charm-pop';
      pop.className = 'charm-pop';
      pop.innerHTML = `<span>✨ MAGICAL CHARM UNLOCKED</span><strong>${charmLabel}</strong>`;
      document.getElementById('game-shell').appendChild(pop);
      requestAnimationFrame(() => pop.classList.add('show'));
      window.setTimeout(() => {
        pop.classList.remove('show');
        window.setTimeout(() => pop.remove(), 400);
      }, 2800);
    },
    showDialogue({ speaker, robeColor = '#b8374a', obiColor = '#ffd470', text, actionLabel = null, onAction = null, onClose }) {
      document.getElementById('dialogue3d')?.remove();
      const wrap = document.createElement('div');
      wrap.id = 'dialogue3d';
      wrap.className = 'dialogue3d-bg';
      const initial = speaker.charAt(0);
      wrap.innerHTML = `
        <div class="dialogue3d-card">
          <div class="npc-portrait" style="background:${robeColor}; border-color:${obiColor}">
            <span style="color:#fff">${initial}</span>
          </div>
          <div class="dialogue3d-body">
            <div class="dialogue3d-name">${speaker}</div>
            <p class="dialogue3d-text">${escapeHtml(text)}</p>
            <div class="dialogue3d-actions">
              ${actionLabel ? `<button type="button" class="m-btn primary" id="dlg-act">${actionLabel}</button>` : ''}
              <button type="button" class="m-btn ${actionLabel ? '' : 'primary'}" id="dlg-ok">Close [E]</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('game-shell').appendChild(wrap);
      const close = () => {
        sound.click();
        wrap.remove();
        if (onClose) onClose();
      };
      wrap.querySelector('#dlg-ok').addEventListener('click', close);
      if (actionLabel && onAction) {
        wrap.querySelector('#dlg-act').addEventListener('click', () => {
          sound.click();
          wrap.remove();
          onAction();
        });
      }
    },
    showPauseMenu({ onResume, onSettings, onMainMenu, onRestart }) {
      openSimpleModal(
        `
        <h2>一時停止 · Paused</h2>
        <p class="m-sub">Your festival progress is saved automatically.</p>
        <div class="pause-stack">
          <button type="button" class="m-btn primary" id="p-resume">Resume Festival</button>
          <button type="button" class="m-btn" id="p-settings">Settings</button>
          <button type="button" class="m-btn" id="p-menu">Save &amp; Main Menu</button>
          <button type="button" class="m-btn danger" id="p-restart">New Festival (Restart)</button>
        </div>
      `,
        (wrap) => {
          wrap.querySelector('#p-resume').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onResume) onResume();
          });
          wrap.querySelector('#p-settings').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onSettings) onSettings();
          });
          wrap.querySelector('#p-menu').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onMainMenu) onMainMenu();
          });
          wrap.querySelector('#p-restart').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onRestart) onRestart();
          });
        }
      );
    },
    showResult(info, onClose) {
      openSimpleModal(
        `
        <h2>${info.title}</h2>
        <p class="m-sub">${info.reason}</p>
        <div class="m-grid">
          ${info.stats.map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('')}
        </div>
        ${
          info.charmUnlocked
            ? `<div class="m-banner">✨ Unlocked <strong>${info.charmUnlocked}</strong>! (+150 score)</div>`
            : info.hint
            ? `<p class="m-note">${info.hint}</p>`
            : ''
        }
        <div class="m-actions">
          <button type="button" class="m-btn" id="res-replay">Play Again</button>
          <button type="button" class="m-btn primary" id="res-back">Back to Village</button>
        </div>
      `,
        (wrap) => {
          wrap.querySelector('#res-replay').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onReplayMini) onReplayMini(info.replayId);
          });
          wrap.querySelector('#res-back').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onClose) onClose();
          });
        }
      );
    },
    showBag(onClose) {
      openSimpleModal(
        `
        <h2>Festival Bag · Charms ${state.charms.length}/${CHARMS.length}</h2>
        <p class="m-sub">Coins: ${state.coins} · Score: ${state.score} · High Scores: GF ${state.bests.goldfish} / SH ${state.bests.shooting} / FD ${state.bests.food}</p>
        <div class="charm-list">
          ${CHARMS.map((c) => {
            const ok = hasCharm(c.id);
            return `<div class="charm-row ${ok ? 'ok' : ''}" style="--cc:${c.color}">
              <span class="ck">${ok ? c.jp : '?'}</span>
              <div><strong>${c.name}</strong><small>${ok ? 'Collected' : c.hint}</small></div>
            </div>`;
          }).join('')}
        </div>
        ${
          state.wishes.length
            ? `<p class="m-note"><strong>Wishes Hung:</strong> ${state.wishes.map((w) => `"${escapeHtml(w.text)}"`).join(' · ')}</p>`
            : ''
        }
        <div class="m-actions">
          <button type="button" class="m-btn primary" id="bag-ok">Close</button>
        </div>
      `,
        (wrap) => {
          wrap.querySelector('#bag-ok').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onClose) onClose();
          });
        }
      );
    },
    showWishModal({ onHung, onCeremony, onClose }) {
      const colors = ['#ff8fab', '#7cc6fe', '#ffd470', '#72e0a8', '#c0a3ff'];
      const readyCeremony = allCharms();
      let chosen = colors[1];
      openSimpleModal(
        `
        <h2>七夕 · Seaside Tanabata Wish Tree</h2>
        <p class="m-sub">${
          readyCeremony
            ? 'All 5 charms shine! Write a final ceremony wish to launch the Grand Fireworks over the ocean!'
            : 'Pick a paper color, write a wish, and tie it onto the 3D bamboo tree by the sea.'
        }</p>
        <div class="w-colors">
          ${colors.map((c, i) => `<button type="button" class="w-dot ${i === 1 ? 'sel' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}
        </div>
        <textarea id="w-text" class="w-input" maxlength="60" placeholder="May the summer lights shine bright..."></textarea>
        <div class="w-err" id="w-err"></div>
        <div class="m-actions">
          <button type="button" class="m-btn" id="w-cancel">Cancel</button>
          <button type="button" class="m-btn primary" id="w-submit">${readyCeremony ? 'Tie Wish & Launch Fireworks!' : 'Tie Wish'}</button>
        </div>
      `,
        (wrap) => {
          const input = wrap.querySelector('#w-text');
          requestAnimationFrame(() => input.focus());
          wrap.querySelectorAll('.w-dot').forEach((btn) => {
            btn.addEventListener('click', () => {
              wrap.querySelectorAll('.w-dot').forEach((b) => b.classList.remove('sel'));
              btn.classList.add('sel');
              chosen = btn.dataset.c;
            });
          });
          wrap.querySelector('#w-cancel').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onClose) onClose();
          });
          wrap.querySelector('#w-submit').addEventListener('click', () => {
            const text = input.value.trim();
            if (!text) {
              wrap.querySelector('#w-err').textContent = 'Please write a short wish first.';
              return;
            }
            state.wishes.push({ text, color: chosen });
            const unlocked = unlockCharm('hoshi');
            addCoins(unlocked ? 20 : 10);
            addScore(40);
            sound.charm();
            wrap.remove();
            if (readyCeremony && onCeremony) onCeremony({ text, color: chosen, unlocked });
            else if (onHung) onHung({ text, color: chosen, unlocked });
          });
        }
      );
    },
    showShrineModal({ onBlessed, onLaunchFireworks, onClose }) {
      const done = hasCharm('kagura');
      const ready = allCharms();
      const canPay = state.coins >= SHRINE_OFFERING_COST;
      openSimpleModal(
        `
        <h2>大社 · Grand Shrine</h2>
        ${
          done
            ? `<div class="m-banner">✨ You already hold the <strong>Kagura Charm (神)</strong>.</div>`
            : `<p class="m-sub">Offer <strong>${SHRINE_OFFERING_COST} coins</strong> to ring the golden suzu bell and unlock the Kagura Charm. (Coins: ${state.coins})</p>`
        }
        ${ready ? `<p class="m-note">🎆 All 5 charms are gathered! Begin the Seaside Fireworks Ceremony!</p>` : ''}
        <div class="m-actions">
          <button type="button" class="m-btn" id="sh-close">Close</button>
          ${!done ? `<button type="button" class="m-btn primary" id="sh-pay" ${canPay ? '' : 'disabled'}>Offer ${SHRINE_OFFERING_COST} Coins</button>` : ''}
          ${ready ? `<button type="button" class="m-btn primary" id="sh-fw">Start Finale!</button>` : ''}
        </div>
      `,
        (wrap) => {
          wrap.querySelector('#sh-close').addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onClose) onClose();
          });
          wrap.querySelector('#sh-pay')?.addEventListener('click', () => {
            if (!spendCoins(SHRINE_OFFERING_COST)) return;
            sound.bell();
            const unlocked = unlockCharm('kagura');
            addScore(50);
            if (unlocked) sound.charm();
            wrap.remove();
            if (onBlessed) onBlessed(unlocked);
          });
          wrap.querySelector('#sh-fw')?.addEventListener('click', () => {
            sound.click();
            wrap.remove();
            if (onLaunchFireworks) onLaunchFireworks();
          });
        }
      );
    },
    showFinaleCard({ onExplore, onReplay }) {
      document.getElementById('finale3d-card')?.remove();
      const wrap = document.createElement('div');
      wrap.id = 'finale3d-card';
      wrap.className = 'finale3d-wrap';
      wrap.innerHTML = `
        <div class="finale3d-card">
          <div class="finale-kicker">夜祭り · FESTIVAL COMPLETE</div>
          <h2>Grand Fireworks Finale!</h2>
          <p class="m-sub">Every wish floats out over the moonlit bay beneath the summer stars. Click the sky for extra bursts!</p>
          <div class="m-grid four">
            <div><span>Score</span><strong class="gold">${state.score}</strong></div>
            <div><span>Charms</span><strong class="gold">${state.charms.length}/5</strong></div>
            <div><span>Wishes</span><strong>${state.wishes.length}</strong></div>
            <div><span>Best GF/SH/FD</span><strong>${state.bests.goldfish}/${state.bests.shooting}/${state.bests.food}</strong></div>
          </div>
          <div class="m-actions center">
            <button type="button" class="m-btn" id="fin-explore">Continue Exploring</button>
            <button type="button" class="m-btn primary" id="fin-replay">Replay Festival</button>
          </div>
        </div>
      `;
      document.getElementById('game-shell').appendChild(wrap);
      wrap.querySelector('#fin-explore').addEventListener('click', () => {
        sound.click();
        wrap.remove();
        if (onExplore) onExplore();
      });
      wrap.querySelector('#fin-replay').addEventListener('click', () => {
        sound.click();
        wrap.remove();
        if (onReplay) onReplay();
      });
    },
  };
}

function openSimpleModal(html, bind) {
  document.getElementById('modal3d')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'modal3d';
  wrap.className = 'modal3d-bg';
  wrap.innerHTML = `<div class="modal3d-card">${html}</div>`;
  document.getElementById('game-shell').appendChild(wrap);
  bind(wrap);
}

function escapeHtml(s) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
