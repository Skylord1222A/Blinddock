import { ROUTES } from './config.js';
import { mountDemo } from './screens/demo.js';
import { mountBuyer } from './screens/buyer.js';
import { mountSupplier } from './screens/supplier.js';
import { mountCount } from './screens/count.js';
import { mountAuditor } from './screens/auditor.js';
import { mountPublic } from './screens/public.js';
import {
  shortAddr,
  connectWallet,
  onWalletChange,
  switchToBscTestnet,
  disconnectLocal,
  walletState,
} from './wallet.js';
import { escapeHtml, testnetBannerHtml } from './ui.js';

const SCREEN_MOUNTERS = {
  demo: (root) => mountDemo(root),
  buyer: (root) => mountBuyer(root),
  supplier: (root) => mountSupplier(root),
  clerk: (root) => mountCount(root, 'clerk'),
  driver: (root) => mountCount(root, 'driver'),
  auditor: (root) => mountAuditor(root),
  public: (root) => mountPublic(root),
};

const app = document.getElementById('app');
app.innerHTML = `
  ${testnetBannerHtml()}
  <header class="site-header">
    <div class="brand-block">
      <a class="brand" href="#/demo">BlindDock</a>
      <span class="brand-sub">Encrypted dock settlement on BSC testnet · Zama FHE</span>
    </div>
    <div class="wallet-bar" id="wallet-bar" data-testid="wallet-bar"></div>
  </header>
  <nav class="tabs" id="nav-tabs" aria-label="Screens"></nav>
  <main id="screen-root" class="screen-root"></main>
  <footer class="site-footer">
    <p class="small muted">BSC testnet (chain 97) only · test money only · cUSDCMock is a test token. Role screens decrypt only what each wallet's onchain ACL allows. This static frontend never sends private keys anywhere; the Zama SDK encrypts locally in your browser.</p>
    <p class="small muted">No order quantity, bill, unit price or amount is put in URLs, localStorage or public views. Only order IDs are remembered locally for convenience.</p>
  </footer>
`;

const walletBar = document.getElementById('wallet-bar');
const navTabs = document.getElementById('nav-tabs');
const screenRoot = document.getElementById('screen-root');

function renderNav(activeId) {
  navTabs.innerHTML = ROUTES.map((route) => {
    const active = route.id === activeId ? ' active' : '';
    return `<a class="tab${active}" data-route="${route.id}" data-testid="nav-${route.id}" href="#/${route.id}">${escapeHtml(route.label)}</a>`;
  }).join('');
}

function renderWalletBar() {
  const w = walletState;
  if (!w.connected) {
    walletBar.innerHTML = `
      <span class="badge info">not connected</span>
      <button class="btn small-btn" id="wallet-connect-btn" data-testid="wallet-connect-btn" type="button" ${w.connecting ? 'disabled' : ''}>${
        w.connecting ? 'Connecting…' : 'Connect wallet'
      }</button>
      ${w.error ? `<div class="wallet-error small" data-testid="wallet-error">${escapeHtml(w.error)}</div>` : ''}`;
  } else {
    const wrongNet = w.chainIdHex !== '0x61';
    walletBar.innerHTML = `
      <span class="wallet-chip mono" data-testid="wallet-address" title="${escapeHtml(w.address)}">${escapeHtml(shortAddr(w.address))}</span>
      <span class="badge ${wrongNet ? 'bad' : 'ok'}" data-testid="wallet-network">${wrongNet ? `wrong network ${escapeHtml(w.chainIdHex ?? '?')}` : 'BSC testnet'}</span>
      ${wrongNet ? '<button class="btn small-btn" id="wallet-switch-btn" data-testid="wallet-switch-btn" type="button">Switch to BSC testnet</button>' : ''}
      <button class="btn small-btn" id="wallet-disconnect-btn" data-testid="wallet-disconnect-btn" type="button">Disconnect</button>
      ${w.error ? `<div class="wallet-error small" data-testid="wallet-error">${escapeHtml(w.error)}</div>` : ''}`;
  }
  const connectBtn = document.getElementById('wallet-connect-btn');
  if (connectBtn) connectBtn.addEventListener('click', () => connectWallet());
  const switchBtn = document.getElementById('wallet-switch-btn');
  if (switchBtn) switchBtn.addEventListener('click', () => switchToBscTestnet());
  const disconnectBtn = document.getElementById('wallet-disconnect-btn');
  if (disconnectBtn) disconnectBtn.addEventListener('click', () => disconnectLocal());
}

let currentRoute = null;
let cleanupScreen = null;
let screenOnWalletChange = null;

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const match = ROUTES.find((r) => r.id === raw);
  return match ? match.id : 'demo';
}

function mountRoute() {
  const routeId = parseRoute();
  if (routeId === currentRoute && screenRoot.childElementCount > 0) return;
  currentRoute = routeId;
  if (cleanupScreen) {
    try {
      cleanupScreen();
    } catch {
      // ignore cleanup errors from a previous screen
    }
  }
  cleanupScreen = null;
  screenOnWalletChange = null;
  renderNav(routeId);
  screenRoot.innerHTML = '';
  const mounter = SCREEN_MOUNTERS[routeId] ?? SCREEN_MOUNTERS.demo;
  const handle = mounter(screenRoot);
  if (typeof handle === 'function') {
    cleanupScreen = handle;
  } else if (handle) {
    cleanupScreen = handle.destroy ?? null;
    screenOnWalletChange = handle.onWalletChange ?? null;
  }
  window.scrollTo(0, 0);
}

renderWalletBar();
onWalletChange(() => {
  renderWalletBar();
  if (screenOnWalletChange) {
    try {
      screenOnWalletChange();
    } catch {
      // screen may be mid-render; errors stay in that screen's own status boxes
    }
  }
});

window.addEventListener('hashchange', mountRoute);
if (!window.location.hash) {
  window.history.replaceState(null, '', '#/demo');
}
mountRoute();
