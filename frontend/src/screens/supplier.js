import { getAddress, isAddress } from 'viem';
import { DECIMALS } from '../config.js';
import { addRecentOrder, contractFooterHtml, kvGridHtml, orderCardHtml, recentOrdersHtml } from './shared.js';
import {
  canSettle,
  decryptOrderFields,
  encryptInputs,
  expireCountsNow,
  getChainTimestamp,
  loadPublicOrder,
  noteOrStatus,
  partyRole,
  resolutionFlow,
  roleMismatchMessage,
  settleNow,
  settlementFlow,
  sendTx,
  ZERO_ADDRESS,
} from '../actions.js';
import { walletState } from '../wallet.js';
import { escapeHtml, formatCusdc, formatQty, formatTime, humanError, mountTxLog, setStatus } from '../ui.js';

const SUPPLIER_FIELDS = [
  'orderedQty',
  'unitPrice',
  'escrowAmount',
  'billedQty',
  'billable',
  'accepted',
  'heldQty',
  'heldAmount',
  'paidOut',
  'refundedOut',
  'awardedQty',
  'resolutionToSupplier',
  'resolutionToBuyer',
];
const QTY_FIELDS = new Set(['orderedQty', 'billedQty', 'billable', 'accepted', 'heldQty', 'awardedQty']);
const TOKEN_FIELDS = new Set([
  'unitPrice',
  'escrowAmount',
  'heldAmount',
  'paidOut',
  'refundedOut',
  'resolutionToSupplier',
  'resolutionToBuyer',
]);

function fieldValue(name, value) {
  if (value === null || value === undefined) return '—';
  if (QTY_FIELDS.has(name)) return formatQty(value);
  if (TOKEN_FIELDS.has(name)) return formatCusdc(value);
  return escapeHtml(String(value));
}

function parseWholeUint64(input, label) {
  const text = String(input ?? '').trim();
  if (!/^\d+$/.test(text)) throw new Error(`${label} must be a whole number.`);
  const value = BigInt(text);
  if (value > 18446744073709551615n) throw new Error(`${label} must fit in uint64.`);
  return value;
}

function supplierTermsHtml(terms) {
  return `
    <div class="terms-section">
      <h4>Order terms you can decrypt <span class="badge ok">supplier ACL</span></h4>
      ${kvGridHtml([
        ['Buyer ordered qty', fieldValue('orderedQty', terms.orderedQty)],
        ['Unit price', fieldValue('unitPrice', terms.unitPrice)],
        ['Escrow transferred', fieldValue('escrowAmount', terms.escrowAmount)],
        ['Your billed qty', fieldValue('billedQty', terms.billedQty)],
        ['Billable (FHE min)', fieldValue('billable', terms.billable)],
      ])}
    </div>
    <div class="terms-section">
      <h4>Settlement result <span class="badge ok">supplier ACL</span></h4>
      ${kvGridHtml([
        ['Accepted (FHE min)', fieldValue('accepted', terms.accepted)],
        ['Held qty', fieldValue('heldQty', terms.heldQty)],
        ['Held amount', fieldValue('heldAmount', terms.heldAmount)],
        ['Paid to supplier', fieldValue('paidOut', terms.paidOut)],
        ['Refunded to buyer', fieldValue('refundedOut', terms.refundedOut)],
      ])}
      <p class="small muted">Individual clerk and driver counts are never in the supplier's ACL; only the FHE-computed settlement results are readable by buyer and supplier.</p>
    </div>
    <div class="terms-section result-section" data-testid="supplier-results">
      <h4>Your paid / held view</h4>
      <div class="result-grid">
        <div class="result-tile"><span class="muted small">Paid to you</span><strong>${fieldValue('paidOut', terms.paidOut)}</strong></div>
        <div class="result-tile"><span class="muted small">Held amount</span><strong>${fieldValue('heldAmount', terms.heldAmount)}</strong></div>
        <div class="result-tile"><span class="muted small">Refunded to buyer</span><strong>${fieldValue('refundedOut', terms.refundedOut)}</strong></div>
      </div>
    </div>
    <div class="terms-section">
      <h4>Dispute resolution (only if held)</h4>
      ${kvGridHtml([
        ['Awarded qty (FHE min)', fieldValue('awardedQty', terms.awardedQty)],
        ['Resolution to you', fieldValue('resolutionToSupplier', terms.resolutionToSupplier)],
        ['Resolution to buyer', fieldValue('resolutionToBuyer', terms.resolutionToBuyer)],
      ])}
    </div>`;
}

