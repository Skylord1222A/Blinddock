import { addRecentOrder, contractFooterHtml, kvGridHtml, orderCardHtml, recentOrdersHtml } from './shared.js';
import {
  decryptOrderFields,
  encryptInputs,
  getChainTimestamp,
  loadPublicOrder,
  noteOrStatus,
  partyRole,
  resolutionFlow,
  roleMismatchMessage,
  sendTx,
} from '../actions.js';
import { walletState } from '../wallet.js';
import {
  escapeHtml,
  formatCusdc,
  formatQty,
  formatTime,
  humanError,
  mountTxLog,
  setStatus,
  statusLabel,
} from '../ui.js';

const AUDITOR_FIELDS = [
  'orderedQty',
  'unitPrice',
  'billedQty',
  'billable',
  'clerkCount',
  'driverCount',
  'accepted',
  'heldQty',
  'heldAmount',
  'awardedQty',
  'resolutionToSupplier',
  'resolutionToBuyer',
];

const QTY_FIELDS = new Set([
  'orderedQty',
  'billedQty',
  'billable',
  'clerkCount',
  'driverCount',
  'accepted',
  'heldQty',
  'awardedQty',
]);
const TOKEN_FIELDS = new Set(['unitPrice', 'heldAmount', 'resolutionToSupplier', 'resolutionToBuyer']);

function fieldValue(name, value) {
  if (value === null || value === undefined) return '—';
  if (QTY_FIELDS.has(name)) return formatQty(value);
  if (TOKEN_FIELDS.has(name)) return formatCusdc(value);
  return escapeHtml(String(value));
}

function parseAward(input) {
  const text = String(input ?? '').trim();
  if (!/^\d+$/.test(text)) throw new Error('Award qty must be a whole number (0 or more).');
  const value = BigInt(text);
  if (value > 18446744073709551615n) throw new Error('Award qty must fit in uint64.');
  return value;
}

function auditorTermsHtml(terms) {
  return `
    <div class="terms-section">
      <h4>Disputed order context <span class="badge ok">auditor ACL granted on Disputed</span></h4>
      ${kvGridHtml([
        ['Buyer ordered qty', fieldValue('orderedQty', terms.orderedQty)],
        ['Unit price', fieldValue('unitPrice', terms.unitPrice)],
        ['Supplier billed qty', fieldValue('billedQty', terms.billedQty)],
        ['Billable (FHE min)', fieldValue('billable', terms.billable)],
        ['Clerk blind count', fieldValue('clerkCount', terms.clerkCount)],
        ['Driver blind count', fieldValue('driverCount', terms.driverCount)],
        ['Accepted (FHE min)', fieldValue('accepted', terms.accepted)],
        ['Held qty', fieldValue('heldQty', terms.heldQty)],
        ['Held amount', fieldValue('heldAmount', terms.heldAmount)],
      ])}
      <p class="small muted">A count shows “—” when that role never submitted (expired counts) or the handle is not granted. Escrow and paid/refunded totals are not in the auditor ACL.</p>
    </div>
    <div class="terms-section result-section" data-testid="auditor-resolution">
      <h4>Resolution result</h4>
      ${kvGridHtml([
        ['Awarded qty (FHE min(awardQty, heldQty))', fieldValue('awardedQty', terms.awardedQty)],
        ['Resolution to supplier', fieldValue('resolutionToSupplier', terms.resolutionToSupplier)],
        ['Resolution to buyer', fieldValue('resolutionToBuyer', terms.resolutionToBuyer)],
      ])}
    </div>`;
}

