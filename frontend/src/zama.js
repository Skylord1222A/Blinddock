import { ZamaSDK, createConfig as createGenericConfig, indexedDBStorage, memoryStorage } from '@zama-fhe/sdk';
import { createConfig as createViemConfig, ViemProvider } from '@zama-fhe/sdk/viem';
import { web } from '@zama-fhe/sdk/web';
import { bscTestnet as bscFhePreset } from '@zama-fhe/sdk/chains';
import { RPC_URL, SEPOLIA_RPC_URL } from './config.js';

export const fheChain = {
  ...bscFhePreset,
  network: RPC_URL,
  keyVerification: {
    ...bscFhePreset.keyVerification,
    chain: { ...bscFhePreset.keyVerification.chain, network: SEPOLIA_RPC_URL },
  },
};

const relayerConfig = () => web({ offloadEncrypt: false });

let clockState = null;
let clockPromise = null;

export function getClockState() {
  return clockState;
}

export async function syncClock(publicClient) {
  if (clockPromise) return clockPromise;
  clockPromise = (async () => {
    const localStartMs = Date.now();
    let relayerMs = null;
    let relayerStatus = null;
    let reference = 'local-only';
    try {
      const res = await fetch(`${fheChain.relayerUrl}/v2/keyurl`, { cache: 'no-store' });
      relayerStatus = res.status;
      const header = res.headers.get('date');
      const parsed = header ? Date.parse(header) : NaN;
      if (Number.isFinite(parsed)) relayerMs = parsed;
    } catch {
      relayerMs = null;
    }
    let referenceMs = relayerMs;
    if (referenceMs !== null) {
      reference = 'relayer-http-date';
    } else {
      try {
        const block = await publicClient.getBlock({ blockTag: 'latest' });
        referenceMs = Number(block.timestamp) * 1000;
        reference = 'chain-block-timestamp';
      } catch {
        referenceMs = null;
      }
    }
    let shiftedMs = 0;
    if (referenceMs !== null) {
      const drift = Date.now() - referenceMs;
      if (drift > 5000) {
        const realDateNow = Date.now.bind(Date);
        const offset = referenceMs - Date.now();
        Date.now = () => realDateNow() + offset;
        shiftedMs = offset;
      }
    }
    clockState = {
      relayerStatus,
      localStartMs,
      relayerMs,
      reference,
      shiftedMs,
      shifted: shiftedMs !== 0,
    };
    return clockState;
  })();
  return clockPromise;
}

const signerSdkCache = new Map();
let readOnlySdk = null;

export function sdkForSigner(publicClient, walletClient, address) {
  const key = address.toLowerCase();
  if (!signerSdkCache.has(key)) {
    const config = createViemConfig({
      chains: [fheChain],
      publicClient,
      walletClient,
      storage: indexedDBStorage,
      relayers: { [fheChain.id]: relayerConfig() },
    });
    signerSdkCache.set(key, new ZamaSDK(config));
  }
  return signerSdkCache.get(key);
}

export function clearSignerCache() {
  signerSdkCache.clear();
}

export function readOnlySdkFor(publicClient) {
  if (!readOnlySdk) {
    const config = createGenericConfig({
      chains: [fheChain],
      provider: new ViemProvider({ publicClient }),
      storage: memoryStorage,
      relayers: { [fheChain.id]: relayerConfig() },
    });
    readOnlySdk = new ZamaSDK(config);
  }
  return readOnlySdk;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isZeroHandle(handle) {
  return !handle || /^0x0+$/.test(String(handle).toLowerCase());
}

export function clearOf(record, handle) {
  if (!record) throw new Error('Missing decryption result');
  if (Object.prototype.hasOwnProperty.call(record, handle)) return record[handle];
  const key = Object.keys(record).find((k) => k.toLowerCase() === String(handle).toLowerCase());
  if (key === undefined) throw new Error('Missing clear value for encrypted handle');
  return record[key];
}

export function toBigIntClear(raw) {
  if (typeof raw === 'bigint') return raw;
  if (typeof raw === 'boolean') return raw ? 1n : 0n;
  if (typeof raw === 'number') return BigInt(raw);
  if (typeof raw === 'string') return BigInt(raw);
  if (raw && typeof raw === 'object' && 'value' in raw) return toBigIntClear(raw.value);
  throw new Error('Unsupported decrypted number type');
}

export function toBoolClear(raw) {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'bigint') {
    if (raw === 1n) return true;
    if (raw === 0n) return false;
  }
  if (typeof raw === 'number') {
    if (raw === 1) return true;
    if (raw === 0) return false;
  }
  if (typeof raw === 'string') {
    if (raw === 'true' || raw === '1') return true;
    if (raw === 'false' || raw === '0') return false;
    try {
      return toBoolClear(BigInt(raw));
    } catch {
      // fall through
    }
  }
  if (raw && typeof raw === 'object' && 'value' in raw) return toBoolClear(raw.value);
  throw new Error('Unsupported decrypted boolean type');
}

export async function decryptPublicBool(sdk, handle, onRetry) {
  if (isZeroHandle(handle)) return { value: null, proof: '0x', zeroHandle: true };
  let lastError;
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      const result = await sdk.decryption.decryptPublicValues([handle]);
      const raw = clearOf(result.clearValues, handle);
      return {
        value: toBoolClear(raw),
        proof: result.decryptionProof,
        abiEncoded: result.abiEncodedClearValues,
        attempts: attempt,
      };
    } catch (error) {
      lastError = error;
      if (onRetry) onRetry(attempt, error);
      await sleep(3000);
    }
  }
  throw lastError ?? new Error('Public decryption failed');
}

export async function decryptUint64Handles(sdk, contractAddress, handles, { attempts = 12, onRetry } = {}) {
  const unique = [...new Set(handles.filter((h) => !isZeroHandle(h)))];
  const values = new Map();
  if (unique.length === 0) return values;
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const record = await sdk.decryption.decryptValues(
        unique.map((handle) => ({ encryptedValue: handle, contractAddress })),
      );
      for (const handle of unique) {
        values.set(handle.toLowerCase(), toBigIntClear(clearOf(record, handle)));
      }
      return values;
    } catch (error) {
      lastError = error;
      if (onRetry) onRetry(attempt, error);
      await sleep(3000);
    }
  }
  throw lastError ?? new Error('Authorized decryption failed');
}
