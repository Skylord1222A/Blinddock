import { addressUrl, escapeHtml, formatTime, shortAddr, statusLabel, txUrl } from '../ui.js';
import { CUSDC_ADDRESS, DOCK_ADDRESS, USDC_ADDRESS } from '../config.js';

export function orderCardHtml(order) {
  return `<div class="order-head">
      <div>
        <div class="eyebrow">Order #${order.orderId}</div>
        <h3 class="order-item">${escapeHtml(order.itemName || 'Untitled item')}</h3>
      </div>
      <span class="status-pill" data-testid="order-status">${escapeHtml(statusLabel(order.status))}</span>
    </div>
    <div class="party-grid">
      <div><span class="muted small">Buyer</span><a class="mono small" href="${addressUrl(order.buyer)}" target="_blank" rel="noreferrer">${escapeHtml(order.buyer)}</a></div>
      <div><span class="muted small">Supplier</span><a class="mono small" href="${addressUrl(order.supplier)}" target="_blank" rel="noreferrer">${escapeHtml(order.supplier)}</a></div>
      <div><span class="muted small">Clerk</span><a class="mono small" href="${addressUrl(order.clerk)}" target="_blank" rel="noreferrer">${escapeHtml(order.clerk)}</a></div>
      <div><span class="muted small">Driver</span>${
        order.driver && order.driver !== '0x0000000000000000000000000000000000000000'
          ? `<a class="mono small" href="${addressUrl(order.driver)}" target="_blank" rel="noreferrer">${escapeHtml(order.driver)}</a>`
          : '<span class="muted small">named by supplier on acceptance</span>'
      }</div>
      <div><span class="muted small">Auditor</span><a class="mono small" href="${addressUrl(order.auditor)}" target="_blank" rel="noreferrer">${escapeHtml(order.auditor)}</a></div>
    </div>
    <div class="deadline-grid">
      <div><span class="muted small">Accept by</span><div class="small">${escapeHtml(formatTime(order.acceptDeadline))}</div></div>
      <div><span class="muted small">Dispatch by</span><div class="small">${escapeHtml(formatTime(order.dispatchDeadline))}</div></div>
      <div><span class="muted small">Count by</span><div class="small">${escapeHtml(formatTime(order.countDeadline))}</div></div>
      <div><span class="muted small">Dispute by</span><div class="small">${escapeHtml(formatTime(order.disputeDeadline))}</div></div>
    </div>`;
}

export function kvGridHtml(rows) {
  return `<dl class="kv-grid">${rows
    .map(
      ([label, value, sub]) =>
        `<div class="kv"><dt>${escapeHtml(label)}</dt><dd>${value}${sub ? `<div class="small muted">${escapeHtml(sub)}</div>` : ''}</dd></div>`,
    )
    .join('')}</dl>`;
}

const RECENT_KEY = 'blinddock_recent_orders_v1';

export function loadRecentOrders() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((x) => Number.isInteger(x) && x > 0).slice(0, 8);
  } catch {
    return [];
  }
}

export function addRecentOrder(orderId) {
  const id = Number(orderId);
  if (!Number.isInteger(id) || id <= 0) return [];
  const next = [id, ...loadRecentOrders().filter((x) => x !== id)].slice(0, 8);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // storage may be unavailable; recent order IDs are convenience only
  }
  return next;
}

export function recentOrdersHtml(orderIdPrefix) {
  const recent = loadRecentOrders();
  if (recent.length === 0) return '';
  return `<div class="chips" data-testid="${orderIdPrefix}-recent">${recent
    .map((id) => `<button type="button" class="chip" data-recent-order="${id}">Order #${id}</button>`)
    .join('')}</div>`;
}

export function txProofLinkHtml(hash, label) {
  return `<a class="tx-link mono small" href="${txUrl(hash)}" target="_blank" rel="noreferrer">${escapeHtml(
    label ?? hash,
  )}</a>`;
}

export function contractFooterHtml() {
  return `<div class="contract-footer small muted">
    BlindDock <a class="mono" href="${addressUrl(DOCK_ADDRESS)}" target="_blank" rel="noreferrer">${shortAddr(DOCK_ADDRESS)}</a>
    · cUSDCMock <a class="mono" href="${addressUrl(CUSDC_ADDRESS)}" target="_blank" rel="noreferrer">${shortAddr(CUSDC_ADDRESS)}</a>
    · underlying mock <a class="mono" href="${addressUrl(USDC_ADDRESS)}" target="_blank" rel="noreferrer">${shortAddr(USDC_ADDRESS)}</a>
  </div>`;
}
