import 'dotenv/config';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import {
  concatHex,
  createPublicClient,
  createWalletClient,
  decodeEventLog,
  http,
  isHex,
  keccak256,
  parseAbi,
  size,
  stringToHex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { bscTestnet as bscTestnetViem } from 'viem/chains';
import { MemoryStorage, ZamaSDK } from '@zama-fhe/sdk';
import { createConfig } from '@zama-fhe/sdk/viem';
import { node } from '@zama-fhe/sdk/node';
import { bscTestnet as bscTestnetFhe } from '@zama-fhe/sdk/chains';
import { getHCU } from '@fhevm/hardhat-plugin-v3';

const require = createRequire(import.meta.url);
const executorAbi = require('@fhevm/host-contracts-cleartext/abi/CleartextFHEVMExecutor.json');
const dockArtifact = JSON.parse(
  fs.readFileSync(new URL('../artifacts/contracts/BlindDock.sol/BlindDock.json', import.meta.url), 'utf8'),
);
const DOCK_ABI = dockArtifact.abi;

const EXECUTOR_ADDRESS = '0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08';
const RPC_URL = process.env.BSC_TESTNET_RPC_URL ?? 'https://data-seed-prebsc-1-s1.bnbchain.org:8545';
const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL ?? 'https://sepolia.drpc.org';
const CUSDC = process.env.CUSDC_ADDRESS ?? '0xbD875FBC6048461f703691793049Da082CeF9e78';
const USDC = process.env.USDC_ADDRESS ?? '0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC';
const MAX_UINT48 = 281_474_976_710_655n;
const ZERO_HANDLE = `0x${'0'.repeat(64)}`;
const EVIDENCE_PATH = 'docs/phase2-live-result.json';
const ROUND_PREFUND = 100_000_000_000n; // 100,000 cUSDC at 6 decimals, round amount, not an order value.
const GAS_PRICE_WEI = BigInt(process.env.PHASE2_GAS_PRICE_WEI ?? '50000000');
const SEND_MAX_ATTEMPTS = Number(process.env.PHASE2_SEND_ATTEMPTS ?? '25');
const PHASE2_LIMIT = process.env.PHASE2_LIMIT ? Number(process.env.PHASE2_LIMIT) : null;
const PHASE2_FRESH = process.env.PHASE2_FRESH === '1';

const erc20Abi = parseAbi([
  'function mint(address to, uint256 amount)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
]);
const wrapperAbi = parseAbi([
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function rate() view returns (uint256)',
  'function underlying() view returns (address)',
  'function wrap(address to, uint256 amount) returns (bytes32)',
  'function confidentialBalanceOf(address account) view returns (bytes32)',
  'function setOperator(address operator, uint48 until)',
  'function isOperator(address owner, address operator) view returns (bool)',
]);

const STATUS = {
  0: 'None',
  1: 'FundingPending',
  2: 'FailedFunding',
  3: 'AwaitingAcceptance',
  4: 'AwaitingDispatch',
  5: 'CountsPending',
  6: 'SettlementPending',
  7: 'Settled',
  8: 'Disputed',
  9: 'Resolved',
  10: 'Cancelled',
  11: 'ResolutionPending',
};

const PRICE = 10_000_000; // 10 cUSDC in 6-decimal base units
const OFFSETS = {
  NORMAL: { accept: 7200, dispatch: 9000, count: 10800, dispute: 12600 },
  CANCEL_UNACCEPTED: { accept: 240, dispatch: 300, count: 360, dispute: 420 },
  REFUND_UNDISPATCHED: { accept: 300, dispatch: 420, count: 480, dispute: 540 },
  COUNT_EXPIRY: { accept: 300, dispatch: 420, count: 600, dispute: 900 },
  TIMEOUT: { accept: 300, dispatch: 420, count: 600, dispute: 900 },
};

function normal(id, name, ordered, billed, clerk, driver, extra = {}) {
  return {
    id,
    name,
    itemName: extra.itemName ?? `Goods lot ${id}`,
    ordered,
    billed,
    clerkCount: clerk,
    driverCount: driver,
    price: extra.price ?? PRICE,
    mode: 'NORMAL',
    resolution: null,
    ...extra,
  };
}

const SCENARIOS = [
  normal(1, 'exact_100', 100, 100, 100, 100),
  normal(2, 'short_92_92', 100, 100, 92, 92),
  normal(3, 'over_counts_105_105', 100, 100, 105, 105),
  normal(4, 'overbilled_120', 100, 120, 100, 100),
  normal(5, 'duplicate_clerk_97', 100, 100, 97, 97, { roleOverrides: { clerk: 'outsider' }, guards: 'duplicate' }),
  normal(6, 'wrong_wallet_clerk_98', 100, 100, 98, 98, { roleOverrides: { driver: 'outsider' }, guards: 'wrong_wallet' }),
  normal(7, 'disagree_92_95_held30', 100, 100, 92, 95, { resolution: 'supplier_accept' }),
  {
    id: 8,
    name: 'underfunded_poor_buyer',
    itemName: 'Unfunded lot',
    ordered: 10,
    billed: null,
    clerkCount: null,
    driverCount: null,
    price: 20_000_000,
    mode: 'NORMAL',
    resolution: null,
    underfunded: true,
  },
  {
    id: 9,
    name: 'accepted_no_dispatch_refund',
    itemName: 'Undispatched lot',
    ordered: 100,
    billed: null,
    clerkCount: null,
    driverCount: null,
    price: PRICE,
    mode: 'REFUND_UNDISPATCHED',
    resolution: null,
  },
  {
    id: 10,
    name: 'expired_unaccepted_refund',
    itemName: 'Unaccepted lot',
    ordered: 100,
    billed: null,
    clerkCount: null,
    driverCount: null,
    price: PRICE,
    mode: 'CANCEL_UNACCEPTED',
    resolution: null,
  },
  {
    id: 11,
    name: 'driver_missing_clerk92_award92',
    itemName: 'Demo bags',
    ordered: 100,
    billed: 100,
    clerkCount: 92,
    driverCount: null,
    price: PRICE,
    mode: 'COUNT_EXPIRY',
    resolution: 'auditor_award',
    awardQty: 92,
  },
  {
    id: 12,
    name: 'missing_both_billed80_award50',
    itemName: 'Short shipment',
    ordered: 100,
    billed: 80,
    clerkCount: null,
    driverCount: null,
    price: PRICE,
    mode: 'COUNT_EXPIRY',
    resolution: 'auditor_award',
    awardQty: 50,
  },
  {
    id: 13,
    name: 'auditor_timeout_odd_1_3',
    itemName: 'Odd unit lot',
    ordered: 1,
    billed: 1,
    clerkCount: 1,
    driverCount: 0,
    price: 3,
    mode: 'TIMEOUT',
    resolution: 'auditor_timeout',
  },
  normal(14, 'zero_value_transfer_0_0', 100, 100, 0, 0),
  normal(15, 'short_80_80', 100, 100, 80, 80),
  normal(16, 'over_counts_110_110', 100, 100, 110, 110),
  normal(17, 'overbilled_150_counts_100', 100, 150, 100, 100),
  normal(18, 'overbilled_80_counts_90', 100, 80, 90, 90),
  normal(19, 'exact_50', 50, 50, 50, 50),
  normal(20, 'short_50_48', 50, 50, 48, 48),
  normal(21, 'exact_120', 120, 120, 120, 120),
  normal(22, 'short_88_88', 100, 100, 88, 88),
  normal(23, 'over_counts_101_101', 100, 100, 101, 101),
  normal(24, 'overbilled_101_counts_99', 100, 101, 99, 99),
  normal(25, 'exact_75', 75, 75, 75, 75),
  normal(26, 'short_70_68', 70, 70, 68, 68),
  normal(27, 'over_counts_200_200', 200, 200, 200, 200),
  normal(28, 'overbilled_130_counts_100', 100, 130, 100, 100),
  normal(29, 'exact_10', 10, 10, 10, 10),
  normal(30, 'short_10_9', 10, 10, 9, 9),
  normal(31, 'exact_100_rice', 100, 100, 100, 100, { itemName: 'Rice bags' }),
  normal(32, 'short_100_92', 100, 100, 92, 92, { itemName: 'Bagged cement' }),
  normal(33, 'overbilled_120_counts_95', 100, 120, 95, 95),
  normal(34, 'overbilled_110_counts_92', 100, 110, 92, 92),
  normal(35, 'exact_60', 60, 60, 60, 60),
  normal(36, 'short_60_57', 60, 60, 57, 57),
  normal(37, 'over_counts_80_80_ordered70', 70, 70, 80, 80),
  normal(38, 'exact_40', 40, 40, 40, 40),
  normal(39, 'short_40_36', 40, 40, 36, 36),
  normal(40, 'exact_90', 90, 90, 90, 90),
];

const FHE_TYPE_NAME = {
  0: 'Bool',
  2: 'Uint8',
  3: 'Uint16',
  4: 'Uint32',
  5: 'Uint64',
  6: 'Uint128',
  7: 'Uint160',
  8: 'Uint256',
};
const BINARY_EVENTS = new Set([
  'FheAdd',
  'FheSub',
  'FheMul',
  'FheBitAnd',
  'FheBitOr',
  'FheBitXor',
  'FheShl',
  'FheShr',
  'FheRotl',
  'FheRotr',
  'FheMax',
  'FheMin',
  'FheEq',
  'FheNe',
  'FheGe',
  'FheGt',
  'FheLe',
  'FheLt',
]);
const COMPARISON_EVENTS = new Set(['FheEq', 'FheNe', 'FheGe', 'FheGt', 'FheLe', 'FheLt']);
const UNARY_EVENTS = new Set(['FheNot', 'FheNeg']);
const KNOWN_EVENTS = new Set([
  ...BINARY_EVENTS,
  ...UNARY_EVENTS,
  'TrivialEncrypt',
  'Cast',
  'FheDiv',
  'FheRem',
  'FheIfThenElse',
  'FheMulDiv',
  'FheRand',
  'FheRandBounded',
  'FheSum',
  'FheIsIn',
  'VerifyInput',
]);

function typeOfHandle(handle) {
  if (!isHex(handle) || size(handle) !== 32) throw new Error(`Invalid handle ${handle}`);
  const byte = Number.parseInt(handle.slice(62, 64), 16);
  const name = FHE_TYPE_NAME[byte];
  if (name === undefined) throw new Error(`Unsupported FHE type byte ${byte} in handle ${handle}`);
  return name;
}

function typeOfByte(byte) {
  const name = FHE_TYPE_NAME[Number(byte)];
  if (name === undefined) throw new Error(`Unsupported FHE type byte ${byte}`);
  return name;
}

function priceEvent(eventName, args) {
  const result = args.result;
  const isScalar = args.scalarByte === '0x01';
  if (eventName === 'TrivialEncrypt') {
    return { hcu: getHCU(eventName, typeOfByte(args.toType)), result, inputs: [] };
  }
  if (eventName === 'Cast') {
    return { hcu: getHCU(eventName, typeOfHandle(args.ct)), result, inputs: [args.ct] };
  }
  if (UNARY_EVENTS.has(eventName)) {
    return { hcu: getHCU(eventName, typeOfHandle(args.ct)), result, inputs: [args.ct] };
  }
  if (BINARY_EVENTS.has(eventName)) {
    const pricedOnLhs = COMPARISON_EVENTS.has(eventName);
    const hcu = getHCU(eventName, typeOfHandle(pricedOnLhs ? args.lhs : result), { scalar: isScalar });
    return { hcu, result, inputs: isScalar ? [args.lhs] : [args.lhs, args.rhs] };
  }
  if (eventName === 'FheIfThenElse') {
    return { hcu: getHCU(eventName, typeOfHandle(result)), result, inputs: [args.control, args.ifTrue, args.ifFalse] };
  }
  if (eventName === 'FheMulDiv') {
    const factor2IsScalar = args.scalarByte === '0x03';
    const hcu = getHCU(eventName, typeOfHandle(result), { scalar: factor2IsScalar });
    return { hcu, result, inputs: factor2IsScalar ? [args.factor1] : [args.factor1, args.factor2] };
  }
  if (eventName === 'FheRand' || eventName === 'FheRandBounded') {
    return { hcu: getHCU(eventName, typeOfHandle(result)), result, inputs: [] };
  }
  if (eventName === 'FheIsIn') {
    return {
      hcu: getHCU(eventName, typeOfHandle(args.value), { n: args.values.length }),
      result,
      inputs: [args.value, ...args.values],
    };
  }
  if (eventName === 'FheSum') {
    return {
      hcu: getHCU(eventName, typeOfHandle(result), { n: args.values.length }),
      result,
      inputs: args.values,
    };
  }
  if (eventName === 'FheDiv' || eventName === 'FheRem') {
    if (!isScalar) throw new Error(`Non-scalar ${eventName} is not priced by this script`);
    return { hcu: getHCU(eventName, typeOfHandle(result), { scalar: true }), result, inputs: [args.lhs] };
  }
  if (eventName === 'VerifyInput') {
    return { hcu: 0, result, inputs: [] };
  }
  throw new Error(`Unhandled executor event ${eventName}`);
}

function computeReceiptHCU(receipt) {
  const depthByHandle = {};
  const depth = (handle) => depthByHandle[handle] ?? 0;
  const events = [];
  let globalHCU = 0;
  let undecodedExecutorLogs = 0;
  let executorLogCount = 0;
  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== EXECUTOR_ADDRESS.toLowerCase()) continue;
    executorLogCount += 1;
    let decoded;
    try {
      decoded = decodeEventLog({ abi: executorAbi, data: log.data, topics: log.topics });
    } catch {
      undecodedExecutorLogs += 1;
      continue;
    }
    const { eventName, args } = decoded;
    if (!KNOWN_EVENTS.has(eventName)) {
      undecodedExecutorLogs += 1;
      continue;
    }
    const priced = priceEvent(eventName, args);
    globalHCU += priced.hcu;
    depthByHandle[priced.result] = priced.hcu + Math.max(0, ...priced.inputs.map(depth));
    events.push({
      eventName,
      hcu: priced.hcu,
      result: priced.result,
      inputs: priced.inputs,
      logIndex: Number(log.logIndex),
    });
  }
  return {
    executorLogCount,
    undecodedExecutorLogs,
    globalHCU,
    maxHCUDepth: Math.max(0, ...Object.values(depthByHandle)),
    events,
  };
}

