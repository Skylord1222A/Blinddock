import { EXPLORER, STATUS_LABEL } from './config.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function txUrl(hash) {
  return `${EXPLORER}/tx/${hash}`;
}

export function addressUrl(address) {
  return `${EXPLORER}/address/${address}`;
}

export function shortAddr(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function statusLabel(status) {
  return STATUS_LABEL[Number(status)] ?? `Status ${status}`;
}

export function formatBaseUnits(value, decimals = 6) {
  if (value === null || value === undefined) return '—';
  const n = BigInt(value);
  const negative = n < 0n;
  const abs = negative ? -n : n;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = abs % base;
  let fracStr = frac.toString().padStart(decimals, '0').replace(/0+$/, '');
  const sign = negative ? '-' : '';
  return `${sign}${whole.toString()}${fracStr ? `.${fracStr}` : ''}`;
}

export function formatCusdc(value, decimals = 6) {
  if (value === null || value === undefined) return '—';
  return `${formatBaseUnits(value, decimals)} cUSDCMock`;
}

export function formatQty(value) {
  if (value === null || value === undefined) return '—';
  return `${BigInt(value).toString()} items`;
}

export function formatTime(unixSeconds) {
  if (unixSeconds === null || unixSeconds === undefined) return '—';
  const d = new Date(Number(unixSeconds) * 1000);
  return `${d.toISOString().replace('.000Z', 'Z')}`;
}

export function parseDecimalToBase(input, decimals) {
  const text = String(input ?? '').trim();
  if (!/^\d+(\.\d+)?$/.test(text)) throw new Error('Enter a positive number with up to ' + decimals + ' decimals.');
  const [whole, frac = ''] = text.split('.');
  if (frac.length > decimals) throw new Error(`Too many decimals (max ${decimals}).`);
  const padded = frac.padEnd(decimals, '0');
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(padded || '0');
}

export function parsePositiveInt(input, label) {
  const text = String(input ?? '').trim();
  if (!/^\d+$/.test(text)) throw new Error(`${label} must be a whole number.`);
  const value = BigInt(text);
  if (value <= 0n) throw new Error(`${label} must be greater than zero.`);
  return value;
}

const TX_LOG = [];
let txSeq = 0;
const txListeners = new Set();

export function onTxLogChange(fn) {
  txListeners.add(fn);
  return () => txListeners.delete(fn);
}

function emitTxLog() {
  for (const fn of txListeners) fn([...TX_LOG]);
}

export function recordPending(label, hash) {
  const entry = {
    id: ++txSeq,
    label,
    hash,
    status: 'pending',
    at: Date.now(),
  };
  TX_LOG.push(entry);
  emitTxLog();
  return entry.id;
}

export function markTxConfirmed(id) {
  const entry = TX_LOG.find((e) => e.id === id);
  if (entry) {
    entry.status = 'confirmed';
    entry.at = Date.now();
    emitTxLog();
  }
}

export function markTxFailed(id) {
  const entry = TX_LOG.find((e) => e.id === id);
  if (entry) {
    entry.status = 'failed';
    entry.at = Date.now();
    emitTxLog();
  }
}

export function getTxLog() {
  return [...TX_LOG];
}

export function clearTxLog() {
  TX_LOG.length = 0;
  emitTxLog();
}

export function renderTxLogHtml() {
  if (TX_LOG.length === 0) {
    return '<p class="muted small">No transactions in this session yet. Transaction hashes appear here as soon as a wallet submits them.</p>';
  }
  const rows = TX_LOG.map((entry) => {
    const badge = entry.status === 'confirmed' ? 'badge ok' : entry.status === 'failed' ? 'badge bad' : 'badge wait';
    const statusText = entry.status === 'confirmed' ? 'confirmed' : entry.status === 'failed' ? 'failed' : 'pending';
    return `<li class="tx-row" data-tx-hash="${escapeHtml(entry.hash)}" data-tx-status="${entry.status}">
      <span class="${badge}">${statusText}</span>
      <span class="tx-label">${escapeHtml(entry.label)}</span>
      <a class="tx-link mono" href="${txUrl(entry.hash)}" target="_blank" rel="noreferrer">${escapeHtml(entry.hash)}</a>
    </li>`;
  });
  return `<ul class="tx-list">${rows.join('')}</ul>`;
}

export function mountTxLog(el) {
  if (!el) return;
  const render = () => {
    el.innerHTML = renderTxLogHtml();
  };
  render();
  return onTxLogChange(render);
}

export function humanError(error) {
  const name = error?.name ?? '';
  const code = error?.code ?? error?.cause?.code;
  const raw = String(error?.shortMessage ?? error?.message ?? error ?? '');
  if (code === 4001 || /user rejected|user denied|rejected the request/i.test(raw)) {
    return 'Wallet request was rejected. Approve it in your wallet to continue.';
  }
  if (name === 'NotEntitledError' || /NotEntitled|NOT_ENTITLED|not entitled/i.test(raw)) {
    return 'Wrong wallet: this account is not authorized (ACL) to decrypt this data for this order.';
  }
  if (/txpool/i.test(raw)) {
    return `Network congestion (txpool): ${raw.slice(0, 180)}`;
  }
  if (/already submitted/i.test(raw)) {
    return 'This role already submitted its encrypted value once.';
  }
  if (/only clerk/i.test(raw)) return 'Wrong wallet: only the named clerk can submit this count.';
  if (/only driver/i.test(raw)) return 'Wrong wallet: only the named driver can submit this count.';
  if (/only supplier/i.test(raw)) return 'Wrong wallet: only the named supplier can perform this action.';
  if (/only auditor/i.test(raw)) return 'Wrong wallet: only the named auditor can submit the award.';
  if (/Acceptance|accept deadline passed/i.test(raw)) return 'The accept deadline has passed.';
  if (/dispatch deadline passed/i.test(raw)) return 'The dispatch deadline has passed.';
  if (/count deadline passed/i.test(raw)) return 'The count deadline has passed.';
  if (/dispute deadline passed/i.test(raw)) return 'The dispute deadline has passed.';
  if (/not funded|FundingPending/i.test(raw)) return 'Funding proof is not finalized yet.';
  // Keep messages short; never echo raw user inputs in logs.
  return raw.slice(0, 240) || 'Unknown error';
}

export function setStatus(el, kind, text) {
  if (!el) return;
  el.className = `status-box ${kind}`;
  el.innerHTML = text;
}

export function setBusy(button, busy, text) {
  if (!button) return;
  button.disabled = busy;
  if (busy) {
    button.dataset.label = button.dataset.label ?? button.textContent;
    button.textContent = text ?? 'Working…';
  } else if (button.dataset.label) {
    button.textContent = button.dataset.label;
  }
}

export function testnetBannerHtml() {
  return `<div class="testnet-banner" role="status">
    <span class="banner-dot"></span>
    <strong>BSC TESTNET · chain 97 · test money only</strong>
    <span>cUSDCMock is a test token. No real funds. Contract is not on mainnet.</span>
  </div>`;
}
