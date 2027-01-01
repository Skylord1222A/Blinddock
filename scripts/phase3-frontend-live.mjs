import path from 'node:path';
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createWalletClient, http, parseEther } from 'viem';
import { bscTestnet } from 'viem/chains';
import { ZamaSDK, MemoryStorage } from '@zama-fhe/sdk';
import { createConfig as createSdkConfig } from '@zama-fhe/sdk/viem';
import { node as nodeRelayer } from '@zama-fhe/sdk/node';
import { bscTestnet as bscTestnetFhe } from '@zama-fhe/sdk/chains';
import {
  BrowserSession,
  DOCK_ADDRESS,
  CUSDC_ADDRESS,
  RPC_URL,
  injectedProviderSource,
  loadRoleAccounts,
  makePublicClient,
  sleep,
  startSignerServer,
} from './phase3-browser-lib.mjs';
import { startFrontendServer } from './serve-frontend.mjs';
import { dockAbi } from '../frontend/src/abi.js';
import { KIND } from '../frontend/src/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontDir = path.join(root, 'docs', 'frontend');
await mkdir(frontDir, { recursive: true });
const OUT_JSON = path.join(root, 'docs', 'phase3-frontend-live-result.json');
const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL || 'https://sepolia.drpc.org';
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
const isZeroHandle = (h) => !h || /^0x0+$/i.test(String(h));

const evidence = {
  phase: 3,
  kind: 'frontend-live-browser-proof',
  startedAt: new Date().toISOString(),
  mode: 'live BSC testnet chain 97 through the static frontend in headless Microsoft Edge, with real Zama FHE SDK encryption/decryption in the browser',
  walletNote:
    'Role actions in this browser run use a test-only EIP-1193 provider injected into the page. It forwards eth_signTypedData_v4 and eth_sendTransaction to a localhost-only Node signer that reads git-ignored .env keys. No private key enters the browser or evidence. The frontend uses the same wallet connection, Zama SDK, encryption, decryption and hardened retry code paths as with a normal injected wallet.',
  contract: DOCK_ADDRESS,
  cusdc: CUSDC_ADDRESS,
  chainId: 97,
  rpcUrl: RPC_URL,
  roles: {},
  orders: {},
  steps: [],
  screenshots: [],
  privacy: {},
  wrongWallet: {},
  retry: {},
  funding: {},
  demo: {},
  publicView: {},
  urlAndStorage: {},
  nodeVerification: {},
  console: { jsExceptions: [], consoleErrors: [], consoleMessages: [] },
  limits: [
    'Headless Edge with an injected local test signer was used for browser automation; no MetaMask extension was installed. The UI was not manually clicked by a human in this run.',
    'Test money only: BSC testnet chain 97, mock USDCMock and cUSDCMock test wrapper. Amounts are in cUSDCMock base units with 6 decimals, not real USD.',
    'Role keys were read only by a localhost test signer from git-ignored .env; no key was printed or committed.',
    'Live flow latency depends on public BSC testnet RPC and the Zama relayer; this run records its own measured timings.',
  ],
  failures: [],
};
const assert = (cond, label, detail) => {
  if (cond) {
    evidence.checks = evidence.checks ?? [];
    evidence.checks.push({ label, pass: true });
    console.log('PASS', label);
  } else {
    evidence.failures.push({ label, detail: detail === undefined ? null : detail });
    console.error('FAIL', label, detail === undefined ? '' : detail);
  }
  return Boolean(cond);
};

function saveEvidence() {
  const replacer = (_k, v) => (typeof v === 'bigint' ? v.toString() : v);
  return writeFile(OUT_JSON, JSON.stringify(evidence, replacer, 2));
}

let site;
let signer;
let browser;
const { accounts, addresses } = loadRoleAccounts();
evidence.roles = addresses;
const publicClient = makePublicClient();
const nodeWallet = createWalletClient({ account: accounts.buyer, chain: bscTestnet, transport: http(RPC_URL, { timeout: 180000 }) });

const getCalls = () => browser.evaluate('window.__testWallet.getSendCalls()');
const diffByHash = (before, after, key = 'hash') => {
  const seen = new Set(before.map((x) => x[key]));
  return after.filter((x) => !seen.has(x[key]));
};
const txHashes = (calls) => calls.map((c) => c.hash);

async function withRpcRetry(label, fn, attempts = 12) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      console.log(`RPC retry ${label} ${attempt}/${attempts}: ${String(error?.shortMessage ?? error?.message ?? error).slice(0, 140)}`);
      await sleep(3000);
    }
  }
  throw lastError;
}

async function readOrderStatus(orderId) {
  const terms = await withRpcRetry(`getOrderTerms(${orderId})`, () =>
    publicClient.readContract({
      address: DOCK_ADDRESS,
      abi: dockAbi,
      functionName: 'getOrderTerms',
      args: [BigInt(orderId)],
    }),
  );
  return { itemName: terms[0], status: Number(terms[1]), acceptDeadline: Number(terms[2]), dispatchDeadline: Number(terms[3]), countDeadline: Number(terms[4]), disputeDeadline: Number(terms[5]) };
}

async function readHandles(orderId) {
  const out = {};
  for (const [name, kind] of Object.entries(KIND)) {
    const h = await withRpcRetry(`getOrderHandle(${orderId},${name})`, () =>
      publicClient.readContract({
        address: DOCK_ADDRESS,
        abi: dockAbi,
        functionName: 'getOrderHandle',
        args: [BigInt(orderId), kind],
      }),
    );
    out[name] = h;
  }
  return out;
}

async function shot(name, opts = {}) {
  const file = path.join(frontDir, name);
  await browser.screenshot(file, opts);
  evidence.screenshots.push(`docs/frontend/${name}`);
  return file;
}

const HEADINGS = {
  demo: 'One real BlindDock settlement',
  buyer: 'Buyer',
  supplier: 'Supplier',
  clerk: 'Clerk',
  driver: 'Driver',
  auditor: 'Auditor',
  public: 'Public status',
};

