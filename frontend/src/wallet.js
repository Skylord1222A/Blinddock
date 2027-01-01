import { createPublicClient, createWalletClient, custom, getAddress, http, isAddress } from 'viem';
import { bscTestnet } from 'viem/chains';
import { CHAIN_ID, RPC_URL } from './config.js';

export const publicClient = createPublicClient({
  chain: bscTestnet,
  transport: http(RPC_URL, { timeout: 180000, retryCount: 3 }),
});

export const walletState = {
  providerAvailable: false,
  connected: false,
  address: null,
  chainIdHex: null,
  walletClient: null,
  error: null,
  connecting: false,
};

const listeners = new Set();
let providerBound = false;

export function onWalletChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) {
    try {
      fn({ ...walletState });
    } catch {
      // listener errors must not break wallet state updates
    }
  }
}

export function shortAddr(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function getProvider() {
  return typeof window !== 'undefined' && window.ethereum ? window.ethereum : null;
}

function bindProviderEvents(provider) {
  if (providerBound || !provider?.on) return;
  providerBound = true;
  provider.on('accountsChanged', (accounts) => {
    const next = Array.isArray(accounts) ? accounts[0] : null;
    if (!next) {
      walletState.connected = false;
      walletState.address = null;
      walletState.walletClient = null;
      walletState.error = null;
      emit();
      return;
    }
    setAccount(provider, next).catch((error) => {
      walletState.error = humanWalletError(error);
      emit();
    });
  });
  provider.on('chainChanged', (chainIdHex) => {
    walletState.chainIdHex = normalizeChainHex(chainIdHex);
    walletState.walletClient = walletState.connected ? buildWalletClient(provider, walletState.address) : null;
    emit();
  });
}

function normalizeChainHex(value) {
  if (typeof value === 'string') return value.toLowerCase();
  if (typeof value === 'number') return `0x${value.toString(16)}`;
  return null;
}

function buildWalletClient(provider, address) {
  return createWalletClient({
    account: getAddress(address),
    chain: bscTestnet,
    transport: custom(provider),
  });
}

async function setAccount(provider, address) {
  if (!isAddress(address)) throw new Error('Wallet returned an invalid address');
  const chainIdHex = normalizeChainHex(await provider.request({ method: 'eth_chainId' }));
  walletState.connected = true;
  walletState.address = getAddress(address);
  walletState.chainIdHex = chainIdHex;
  walletState.walletClient = buildWalletClient(provider, address);
  walletState.error = chainIdHex === '0x61' ? null : 'Wrong network: switch to BSC testnet (chain 97).';
  emit();
}

export async function connectWallet() {
  const provider = getProvider();
  if (!provider) {
    walletState.providerAvailable = false;
    walletState.error = 'No browser wallet found. Install MetaMask (or any EIP-1193 wallet) for role actions.';
    emit();
    return;
  }
  walletState.providerAvailable = true;
  walletState.connecting = true;
  walletState.error = null;
  emit();
  try {
    bindProviderEvents(provider);
    const accounts = await provider.request({ method: 'eth_requestAccounts' });
    if (!Array.isArray(accounts) || accounts.length === 0) {
      throw new Error('Wallet did not return an account');
    }
    await setAccount(provider, accounts[0]);
  } catch (error) {
    walletState.error = humanWalletError(error);
  } finally {
    walletState.connecting = false;
    emit();
  }
}

export function disconnectLocal() {
  walletState.connected = false;
  walletState.address = null;
  walletState.walletClient = null;
  walletState.error = null;
  emit();
}

export async function switchToBscTestnet() {
  const provider = getProvider();
  if (!provider) {
    walletState.error = 'No browser wallet found.';
    emit();
    return;
  }
  walletState.error = null;
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0x61' }],
    });
    walletState.chainIdHex = '0x61';
    if (walletState.connected) {
      walletState.walletClient = buildWalletClient(provider, walletState.address);
    }
    emit();
  } catch (error) {
    const code = error?.code ?? error?.cause?.code;
    if (code === 4902) {
      try {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: '0x61',
              chainName: 'BNB Smart Chain Testnet',
              nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: ['https://testnet.bscscan.com'],
            },
          ],
        });
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x61' }],
        });
        walletState.chainIdHex = '0x61';
      } catch (addError) {
        walletState.error = humanWalletError(addError);
      }
    } else {
      walletState.error = humanWalletError(error);
    }
    emit();
  }
}

export function requireConnectedWallet() {
  if (!walletState.connected || !walletState.address || !walletState.walletClient) {
    throw new Error('Connect your wallet first. Role actions need a connected wallet signature.');
  }
  if (walletState.chainIdHex !== '0x61') {
    throw new Error('Wrong network: switch to BSC testnet (chain 97) before signing.');
  }
  return {
    address: walletState.address,
    walletClient: walletState.walletClient,
    chainId: CHAIN_ID,
  };
}

export function humanWalletError(error) {
  const code = error?.code ?? error?.cause?.code;
  const msg = String(error?.shortMessage ?? error?.message ?? error ?? '');
  if (code === 4001 || /user rejected|user denied|rejected the request/i.test(msg)) {
    return 'Wallet request was rejected. Approve it in your wallet to continue.';
  }
  if (/no browser wallet/i.test(msg)) return msg;
  return msg.slice(0, 260) || 'Wallet connection failed.';
}
