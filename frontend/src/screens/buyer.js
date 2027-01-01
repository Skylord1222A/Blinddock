import { getAddress, isAddress } from 'viem';
import { CUSDC_ADDRESS, DECIMALS, DOCK_ADDRESS, MAX_QTY, MAX_UNIT_PRICE_BASE, USDC_ADDRESS } from '../config.js';
import { erc20Abi, wrapperAbi } from '../abi.js';
import { addRecentOrder, contractFooterHtml, kvGridHtml, orderCardHtml, recentOrdersHtml } from './shared.js';
import {
  canSettle,
  decryptOrderFields,
  expireCountsNow,
  finalizeFundingFlow,
  getChainTimestamp,
  loadPublicOrder,
  noteOrStatus,
  partyRole,
  readOrderCount,
  resolutionFlow,
  roleMismatchMessage,
  settleNow,
  settlementFlow,
  sendContractTx,
  sendTx,
  encryptInputs,
  getSignerSdk,
  ZERO_ADDRESS,
} from '../actions.js';
import { decryptUint64Handles, syncClock } from '../zama.js';
import { publicClient, requireConnectedWallet, walletState } from '../wallet.js';
import {
  escapeHtml,
  formatBaseUnits,
  formatCusdc,
  formatQty,
  humanError,
  mountTxLog,
  parseDecimalToBase,
  parsePositiveInt,
  setStatus,
} from '../ui.js';