async function go(route) {
  await browser.evaluate(`window.location.hash = ${JSON.stringify(`#/${route}`)}`);
  await browser.waitFor(`document.querySelector('.tab.active')?.getAttribute('data-route') === ${JSON.stringify(route)}`, {
    timeoutMs: 30000,
    label: `route ${route}`,
  });
  await browser.waitFor(`(() => { const h = document.querySelector('#screen-root h2'); return Boolean(h && h.innerText.includes(${JSON.stringify(HEADINGS[route])})); })()`, {
    timeoutMs: 30000,
    label: `heading ${route}`,
  });
  await browser.waitForSelector('.testnet-banner', { timeoutMs: 10000 });
}

async function ensureConnectedAs(roleName) {
  const addr = addresses[roleName];
  if (!addr) throw new Error(`Unknown role ${roleName}`);
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addr)})`);
  let connected = await browser.evaluate(`Boolean(document.querySelector('[data-testid="wallet-address"]'))`);
  if (!connected) {
    await browser.evaluate(`(() => { const b = document.querySelector('[data-testid="wallet-connect-btn"]'); if (!b) throw new Error('connect button missing'); b.click(); return true; })()`);
    await browser.waitForSelector('[data-testid="wallet-address"]', { timeoutMs: 30000 });
  }
  await browser.waitFor(
    `document.querySelector('[data-testid="wallet-address"]')?.getAttribute('title')?.toLowerCase() === ${JSON.stringify(addr.toLowerCase())}`,
    { timeoutMs: 30000, label: `connected wallet ${roleName}` },
  );
  await sleep(150);
}

async function watchAction({ statusSel, buttonSel, until, abortRegex, timeoutMs = 420000, intervalMs = 200 }) {
  const started = Date.now();
  const history = [];
  let lastText = '';
  while (Date.now() - started < timeoutMs) {
    const st = await browser.evaluate(`(() => {
      const s = document.querySelector(${JSON.stringify(statusSel)});
      const b = document.querySelector(${JSON.stringify(buttonSel)});
      return { text: s ? (s.innerText || '').trim() : '', cls: s ? s.className : '', disabled: b ? Boolean(b.disabled) : null };
    })()`);
    if (st.text && st.text !== lastText) {
      history.push({ atMs: Date.now() - started, text: st.text, cls: st.cls, disabled: st.disabled });
      lastText = st.text;
      if (history.length > 80) history.shift();
    }
    if (abortRegex && new RegExp(abortRegex, 'i').test(st.text) && st.disabled !== true) {
      throw new Error(`Action reported an error in ${statusSel}: ${st.text}`);
    }
    if (/status-box\s+error/.test(st.cls) && st.disabled !== true) {
      throw new Error(`Action reported an error in ${statusSel}: ${st.text}`);
    }
    if (st.text.toLowerCase().includes(until.toLowerCase()) && st.disabled !== true) {
      return { history, finalText: st.text };
    }
    await sleep(intervalMs);
  }
  throw new Error(`Timed out waiting for "${until}" in ${statusSel}. Last statuses: ${JSON.stringify(history.slice(-6))}`);
}

async function getKv(scopeSel) {
  return browser.evaluate(`(() => {
    const out = {};
    document.querySelectorAll(${JSON.stringify(scopeSel)} + ' .kv').forEach((x) => {
      const k = x.querySelector('dt') ? x.querySelector('dt').innerText.trim().toUpperCase() : '';
      const v = x.querySelector('dd') ? x.querySelector('dd').innerText.trim() : '';
      if (k) out[k] = v;
    });
    return out;
  })()`);
}

async function loadOrderUi(prefix, orderId, waitSel, timeoutMs = 180000) {
  await browser.setInput(`[data-testid="${prefix}-order-id"]`, String(orderId));
  await browser.click(`[data-testid="${prefix}-load-btn"]`);
  await browser.waitForSelector(waitSel, { timeoutMs });
}

async function waitOrderStatus(label, timeoutMs = 60000) {
  await browser.waitFor(
    `(() => { const el = document.querySelector('[data-testid="order-status"]'); return Boolean(el && (el.innerText || '').trim() === ${JSON.stringify(label)}); })()`,
    { timeoutMs, label: `order status ${label}` },
  );
}

async function createOrderViaBuyer({ item, qty, price }) {
  await go('buyer');
  await ensureConnectedAs('buyer');
  const countBefore = Number(await withRpcRetry('orderCount', () => publicClient.readContract({ address: DOCK_ADDRESS, abi: dockAbi, functionName: 'orderCount' })));
  await browser.setInput('#buyer-item', item);
  await browser.setInput('#buyer-supplier', addresses.supplier);
  await browser.setInput('#buyer-clerk', addresses.clerk);
  await browser.setInput('#buyer-auditor', addresses.auditor);
  await browser.setInput('#buyer-qty', String(qty));
  await browser.setInput('#buyer-price', String(price));
  await browser.setInput('#buyer-accept-min', '15');
  await browser.setInput('#buyer-dispatch-min', '10');
  await browser.setInput('#buyer-count-min', '12');
  await browser.setInput('#buyer-dispute-min', '25');
  const callsBefore = await getCalls();
  const txlogBefore = await browser.getTxLog();
  await browser.click('#buyer-create-btn');
  const w = await watchAction({
    statusSel: '#buyer-create-status',
    buttonSel: '#buyer-create-btn',
    until: 'created and funding verified onchain',
    abortRegex: 'funding finalization failed|funding flag decrypted to false',
    timeoutMs: 480000,
    intervalMs: 200,
  });
  const orderId = Number(await browser.evaluate(`document.querySelector('#buyer-order-id').value`));
  const callsAfter = await getCalls();
  const txlogAfter = await browser.getTxLog();
  await browser.waitForSelector('[data-testid="buyer-results"]', { timeoutMs: 120000 });
  const status = await browser.getText('[data-testid="order-status"]');
  return { orderId, countBefore, history: w.history, addedCalls: diffByHash(callsBefore, callsAfter), addedTxlog: diffByHash(txlogBefore, txlogAfter) };
}

async function supplierAcceptAndDispatch(orderId, { billedQty, forceRetry = false }) {
  await go('supplier');
  await ensureConnectedAs('supplier');
  await loadOrderUi('supplier', orderId, '[data-testid="supplier-results"]');
  await browser.waitForSelector('[data-testid="supplier-accept-btn"]', { timeoutMs: 60000 });
  const supplierKvBefore = await getKv('[data-testid="supplier-order-panel"]');
  const acceptCallsBefore = await getCalls();
  const acceptTxlogBefore = await browser.getTxLog();
  await browser.setInput('#supplier-driver', addresses.driver);
  await browser.click('#supplier-confirm');
  await browser.waitFor(`!document.querySelector('#supplier-accept-btn')?.disabled`, { timeoutMs: 15000, label: 'accept button enabled after approval checkbox' });
  if (forceRetry) {
    await shot('05-supplier-accept.png');
    await browser.evaluate(`window.__testWallet.armSendFailure('txpool is full')`);
  }
  await browser.click('#supplier-accept-btn');
  const acceptWatch = await watchAction({
    statusSel: '#supplier-action-status',
    buttonSel: '#supplier-accept-btn',
    until: 'Accept order completed',
    abortRegex: 'Accept order failed',
    timeoutMs: 300000,
  });
  await waitOrderStatus('Awaiting dispatch');
  await browser.waitForSelector('#supplier-billed', { timeoutMs: 60000 });
  const acceptCallsAfter = await getCalls();
  const acceptTxlogAfter = await browser.getTxLog();
  const retrySeen = acceptWatch.history.some((h) => /congestion|retrying/i.test(h.text));
  if (forceRetry) {
    evidence.retry = {
      action: 'supplierAccept',
      injectedError: 'txpool is full (armed once in test-only injected provider)',
      seenVisibleCongestionState: retrySeen,
      acceptTxHashes: txHashes(diffByHash(acceptCallsBefore, await getCalls())),
      history: acceptWatch.history,
    };
    assert(retrySeen, 'txpool congestion retry state was visible to the user before supplierAccept succeeded', acceptWatch.history);
  }

  const dispatchCallsBefore = await getCalls();
  const dispatchTxlogBefore = await browser.getTxLog();
  await browser.setInput('#supplier-billed', String(billedQty));
  await browser.click('#supplier-dispatch-btn');
  const dispatchWatch = await watchAction({
    statusSel: '#supplier-action-status',
    buttonSel: '#supplier-dispatch-btn',
    until: 'Dispatch completed',
    abortRegex: 'Dispatch failed',
    timeoutMs: 300000,
  });
  await waitOrderStatus('Awaiting blind counts');
  await browser.waitFor(
    `(() => { const el = document.querySelector('[data-testid="supplier-order-panel"]'); return Boolean(el && /Your billed qty\\s+${billedQty} items/i.test(el.innerText)); })()`,
    { timeoutMs: 120000, label: 'supplier decrypted billed qty' },
  );
  if (forceRetry) await shot('06-supplier-dispatched.png');
  const dispatchCallsAfter = await getCalls();
  const dispatchTxlogAfter = await browser.getTxLog();
  const supplierKvAfter = await getKv('[data-testid="supplier-order-panel"]');
  return {
    supplierKvBefore,
    supplierKvAfter,
    acceptWatch,
    dispatchWatch,
    acceptAddedCalls: diffByHash(acceptCallsBefore, acceptCallsAfter),
    acceptAddedTxlog: diffByHash(acceptTxlogBefore, acceptTxlogAfter),
    dispatchAddedCalls: diffByHash(dispatchCallsBefore, dispatchCallsAfter),
    dispatchAddedTxlog: diffByHash(dispatchTxlogBefore, dispatchTxlogAfter),
  };
}

async function collectPrivacy(roleName, orderId, ownKindName) {
  const panelSel = roleName === 'clerk' ? '#clerk-panel' : '#driver-panel';
  const prefix = roleName;
  const panelText = await browser.getText(panelSel);
  const screenText = await browser.getText('#screen-root');
  const privateNodes = await browser.evaluate(`document.querySelectorAll('#screen-root .kv, #screen-root .result-tile, #screen-root .terms-section, #screen-root [data-testid="order-status"], #screen-root .deadline-grid, #screen-root .party-grid').length`);
  const labelRegex = /\b(ordered qty|unit price|billed qty|billable|escrow|paid|refund|held amount|held qty|accepted|supplier acl|cUSDCMock)\b/i;
  const labelMatch = labelRegex.exec(panelText);
  const handles = await readHandles(orderId);
  const forbiddenHandles = Object.entries(KIND)
    .filter(([name, kind]) => kind !== KIND[ownKindName] && !isZeroHandle(handles[name]))
    .map(([name]) => ({ name, handle: handles[name].toLowerCase() }));
  const fetchLog = await browser.evaluate('window.__testWallet.getFetchLog()');
  const signCalls = await browser.evaluate('window.__testWallet.getSignCalls()');
  const relayerRequests = fetchLog.filter((e) => /zama\.org/i.test(e.url));
  const combinedRelayerAndSign = (
    relayerRequests.map((e) => `${e.url}\n${e.body}`).join('\n') +
    '\n' +
    signCalls.map((c) => c.typedData).join('\n')
  ).toLowerCase();
  const leakedHandles = forbiddenHandles.filter((h) => combinedRelayerAndSign.includes(h.handle));
  const panelHandleLeaks = forbiddenHandles.filter((h) => panelText.toLowerCase().includes(h.handle));
  return {
    role: roleName,
    orderId,
    panelText,
    screenTextHead: screenText.slice(0, 500),
    privateDomNodesInScreenRoot: privateNodes,
    forbiddenLabelFoundInPanel: labelMatch ? labelMatch[0] : null,
    forbiddenHandlesChecked: forbiddenHandles.length,
    forbiddenHandlesNames: forbiddenHandles.map((h) => h.name),
    leakedForbiddenHandlesInRelayerOrSignature: leakedHandles.map((h) => h.name),
    leakedForbiddenHandlesInPanel: panelHandleLeaks.map((h) => h.name),
    relayerRequests: relayerRequests.map((e) => ({ url: e.url, method: e.method, bodyLen: e.body.length })),
    signedTypedDataCount: signCalls.length,
    signAccounts: [...new Set(signCalls.map((c) => c.account))],
    ownHandleName: ownKindName,
    hasOwnCountValue: Boolean(await browser.evaluate(`document.querySelector('[data-testid="${prefix}-own-count-value"]')?.innerText`)),
  };
}

async function submitCountViaUi(roleName, orderId, countValue, shotBase = null) {
  const ownKindName = roleName === 'clerk' ? 'clerkCount' : 'driverCount';
  const fnName = roleName === 'clerk' ? 'submitClerkCount' : 'submitDriverCount';
  await go(roleName);
  await ensureConnectedAs(roleName);
  await browser.evaluate('window.__testWallet.clearCalls()');
  await loadOrderUi(roleName, orderId, `[data-testid="${roleName}-count-entry"]`);
  await browser.waitForSelector(`#${roleName}-count`, { timeoutMs: 60000 });
  const privacyBefore = await collectPrivacy(roleName, orderId, ownKindName);
  if (shotBase) await shot(`${shotBase}-entry.png`);
  const beforeCalls = await getCalls();
  await browser.setInput(`#${roleName}-count`, String(countValue));
  await browser.click(`#${roleName}-submit-btn`);
  const watch = await watchAction({
    statusSel: `#${roleName}-status`,
    buttonSel: `#${roleName}-submit-btn`,
    until: 'recorded onchain',
    abortRegex: 'Count submission failed',
    timeoutMs: 300000,
  });
  await browser.waitForSelector(`[data-testid="${roleName}-own-count-value"]`, { timeoutMs: 120000 });
  await browser.waitForText(`[data-testid="${roleName}-own-count-value"]`, `${countValue} items`, { timeoutMs: 60000 });
  const afterCalls = await getCalls();
  const privacyAfter = await collectPrivacy(roleName, orderId, ownKindName);
  const ownText = await browser.getText(`[data-testid="${roleName}-own-count-value"]`);
  const wrongRoleAccount = roleName === 'clerk' ? addresses.driver : addresses.clerk;
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(wrongRoleAccount)})`);
  await browser.waitForSelector(`[data-testid="${roleName}-wrong-wallet"]`, { timeoutMs: 30000 });
  const wrongWalletText = await browser.getText(`[data-testid="${roleName}-wrong-wallet"]`);
  evidence.wrongWallet[roleName] = {
    connectedWallet: wrongRoleAccount,
    errorText: wrongWalletText,
    privateDomNodesWhileWrong: await browser.evaluate(`document.querySelectorAll('#screen-root .kv, #screen-root .result-tile, #screen-root .terms-section, #screen-root .own-count, #screen-root [data-testid="${roleName}-count-entry"]').length`),
  };
  assert(/Wrong wallet/i.test(wrongWalletText) && /not the named/i.test(wrongWalletText), `${roleName} screen shows clear wrong-wallet error`, wrongWalletText);
  assert(evidence.wrongWallet[roleName].privateDomNodesWhileWrong === 0, `${roleName} screen hides count/private nodes while wrong wallet connected`);
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addresses[roleName])})`);
  await browser.waitForSelector(`[data-testid="${roleName}-own-count-value"]`, { timeoutMs: 60000 });
  return {
    role: roleName,
    functionName: fnName,
    ownCountText: ownText,
    watch,
    addedCalls: diffByHash(beforeCalls, afterCalls),
    privacyBefore,
    privacyAfter,
  };
}

