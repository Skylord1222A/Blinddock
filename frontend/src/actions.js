import {
  DOCK_ADDRESS,
  GAS_PRICE_WEI,
  KIND,
  MAX_QTY,
  MAX_UNIT_PRICE_BASE,
  SEND_MAX_ATTEMPTS,
  ZERO_HANDLE,
} from './config.js';
import { dockAbi, wrapperAbi } from './abi.js';
import { publicClient, requireConnectedWallet, walletState } from './wallet.js';
import {
  decryptPublicBool,
  decryptUint64Handles,
  isZeroHandle,
  readOnlySdkFor,
  sdkForSigner,
  syncClock,
} from './zama.js';
import { markTxConfirmed, markTxFailed, recordPending } from './ui.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

export async function readDock(functionName, args = []) {
  return publicClient.readContract({ address: DOCK_ADDRESS, abi: dockAbi, functionName, args });
}

export async function getChainTimestamp() {
  const block = await publicClient.getBlock({ blockTag: 'latest' });
  return Number(block.timestamp);
}

export async function readOrderCount() {
  return Number(await readDock('orderCount'));
}

export async function loadPublicOrder(orderIdInput) {
  const orderId = Number(orderIdInput);
  if (!Number.isInteger(orderId) || orderId <= 0) throw new Error('Enter a positive whole order ID.');
  const [count, parties, terms] = await Promise.all([
    readOrderCount(),
    readDock('getOrderParties', [BigInt(orderId)]),
    readDock('getOrderTerms', [BigInt(orderId)]),
  ]);
  const [buyer, supplier, clerk, auditor, driver] = parties;
  const [itemName, status, acceptDeadline, dispatchDeadline, countDeadline, disputeDeadline] = terms;
  const exists = orderId <= count && buyer.toLowerCase() !== ZERO_ADDRESS;
  return {
    orderId,
    exists,
    orderCount: count,
    buyer,
    supplier,
    clerk,
    auditor,
    driver,
    itemName,
    status: Number(status),
    acceptDeadline: Number(acceptDeadline),
    dispatchDeadline: Number(dispatchDeadline),
    countDeadline: Number(countDeadline),
    disputeDeadline: Number(disputeDeadline),
  };
}

export function partyRole(order, address) {
  if (!address) return null;
  const a = address.toLowerCase();
  if (order.buyer?.toLowerCase() === a) return 'buyer';
  if (order.supplier?.toLowerCase() === a) return 'supplier';
  if (order.clerk?.toLowerCase() === a) return 'clerk';
  if (order.driver && order.driver !== ZERO_ADDRESS && order.driver.toLowerCase() === a) return 'driver';
  if (order.auditor?.toLowerCase() === a) return 'auditor';
  return null;
}

export function roleMismatchMessage(expectedRole, order, address) {
  const actual = partyRole(order, address);
  const who = actual ? `the ${actual}` : 'not a named party on this order';
  return `Wrong wallet: connected ${address} is ${who}. This screen needs the ${expectedRole} wallet${
    order[expectedRole] && order[expectedRole] !== ZERO_ADDRESS ? ` (${order[expectedRole]})` : ''
  }.`;
}

export async function getHandle(orderId, kind) {
  const handle = await readDock('getOrderHandle', [BigInt(orderId), Number(kind)]);
  return handle;
}

export async function getSignerSdk() {
  const wallet = requireConnectedWallet();
  await syncClock(publicClient);
  return {
    wallet,
    sdk: sdkForSigner(publicClient, wallet.walletClient, wallet.address),
  };
}

export async function getReadOnlySdk() {
  await syncClock(publicClient);
  return readOnlySdkFor(publicClient);
}

export async function encryptInputs(values, onStatus) {
  const { wallet, sdk } = await getSignerSdk();
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      if (onStatus) {
        onStatus({
          phase: 'encrypting',
          attempt,
          detail: 'Encrypting locally with Zama FHE and building the input proof',
        });
      }
      const encrypted = await sdk.encrypt({
        values,
        contractAddress: DOCK_ADDRESS,
        userAddress: wallet.address,
      });
      if (!encrypted?.encryptedValues?.length || !encrypted?.inputProof) {
        throw new Error('Encryption returned no handles or input proof');
      }
      return encrypted;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await sleep(2500);
    }
  }
  throw lastError ?? new Error('Local encryption failed');
}

export async function decryptPublicFlag(handle, onRetry) {
  const sdk = await getReadOnlySdk();
  return decryptPublicBool(sdk, handle, onRetry);
}

