import 'dotenv/config';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  concatHex,
  createPublicClient,
  createWalletClient,
  http,
  keccak256,
  stringToHex,
} from 'viem';
import { bscTestnet } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';

export const EDGE_PATH = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export const RPC_URL = process.env.BSC_TESTNET_RPC_URL || 'https://data-seed-prebsc-1-s1.bnbchain.org:8545';
export const DOCK_ADDRESS = '0xfed80e9d5a04531bd6299f35a9f13b73160a7237';
export const CUSDC_ADDRESS = '0xbD875FBC6048461f703691793049Da082CeF9e78';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function makePublicClient(rpcUrl = RPC_URL) {
  return createPublicClient({
    chain: bscTestnet,
    transport: http(rpcUrl, { timeout: 180_000, retryCount: 10, retryDelay: 1500 }),
  });
}

export function loadRoleAccounts() {
  for (const key of ['BUYER_PRIVATE_KEY', 'SUPPLIER_PRIVATE_KEY', 'AUDITOR_PRIVATE_KEY', 'OUTSIDER_PRIVATE_KEY']) {
    if (!process.env[key] || !/^0x[0-9a-fA-F]{64}$/.test(process.env[key])) {
      throw new Error(`Missing or malformed ${key} in .env`);
    }
  }
  const derive = (label) =>
    privateKeyToAccount(keccak256(concatHex([process.env.BUYER_PRIVATE_KEY, stringToHex(`blinddock-phase2:${label}`)])));
  const accounts = {
    buyer: privateKeyToAccount(process.env.BUYER_PRIVATE_KEY),
    supplier: privateKeyToAccount(process.env.SUPPLIER_PRIVATE_KEY),
    clerk: derive('clerk'),
    driver: derive('driver'),
    auditor: privateKeyToAccount(process.env.AUDITOR_PRIVATE_KEY),
    outsider: privateKeyToAccount(process.env.OUTSIDER_PRIVATE_KEY),
  };
  const addresses = Object.fromEntries(Object.entries(accounts).map(([k, a]) => [k, a.address]));
  const distinct = new Set(Object.values(addresses).map((a) => a.toLowerCase()));
  if (distinct.size !== Object.keys(addresses).length) throw new Error('Role addresses are not distinct');
  return { accounts, addresses };
}

export async function startSignerServer({ accounts, rpcUrl = RPC_URL, gasPriceWei = 100_000_000n }) {
  const transport = http(rpcUrl, { timeout: 180_000, retryCount: 3 });
  const clients = new Map();
  for (const [name, account] of Object.entries(accounts)) {
    clients.set(account.address.toLowerCase(), {
      name,
      account,
      walletClient: createWalletClient({ account, chain: bscTestnet, transport }),
    });
  }
  const stats = { signTypedData: 0, sendTransaction: 0 };

  const sendJson = (res, status, body) => {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'POST, OPTIONS',
      'cache-control': 'no-store',
      'access-control-allow-private-network': 'true',
    });
    res.end(JSON.stringify(body));
  };

  const server = createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'content-type',
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-private-network': 'true',
      });
      res.end();
      return;
    }
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');

      if (req.method === 'POST' && url.pathname === '/sign-typed-data') {
        const account = String(body.account ?? '').toLowerCase();
        const entry = clients.get(account);
        if (!entry) {
          sendJson(res, 403, { error: { code: 4100, message: 'Unknown test signer account' } });
          return;
        }
        const typed = typeof body.typedData === 'string' ? JSON.parse(body.typedData) : body.typedData;
        if (typed && typed.types && typed.types.EIP712Domain && !typed.primaryType?.includes('EIP712Domain')) {
          // Some injectors include EIP712Domain in types; viem derives the domain type itself.
        }
        if (typed && typed.types && typed.types.EIP712Domain) {
          const { EIP712Domain, ...restTypes } = typed.types;
          void EIP712Domain;
          typed.types = restTypes;
        }
        const signature = await entry.account.signTypedData(typed);
        stats.signTypedData += 1;
        sendJson(res, 200, { signature });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/send-transaction') {
        const tx = body.tx ?? {};
        const account = String(body.account ?? tx.from ?? '').toLowerCase();
        const entry = clients.get(account);
        if (!entry) {
          sendJson(res, 403, { error: { code: 4100, message: 'Unknown test signer account' } });
          return;
        }
        try {
          const request = {
            account: entry.account,
            to: tx.to,
            data: tx.data,
            value: tx.value !== undefined && tx.value !== null ? BigInt(tx.value) : 0n,
            gasPrice: tx.gasPrice !== undefined && tx.gasPrice !== null ? BigInt(tx.gasPrice) : gasPriceWei,
          };
          if (tx.gas !== undefined && tx.gas !== null) request.gas = BigInt(tx.gas);
          if (tx.nonce !== undefined && tx.nonce !== null) request.nonce = Number(BigInt(tx.nonce));
          const hash = await entry.walletClient.sendTransaction(request);
          stats.sendTransaction += 1;
          sendJson(res, 200, { hash });
        } catch (error) {
          sendJson(res, 200, {
            error: {
              code: -32000,
              message: String(error?.shortMessage ?? error?.message ?? error).slice(0, 300),
            },
          });
        }
        return;
      }

      sendJson(res, 404, { error: { code: -32601, message: 'Not found' } });
    } catch (error) {
      sendJson(res, 200, {
        error: { code: -32000, message: String(error?.shortMessage ?? error?.message ?? error).slice(0, 300) },
      });
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  return {
    url: `http://127.0.0.1:${address.port}`,
    stats,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
      }),
  };
}