async function settleAndFinalizeViaBuyer(orderId) {
  await go('buyer');
  await ensureConnectedAs('buyer');
  await loadOrderUi('buyer', orderId, '[data-testid="buyer-results"]');
  await browser.waitForSelector('[data-action="settle"]', { timeoutMs: 90000 });
  const settleCallsBefore = await getCalls();
  const settleTxlogBefore = await browser.getTxLog();
  await browser.click('[data-action="settle"]');
  const settleWatch = await watchAction({
    statusSel: '#buyer-action-status',
    buttonSel: '[data-action="settle"]',
    until: 'Settle completed',
    abortRegex: 'Settle failed',
    timeoutMs: 300000,
  });
  await browser.waitForSelector('[data-action="finalizeSettlement"]', { timeoutMs: 90000 });
  const settleCallsAfter = await getCalls();
  const settleTxlogAfter = await browser.getTxLog();
  const finalCallsBefore = await getCalls();
  const finalTxlogBefore = await browser.getTxLog();
  await browser.click('[data-action="finalizeSettlement"]');
  const finalWatch = await watchAction({
    statusSel: '#buyer-action-status',
    buttonSel: '[data-action="finalizeSettlement"]',
    until: 'Finalize settlement completed',
    abortRegex: 'Finalize settlement failed',
    timeoutMs: 480000,
    intervalMs: 250,
  });
  const finalCallsAfter = await getCalls();
  const finalTxlogAfter = await browser.getTxLog();
  await browser.waitFor(
    `(() => { const el = document.querySelector('[data-testid="order-status"]'); const t = el ? el.innerText.trim() : ''; return t === 'Settled' || t === 'Disputed (held > 0)'; })()`,
    { timeoutMs: 60000, label: 'final settlement status' },
  );
  return {
    settleWatch,
    finalWatch,
    settleAddedCalls: diffByHash(settleCallsBefore, settleCallsAfter),
    settleAddedTxlog: diffByHash(settleTxlogBefore, settleTxlogAfter),
    finalAddedCalls: diffByHash(finalCallsBefore, finalCallsAfter),
    finalAddedTxlog: diffByHash(finalTxlogBefore, finalTxlogAfter),
    finalStatus: await browser.getText('[data-testid="order-status"]'),
    buyerKv: await getKv('[data-testid="buyer-order-panel"]'),
    buyerResults: await browser.getText('[data-testid="buyer-results"]'),
  };
}