const PARTY_FIELDS = [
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

function termsHtml(terms) {
  return `
    <div class="terms-section">
      <h4>Your encrypted terms <span class="badge ok">buyer ACL</span></h4>
      ${kvGridHtml([
        ['Ordered qty', fieldValue('orderedQty', terms.orderedQty)],
        ['Unit price', fieldValue('unitPrice', terms.unitPrice)],
        ['Escrow transferred', fieldValue('escrowAmount', terms.escrowAmount), 'returned transferred amount handle'],
      ])}
    </div>
    <div class="terms-section">
      <h4>Dispatch &amp; settlement (FHE-computed)</h4>
      ${kvGridHtml([
        ['Supplier billed qty', fieldValue('billedQty', terms.billedQty)],
        ['Billable (FHE min)', fieldValue('billable', terms.billable)],
        ['Accepted (FHE min)', fieldValue('accepted', terms.accepted)],
        ['Held qty', fieldValue('heldQty', terms.heldQty)],
        ['Held amount', fieldValue('heldAmount', terms.heldAmount)],
      ])}
      <p class="small muted">Individual clerk and driver counts are never in the buyer's ACL; only the FHE-computed results are readable by buyer and supplier.</p>
    </div>
    <div class="terms-section result-section" data-testid="buyer-results">
      <h4>Paid / held / refund result</h4>
      <div class="result-grid">
        <div class="result-tile"><span class="muted small">Supplier paid</span><strong>${fieldValue('paidOut', terms.paidOut)}</strong></div>
        <div class="result-tile"><span class="muted small">Held amount</span><strong>${fieldValue('heldAmount', terms.heldAmount)}</strong></div>
        <div class="result-tile"><span class="muted small">Buyer refunded</span><strong>${fieldValue('refundedOut', terms.refundedOut)}</strong></div>
      </div>
      <div class="small muted">paidOut + heldAmount + refundedOut = escrowAmount is enforced by the contract's encrypted accounting.</div>
    </div>
    <div class="terms-section">
      <h4>Resolution (only if an amount was held)</h4>
      ${kvGridHtml([
        ['Awarded qty (FHE min)', fieldValue('awardedQty', terms.awardedQty)],
        ['Resolution to supplier', fieldValue('resolutionToSupplier', terms.resolutionToSupplier)],
        ['Resolution to buyer', fieldValue('resolutionToBuyer', terms.resolutionToBuyer)],
      ])}
    </div>`;
}

export function mountBuyer(container) {
  const decimals = DECIMALS;
  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2>Buyer</h2>
          <p class="muted">Create an order with encrypted ordered qty and unit price, escrow cUSDCMock through the ERC-7984 wrapper, then follow your terms, paid/held/refund results and refunds.</p>
        </div>
        <span class="badge info">wallet required for actions</span>
      </div>
      <div class="status-box info" id="buyer-wallet-hint">Connect the buyer wallet to create or act on an order. Public information can be loaded without a wallet, but encrypted terms stay locked.</div>
    </section>

    <section class="card" data-testid="buyer-create-card">
      <h3>Create order</h3>
      <form id="buyer-form" class="form-grid" autocomplete="off">
        <label class="field span-2">
          <span>Item name (generic, public)</span>
          <input id="buyer-item" data-testid="buyer-item" name="itemName" type="text" maxlength="120" placeholder="e.g. Dock lot A" required />
        </label>
        <label class="field span-2">
          <span>Supplier wallet</span>
          <input id="buyer-supplier" data-testid="buyer-supplier" name="supplier" type="text" placeholder="0x…" spellcheck="false" required />
        </label>
        <label class="field">
          <span>Clerk wallet (blind count only)</span>
          <input id="buyer-clerk" data-testid="buyer-clerk" name="clerk" type="text" placeholder="0x…" spellcheck="false" required />
        </label>
        <label class="field">
          <span>Auditor wallet (disputes only)</span>
          <input id="buyer-auditor" data-testid="buyer-auditor" name="auditor" type="text" placeholder="0x…" spellcheck="false" required />
        </label>
        <label class="field">
          <span>Ordered qty (whole items, encrypted)</span>
          <input id="buyer-qty" data-testid="buyer-qty" name="orderedQty" type="number" min="1" max="1000000" step="1" inputmode="numeric" placeholder="100" required />
        </label>
        <label class="field">
          <span>Unit price in cUSDCMock (encrypted)</span>
          <input id="buyer-price" data-testid="buyer-price" name="unitPrice" type="text" inputmode="decimal" placeholder="10" required />
        </label>
        <div class="span-2 escrow-preview" id="buyer-escrow-preview">Escrow preview: enter qty and unit price. Wrapping and escrow are in cUSDCMock base units (6 decimals).</div>
        <fieldset class="span-2 deadline-fieldset">
          <legend>Deadlines (minutes, relative to the latest chain block)</legend>
          <div class="deadline-inputs">
            <label class="field"><span>Accept within</span><input id="buyer-accept-min" data-testid="buyer-accept-min" type="number" min="1" step="1" value="20" required /></label>
            <label class="field"><span>Dispatch +</span><input id="buyer-dispatch-min" data-testid="buyer-dispatch-min" type="number" min="1" step="1" value="15" required /></label>
            <label class="field"><span>Count +</span><input id="buyer-count-min" data-testid="buyer-count-min" type="number" min="1" step="1" value="20" required /></label>
            <label class="field"><span>Dispute +</span><input id="buyer-dispute-min" data-testid="buyer-dispute-min" type="number" min="1" step="1" value="30" required /></label>
          </div>
          <p class="small muted">Deadlines must increase strictly. The contract records them onchain as timestamps.</p>
        </fieldset>
        <div class="span-2 form-actions">
          <button class="btn primary" id="buyer-create-btn" data-testid="buyer-create-btn" type="submit">Encrypt &amp; create order</button>
          <span class="small muted">Encryption runs locally with the Zama SDK, then one createOrder transaction escrows cUSDCMock via confidentialTransferFrom.</span>
        </div>
      </form>
      <div class="status-box hidden" id="buyer-create-status" data-testid="buyer-create-status"></div>
    </section>

    <section class="card" data-testid="buyer-funding-card">
      <h3>Funding setup <span class="badge warn">testnet mock token</span></h3>
      <p class="small muted">BlindDock pulls escrow with cUSDCMock <code>confidentialTransferFrom</code>, so the buyer must wrap cUSDCMock and set BlindDock as operator first. Wrap a <strong>round</strong> amount in advance (for example 1,000 or 10,000), never the exact order value, because wrapping reveals the wrapped amount in the underlying mock token.</p>
      <div class="inline-actions">
        <button class="btn small-btn" id="buyer-fund-refresh" type="button">Refresh funding status</button>
        <button class="btn small-btn" id="buyer-fund-operator" type="button">Set BlindDock as operator</button>
        <select id="buyer-wrap-select" class="select" aria-label="Round wrap amount">
          <option value="1000">Wrap round 1,000 cUSDCMock</option>
          <option value="10000">Wrap round 10,000 cUSDCMock</option>
        </select>
        <button class="btn small-btn" id="buyer-wrap-btn" type="button">Approve + wrap</button>
      </div>
      <details class="faucet">
        <summary>Testnet mock faucet (USDCMock mint is test-only)</summary>
        <p class="small muted">The underlying USDCMock on chain 97 is a public mock used for test funding. This button mints 10,000 test USDCMock to your connected wallet; then approve + wrap a round amount above.</p>
        <button class="btn small-btn" id="buyer-mint-btn" type="button">Mint 10,000 test USDCMock</button>
      </details>
      <div class="fund-info small" id="buyer-fund-info">Connect a wallet and refresh to see operator, wrapped balance and underlying mock balance.</div>
      <div class="status-box hidden" id="buyer-fund-status"></div>
    </section>

    <section class="card" data-testid="buyer-orders-card">
      <div class="section-head">
        <h3>Your orders</h3>
        <span class="badge info">order IDs only in browser history</span>
      </div>
      <div class="lookup-row">
        <input id="buyer-order-id" data-testid="buyer-order-id" class="input" type="number" min="1" step="1" inputmode="numeric" placeholder="Order ID" />
        <button class="btn primary" id="buyer-load-btn" data-testid="buyer-load-btn" type="button">Load order</button>
      </div>
      <div id="buyer-recent">${recentOrdersHtml('buyer')}</div>
      <div id="buyer-order-panel" data-testid="buyer-order-panel"></div>
      <div class="status-box hidden" id="buyer-action-status" data-testid="buyer-action-status"></div>
    </section>

    <section class="card">
      <h3>Session transactions</h3>
      <div id="buyer-txlog"></div>
      ${contractFooterHtml()}
    </section>
  `;

  const $ = (sel) => container.querySelector(sel);
  const walletHint = $('#buyer-wallet-hint');
  const createStatus = $('#buyer-create-status');
  const actionStatus = $('#buyer-action-status');
  const orderPanel = $('#buyer-order-panel');
  const orderIdInput = $('#buyer-order-id');
  const recentEl = $('#buyer-recent');
  const fundStatus = $('#buyer-fund-status');
  const fundInfo = $('#buyer-fund-info');

  mountTxLog($('#buyer-txlog'));

  let currentOrder = null;
  let currentTerms = null;
  let busy = false;

  const refreshWalletHint = () => {
    if (!walletState.connected) {
      setStatus(
        walletHint,
        'info',
        'Connect the buyer wallet to create or act on an order. Public information can be loaded without a wallet, but encrypted terms stay locked.',
      );
    } else if (walletState.chainIdHex !== '0x61') {
      setStatus(
        walletHint,
        'error',
        'Wrong network: switch to BSC testnet (chain 97) in the header before creating or acting on an order.',
      );
    } else {
      setStatus(
        walletHint,
        'ok',
        `Connected wallet: <span class="mono">${escapeHtml(walletState.address)}</span>. Any other wallet will see a wrong-wallet error instead of private terms.`,
      );
    }
  };

  const pricePreview = () => {
    try {
      const qty = parsePositiveInt($('#buyer-qty').value, 'Ordered qty');
      if (qty > MAX_QTY) throw new Error(`Ordered qty must be at most ${MAX_QTY}.`);
      const price = parseDecimalToBase($('#buyer-price').value, decimals);
      if (price <= 0n || price > MAX_UNIT_PRICE_BASE) throw new Error('Unit price is out of range.');
      const escrow = qty * price;
      $('#buyer-escrow-preview').textContent = `Escrow preview: ${qty.toString()} × ${formatBaseUnits(
        price,
        decimals,
      )} = ${formatCusdc(escrow, decimals)}. This amount is encrypted onchain and pulled through confidentialTransferFrom.`;
    } catch {
      $('#buyer-escrow-preview').textContent =
        'Escrow preview: enter whole ordered qty and a valid unit price in cUSDCMock.';
    }
  };
  $('#buyer-qty').addEventListener('input', pricePreview);
  $('#buyer-price').addEventListener('input', pricePreview);

  const validateAddress = (label, value, buyerAddress) => {
    const text = String(value ?? '').trim();
    if (!isAddress(text)) throw new Error(`${label} must be a valid 0x address.`);
    const addr = getAddress(text);
    if (addr === ZERO_ADDRESS) throw new Error(`${label} cannot be the zero address.`);
    if (buyerAddress && addr.toLowerCase() === buyerAddress.toLowerCase())
      throw new Error(`${label} cannot be the buyer wallet.`);
    return addr;
  };

  $('#buyer-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = $('#buyer-create-btn');
    if (busy) return;
    busy = true;
    btn.disabled = true;
    setStatus(createStatus, 'wait', 'Validating order inputs…');
    try {
      const { address: buyerAddress } = requireConnectedWallet();
      const itemName = $('#buyer-item').value.trim();
      if (!itemName || itemName.length > 120) throw new Error('Item name must be 1–120 characters and public/generic.');
      const supplier = validateAddress('Supplier wallet', $('#buyer-supplier').value, buyerAddress);
      const clerk = validateAddress('Clerk wallet', $('#buyer-clerk').value, buyerAddress);
      const auditor = validateAddress('Auditor wallet', $('#buyer-auditor').value, buyerAddress);
      if (supplier === clerk || supplier === auditor || clerk === auditor) {
        throw new Error('Supplier, clerk and auditor must be three distinct wallets (and none may be the buyer).');
      }
      const qty = parsePositiveInt($('#buyer-qty').value, 'Ordered qty');
      if (qty > MAX_QTY) throw new Error(`Ordered qty must be at most ${MAX_QTY}.`);
      const price = parseDecimalToBase($('#buyer-price').value, decimals);
      if (price <= 0n || price > MAX_UNIT_PRICE_BASE)
        throw new Error('Unit price must be greater than zero and within the contract cap.');
      const acceptMin = parsePositiveInt($('#buyer-accept-min').value, 'Accept minutes');
      const dispatchMin = parsePositiveInt($('#buyer-dispatch-min').value, 'Dispatch minutes');
      const countMin = parsePositiveInt($('#buyer-count-min').value, 'Count minutes');
      const disputeMin = parsePositiveInt($('#buyer-dispute-min').value, 'Dispute minutes');

      const chainNow = await getChainTimestamp();
      const acceptDeadline = BigInt(chainNow + Number(acceptMin) * 60);
      const dispatchDeadline = acceptDeadline + BigInt(Number(dispatchMin) * 60);
      const countDeadline = dispatchDeadline + BigInt(Number(countMin) * 60);
      const disputeDeadline = countDeadline + BigInt(Number(disputeMin) * 60);

      setStatus(
        createStatus,
        'wait',
        'Step 1/3 · Encrypting ordered qty and unit price locally with the Zama SDK. This builds an input proof and can take a while…',
      );
      const enc = await encryptInputs(
        [
          { type: 'euint64', value: qty },
          { type: 'euint64', value: price },
        ],
        (s) => {
          if (s.phase === 'encrypting') {
            setStatus(
              createStatus,
              'wait',
              `Step 1/3 · Encrypting locally with Zama FHE (attempt ${s.attempt}/3) and building the input proof…`,
            );
          }
        },
      );

      const before = await readOrderCount();
      setStatus(
        createStatus,
        'wait',
        'Step 2/3 · Submitting createOrder with encrypted handles and input proof. The wallet may show retries if the testnet RPC txpool is congested.',
      );
      await sendTx({
        label: 'createOrder',
        functionName: 'createOrder',
        args: [
          {
            supplier,
            clerk,
            auditor,
            itemName,
            acceptDeadline,
            dispatchDeadline,
            countDeadline,
            disputeDeadline,
            orderedQty: enc.encryptedValues[0],
            unitPrice: enc.encryptedValues[1],
            inputProof: enc.inputProof,
          },
        ],
        onStatus: (s) => {
          if (s.phase === 'sending')
            setStatus(createStatus, 'wait', `Step 2/3 · Submitting createOrder (attempt ${s.attempt}/${s.max})…`);
          if (s.phase === 'note') setStatus(createStatus, 'wait', `Order step: ${escapeHtml(s.detail)}`);
          if (s.phase === 'retry') {
            setStatus(
              createStatus,
              'warn',
              `Txpool/RPC congestion on createOrder: attempt ${s.attempt}/${s.max} failed (${escapeHtml(s.detail)}). Retrying in ${Math.round(s.delayMs / 1000)}s…`,
            );
          }
          if (s.phase === 'pending')
            setStatus(
              createStatus,
              'wait',
              `Created transaction submitted. Waiting for confirmation: <a class="mono" href="https://testnet.bscscan.com/tx/${s.hash}" target="_blank" rel="noreferrer">${s.hash}</a>`,
            );
        },
      });

      let count = before;
      for (let i = 0; i < 20 && count <= before; i += 1) {
        await new Promise((r) => setTimeout(r, 1500));
        count = await readOrderCount();
      }
      if (count <= before)
        throw new Error('createOrder confirmed but orderCount did not advance yet. Reload orders shortly.');
      const orderId = count;
      addRecentOrder(orderId);
      orderIdInput.value = String(orderId);
      recentEl.innerHTML = recentOrdersHtml('buyer');
      $('#buyer-qty').value = '';
      $('#buyer-price').value = '';
      pricePreview();

      setStatus(
        createStatus,
        'wait',
        `Order #${orderId} created. Step 3/3 · Decrypting the public funding flag and submitting finalizeFunding with its gateway proof…`,
      );
      let funded = null;
      try {
        funded = await finalizeFundingFlow(orderId, (msg) => {
          const text =
            typeof msg === 'string'
              ? msg
              : msg.phase === 'sending'
                ? `Submitting finalizeFunding (attempt ${msg.attempt}/${msg.max})…`
                : msg.phase === 'retry'
                  ? `finalizeFunding congestion retry: attempt ${msg.attempt}/${msg.max} failed (${msg.detail}). Retrying in ${Math.round(msg.delayMs / 1000)}s…`
                  : msg.phase === 'pending'
                    ? `finalizeFunding pending ${msg.hash}`
                    : msg.phase === 'confirmed'
                      ? 'finalizeFunding confirmed.'
                      : msg.detail || 'finalizeFunding…';
          setStatus(createStatus, msg.phase === 'retry' ? 'warn' : 'wait', `Order #${orderId}: ${escapeHtml(text)}`);
        });
      } catch (err) {
        setStatus(
          createStatus,
          'error',
          `Order #${orderId} was created, but funding finalization failed: ${escapeHtml(humanError(err))} Load the order to retry finalizeFunding.`,
        );
      }
      if (funded !== null) {
        setStatus(
          createStatus,
          funded ? 'ok' : 'error',
          funded
            ? `Order #${orderId} created and funding verified onchain. It is now awaiting supplier acceptance.`
            : `Order #${orderId} created, but the funding flag decrypted to false. Escrow moved 0 or less than required; the order is FailedFunding and can be refund-retried. Load it below.`,
        );
      }
      await loadOrder(orderId, { keepActionStatus: true });
    } catch (error) {
      setStatus(createStatus, 'error', escapeHtml(humanError(error)));
    } finally {
      busy = false;
      btn.disabled = false;
    }
  });

  const fundingAction = async (label, fn) => {
    const btnIds = ['#buyer-fund-refresh', '#buyer-fund-operator', '#buyer-wrap-btn', '#buyer-mint-btn'];
    btnIds.forEach((id) => {
      const b = $(id);
      if (b) b.disabled = true;
    });
    setStatus(fundStatus, 'wait', `${label}…`);
    try {
      await fn((s) => {
        if (s.phase === 'sending')
          setStatus(fundStatus, 'wait', `${label} · submitting (attempt ${s.attempt}/${s.max})…`);
        if (s.phase === 'note') setStatus(fundStatus, 'wait', `${label} · ${escapeHtml(s.detail)}`);
        if (s.phase === 'retry')
          setStatus(
            fundStatus,
            'warn',
            `${label} · txpool/RPC congestion (attempt ${s.attempt}/${s.max}: ${escapeHtml(s.detail)}). Retrying in ${Math.round(s.delayMs / 1000)}s…`,
          );
        if (s.phase === 'pending')
          setStatus(
            fundStatus,
            'wait',
            `${label} · pending <a class="mono" href="https://testnet.bscscan.com/tx/${s.hash}" target="_blank" rel="noreferrer">${s.hash}</a>`,
          );
        if (s.phase === 'confirmed') setStatus(fundStatus, 'ok', `${label} · confirmed.`);
      });
    } catch (error) {
      setStatus(fundStatus, 'error', escapeHtml(humanError(error)));
    } finally {
      btnIds.forEach((id) => {
        const b = $(id);
        if (b) b.disabled = false;
      });
    }
  };

  const refreshFunding = async () => {
    const { address, wallet } = requireConnectedWallet();
    await syncClock(publicClient);
    const [isOperator, underlying] = await Promise.all([
      publicClient.readContract({
        address: CUSDC_ADDRESS,
        abi: wrapperAbi,
        functionName: 'isOperator',
        args: [address, DOCK_ADDRESS],
      }),
      publicClient.readContract({ address: USDC_ADDRESS, abi: erc20Abi, functionName: 'balanceOf', args: [address] }),
    ]);
    const balanceHandle = await publicClient.readContract({
      address: CUSDC_ADDRESS,
      abi: wrapperAbi,
      functionName: 'confidentialBalanceOf',
      args: [address],
    });
    let wrapped = null;
    try {
      const sdk = (await getSignerSdk()).sdk;
      const values = await decryptUint64Handles(sdk, CUSDC_ADDRESS, [balanceHandle]);
      wrapped = values.get(balanceHandle.toLowerCase()) ?? 0n;
    } catch (error) {
      void wallet;
      fundInfo.innerHTML = `Operator for BlindDock: <strong>${isOperator ? 'yes' : 'no'}</strong> · Wrapped cUSDCMock: could not decrypt (${escapeHtml(
        humanError(error),
      )}) · USDCMock underlying: ${escapeHtml(formatCusdc(underlying, decimals))}.`;
      return;
    }
    fundInfo.innerHTML = `Operator for BlindDock: <strong>${isOperator ? 'yes' : 'no'}</strong> · Wrapped cUSDCMock: <strong>${escapeHtml(
      formatCusdc(wrapped, decimals),
    )}</strong> · USDCMock underlying: <strong>${escapeHtml(formatCusdc(underlying, decimals))}</strong>. Wrapping a round amount is visible; order escrow stays encrypted.`;
  };

  $('#buyer-fund-refresh').addEventListener('click', () =>
    fundingAction('Refresh funding status', async () => {
      await refreshFunding();
      setStatus(fundStatus, 'ok', 'Funding status refreshed from chain 97.');
    }),
  );
  $('#buyer-fund-operator').addEventListener('click', () =>
    fundingAction('Set operator', async (onStatus) => {
      const { address } = requireConnectedWallet();
      await sendContractTx({
        label: 'setOperator cUSDC -> BlindDock',
        address: CUSDC_ADDRESS,
        abi: wrapperAbi,
        functionName: 'setOperator',
        args: [DOCK_ADDRESS, 281474976710655n],
        onStatus,
      });
      void address;
      await refreshFunding();
    }),
  );
  $('#buyer-wrap-btn').addEventListener('click', () =>
    fundingAction('Approve + wrap round amount', async (onStatus) => {
      const { address } = requireConnectedWallet();
      const roundDisplay = BigInt($('#buyer-wrap-select').value);
      const amount = roundDisplay * 10n ** BigInt(decimals);
      const allowance = await publicClient.readContract({
        address: USDC_ADDRESS,
        abi: erc20Abi,
        functionName: 'allowance',
        args: [address, CUSDC_ADDRESS],
      });
      if (allowance < amount) {
        await sendContractTx({
          label: 'approve USDCMock to cUSDCMock wrapper',
          address: USDC_ADDRESS,
          abi: erc20Abi,
          functionName: 'approve',
          args: [CUSDC_ADDRESS, amount],
          onStatus,
        });
      }
      await sendContractTx({
        label: `wrap round ${roundDisplay.toString()} cUSDCMock`,
        address: CUSDC_ADDRESS,
        abi: wrapperAbi,
        functionName: 'wrap',
        args: [address, amount],
        onStatus,
      });
      await refreshFunding();
    }),
  );
  $('#buyer-mint-btn').addEventListener('click', () =>
    fundingAction('Mint 10,000 test USDCMock', async (onStatus) => {
      const { address } = requireConnectedWallet();
      await sendContractTx({
        label: 'mint 10,000 test USDCMock',
        address: USDC_ADDRESS,
        abi: erc20Abi,
        functionName: 'mint',
        args: [address, 10000n * 10n ** BigInt(decimals)],
        onStatus,
      });
      await refreshFunding();
    }),
  );

  const renderOrder = async () => {
    if (!currentOrder) return;
    const order = currentOrder;
    const header = orderCardHtml(order);
    if (!order.exists) {
      orderPanel.innerHTML = header + '<div class="status-box error">Order does not exist yet.</div>';
      return;
    }

    if (!walletState.connected) {
      orderPanel.innerHTML = `${header}
        <div class="status-box info" data-testid="buyer-wallet-locked">Connect the buyer wallet to decrypt your terms (ordered qty, unit price, escrow) and see paid/held/refund results. No private data is requested until then.</div>`;
      return;
    }
    if (walletState.chainIdHex !== '0x61') {
      orderPanel.innerHTML = `${header}<div class="status-box error">Wrong network: switch to BSC testnet (chain 97) in the header.</div>`;
      return;
    }
    if (partyRole(order, walletState.address) !== 'buyer') {
      orderPanel.innerHTML = `${header}
        <div class="status-box error" data-testid="buyer-wrong-wallet">${escapeHtml(
          roleMismatchMessage('buyer', order, walletState.address),
        )} No encrypted terms were requested and no action is available.</div>`;
      return;
    }

    orderPanel.innerHTML = `${header}<div class="status-box info">Decrypting your authorized buyer terms with the Zama SDK…</div>`;
    let terms = currentTerms && currentTerms.orderId === order.orderId ? currentTerms.values : null;
    try {
      const dec = await decryptOrderFields(order.orderId, PARTY_FIELDS);
      terms = dec.values;
      currentTerms = { orderId: order.orderId, values: terms };
    } catch (error) {
      if (terms === null) {
        orderPanel.innerHTML = `${header}<div class="status-box error" data-testid="buyer-decrypt-error">${escapeHtml(
          humanError(error),
        )} Your wallet may not be authorized for this order's encrypted handles (ACL).</div>`;
        return;
      }
    }

    const now = await getChainTimestamp();
    let actions = '';
    const s = order.status;
    if (s === 1) {
      actions = `<button class="btn primary action-btn" data-action="finalizeFunding" type="button">Finish funding verification</button>
        <p class="small muted">The public funding flag must be decrypted with a gateway proof before the order can be accepted.</p>`;
    } else if (s === 3) {
      actions =
        now > order.acceptDeadline
          ? `<button class="btn warn-btn action-btn" data-action="cancelUnaccepted" type="button">Cancel unaccepted order &amp; refund escrow</button>
             <p class="small muted">The supplier did not accept before the deadline. Cancelling refunds escrow to you; no amounts are fixed.</p>`
          : `<p class="small muted">Supplier can accept until ${escapeHtml(formatDate(order.acceptDeadline))} (UTC). If the supplier never accepts, the cancel button appears after the accept deadline.</p>`;
    } else if (s === 4) {
      actions =
        now > order.dispatchDeadline
          ? `<button class="btn warn-btn action-btn" data-action="refundUndispatched" type="button">Refund undispatched order</button>`
          : `<p class="small muted">Accepted. Waiting for supplier dispatch before the dispatch deadline.</p>`;
    } else if (s === 5) {
      let bothCounts = false;
      try {
        bothCounts = await canSettle(order.orderId, walletState.address);
      } catch (error) {
        actions = `<div class="status-box error">Could not check count readiness: ${escapeHtml(humanError(error))}</div>`;
      }
      if (bothCounts) {
        actions = `<button class="btn primary action-btn" data-action="settle" type="button">Settle now (encrypted pay, refund and hold)</button>
          <p class="small muted">Both blind counts are present. Settlement computes accepted, held and refund under FHE, then needs its two gateway proof steps.</p>`;
      } else if (now > order.countDeadline) {
        actions = `<button class="btn warn-btn action-btn" data-action="expireCounts" type="button">Expire missing counts (hold billable amount)</button>
          <p class="small muted">At least one blind count is missing after the deadline. The contract holds billable × unit price and never settles on a single count.</p>`;
      } else {
        actions = `<p class="small muted">Waiting for blind counts. Settlement cannot start until both the clerk and driver have submitted, or until the count deadline passes.</p>`;
      }
    } else if (s === 6) {
      actions = `<button class="btn primary action-btn" data-action="finalizeSettlement" type="button">Finalize settlement (gateway-proof gated)</button>
        <p class="small muted">Checks the public transfer completion proof, runs retrySettlementTransfers only if needed, then verifies the public held &gt; 0 flag to set Settled or Disputed.</p>`;
    } else if (s === 7) {
      actions = `<p class="small ok-text">Settled. Paid, held and refund results above are your authorized encrypted view.</p>`;
    } else if (s === 8) {
      actions = `<p class="small muted">Disputed: an amount is held. The supplier may return the held amount to you; otherwise the named auditor rules before the dispute deadline, or anyone triggers the 50/50 timeout after it.</p>`;
    } else if (s === 9) {
      actions = `<p class="small ok-text">Resolved. The final paid/held/refund and resolution amounts above are your authorized buyer view.</p>`;
    } else if (s === 10 || s === 2) {
      const needsRetry =
        terms?.refundedOut !== null &&
        terms?.refundedOut !== undefined &&
        terms?.escrowAmount !== null &&
        terms?.escrowAmount !== undefined &&
        terms.refundedOut < terms.escrowAmount;
      actions = `${needsRetry ? '<button class="btn primary action-btn" data-action="retryRefund" type="button">Retry refund (idempotent)</button>' : ''}
        <p class="small muted">${s === 2 ? 'Funding failed; the contract returned whatever moved.' : 'Cancelled before acceptance; escrow refunded to you.'}</p>`;
    } else if (s === 11) {
      actions = `<button class="btn primary action-btn" data-action="finalizeResolution" type="button">Finalize resolution (gateway-proof gated)</button>
        <p class="small muted">Resolution transfers are retried only if the public completion flag is false; fixed targets are never changed.</p>`;
    } else {
      actions = '<p class="small muted">No buyer action for this status.</p>';
    }

    orderPanel.innerHTML = `${header}
      ${termsHtml(terms)}
      <div class="action-panel" data-testid="buyer-actions">
        <h4>Next step</h4>
        <div class="action-row">${actions}</div>
      </div>`;
  };

  function formatDate(unix) {
    const d = new Date(Number(unix) * 1000);
    return d.toISOString().replace('.000Z', 'Z');
  }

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
      recentEl.innerHTML = recentOrdersHtml('buyer');
      await renderOrder();
    } catch (error) {
      currentOrder = null;
      orderPanel.innerHTML = `<div class="status-box error">${escapeHtml(humanError(error))}</div>`;
    }
  }

  $('#buyer-load-btn').addEventListener('click', () => loadOrder(orderIdInput.value));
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
    }
  };

  orderPanel.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = currentOrder?.orderId;
    if (!id) return;
    if (action === 'finalizeFunding') {
      await runOrderAction('Finalize funding', async (onStatus) => finalizeFundingFlow(id, noteOrStatus(onStatus)));
    } else if (action === 'cancelUnaccepted') {
      await runOrderAction('Cancel unaccepted order', (onStatus) =>
        sendTx({ label: 'cancelUnaccepted', functionName: 'cancelUnaccepted', args: [BigInt(id)], onStatus }),
      );
    } else if (action === 'refundUndispatched') {
      await runOrderAction('Refund undispatched order', (onStatus) =>
        sendTx({ label: 'refundUndispatched', functionName: 'refundUndispatched', args: [BigInt(id)], onStatus }),
      );
    } else if (action === 'settle') {
      await runOrderAction('Settle', (onStatus) => settleNow(id, onStatus));
    } else if (action === 'expireCounts') {
      await runOrderAction('Expire missing counts', (onStatus) => expireCountsNow(id, onStatus));
    } else if (action === 'finalizeSettlement') {
      await runOrderAction('Finalize settlement', (onStatus) => settlementFlow(id, noteOrStatus(onStatus)));
    } else if (action === 'retryRefund') {
      await runOrderAction('Retry refund', (onStatus) =>
        sendTx({ label: 'retryRefund', functionName: 'retryRefund', args: [BigInt(id)], onStatus }),
      );
    } else if (action === 'finalizeResolution') {
      await runOrderAction('Finalize resolution', (onStatus) => resolutionFlow(id, noteOrStatus(onStatus)));
    }
  });

  refreshWalletHint();

  return {
    destroy() {},
    onWalletChange() {
      refreshWalletHint();
      if (currentOrder) renderOrder();
    },
  };
}