function jsonSafe(value) {
  return JSON.parse(
    JSON.stringify(value, (_, v) => {
      if (typeof v === 'bigint') return v.toString();
      return v;
    }),
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clearOf(record, handle) {
  if (Object.prototype.hasOwnProperty.call(record, handle)) return record[handle];
  const key = Object.keys(record).find((k) => k.toLowerCase() === handle.toLowerCase());
  if (key === undefined) {
    throw new Error(`Missing clear value for handle ${handle}; keys=${Object.keys(record).join(',')}`);
  }
  return record[key];
}

function toBigIntClear(raw) {
  if (typeof raw === 'bigint') return raw;
  if (typeof raw === 'boolean') return raw ? 1n : 0n;
  if (typeof raw === 'number') return BigInt(raw);
  if (typeof raw === 'string') return BigInt(raw);
  if (raw && typeof raw === 'object' && 'value' in raw) return toBigIntClear(raw.value);
  throw new Error(`Unsupported clear value ${String(raw)}`);
}

function toBoolClear(raw) {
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
  throw new Error(`Unsupported bool clear value ${String(raw)}`);
}

function field(result, index, name) {
  if (result === null || result === undefined) return undefined;
  if (typeof result === 'object' && name in result) return result[name];
  return result[index];
}

function median(values) {
  const sorted = [...values].map(Number).filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function mean(values) {
  const nums = values.map(Number).filter((v) => Number.isFinite(v));
  if (nums.length === 0) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

function sum(values) {
  return values.map(Number).filter((v) => Number.isFinite(v)).reduce((a, b) => a + b, 0);
}

function gitEvidence() {
  try {
    const commit = execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const trackedDirty =
      execSync('git status --porcelain --untracked-files=no', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
        .length > 0;
    return { commit, trackedDirty };
  } catch {
    return null;
  }
}

async function alignSdkClock(evidence, fallbackBlockTimestampSec) {
  const localMs = Date.now();
  const safetyMarginMs = 60_000;
  let relayerDateHeader = null;
  let relayerMs = null;
  let relayerStatus = null;
  try {
    const response = await fetch(`${bscTestnetFhe.relayerUrl}/v2/keyurl`, {
      method: 'GET',
      signal: AbortSignal.timeout(30_000),
    });
    relayerStatus = response.status;
    relayerDateHeader = response.headers.get('date');
    await response.text().catch(() => {});
    const parsed = relayerDateHeader ? Date.parse(relayerDateHeader) : NaN;
    if (Number.isFinite(parsed)) relayerMs = parsed;
  } catch (error) {
    evidence.clockSync = { error: String(error?.message ?? error).slice(0, 300) };
  }
  const chainMs = fallbackBlockTimestampSec !== null ? Number(fallbackBlockTimestampSec) * 1000 : null;
  const referenceMs = relayerMs ?? chainMs;
  let appliedOffsetMs = 0;
  if (referenceMs !== null && localMs > referenceMs) {
    appliedOffsetMs = referenceMs - localMs - safetyMarginMs;
    const realDateNow = Date.now.bind(Date);
    Date.now = () => realDateNow() + appliedOffsetMs;
  }
  evidence.clockSync = {
    ...(evidence.clockSync ?? {}),
    relayerStatus,
    relayerDateHeader,
    relayerMs,
    chainBlockTimestampMs: chainMs,
    localMs,
    localMinusRelayerMs: relayerMs !== null ? localMs - relayerMs : null,
    localMinusChainMs: chainMs !== null ? localMs - chainMs : null,
    safetyMarginMs,
    appliedOffsetMs,
    reference: relayerMs !== null ? 'relayer-http-date' : chainMs !== null ? 'chain-block-timestamp' : 'local-only',
    note: 'Date.now shifted backward only when local clock leads reference clock',
  };
  console.log('clock sync', JSON.stringify(evidence.clockSync));
  return evidence.clockSync;
}

function computeExpected(s) {
  const ordered = BigInt(s.ordered);
  const price = BigInt(s.price);
  const escrow = ordered * price;

  if (s.underfunded) {
    return {
      funded: false,
      statusFinal: 'FailedFunding',
      ordered,
      price,
      escrow: 0n,
      billed: 0n,
      billable: 0n,
      accepted: 0n,
      heldQty: 0n,
      heldAmount: 0n,
      paidOut: 0n,
      refundedOut: 0n,
      awardedQty: 0n,
      resolutionToSupplier: 0n,
      resolutionToBuyer: 0n,
      resolutionType: 0,
      supplierDelta: 0n,
      buyerDelta: 0n,
    };
  }

  if (s.mode === 'CANCEL_UNACCEPTED' || s.mode === 'REFUND_UNDISPATCHED') {
    return {
      funded: true,
      statusFinal: 'Cancelled',
      ordered,
      price,
      escrow,
      billed: 0n,
      billable: 0n,
      accepted: 0n,
      heldQty: 0n,
      heldAmount: 0n,
      paidOut: 0n,
      refundedOut: escrow,
      awardedQty: 0n,
      resolutionToSupplier: 0n,
      resolutionToBuyer: 0n,
      resolutionType: 0,
      supplierDelta: 0n,
      buyerDelta: 0n,
    };
  }

  let billable;
  let accepted;
  let heldQty;
  let heldAmount;
  let paidOut;
  let refundedOut;
  let statusFinal;
  let resolutionType = 0;
  let awardedQty = 0n;
  let resolutionToSupplier = 0n;
  let resolutionToBuyer = 0n;

  if (s.mode === 'COUNT_EXPIRY') {
    billable = s.billed < s.ordered ? BigInt(s.billed) : ordered;
    accepted = 0n;
    heldQty = billable;
    heldAmount = heldQty * price;
    paidOut = 0n;
    refundedOut = escrow - heldAmount;
  } else {
    billable = s.billed < s.ordered ? BigInt(s.billed) : ordered;
    const clerk = BigInt(s.clerkCount);
    const driver = BigInt(s.driverCount);
    const lowest = clerk < driver ? clerk : driver;
    const highest = clerk > driver ? clerk : driver;
    accepted = billable < lowest ? billable : lowest;
    const upper = billable < highest ? billable : highest;
    heldQty = upper - accepted;
    heldAmount = heldQty * price;
    paidOut = accepted * price;
    refundedOut = escrow - paidOut - heldAmount;
  }

  if (heldAmount === 0n) {
    statusFinal = 'Settled';
  } else {
    statusFinal = 'Resolved';
    if (s.resolution === 'supplier_accept') {
      resolutionType = 1;
      awardedQty = 0n;
      resolutionToSupplier = 0n;
      resolutionToBuyer = heldAmount;
    } else if (s.resolution === 'auditor_award') {
      resolutionType = 2;
      const award = BigInt(s.awardQty);
      awardedQty = award < heldQty ? award : heldQty;
      resolutionToSupplier = awardedQty * price;
      resolutionToBuyer = heldAmount - resolutionToSupplier;
    } else if (s.resolution === 'auditor_timeout') {
      resolutionType = 3;
      awardedQty = 0n;
      resolutionToSupplier = heldAmount / 2n;
      resolutionToBuyer = heldAmount - resolutionToSupplier;
    } else {
      throw new Error(`Scenario ${s.id} ${s.name} is held but has no resolution`);
    }
  }

  const supplierDelta = paidOut + resolutionToSupplier;
  return {
    funded: true,
    statusFinal,
    ordered,
    price,
    escrow,
    billed: BigInt(s.billed),
    billable,
    accepted,
    heldQty,
    heldAmount,
    paidOut,
    refundedOut,
    awardedQty,
    resolutionToSupplier,
    resolutionToBuyer,
    resolutionType,
    supplierDelta,
    buyerDelta: -supplierDelta,
  };
}

function entryToPublic(entry) {
  return {
    scenarioId: entry.scenarioId,
    name: entry.name,
    itemName: entry.itemName,
    orderId: entry.orderId,
    status: entry.status,
    roles: entry.roles,
    deadlines: entry.deadlines,
    expected: entry.expected,
    statusFinal: entry.statusFinal,
    flowDurationMs: entry.flowDurationMs,
    settlementFinalizationMs: entry.settlementFinalizationMs,
    resolutionMs: entry.resolutionMs,
    steps: entry.steps ?? {},
    guards: entry.guards ?? [],
    decrypted: entry.decrypted ?? null,
    balances: entry.balances ?? null,
    invariants: entry.invariants ?? null,
  };
}

async function main() {
  const startedAt = new Date().toISOString();
  let evidence = null;
  if (!PHASE2_FRESH && fs.existsSync(EVIDENCE_PATH)) {
    try {
      evidence = JSON.parse(fs.readFileSync(EVIDENCE_PATH, 'utf8'));
    } catch {
      evidence = null;
    }
  }
  if (evidence === null) {
    evidence = {
      phase: 'Phase 2 live deployment and deliveries',
      mode: 'live bscTestnet (chain 97) with real Zama FHE host contracts and live cUSDCMock',
      startedAt,
      updatedAt: startedAt,
      inputs: {
        scenarios: SCENARIOS.map((s) => ({
          id: s.id,
          name: s.name,
          ordered: String(s.ordered),
          billed: s.billed === null ? null : String(s.billed),
          clerkCount: s.clerkCount === null ? null : String(s.clerkCount),
          driverCount: s.driverCount === null ? null : String(s.driverCount),
          price: String(s.price),
          mode: s.mode,
          resolution: s.resolution,
          awardQty: s.awardQty === undefined ? null : String(s.awardQty),
          underfunded: !!s.underfunded,
          roleOverrides: s.roleOverrides ?? null,
          guards: s.guards ?? null,
        })),
        roundPreFundingBaseUnits: ROUND_PREFUND.toString(),
      },
      git: gitEvidence(),
      failures: [],
      orders: [],
      unauthorizedAttempts: [],
      authorizedRoleReads: [],
    };
  }
  evidence.updatedAt = new Date().toISOString();
  evidence.git = gitEvidence();

  const writeEvidence = () => {
    evidence.updatedAt = new Date().toISOString();
    fs.mkdirSync('docs', { recursive: true });
    fs.writeFileSync(EVIDENCE_PATH, JSON.stringify(jsonSafe(evidence), null, 2));
  };

  if (Array.isArray(evidence.failures) && evidence.failures.length > 0) {
    evidence.previousFailures = [...(evidence.previousFailures ?? []), ...evidence.failures];
    evidence.failures = [];
    if (evidence.result !== 'PASS') evidence.result = 'IN_PROGRESS';
    writeEvidence();
  }

  let buyerSdk;
  let supplierSdk;
  let auditorSdk;
  let outsiderSdk;
  let clerkSdk;
  let driverSdk;
  let poorBuyerSdk;
  const allSdks = [];
  const cleanup = () => {
    for (const sdk of allSdks) {
      try {
        sdk?.terminate();
      } catch {
        // ignore cleanup errors
      }
    }
  };

  try {
    for (const key of ['BUYER_PRIVATE_KEY', 'SUPPLIER_PRIVATE_KEY', 'AUDITOR_PRIVATE_KEY', 'OUTSIDER_PRIVATE_KEY']) {
      if (!process.env[key] || !/^0x[0-9a-fA-F]{64}$/.test(process.env[key])) {
        throw new Error(`Missing or malformed ${key} in .env`);
      }
    }

    const buyerAccount = privateKeyToAccount(process.env.BUYER_PRIVATE_KEY);
    const supplierAccount = privateKeyToAccount(process.env.SUPPLIER_PRIVATE_KEY);
    const auditorAccount = privateKeyToAccount(process.env.AUDITOR_PRIVATE_KEY);
    const outsiderAccount = privateKeyToAccount(process.env.OUTSIDER_PRIVATE_KEY);
    const deriveAccount = (label) =>
      privateKeyToAccount(
        keccak256(concatHex([process.env.BUYER_PRIVATE_KEY, stringToHex(`blinddock-phase2:${label}`)])),
      );
    const clerkAccount = deriveAccount('clerk');
    const driverAccount = deriveAccount('driver');
    const poorBuyerAccount = deriveAccount('poor-buyer');

    const accounts = {
      buyer: buyerAccount,
      supplier: supplierAccount,
      clerk: clerkAccount,
      driver: driverAccount,
      auditor: auditorAccount,
      outsider: outsiderAccount,
      poorBuyer: poorBuyerAccount,
    };
    const roleAddresses = Object.fromEntries(Object.entries(accounts).map(([k, a]) => [k, a.address]));
    if (new Set(Object.values(roleAddresses).map((a) => a.toLowerCase())).size !== 7) {
      throw new Error('Derived role addresses are not distinct');
    }
    evidence.roles = roleAddresses;

    const transport = http(RPC_URL, { timeout: 180_000, retryCount: 3 });
    const publicClient = createPublicClient({ chain: bscTestnetViem, transport });

    const chainId = await publicClient.getChainId();
    const latestBlockNumber = await publicClient.getBlockNumber();
    const latestBlock = await publicClient.getBlock({ blockNumber: latestBlockNumber });
    const buyerTbnb = await publicClient.getBalance({ address: buyerAccount.address });
    evidence.chain = {
      chainId,
      blockNumber: latestBlockNumber.toString(),
      blockTimestamp: latestBlock.timestamp.toString(),
      rpcUrl: RPC_URL,
      buyerTbnbWei: buyerTbnb.toString(),
    };
    console.log(
      'chainId',
      chainId,
      'block',
      latestBlockNumber.toString(),
      'buyer',
      buyerAccount.address,
      'tBNB',
      buyerTbnb.toString(),
    );
    if (chainId !== 97) throw new Error(`Expected chain 97, got ${chainId}`);
    if (buyerTbnb === 0n) throw new Error('Buyer has 0 tBNB; fund buyer before running Phase 2');

    await alignSdkClock(evidence, latestBlock.timestamp);

    const chain = {
      ...bscTestnetFhe,
      network: RPC_URL,
      keyVerification: {
        ...bscTestnetFhe.keyVerification,
        chain: { ...bscTestnetFhe.keyVerification.chain, network: SEPOLIA_RPC_URL },
      },
    };
    evidence.fheConfig = jsonSafe({
      preset: 'bscTestnet',
      chainId: chain.id,
      gatewayChainId: chain.gatewayChainId,
      relayerUrl: chain.relayerUrl,
      presetBscRpcUrl: bscTestnetFhe.network,
      usedBscRpcUrl: chain.network,
      aclContractAddress: chain.aclContractAddress,
      kmsContractAddress: chain.kmsContractAddress,
      inputVerifierContractAddress: chain.inputVerifierContractAddress,
      verifyingContractAddressDecryption: chain.verifyingContractAddressDecryption,
      verifyingContractAddressInputVerification: chain.verifyingContractAddressInputVerification,
      registryAddress: chain.registryAddress,
      keyVerificationChainId: chain.keyVerification.chain.id,
      keyVerificationContract: chain.keyVerification.chain.keyVerification.contract,
      presetSepoliaRpcUrl: bscTestnetFhe.keyVerification.chain.network,
      usedSepoliaRpcUrl: chain.keyVerification.chain.network,
    });

    const walletClients = new Map();
    const walletFor = (account) => {
      const key = account.address.toLowerCase();
      if (!walletClients.has(key)) {
        walletClients.set(key, createWalletClient({ account, chain: bscTestnetViem, transport }));
      }
      return walletClients.get(key);
    };
    const sdkCache = new Map();
    const sdkFor = (account) => {
      const key = account.address.toLowerCase();
      if (!sdkCache.has(key)) {
        const config = createConfig({
          chains: [chain],
          publicClient,
          walletClient: walletFor(account),
          storage: new MemoryStorage(),
          relayers: { [chain.id]: node() },
        });
        const sdk = new ZamaSDK(config);
        sdkCache.set(key, sdk);
        allSdks.push(sdk);
      }
      return sdkCache.get(key);
    };
    buyerSdk = sdkFor(buyerAccount);
    supplierSdk = sdkFor(supplierAccount);
    auditorSdk = sdkFor(auditorAccount);
    outsiderSdk = sdkFor(outsiderAccount);
    clerkSdk = sdkFor(clerkAccount);
    driverSdk = sdkFor(driverAccount);
    poorBuyerSdk = sdkFor(poorBuyerAccount);
    void clerkSdk;
    void driverSdk;
    void poorBuyerSdk;

    const waitReceipt = async (hash, label) => {
      const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 300_000 });
      if (receipt.status !== 'success') throw new Error(`${label} transaction reverted: ${hash}`);
      for (let i = 0; i < 20; i += 1) {
        try {
          const bn = await publicClient.getBlockNumber();
          if (bn > receipt.blockNumber) break;
        } catch {
          // keep polling
        }
        await sleep(1500);
      }
      await sleep(1500);
      return receipt;
    };

    const pollRead = async (fn, predicate, label, tries = 25, delayMs = 1500) => {
      let last;
      for (let i = 0; i < tries; i += 1) {
        try {
          last = await fn();
          if (predicate(last)) return last;
        } catch (error) {
          last = error;
        }
        await sleep(delayMs);
      }
      throw new Error(`${label}: condition not met after ${tries} attempts (last=${String(last)})`);
    };

    const latestTimestamp = async () => Number((await publicClient.getBlock()).timestamp);

    const waitUntilAfter = async (targetTimestamp, label) => {
      const target = Number(targetTimestamp);
      for (let i = 0; i < 600; i += 1) {
        const block = await publicClient.getBlock({ blockNumber: await publicClient.getBlockNumber() });
        if (Number(block.timestamp) > target) {
          return Number(block.timestamp);
        }
        await sleep(3000);
      }
      throw new Error(`${label}: timed out waiting for chain timestamp > ${target}`);
    };

    const txRecord = (receipt, label, durationMs, extra = {}) => {
      const hcu = computeReceiptHCU(receipt);
      return {
        label,
        txHash: receipt.transactionHash,
        blockNumber: Number(receipt.blockNumber),
        status: receipt.status,
        gasUsed: receipt.gasUsed?.toString() ?? null,
        effectiveGasPriceWei: receipt.effectiveGasPrice?.toString() ?? null,
        feeWei:
          receipt.gasUsed !== undefined && receipt.effectiveGasPrice !== undefined
            ? (receipt.gasUsed * receipt.effectiveGasPrice).toString()
            : null,
        durationMs: Math.round(durationMs),
        hcu: {
          globalHCU: hcu.globalHCU,
          maxHCUDepth: hcu.maxHCUDepth,
          executorLogCount: hcu.executorLogCount,
          undecodedExecutorLogs: hcu.undecodedExecutorLogs,
        },
        ...extra,
      };
    };

    const sendTx = async ({ label, account, address = null, abi = DOCK_ABI, functionName, args = [], extra = {} }) => {
      const start = performance.now();
      let hash = null;
      let lastError = null;
      for (let attempt = 1; attempt <= SEND_MAX_ATTEMPTS; attempt += 1) {
        try {
          hash = await walletFor(account).writeContract({
            address: address ?? evidence.deployment.dockAddress,
            abi,
            functionName,
            args,
            gasPrice: GAS_PRICE_WEI,
          });
          break;
        } catch (error) {
          lastError = error;
          const detail = String(error?.details ?? error?.cause?.details ?? '').slice(0, 120);
          const msg = String(error?.shortMessage ?? error?.message ?? error).slice(0, 240);
          console.log(`${label} write retry ${attempt}/${SEND_MAX_ATTEMPTS}: ${msg}${detail ? ` (${detail})` : ''}`);
          if (attempt < SEND_MAX_ATTEMPTS) await sleep(Math.min(20000, 3000 + attempt * 2000));
        }
      }
      if (!hash) throw lastError ?? new Error(`${label}: failed to submit transaction`);
      const receipt = await waitReceipt(hash, label);
      const durationMs = performance.now() - start;
      const record = txRecord(receipt, label, durationMs, extra);
      console.log(
        `${label} ${record.txHash} gas=${record.gasUsed} hcu=${record.hcu.globalHCU} depth=${record.hcu.maxHCUDepth} ${Math.round(durationMs)}ms`,
      );
      return { receipt, record, durationMs };
    };

    const readDock = (functionName, args = []) =>
      publicClient.readContract({ address: evidence.deployment.dockAddress, abi: DOCK_ABI, functionName, args });
    const readHandle = async (orderId, kind) => readDock('getOrderHandle', [BigInt(orderId), kind]);
    const readTerms = async (orderId) => {
      const res = await readDock('getOrderTerms', [BigInt(orderId)]);
      return {
        itemName: field(res, 0, 'itemName'),
        status: Number(field(res, 1, 'status')),
        acceptDeadline: BigInt(field(res, 2, 'acceptDeadline')),
        dispatchDeadline: BigInt(field(res, 3, 'dispatchDeadline')),
        countDeadline: BigInt(field(res, 4, 'countDeadline')),
        disputeDeadline: BigInt(field(res, 5, 'disputeDeadline')),
      };
    };
    const readParties = async (orderId) => {
      const res = await readDock('getOrderParties', [BigInt(orderId)]);
      return {
        buyer: field(res, 0, 'buyer'),
        supplier: field(res, 1, 'supplier'),
        clerk: field(res, 2, 'clerk'),
        auditor: field(res, 3, 'auditor'),
        driver: field(res, 4, 'driver'),
      };
    };
    const readConfidentialBalance = (account) =>
      publicClient.readContract({
        address: CUSDC,
        abi: wrapperAbi,
        functionName: 'confidentialBalanceOf',
        args: [account],
      });

    const decryptPublicBool = async (handle, label) => {
      if (!handle || handle.toLowerCase() === ZERO_HANDLE) {
        return { value: false, proof: '0x', abiEncoded: '0x', attempts: 0, zeroHandle: true };
      }
      let lastError;
      for (let attempt = 1; attempt <= 12; attempt += 1) {
        try {
          const result = await buyerSdk.decryption.decryptPublicValues([handle]);
          const raw = clearOf(result.clearValues, handle);
          return {
            value: toBoolClear(raw),
            proof: result.decryptionProof,
            abiEncoded: result.abiEncodedClearValues,
            attempts: attempt,
          };
        } catch (error) {
          lastError = error;
          console.log(
            `public decrypt retry ${attempt}/12 for ${label} ${handle}: ${error?.name ?? ''} ${String(error?.message ?? error).slice(0, 180)}`,
          );
          await sleep(3000);
        }
      }
      throw new Error(`Public decrypt failed for ${label} ${handle}: ${lastError?.message ?? lastError}`);
    };

    const decryptUint64WithRetry = async (sdk, accountAddress, contractAddress, handles, label) => {
      const unique = [...new Set(handles.filter((h) => h && h.toLowerCase() !== ZERO_HANDLE))];
      const values = new Map();
      if (unique.length === 0) return values;
      let lastError;
      for (let attempt = 1; attempt <= 12; attempt += 1) {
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
          console.log(
            `user decrypt retry ${attempt}/12 for ${label} as ${accountAddress}: ${error?.name ?? ''} ${String(error?.message ?? error).slice(0, 180)}`,
          );
          await sleep(3000);
        }
      }
      throw new Error(`User decrypt failed for ${label} as ${accountAddress}: ${lastError?.message ?? lastError}`);
    };

    const decryptHandles = async (sdk, accountAddress, contractAddress, handleMap, label) => {
      const handles = Object.values(handleMap);
      const values = await decryptUint64WithRetry(sdk, accountAddress, contractAddress, handles, label);
      const out = {};
      for (const [name, handle] of Object.entries(handleMap)) {
        out[name] = handle && handle.toLowerCase() !== ZERO_HANDLE ? (values.get(handle.toLowerCase()) ?? 0n).toString() : '0';
      }
      return out;
    };

    const dockReadHandleSpec = {
      orderedQty: 0,
      unitPrice: 1,
      escrowAmount: 2,
      billedQty: 3,
      billable: 4,
      clerkCount: 5,
      driverCount: 6,
      accepted: 7,
      heldQty: 8,
      heldAmount: 9,
      paidOut: 10,
      refundedOut: 11,
      awardedQty: 12,
      resolutionToSupplier: 13,
      resolutionToBuyer: 14,
      fundingFlag: 15,
      settlementFlag: 16,
    };

    const tokenMeta = {
      decimals: Number(
        await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'decimals' }),
      ),
      symbol: await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'symbol' }),
      rate: (
        await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'rate' })
      ).toString(),
      underlying: await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'underlying' }),
    };
    evidence.token = tokenMeta;
    if (tokenMeta.decimals !== 6) throw new Error(`Unexpected cUSDC decimals ${tokenMeta.decimals}`);
    if (tokenMeta.rate !== '1') throw new Error(`Unexpected cUSDC rate ${tokenMeta.rate}`);
    if (tokenMeta.underlying.toLowerCase() !== USDC.toLowerCase()) {
      throw new Error(`Unexpected cUSDC underlying ${tokenMeta.underlying}`);
    }

    const STATUS_ID = { None: 0, FailedFunding: 2, Settled: 7, Disputed: 8, Resolved: 9, Cancelled: 10 };
    const expectedForEvidence = (exp) => ({
      funded: exp.funded,
      statusFinal: exp.statusFinal,
      orderedQty: exp.ordered.toString(),
      unitPrice: exp.price.toString(),
      escrowAmount: exp.escrow.toString(),
      billedQty: exp.billed.toString(),
      billable: exp.billable.toString(),
      accepted: exp.accepted.toString(),
      heldQty: exp.heldQty.toString(),
      heldAmount: exp.heldAmount.toString(),
      paidOut: exp.paidOut.toString(),
      refundedOut: exp.refundedOut.toString(),
      awardedQty: exp.awardedQty.toString(),
      resolutionToSupplier: exp.resolutionToSupplier.toString(),
      resolutionToBuyer: exp.resolutionToBuyer.toString(),
      resolutionType: exp.resolutionType,
      supplierDelta: exp.supplierDelta.toString(),
      buyerDelta: exp.buyerDelta.toString(),
    });

    const recordTopLevel = (key, record) => {
      evidence.steps = evidence.steps ?? {};
      evidence.steps[key] = record;
      writeEvidence();
    };

    const sendRawTx = async ({ label, account, to, abi, functionName, args = [] }) => {
      const start = performance.now();
      const hash = await walletFor(account).writeContract({
        address: to,
        abi,
        functionName,
        args,
        gasPrice: GAS_PRICE_WEI,
      });
      const receipt = await waitReceipt(hash, label);
      const durationMs = performance.now() - start;
      const record = txRecord(receipt, label, durationMs);
      console.log(
        `${label} ${record.txHash} gas=${record.gasUsed} hcu=${record.hcu.globalHCU} depth=${record.hcu.maxHCUDepth} ${Math.round(durationMs)}ms`,
      );
      return { receipt, record, durationMs };
    };

    const sendTbnb = async ({ to, value, label }) => {
      const start = performance.now();
      const hash = await walletFor(buyerAccount).sendTransaction({ to, value, gasPrice: GAS_PRICE_WEI });
      const receipt = await waitReceipt(hash, label);
      const durationMs = performance.now() - start;
      const record = txRecord(receipt, label, durationMs, { to, valueWei: value.toString() });
      console.log(
        `${label} ${record.txHash} value=${value.toString()} gas=${record.gasUsed} ${Math.round(durationMs)}ms`,
      );
      return { receipt, record };
    };

    const decryptBalanceValue = async (sdk, accountAddress, handle, label) => {
      if (!handle || handle.toLowerCase() === ZERO_HANDLE) return 0n;
      const values = await decryptUint64WithRetry(sdk, accountAddress, CUSDC, [handle], label);
      return values.get(handle.toLowerCase()) ?? 0n;
    };

    const simulateExpectRevert = async ({ label, account, functionName, args, expectedSubstring }) => {
      const start = performance.now();
      try {
        await publicClient.simulateContract({
          address: evidence.deployment.dockAddress,
          abi: DOCK_ABI,
          functionName,
          args,
          account: account.address,
        });
        return {
          label,
          pass: false,
          reason: 'simulation succeeded; expected revert was not enforced',
          expectedSubstring,
          signer: account.address,
          functionName,
          durationMs: Math.round(performance.now() - start),
        };
      } catch (error) {
        const errorMessage = String(error?.shortMessage ?? error?.message ?? error).slice(0, 600);
        return {
          label,
          pass: errorMessage.toLowerCase().includes(expectedSubstring.toLowerCase()),
          expectedSubstring,
          signer: account.address,
          functionName,
          errorMessage,
          durationMs: Math.round(performance.now() - start),
        };
      }
    };

    const upsertOrder = (entry) => {
      evidence.orders = evidence.orders ?? [];
      const idx = evidence.orders.findIndex((e) => e.scenarioId === entry.scenarioId);
      const safe = jsonSafe(entry);
      if (idx >= 0) evidence.orders[idx] = safe;
      else evidence.orders.push(safe);
      writeEvidence();
    };

    const ensureDeployment = async () => {
      if (evidence.deployment?.dockAddress) {
        console.log('using existing deployment', evidence.deployment.dockAddress);
        return;
      }
      const start = performance.now();
      const hash = await walletFor(buyerAccount).deployContract({
        abi: DOCK_ABI,
        bytecode: dockArtifact.bytecode,
        args: [CUSDC],
      });
      const receipt = await waitReceipt(hash, 'deploy BlindDock');
      const durationMs = performance.now() - start;
      const dockAddress = receipt.contractAddress;
      if (!dockAddress) throw new Error('Deployment receipt has no contractAddress');
      const record = txRecord(receipt, 'deploy BlindDock', durationMs, { contractAddress: dockAddress });
      const code = await pollRead(
        () => publicClient.getCode({ address: dockAddress }),
        (value) => Boolean(value) && value !== '0x',
        'deployed BlindDock code',
      );
      const token = await pollRead(
        () => publicClient.readContract({ address: dockAddress, abi: DOCK_ABI, functionName: 'token' }),
        (value) => String(value).toLowerCase() === CUSDC.toLowerCase(),
        'deployed BlindDock token()',
      );
      const tokenDecimals = Number(
        await pollRead(
          () => publicClient.readContract({ address: dockAddress, abi: DOCK_ABI, functionName: 'tokenDecimals' }),
          (value) => Number(value) === 6,
          'deployed BlindDock tokenDecimals()',
        ),
      );
      const orderCount = await pollRead(
        () => publicClient.readContract({ address: dockAddress, abi: DOCK_ABI, functionName: 'orderCount' }),
        (value) => value === 0n,
        'deployed BlindDock orderCount()',
      );
      if (token.toLowerCase() !== CUSDC.toLowerCase()) throw new Error(`BlindDock token mismatch: ${token}`);
      if (tokenDecimals !== 6) throw new Error(`BlindDock tokenDecimals mismatch: ${tokenDecimals}`);
      if (orderCount !== 0n) throw new Error(`BlindDock orderCount not zero: ${orderCount}`);
      const deployedBytecodeBytes = (dockArtifact.deployedBytecode.length - 2) / 2;
      const initBytecodeBytes = (dockArtifact.bytecode.length - 2) / 2;
      evidence.deployment = jsonSafe({
        dockAddress,
        tx: record,
        onchainCodeBytes: (code.length - 2) / 2,
        token,
        tokenDecimals,
        orderCount: orderCount.toString(),
        compiler: {
          solcVersion: '0.8.27',
          solcLongVersion: '0.8.27+commit.40a35a09',
          evmVersion: 'cancun',
          optimizer: { enabled: true, runs: 200 },
          contractIdentifier: 'project/contracts/BlindDock.sol:BlindDock',
          deployedBytecodeBytes,
          initBytecodeBytes,
        },
      });
      writeEvidence();
      console.log(
        'deployed BlindDock',
        dockAddress,
        'tx',
        hash,
        'codeBytes',
        (code.length - 2) / 2,
        'tokenDecimals',
        tokenDecimals,
      );
    };

    const ensurePrefund = async () => {
      if (evidence.preFund?.completed) {
        console.log('pre-fund already completed');
        return;
      }
      const dockAddress = evidence.deployment.dockAddress;
      evidence.preFund = evidence.preFund ?? { tbnbFunding: {}, steps: {}, completed: false };

      const tbnbPlan = {
        supplier: 3_000_000_000_000_000n,
        clerk: 800_000_000_000_000n,
        driver: 800_000_000_000_000n,
        auditor: 700_000_000_000_000n,
        outsider: 700_000_000_000_000n,
        poorBuyer: 1_500_000_000_000_000n,
      };
      for (const [role, target] of Object.entries(tbnbPlan)) {
        if (evidence.preFund.tbnbFunding[role]?.completed) continue;
        const account = accounts[role];
        const current = await publicClient.getBalance({ address: account.address });
        if (current >= target) {
          evidence.preFund.tbnbFunding[role] = {
            completed: true,
            address: account.address,
            targetWei: target.toString(),
            balanceWei: current.toString(),
            sentWei: '0',
            note: 'already at or above target',
          };
          writeEvidence();
          continue;
        }
        const amount = target - current;
        const { record } = await sendTbnb({
          to: account.address,
          value: amount,
          label: `fund ${role} tBNB`,
        });
        const after = await pollRead(
          () => publicClient.getBalance({ address: account.address }),
          (value) => value >= target,
          `fund ${role} tBNB balance`,
        );
        evidence.preFund.tbnbFunding[role] = {
          completed: true,
          address: account.address,
          targetWei: target.toString(),
          sentWei: amount.toString(),
          balanceAfterWei: after.toString(),
          tx: record,
        };
        writeEvidence();
      }

      if (!evidence.preFund.steps.mintUnderlying && !evidence.preFund.steps.wrap) {
        const buyerUsdcBefore = await publicClient.readContract({
          address: USDC,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [buyerAccount.address],
        });
        if (buyerUsdcBefore < ROUND_PREFUND) {
          const mintAmount = ROUND_PREFUND - buyerUsdcBefore;
          const { record } = await sendRawTx({
            label: `mint ${mintAmount.toString()} USDCMock to buyer`,
            account: buyerAccount,
            to: USDC,
            abi: erc20Abi,
            functionName: 'mint',
            args: [buyerAccount.address, mintAmount],
          });
          evidence.preFund.steps.mintUnderlying = record;
          writeEvidence();
        } else {
          evidence.preFund.steps.mintUnderlying = { skipped: true, reason: 'underlying balance already sufficient' };
          writeEvidence();
        }
      }

      if (!evidence.preFund.steps.approveUnderlying && !evidence.preFund.steps.wrap) {
        const allowance = await publicClient.readContract({
          address: USDC,
          abi: erc20Abi,
          functionName: 'allowance',
          args: [buyerAccount.address, CUSDC],
        });
        if (allowance < ROUND_PREFUND) {
          const { record } = await sendRawTx({
            label: 'approve USDCMock to cUSDC wrapper',
            account: buyerAccount,
            to: USDC,
            abi: erc20Abi,
            functionName: 'approve',
            args: [CUSDC, ROUND_PREFUND],
          });
          evidence.preFund.steps.approveUnderlying = record;
          writeEvidence();
        } else {
          evidence.preFund.steps.approveUnderlying = { skipped: true, reason: 'allowance already sufficient' };
          writeEvidence();
        }
      }

      if (!evidence.preFund.steps.wrap) {
        const { record } = await sendRawTx({
          label: `wrap round ${ROUND_PREFUND.toString()} base units cUSDC to buyer`,
          account: buyerAccount,
          to: CUSDC,
          abi: wrapperAbi,
          functionName: 'wrap',
          args: [buyerAccount.address, ROUND_PREFUND],
        });
        evidence.preFund.steps.wrap = record;
        writeEvidence();
      }

      let isOperator = await publicClient.readContract({
        address: CUSDC,
        abi: wrapperAbi,
        functionName: 'isOperator',
        args: [buyerAccount.address, dockAddress],
      });
      if (!isOperator) {
        const { record } = await sendRawTx({
          label: 'setOperator cUSDC buyer -> BlindDock',
          account: buyerAccount,
          to: CUSDC,
          abi: wrapperAbi,
          functionName: 'setOperator',
          args: [dockAddress, MAX_UINT48],
        });
        evidence.preFund.steps.setOperator = record;
        writeEvidence();
        isOperator = await pollRead(
          () =>
            publicClient.readContract({
              address: CUSDC,
              abi: wrapperAbi,
              functionName: 'isOperator',
              args: [buyerAccount.address, dockAddress],
            }),
          (value) => value === true,
          'buyer isOperator after setOperator',
        );
      } else {
        evidence.preFund.steps.setOperator = { skipped: true, reason: 'operator already set' };
        writeEvidence();
      }
      if (!isOperator) throw new Error('BlindDock is not operator for buyer cUSDC after setOperator');

      let poorBuyerOperator = await publicClient.readContract({
        address: CUSDC,
        abi: wrapperAbi,
        functionName: 'isOperator',
        args: [poorBuyerAccount.address, dockAddress],
      });
      if (!poorBuyerOperator) {
        const { record } = await sendRawTx({
          label: 'setOperator cUSDC poorBuyer -> BlindDock',
          account: poorBuyerAccount,
          to: CUSDC,
          abi: wrapperAbi,
          functionName: 'setOperator',
          args: [dockAddress, MAX_UINT48],
        });
        evidence.preFund.steps.poorBuyerSetOperator = record;
        writeEvidence();
        poorBuyerOperator = await pollRead(
          () =>
            publicClient.readContract({
              address: CUSDC,
              abi: wrapperAbi,
              functionName: 'isOperator',
              args: [poorBuyerAccount.address, dockAddress],
            }),
          (value) => value === true,
          'poorBuyer isOperator after setOperator',
        );
      } else {
        evidence.preFund.steps.poorBuyerSetOperator = { skipped: true, reason: 'operator already set' };
        writeEvidence();
      }
      if (!poorBuyerOperator) throw new Error('BlindDock is not operator for poorBuyer cUSDC after setOperator');

      const buyerBalanceHandle = await pollRead(
        () => readConfidentialBalance(buyerAccount.address),
        (handle) => Boolean(handle) && handle.toLowerCase() !== ZERO_HANDLE,
        'buyer confidential balance handle after wrap',
      );
      const buyerBalance = await decryptBalanceValue(buyerSdk, buyerAccount.address, buyerBalanceHandle, 'buyer initial balance');
      if (buyerBalance < ROUND_PREFUND) {
        throw new Error(`Buyer cUSDC balance ${buyerBalance} below round pre-fund ${ROUND_PREFUND}`);
      }
      evidence.preFund.buyerConfidentialBalance = {
        handle: buyerBalanceHandle,
        value: buyerBalance.toString(),
      };
      evidence.preFund.completed = true;
      writeEvidence();
      console.log('pre-fund complete; buyer cUSDC balance', buyerBalance.toString());
    };

    const ensureRoleGas = async () => {
      const lowThresholdWei = 500_000_000_000_000n;
      const targetWei = 2_000_000_000_000_000n;
      evidence.roleGasTopUps = evidence.roleGasTopUps ?? [];
      for (const role of ['supplier', 'clerk', 'driver', 'auditor', 'outsider', 'poorBuyer']) {
        const account = accounts[role];
        const current = await publicClient.getBalance({ address: account.address });
        if (current >= lowThresholdWei) continue;
        const amount = targetWei - current;
        console.log(`topping up ${role} gas balance ${current.toString()} -> ${targetWei.toString()}`);
        const { record } = await sendTbnb({
          to: account.address,
          value: amount,
          label: `top up ${role} tBNB gas`,
        });
        const after = await pollRead(
          () => publicClient.getBalance({ address: account.address }),
          (value) => value >= targetWei,
          `top up ${role} tBNB balance`,
        );
        evidence.roleGasTopUps.push({
          role,
          address: account.address,
          balanceBeforeWei: current.toString(),
          targetWei: targetWei.toString(),
          sentWei: amount.toString(),
          balanceAfterWei: after.toString(),
          tx: record,
        });
        writeEvidence();
      }
    };

    const runScenario = async (s, existingPartial = null) => {
      const exp = computeExpected(s);
      const dockAddress = evidence.deployment.dockAddress;
      const scenarioStart = performance.now();
      const buyerRole = s.underfunded ? 'poorBuyer' : 'buyer';
      const buyerAcc = accounts[buyerRole];
      const supplierAcc = accounts.supplier;
      const clerkRole = s.roleOverrides?.clerk ?? 'clerk';
      const driverRole = s.roleOverrides?.driver ?? 'driver';
      const clerkAcc = accounts[clerkRole];
      const driverAcc = accounts[driverRole];
      const auditorAcc = accounts.auditor;

      const resuming = Boolean(existingPartial?.orderId && existingPartial.steps?.createOrder);
      const entry = resuming
        ? existingPartial
        : {
            scenarioId: s.id,
            name: s.name,
            itemName: s.itemName,
            orderId: null,
            status: 'IN_PROGRESS',
            roles: {
              buyer: buyerAcc.address,
              buyerRole,
              supplier: supplierAcc.address,
              clerk: clerkAcc.address,
              clerkRole,
              driver: driverAcc.address,
              driverRole,
              auditor: auditorAcc.address,
            },
            deadlines: null,
            expected: expectedForEvidence(exp),
            statusFinal: exp.statusFinal,
            steps: {},
            guards: [],
            flowDurationMs: null,
            settlementFinalizationMs: null,
            resolutionMs: null,
            totalWithPreEncryptionMs: null,
          };
      if (resuming) {
        entry.status = 'IN_PROGRESS';
        delete entry.error;
        delete entry.failureReasons;
        entry.resumed = true;
        entry.resumeCount = (entry.resumeCount ?? 0) + 1;
        entry.resumedAt = new Date().toISOString();
        entry.resumedPreviousTotalMs = entry.totalWithPreEncryptionMs ?? null;
      }
      const steps = entry.steps ?? (entry.steps = {});
      const guards = entry.guards ?? (entry.guards = []);
      let created = resuming;
      let orderId = resuming ? existingPartial.orderId : null;

      try {
        const buyerBeforeHandle = await readConfidentialBalance(buyerAcc.address);
        const supplierBeforeHandle = await readConfidentialBalance(supplierAcc.address);
        let buyerBefore;
        let supplierBefore;
        if (resuming) {
          if (entry.balancesBefore) {
            buyerBefore = BigInt(entry.balancesBefore.buyerBefore);
            supplierBefore = BigInt(entry.balancesBefore.supplierBefore);
          } else {
            const priorPass = [...(evidence.orders ?? [])]
              .filter(
                (e) =>
                  e.scenarioId < s.id &&
                  e.status === 'PASS' &&
                  e.balances &&
                  String(e.balances.buyerAddress).toLowerCase() === buyerAcc.address.toLowerCase() &&
                  String(e.balances.supplierAddress).toLowerCase() === supplierAcc.address.toLowerCase(),
              )
              .sort((a, b) => b.scenarioId - a.scenarioId)[0];
            if (priorPass) {
              buyerBefore = BigInt(priorPass.balances.buyerAfter);
              supplierBefore = BigInt(priorPass.balances.supplierAfter);
              entry.beforeReconstructedFromScenarioId = priorPass.scenarioId;
              entry.beforeReconstructedNote = 'Resumed after create; before-balances taken from prior PASS order after-balances';
            } else if (buyerRole === 'poorBuyer') {
              const priorSupplier = [...(evidence.orders ?? [])]
                .filter(
                  (e) =>
                    e.scenarioId < s.id &&
                    e.status === 'PASS' &&
                    e.balances &&
                    String(e.balances.supplierAddress).toLowerCase() === supplierAcc.address.toLowerCase(),
                )
                .sort((a, b) => b.scenarioId - a.scenarioId)[0];
              buyerBefore = 0n;
              supplierBefore = priorSupplier ? BigInt(priorSupplier.balances.supplierAfter) : 0n;
              entry.beforeReconstructedFromScenarioId = priorSupplier?.scenarioId ?? null;
              entry.beforeReconstructedNote = 'Resumed poorBuyer order; before-balances reconstructed (poorBuyer 0, supplier prior PASS)';
            } else {
              throw new Error(`Cannot reconstruct before-balances for resumed scenario ${s.id}`);
            }
          }
          entry.balancesBefore = {
            buyerRole,
            buyerAddress: buyerAcc.address,
            buyerBeforeHandle,
            buyerBefore: buyerBefore.toString(),
            supplierAddress: supplierAcc.address,
            supplierBeforeHandle,
            supplierBefore: supplierBefore.toString(),
          };
        } else {
          buyerBefore = await decryptBalanceValue(
            sdkFor(buyerAcc),
            buyerAcc.address,
            buyerBeforeHandle,
            `order ${s.id} buyer before`,
          );
          supplierBefore = await decryptBalanceValue(
            sdkFor(supplierAcc),
            supplierAcc.address,
            supplierBeforeHandle,
            `order ${s.id} supplier before`,
          );
          entry.balancesBefore = {
            buyerRole,
            buyerAddress: buyerAcc.address,
            buyerBeforeHandle,
            buyerBefore: buyerBefore.toString(),
            supplierAddress: supplierAcc.address,
            supplierBeforeHandle,
            supplierBefore: supplierBefore.toString(),
          };
        }

        const enc = {};
        let deadlines = null;
        let createStart = null;
        if (resuming) {
          deadlines = Object.fromEntries(Object.entries(entry.deadlines ?? {}).map(([k, v]) => [k, BigInt(v)]));
          const wrongWalletRecorded =
            guards.some((g) => String(g.label ?? '').includes('wrong wallet submitClerkCount')) &&
            guards.some((g) => String(g.label ?? '').includes('wrong wallet submitDriverCount'));
          if (s.billed !== null && !steps.dispatch) {
            enc.billed = await sdkFor(supplierAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.billed) }],
              contractAddress: dockAddress,
              userAddress: supplierAcc.address,
            });
          }
          const duplicateClerkRecordedOnResume = guards.some((g) =>
            String(g.label ?? '').includes('duplicate submitClerkCount'),
          );
          if (
            s.clerkCount !== null &&
            (!steps.clerkCount ||
              (s.guards === 'duplicate' && !duplicateClerkRecordedOnResume) ||
              (s.guards === 'wrong_wallet' && !wrongWalletRecorded))
          ) {
            enc.clerkCount = await sdkFor(clerkAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.clerkCount) }],
              contractAddress: dockAddress,
              userAddress: clerkAcc.address,
            });
          }
          if (s.driverCount !== null && (!steps.driverCount || (s.guards === 'wrong_wallet' && !wrongWalletRecorded))) {
            enc.driverCount = await sdkFor(driverAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.driverCount) }],
              contractAddress: dockAddress,
              userAddress: driverAcc.address,
            });
          }
          if (s.resolution === 'auditor_award' && !steps.auditorAward) {
            enc.award = await sdkFor(auditorAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.awardQty) }],
              contractAddress: dockAddress,
              userAddress: auditorAcc.address,
            });
          }
        } else {
          enc.create = await sdkFor(buyerAcc).encrypt({
            values: [
              { type: 'euint64', value: exp.ordered },
              { type: 'euint64', value: exp.price },
            ],
            contractAddress: dockAddress,
            userAddress: buyerAcc.address,
          });
          if (s.billed !== null) {
            enc.billed = await sdkFor(supplierAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.billed) }],
              contractAddress: dockAddress,
              userAddress: supplierAcc.address,
            });
          }
          if (s.clerkCount !== null) {
            enc.clerkCount = await sdkFor(clerkAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.clerkCount) }],
              contractAddress: dockAddress,
              userAddress: clerkAcc.address,
            });
          }
          if (s.driverCount !== null) {
            enc.driverCount = await sdkFor(driverAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.driverCount) }],
              contractAddress: dockAddress,
              userAddress: driverAcc.address,
            });
          }
          if (s.resolution === 'auditor_award') {
            enc.award = await sdkFor(auditorAcc).encrypt({
              values: [{ type: 'euint64', value: BigInt(s.awardQty) }],
              contractAddress: dockAddress,
              userAddress: auditorAcc.address,
            });
          }

          const baseTs = await latestTimestamp();
          const off = OFFSETS[s.mode];
          deadlines = {
            accept: BigInt(baseTs + off.accept),
            dispatch: BigInt(baseTs + off.dispatch),
            count: BigInt(baseTs + off.count),
            dispute: BigInt(baseTs + off.dispute),
          };
          entry.deadlines = Object.fromEntries(Object.entries(deadlines).map(([k, v]) => [k, v.toString()]));

          const orderCountBefore = Number(await readDock('orderCount'));
          createStart = performance.now();
          const createTx = await sendTx({
            label: `order ${s.id} createOrder`,
            account: buyerAcc,
            functionName: 'createOrder',
            args: [
              {
                supplier: supplierAcc.address,
                clerk: clerkAcc.address,
                auditor: auditorAcc.address,
                itemName: s.itemName,
                acceptDeadline: deadlines.accept,
                dispatchDeadline: deadlines.dispatch,
                countDeadline: deadlines.count,
                disputeDeadline: deadlines.dispute,
                orderedQty: enc.create.encryptedValues[0],
                unitPrice: enc.create.encryptedValues[1],
                inputProof: enc.create.inputProof,
              },
            ],
          });
          steps.createOrder = createTx.record;
          orderId = Number(
            await pollRead(
              () => readDock('orderCount'),
              (count) => count === BigInt(orderCountBefore + 1),
              `orderCount after createOrder (expected ${orderCountBefore + 1})`,
            ),
          );
          entry.orderId = orderId;
          created = true;
          const partiesAfterCreate = await pollRead(
            () => readParties(orderId),
            (parties) =>
              String(parties.buyer).toLowerCase() === buyerAcc.address.toLowerCase() &&
              String(parties.supplier).toLowerCase() === supplierAcc.address.toLowerCase() &&
              String(parties.clerk).toLowerCase() === clerkAcc.address.toLowerCase() &&
              String(parties.auditor).toLowerCase() === auditorAcc.address.toLowerCase(),
            `parties after createOrder ${orderId}`,
          );
          void partiesAfterCreate;
          upsertOrder(entry);

          const fundingHandle = await pollRead(
            () => readHandle(orderId, 15),
            (handle) => Boolean(handle) && handle.toLowerCase() !== ZERO_HANDLE,
            `fundingFlag handle for order ${orderId}`,
          );
          const fundingDec = await decryptPublicBool(fundingHandle, `order ${orderId} fundingFlag`);
          if (fundingDec.value !== exp.funded) {
            throw new Error(`Funding flag clear value ${fundingDec.value} != expected ${exp.funded}`);
          }
          steps.fundingFlag = {
            handle: fundingHandle,
            value: fundingDec.value,
            attempts: fundingDec.attempts,
          };
          steps.finalizeFunding = (
            await sendTx({
              label: `order ${s.id} finalizeFunding(${fundingDec.value})`,
              account: buyerAcc,
              functionName: 'finalizeFunding',
              args: [BigInt(orderId), fundingDec.value, fundingDec.proof],
            })
          ).record;

          const expectedAfterFunding = s.underfunded ? 'FailedFunding' : 'AwaitingAcceptance';
          const termsAfterFundingStatus = await pollRead(
            () => readTerms(orderId).then((terms) => terms.status),
            (status) => STATUS[status] === expectedAfterFunding,
            `status after finalizeFunding (${expectedAfterFunding})`,
          );
          void termsAfterFundingStatus;
        }

        if (!s.underfunded) {
          const wrongWalletClerkRecorded = guards.some((g) =>
            String(g.label ?? '').includes('wrong wallet submitClerkCount'),
          );
          const wrongWalletDriverRecorded = guards.some((g) =>
            String(g.label ?? '').includes('wrong wallet submitDriverCount'),
          );
          const duplicateClerkRecorded = guards.some((g) =>
            String(g.label ?? '').includes('duplicate submitClerkCount'),
          );
          if (s.mode !== 'CANCEL_UNACCEPTED' && !steps.supplierAccept) {
            steps.supplierAccept = (
              await sendTx({
                label: `order ${s.id} supplierAccept`,
                account: supplierAcc,
                functionName: 'supplierAccept',
                args: [
                  BigInt(orderId),
                  driverAcc.address,
                  auditorAcc.address,
                  deadlines.dispatch,
                  deadlines.count,
                  deadlines.dispute,
                ],
              })
            ).record;
          }

          if (s.billed !== null && !steps.dispatch) {
            steps.dispatch = (
              await sendTx({
                label: `order ${s.id} dispatch`,
                account: supplierAcc,
                functionName: 'dispatch',
                args: [BigInt(orderId), enc.billed.encryptedValues[0], enc.billed.inputProof],
              })
            ).record;
          }

          let settlementStart = null;
          let settlementEnd = null;
          let resolutionStart = null;
          let resolutionEnd = null;

          if (s.mode === 'CANCEL_UNACCEPTED') {
            if (!steps.cancelUnaccepted) {
              const ts = await waitUntilAfter(deadlines.accept, `order ${orderId} acceptDeadline`);
              steps.acceptDeadlineReachedAt = ts;
              steps.cancelUnaccepted = (
                await sendTx({
                  label: `order ${s.id} cancelUnaccepted`,
                  account: buyerAcc,
                  functionName: 'cancelUnaccepted',
                  args: [BigInt(orderId)],
                })
              ).record;
            }
          } else if (s.mode === 'REFUND_UNDISPATCHED') {
            if (!steps.refundUndispatched) {
              const ts = await waitUntilAfter(deadlines.dispatch, `order ${orderId} dispatchDeadline`);
              steps.dispatchDeadlineReachedAt = ts;
              steps.refundUndispatched = (
                await sendTx({
                  label: `order ${s.id} refundUndispatched`,
                  account: buyerAcc,
                  functionName: 'refundUndispatched',
                  args: [BigInt(orderId)],
                })
              ).record;
            }
          } else {
            if (s.guards === 'wrong_wallet') {
              if (!wrongWalletClerkRecorded) {
                guards.push(
                  await simulateExpectRevert({
                    label: `order ${s.id} wrong wallet submitClerkCount`,
                    account: auditorAcc,
                    functionName: 'submitClerkCount',
                    args: [BigInt(orderId), enc.clerkCount.encryptedValues[0], enc.clerkCount.inputProof],
                    expectedSubstring: 'only clerk',
                  }),
                );
              }
              if (!wrongWalletDriverRecorded) {
                guards.push(
                  await simulateExpectRevert({
                    label: `order ${s.id} wrong wallet submitDriverCount`,
                    account: buyerAcc,
                    functionName: 'submitDriverCount',
                    args: [BigInt(orderId), enc.driverCount.encryptedValues[0], enc.driverCount.inputProof],
                    expectedSubstring: 'only driver',
                  }),
                );
              }
            }

            if (s.clerkCount !== null && !steps.clerkCount) {
              steps.clerkCount = (
                await sendTx({
                  label: `order ${s.id} submitClerkCount`,
                  account: clerkAcc,
                  functionName: 'submitClerkCount',
                  args: [BigInt(orderId), enc.clerkCount.encryptedValues[0], enc.clerkCount.inputProof],
                })
              ).record;
            }

            if (s.guards === 'duplicate' && s.clerkCount !== null && !duplicateClerkRecorded) {
              guards.push(
                await simulateExpectRevert({
                  label: `order ${s.id} duplicate submitClerkCount`,
                  account: clerkAcc,
                  functionName: 'submitClerkCount',
                  args: [BigInt(orderId), enc.clerkCount.encryptedValues[0], enc.clerkCount.inputProof],
                  expectedSubstring: 'clerk already submitted',
                }),
              );
            }

            if (s.driverCount !== null && !steps.driverCount) {
              steps.driverCount = (
                await sendTx({
                  label: `order ${s.id} submitDriverCount`,
                  account: driverAcc,
                  functionName: 'submitDriverCount',
                  args: [BigInt(orderId), enc.driverCount.encryptedValues[0], enc.driverCount.inputProof],
                })
              ).record;
            }

            if (s.mode === 'COUNT_EXPIRY') {
              if (!steps.expireCounts) {
                const ts = await waitUntilAfter(deadlines.count, `order ${orderId} countDeadline`);
                steps.countDeadlineReachedAt = ts;
                settlementStart = performance.now();
                steps.expireCounts = (
                  await sendTx({
                    label: `order ${s.id} expireCounts`,
                    account: buyerAcc,
                    functionName: 'expireCounts',
                    args: [BigInt(orderId)],
                  })
                ).record;
              }
            } else if (!steps.settle) {
              settlementStart = performance.now();
              steps.settle = (
                await sendTx({
                  label: `order ${s.id} settle`,
                  account: buyerAcc,
                  functionName: 'settle',
                  args: [BigInt(orderId)],
                })
              ).record;
            }
          }

          if (s.mode !== 'CANCEL_UNACCEPTED' && s.mode !== 'REFUND_UNDISPATCHED') {
            let completionHandle = await pollRead(
              () => readHandle(orderId, 16),
              (handle) => Boolean(handle) && handle.toLowerCase() !== ZERO_HANDLE,
              `settlement completion flag handle for order ${orderId}`,
            );
            let heldHandle = null;
            const expectedHeld = exp.heldAmount > 0n;
            if (!steps.finalizeSettlementTransfers) {
              let completionDec = await decryptPublicBool(
                completionHandle,
                `order ${orderId} settlement completion flag`,
              );
              for (let i = 0; !completionDec.value && i < 3; i += 1) {
                steps[`settlementRetry${i + 1}`] = (
                  await sendTx({
                    label: `order ${s.id} retrySettlementTransfers #${i + 1}`,
                    account: buyerAcc,
                    functionName: 'retrySettlementTransfers',
                    args: [BigInt(orderId)],
                  })
                ).record;
                const previousHandle = completionHandle;
                completionHandle = await pollRead(
                  () => readHandle(orderId, 16),
                  (handle) =>
                    Boolean(handle) &&
                    handle.toLowerCase() !== ZERO_HANDLE &&
                    handle.toLowerCase() !== previousHandle.toLowerCase(),
                  `settlement completion flag handle after retry ${i + 1}`,
                );
                completionDec = await decryptPublicBool(
                  completionHandle,
                  `order ${orderId} settlement completion flag after retry ${i + 1}`,
                );
              }
              if (!completionDec.value) throw new Error('Settlement transfers incomplete after retries');
              steps.settlementCompletionFlag = {
                value: completionDec.value,
                attempts: completionDec.attempts,
              };
              steps.finalizeSettlementTransfers = (
                await sendTx({
                  label: `order ${s.id} finalizeSettlementTransfers`,
                  account: buyerAcc,
                  functionName: 'finalizeSettlementTransfers',
                  args: [BigInt(orderId), true, completionDec.proof],
                })
              ).record;

              heldHandle = await pollRead(
                () => readHandle(orderId, 16),
                (handle) =>
                  Boolean(handle) &&
                  handle.toLowerCase() !== ZERO_HANDLE &&
                  handle.toLowerCase() !== completionHandle.toLowerCase(),
                `held flag handle for order ${orderId}`,
              );
            } else if (!steps.finalizeSettlement) {
              heldHandle = completionHandle;
            } else {
              heldHandle = steps.heldFlag?.handle ?? null;
            }

            if (!steps.finalizeSettlement) {
              if (!heldHandle) {
                heldHandle = await pollRead(
                  () => readHandle(orderId, 16),
                  (handle) => Boolean(handle) && handle.toLowerCase() !== ZERO_HANDLE,
                  `held flag handle for order ${orderId}`,
                );
              }
              const heldDec = await decryptPublicBool(heldHandle, `order ${orderId} heldFlag`);
              if (heldDec.value !== expectedHeld) {
                throw new Error(`Held flag clear value ${heldDec.value} != expected ${expectedHeld}`);
              }
              steps.heldFlag = { handle: heldHandle, value: heldDec.value, attempts: heldDec.attempts };
              steps.finalizeSettlement = (
                await sendTx({
                  label: `order ${s.id} finalizeSettlement(held=${heldDec.value})`,
                  account: buyerAcc,
                  functionName: 'finalizeSettlement',
                  args: [BigInt(orderId), heldDec.value, heldDec.proof],
                })
              ).record;
              if (!resuming) settlementEnd = performance.now();
            }

            if (expectedHeld) {
              const heldFlagHandle = steps.heldFlag?.handle ?? heldHandle;
              if (!heldFlagHandle) throw new Error(`Missing held flag handle for resolution order ${orderId}`);
              const hasResolutionAction = Boolean(
                steps.supplierAcceptHeld || steps.auditorAward || steps.resolveAuditorTimeout,
              );
              if (!hasResolutionAction) {
                if (!resuming) resolutionStart = performance.now();
                if (s.resolution === 'supplier_accept') {
                  steps.supplierAcceptHeld = (
                    await sendTx({
                      label: `order ${s.id} supplierAcceptHeld`,
                      account: supplierAcc,
                      functionName: 'supplierAcceptHeld',
                      args: [BigInt(orderId)],
                    })
                  ).record;
                } else if (s.resolution === 'auditor_award') {
                  if (!enc.award) {
                    enc.award = await sdkFor(auditorAcc).encrypt({
                      values: [{ type: 'euint64', value: BigInt(s.awardQty) }],
                      contractAddress: dockAddress,
                      userAddress: auditorAcc.address,
                    });
                  }
                  steps.auditorAward = (
                    await sendTx({
                      label: `order ${s.id} auditorAward`,
                      account: auditorAcc,
                      functionName: 'auditorAward',
                      args: [BigInt(orderId), enc.award.encryptedValues[0], enc.award.inputProof],
                    })
                  ).record;
                } else if (s.resolution === 'auditor_timeout') {
                  const ts = await waitUntilAfter(deadlines.dispute, `order ${orderId} disputeDeadline`);
                  steps.disputeDeadlineReachedAt = ts;
                  if (!resuming) resolutionStart = performance.now();
                  steps.resolveAuditorTimeout = (
                    await sendTx({
                      label: `order ${s.id} resolveAuditorTimeout`,
                      account: buyerAcc,
                      functionName: 'resolveAuditorTimeout',
                      args: [BigInt(orderId)],
                    })
                  ).record;
                } else {
                  throw new Error(`Unhandled resolution ${s.resolution}`);
                }
              }

              if (!steps.finalizeResolution) {
                let resHandle = await pollRead(
                  () => readHandle(orderId, 16),
                  (handle) =>
                    Boolean(handle) &&
                    handle.toLowerCase() !== ZERO_HANDLE &&
                    handle.toLowerCase() !== heldFlagHandle.toLowerCase(),
                  `resolution completion flag handle for order ${orderId}`,
                );
                let resDec = await decryptPublicBool(resHandle, `order ${orderId} resolution completion flag`);
                for (let i = 0; !resDec.value && i < 3; i += 1) {
                  steps[`resolutionRetry${i + 1}`] = (
                    await sendTx({
                      label: `order ${s.id} retryResolution #${i + 1}`,
                      account: buyerAcc,
                      functionName: 'retryResolution',
                      args: [BigInt(orderId)],
                    })
                  ).record;
                  const previousResHandle = resHandle;
                  resHandle = await pollRead(
                    () => readHandle(orderId, 16),
                    (handle) =>
                      Boolean(handle) &&
                      handle.toLowerCase() !== ZERO_HANDLE &&
                      handle.toLowerCase() !== previousResHandle.toLowerCase(),
                    `resolution completion flag handle after retry ${i + 1}`,
                  );
                  resDec = await decryptPublicBool(
                    resHandle,
                    `order ${orderId} resolution completion flag after retry ${i + 1}`,
                  );
                }
                if (!resDec.value) throw new Error('Resolution transfers incomplete after retries');
                steps.resolutionCompletionFlag = { value: resDec.value, attempts: resDec.attempts };
                steps.finalizeResolution = (
                  await sendTx({
                    label: `order ${s.id} finalizeResolution`,
                    account: buyerAcc,
                    functionName: 'finalizeResolution',
                    args: [BigInt(orderId), true, resDec.proof],
                  })
                ).record;
                if (!resuming) resolutionEnd = performance.now();
              }
            }
          }

          if (!resuming) {
            entry.flowDurationMs = Math.round(performance.now() - createStart);
            entry.settlementFinalizationMs =
              settlementStart !== null && settlementEnd !== null
                ? Math.round(settlementEnd - settlementStart)
                : null;
            entry.resolutionMs =
              resolutionStart !== null && resolutionEnd !== null ? Math.round(resolutionEnd - resolutionStart) : null;
          } else {
            const blockTsMs = async (blockNumber) =>
              Number((await publicClient.getBlock({ blockNumber: BigInt(blockNumber) })).timestamp) * 1000;
            const createStep = steps.createOrder;
            const endCandidates = ['finalizeResolution', 'finalizeSettlement', 'cancelUnaccepted', 'refundUndispatched'];
            const endEntry = endCandidates
              .map((name) => steps[name])
              .find((st) => st && typeof st.blockNumber === 'number');
            if (!createStep || !endEntry) {
              entry.timingNote =
                'Resumed; unable to compute chain-block timings because create or final step record was missing';
            } else {
              const createBlockTs = await blockTsMs(createStep.blockNumber);
              const endBlockTs = await blockTsMs(endEntry.blockNumber);
              const createStartApprox = createBlockTs - (createStep.durationMs ?? 0);
              entry.flowDurationMs = Math.round(endBlockTs - createStartApprox);
              const settleStep = steps.settle ?? steps.expireCounts;
              const finalizeSettlementStep = steps.finalizeSettlement;
              if (settleStep && finalizeSettlementStep) {
                const settleBlockTs = await blockTsMs(settleStep.blockNumber);
                const finalizeBlockTs = await blockTsMs(finalizeSettlementStep.blockNumber);
                const settleStartApprox = settleBlockTs - (settleStep.durationMs ?? 0);
                entry.settlementFinalizationMs = Math.round(finalizeBlockTs - settleStartApprox);
              } else {
                entry.settlementFinalizationMs = null;
              }
              const resolutionActionStep =
                steps.supplierAcceptHeld ?? steps.auditorAward ?? steps.resolveAuditorTimeout ?? null;
              const finalizeResolutionStep = steps.finalizeResolution ?? null;
              if (resolutionActionStep && finalizeResolutionStep) {
                const actionBlockTs = await blockTsMs(resolutionActionStep.blockNumber);
                const finalizeResBlockTs = await blockTsMs(finalizeResolutionStep.blockNumber);
                const actionStartApprox = actionBlockTs - (resolutionActionStep.durationMs ?? 0);
                entry.resolutionMs = Math.round(finalizeResBlockTs - actionStartApprox);
              } else {
                entry.resolutionMs = null;
              }
              entry.timingMethod = 'chain-block-timestamps-approx-after-resume';
              entry.timingContainsRpcOutageGap = true;
              entry.timingNote =
                'Resumed after a prior RPC failure; flow/settlement/resolution durations are approximated from mined block timestamps and include the outage gap. totalWithPreEncryptionMs is set to the same full-window approximation.';
              entry.totalWithPreEncryptionMs = entry.flowDurationMs;
            }
          }
        } else {
          if (!resuming) entry.flowDurationMs = Math.round(performance.now() - createStart);
        }

        const expectedStatusId = STATUS_ID[exp.statusFinal];
        const finalStatus = await pollRead(
          () => readTerms(orderId).then((terms) => terms.status),
          (status) => Number(status) === expectedStatusId,
          `final status ${exp.statusFinal} for order ${orderId}`,
        );
        void finalStatus;
        await sleep(1500);
        const parties = await readParties(orderId);
        const expectedDriver =
          s.underfunded || s.mode === 'CANCEL_UNACCEPTED' ? '0x0000000000000000000000000000000000000000' : driverAcc.address;
        const partyChecks = [
          ['buyer', parties.buyer, buyerAcc.address],
          ['supplier', parties.supplier, supplierAcc.address],
          ['clerk', parties.clerk, clerkAcc.address],
          ['auditor', parties.auditor, auditorAcc.address],
          ['driver', parties.driver, expectedDriver],
        ];
        for (const [name, actual, expected] of partyChecks) {
          if (String(actual).toLowerCase() !== String(expected).toLowerCase()) {
            throw new Error(`Party ${name} mismatch: ${actual} != ${expected}`);
          }
        }

        const handleSnapshot = {};
        for (const [name, kind] of Object.entries(dockReadHandleSpec)) {
          if (kind <= 14) handleSnapshot[name] = await readHandle(orderId, kind);
        }
        const buyerDecryptMap = {};
        for (const name of [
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
        ]) {
          buyerDecryptMap[name] = handleSnapshot[name];
        }
        const decrypted = await decryptHandles(
          sdkFor(buyerAcc),
          buyerAcc.address,
          dockAddress,
          buyerDecryptMap,
          `order ${s.id} final buyer-visible handles`,
        );
        const expectedValues = {
          orderedQty: exp.ordered,
          unitPrice: exp.price,
          escrowAmount: exp.escrow,
          billedQty: exp.billed,
          billable: exp.billable,
          accepted: exp.accepted,
          heldQty: exp.heldQty,
          heldAmount: exp.heldAmount,
          paidOut: exp.paidOut,
          refundedOut: exp.refundedOut,
          awardedQty: exp.awardedQty,
          resolutionToSupplier: exp.resolutionToSupplier,
          resolutionToBuyer: exp.resolutionToBuyer,
        };
        const mismatches = [];
        for (const [name, expected] of Object.entries(expectedValues)) {
          const actual = BigInt(decrypted[name]);
          if (actual !== expected) mismatches.push(`${name}: ${actual} != ${expected}`);
        }
        if (mismatches.length > 0) throw new Error(`Decrypted value mismatch: ${mismatches.join('; ')}`);

        const accountingOk =
          exp.escrow === exp.paidOut + exp.refundedOut + exp.heldAmount &&
          BigInt(decrypted.escrowAmount) ===
            BigInt(decrypted.paidOut) + BigInt(decrypted.refundedOut) + BigInt(decrypted.heldAmount);
        const resolutionSplitOk =
          exp.heldAmount === 0n ||
          (exp.resolutionToSupplier + exp.resolutionToBuyer === exp.heldAmount &&
            BigInt(decrypted.resolutionToSupplier) + BigInt(decrypted.resolutionToBuyer) ===
              BigInt(decrypted.heldAmount));
        if (!accountingOk) throw new Error('Accounting invariant failed: escrow != paid + refunded + held');
        if (!resolutionSplitOk) throw new Error('Resolution split invariant failed');

        const buyerAfterHandle = await readConfidentialBalance(buyerAcc.address);
        const supplierAfterHandle = await readConfidentialBalance(supplierAcc.address);
        const buyerAfter = await decryptBalanceValue(
          sdkFor(buyerAcc),
          buyerAcc.address,
          buyerAfterHandle,
          `order ${s.id} buyer after`,
        );
        const supplierAfter = await decryptBalanceValue(
          sdkFor(supplierAcc),
          supplierAcc.address,
          supplierAfterHandle,
          `order ${s.id} supplier after`,
        );
        const buyerDelta = buyerAfter - buyerBefore;
        const supplierDelta = supplierAfter - supplierBefore;
        if (supplierDelta !== exp.supplierDelta) {
          throw new Error(`Supplier balance delta ${supplierDelta} != expected ${exp.supplierDelta}`);
        }
        if (buyerDelta !== exp.buyerDelta) {
          throw new Error(`Buyer balance delta ${buyerDelta} != expected ${exp.buyerDelta}`);
        }
        const conservationOk = buyerDelta + supplierDelta === 0n;

        const guardFailures = guards.filter((g) => !g.pass);
        entry.decrypted = decrypted;
        entry.handles = handleSnapshot;
        entry.balances = {
          buyerRole,
          buyerAddress: buyerAcc.address,
          buyerBeforeHandle,
          buyerAfterHandle,
          buyerBefore: buyerBefore.toString(),
          buyerAfter: buyerAfter.toString(),
          buyerDelta: buyerDelta.toString(),
          supplierAddress: supplierAcc.address,
          supplierBeforeHandle,
          supplierAfterHandle,
          supplierBefore: supplierBefore.toString(),
          supplierAfter: supplierAfter.toString(),
          supplierDelta: supplierDelta.toString(),
        };
        entry.invariants = {
          accountingOk,
          resolutionSplitOk,
          conservationOk,
          valuesMatchExpected: mismatches.length === 0,
          guardsOk: guardFailures.length === 0,
          allPassed: accountingOk && resolutionSplitOk && conservationOk && mismatches.length === 0 && guardFailures.length === 0,
        };
        if (!resuming) entry.totalWithPreEncryptionMs = Math.round(performance.now() - scenarioStart);
        if (!entry.invariants.allPassed) {
          const reasons = [];
          if (!accountingOk) reasons.push('accounting');
          if (!resolutionSplitOk) reasons.push('resolutionSplit');
          if (!conservationOk) reasons.push('balanceConservation');
          if (mismatches.length > 0) reasons.push(`valueMismatch(${mismatches.length})`);
          if (guardFailures.length > 0) reasons.push(`guardFailures(${guardFailures.length})`);
          entry.status = 'FAIL';
          entry.failureReasons = reasons;
        } else {
          entry.status = 'PASS';
          delete entry.error;
          delete entry.failureReasons;
        }
        upsertOrder(entry);
        if (entry.status !== 'PASS') {
          throw new Error(`Scenario ${s.id} invariants failed: ${(entry.failureReasons ?? []).join(', ')}`);
        }
        return entry;
      } catch (error) {
        entry.status = 'FAIL';
        entry.error = String(error?.message ?? error).slice(0, 1200);
        if (!resuming) entry.totalWithPreEncryptionMs = Math.round(performance.now() - scenarioStart);
        if (created) upsertOrder(entry);
        throw error;
      }
    };

    await ensureDeployment();
    await ensurePrefund();
    await ensureRoleGas();

    const scenariosToRun = PHASE2_LIMIT ? SCENARIOS.slice(0, PHASE2_LIMIT) : SCENARIOS;
    for (const s of scenariosToRun) {
      const existing = evidence.orders?.find((e) => e.scenarioId === s.id);
      if (existing?.status === 'PASS') {
        console.log(`skip scenario ${s.id} ${s.name}: already PASS`);
        continue;
      }
      if (existing && existing.status !== 'PASS') {
        const resumable = Boolean(existing.orderId && existing.steps?.createOrder);
        if (!resumable) {
          throw new Error(
            `Scenario ${s.id} already has non-PASS evidence status ${existing.status} at a stage that cannot be resumed automatically; inspect evidence before rerunning`,
          );
        }
        console.log(
          `\n=== resuming scenario ${s.id} ${s.name} order ${existing.orderId} after previous ${existing.status} ===`,
        );
        const entry = await runScenario(s, existing);
        console.log(
          `PASS scenario ${s.id} order ${entry.orderId} flowMs=${entry.flowDurationMs} settleMs=${entry.settlementFinalizationMs} resolveMs=${entry.resolutionMs}${entry.resumed ? ` resumed=${entry.timingMethod ?? 'true'}` : ''}`,
        );
        continue;
      }
      console.log(`\n=== scenario ${s.id} ${s.name} ===`);
      const entry = await runScenario(s);
      console.log(
        `PASS scenario ${s.id} order ${entry.orderId} flowMs=${entry.flowDurationMs} settleMs=${entry.settlementFinalizationMs} resolveMs=${entry.resolutionMs}`,
      );
    }

    const bigintMedian = (values) => {
      const sorted = [...values].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      if (sorted.length === 0) return null;
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2n;
    };
    const numericStats = (values) => {
      const nums = values.map(Number).filter((v) => Number.isFinite(v));
      if (nums.length === 0) return { count: 0, total: null, mean: null, median: null, min: null, max: null };
      return {
        count: nums.length,
        total: sum(nums),
        mean: mean(nums),
        median: median(nums),
        min: Math.min(...nums),
        max: Math.max(...nums),
      };
    };

    const computeStats = () => {
      const passEntries = evidence.orders.filter((e) => e.status === 'PASS');
      const txRecords = [];
      for (const e of passEntries) {
        for (const [stepName, step] of Object.entries(e.steps ?? {})) {
          if (step && typeof step === 'object' && typeof step.txHash === 'string' && step.gasUsed !== undefined) {
            txRecords.push({
              scenarioId: e.scenarioId,
              orderId: e.orderId,
              step: stepName,
              label: step.label,
              txHash: step.txHash,
              blockNumber: step.blockNumber,
              gasUsed: Number(step.gasUsed),
              feeWei: step.feeWei,
              hcu: step.hcu?.globalHCU ?? null,
              maxHCUDepth: step.hcu?.maxHCUDepth ?? null,
              undecodedExecutorLogs: step.hcu?.undecodedExecutorLogs ?? null,
              durationMs: step.durationMs,
            });
          }
        }
      }
      const gas = txRecords.map((r) => r.gasUsed);
      const hcu = txRecords.map((r) => r.hcu).filter((v) => v !== null);
      const depth = txRecords.map((r) => r.maxHCUDepth).filter((v) => v !== null);
      const fees = txRecords.map((r) => BigInt(r.feeWei ?? '0'));
      const totalFee = fees.reduce((a, b) => a + b, 0n);
      const flow = passEntries.map((e) => e.flowDurationMs).filter((v) => v !== null && v !== undefined);
      const totalAll = passEntries
        .map((e) => e.totalWithPreEncryptionMs)
        .filter((v) => v !== null && v !== undefined);
      const settle = passEntries
        .map((e) => e.settlementFinalizationMs)
        .filter((v) => v !== null && v !== undefined);
      const resolve = passEntries.map((e) => e.resolutionMs).filter((v) => v !== null && v !== undefined);
      const uninterrupted = passEntries.filter((e) => !e.timingContainsRpcOutageGap);
      const cleanFlow = uninterrupted.map((e) => e.flowDurationMs).filter((v) => v !== null && v !== undefined);
      const cleanTotal = uninterrupted
        .map((e) => e.totalWithPreEncryptionMs)
        .filter((v) => v !== null && v !== undefined);
      const cleanSettle = uninterrupted
        .map((e) => e.settlementFinalizationMs)
        .filter((v) => v !== null && v !== undefined);
      const cleanResolve = uninterrupted.map((e) => e.resolutionMs).filter((v) => v !== null && v !== undefined);
      const timingOutageScenarioIds = passEntries
        .filter((e) => e.timingContainsRpcOutageGap)
        .map((e) => e.scenarioId);
      const undecodedTotal = txRecords.reduce((a, r) => a + (r.undecodedExecutorLogs ?? 0), 0);
      const slowestByGas = [...txRecords].sort((a, b) => b.gasUsed - a.gasUsed).slice(0, 8);
      const highestHCU = [...txRecords].sort((a, b) => (b.hcu ?? 0) - (a.hcu ?? 0)).slice(0, 8);
      evidence.stats = {
        computedAt: new Date().toISOString(),
        medianDefinition: 'upper-middle average for even counts: (sorted[n/2 - 1] + sorted[n/2]) / 2',
        ordersPassed: passEntries.length,
        txCount: txRecords.length,
        undecodedExecutorLogsTotal: undecodedTotal,
        gasUsed: numericStats(gas),
        hcuGlobal: numericStats(hcu),
        hcuMaxDepth: numericStats(depth),
        feeWei: {
          count: fees.length,
          totalWei: totalFee.toString(),
          meanWei: fees.length ? (totalFee / BigInt(fees.length)).toString() : null,
          medianWei: bigintMedian(fees)?.toString() ?? null,
          minWei: fees.length ? fees.reduce((a, b) => (a < b ? a : b)).toString() : null,
          maxWei: fees.length ? fees.reduce((a, b) => (a > b ? a : b)).toString() : null,
        },
        flowDurationMs: numericStats(flow),
        totalWithPreEncryptionMs: numericStats(totalAll),
        settlementFinalizationMs: numericStats(settle),
        resolutionMs: numericStats(resolve),
        timingOutageGapScenarioIds: timingOutageScenarioIds,
        uninterruptedTiming: {
          note: 'Same timing metrics excluding orders resumed after a pause (RPC congestion or low-gas top-up); the all-pass metrics above include the pause gap for those orders.',
          count: uninterrupted.length,
          flowDurationMs: numericStats(cleanFlow),
          totalWithPreEncryptionMs: numericStats(cleanTotal),
          settlementFinalizationMs: numericStats(cleanSettle),
          resolutionMs: numericStats(cleanResolve),
        },
        slowestByGas,
        highestHCU,
        perTx: txRecords,
      };
      if (undecodedTotal > 0) {
        evidence.failures.push({
          stage: 'hcu-pricing',
          message: `undecoded executor logs total ${undecodedTotal}; HCU totals may be incomplete`,
        });
      }
      writeEvidence();
    };

    const passEntryFor = (id) => {
      const found = evidence.orders.find((e) => e.scenarioId === id);
      if (!found || found.status !== 'PASS') throw new Error(`Scenario ${id} has no PASS evidence`);
      return found;
    };

    const authorizedRead = async ({ label, sdk, account, orderId, kind, fieldName, expected }) => {
      const handle = await readHandle(orderId, kind);
      if (!handle || handle.toLowerCase() === ZERO_HANDLE) throw new Error(`Authorized read handle zero: ${label}`);
      const started = performance.now();
      let lastError = null;
      for (let attempt = 1; attempt <= 5; attempt += 1) {
        try {
          const record = await sdk.decryption.decryptValues([
            { encryptedValue: handle, contractAddress: evidence.deployment.dockAddress },
          ]);
          const value = toBigIntClear(clearOf(record, handle));
          return {
            label,
            signerAddress: account.address,
            orderId,
            kind,
            fieldName,
            handle,
            expected: expected.toString(),
            value: value.toString(),
            pass: value === expected,
            attempts: attempt,
            durationMs: Math.round(performance.now() - started),
          };
        } catch (error) {
          lastError = error;
          await sleep(3000);
        }
      }
      return {
        label,
        signerAddress: account.address,
        orderId,
        kind,
        fieldName,
        handle,
        expected: expected.toString(),
        value: null,
        pass: false,
        errorName: lastError?.name ?? null,
        errorMessage: String(lastError?.message ?? lastError).slice(0, 600),
      };
    };

    const unauthorizedAttempt = async ({ label, signerRole, sdk, account, orderId, kind, fieldName }) => {
      const handle = await readHandle(orderId, kind);
      if (!handle || handle.toLowerCase() === ZERO_HANDLE) {
        throw new Error(`Unauthorized attempt would target zero handle: ${label}`);
      }
      const started = performance.now();
      let last = null;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          const record = await sdk.decryption.decryptValues([
            { encryptedValue: handle, contractAddress: evidence.deployment.dockAddress },
          ]);
          const raw = clearOf(record, handle);
          let value = null;
          try {
            value = toBigIntClear(raw).toString();
          } catch {
            value = String(raw);
          }
          return {
            label,
            signerRole,
            signerAddress: account.address,
            orderId,
            kind,
            fieldName,
            handle,
            pass: false,
            reason: 'UNAUTHORIZED DECRYPTION SUCCEEDED',
            leakedValue: value,
            attempts: attempt,
            durationMs: Math.round(performance.now() - started),
          };
        } catch (error) {
          const errorName = error?.name ?? error?.constructor?.name ?? null;
          const errorCode = error?.code ?? error?.cause?.code ?? null;
          const errorMessage = String(error?.message ?? error).slice(0, 700);
          const hay = `${errorName} ${errorCode} ${errorMessage}`.toLowerCase();
          const isDenial =
            /not_entitled|not entitled|not authorized|unauthorized|not allowed|acl|access denied|permission|forbidden|user .*not.*allowed|does not have access/.test(
              hay,
            );
          const isTransient =
            !isDenial &&
            /timeout|timed out|fetch failed|network|econn|socket|503|502|429|relayer request failed|service unavailable|eai_again/.test(
              hay,
            );
          last = { errorName, errorCode, errorMessage };
          if (isDenial) {
            return {
              label,
              signerRole,
              signerAddress: account.address,
              orderId,
              kind,
              fieldName,
              handle,
              pass: true,
              errorName,
              errorCode,
              errorMessage,
              attempts: attempt,
              durationMs: Math.round(performance.now() - started),
            };
          }
          if (!isTransient) {
            return {
              label,
              signerRole,
              signerAddress: account.address,
              orderId,
              kind,
              fieldName,
              handle,
              pass: false,
              reason: 'unexpected error was not a clear ACL denial',
              errorName,
              errorCode,
              errorMessage,
              attempts: attempt,
              durationMs: Math.round(performance.now() - started),
            };
          }
          await sleep(4000);
        }
      }
      return {
        label,
        signerRole,
        signerAddress: account.address,
        orderId,
        kind,
        fieldName,
        handle,
        pass: false,
        reason: 'transient errors only; no ACL denial observed',
        ...last,
        attempts: 3,
        durationMs: Math.round(performance.now() - started),
      };
    };

    const completeAllOrders = SCENARIOS.every(
      (s) => evidence.orders.find((e) => e.scenarioId === s.id)?.status === 'PASS',
    );

    if (completeAllOrders) {
      const order2 = passEntryFor(2);
      const order5 = passEntryFor(5);
      const order6 = passEntryFor(6);
      const order8 = passEntryFor(8);

      if (evidence.authorizedRoleReads.length !== 2 || evidence.authorizedRoleReads.some((r) => !r.pass)) {
        const priorFailed = (evidence.authorizedRoleReads ?? []).filter((r) => !r.pass);
        if (priorFailed.length) {
          evidence.previousAclCheckFailures = evidence.previousAclCheckFailures ?? [];
          evidence.previousAclCheckFailures.push(
            ...priorFailed.map((r) => ({ type: 'authorizedRoleRead', archivedAt: new Date().toISOString(), ...r })),
          );
        }
        evidence.authorizedRoleReads = [];
        evidence.authorizedRoleReads.push(
          await authorizedRead({
            label: 'clerk (outsider on order 5) decrypts own clerkCount',
            sdk: sdkFor(outsiderAccount),
            account: outsiderAccount,
            orderId: order5.orderId,
            kind: 5,
            fieldName: 'clerkCount',
            expected: BigInt(SCENARIOS.find((s) => s.id === 5).clerkCount),
          }),
        );
        evidence.authorizedRoleReads.push(
          await authorizedRead({
            label: 'driver (outsider on order 6) decrypts own driverCount',
            sdk: sdkFor(outsiderAccount),
            account: outsiderAccount,
            orderId: order6.orderId,
            kind: 6,
            fieldName: 'driverCount',
            expected: BigInt(SCENARIOS.find((s) => s.id === 6).driverCount),
          }),
        );
        writeEvidence();
        console.log('authorized role reads', evidence.authorizedRoleReads.map((r) => `${r.pass}:${r.value}`).join(','));
      }

      if (evidence.unauthorizedAttempts.length !== 20 || evidence.unauthorizedAttempts.some((a) => !a.pass)) {
        const priorFailed = (evidence.unauthorizedAttempts ?? []).filter((a) => !a.pass);
        if (priorFailed.length) {
          evidence.previousAclCheckFailures = evidence.previousAclCheckFailures ?? [];
          evidence.previousAclCheckFailures.push(
            ...priorFailed.map((a) => ({ type: 'unauthorizedAttempt', archivedAt: new Date().toISOString(), ...a })),
          );
        }
        evidence.unauthorizedAttempts = [];
        const defs = [
          // Order 5: outsider is the legitimate clerk; order/price/other count/result must stay denied.
          { label: 'order 5 clerk tries orderedQty', signerRole: 'clerk (outsider, order 5)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order5.orderId, kind: 0, fieldName: 'orderedQty' },
          { label: 'order 5 clerk tries unitPrice', signerRole: 'clerk (outsider, order 5)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order5.orderId, kind: 1, fieldName: 'unitPrice' },
          { label: 'order 5 clerk tries billedQty', signerRole: 'clerk (outsider, order 5)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order5.orderId, kind: 3, fieldName: 'billedQty' },
          { label: 'order 5 clerk tries driverCount', signerRole: 'clerk (outsider, order 5)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order5.orderId, kind: 6, fieldName: 'driverCount' },
          { label: 'order 5 clerk tries accepted', signerRole: 'clerk (outsider, order 5)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order5.orderId, kind: 7, fieldName: 'accepted' },
          { label: 'order 5 clerk tries paidOut', signerRole: 'clerk (outsider, order 5)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order5.orderId, kind: 10, fieldName: 'paidOut' },
          // Order 6: outsider is the legitimate driver; order/price/other count/result must stay denied.
          { label: 'order 6 driver tries orderedQty', signerRole: 'driver (outsider, order 6)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order6.orderId, kind: 0, fieldName: 'orderedQty' },
          { label: 'order 6 driver tries unitPrice', signerRole: 'driver (outsider, order 6)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order6.orderId, kind: 1, fieldName: 'unitPrice' },
          { label: 'order 6 driver tries billedQty', signerRole: 'driver (outsider, order 6)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order6.orderId, kind: 3, fieldName: 'billedQty' },
          { label: 'order 6 driver tries clerkCount', signerRole: 'driver (outsider, order 6)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order6.orderId, kind: 5, fieldName: 'clerkCount' },
          { label: 'order 6 driver tries accepted', signerRole: 'driver (outsider, order 6)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order6.orderId, kind: 7, fieldName: 'accepted' },
          { label: 'order 6 driver tries paidOut', signerRole: 'driver (outsider, order 6)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order6.orderId, kind: 10, fieldName: 'paidOut' },
          // Order 2: supplier can see terms/price/results but not raw clerk/driver counts.
          { label: 'order 2 supplier tries clerkCount', signerRole: 'supplier (order 2)', sdk: sdkFor(supplierAccount), account: supplierAccount, orderId: order2.orderId, kind: 5, fieldName: 'clerkCount' },
          { label: 'order 2 supplier tries driverCount', signerRole: 'supplier (order 2)', sdk: sdkFor(supplierAccount), account: supplierAccount, orderId: order2.orderId, kind: 6, fieldName: 'driverCount' },
          // Order 2: auditor was never named on a dispute for this settled order, so all handles deny.
          { label: 'order 2 auditor tries orderedQty', signerRole: 'auditor (order 2, settled)', sdk: sdkFor(auditorAccount), account: auditorAccount, orderId: order2.orderId, kind: 0, fieldName: 'orderedQty' },
          { label: 'order 2 auditor tries unitPrice', signerRole: 'auditor (order 2, settled)', sdk: sdkFor(auditorAccount), account: auditorAccount, orderId: order2.orderId, kind: 1, fieldName: 'unitPrice' },
          { label: 'order 2 auditor tries paidOut', signerRole: 'auditor (order 2, settled)', sdk: sdkFor(auditorAccount), account: auditorAccount, orderId: order2.orderId, kind: 10, fieldName: 'paidOut' },
          { label: 'order 2 auditor tries clerkCount', signerRole: 'auditor (order 2, settled)', sdk: sdkFor(auditorAccount), account: auditorAccount, orderId: order2.orderId, kind: 5, fieldName: 'clerkCount' },
          // Order 2: pure outsider.
          { label: 'order 2 outsider tries orderedQty', signerRole: 'outsider (order 2)', sdk: sdkFor(outsiderAccount), account: outsiderAccount, orderId: order2.orderId, kind: 0, fieldName: 'orderedQty' },
          // Order 8: main buyer is not a party to poorBuyer's underfunded order.
          { label: 'order 8 non-party main buyer tries orderedQty', signerRole: 'non-party main buyer (order 8)', sdk: sdkFor(buyerAccount), account: buyerAccount, orderId: order8.orderId, kind: 0, fieldName: 'orderedQty' },
        ];
        if (defs.length !== 20) throw new Error(`Expected 20 unauthorized attempts, got ${defs.length}`);
        for (const def of defs) {
          const result = await unauthorizedAttempt(def);
          evidence.unauthorizedAttempts.push(result);
          writeEvidence();
          console.log(
            `unauthorized ${result.pass ? 'DENIED' : 'FAIL'} ${def.label} ${result.errorName ?? result.reason ?? ''}`,
          );
        }
      }
    }

    computeStats();

    const allInvariantsPassed = evidence.orders
      .filter((e) => e.status === 'PASS')
      .every((e) => e.invariants?.allPassed === true);
    const unauthorizedOk =
      evidence.unauthorizedAttempts.length === 20 && evidence.unauthorizedAttempts.every((a) => a.pass === true);
    const authorizedOk =
      evidence.authorizedRoleReads.length === 2 && evidence.authorizedRoleReads.every((a) => a.pass === true);
    const guardsOk = evidence.orders
      .filter((e) => e.status === 'PASS')
      .every((e) => (e.guards ?? []).every((g) => g.pass === true));
    const undecodedOk = (evidence.stats?.undecodedExecutorLogsTotal ?? 0) === 0;

    if (evidence.failures.length > 0) {
      evidence.result = 'FAIL';
    } else if (PHASE2_LIMIT && !completeAllOrders) {
      evidence.result = 'IN_PROGRESS';
    } else if (completeAllOrders && allInvariantsPassed && unauthorizedOk && authorizedOk && guardsOk && undecodedOk) {
      evidence.result = 'PASS';
      delete evidence.resultReasons;
    } else if (completeAllOrders) {
      evidence.result = 'FAIL';
      evidence.resultReasons = [];
      if (!allInvariantsPassed) evidence.resultReasons.push('order invariants failed');
      if (!unauthorizedOk) evidence.resultReasons.push('not all 20 unauthorized attempts denied');
      if (!authorizedOk) evidence.resultReasons.push('authorized role reads failed');
      if (!guardsOk) evidence.resultReasons.push('a guard simulation failed');
      if (!undecodedOk) evidence.resultReasons.push('undecoded executor logs in HCU accounting');
    } else {
      evidence.result = 'IN_PROGRESS';
    }
    evidence.completedAt = evidence.result === 'PASS' || evidence.result === 'FAIL' ? new Date().toISOString() : null;
    writeEvidence();

    console.log('\n=== PHASE 2 SUMMARY ===');
    console.log('result', evidence.result);
    console.log('orders passed', evidence.orders.filter((e) => e.status === 'PASS').length, '/', SCENARIOS.length);
    console.log('unauthorized denied', evidence.unauthorizedAttempts.filter((a) => a.pass).length, '/ 20');
    console.log('authorized role reads', evidence.authorizedRoleReads.filter((a) => a.pass).length, '/ 2');
    if (evidence.stats) {
      console.log(
        'txCount',
        evidence.stats.txCount,
        'gas median',
        evidence.stats.gasUsed.median,
        'HCU median',
        evidence.stats.hcuGlobal.median,
        'HCU max',
        evidence.stats.hcuGlobal.max,
        'settlement median ms',
        evidence.stats.settlementFinalizationMs.median,
        'flow median ms',
        evidence.stats.flowDurationMs.median,
      );
      console.log('fee total wei', evidence.stats.feeWei.totalWei);
      console.log('undecoded executor logs', evidence.stats.undecodedExecutorLogsTotal);
    }
    if (evidence.result === 'FAIL') {
      process.exitCode = 1;
    }
  } catch (error) {
    evidence.updatedAt = new Date().toISOString();
    evidence.failures = evidence.failures ?? [];
    evidence.failures.push({
      stage: 'phase2-live',
      message: String(error?.message ?? error).slice(0, 1500),
      stack: String(error?.stack ?? '').slice(0, 3000),
      at: new Date().toISOString(),
    });
    if (evidence.result !== 'PASS') evidence.result = 'FAIL';
    writeEvidence();
    console.error('PHASE 2 FAILED:', error);
    process.exitCode = 1;
  } finally {
    cleanup();
  }
}

await main();
setTimeout(() => process.exit(process.exitCode ?? 0), 500);