async function publicViewCheck(label, orderId, expectFlagSubstring, screenshotName) {
  await go('public');
  await loadOrderUi('public', orderId, '[data-testid="public-held-flag"]');
  const flagText = await browser.getText('[data-testid="public-held-flag"]');
  const panelText = await browser.getText('[data-testid="public-order-panel"]');
  const structure = await browser.evaluate(`({
    kvNodes: document.querySelectorAll('[data-testid="public-order-panel"] .kv').length,
    resultTiles: document.querySelectorAll('[data-testid="public-order-panel"] .result-tile').length,
    termsSections: document.querySelectorAll('[data-testid="public-order-panel"] .terms-section').length,
    partyNodes: document.querySelectorAll('[data-testid="public-order-panel"] .party-grid > div').length,
    deadlineNodes: document.querySelectorAll('[data-testid="public-order-panel"] .deadline-grid > div').length,
    hash: window.location.hash,
    url: window.location.href,
    walletConnected: Boolean(document.querySelector('[data-testid="wallet-address"]')),
  })`);
  const cardOnlyText = await browser.evaluate(`(() => {
    const p = document.querySelector('[data-testid="public-order-panel"]');
    if (!p) return '';
    const parts = [];
    p.querySelectorAll('.order-head, .party-grid, .deadline-grid, .held-flag').forEach((n) => parts.push(n.innerText));
    return parts.join(' ');
  })()`);
  const amountWords = /\b(ordered qty|unit price|billed qty|billable|escrow|paid|refunded|refund amount|held amount|accepted)\b/i.exec(cardOnlyText);
  if (screenshotName) await shot(screenshotName);
  evidence.publicView[label] = {
    orderId,
    flagText,
    url: structure.url,
    hash: structure.hash,
    walletConnected: structure.walletConnected,
    dom: { kvNodes: structure.kvNodes, resultTiles: structure.resultTiles, termsSections: structure.termsSections, partyNodes: structure.partyNodes, deadlineNodes: structure.deadlineNodes },
    amountWordMatchInPublicCard: amountWords ? amountWords[0] : null,
    panelText,
  };
  assert(flagText.toLowerCase().includes(expectFlagSubstring.toLowerCase()), `public order ${orderId} held flag shows: ${expectFlagSubstring}`, flagText);
  assert(structure.kvNodes === 0 && structure.resultTiles === 0 && structure.termsSections === 0, `public order ${orderId} renders no encrypted amount fields`);
  assert(!amountWords, `public order ${orderId} cards contain no amount labels`, amountWords ? amountWords[0] : null);
  assert(/^#\/public$/.test(structure.hash), `public order ${orderId} URL hash contains no order id or amounts`, structure.hash);
  return evidence.publicView[label];
}

let nodeSdk = null;

async function initNodeSdk() {
  try {
    const res = await fetch(`${bscTestnetFhe.relayerUrl}/v2/keyurl`, { cache: 'no-store' });
    const header = res.headers.get('date');
    const relayerMs = header ? Date.parse(header) : NaN;
    if (Number.isFinite(relayerMs)) {
      const drift = Date.now() - relayerMs;
      if (drift > 5000) {
        const realDateNow = Date.now.bind(Date);
        const offset = relayerMs - Date.now();
        Date.now = () => realDateNow() + offset;
        evidence.nodeClockShiftMs = offset;
      }
    }
  } catch (error) {
    evidence.nodeClockSyncError = String(error?.message ?? error).slice(0, 200);
  }
  const chain = {
    ...bscTestnetFhe,
    network: RPC_URL,
    keyVerification: {
      ...bscTestnetFhe.keyVerification,
      chain: { ...bscTestnetFhe.keyVerification.chain, network: SEPOLIA_RPC_URL },
    },
  };
  const config = createSdkConfig({
    chains: [chain],
    publicClient,
    walletClient: nodeWallet,
    storage: new MemoryStorage(),
    relayers: { [chain.id]: nodeRelayer() },
  });
  nodeSdk = new ZamaSDK(config);
}

async function nodeVerifyOrder(label, orderId, fields, expected) {
  const handles = await readHandles(orderId);
  const nonzero = fields.filter((f) => !isZeroHandle(handles[f]));
  let record = null;
  let lastError = null;
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      record = await nodeSdk.decryption.decryptValues(nonzero.map((f) => ({ encryptedValue: handles[f], contractAddress: DOCK_ADDRESS })));
      break;
    } catch (error) {
      lastError = error;
      await sleep(3000);
    }
  }
  if (!record) throw lastError ?? new Error('Node verification decrypt failed');
  const values = {};
  for (const f of fields) {
    const h = handles[f];
    if (isZeroHandle(h)) {
      values[f] = null;
      continue;
    }
    const key = Object.keys(record).find((k) => k.toLowerCase() === h.toLowerCase());
    const raw = key === undefined ? null : record[key];
    const b = raw && typeof raw === 'object' && 'value' in raw ? raw.value : raw;
    values[f] = typeof b === 'bigint' ? b.toString() : typeof b === 'number' || typeof b === 'boolean' ? String(b) : String(b);
  }
  const mismatches = [];
  for (const [f, exp] of Object.entries(expected)) {
    const got = values[f];
    if (exp === null) {
      if (got !== null) mismatches.push({ field: f, expected: null, got });
    } else if (String(exp) !== String(got)) {
      mismatches.push({ field: f, expected: String(exp), got });
    }
  }
  evidence.nodeVerification[label] = { orderId, values, expected: Object.fromEntries(Object.entries(expected).map(([k, v]) => [k, v === null ? null : String(v)])), mismatches };
  assert(mismatches.length === 0, `node buyer-ACL decryption of order ${orderId} matches expected settlement values`, mismatches);
  return values;
}

async function ensureRoleGas() {
  const balances = {};
  for (const [name, addr] of Object.entries(addresses)) {
    balances[name] = (await withRpcRetry(`getBalance(${name})`, () => publicClient.getBalance({ address: addr }))).toString();
  }
  evidence.gasSetup = { balancesBefore: balances, topups: [] };
  for (const role of ['supplier', 'clerk', 'driver', 'auditor']) {
    const bal = BigInt(balances[role]);
    if (bal < 800000000000000n) {
      const hash = await nodeWallet.sendTransaction({
        to: addresses[role],
        value: parseEther('0.003'),
        gasPrice: 100000000n,
      });
      const receipt = await withRpcRetry('topup receipt', () => publicClient.waitForTransactionReceipt({ hash, timeout: 180000 }));
      evidence.gasSetup.topups.push({ role, amountTbnb: '0.003', hash, blockNumber: Number(receipt.blockNumber) });
    }
  }
}