export function injectedProviderSource({ signerUrl, rpcUrl, initialAccount = null }) {
  return `(() => {
  if (window.ethereum && window.ethereum.isTestWallet && window.__testWallet) return;
  const SIGNER = ${JSON.stringify(signerUrl)};
  const RPC = ${JSON.stringify(rpcUrl)};
  const state = {
    account: ${JSON.stringify(initialAccount)},
    chainId: '0x61',
    failNextSend: null,
    signCalls: [],
    sendCalls: [],
    fetchLog: [],
    rpcCalls: [],
  };
  const listeners = {};
  const emit = (event, value) => {
    const list = listeners[event] || [];
    for (const fn of list.slice()) {
      try { fn(value); } catch (e) { /* ignore listener errors */ }
    }
  };
  const rpcError = (code, message) => {
    const err = new Error(message);
    err.code = code;
    return err;
  };
  const jsonPost = async (url, body) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { throw rpcError(-32700, 'Invalid JSON response from local test helper'); }
    if (data && data.error) throw rpcError(data.error.code ?? -32000, data.error.message ?? 'RPC error');
    return data;
  };
  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (origFetch) {
    window.fetch = async (input, init) => {
      try {
        const url = typeof input === 'string' ? input : input && input.url ? input.url : String(input);
        if (/relayer\\.testnet\\.zama\\.org|zama\\.org/i.test(url)) {
          let bodyText = '';
          if (init && typeof init.body === 'string') bodyText = init.body;
          else if (input && typeof input === 'object' && typeof input.text === 'function' && init && init.body === undefined) {
            try { bodyText = await input.clone().text(); } catch { bodyText = ''; }
          }
          state.fetchLog.push({ url, method: (init && init.method) || 'GET', at: Date.now(), body: bodyText.slice(0, 30000) });
          if (state.fetchLog.length > 300) state.fetchLog.splice(0, state.fetchLog.length - 300);
        }
      } catch (e) { /* logging must never break fetch */ }
      return origFetch(input, init);
    };
  }
  const provider = {
    isTestWallet: true,
    isMetaMask: false,
    on(event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
      return provider;
    },
    removeListener(event, fn) {
      const list = listeners[event] || [];
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
      return provider;
    },
    async request({ method, params }) {
      const p = params || [];
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') {
        if (!state.account) throw rpcError(4100, 'No test wallet account selected');
        return [state.account];
      }
      if (method === 'eth_coinbase') return state.account || null;
      if (method === 'eth_chainId') return state.chainId;
      if (method === 'net_version') return '97';
      if (method === 'wallet_switchEthereumChain' || method === 'wallet_addEthereumChain' || method === 'wallet_requestPermissions') return null;
      if (method === 'eth_signTypedData_v4' || method === 'eth_signTypedData') {
        const account = String(p[0] || state.account || '').toLowerCase();
        const typedRaw = typeof p[1] === 'string' ? p[1] : JSON.stringify(p[1] || {});
        state.signCalls.push({ account, at: Date.now(), typedData: typedRaw.slice(0, 30000) });
        if (state.signCalls.length > 100) state.signCalls.splice(0, state.signCalls.length - 100);
        const out = await jsonPost(SIGNER + '/sign-typed-data', { account, typedData: typedRaw });
        return out.signature;
      }
      if (method === 'personal_sign') {
        const message = p[0];
        const account = String(p[1] || state.account || '').toLowerCase();
        state.signCalls.push({ account, at: Date.now(), typedData: 'personal_sign:' + String(message).slice(0, 200) });
        const out = await jsonPost(SIGNER + '/sign-typed-data', { account, typedData: JSON.parse(String(message)) });
        return out.signature;
      }
      if (method === 'eth_sendTransaction') {
        const tx = p[0] || {};
        const account = String(tx.from || state.account || '').toLowerCase();
        if (state.failNextSend) {
          const msg = state.failNextSend;
          state.failNextSend = null;
          throw rpcError(-32000, msg);
        }
        const out = await jsonPost(SIGNER + '/send-transaction', { account, tx });
        state.sendCalls.push({ account, to: tx.to, hash: out.hash, at: Date.now(), dataPrefix: String(tx.data || '').slice(0, 74), gasPrice: tx.gasPrice });
        if (state.sendCalls.length > 500) state.sendCalls.splice(0, state.sendCalls.length - 500);
        return out.hash;
      }
      state.rpcCalls.push({ method, at: Date.now() });
      const out = await jsonPost(RPC, { jsonrpc: '2.0', id: Math.floor(Math.random() * 1e9), method, params: p });
      return out ? out.result : undefined;
    },
  };
  window.__testWallet = {
    setAccount(addr) {
      state.account = addr ? addr.toLowerCase() : null;
      emit('accountsChanged', state.account ? [state.account] : []);
    },
    setChain(chainIdHex) {
      state.chainId = chainIdHex;
      emit('chainChanged', chainIdHex);
    },
    getAccount() { return state.account; },
    armSendFailure(message) { state.failNextSend = message || 'txpool is full'; },
    getSignCalls() { return state.signCalls.slice(); },
    getSendCalls() { return state.sendCalls.slice(); },
    getFetchLog() { return state.fetchLog.slice(); },
    getRpcCalls() { return state.rpcCalls.slice(); },
    clearCalls() { state.signCalls = []; state.sendCalls = []; state.fetchLog = []; state.rpcCalls = []; },
    state() { return { account: state.account, chainId: state.chainId, failNextSend: state.failNextSend }; },
  };
  window.ethereum = provider;
})();`;
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

export class BrowserSession {
  constructor({ edgePath = EDGE_PATH, debugPort, profileDir, width = 1280, height = 1400, edgeProcess, ws, events, send }) {
    this.edgePath = edgePath;
    this.debugPort = debugPort;
    this.profileDir = profileDir;
    this.edgeProcess = edgeProcess;
    this.ws = ws;
    this.events = events;
    this.send = send;
    this.seq = 0;
    this.pending = new Map();
  }

  static async launch({ providerSource, width = 1280, height = 1400 }) {
    const debugPort = await freePort();
    const profileDir = await mkdtemp(path.join(tmpdir(), 'blinddock-edge-'));
    const edgeProcess = spawn(
      EDGE_PATH,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-networking',
        '--remote-allow-origins=*',
        `--remote-debugging-port=${debugPort}`,
        `--user-data-dir=${profileDir}`,
        `--window-size=${width},${height}`,
        'about:blank',
      ],
      { stdio: 'ignore' },
    );
    let target = null;
    for (let i = 0; i < 80; i += 1) {
      try {
        const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
        const list = await res.json();
        target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (target) break;
      } catch {
        // Edge is still starting
      }
      await sleep(300);
    }
    if (!target) {
      edgeProcess.kill();
      throw new Error('Edge DevTools target did not appear');
    }
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error('Edge CDP websocket error')), { once: true });
    });
    const session = new BrowserSession({ debugPort, profileDir, edgeProcess, ws, events: [], send: null });
    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      } catch {
        return;
      }
      if (msg.id && session.pending.has(msg.id)) {
        const { resolve, reject } = session.pending.get(msg.id);
        session.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message}${msg.error.data ? `: ${msg.error.data}` : ''}`));
        else resolve(msg.result);
      } else if (msg.method) {
        session.events.push(msg);
        if (session.events.length > 4000) session.events.splice(0, session.events.length - 4000);
      }
    });
    session.send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++session.seq;
        session.pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    await session.send('Page.enable');
    await session.send('Runtime.enable');
    await session.send('Log.enable');
    await session.send('Network.enable');
    if (providerSource) {
      await session.send('Page.addScriptToEvaluateOnNewDocument', { source: providerSource });
    }
    return session;
  }

  async setViewport({ width, height, mobile = false, deviceScaleFactor = 1 }) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  }

  async clearViewport() {
    await this.send('Emulation.clearDeviceMetricsOverride');
  }

  async navigate(url, { waitMs = 800 } = {}) {
    await this.send('Page.navigate', { url });
    await sleep(waitMs);
  }

  async reload() {
    await this.send('Page.reload', { ignoreCache: true });
    await sleep(1500);
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const desc = result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? 'evaluate failed';
      throw new Error(`Page evaluate error: ${desc}`);
    }
    return result.result.value;
  }

  async waitFor(expression, { timeoutMs = 180_000, pollMs = 400, label = expression.slice(0, 80) } = {}) {
    const started = Date.now();
    let last;
    while (Date.now() - started < timeoutMs) {
      try {
        last = await this.evaluate(expression);
        if (last) return last;
      } catch (error) {
        last = error;
      }
      await sleep(pollMs);
    }
    throw new Error(`Timed out waiting for: ${label}. Last: ${last instanceof Error ? last.message : JSON.stringify(last)}`);
  }

  async waitForSelector(selector, { visible = true, timeoutMs = 120_000 } = {}) {
    const sel = JSON.stringify(selector);
    return this.waitFor(
      `(() => { const el = document.querySelector(${sel}); if (!el) return false; if (!${visible}) return true; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`,
      { timeoutMs, label: `selector ${selector}` },
    );
  }

  async waitForText(selector, substring, { timeoutMs = 180_000, caseInsensitive = true } = {}) {
    const sel = JSON.stringify(selector);
    const needle = JSON.stringify(caseInsensitive ? substring.toLowerCase() : substring);
    return this.waitFor(
      `(() => { const el = document.querySelector(${sel}); if (!el) return false; const t = (el.innerText || '').trim(); return ${caseInsensitive ? 't.toLowerCase()' : 't'}.includes(${needle}); })()`,
      { timeoutMs, label: `${selector} contains ${substring}` },
    );
  }

  async click(selector) {
    const sel = JSON.stringify(selector);
    return this.evaluate(`(() => {
      const el = document.querySelector(${sel});
      if (!el) throw new Error('Missing element for click: ' + ${sel});
      if (el.disabled) throw new Error('Element is disabled: ' + ${sel});
      el.click();
      return true;
    })()`);
  }

  async setInput(selector, value) {
    const sel = JSON.stringify(selector);
    const val = JSON.stringify(String(value));
    return this.evaluate(`(() => {
      const el = document.querySelector(${sel});
      if (!el) throw new Error('Missing input: ' + ${sel});
      el.value = ${val};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return el.value;
    })()`);
  }

  async getText(selector) {
    const sel = JSON.stringify(selector);
    return this.evaluate(`(() => { const el = document.querySelector(${sel}); return el ? (el.innerText || '').trim() : ''; })()`);
  }

  async getTxLog() {
    return this.evaluate(`Array.from(document.querySelectorAll('.tx-row')).map((el) => ({
      hash: el.getAttribute('data-tx-hash'),
      status: el.getAttribute('data-tx-status'),
      label: (el.querySelector('.tx-label')?.innerText || '').trim(),
    }))`);
  }

  async screenshot(filePath, { fullPage = true } = {}) {
    await mkdir(path.dirname(filePath), { recursive: true });
    const params = { format: 'png', fromSurface: true };
    if (fullPage) {
      const metrics = await this.send('Page.getLayoutMetrics');
      const size = metrics.cssContentSize || metrics.contentSize;
      const width = Math.max(320, Math.ceil(size.width));
      const height = Math.max(320, Math.min(16000, Math.ceil(size.height)));
      params.captureBeyondViewport = true;
      params.clip = { x: 0, y: 0, width, height, scale: 1 };
    }
    const shot = await this.send('Page.captureScreenshot', params);
    await writeFile(filePath, Buffer.from(shot.data, 'base64'));
    return filePath;
  }

  async jsExceptions() {
    return this.events
      .filter((e) => e.method === 'Runtime.exceptionThrown')
      .map((e) => {
        const d = e.params?.exceptionDetails;
        return d?.exception?.description ?? d?.text ?? 'unknown exception';
      });
  }

  async consoleErrors() {
    return this.events
      .filter((e) => {
        if (e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error') return true;
        if (e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error') return true;
        return false;
      })
      .map((e) => e.params?.entry?.text ?? (e.params?.args || []).map((a) => a.value ?? a.description).join(' '))
      .filter(Boolean);
  }

  async close() {
    try {
      if (this.ws.readyState === 1) this.ws.close();
    } catch {
      // ignore
    }
    try {
      this.edgeProcess.kill();
    } catch {
      // ignore
    }
    await sleep(500);
    try {
      await rm(this.profileDir, { recursive: true, force: true });
    } catch {
      // temp profile cleanup is best effort
    }
  }
}
