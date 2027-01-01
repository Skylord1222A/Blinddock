import { KIND } from '../config.js';
import { addRecentOrder, recentOrdersHtml } from './shared.js';
import {
  decryptOrderFields,
  encryptInputs,
  getChainTimestamp,
  getHandle,
  loadPublicOrder,
  sendTx,
} from '../actions.js';
import { walletState } from '../wallet.js';
import { escapeHtml, formatQty, humanError, setStatus } from '../ui.js';
import { isZeroHandle } from '../zama.js';

function parseCount(input) {
  const text = String(input ?? '').trim();
  if (!/^\d+$/.test(text)) throw new Error('Count must be a whole number (0 or more).');
  const value = BigInt(text);
  if (value > 18446744073709551615n) throw new Error('Count must fit in uint64.');
  return value;
}

const ROLE_CONFIG = {
  clerk: {
    title: 'Clerk',
    kicker: 'Blind dock count',
    roleName: 'clerk',
    functionName: 'submitClerkCount',
    kind: KIND.clerkCount,
    fieldName: 'clerkCount',
    intro:
      'You only see the order ID, the generic item name, and your own count entry. The ordered quantity, supplier bill and unit price are never displayed or decrypted on this screen, and your count is encrypted before it leaves the browser.',
    emptyNote:
      'Wait for the order to reach counting. The submit box appears only while counting is open and before your single submission.',
    doneNote: 'Your count is recorded onchain. It can be submitted once. Only your clerk wallet can decrypt it.',
  },
  driver: {
    title: 'Driver',
    kicker: 'Blind dock count',
    roleName: 'driver',
    functionName: 'submitDriverCount',
    kind: KIND.driverCount,
    fieldName: 'driverCount',
    intro:
      'You only see the order ID, the generic item name, and your own count entry. The ordered quantity, supplier bill and unit price are never displayed or decrypted on this screen, and your count is encrypted before it leaves the browser. You may already know how much was loaded; this screen never asks for or shows it.',
    emptyNote:
      'Wait for the supplier to accept and dispatch. The submit box appears only while counting is open and before your single submission.',
    doneNote: 'Your count is recorded onchain. It can be submitted once. Only your driver wallet can decrypt it.',
  },
};