export function mountSupplier(container) {
  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2>Supplier</h2>
          <p class="muted">Decrypt the order terms you are allowed to see, name your driver, confirm the auditor and deadlines, accept, dispatch with an encrypted billed qty, and track what was paid, held or refunded.</p>
        </div>
        <span class="badge info">wallet required for actions</span>
      </div>
      <div class="status-box info" id="supplier-wallet-hint"></div>
    </section>

    <section class="card" data-testid="supplier-orders-card">
      <div class="section-head">
        <h3>Order lookup</h3>
        <span class="badge info">order IDs only in browser history</span>
      </div>
      <div class="lookup-row">
        <input id="supplier-order-id" data-testid="supplier-order-id" class="input" type="number" min="1" step="1" inputmode="numeric" placeholder="Order ID" />
        <button class="btn primary" id="supplier-load-btn" data-testid="supplier-load-btn" type="button">Load order</button>
      </div>
      <div id="supplier-recent">${recentOrdersHtml('supplier')}</div>
      <div id="supplier-order-panel" data-testid="supplier-order-panel"></div>
      <div class="status-box hidden" id="supplier-action-status" data-testid="supplier-action-status"></div>
    </section>

    <section class="card">
      <h3>Session transactions</h3>
      <div id="supplier-txlog"></div>
      ${contractFooterHtml()}
    </section>
  `;

  const $ = (sel) => container.querySelector(sel);
  const walletHint = $('#supplier-wallet-hint');
  const orderPanel = $('#supplier-order-panel');
  const actionStatus = $('#supplier-action-status');
  const orderIdInput = $('#supplier-order-id');
  const recentEl = $('#supplier-recent');
  const unsubTx = mountTxLog($('#supplier-txlog'));

  let currentOrder = null;
  let currentTerms = null;
  let busy = false;

  const refreshWalletHint = () => {
    if (!walletState.connected) {
      setStatus(
        walletHint,
        'info',
        'Connect the supplier wallet to decrypt supplier terms and act. Public order information can still be loaded.',
      );
    } else if (walletState.chainIdHex !== '0x61') {
      setStatus(walletHint, 'error', 'Wrong network: switch to BSC testnet (chain 97) in the header before acting.');
    } else {
      setStatus(
        walletHint,
        'ok',
        `Connected wallet: <span class="mono">${escapeHtml(walletState.address)}</span>. Any wallet that is not this order's supplier sees a wrong-wallet error and no private terms.`,
      );
    }
  };

  const buildActions = async (order, _terms) => {
    const now = await getChainTimestamp();
    const s = order.status;
    const id = order.orderId;
    if (s === 1) {
      return `<p class="small muted">Waiting for the buyer to finalize funding with the public gateway proof. You cannot accept yet.</p>`;
    }
    if (s === 2) {
      return `<p class="small muted">Funding failed. The contract returned whatever moved to the buyer; nothing to accept or dispatch.</p>`;
    }
    if (s === 3) {
      if (now > order.acceptDeadline) {
        return `<p class="small muted">The accept deadline passed. The buyer can cancel and refund escrow; this screen cannot accept anymore.</p>`;
      }
      return `
        <h4>Accept order, name driver &amp; approve auditor/deadlines</h4>
        <label class="field">
          <span>Driver wallet (blind count only; must differ from all other roles)</span>
          <input id="supplier-driver" data-testid="supplier-driver" type="text" placeholder="0x…" spellcheck="false" />
        </label>
        <div class="kv-grid compact">
          <div class="kv"><dt>Auditor you are approving</dt><dd class="mono small">${escapeHtml(order.auditor)}</dd></div>
          <div class="kv"><dt>Dispatch deadline you are approving</dt><dd class="small">${escapeHtml(formatTime(order.dispatchDeadline))}</dd></div>
          <div class="kv"><dt>Count deadline you are approving</dt><dd class="small">${escapeHtml(formatTime(order.countDeadline))}</dd></div>
          <div class="kv"><dt>Dispute deadline you are approving</dt><dd class="small">${escapeHtml(formatTime(order.disputeDeadline))}</dd></div>
        </div>
        <label class="checkbox-field">
          <input id="supplier-confirm" data-testid="supplier-confirm" type="checkbox" />
          <span>I approve this auditor and these three deadlines, and I understand the named clerk and driver count blind while the contract pays the lowest accepted quantity.</span>
        </label>
        <div class="action-row">
          <button class="btn primary action-btn" data-action="accept" id="supplier-accept-btn" data-testid="supplier-accept-btn" type="button" disabled>Accept order &amp; name driver</button>
        </div>
        <p class="small muted">Accept must be confirmed onchain before ${escapeHtml(formatTime(order.acceptDeadline))} (UTC). The driver wallet is fixed by this transaction.</p>`;
    }
    if (s === 4) {
      if (now > order.dispatchDeadline) {
        return `<p class="small muted">The dispatch deadline passed. The buyer can refund the undispatched escrow; dispatch is closed.</p>`;
      }
      return `
        <h4>Dispatch with encrypted billed qty</h4>
        <label class="field">
          <span>Your billed qty (whole items, encrypted locally before sending)</span>
          <input id="supplier-billed" data-testid="supplier-billed" type="number" min="0" step="1" inputmode="numeric" placeholder="e.g. 40" />
        </label>
        <div class="action-row">
          <button class="btn primary action-btn" data-action="dispatch" id="supplier-dispatch-btn" data-testid="supplier-dispatch-btn" type="button">Encrypt billed qty &amp; dispatch</button>
        </div>
        <p class="small muted">The contract computes billable = FHE.min(orderedQty, billedQty). You can decrypt your own bill and billable above. Dispatch once, before ${escapeHtml(formatTime(order.dispatchDeadline))} (UTC).</p>`;
    }
    if (s === 5) {
      let both = false;
      try {
        both = await canSettle(id, walletState.address);
      } catch (error) {
        return `<div class="status-box error">Could not check count readiness: ${escapeHtml(humanError(error))}</div>`;
      }
      if (both) {
        return `<h4>Both blind counts are in</h4>
          <div class="action-row"><button class="btn primary action-btn" data-action="settle" type="button">Settle now (keeper action; computes encrypted pay, refund, hold)</button></div>`;
      }
      if (now > order.countDeadline) {
        return `<h4>Count deadline passed with a missing blind count</h4>
          <div class="action-row"><button class="btn warn-btn action-btn" data-action="expireCounts" type="button">Expire missing counts (hold billable amount)</button></div>
          <p class="small muted">The contract never settles on a single count: it holds billable × unit price and refunds the rest to the buyer.</p>`;
      }
      return `<p class="small muted">Counts in progress. Settlement cannot start until both the clerk and driver submit, or the count deadline passes.</p>`;
    }
    if (s === 6) {
      return `<h4>Settlement transfers pending finalization</h4>
        <div class="action-row"><button class="btn primary action-btn" data-action="finalizeSettlement" type="button">Finalize settlement (gateway-proof gated)</button></div>
        <p class="small muted">Retries only outstanding transfers to fixed targets if needed, then verifies the public held &gt; 0 flag to set Settled or Disputed.</p>`;
    }
    if (s === 7) {
      return `<p class="small ok-text">Settled. Your paid / held view above is readable by your supplier wallet only (plus buyer).</p>`;
    }
    if (s === 8) {
      if (now <= order.disputeDeadline) {
        return `<h4>Disputed: held amount is waiting</h4>
          <div class="action-row"><button class="btn warn-btn action-btn" data-action="acceptHeld" type="button">Accept held: return all held amount to buyer</button></div>
          <p class="small muted">Accepting returns the entire held amount to the buyer. Otherwise the named auditor can submit an encrypted award before ${escapeHtml(formatTime(order.disputeDeadline))} (UTC).</p>`;
      }
      return `<h4>Auditor deadline passed (keeper action)</h4>
        <div class="action-row"><button class="btn warn-btn action-btn" data-action="auditorTimeout" type="button">Trigger auditor timeout (50/50 split)</button></div>
        <p class="small muted">After the dispute deadline anyone may trigger the timeout: supplier gets half of the held amount rounded down, buyer gets the rest (odd base unit goes to buyer).</p>`;
    }
    if (s === 9) {
      return `<p class="small ok-text">Resolved. Your final resolution amounts above are readable by your supplier wallet only (plus buyer and auditor).</p>`;
    }
    if (s === 10) {
      return `<p class="small muted">Cancelled before acceptance. Escrow refund goes to the buyer; nothing is payable to the supplier.</p>`;
    }
    if (s === 11) {
      return `<h4>Resolution transfers pending finalization</h4>
        <div class="action-row"><button class="btn primary action-btn" data-action="finalizeResolution" type="button">Finalize resolution (gateway-proof gated)</button></div>
        <p class="small muted">Retries only outstanding fixed-target transfers if the public completion flag is false, then finalizes Resolved.</p>`;
    }
    return '<p class="small muted">No supplier action for this status.</p>';
  };

  const renderOrder = async () => {
    if (!currentOrder) return;
    const order = currentOrder;
    const header = orderCardHtml(order);
    if (!order.exists) {
      orderPanel.innerHTML = `${header}<div class="status-box error">Order does not exist yet.</div>`;
      return;
    }
    if (!walletState.connected) {
      orderPanel.innerHTML = `${header}<div class="status-box info" data-testid="supplier-wallet-locked">Connect the supplier wallet to decrypt terms and act. Nothing private is requested before then.</div>`;
      return;
    }
    if (walletState.chainIdHex !== '0x61') {
      orderPanel.innerHTML = `${header}<div class="status-box error">Wrong network: switch to BSC testnet (chain 97) in the header.</div>`;
      return;
    }
    if (partyRole(order, walletState.address) !== 'supplier') {
      orderPanel.innerHTML = `${header}
        <div class="status-box error" data-testid="supplier-wrong-wallet">${escapeHtml(roleMismatchMessage('supplier', order, walletState.address))} No encrypted terms were requested and no action is available.</div>`;
      return;
    }

    orderPanel.innerHTML = `${header}<div class="status-box info">Decrypting your authorized supplier terms with the Zama SDK…</div>`;
    let terms = currentTerms && currentTerms.orderId === order.orderId ? currentTerms.values : null;
    try {
      const dec = await decryptOrderFields(order.orderId, SUPPLIER_FIELDS);
      terms = dec.values;
      currentTerms = { orderId: order.orderId, values: terms };
    } catch (error) {
      if (terms === null) {
        orderPanel.innerHTML = `${header}<div class="status-box error" data-testid="supplier-decrypt-error">${escapeHtml(humanError(error))}</div>`;
        return;
      }
    }
    const actions = await buildActions(order, terms);
    orderPanel.innerHTML = `${header}
      ${supplierTermsHtml(terms)}
      <div class="action-panel" data-testid="supplier-actions">
        <h4>Next step</h4>
        ${actions}
      </div>`;
    const confirm = $('#supplier-confirm');
    if (confirm && walletState.connected) {
      const acceptBtn = $('#supplier-accept-btn');
      if (acceptBtn) acceptBtn.disabled = !confirm.checked;
      confirm.addEventListener('change', () => {
        if (acceptBtn) acceptBtn.disabled = !confirm.checked;
      });
    }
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
      recentEl.innerHTML = recentOrdersHtml('supplier');
      await renderOrder();
    } catch (error) {
      currentOrder = null;
      orderPanel.innerHTML = `<div class="status-box error">${escapeHtml(humanError(error))}</div>`;
    }
  }

  $('#supplier-load-btn').addEventListener('click', () => loadOrder(orderIdInput.value));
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
      const result = await fn((s) => {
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
      const extra =
        result?.held === true
          ? ' Final status: Disputed (held > 0).'
          : result?.held === false
            ? ' Final status: Settled (held = 0).'
            : '';
      setStatus(actionStatus, 'ok', `${label} completed.${extra}`);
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
      const confirm = $('#supplier-confirm');
      const acceptBtn = $('#supplier-accept-btn');
      if (confirm && acceptBtn) acceptBtn.disabled = !confirm.checked;
    }
  };

  orderPanel.addEventListener('click', async (event) => {
    if (busy) return;
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = currentOrder?.orderId;
    if (!id) return;
    if (action === 'accept') {
      const confirm = $('#supplier-confirm');
      if (!confirm?.checked) {
        setStatus(
          actionStatus,
          'error',
          'Tick the approval checkbox to confirm the auditor and deadlines before accepting.',
        );
        return;
      }
      const raw = $('#supplier-driver').value.trim();
      if (!isAddress(raw)) {
        setStatus(actionStatus, 'error', 'Driver wallet must be a valid 0x address.');
        return;
      }
      const driver = getAddress(raw);
      if (driver === ZERO_ADDRESS) {
        setStatus(actionStatus, 'error', 'Driver wallet cannot be the zero address.');
        return;
      }
      const clash = [
        ['buyer', currentOrder.buyer],
        ['supplier', currentOrder.supplier],
        ['clerk', currentOrder.clerk],
        ['auditor', currentOrder.auditor],
        ['you', walletState.address],
      ].find(([, addr]) => addr && addr.toLowerCase() === driver.toLowerCase());
      if (clash) {
        setStatus(actionStatus, 'error', `Driver wallet must differ from the ${clash[0]} and all other roles.`);
        return;
      }
      await runOrderAction('Accept order', (onStatus) =>
        sendTx({
          label: 'supplierAccept',
          functionName: 'supplierAccept',
          args: [
            BigInt(id),
            driver,
            currentOrder.auditor,
            BigInt(currentOrder.dispatchDeadline),
            BigInt(currentOrder.countDeadline),
            BigInt(currentOrder.disputeDeadline),
          ],
          onStatus,
        }),
      );
    } else if (action === 'dispatch') {
      try {
        const billed = parseWholeUint64($('#supplier-billed').value, 'Billed qty');
        await runOrderAction('Dispatch', async (onStatus) => {
          onStatus({
            phase: 'note',
            detail: 'encrypting billed qty locally with the Zama SDK and building the input proof…',
          });
          const enc = await encryptInputs([{ type: 'euint64', value: billed }], onStatus);
          await sendTx({
            label: 'dispatch',
            functionName: 'dispatch',
            args: [BigInt(id), enc.encryptedValues[0], enc.inputProof],
            onStatus,
          });
        });
      } catch (error) {
        setStatus(actionStatus, 'error', escapeHtml(humanError(error)));
      }
    } else if (action === 'settle') {
      await runOrderAction('Settle', (onStatus) => settleNow(id, onStatus));
    } else if (action === 'expireCounts') {
      await runOrderAction('Expire missing counts', (onStatus) => expireCountsNow(id, onStatus));
    } else if (action === 'finalizeSettlement') {
      await runOrderAction('Finalize settlement', (onStatus) => settlementFlow(id, noteOrStatus(onStatus)));
    } else if (action === 'acceptHeld') {
      await runOrderAction('Accept held (return to buyer)', (onStatus) =>
        sendTx({ label: 'supplierAcceptHeld', functionName: 'supplierAcceptHeld', args: [BigInt(id)], onStatus }),
      );
    } else if (action === 'auditorTimeout') {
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
