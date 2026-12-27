import { CHARMS, HIDDEN_COLLECTIBLES, QUEST_DEFS, SHOP_ITEMS } from '../config.js';
import {
  buyCosmetic,
  hasCharm,
  isCosmeticEquipped,
  ownsCosmetic,
  state,
  toggleCosmetic,
} from '../core/gameState.js';
import { sound } from '../core/sound.js';

export function openShopModal({ onCosmeticsChanged, onClose }) {
  document.getElementById('modal3d')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'modal3d';
  wrap.className = 'modal3d-bg';
  document.getElementById('game-shell').appendChild(wrap);

  function render() {
    wrap.innerHTML = `
      <div class="modal3d-card wide">
        <div class="m-head-row">
          <div>
            <h2>雑貨屋 · Kuro’s Festival Shop</h2>
            <p class="m-sub">Coins available: <strong class="gold">${state.coins}</strong> · Purchases appear directly on your 3D character!</p>
          </div>
          <button type="button" class="m-btn" id="shop-close">Close</button>
        </div>

        <div class="shop-grid">
          ${SHOP_ITEMS.map((item) => {
            const owned = ownsCosmetic(item.id);
            const equipped = isCosmeticEquipped(item.id);
            const canBuy = state.coins >= item.price;
            return `
              <div class="shop-card ${owned ? 'owned' : ''}">
                <div class="shop-icon">${item.icon}</div>
                <div class="shop-info">
                  <strong>${item.name}</strong>
                  <small>${item.desc}</small>
                </div>
                ${
                  owned
                    ? `<button type="button" class="m-btn ${equipped ? 'primary' : ''}" data-toggle="${item.id}">${equipped ? 'Wearing' : 'Wear'}</button>`
                    : `<button type="button" class="m-btn primary" data-buy="${item.id}" ${canBuy ? '' : 'disabled'}>${item.price} Coins</button>`
                }
              </div>
            `;
          }).join('')}
        </div>
        <div class="w-err" id="shop-msg"></div>
      </div>
    `;

    wrap.querySelector('#shop-close').addEventListener('click', () => {
      sound.click();
      wrap.remove();
      if (onClose) onClose();
    });

    wrap.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = buyCosmetic(btn.dataset.buy);
        if (res.ok) {
          sound.charm();
          if (onCosmeticsChanged) onCosmeticsChanged();
          render();
          wrap.querySelector('#shop-msg').style.color = '#63d69b';
          wrap.querySelector('#shop-msg').textContent = `Purchased & equipped ${res.item.name}!`;
        } else {
          sound.bad();
          wrap.querySelector('#shop-msg').style.color = '#ff8e99';
          wrap.querySelector('#shop-msg').textContent = res.reason;
        }
      });
    });

    wrap.querySelectorAll('[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.click();
        toggleCosmetic(btn.dataset.toggle);
        if (onCosmeticsChanged) onCosmeticsChanged();
        render();
      });
    });
  }

  render();
}