export function mountAuditor(container) {
  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2>Auditor</h2>
          <p class="muted">The auditor only receives decryption rights when a settlement is finalized as Disputed (held &gt; 0), and only for that named order. Award an encrypted quantity; the contract pays the supplier the smaller of your award and the held qty, and the rest goes to the buyer.</p>
        </div>
        <span class="badge info">held/disputed orders only</span>
      </div>
      <div class="status-box info" id="auditor-wallet-hint"></div>
    </section>

    <section class="card" data-testid="auditor-orders-card">
      <div class="section-head">
        <h3>Disputed order lookup</h3>
        <span class="badge info">order IDs only in browser history</span>
      </div>
      <div class="lookup-row">
        <input id="auditor-order-id" data-testid="auditor-order-id" class="input" type="number" min="1" step="1" inputmode="numeric" placeholder="Order ID" />
        <button class="btn primary" id="auditor-load-btn" data-testid="auditor-load-btn" type="button">Load order</button>
      </div>
      <div id="auditor-recent">${recentOrdersHtml('auditor')}</div>
      <div id="auditor-order-panel" data-testid="auditor-order-panel"></div>
      <div class="status-box hidden" id="auditor-action-status" data-testid="auditor-action-status"></div>
    </section>

    <section class="card">
      <h3>Session transactions</h3>
      <div id="auditor-txlog"></div>
      ${contractFooterHtml()}
    </section>
  `;

  const $ = (sel) => container.querySelector(sel);
  const walletHint = $('#auditor-wallet-hint');
  const orderPanel = $('#auditor-order-panel');
  const actionStatus = $('#auditor-action-status');
  const orderIdInput = $('#auditor-order-id');
  const recentEl = $('#auditor-recent');
  const unsubTx = mountTxLog($('#auditor-txlog'));

  let currentOrder = null;
  let currentTerms = null;
  let busy = false;

  const refreshWalletHint = () => {
    if (!walletState.connected) {
      setStatus(
        walletHint,
        'info',
        'Connect the named auditor wallet. Encrypted records are requested only for an order finalized as held/disputed.',
      );
    } else if (walletState.chainIdHex !== '0x61') {
      setStatus(walletHint, 'error', 'Wrong network: switch to BSC testnet (chain 97) in the header.');
    } else {
      setStatus(
        walletHint,
        'ok',
        `Connected wallet: <span class="mono">${escapeHtml(walletState.address)}</span>. Only a named auditor of a held/disputed order can decrypt it.`,
      );
    }
  };

  const minimalHead = (order) =>
    `<div class="order-head"><div><div class="eyebrow">Order #${order.orderId}</div><h3 class="order-item">${escapeHtml(
      order.itemName || 'Untitled item',
    )}</h3></div><span class="status-pill" data-testid="order-status">${escapeHtml(statusLabel(order.status))}</span></div>`;

  const buildActions = async (order, _terms) => {
    const now = await getChainTimestamp();
    const s = order.status;
    const id = order.orderId;
    if (s === 8) {
      if (now <= order.disputeDeadline) {
        return `<h4>Encrypted awardQty</h4>
          <label class="field">
            <span>Award qty (whole items, encrypted locally; award is clamped under FHE to held qty)</span>
            <input id="auditor-award" data-testid="auditor-award" type="number" min="0" step="1" inputmode="numeric" placeholder="e.g. 1" />
          </label>
          <div class="action-row">
            <button class="btn primary action-btn" data-action="award" id="auditor-award-btn" data-testid="auditor-award-btn" type="button">Encrypt awardQty &amp; submit award</button>
          </div>
          <p class="small muted">awardedQty = FHE.min(awardQty, heldQty); supplier gets awardedQty × unitPrice; buyer gets the rest of the held amount. One award only, before ${escapeHtml(formatTime(order.disputeDeadline))} (UTC).</p>`;
      }
      return `<h4>Dispute deadline passed</h4>
        <div class="action-row"><button class="btn warn-btn action-btn" data-action="timeout" type="button">Trigger auditor timeout (50/50 split)</button></div>
        <p class="small muted">The auditor can no longer award. Anyone may trigger the timeout: supplier gets half of the held amount rounded down, the odd base unit goes to the buyer.</p>`;
    }
    if (s === 11) {
      return `<h4>Resolution transfers pending finalization</h4>
        <div class="action-row"><button class="btn primary action-btn" data-action="finalizeResolution" type="button">Finalize resolution (gateway-proof gated)</button></div>
        <p class="small muted">Retries only outstanding fixed-target transfers if the public completion flag is false, then sets Resolved.</p>`;
    }
    if (s === 9) {
      return `<p class="small ok-text">Resolved. The resolution amounts above are readable by the auditor, buyer and supplier for this disputed order only.</p>`;
    }
    return '<p class="small muted">No auditor action for this status.</p>';
  };

  const renderOrder = async () => {
    if (!currentOrder) return;
    const order = currentOrder;
    if (!order.exists) {
      orderPanel.innerHTML = '<div class="status-box error">Order does not exist yet.</div>';
      return;
    }
    if (!walletState.connected) {
      orderPanel.innerHTML = `${minimalHead(order)}<div class="status-box info" data-testid="auditor-wallet-locked">Connect the named auditor wallet to check whether this order is held/disputed. No encrypted data is requested before then.</div>`;
      return;
    }
    if (walletState.chainIdHex !== '0x61') {
      orderPanel.innerHTML = `${minimalHead(order)}<div class="status-box error">Wrong network: switch to BSC testnet (chain 97) in the header.</div>`;
      return;
    }
    if (partyRole(order, walletState.address) !== 'auditor') {
      orderPanel.innerHTML = `${minimalHead(order)}
        <div class="status-box error" data-testid="auditor-wrong-wallet">${escapeHtml(roleMismatchMessage('auditor', order, walletState.address))} No encrypted terms were requested and no award is available.</div>`;
      return;
    }
    if (order.status !== 8 && order.status !== 9 && order.status !== 11) {
      orderPanel.innerHTML = `${minimalHead(order)}
        <div class="status-box info" data-testid="auditor-not-disputed">This order is not held/disputed. The auditor ACL is granted only when settlement is finalized as Disputed (held &gt; 0); no encrypted data was requested.</div>`;
      return;
    }

    orderPanel.innerHTML = `${orderCardHtml(order)}<div class="status-box info">Decrypting the auditor-authorized disputed fields with the Zama SDK…</div>`;
    let terms = currentTerms && currentTerms.orderId === order.orderId ? currentTerms.values : null;
    try {
      const dec = await decryptOrderFields(order.orderId, AUDITOR_FIELDS);
      terms = dec.values;
      currentTerms = { orderId: order.orderId, values: terms };
    } catch (error) {
      if (terms === null) {
        orderPanel.innerHTML = `${orderCardHtml(order)}<div class="status-box error" data-testid="auditor-decrypt-error">${escapeHtml(
          humanError(error),
        )} The auditor ACL is only granted on held/disputed orders.</div>`;
        return;
      }
    }
    const actions = await buildActions(order, terms);
    orderPanel.innerHTML = `${orderCardHtml(order)}
      ${auditorTermsHtml(terms)}
      <div class="action-panel" data-testid="auditor-actions">
        <h4>Next step</h4>
        ${actions}
      </div>`;
  };

  async function loadOrder(orderIdRaw, { keepActionStatus = false } = {}) {
    const id = Number(orderIdRaw);
    if (!Number.isInteger(id) || id <= 0) {
      setStatus(actionStatus, 'error', 'Enter a positive whole order ID.');
      return;
    }
    if (!keepActionStatus) setStatus(actionStatus, 'hidden', '');
    orderIdInput.value = String(id);
    orderPanel.innerHTML = '<div class="status-box wait">Loading public order information from chain 97…</div>';
    try {
      const order = await loadPublicOrder(id);
      if (!order.exists) throw new Error(`Order #${id} does not exist on chain 97.`);
      currentOrder = order;
      currentTerms = null;
      addRecentOrder(id);
      recentEl.innerHTML = recentOrdersHtml('auditor');
      await renderOrder();
    } catch (error) {
      currentOrder = null;
      orderPanel.innerHTML = `<div class="status-box error">${escapeHtml(humanError(error))}</div>`;
    }
  }

  $('#auditor-load-btn').addEventListener('click', () => loadOrder(orderIdInput.value));
  orderIdInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadOrder(orderIdInput.value);
  });
  recentEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-recent-order]');
    if (btn) loadOrder(btn.dataset.recentOrder);
  });

  const runOrderAction = async (label, fn) => {
    if (busy) return;
    busy = true;
    orderPanel.querySelectorAll('button').forEach((b) => (b.disabled = true));
    setStatus(actionStatus, 'wait', `${label}…`);
    try {
      await fn((s) => {
        if (s.phase === 'encrypting')
          setStatus(actionStatus, 'wait', `${label} · encrypting locally with Zama FHE (attempt ${s.attempt}/3)…`);
        if (s.phase === 'sending')
          setStatus(actionStatus, 'wait', `${label} · submitting (attempt ${s.attempt}/${s.max})…`);
        if (s.phase === 'note') setStatus(actionStatus, 'wait', `${label} · ${escapeHtml(s.detail)}`);
        if (s.phase === 'retry') {
          setStatus(
            actionStatus,
            'warn',
            `${label} · txpool/RPC congestion: attempt ${s.attempt}/${s.max} failed (${escapeHtml(s.detail)}). Retrying in ${Math.round(s.delayMs / 1000)}s…`,
          );
        }
        if (s.phase === 'pending')
          setStatus(
            actionStatus,
            'wait',
            `${label} · pending <a class="mono" href="https://testnet.bscscan.com/tx/${s.hash}" target="_blank" rel="noreferrer">${s.hash}</a>`,
          );
        if (s.phase === 'confirmed') setStatus(actionStatus, 'wait', `${label} · confirmed. Refreshing order…`);
      });
      await loadOrder(currentOrder.orderId, { keepActionStatus: true });
      setStatus(actionStatus, 'ok', `${label} completed.`);
    } catch (error) {
      setStatus(actionStatus, 'error', `${label} failed: ${escapeHtml(humanError(error))}`);
      try {
        if (currentOrder) await renderOrder();
      } catch {
        // keep the error visible
      }
    } finally {
      busy = false;
      orderPanel.querySelectorAll('button').forEach((b) => (b.disabled = false));
    }
  };

  orderPanel.addEventListener('click', async (event) => {
    if (busy) return;
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = currentOrder?.orderId;
    if (!id) return;
    if (action === 'award') {
      try {
        const awardQty = parseAward($('#auditor-award').value);
        await runOrderAction('Submit encrypted award', async (onStatus) => {
          onStatus({
            phase: 'note',
            detail: 'encrypting awardQty locally with the Zama SDK and building the input proof…',
          });
          const enc = await encryptInputs([{ type: 'euint64', value: awardQty }], onStatus);
          await sendTx({
            label: 'auditorAward',
            functionName: 'auditorAward',
            args: [BigInt(id), enc.encryptedValues[0], enc.inputProof],
            onStatus,
          });
        });
      } catch (error) {
        setStatus(actionStatus, 'error', escapeHtml(humanError(error)));
      }
    } else if (action === 'timeout') {
      await runOrderAction('Trigger auditor timeout', (onStatus) =>
        sendTx({ label: 'resolveAuditorTimeout', functionName: 'resolveAuditorTimeout', args: [BigInt(id)], onStatus }),
      );
    } else if (action === 'finalizeResolution') {
      await runOrderAction('Finalize resolution', (onStatus) => resolutionFlow(id, noteOrStatus(onStatus)));
    }
  });

  refreshWalletHint();

  return {
    destroy() {
      unsubTx?.();
    },
    onWalletChange() {
      refreshWalletHint();
      if (currentOrder) renderOrder();
    },
  };
}
