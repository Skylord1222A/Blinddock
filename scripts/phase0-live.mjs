import 'dotenv/config';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import {
  createPublicClient,
  createWalletClient,
  decodeEventLog,
  http,
  isHex,
  parseAbi,
  size,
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
const gateArtifact = JSON.parse(
  fs.readFileSync(new URL('../artifacts/contracts/BlindDockGate.sol/BlindDockGate.json', import.meta.url), 'utf8'),
);

const EXECUTOR_ADDRESS = '0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08';
const RPC_URL = process.env.BSC_TESTNET_RPC_URL ?? 'https://data-seed-prebsc-1-s1.bnbchain.org:8545';
const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL ?? 'https://sepolia.drpc.org';
const CUSDC = process.env.CUSDC_ADDRESS ?? '0xbD875FBC6048461f703691793049Da082CeF9e78';
const USDC = process.env.USDC_ADDRESS ?? '0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC';

const ORDERED = 100n;
const CLERK = 92n;
const DRIVER = 92n;
const PRICE = 10_000_000n; // 10 cUSDC at 6 decimals = 10,000,000 base units
const FUND = 5_000_000_000n; // 5,000 cUSDC round pre-fund, not the order value
const EXPECTED_LOWEST = 92n;
const EXPECTED_PAY = 920_000_000n; // 920 cUSDC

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
]);