export async function decryptOrderFields(orderId, fieldNames, { onRetry, sdk: providedSdk } = {}) {
  const { sdk } = providedSdk ? { sdk: providedSdk } : await getSignerSdk();
  const handles = {};
  for (const name of fieldNames) {
    handles[name] = await getHandle(orderId, KIND[name]);
  }
  const handlesToDecrypt = fieldNames.map((name) => handles[name]).filter((h) => !isZeroHandle(h));
  const values = await decryptUint64Handles(sdk, DOCK_ADDRESS, handlesToDecrypt, { onRetry });
  const out = {};
  for (const name of fieldNames) {
    const h = handles[name];
    out[name] = isZeroHandle(h) ? null : (values.get(h.toLowerCase()) ?? null);
  }
  return { handles, values: out };
}

export function isUserRejection(error) {
  const code = error?.code ?? error?.cause?.code;
  const msg = String(error?.shortMessage ?? error?.message ?? '');
  return code === 4001 || /user rejected|user denied|rejected the request/i.test(msg);
}

async function waitNextBlock(receipt) {
  for (let i = 0; i < 20; i += 1) {
    try {
      const bn = await publicClient.getBlockNumber();
      if (bn > receipt.blockNumber) break;
    } catch {
      // keep polling
    }
    await sleep(1500);
  }
  await sleep(1200);
}

export async function sendContractTx({ label, address, abi, functionName, args = [], onStatus }) {
  const { address: from, walletClient } = requireConnectedWallet();
  let hash = null;
  let lastError = null;
  for (let attempt = 1; attempt <= SEND_MAX_ATTEMPTS; attempt += 1) {
    try {
      if (onStatus) onStatus({ phase: 'sending', attempt, max: SEND_MAX_ATTEMPTS, label });
      hash = await walletClient.writeContract({
        address,
        abi,
        functionName,
        args,
        gasPrice: GAS_PRICE_WEI,
        account: from,
      });
      break;
    } catch (error) {
      lastError = error;
      if (isUserRejection(error))
        throw new Error('Wallet request was rejected. Approve it in your wallet to continue.');
      const raw = String(error?.shortMessage ?? error?.message ?? error);
      const delay = Math.min(20000, 3000 + attempt * 2000);
      if (onStatus) {
        onStatus({
          phase: 'retry',
          attempt,
          max: SEND_MAX_ATTEMPTS,
          delayMs: delay,
          detail: raw.slice(0, 160),
          label,
        });
      }
      if (attempt < SEND_MAX_ATTEMPTS) await sleep(delay);
    }
  }
  if (!hash) {
    throw new Error(
      `Transaction could not be submitted after ${SEND_MAX_ATTEMPTS} attempts (RPC may be congested): ${String(
        lastError?.shortMessage ?? lastError?.message ?? lastError,
      ).slice(0, 200)}`,
    );
  }
  const logId = recordPending(label, hash);
  if (onStatus) onStatus({ phase: 'pending', hash, label });
  let receipt;
  try {
    receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 300000 });
  } catch (error) {
    markTxFailed(logId);
    throw new Error(
      `Receipt timeout for ${label}; the transaction hash is ${hash}. Check the explorer before retrying.`,
    );
  }
  if (receipt.status !== 'success') {
    markTxFailed(logId);
    throw new Error(`${label} reverted onchain (tx ${hash}).`);
  }
  await waitNextBlock(receipt);
  markTxConfirmed(logId);
  if (onStatus) onStatus({ phase: 'confirmed', hash, label });
  return { hash, receipt };
}

export async function sendTx({ label, functionName, args = [], onStatus }) {
  return sendContractTx({ label, address: DOCK_ADDRESS, abi: dockAbi, functionName, args, onStatus });
}

export async function finalizeFundingFlow(orderId, onStatus) {
  const handle = await getHandle(orderId, KIND.fundingFlag);
  if (isZeroHandle(handle)) throw new Error('Funding flag is not available yet.');
  if (onStatus) onStatus(`Decrypting the public funding flag (gateway proof)…`);
  const dec = await decryptPublicFlag(handle, (attempt) => {
    if (onStatus) onStatus(`Public decryption retry ${attempt}/12…`);
  });
  if (dec.value === null) throw new Error('Funding flag is zero.');
  if (onStatus) onStatus(`Submitting finalizeFunding(${dec.value}) with the onchain gateway proof…`);
  await sendTx({
    label: `finalizeFunding(${dec.value})`,
    functionName: 'finalizeFunding',
    args: [BigInt(orderId), dec.value, dec.proof],
    onStatus,
  });
  return dec.value;
}

export async function canSettle(orderId, address) {
  try {
    await publicClient.simulateContract({
      address: DOCK_ADDRESS,
      abi: dockAbi,
      functionName: 'settle',
      args: [BigInt(orderId)],
      account: address,
    });
    return true;
  } catch (error) {
    const raw = String(error?.shortMessage ?? error?.message ?? '') + ' ' + String(error?.cause?.message ?? '');
    if (/counts missing/i.test(raw)) return false;
    if (/not counting/i.test(raw)) throw new Error('Order is not awaiting counts anymore. Reload the order.');
    throw error;
  }
}