async function main() {
  const block = await withRpcRetry('getBlock', () => publicClient.getBlock({ blockTag: 'latest' }));
  const chainId = await withRpcRetry('getChainId', () => publicClient.getChainId());
  evidence.chain = { chainId, blockNumber: Number(block.number), blockTimestamp: Number(block.timestamp), blockTimeIso: new Date(Number(block.timestamp) * 1000).toISOString() };
  evidence.orderCountBefore = Number(await withRpcRetry('orderCount', () => publicClient.readContract({ address: DOCK_ADDRESS, abi: dockAbi, functionName: 'orderCount' })));
  assert(chainId === 97, 'live chain id is BSC testnet 97', chainId);
  console.log('chain', chainId, 'block', evidence.chain.blockNumber, 'orderCount', evidence.orderCountBefore);

  await ensureRoleGas();
  await initNodeSdk();

  site = await startFrontendServer({ port: 0 });
  signer = await startSignerServer({ accounts });
  browser = await BrowserSession.launch({
    providerSource: injectedProviderSource({ signerUrl: signer.url, rpcUrl: RPC_URL, initialAccount: null }),
    width: 1280,
    height: 1400,
  });
  await browser.navigate(site.url, { waitMs: 1200 });

  // Demo page, no wallet connected yet
  await go('demo');
  await browser.waitForText('.hero-card h2', 'One real BlindDock settlement');
  const demoInfo = await browser.evaluate(`(() => ({
    banner: document.querySelector('.testnet-banner')?.innerText.trim(),
    stepBadge: document.querySelector('.tour-head .badge')?.innerText.trim(),
    tourButton: document.querySelector('#tour-toggle')?.innerText.trim(),
    firstTxLink: document.querySelector('.tx-proof .tx-link')?.getAttribute('href'),
    txLinks: Array.from(document.querySelectorAll('.tx-proof .tx-link')).map((a) => a.getAttribute('href')),
    walletConnected: Boolean(document.querySelector('[data-testid="wallet-address"]')),
    cards: document.querySelectorAll('.card').length,
  }))()`);
  await shot('01-demo.png');
  await browser.click('#tour-toggle');
  await sleep(1200);
  const playingLabel = await browser.getText('#tour-toggle');
  await browser.click('#tour-toggle');
  await browser.click('#tour-next');
  await sleep(300);
  const step2Badge = await browser.getText('.tour-head .badge');
  await browser.click('#tour-prev');
  evidence.demo = {
    ...demoInfo,
    playingLabelAfterStart: playingLabel,
    step2BadgeAfterNext: step2Badge,
    steps: 9,
    autoAdvanceMsPerStep: 12000,
    autoAdvanceTotalSeconds: 108,
  };
  assert(demoInfo.banner.includes('BSC TESTNET') && demoInfo.banner.includes('chain 97'), 'demo shows testnet banner');
  assert(!demoInfo.walletConnected, 'demo page works without wallet connection');
  assert(step2Badge.includes('Step 2 of 9'), 'demo tour advances to step 2', step2Badge);
  assert(String(demoInfo.firstTxLink || '').startsWith('https://testnet.bscscan.com/tx/0x'), 'demo step links a real explorer tx', demoInfo.firstTxLink);

  // Public view without a wallet, Phase 2 order 2
  await go('public');
  await browser.evaluate(`(() => { localStorage.removeItem('blinddock_recent_orders_v1'); return true; })()`);
  await loadOrderUi('public', 2, '[data-testid="public-held-flag"]');
  const earlyPublic = await publicViewCheck('phase2Order2NoWallet', 2, 'false (Settled', '02-public-no-wallet.png');
  assert(!earlyPublic.walletConnected, 'public view works with no wallet connected');

  // Connect buyer and test funding setup
  await go('buyer');
  await ensureConnectedAs('buyer');
  await browser.click('#buyer-fund-refresh');
  await watchAction({ statusSel: '#buyer-fund-status', buttonSel: '#buyer-fund-refresh', until: 'Funding status refreshed', abortRegex: 'Refresh funding status failed', timeoutMs: 180000 });
  await browser.waitForText('#buyer-fund-info', 'Wrapped cUSDCMock:');
  let fundInfo = await browser.getText('#buyer-fund-info');
  const wrappedMatch = /Wrapped cUSDCMock:\s*([0-9.]+)/i.exec(fundInfo);
  const wrappedBefore = wrappedMatch ? Number(wrappedMatch[1]) : 0;
  evidence.funding = { infoBeforeWrap: fundInfo, wrappedBefore, wrappedAfter: wrappedBefore, wrapTxHashes: [], operatorBefore: /Operator for BlindDock:\s*(\w+)/i.exec(fundInfo)?.[1] ?? null };
  if (wrappedBefore < 350 || evidence.funding.operatorBefore !== 'yes') {
    if (evidence.funding.operatorBefore !== 'yes') {
      const opBefore = await getCalls();
      await browser.click('#buyer-fund-operator');
      await watchAction({ statusSel: '#buyer-fund-status', buttonSel: '#buyer-fund-operator', until: 'Set operator · confirmed', abortRegex: 'Set operator failed', timeoutMs: 180000 });
      evidence.funding.wrapTxHashes.push(...txHashes(diffByHash(opBefore, await getCalls())));
    }
    const wrapBefore = await getCalls();
    await browser.evaluate(`(() => { const s = document.querySelector('#buyer-wrap-select'); s.value = '1000'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await browser.click('#buyer-wrap-btn');
    await watchAction({ statusSel: '#buyer-fund-status', buttonSel: '#buyer-wrap-btn', until: 'Approve + wrap round amount · confirmed', abortRegex: 'Approve \\+ wrap round amount failed', timeoutMs: 300000, intervalMs: 250 });
    await browser.waitForText('#buyer-fund-info', 'Wrapped cUSDCMock:');
    evidence.funding.wrapTxHashes.push(...txHashes(diffByHash(wrapBefore, await getCalls())));
    fundInfo = await browser.getText('#buyer-fund-info');
    evidence.funding.infoAfterWrap = fundInfo;
    const wrappedAfterMatch = /Wrapped cUSDCMock:\s*([0-9.]+)/i.exec(fundInfo);
    evidence.funding.wrappedAfter = wrappedAfterMatch ? Number(wrappedAfterMatch[1]) : null;
  }
  assert(evidence.funding.wrappedAfter !== null && evidence.funding.wrappedAfter >= 300, 'buyer has enough wrapped cUSDCMock for two test orders', evidence.funding);

  // ---------------- Order A: 40 x 5, billed 40, counts 38/38 -> settled 190 / 0 / 10 ----------------
  const orderAId = evidence.orderCountBefore + 1;
  console.log('=== Order A ===');
  const createA = await createOrderViaBuyer({ item: 'Dock lot A', qty: 40, price: 5 });
  assert(createA.orderId === orderAId, `buyer created order #${orderAId} through the frontend`, createA.orderId);
  assert(createA.addedCalls.length >= 2, 'createOrder and finalizeFunding were submitted from the UI', createA.addedCalls.length);
  await browser.waitForSelector('[data-testid="buyer-results"]', { timeoutMs: 60000 });
  const buyerCreateKv = await getKv('[data-testid="buyer-order-panel"]');
  const buyerCreateResults = await browser.getText('[data-testid="buyer-results"]');
  await shot('03-buyer-order-created.png');
  evidence.orders.A = {
    orderId: orderAId,
    item: 'Dock lot A',
    orderedQty: 40,
    unitPriceCusdc: 5,
    billedQty: 40,
    clerkCount: 38,
    driverCount: 38,
    expected: { accepted: 38, paid: 190, heldAmount: 0, refund: 10, finalStatus: 'Settled' },
    createWatch: createA.history,
    createTxHashes: txHashes(createA.addedCalls),
    createTxlog: createA.addedTxlog,
    buyerCreateKv,
    buyerCreateResults,
  };
  evidence.steps.push({ orderId: orderAId, role: 'buyer', action: 'createOrder + finalizeFunding', txHashes: txHashes(createA.addedCalls), addedTxlog: createA.addedTxlog });
  assert(buyerCreateKv['ORDERED QTY']?.includes('40 items') && buyerCreateKv['UNIT PRICE']?.includes('5 cUSDCMock'), 'buyer decrypts own encrypted terms after create', buyerCreateKv);

  // Buyer wrong-wallet state
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addresses.outsider)})`);
  await browser.waitForSelector('[data-testid="buyer-wrong-wallet"]', { timeoutMs: 30000 });
  const buyerWrongText = await browser.getText('[data-testid="buyer-wrong-wallet"]');
  const buyerPrivateWhileWrong = await browser.evaluate(`document.querySelectorAll('#buyer-order-panel .kv, #buyer-order-panel .terms-section, #buyer-order-panel .result-tile').length`);
  evidence.wrongWallet.buyer = { connectedWallet: addresses.outsider, errorText: buyerWrongText, privateDomNodesWhileWrong: buyerPrivateWhileWrong };
  await shot('04-buyer-wrong-wallet.png');
  assert(/Wrong wallet/i.test(buyerWrongText) && /needs the buyer wallet/i.test(buyerWrongText), 'buyer screen shows clear wrong-wallet error', buyerWrongText);
  assert(buyerPrivateWhileWrong === 0, 'buyer screen shows no decrypted terms while wrong wallet is connected');
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addresses.buyer)})`);
  await browser.waitForSelector('[data-testid="buyer-results"]', { timeoutMs: 120000 });

  // Supplier accepts (with one forced txpool failure) and dispatches
  const supplierA = await supplierAcceptAndDispatch(orderAId, { billedQty: 40, forceRetry: true });
  assert(Object.keys(supplierA.supplierKvAfter).some((k) => k === 'YOUR BILLED QTY') && supplierA.supplierKvAfter['YOUR BILLED QTY'].includes('40 items'), 'supplier decrypts own billed qty and billable after dispatch', supplierA.supplierKvAfter);
  evidence.steps.push({ orderId: orderAId, role: 'supplier', action: 'supplierAccept', txHashes: txHashes(supplierA.acceptAddedCalls), addedTxlog: supplierA.acceptAddedTxlog, watchHistory: supplierA.acceptWatch.history });
  evidence.steps.push({ orderId: orderAId, role: 'supplier', action: 'dispatch', txHashes: txHashes(supplierA.dispatchAddedCalls), addedTxlog: supplierA.dispatchAddedTxlog });

  // Wrong wallet on supplier screen
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addresses.outsider)})`);
  await browser.waitForSelector('[data-testid="supplier-wrong-wallet"]', { timeoutMs: 30000 });
  const supplierWrongText = await browser.getText('[data-testid="supplier-wrong-wallet"]');
  const supplierPrivateWhileWrong = await browser.evaluate(`document.querySelectorAll('#supplier-order-panel .kv, #supplier-order-panel .terms-section, #supplier-order-panel .result-tile').length`);
  evidence.wrongWallet.supplier = { connectedWallet: addresses.outsider, errorText: supplierWrongText, privateDomNodesWhileWrong: supplierPrivateWhileWrong };
  assert(/Wrong wallet/i.test(supplierWrongText) && /needs the supplier wallet/i.test(supplierWrongText), 'supplier screen shows clear wrong-wallet error', supplierWrongText);
  assert(supplierPrivateWhileWrong === 0, 'supplier screen shows no decrypted terms while wrong wallet is connected');
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addresses.supplier)})`);
  await browser.waitForSelector('[data-testid="supplier-results"]', { timeoutMs: 120000 });
  await browser.waitFor(
    `(() => { const el = document.querySelector('[data-testid="order-status"]'); return Boolean(el && /Awaiting blind counts/i.test(el.innerText)); })()`,
    { timeoutMs: 60000, label: 'supplier seller view after restoring wallet' },
  );

  // Clerk blind count
  const clerkA = await submitCountViaUi('clerk', orderAId, 38, '07-clerk');
  await shot('08-clerk-own-count.png');
  evidence.privacy.clerkOrderAEntry = clerkA.privacyBefore;
  evidence.privacy.clerkOrderADone = clerkA.privacyAfter;
  evidence.orders.A.clerkTxHashes = txHashes(clerkA.addedCalls);
  evidence.steps.push({ orderId: orderAId, role: 'clerk', action: 'submitClerkCount', txHashes: txHashes(clerkA.addedCalls), watchHistory: clerkA.watch.history });
  for (const [phaseLabel, rec] of [
    ['before submit', clerkA.privacyBefore],
    ['after submit', clerkA.privacyAfter],
  ]) {
    assert(rec.privateDomNodesInScreenRoot === 0, `clerk screen (${phaseLabel}) has no order/bill/price/result DOM nodes`, rec.privateDomNodesInScreenRoot);
    assert(!rec.forbiddenLabelFoundInPanel, `clerk screen (${phaseLabel}) panel text has no order/bill/price labels`, rec.forbiddenLabelFoundInPanel);
    assert(rec.forbiddenHandlesChecked > 0, `clerk privacy check found forbidden order handles to verify (${phaseLabel})`, rec.forbiddenHandlesChecked);
    assert(rec.leakedForbiddenHandlesInRelayerOrSignature.length === 0, `clerk screen (${phaseLabel}) relayer/signature traffic never references non-own handles`, rec.leakedForbiddenHandlesInRelayerOrSignature);
    assert(rec.leakedForbiddenHandlesInPanel.length === 0, `clerk screen (${phaseLabel}) DOM never contains non-own handles`, rec.leakedForbiddenHandlesInPanel);
  }
  assert(clerkA.privacyAfter.signAccounts.length === 1 && clerkA.privacyAfter.signAccounts[0] === addresses.clerk.toLowerCase(), 'clerk screen signed only with the clerk wallet', clerkA.privacyAfter.signAccounts);
  assert(clerkA.privacyAfter.hasOwnCountValue, 'clerk can read back only own submitted count');

  // Driver blind count
  const driverA = await submitCountViaUi('driver', orderAId, 38, '09-driver');
  await shot('10-driver-own-count.png');
  evidence.privacy.driverOrderAEntry = driverA.privacyBefore;
  evidence.privacy.driverOrderADone = driverA.privacyAfter;
  evidence.orders.A.driverTxHashes = txHashes(driverA.addedCalls);
  evidence.steps.push({ orderId: orderAId, role: 'driver', action: 'submitDriverCount', txHashes: txHashes(driverA.addedCalls), watchHistory: driverA.watch.history });
  for (const [phaseLabel, rec] of [
    ['before submit', driverA.privacyBefore],
    ['after submit', driverA.privacyAfter],
  ]) {
    assert(rec.privateDomNodesInScreenRoot === 0, `driver screen (${phaseLabel}) has no order/bill/price/result DOM nodes`, rec.privateDomNodesInScreenRoot);
    assert(!rec.forbiddenLabelFoundInPanel, `driver screen (${phaseLabel}) panel text has no order/bill/price labels`, rec.forbiddenLabelFoundInPanel);
    assert(rec.forbiddenHandlesChecked > 0, `driver privacy check found forbidden order handles to verify (${phaseLabel})`, rec.forbiddenHandlesChecked);
    assert(rec.leakedForbiddenHandlesInRelayerOrSignature.length === 0, `driver screen (${phaseLabel}) relayer/signature traffic never references non-own handles`, rec.leakedForbiddenHandlesInRelayerOrSignature);
    assert(rec.leakedForbiddenHandlesInPanel.length === 0, `driver screen (${phaseLabel}) DOM never contains non-own handles`, rec.leakedForbiddenHandlesInPanel);
  }
  assert(driverA.privacyAfter.signAccounts.length === 1 && driverA.privacyAfter.signAccounts[0] === addresses.driver.toLowerCase(), 'driver screen signed only with the driver wallet', driverA.privacyAfter.signAccounts);

  // Buyer settles and finalizes Order A
  const settleA = await settleAndFinalizeViaBuyer(orderAId);
  assert(settleA.finalStatus === 'Settled', 'Order A final status is Settled (held = 0)', settleA.finalStatus);
  assert(/190 cUSDCMock/.test(settleA.buyerResults) && /Held amount\s*0 cUSDCMock/i.test(settleA.buyerResults) && /10 cUSDCMock/.test(settleA.buyerResults), 'Order A buyer sees paid 190, held 0, refund 10', settleA.buyerResults);
  await shot('11-buyer-settled.png');
  evidence.orders.A.settleWatch = settleA.settleWatch.history;
  evidence.orders.A.finalizeWatch = settleA.finalWatch.history;
  evidence.orders.A.settleTxHashes = txHashes(settleA.settleAddedCalls);
  evidence.orders.A.finalizeTxHashes = txHashes(settleA.finalAddedCalls);
  evidence.orders.A.settleTxlog = settleA.settleAddedTxlog;
  evidence.orders.A.finalizeTxlog = settleA.finalAddedTxlog;
  evidence.orders.A.buyerSettledKv = settleA.buyerKv;
  evidence.steps.push({ orderId: orderAId, role: 'buyer', action: 'settle', txHashes: txHashes(settleA.settleAddedCalls), addedTxlog: settleA.settleAddedTxlog });
  evidence.steps.push({ orderId: orderAId, role: 'buyer', action: 'finalizeSettlementTransfers + finalizeSettlement', txHashes: txHashes(settleA.finalAddedCalls), addedTxlog: settleA.finalAddedTxlog });
  await nodeVerifyOrder('orderA', orderAId, ['orderedQty', 'unitPrice', 'escrowAmount', 'billedQty', 'billable', 'accepted', 'heldQty', 'heldAmount', 'paidOut', 'refundedOut'], {
    orderedQty: 40,
    unitPrice: 5000000,
    escrowAmount: 200000000,
    billedQty: 40,
    billable: 40,
    accepted: 38,
    heldQty: 0,
    heldAmount: 0,
    paidOut: 190000000,
    refundedOut: 10000000,
  });
  evidence.orders.A.finalChainStatus = (await readOrderStatus(orderAId)).status;
  assert(evidence.orders.A.finalChainStatus === 7, 'Order A onchain status is 7 Settled', evidence.orders.A.finalChainStatus);

  // Public view Order A
  await publicViewCheck('orderASettled', orderAId, 'false (Settled', '12-public-settled.png');

  // Auditor: not disputed order A, no access
  await go('auditor');
  await ensureConnectedAs('auditor');
  await loadOrderUi('auditor', orderAId, '[data-testid="auditor-not-disputed"]');
  const auditorNotDisputedText = await browser.getText('[data-testid="auditor-not-disputed"]');
  const auditorPrivateOnSettled = await browser.evaluate(`document.querySelectorAll('#auditor-order-panel .kv, #auditor-order-panel .terms-section, #auditor-order-panel .result-tile').length`);
  evidence.wrongWallet.auditorOnSettled = { orderId: orderAId, text: auditorNotDisputedText, privateDomNodes: auditorPrivateOnSettled };
  await shot('13-auditor-not-disputed.png');
  assert(/not held\/disputed/i.test(auditorNotDisputedText), 'auditor screen refuses non-disputed order with clear message', auditorNotDisputedText);
  assert(auditorPrivateOnSettled === 0, 'auditor screen renders no encrypted fields for non-disputed order');

  // ---------------- Order B: 50 x 2, billed 50, counts 47/49 -> held 4, auditor award 1 -> Resolved 2 / 2 ----------------
  console.log('=== Order B ===');
  const orderBId = orderAId + 1;
  const createB = await createOrderViaBuyer({ item: 'Dock lot B', qty: 50, price: 2 });
  assert(createB.orderId === orderBId, `buyer created order #${orderBId} through the frontend`, createB.orderId);
  evidence.orders.B = {
    orderId: orderBId,
    item: 'Dock lot B',
    orderedQty: 50,
    unitPriceCusdc: 2,
    billedQty: 50,
    clerkCount: 47,
    driverCount: 49,
    auditorAwardQty: 1,
    expected: { accepted: 47, heldQty: 2, heldAmount: 4, paid: 94, refund: 2, awardedQty: 1, resolutionToSupplier: 2, resolutionToBuyer: 2, finalStatus: 'Resolved' },
    createWatch: createB.history,
    createTxHashes: txHashes(createB.addedCalls),
    createTxlog: createB.addedTxlog,
  };
  evidence.steps.push({ orderId: orderBId, role: 'buyer', action: 'createOrder + finalizeFunding', txHashes: txHashes(createB.addedCalls), addedTxlog: createB.addedTxlog });

  const supplierB = await supplierAcceptAndDispatch(orderBId, { billedQty: 50, forceRetry: false });
  evidence.steps.push({ orderId: orderBId, role: 'supplier', action: 'supplierAccept', txHashes: txHashes(supplierB.acceptAddedCalls), addedTxlog: supplierB.acceptAddedTxlog });
  evidence.steps.push({ orderId: orderBId, role: 'supplier', action: 'dispatch', txHashes: txHashes(supplierB.dispatchAddedCalls), addedTxlog: supplierB.dispatchAddedTxlog });

  const clerkB = await submitCountViaUi('clerk', orderBId, 47);
  evidence.orders.B.clerkTxHashes = txHashes(clerkB.addedCalls);
  evidence.steps.push({ orderId: orderBId, role: 'clerk', action: 'submitClerkCount', txHashes: txHashes(clerkB.addedCalls) });
  const driverB = await submitCountViaUi('driver', orderBId, 49);
  evidence.orders.B.driverTxHashes = txHashes(driverB.addedCalls);
  evidence.steps.push({ orderId: orderBId, role: 'driver', action: 'submitDriverCount', txHashes: txHashes(driverB.addedCalls) });

  const settleB = await settleAndFinalizeViaBuyer(orderBId);
  assert(settleB.finalStatus === 'Disputed (held > 0)', 'Order B final status is Disputed (held > 0)', settleB.finalStatus);
  await shot('14-buyer-disputed.png');
  evidence.orders.B.settleWatch = settleB.settleWatch.history;
  evidence.orders.B.finalizeWatch = settleB.finalWatch.history;
  evidence.orders.B.settleTxHashes = txHashes(settleB.settleAddedCalls);
  evidence.orders.B.finalizeTxHashes = txHashes(settleB.finalAddedCalls);
  evidence.orders.B.settleTxlog = settleB.settleAddedTxlog;
  evidence.orders.B.finalizeTxlog = settleB.finalAddedTxlog;
  evidence.orders.B.buyerDisputedKv = settleB.buyerKv;
  evidence.steps.push({ orderId: orderBId, role: 'buyer', action: 'settle', txHashes: txHashes(settleB.settleAddedCalls), addedTxlog: settleB.settleAddedTxlog });
  evidence.steps.push({ orderId: orderBId, role: 'buyer', action: 'finalizeSettlementTransfers + finalizeSettlement', txHashes: txHashes(settleB.finalAddedCalls), addedTxlog: settleB.finalAddedTxlog });

  // Public view while Disputed
  await publicViewCheck('orderBDisputed', orderBId, 'true (Disputed', '15-public-disputed.png');

  // Auditor award flow
  await go('auditor');
  await ensureConnectedAs('auditor');
  await loadOrderUi('auditor', orderBId, '[data-testid="auditor-resolution"]');
  await browser.waitForSelector('#auditor-award', { timeoutMs: 60000 });
  const auditorKvDisputed = await getKv('[data-testid="auditor-order-panel"]');
  await shot('16-auditor-disputed.png');
  assert(
    auditorKvDisputed['BUYER ORDERED QTY']?.includes('50 items') &&
      auditorKvDisputed['UNIT PRICE']?.includes('2 cUSDCMock') &&
      auditorKvDisputed['SUPPLIER BILLED QTY']?.includes('50 items') &&
      auditorKvDisputed['CLERK BLIND COUNT']?.includes('47 items') &&
      auditorKvDisputed['DRIVER BLIND COUNT']?.includes('49 items') &&
      auditorKvDisputed['HELD AMOUNT']?.includes('4 cUSDCMock'),
    'auditor decrypts disputed context (ordered 50, unit 2, billed 50, counts 47/49, held 4)',
    auditorKvDisputed,
  );
  const awardCallsBefore = await getCalls();
  const awardTxlogBefore = await browser.getTxLog();
  await browser.setInput('#auditor-award', '1');
  await browser.click('#auditor-award-btn');
  const awardWatch = await watchAction({
    statusSel: '#auditor-action-status',
    buttonSel: '#auditor-award-btn',
    until: 'Submit encrypted award completed',
    abortRegex: 'Submit encrypted award failed',
    timeoutMs: 300000,
  });
  await waitOrderStatus('Resolution pending');
  await sleep(400);
  const awardCallsAfter = await getCalls();
  const awardTxlogAfter = await browser.getTxLog();
  const auditorKvAfterAward = await getKv('[data-testid="auditor-order-panel"]');
  await shot('17-auditor-awarded.png');
  evidence.orders.B.auditorKvDisputed = auditorKvDisputed;
  evidence.orders.B.auditorKvAfterAward = auditorKvAfterAward;
  evidence.orders.B.awardWatch = awardWatch.history;
  evidence.orders.B.awardTxHashes = txHashes(diffByHash(awardCallsBefore, awardCallsAfter));
  evidence.orders.B.awardTxlog = diffByHash(awardTxlogBefore, awardTxlogAfter);
  evidence.steps.push({ orderId: orderBId, role: 'auditor', action: 'auditorAward', txHashes: evidence.orders.B.awardTxHashes, addedTxlog: evidence.orders.B.awardTxlog });
  assert(
    auditorKvAfterAward['AWARDED QTY (FHE MIN(AWARDQTY, HELDQTY))']?.includes('1 items') &&
      auditorKvAfterAward['RESOLUTION TO SUPPLIER']?.includes('2 cUSDCMock') &&
      auditorKvAfterAward['RESOLUTION TO BUYER']?.includes('2 cUSDCMock'),
    'auditor sees awarded qty 1, supplier 2, buyer 2 after encrypted award',
    auditorKvAfterAward,
  );

  const resCallsBefore = await getCalls();
  const resTxlogBefore = await browser.getTxLog();
  await browser.click('[data-action="finalizeResolution"]');
  const resWatch = await watchAction({
    statusSel: '#auditor-action-status',
    buttonSel: '[data-action="finalizeResolution"]',
    until: 'Finalize resolution completed',
    abortRegex: 'Finalize resolution failed',
    timeoutMs: 360000,
    intervalMs: 250,
  });
  await waitOrderStatus('Resolved');
  await sleep(600);
  const resCallsAfter = await getCalls();
  const resTxlogAfter = await browser.getTxLog();
  const auditorKvResolved = await getKv('[data-testid="auditor-order-panel"]');
  await shot('18-auditor-resolved.png');
  evidence.orders.B.resolutionWatch = resWatch.history;
  evidence.orders.B.resolutionTxHashes = txHashes(diffByHash(resCallsBefore, resCallsAfter));
  evidence.orders.B.resolutionTxlog = diffByHash(resTxlogBefore, resTxlogAfter);
  evidence.steps.push({ orderId: orderBId, role: 'auditor', action: 'finalizeResolution', txHashes: evidence.orders.B.resolutionTxHashes, addedTxlog: evidence.orders.B.resolutionTxlog });
  assert(auditorKvResolved['RESOLUTION TO SUPPLIER']?.includes('2 cUSDCMock') && auditorKvResolved['RESOLUTION TO BUYER']?.includes('2 cUSDCMock'), 'auditor sees final resolution after Resolved', auditorKvResolved);

  // Auditor wrong wallet
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addresses.outsider)})`);
  await browser.waitForSelector('[data-testid="auditor-wrong-wallet"]', { timeoutMs: 30000 });
  const auditorWrongText = await browser.getText('[data-testid="auditor-wrong-wallet"]');
  const auditorPrivateWhileWrong = await browser.evaluate(`document.querySelectorAll('#auditor-order-panel .kv, #auditor-order-panel .terms-section, #auditor-order-panel .result-tile').length`);
  evidence.wrongWallet.auditor = { connectedWallet: addresses.outsider, errorText: auditorWrongText, privateDomNodesWhileWrong: auditorPrivateWhileWrong };
  await shot('19-auditor-wrong-wallet.png');
  assert(/Wrong wallet/i.test(auditorWrongText) && /needs the auditor wallet/i.test(auditorWrongText), 'auditor screen shows clear wrong-wallet error', auditorWrongText);
  assert(auditorPrivateWhileWrong === 0, 'auditor screen shows no decrypted terms while wrong wallet is connected');
  await browser.evaluate(`window.__testWallet.setAccount(${JSON.stringify(addresses.auditor)})`);
  await browser.waitForSelector('[data-testid="auditor-resolution"]', { timeoutMs: 120000 });

  // Public view Order B after resolution
  await publicViewCheck('orderBResolved', orderBId, 'true', '20-public-resolved.png');

  evidence.orders.B.finalChainStatus = (await readOrderStatus(orderBId)).status;
  assert(evidence.orders.B.finalChainStatus === 9, 'Order B onchain status is 9 Resolved', evidence.orders.B.finalChainStatus);
  await nodeVerifyOrder(
    'orderB',
    orderBId,
    ['orderedQty', 'unitPrice', 'escrowAmount', 'billedQty', 'billable', 'accepted', 'heldQty', 'heldAmount', 'paidOut', 'refundedOut', 'awardedQty', 'resolutionToSupplier', 'resolutionToBuyer'],
    {
      orderedQty: 50,
      unitPrice: 2000000,
      escrowAmount: 100000000,
      billedQty: 50,
      billable: 50,
      accepted: 47,
      heldQty: 2,
      heldAmount: 4000000,
      paidOut: 94000000,
      refundedOut: 2000000,
      awardedQty: 1,
      resolutionToSupplier: 2000000,
      resolutionToBuyer: 2000000,
    },
  );

  // Mobile screenshot of the demo page (mobile-first check)
  await go('demo');
  await browser.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2 });
  await sleep(600);
  const mobileLayout = await browser.evaluate(`({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, bannerVisible: Boolean(document.querySelector('.testnet-banner')) })`);
  await shot('21-demo-mobile.png');
  await browser.clearViewport();
  evidence.demo.mobile = mobileLayout;
  assert(mobileLayout.bannerVisible && mobileLayout.scrollWidth <= mobileLayout.clientWidth + 2, 'mobile demo layout has no horizontal overflow and keeps the testnet banner', mobileLayout);

  // URL / storage / logs audit
  const audit = await browser.evaluate(`(() => ({
    localStorage: Object.fromEntries(Object.entries(localStorage)),
    sessionStorageKeys: Object.keys(sessionStorage),
    href: window.location.href,
  }))()`);
  evidence.urlAndStorage = {
    ...audit,
    trustedFrontendUrlsVisited: ['#/demo', '#/buyer', '#/supplier', '#/clerk', '#/driver', '#/auditor', '#/public'],
    note: 'Hash routes carry only screen names. localStorage stores recent order IDs only.',
  };
  const storedText = JSON.stringify(audit.localStorage);
  const recentIds = Object.values(audit.localStorage).join(',');
  assert(!/cUSDC|amount|price|qty|paid|held|refund/i.test(storedText), 'localStorage contains no amount/price/qty fields', storedText);
  assert(/^\[?\d[\d,]*\]?$/.test(recentIds.replace(/^\["|"\]$/g, '')) || recentIds.replace(/[\[\]"]/g, '').split(',').every((x) => /^\d+$/.test(x.trim())), 'localStorage only stores recent order IDs', audit.localStorage);
  evidence.console.jsExceptions = await browser.jsExceptions();
  evidence.console.consoleErrors = await browser.consoleErrors();
  const consoleMessages = browser.events
    .filter((e) => e.method === 'Runtime.consoleAPICalled')
    .map((e) => (e.params?.args || []).map((a) => a.value ?? a.description ?? '').join(' '));
  evidence.console.consoleMessages = consoleMessages.slice(-50);
  assert(evidence.console.jsExceptions.length === 0, 'no uncaught JavaScript exceptions in the browser', evidence.console.jsExceptions);
  const frontendConsoleLeak = consoleMessages.find((m) => /cUSDCMock|\bpaid\b|\bheld\b|\brefund\b/i.test(m));
  assert(!frontendConsoleLeak, 'frontend console logs contain no amounts', frontendConsoleLeak);
  evidence.walletSignerStats = { ...signer.stats };
  evidence.finishedAt = new Date().toISOString();
}

try {
  await main();
} catch (error) {
  evidence.failures.push({ label: 'harness aborted', detail: String(error?.stack ?? error?.message ?? error).slice(0, 2000) });
  console.error('HARNESS ERROR', error?.stack ?? error);
  if (browser) {
    try {
      evidence.abortScreenshot = 'docs/frontend/99-harness-abort.png';
      await browser.screenshot(path.join(frontDir, '99-harness-abort.png'));
      evidence.abortText = (await browser.getText('#screen-root')).slice(0, 2000);
      evidence.abortJsExceptions = await browser.jsExceptions();
    } catch {
      // ignore
    }
  }
} finally {
  if (browser) {
    try {
      evidence.console.jsExceptions = evidence.console.jsExceptions.length ? evidence.console.jsExceptions : await browser.jsExceptions();
      evidence.console.consoleErrors = evidence.console.consoleErrors.length ? evidence.console.consoleErrors : await browser.consoleErrors();
    } catch {
      // ignore
    }
    await browser.close();
  }
  if (signer) await signer.close();
  if (site) await site.close();
  await saveEvidence();
}
const passed = evidence.failures.length === 0;
console.log(`\nRESULT: ${passed ? 'PASS' : 'FAIL'} · checks=${(evidence.checks ?? []).length} failures=${evidence.failures.length}`);
if (evidence.orders.A) console.log('Order A', evidence.orders.A.orderId, 'txs:', JSON.stringify(evidence.orders.A));
if (evidence.orders.B) console.log('Order B', evidence.orders.B.orderId, 'status', evidence.orders.B.finalChainStatus, 'txHashes', JSON.stringify({ create: evidence.orders.B.createTxHashes, settle: evidence.orders.B.settleTxHashes, finalize: evidence.orders.B.finalizeTxHashes, award: evidence.orders.B.awardTxHashes, resolution: evidence.orders.B.resolutionTxHashes }));
if (!passed) console.log('Failures:', JSON.stringify(evidence.failures, null, 2));
process.exitCode = passed ? 0 : 1;
