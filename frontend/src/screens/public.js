import { KIND } from '../config.js';
import { contractFooterHtml, orderCardHtml, recentOrdersHtml } from './shared.js';
import { getHandle, loadPublicOrder } from '../actions.js';
import { getReadOnlySdk } from '../actions.js';
import { decryptPublicBool, isZeroHandle } from '../zama.js';
import { escapeHtml, humanError, setStatus } from '../ui.js';

export function mountPublic(container) {
  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2>Public status</h2>
          <p class="muted">No wallet needed. This page shows only public order facts: wallets, timing, generic item name, status and the public <code>held &gt; 0</code> flag. It never requests or displays ordered qty, billed qty, counts, unit price or any amount.</p>
        </div>
        <span class="badge info">no wallet needed</span>
      </div>
    </section>

    <section class="card" data-testid="public-orders-card">
      <div class="lookup-row">
        <input id="public-order-id" data-testid="public-order-id" class="input" type="number" min="1" step="1" inputmode="numeric" placeholder="Order ID" />
        <button class="btn primary" id="public-load-btn" data-testid="public-load-btn" type="button">Load public status</button>
      </div>
      <div id="public-recent">${recentOrdersHtml('public')}</div>
      <div id="public-order-panel" data-testid="public-order-panel"></div>
      <div class="status-box hidden" id="public-status" data-testid="public-status"></div>
    </section>

    <section class="card">
      <div class="contract-footer-wrap">${contractFooterHtml()}</div>
    </section>
  `;

  const $ = (sel) => container.querySelector(sel);
  const panel = $('#public-order-panel');
  const statusEl = $('#public-status');
  const orderIdInput = $('#public-order-id');
  const recentEl = $('#public-recent');

  let currentOrder = null;

  const heldHtml = (
    label,
    kind,
    note,
  ) => `<div class="held-flag" data-testid="public-held-flag" data-held-kind="${escapeHtml(kind)}">
      <span class="muted small">${escapeHtml(label)}</span>
      <strong>${escapeHtml(note)}</strong>
    </div>`;

  const readHeldFlag = async (order) => {
    const status = order.status;
    const id = order.orderId;
    if (status === 0 || status === 1 || status === 2 || status === 3 || status === 4 || status === 5) {
      return heldHtml('held > 0', 'not-published', 'not published yet (only after settlement transfer completion)');
    }
    if (status === 6) {
      return heldHtml('held > 0', 'pending', 'not published yet (settlement transfers pending finalization)');
    }
    if (status === 10) {
      return heldHtml('held > 0', 'never', 'false (cancelled before settlement; no amount was held)');
    }
    const handle = await getHandle(id, KIND.settlementFlag);
    if (isZeroHandle(handle)) {
      if (status === 9 || status === 11) {
        return heldHtml(
          'held > 0',
          'implicit-true',
          'true (this order reached dispute resolution; it was finalized as Disputed with held > 0)',
        );
      }
      return heldHtml('held > 0', 'not-published', 'not published yet');
    }
    const sdk = await getReadOnlySdk();
    const dec = await decryptPublicBool(sdk, handle, () => {});
    if (dec.value === null) return heldHtml('held > 0', 'unavailable', 'public flag handle is zero');
    if (status === 7) {
      return heldHtml('held > 0', 'held-false', `false (Settled: public flag decrypted ${String(dec.value)})`);
    }
    if (status === 8) {
      return heldHtml('held > 0', 'held-true', `true (Disputed: public flag decrypted ${String(dec.value)})`);
    }
    if (status === 9 || status === 11) {
      return heldHtml(
        'held > 0',
        'resolution-completion',
        `true (Disputed earlier with held > 0; the current public flag now reports resolution transfer completion = ${String(dec.value)})`,
      );
    }
    return heldHtml('held > 0', 'flag', `public flag decrypted ${String(dec.value)}`);
  };

  const renderOrder = async () => {
    const order = currentOrder;
    if (!order) return;
    if (!order.exists) {
      panel.innerHTML = '<div class="status-box error">Order does not exist on chain 97.</div>';
      return;
    }
    panel.innerHTML = `${orderCardHtml(order)}
      <div class="status-box wait">Reading the public held &gt; 0 flag from chain 97 (no wallet needed)…</div>`;
    try {
      const held = await readHeldFlag(order);
      panel.innerHTML = `${orderCardHtml(order)}
        ${held}
        <p class="small muted">Public page: wallets, timing, generic item name, status and the held &gt; 0 flag only. No ordered qty, billed qty, blind counts, unit price, paid, held or refund amount is fetched or displayed.</p>`;
    } catch (error) {
      panel.innerHTML = `${orderCardHtml(order)}
        <div class="status-box error">Could not read the public held flag: ${escapeHtml(humanError(error))}. Press “Load public status” to retry. No private data was requested.</div>`;
    }
  };

  async function loadOrder(orderIdRaw) {
    const id = Number(orderIdRaw);
    if (!Number.isInteger(id) || id <= 0) {
      setStatus(statusEl, 'error', 'Enter a positive whole order ID.');
      return;
    }
    setStatus(statusEl, 'hidden', '');
    orderIdInput.value = String(id);
    panel.innerHTML = '<div class="status-box wait">Loading public order information from chain 97…</div>';
    try {
      const order = await loadPublicOrder(id);
      currentOrder = order;
      if (order.exists) {
        const recent = JSON.parse(localStorage.getItem('blinddock_recent_orders_v1') ?? '[]');
        const next = [id, ...(Array.isArray(recent) ? recent.filter((x) => x !== id) : [])].slice(0, 8);
        try {
          localStorage.setItem('blinddock_recent_orders_v1', JSON.stringify(next));
        } catch {
          // localStorage may be unavailable; recent IDs are convenience only
        }
        recentEl.innerHTML = recentOrdersHtml('public');
      }
      await renderOrder();
    } catch (error) {
      currentOrder = null;
      panel.innerHTML = `<div class="status-box error">${escapeHtml(humanError(error))}</div>`;
    }
  }

  $('#public-load-btn').addEventListener('click', () => loadOrder(orderIdInput.value));
  orderIdInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadOrder(orderIdInput.value);
  });
  recentEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-recent-order]');
    if (btn) loadOrder(btn.dataset.recentOrder);
  });

  return {
    destroy() {},
    onWalletChange() {
      // Public status never depends on a wallet.
    },
  };
}