export function openInventoryDrawer({ onCosmeticsChanged, onClose }) {
  document.getElementById('modal3d')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'modal3d';
  wrap.className = 'modal3d-bg';
  document.getElementById('game-shell').appendChild(wrap);

  let activeTab = 'charms';

  function render() {
    const doneQuests = QUEST_DEFS.filter((q) => state.quests[q.id]?.status === 'completed').length;
    let bodyHtml = '';

    if (activeTab === 'charms') {
      bodyHtml = `
        <div class="charm-list">
          ${CHARMS.map((c) => {
            const ok = hasCharm(c.id);
            return `<div class="charm-row ${ok ? 'ok' : ''}" style="--cc:${c.color}">
              <span class="ck">${ok ? c.jp : '?'}</span>
              <div><strong>${c.name}</strong><small>${ok ? 'Collected' : c.hint}</small></div>
            </div>`;
          }).join('')}
        </div>
        <p class="m-note">Mini-Game Bests — Goldfish: <strong>${state.bests.goldfish}</strong> · Shooting: <strong>${state.bests.shooting}</strong> · Food: <strong>${state.bests.food}</strong></p>
      `;
    } else if (activeTab === 'items') {
      bodyHtml = `
        <p class="m-sub" style="margin-bottom:8px">Hidden Collectibles Found: <strong class="gold">${state.hiddenFound.length}/${HIDDEN_COLLECTIBLES.length}</strong></p>
        <div class="inv-list">
          ${state.inventory
            .map(
              (item) => `<div class="inv-row">
                <span class="inv-ico">${item.icon}</span>
                <div><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.desc)}</small></div>
              </div>`
            )
            .join('')}
        </div>
      `;
    } else if (activeTab === 'cosmetics') {
      bodyHtml = `
        <div class="shop-grid">
          ${SHOP_ITEMS.map((item) => {
            const owned = ownsCosmetic(item.id);
            const equipped = isCosmeticEquipped(item.id);
            return `<div class="shop-card ${owned ? 'owned' : ''}">
              <div class="shop-icon">${item.icon}</div>
              <div class="shop-info">
                <strong>${item.name}</strong>
                <small>${owned ? item.desc : `Sold at Kuro’s Shop (${item.price} coins)`}</small>
              </div>
              ${
                owned
                  ? `<button type="button" class="m-btn ${equipped ? 'primary' : ''}" data-eq="${item.id}">${equipped ? 'Wearing' : 'Wear'}</button>`
                  : `<span class="lock-tag">Locked</span>`
              }
            </div>`;
          }).join('')}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="quest-list">
          ${QUEST_DEFS.map((q) => {
            const qs = state.quests[q.id] || { status: 'available', progress: 0 };
            const pct = Math.min(100, Math.round((qs.progress / q.goal) * 100));
            return `<div class="q-card ${qs.status}">
              <div class="q-top">
                <strong>${q.title}</strong>
                <span class="q-badge ${qs.status}">${qs.status}</span>
              </div>
              <small>${q.desc} (NPC: ${q.npc})</small>
              <div class="q-bar"><i style="width:${pct}%"></i></div>
              <div class="q-foot">Progress: ${qs.progress}/${q.goal} · Reward: +${q.rewardCoins} coins &amp; ${q.rewardItem.icon} ${q.rewardItem.name}</div>
            </div>`;
          }).join('')}
        </div>
      `;
    }

    wrap.innerHTML = `
      <div class="modal3d-card wide">
        <div class="m-head-row">
          <div>
            <h2>Festival Bag · Coins <span class="gold">${state.coins}</span> · Score ${state.score}</h2>
            <p class="m-sub">Charms ${state.charms.length}/5 · Relics ${state.hiddenFound.length}/${HIDDEN_COLLECTIBLES.length} · Quests ${doneQuests}/${QUEST_DEFS.length}</p>
          </div>
          <button type="button" class="m-btn" id="bag-close">Close [I]</button>
        </div>

        <div class="inv-tabs">
          <button type="button" class="${activeTab === 'charms' ? 'active' : ''}" data-tab="charms">Charms</button>
          <button type="button" class="${activeTab === 'items' ? 'active' : ''}" data-tab="items">Collectibles (${state.inventory.length})</button>
          <button type="button" class="${activeTab === 'cosmetics' ? 'active' : ''}" data-tab="cosmetics">Cosmetics (${state.ownedCosmetics.length}/5)</button>
          <button type="button" class="${activeTab === 'quests' ? 'active' : ''}" data-tab="quests">Quests (${doneQuests}/5)</button>
        </div>

        <div class="inv-body">${bodyHtml}</div>
      </div>
    `;

    wrap.querySelector('#bag-close').addEventListener('click', () => {
      sound.click();
      wrap.remove();
      if (onClose) onClose();
    });

    wrap.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.click();
        activeTab = btn.dataset.tab;
        render();
      });
    });

    wrap.querySelectorAll('[data-eq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.click();
        toggleCosmetic(btn.dataset.eq);
        if (onCosmeticsChanged) onCosmeticsChanged();
        render();
      });
    });
  }

  render();
}

export function openConfirmModal({ title, message, confirmLabel = 'Confirm', onConfirm, onCancel }) {
  document.getElementById('confirm3d')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'confirm3d';
  wrap.className = 'modal3d-bg';
  wrap.innerHTML = `
    <div class="modal3d-card">
      <h2>${title}</h2>
      <p class="m-sub">${message}</p>
      <div class="m-actions">
        <button type="button" class="m-btn" id="cf-no">Cancel</button>
        <button type="button" class="m-btn danger" id="cf-yes">${confirmLabel}</button>
      </div>
    </div>
  `;
  document.getElementById('game-shell').appendChild(wrap);
  wrap.querySelector('#cf-no').addEventListener('click', () => {
    sound.click();
    wrap.remove();
    if (onCancel) onCancel();
  });
  wrap.querySelector('#cf-yes').addEventListener('click', () => {
    sound.click();
    wrap.remove();
    if (onConfirm) onConfirm();
  });
}

function escapeHtml(s) {
  return String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