export async function settleNow(orderId, onStatus) {
  await sendTx({ label: 'settle', functionName: 'settle', args: [BigInt(orderId)], onStatus });
}

export async function expireCountsNow(orderId, onStatus) {
  await sendTx({ label: 'expireCounts', functionName: 'expireCounts', args: [BigInt(orderId)], onStatus });
}

async function transfersDone(orderId, address) {
  try {
    await publicClient.simulateContract({
      address: DOCK_ADDRESS,
      abi: dockAbi,
      functionName: 'retrySettlementTransfers',
      args: [BigInt(orderId)],
      account: address,
    });
    return false;
  } catch (error) {
    const raw = String(error?.shortMessage ?? error?.message ?? '') + ' ' + String(error?.cause?.message ?? '');
    if (/transfers done/i.test(raw)) return true;
    if (/settlement not pending/i.test(raw))
      throw new Error('Order is not in SettlementPending anymore. Reload the order.');
    throw error;
  }
}

export async function settlementFlow(orderId, onStatus) {
  const { address } = requireConnectedWallet();
  const done = await transfersDone(orderId, address);
  if (!done) {
    if (onStatus)
      onStatus('Transfer completion not finalized. Running retrySettlementTransfers (idempotent, fixed targets)…');
    await sendTx({
      label: 'retrySettlementTransfers',
      functionName: 'retrySettlementTransfers',
      args: [BigInt(orderId)],
      onStatus,
    });
    if (onStatus) onStatus('Decrypting the public settlement completion flag (gateway proof)…');
    const completionHandle = await getHandle(orderId, KIND.settlementFlag);
    const completion = await decryptPublicFlag(completionHandle, (attempt) => {
      if (onStatus) onStatus(`Public decryption retry ${attempt}/12…`);
    });
    if (completion.value !== true) {
      throw new Error(
        'Settlement transfers are incomplete. Transfers stay pending and retryable; run this action again later.',
      );
    }
    await sendTx({
      label: 'finalizeSettlementTransfers',
      functionName: 'finalizeSettlementTransfers',
      args: [BigInt(orderId), true, completion.proof],
      onStatus,
    });
  }
  if (onStatus) onStatus('Decrypting the public held > 0 flag (gateway proof)…');
  const heldHandle = await getHandle(orderId, KIND.settlementFlag);
  const held = await decryptPublicFlag(heldHandle, (attempt) => {
    if (onStatus) onStatus(`Public decryption retry ${attempt}/12…`);
  });
  if (held.value === null) throw new Error('Held flag is not available.');
  await sendTx({
    label: `finalizeSettlement(held=${held.value})`,
    functionName: 'finalizeSettlement',
    args: [BigInt(orderId), held.value, held.proof],
    onStatus,
  });
  return { held: held.value };
}

export async function resolutionFlow(orderId, onStatus) {
  if (onStatus) onStatus('Decrypting the public resolution completion flag (gateway proof)…');
  let handle = await getHandle(orderId, KIND.settlementFlag);
  let completion = await decryptPublicFlag(handle, (attempt) => {
    if (onStatus) onStatus(`Public decryption retry ${attempt}/12…`);
  });
  if (completion.value !== true) {
    if (onStatus) onStatus('Resolution transfers not complete. Running retryResolution (fixed targets)…');
    await sendTx({ label: 'retryResolution', functionName: 'retryResolution', args: [BigInt(orderId)], onStatus });
    if (onStatus) onStatus('Re-checking the public resolution completion flag…');
    handle = await getHandle(orderId, KIND.settlementFlag);
    completion = await decryptPublicFlag(handle, (attempt) => {
      if (onStatus) onStatus(`Public decryption retry ${attempt}/12…`);
    });
  }
  if (completion.value !== true) {
    throw new Error('Resolution transfers are incomplete. Funds stay retryable; run this action again later.');
  }
  await sendTx({
    label: 'finalizeResolution',
    functionName: 'finalizeResolution',
    args: [BigInt(orderId), true, completion.proof],
    onStatus,
  });
  return { complete: true };
}

export function noteOrStatus(onStatus) {
  return (msg) => (typeof msg === 'string' ? onStatus({ phase: 'note', detail: msg }) : onStatus(msg));
}

export async function getCusdcMeta() {
  const [decimals, symbol, underlying] = await Promise.all([
    publicClient.readContract({ address: CUSDC_ADDRESS, abi: wrapperAbi, functionName: 'decimals' }).catch(() => 6),
    publicClient
      .readContract({ address: CUSDC_ADDRESS, abi: wrapperAbi, functionName: 'symbol' })
      .catch(() => 'cUSDCMock'),
    publicClient
      .readContract({ address: CUSDC_ADDRESS, abi: wrapperAbi, functionName: 'underlying' })
      .catch(() => null),
  ]);
  return { decimals: Number(decimals), symbol: String(symbol), underlying: underlying ? String(underlying) : null };
}