export function mountCount(container, role) {
  const cfg = ROLE_CONFIG[role];
  const p = role;
  container.innerHTML = `
    <section class="card minimal">
      <div class="section-head">
        <div>
          <h2>${cfg.title} <span class="badge info">${cfg.kicker}</span></h2>
          <p class="muted">${escapeHtml(cfg.intro)}</p>
        </div>
      </div>
      <div class="status-box info" id="${p}-wallet-hint"></div>
    </section>

    <section class="card minimal" data-testid="${p}-count-card">
      <div class="lookup-row">
        <input id="${p}-order-id" data-testid="${p}-order-id" class="input" type="number" min="1" step="1" inputmode="numeric" placeholder="Order ID" aria-label="Order ID" />
        <button class="btn primary" id="${p}-load-btn" data-testid="${p}-load-btn" type="button">Load order</button>
      </div>
      <div id="${p}-recent">${recentOrdersHtml(p)}</div>
      <div id="${p}-panel" data-testid="${p}-panel"></div>
      <div class="status-box hidden" id="${p}-status" data-testid="${p}-status"></div>
    </section>
  `;

  const $ = (sel) => container.querySelector(sel);
  const walletHint = $(`#${p}-wallet-hint`);
  const panel = $(`#${p}-panel`);
  const statusEl = $(`#${p}-status`);
  const orderIdInput = $(`#${p}-order-id`);
  const recentEl = $(`#${p}-recent`);

  let currentOrderId = null;
  let currentOrder = null;
  let busy = false;

  const refreshWalletHint = () => {
    if (!walletState.connected) {
      setStatus(
        walletHint,
        'info',
        `Connect your wallet to enter your own ${role} count. No encrypted data is requested until a count is submitted.`,
      );
    } else if (walletState.chainIdHex !== '0x61') {
      setStatus(walletHint, 'error', 'Wrong network: switch to BSC testnet (chain 97) in the header.');
    } else {
      setStatus(
        walletHint,
        'ok',
        `Connected wallet: <span class="mono">${escapeHtml(walletState.address)}</span>. This must be the ${role} named on the order.`,
      );
    }
  };

  const minimalHeader = (order) => `
    <div class="minimal-head">
      <div class="eyebrow">Order #${order.orderId}</div>
      <h3 class="order-item" data-testid="${p}-item-name">${escapeHtml(order.itemName || 'Untitled item')}</h3>
    </div>`;

  const renderOwnCount = async (order) => {
    const handle = await getHandle(order.orderId, cfg.kind);
    if (isZeroHandle(handle)) return null;
    try {
      const dec = await decryptOrderFields(order.orderId, [cfg.fieldName]);
      return dec.values[cfg.fieldName];
    } catch (error) {
      return { error: humanError(error) };
    }
  };

  const renderPanel = async () => {
    const order = currentOrder;
    if (!order) return;
    if (!order.exists) {
      panel.innerHTML = '<div class="status-box error">Order does not exist on chain 97.</div>';
      return;
    }
    const header = minimalHeader(order);
    if (!walletState.connected) {
      panel.innerHTML = `${header}<div class="status-box info" data-testid="${p}-wallet-locked">Connect your wallet to continue. Only the order ID and generic item name are shown until the right role wallet is connected.</div>`;
      return;
    }
    if (walletState.chainIdHex !== '0x61') {
      panel.innerHTML = `${header}<div class="status-box error">Wrong network: switch to BSC testnet (chain 97) in the header.</div>`;
      return;
    }
    const expected = order[cfg.roleName];
    const isRightRole = expected && expected.toLowerCase() === walletState.address.toLowerCase();
    if (!isRightRole) {
      panel.innerHTML = `${header}<div class="status-box error" data-testid="${p}-wrong-wallet">Wrong wallet: connected ${escapeHtml(
        walletState.address,
      )} is not the named ${cfg.roleName} for this order. No private data was requested and no count can be submitted from this wallet.</div>`;
      return;
    }

    if (order.status === 0 || order.status === 1 || order.status === 2 || order.status === 3 || order.status === 4) {
      panel.innerHTML = `${header}<div class="status-box info" data-testid="${p}-waiting">${escapeHtml(cfg.emptyNote)}</div>`;
      return;
    }

    if (order.status !== 5) {
      const own = await renderOwnCount(order);
      if (own === null) {
        panel.innerHTML = `${header}<div class="status-box info" data-testid="${p}-closed">Counting is closed for this order and no count was submitted from your wallet.</div>`;
        return;
      }
      panel.innerHTML = `${header}${ownViewHtml(own)}<div class="status-box info">${escapeHtml(cfg.doneNote)}</div>`;
      return;
    }

    const ownHandle = await getHandle(order.orderId, cfg.kind);
    if (!isZeroHandle(ownHandle)) {
      const own = await renderOwnCount(order);
      panel.innerHTML = `${header}${ownViewHtml(own)}<div class="status-box ok">${escapeHtml(cfg.doneNote)}</div>`;
      return;
    }

    const now = await getChainTimestamp();
    if (now > order.countDeadline) {
      panel.innerHTML = `${header}<div class="status-box warn">Counting is closed for this order. The count deadline passed and no count was submitted from your wallet.</div>`;
      return;
    }

    panel.innerHTML = `${header}
      <div class="count-entry" data-testid="${p}-count-entry">
        <label class="field">
          <span>Your ${role} count (whole items, encrypted locally)</span>
          <input id="${p}-count" data-testid="${p}-count" type="number" min="0" step="1" inputmode="numeric" placeholder="Count" />
        </label>
        <div class="action-row">
          <button class="btn primary" id="${p}-submit-btn" data-testid="${p}-submit-btn" type="button">Encrypt &amp; submit my count</button>
        </div>
        <p class="small muted">One submission only. The contract stores your count encrypted and readable only by your wallet, and later uses FHE min/max to compute settlement without revealing either blind count.</p>
      </div>`;
  };

  const ownViewHtml = (own) => {
    if (own === null) return '';
    if (typeof own === 'object' && own.error) {
      return `<div class="own-count" data-testid="${p}-own-count"><span class="muted small">Your submitted count</span><strong>Submitted encrypted · could not decrypt yet (${escapeHtml(
        own.error,
      )}). Reload the order to retry.</strong></div>`;
    }
    return `<div class="own-count" data-testid="${p}-own-count"><span class="muted small">Your submitted count (readable only by your ${role} wallet)</span><strong data-testid="${p}-own-count-value">${escapeHtml(
      formatQty(own),
    )}</strong></div>`;
  };

  async function loadOrder(orderIdRaw, { keepStatus = false } = {}) {
    const id = Number(orderIdRaw);
    if (!Number.isInteger(id) || id <= 0) {
      setStatus(statusEl, 'error', 'Enter a positive whole order ID.');
      return;
    }
    if (!keepStatus) setStatus(statusEl, 'hidden', '');
    orderIdInput.value = String(id);
    panel.innerHTML = '<div class="status-box wait">Loading order…</div>';
    try {
      const order = await loadPublicOrder(id);
      currentOrderId = id;
      currentOrder = order;
      if (order.exists) {
        addRecentOrder(id);
        recentEl.innerHTML = recentOrdersHtml(p);
      }
      await renderPanel();
    } catch (error) {
      currentOrder = null;
      panel.innerHTML = `<div class="status-box error">${escapeHtml(humanError(error))}</div>`;
    }
  }

  const runSubmit = async () => {
    if (busy || !currentOrder?.exists) return;
    const submitBtn = $(`#${p}-submit-btn`);
    let count;
    try {
      count = parseCount($(`#${p}-count`).value);
    } catch (error) {
      setStatus(statusEl, 'error', escapeHtml(humanError(error)));
      return;
    }
    busy = true;
    if (submitBtn) submitBtn.disabled = true;
    setStatus(statusEl, 'wait', 'Encrypting your count locally with the Zama SDK…');
    try {
      const enc = await encryptInputs([{ type: 'euint64', value: count }], (s) => {
        if (s.phase === 'encrypting')
          setStatus(
            statusEl,
            'wait',
            `Encrypting your count locally (attempt ${s.attempt}/3) and building the input proof…`,
          );
      });
      await sendTx({
        label: cfg.functionName,
        functionName: cfg.functionName,
        args: [BigInt(currentOrder.orderId), enc.encryptedValues[0], enc.inputProof],
        onStatus: (s) => {
          if (s.phase === 'sending')
            setStatus(statusEl, 'wait', `Submitting encrypted count (attempt ${s.attempt}/${s.max})…`);
          if (s.phase === 'retry') {
            setStatus(
              statusEl,
              'warn',
              `Testnet txpool congestion: attempt ${s.attempt}/${s.max} failed (${escapeHtml(s.detail)}). Retrying in ${Math.round(s.delayMs / 1000)}s…`,
            );
          }
          if (s.phase === 'pending')
            setStatus(
              statusEl,
              'wait',
              `Encrypted count submitted. Waiting for confirmation: <a class="mono" href="https://testnet.bscscan.com/tx/${s.hash}" target="_blank" rel="noreferrer">${s.hash}</a>`,
            );
          if (s.phase === 'confirmed')
            setStatus(statusEl, 'wait', 'Count transaction confirmed. Refreshing your view…');
        },
      });
      await loadOrder(currentOrderId, { keepStatus: true });
      setStatus(statusEl, 'ok', 'Your encrypted count was recorded onchain. It cannot be submitted a second time.');
    } catch (error) {
      setStatus(statusEl, 'error', `Count submission failed: ${escapeHtml(humanError(error))}`);
      try {
        await renderPanel();
      } catch {
        // keep error visible
      }
    } finally {
      busy = false;
      const btn = $(`#${p}-submit-btn`);
      if (btn) btn.disabled = false;
    }
  };

  $(`#${p}-load-btn`).addEventListener('click', () => loadOrder(orderIdInput.value));
  orderIdInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadOrder(orderIdInput.value);
  });
  recentEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-recent-order]');
    if (btn) loadOrder(btn.dataset.recentOrder);
  });
  panel.addEventListener('click', (e) => {
    const btn = e.target.closest(`#${p}-submit-btn`);
    if (btn) runSubmit();
  });

  refreshWalletHint();

  return {
    destroy() {},
    onWalletChange() {
      refreshWalletHint();
      if (currentOrder) renderPanel();
    },
  };
}