const FHE_TYPE_NAME = {
  0: 'Bool',
  1: undefined,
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

function clearOf(record, handle) {
  if (Object.prototype.hasOwnProperty.call(record, handle)) return record[handle];
  const key = Object.keys(record).find((k) => k.toLowerCase() === handle.toLowerCase());
  if (key === undefined) {
    throw new Error(`Missing clear value for handle ${handle}; keys=${Object.keys(record).join(',')}`);
  }
  return record[key];
}

function toBigIntValue(value) {
  if (typeof value === 'bigint') return value;
  if (value && typeof value === 'object' && 'value' in value) return BigInt(value.value);
  return BigInt(value);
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

// The SDK signs a user-decryption permit with startTimestamp = Date.now(). This machine's clock
// can lead the relayer's clock, so the relayer rejects the permit as "Timestamp must not be in
// the future". Shift Date.now backward only when local time leads the relayer HTTP Date header.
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

function txSummary(receipt, label, extra = {}) {
  const gasUsed = receipt.gasUsed;
  const effectiveGasPrice = receipt.effectiveGasPrice;
  return {
    label,
    txHash: receipt.transactionHash,
    blockNumber: Number(receipt.blockNumber),
    status: receipt.status,
    gasUsed: gasUsed?.toString() ?? null,
    effectiveGasPriceWei: effectiveGasPrice?.toString() ?? null,
    feeWei: gasUsed !== undefined && effectiveGasPrice !== undefined ? (gasUsed * effectiveGasPrice).toString() : null,
    ...extra,
  };
}

async function main() {
  const startedAt = new Date().toISOString();
  const evidence = {
    phase: 'Phase 0 gate',
    mode: 'live bscTestnet (chain 97) with real Zama FHE host contracts',
    startedAt,
    inputs: {
      orderedQty: ORDERED.toString(),
      clerkCount: CLERK.toString(),
      driverCount: DRIVER.toString(),
      unitPriceBaseUnits: PRICE.toString(),
      expectedLowest: EXPECTED_LOWEST.toString(),
      expectedPaymentBaseUnits: EXPECTED_PAY.toString(),
      roundPreFundingBaseUnits: FUND.toString(),
    },
    steps: {},
    checks: {},
    failures: [],
    git: gitEvidence(),
  };

  let buyerSdk;
  let supplierSdk;
  let auditorSdk;
  let outsiderSdk;
  const cleanup = () => {
    for (const sdk of [buyerSdk, supplierSdk, auditorSdk, outsiderSdk]) {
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
    evidence.roles = {
      buyer: buyerAccount.address,
      supplier: supplierAccount.address,
      auditor: auditorAccount.address,
      outsider: outsiderAccount.address,
    };

    const transport = http(RPC_URL, { timeout: 180_000, retryCount: 3 });
    const publicClient = createPublicClient({ chain: bscTestnetViem, transport });
    const buyerWallet = createWalletClient({ account: buyerAccount, chain: bscTestnetViem, transport });

    const chainId = await publicClient.getChainId();
    const blockNumber = await publicClient.getBlockNumber();
    const latestBlock = await publicClient.getBlock({ blockNumber });
    const buyerTbnb = await publicClient.getBalance({ address: buyerAccount.address });
    evidence.chain = {
      chainId,
      blockNumber: blockNumber.toString(),
      blockTimestamp: latestBlock.timestamp.toString(),
      rpcUrl: RPC_URL,
      buyerTbnbWei: buyerTbnb.toString(),
    };
    console.log('chainId', chainId, 'block', blockNumber.toString(), 'buyer', buyerAccount.address, 'tBNB', buyerTbnb.toString());
    if (chainId !== 97) throw new Error(`Expected chain 97, got ${chainId}`);
    if (buyerTbnb === 0n) {
      evidence.failures.push({ stage: 'preflight', message: 'Buyer has 0 tBNB; fund buyer address before running the live gate' });
      console.error('Buyer has 0 tBNB. Fund', buyerAccount.address, 'on BSC testnet chain 97, then rerun npm run phase0:live');
      fs.mkdirSync('docs', { recursive: true });
      fs.writeFileSync('docs/phase0-live-result.json', JSON.stringify(jsonSafe(evidence), null, 2));
      process.exitCode = 2;
      return;
    }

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

    const makeSdk = (account) => {
      const walletClient = createWalletClient({ account, chain: bscTestnetViem, transport });
      const config = createConfig({
        chains: [chain],
        publicClient,
        walletClient,
        storage: new MemoryStorage(),
        relayers: { [chain.id]: node() },
      });
      return new ZamaSDK(config);
    };
    const signerOf = (sdk) => {
      if (!sdk.signer) throw new Error('SDK signer not configured');
      return sdk.signer;
    };
    const waitReceipt = async (hash, label) => {
      const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 300_000 });
      if (receipt.status !== 'success') throw new Error(`${label} transaction reverted: ${hash}`);
      return receipt;
    };

    buyerSdk = makeSdk(buyerAccount);

    const tokenOnChain = {
      decimals: await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'decimals' }),
      symbol: await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'symbol' }),
      rate: await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'rate' }),
      underlying: await publicClient.readContract({ address: CUSDC, abi: wrapperAbi, functionName: 'underlying' }),
    };
    evidence.token = jsonSafe(tokenOnChain);
    if (Number(tokenOnChain.decimals) !== 6) throw new Error(`Unexpected cUSDC decimals ${tokenOnChain.decimals}`);
    if (tokenOnChain.rate !== 1n) throw new Error(`Unexpected cUSDC rate ${tokenOnChain.rate}`);
    if (tokenOnChain.underlying.toLowerCase() !== USDC.toLowerCase()) {
      throw new Error(`Unexpected cUSDC underlying ${tokenOnChain.underlying}`);
    }

    const deployReceipt = await waitReceipt(
      await buyerWallet.deployContract({
        abi: gateArtifact.abi,
        bytecode: gateArtifact.bytecode,
        args: [CUSDC, buyerAccount.address, supplierAccount.address, auditorAccount.address],
        account: buyerAccount,
        chain: bscTestnetViem,
      }),
      'deploy',
    );
    const gateAddress = deployReceipt.contractAddress;
    if (!gateAddress) throw new Error('Deployment receipt has no contractAddress');
    evidence.contract = { gateAddress };
    evidence.steps.deploy = txSummary(deployReceipt, 'deploy BlindDockGate', { contractAddress: gateAddress });
    console.log('deployed BlindDockGate', gateAddress, 'tx', deployReceipt.transactionHash);

    const gateRead = (functionName, args = []) =>
      publicClient.readContract({ address: gateAddress, abi: gateArtifact.abi, functionName, args });
    const gateView = {
      token: await gateRead('token'),
      buyer: await gateRead('buyer'),
      supplier: await gateRead('supplier'),
      auditor: await gateRead('auditor'),
      tokenDecimals: Number(await gateRead('tokenDecimals')),
      executed: await gateRead('executed'),
    };
    evidence.gateView = gateView;
    if (gateView.token.toLowerCase() !== CUSDC.toLowerCase()) throw new Error('Gate token mismatch');
    if (gateView.buyer.toLowerCase() !== buyerAccount.address.toLowerCase()) throw new Error('Gate buyer mismatch');
    if (gateView.supplier.toLowerCase() !== supplierAccount.address.toLowerCase()) throw new Error('Gate supplier mismatch');
    if (gateView.auditor.toLowerCase() !== auditorAccount.address.toLowerCase()) throw new Error('Gate auditor mismatch');
    if (gateView.tokenDecimals !== 6) throw new Error(`Gate read token decimals ${gateView.tokenDecimals}`);
    if (gateView.executed !== false) throw new Error('Gate executed before run');

    const usdcBefore = await publicClient.readContract({
      address: USDC,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [buyerAccount.address],
    });
    const mintReceipt = await waitReceipt(
      await signerOf(buyerSdk).writeContract({
        address: USDC,
        abi: erc20Abi,
        functionName: 'mint',
        args: [buyerAccount.address, FUND],
      }),
      'mint USDCMock',
    );
    evidence.steps.mintUnderlying = txSummary(mintReceipt, 'mint USDCMock to buyer', {
      amountBaseUnits: FUND.toString(),
      buyerUsdcBalanceBefore: usdcBefore.toString(),
    });
    console.log('minted USDCMock', FUND.toString(), 'tx', mintReceipt.transactionHash);

    const approveReceipt = await waitReceipt(
      await signerOf(buyerSdk).writeContract({
        address: USDC,
        abi: erc20Abi,
        functionName: 'approve',
        args: [CUSDC, FUND],
      }),
      'approve cUSDC wrapper',
    );
    const allowance = await publicClient.readContract({
      address: USDC,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [buyerAccount.address, CUSDC],
    });
    if (allowance < FUND) throw new Error(`Allowance too low: ${allowance}`);
    evidence.steps.approveUnderlying = txSummary(approveReceipt, 'approve USDCMock to cUSDC wrapper', {
      allowanceAfter: allowance.toString(),
    });
    console.log('approved USDCMock tx', approveReceipt.transactionHash);

    const wrapReceipt = await waitReceipt(
      await signerOf(buyerSdk).writeContract({
        address: CUSDC,
        abi: wrapperAbi,
        functionName: 'wrap',
        args: [gateAddress, FUND],
      }),
      'wrap USDCMock to cUSDC for gate',
    );
    const usdcAfterWrap = await publicClient.readContract({
      address: USDC,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [buyerAccount.address],
    });
    evidence.steps.wrap = txSummary(wrapReceipt, 'wrap round 5,000 cUSDC directly to gate', {
      amountBaseUnits: FUND.toString(),
      buyerUsdcBalanceAfter: usdcAfterWrap.toString(),
    });
    console.log('wrapped', FUND.toString(), 'cUSDC to gate tx', wrapReceipt.transactionHash);

    const readConfidentialBalance = (account) =>
      publicClient.readContract({
        address: CUSDC,
        abi: wrapperAbi,
        functionName: 'confidentialBalanceOf',
        args: [account],
      });
    const supplierBalanceBeforeHandle = await readConfidentialBalance(supplierAccount.address);

    const encryptStart = Date.now();
    const encrypted = await buyerSdk.encrypt({
      values: [
        { type: 'euint64', value: ORDERED },
        { type: 'euint64', value: CLERK },
        { type: 'euint64', value: DRIVER },
        { type: 'euint64', value: PRICE },
      ],
      contractAddress: gateAddress,
      userAddress: buyerAccount.address,
    });
    const encryptMs = Date.now() - encryptStart;
    if (encrypted.encryptedValues.length !== 4) throw new Error('Expected 4 encrypted inputs');
    evidence.steps.encrypt = {
      durationMs: encryptMs,
      handles: [...encrypted.encryptedValues],
      inputProofBytes: (encrypted.inputProof.length - 2) / 2,
    };
    console.log('encrypted 4 inputs in', encryptMs, 'ms; handles', encrypted.encryptedValues.join(','));

    const runStart = Date.now();
    const runHash = await signerOf(buyerSdk).writeContract({
      address: gateAddress,
      abi: gateArtifact.abi,
      functionName: 'run',
      args: [...encrypted.encryptedValues, encrypted.inputProof],
    });
    const runReceipt = await waitReceipt(runHash, 'run');
    const runMs = Date.now() - runStart;
    const runBlock = await publicClient.getBlock({ blockNumber: runReceipt.blockNumber });
    evidence.steps.run = txSummary(runReceipt, 'run gate settlement', {
      durationMs: runMs,
      blockTimestamp: runBlock.timestamp.toString(),
      logs: runReceipt.logs.length,
    });
    console.log('run tx', runReceipt.transactionHash, 'in', runMs, 'ms gas', runReceipt.gasUsed.toString());

    const hcu = computeReceiptHCU(runReceipt);
    evidence.hcu = jsonSafe(hcu);
    console.log('HCU', hcu.globalHCU, 'maxDepth', hcu.maxHCUDepth, 'executorLogs', hcu.executorLogCount, 'undecoded', hcu.undecodedExecutorLogs);

    const handles = {
      lowestQty: await gateRead('lowestQty'),
      payment: await gateRead('payment'),
      transferred: await gateRead('transferred'),
    };
    evidence.handles = handles;
    evidence.gateExecutedAfterRun = await gateRead('executed');
    if (evidence.gateExecutedAfterRun !== true) throw new Error('executed flag is not true after run');

    supplierSdk = makeSdk(supplierAccount);
    auditorSdk = makeSdk(auditorAccount);
    outsiderSdk = makeSdk(outsiderAccount);

    const roleDecrypts = {};
    for (const [role, sdk, address] of [
      ['buyer', buyerSdk, buyerAccount.address],
      ['supplier', supplierSdk, supplierAccount.address],
      ['auditor', auditorSdk, auditorAccount.address],
    ]) {
      const decryptStart = Date.now();
      const record = await sdk.decryption.decryptValues([
        { encryptedValue: handles.lowestQty, contractAddress: gateAddress },
        { encryptedValue: handles.payment, contractAddress: gateAddress },
        { encryptedValue: handles.transferred, contractAddress: gateAddress },
      ]);
      const durationMs = Date.now() - decryptStart;
      const values = {
        lowestQty: toBigIntValue(clearOf(record, handles.lowestQty)),
        payment: toBigIntValue(clearOf(record, handles.payment)),
        transferred: toBigIntValue(clearOf(record, handles.transferred)),
      };
      if (values.lowestQty !== EXPECTED_LOWEST) throw new Error(`${role} lowestQty ${values.lowestQty} != ${EXPECTED_LOWEST}`);
      if (values.payment !== EXPECTED_PAY) throw new Error(`${role} payment ${values.payment} != ${EXPECTED_PAY}`);
      if (values.transferred !== EXPECTED_PAY) throw new Error(`${role} transferred ${values.transferred} != ${EXPECTED_PAY}`);
      roleDecrypts[role] = jsonSafe({ address, durationMs, ...values });
      console.log(role, 'decrypted', values.lowestQty.toString(), values.payment.toString(), values.transferred.toString(), 'in', durationMs, 'ms');
    }
    evidence.decryptions = roleDecrypts;

    const supplierBalanceAfterHandle = await readConfidentialBalance(supplierAccount.address);
    const balanceStart = Date.now();
    const balanceRecord = await supplierSdk.decryption.decryptValues([
      { encryptedValue: supplierBalanceBeforeHandle, contractAddress: CUSDC },
      { encryptedValue: supplierBalanceAfterHandle, contractAddress: CUSDC },
    ]);
    const supplierBalanceBefore = toBigIntValue(clearOf(balanceRecord, supplierBalanceBeforeHandle));
    const supplierBalanceAfter = toBigIntValue(clearOf(balanceRecord, supplierBalanceAfterHandle));
    const supplierBalanceDelta = supplierBalanceAfter - supplierBalanceBefore;
    const balanceMs = Date.now() - balanceStart;
    if (supplierBalanceDelta !== EXPECTED_PAY) {
      throw new Error(
        `Supplier cUSDC balance delta ${supplierBalanceDelta} != ${EXPECTED_PAY} (before ${supplierBalanceBefore}, after ${supplierBalanceAfter})`,
      );
    }
    evidence.supplierBalance = jsonSafe({
      beforeHandle: supplierBalanceBeforeHandle,
      afterHandle: supplierBalanceAfterHandle,
      beforeClearValue: supplierBalanceBefore,
      afterClearValue: supplierBalanceAfter,
      deltaClearValue: supplierBalanceDelta,
      durationMs: balanceMs,
      address: supplierAccount.address,
    });
    console.log(
      'supplier cUSDC balance before/after/delta',
      supplierBalanceBefore.toString(),
      supplierBalanceAfter.toString(),
      supplierBalanceDelta.toString(),
      'in',
      balanceMs,
      'ms',
    );

    const unauthorized = { attempted: true, failed: false };
    const outsiderStart = Date.now();
    try {
      const record = await outsiderSdk.decryption.decryptValues([
        { encryptedValue: handles.payment, contractAddress: gateAddress },
      ]);
      unauthorized.result = jsonSafe(record);
    } catch (error) {
      unauthorized.failed = true;
      unauthorized.durationMs = Date.now() - outsiderStart;
      unauthorized.errorName = error?.name ?? error?.constructor?.name ?? null;
      unauthorized.errorCode = error?.code ?? null;
      unauthorized.message = String(error?.message ?? error).slice(0, 600);
    }
    evidence.unauthorizedDecrypt = jsonSafe(unauthorized);
    console.log('outsider decrypt failed:', unauthorized.failed, unauthorized.errorName ?? '');
    if (!unauthorized.failed) throw new Error('Unauthorized outsider decrypt unexpectedly succeeded');

    evidence.result = 'PASS';
    evidence.finishedAt = new Date().toISOString();
    console.log('PHASE 0 LIVE GATE: PASS');
  } catch (error) {
    const failure = {
      stage: 'exception',
      name: error?.name ?? error?.constructor?.name ?? null,
      code: error?.code ?? null,
      message: String(error?.message ?? error).slice(0, 2000),
    };
    evidence.failures.push(failure);
    evidence.result = 'FAIL';
    evidence.finishedAt = new Date().toISOString();
    console.error('PHASE 0 LIVE GATE: FAIL', failure.name, failure.code, failure.message);
    process.exitCode = 1;
  } finally {
    cleanup();
    fs.mkdirSync('docs', { recursive: true });
    fs.writeFileSync('docs/phase0-live-result.json', JSON.stringify(jsonSafe(evidence), null, 2));
    console.log('evidence written to docs/phase0-live-result.json');
  }
}

await main();
await new Promise((resolve) => setTimeout(resolve, 150));
process.exit(process.exitCode ?? 0);
