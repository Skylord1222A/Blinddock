import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const resultPath = path.join(root, 'docs', 'phase2-live-result.json');
const verificationPath = path.join(root, 'docs', 'phase2-verification.json');
const outputPath = path.join(root, 'docs', 'proofs.md');
const evidence = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
const verification = JSON.parse(fs.readFileSync(verificationPath, 'utf8'));
const contractCommit = process.env.CONTRACT_COMMIT ?? 'fb83466423e3db6c1140cf85e08140915b6d9056';

const bscTx = (hash) => `https://testnet.bscscan.com/tx/${hash}`;
const txLink = (hash) => `[\`${hash}\`](${bscTx(hash)})`;
const cell = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const short = (value, limit = 140) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > limit ? `${text.slice(0, limit - 3)}...` : text;
};
const signed = (value) => {
  const text = String(value ?? '');
  return text.startsWith('-') ? text : `+${text}`;
};
const formatStat = (stat) =>
  stat && stat.count > 0
    ? `${stat.median} (mean ${stat.mean}, min ${stat.min}, max ${stat.max}, n=${stat.count})`
    : 'n/a (n=0)';

let gitHead = 'unknown';
let contractSourceUnchanged = false;
try {
  gitHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  execFileSync('git', ['diff', '--quiet', contractCommit, '--', 'contracts/BlindDock.sol'], { cwd: root });
  contractSourceUnchanged = true;
} catch {
  contractSourceUnchanged = false;
}

const txSteps = (steps) =>
  Object.entries(steps ?? {}).filter(
    ([, step]) => step && typeof step === 'object' && typeof step.txHash === 'string',
  );
const flagSteps = (steps) =>
  Object.entries(steps ?? {}).filter(
    ([, step]) => step && typeof step === 'object' && typeof step.txHash !== 'string' && ('handle' in step || 'value' in step || 'attempts' in step),
  );

const orders = [...(evidence.orders ?? [])].sort((a, b) => a.scenarioId - b.scenarioId);
const passOrders = orders.filter((order) => order.status === 'PASS');
const stats = evidence.stats ?? {};
const lines = [];

lines.push('# BlindDock Phase 2 live proofs');
lines.push('');
lines.push(`- **Generated:** ${new Date().toISOString()} from \`docs/phase2-live-result.json\` and \`docs/phase2-verification.json\`.`);
lines.push(`- **Network:** live BSC testnet chain \`${evidence.chain?.chainId ?? 97}\` with real Zama FHE host contracts and live cUSDCMock. No Hardhat mock network or mock token is used for this evidence.`);
lines.push(`- **Result:** **${evidence.result ?? 'UNKNOWN'}** — ${passOrders.length}/${evidence.orders?.length ?? 0} orders PASS; ${(evidence.unauthorizedAttempts ?? []).filter((attempt) => attempt.pass).length}/20 unauthorized decryption attempts denied; ${(evidence.authorizedRoleReads ?? []).filter((read) => read.pass).length}/2 authorized role reads passed; ${stats.undecodedExecutorLogsTotal ?? 'n/a'} undecoded executor logs.`);
lines.push(`- **Contract:** \`${evidence.deployment?.dockAddress}\` (${evidence.deployment?.onchainCodeBytes} onchain bytes).`);
lines.push(`- **Deployment tx:** ${txLink(evidence.deployment?.tx?.txHash)} at block \`${evidence.deployment?.tx?.blockNumber}\`.`);
lines.push(`- **Compiler:** \`${evidence.deployment?.compiler?.solcLongVersion}\`, EVM \`${evidence.deployment?.compiler?.evmVersion}\`, optimizer \`${JSON.stringify(evidence.deployment?.compiler?.optimizer)}\`.`);
lines.push(`- **Source verification (Sourcify):** \`${verification.status}\`; match \`${verification.contract?.match}\`, creation \`${verification.contract?.creationMatch}\`, runtime \`${verification.contract?.runtimeMatch}\`, verifiedAt \`${verification.contract?.verifiedAt}\`; ABI local/remote \`${verification.abi?.localEntries}/${verification.abi?.remoteEntries}\`, canonical exact match \`${verification.abi?.exactCanonicalMatch}\`. ${verification.lookupUrl}`);
lines.push(`- **Deployed contract source commit:** \`${contractCommit}\`${contractSourceUnchanged ? ' (`contracts/BlindDock.sol` identical to that commit in this checkout)' : ' (could not verify source-tree equality in this checkout)'}. Raw evidence recorded run git HEAD \`${evidence.git?.commit ?? 'unknown'}\` with trackedDirty \`${evidence.git?.trackedDirty}\` (run scripts and docs were committed after the live batch); this proofs file was generated at git HEAD \`${gitHead}\` from the committed run scripts and raw evidence.`);
lines.push(`- **Raw evidence:** \`docs/phase2-live-result.json\`, \`docs/phase2-verification.json\`. Full decrypted handles, ACL handles and per-tx executor logs are in the raw JSON.`);
lines.push(`- **Clock note:** machine clock led the relayer and chain by about ${Number(evidence.clockSync?.localMinusRelayerMs ?? 0) / 1000} s at run start; the live script shifts SDK \`Date.now\` backward only when needed and records \`clockSync\` in raw evidence.`);
lines.push('');

lines.push('## 1. Deployment, pre-funding and source verification');
lines.push('');
lines.push('| Item | Transaction / value | Block | Gas | Fee (wei) | Status |');
lines.push('|---|---|---:|---:|---:|---|');
const deploymentTx = evidence.deployment?.tx;
if (deploymentTx?.txHash) {
  lines.push(`| Deploy BlindDock | ${txLink(deploymentTx.txHash)} | ${deploymentTx.blockNumber} | ${deploymentTx.gasUsed} | ${deploymentTx.feeWei} | ${deploymentTx.status} |`);
}
for (const [name, step] of Object.entries(evidence.preFund?.steps ?? {})) {
  if (step && typeof step === 'object' && typeof step.txHash === 'string') {
    lines.push(`| Pre-fund: ${cell(name)} | ${txLink(step.txHash)} | ${step.blockNumber} | ${step.gasUsed} | ${step.feeWei} | ${step.status} |`);
  } else if (step?.skipped) {
    lines.push(`| Pre-fund: ${cell(name)} | skipped: ${cell(step.reason)} | - | - | - | skipped |`);
  }
}
for (const [name, funding] of Object.entries(evidence.preFund?.tbnbFunding ?? {})) {
  const tx = funding?.tx;
  if (tx && typeof tx.txHash === 'string') {
    lines.push(`| tBNB gas funding: ${cell(name)} (${funding.sentWei} wei to \`${funding.address}\`) | ${txLink(tx.txHash)} | ${tx.blockNumber} | ${tx.gasUsed} | ${tx.feeWei} | ${tx.status} |`);
  }
}
for (const topUp of evidence.roleGasTopUps ?? []) {
  const tx = topUp?.tx;
  if (tx && typeof tx.txHash === 'string') {
    lines.push(`| tBNB gas top-up: ${cell(topUp.role)} (${topUp.sentWei} wei to \`${topUp.address}\`, ${topUp.balanceBeforeWei} -> ${topUp.balanceAfterWei} wei) | ${txLink(tx.txHash)} | ${tx.blockNumber} | ${tx.gasUsed} | ${tx.feeWei} | ${tx.status} |`);
  }
}
lines.push('');
const buyerBalance = evidence.preFund?.buyerConfidentialBalance;
const buyerBalanceText =
  buyerBalance && typeof buyerBalance === 'object'
    ? `\`${buyerBalance.value}\` base units (handle \`${buyerBalance.handle}\`)`
    : `\`${buyerBalance}\` base units`;
lines.push(`Pre-fund completed: \`${evidence.preFund?.completed}\`; buyer confidential balance after pre-fund: ${buyerBalanceText} (round pre-fund, not an order value). Token: \`${evidence.token?.symbol}\`, decimals \`${evidence.token?.decimals}\`, rate \`${evidence.token?.rate}\`, underlying \`${evidence.token?.underlying}\`.`);
lines.push('');
lines.push('Pre-fund history note: step records are merged across resumed pre-fund attempts. The recorded wrap tx (block `151775212`) predates the recorded mint tx (block `151775743`): an earlier pre-fund attempt had already obtained and approved underlying and wrapped it, then a resume minted an extra 100,000 USDCMock underlying and approved it, while the wrap step was not repeated because the buyer already held 100,000 cUSDCMock. The extra underlying sits in the buyer wallet and is not part of any order escrow; `preFund.tbnbFunding.*.balanceAfterWei` is a stale `0` field from the first attempt and is not a real balance.');
lines.push('');
lines.push('Source verification record:');
lines.push('');
lines.push('```json');
lines.push(
  JSON.stringify(
    {
      status: verification.status,
      lookupUrl: verification.lookupUrl,
      contract: verification.contract,
      abi: {
        localEntries: verification.abi?.localEntries,
        remoteEntries: verification.abi?.remoteEntries,
        exactCanonicalMatch: verification.abi?.exactCanonicalMatch,
        onlyLocal: verification.abi?.onlyLocal,
        onlyRemote: verification.abi?.onlyRemote,
      },
      compilerVersion: verification.compilerVersion,
      contractIdentifier: verification.contractIdentifier,
      pass: verification.pass,
    },
    null,
    2,
  ),
);
lines.push('```');
lines.push('');

lines.push('## 2. Scenario summary (all values in token base units, 6 decimals)');
lines.push('');
lines.push(
  '| # | Scenario | Order | Final status | Accepted | Escrow | Paid | Refund | Held | Resolution supplier/buyer | Buyer delta | Supplier delta | Invariants | Guards | Tx | Flow ms | Settle ms | Resolve ms |',
);
lines.push('|---:|---|---:|---|---:|---:|---:|---:|---:|---|---:|---:|---|---|---:|---:|---:|---:|');
for (const order of orders) {
  const exp = order.expected ?? {};
  const inv = order.invariants?.allPassed;
  const guards = order.guards ?? [];
  const guardsText = guards.length ? `${guards.filter((guard) => guard.pass).length}/${guards.length} PASS` : '-';
  const res = `${exp.resolutionToSupplier ?? 0}/${exp.resolutionToBuyer ?? 0}`;
  const timingNote = order.timingContainsRpcOutageGap ? ' (resume gap)' : '';
  lines.push(
    `| ${order.scenarioId} | \`${cell(order.name)}\` | ${order.orderId ?? '-'} | ${order.status}${order.statusFinal ? ` / ${order.statusFinal}` : ''} | ${exp.accepted ?? '-'} | ${exp.escrowAmount ?? '-'} | ${exp.paidOut ?? '-'} | ${exp.refundedOut ?? '-'} | ${exp.heldAmount ?? '-'} | ${res} | ${exp.buyerDelta ?? '-'} | ${exp.supplierDelta ?? '-'} | ${inv === true ? 'PASS' : inv === false ? 'FAIL' : '-'} | ${guardsText} | ${txSteps(order.steps).length} | ${order.flowDurationMs ?? '-'}${timingNote} | ${order.settlementFinalizationMs ?? '-'}${timingNote} | ${order.resolutionMs ?? '-'}${timingNote} |`,
  );
}
lines.push('');
lines.push(
  'Invariants checked per order: decrypted values equal expected plaintext reference; `paidOut + refundedOut + heldAmount = escrowAmount`; when held, `resolutionToSupplier + resolutionToBuyer = heldAmount`; buyer and supplier confidential balance deltas match expected and sum to zero; every guard simulation reverted with its expected error.',
);
lines.push('');

const abandoned = evidence.abandonedAttempts ?? [];
if (abandoned.length) {
  lines.push('### Abandoned attempts (not counted as PASS deliveries)');
  lines.push('');
  lines.push('| Scenario | Order | Abandoned at | Reason | Recorded txs |');
  lines.push('|---:|---:|---|---|---|');
  for (const attempt of abandoned) {
    const txs = txSteps(attempt.steps)
      .map(([stepName, step]) => `${stepName}: ${txLink(step.txHash)}`)
      .join('<br>');
    lines.push(
      `| ${attempt.scenarioId} \`${cell(attempt.name)}\` | ${attempt.orderId ?? '-'} | ${cell(attempt.abandonedAt ?? '-')} | ${cell(attempt.abandonedReason ?? attempt.error ?? '-')} | ${txs || '-'} |`,
    );
  }
  lines.push('');
}

lines.push('## 3. Authorized role reads');
lines.push('');
lines.push('These are legitimate role reads: an account that is the clerk or driver for that order decrypts only its own count handle.');
lines.push('');
lines.push('| Label | Signer | Order | Kind | Field | Expected | Value | Pass | Attempts | ms |');
lines.push('|---|---|---:|---:|---|---:|---:|---|---:|---:|');
for (const read of evidence.authorizedRoleReads ?? []) {
  lines.push(
    `| ${cell(read.label)} | \`${read.signerAddress}\` | ${read.orderId} | ${read.kind} | ${read.fieldName} | ${read.expected} | ${read.value ?? '-'} | ${read.pass ? 'PASS' : 'FAIL'} | ${read.attempts ?? '-'} | ${read.durationMs ?? '-'} |`,
  );
}
lines.push('');

lines.push('## 4. Unauthorized decryption attempts (20)');
lines.push('');
lines.push('Every attempt targets a real non-zero encrypted handle on the live BlindDock contract and must fail with a clear ACL denial before any clear value is returned.');
lines.push('');
lines.push('| # | Attempt | Signer role | Order | Kind | Field | Handle | Result | Error | Attempts | ms |');
lines.push('|---:|---|---|---:|---:|---|---|---|---|---:|---:|');
(evidence.unauthorizedAttempts ?? []).forEach((attempt, index) => {
  const resultText = attempt.pass ? 'DENIED' : `FAIL: ${short(attempt.reason, 80)}`;
  const errorText = attempt.errorName
    ? `\`${attempt.errorName}\`${attempt.errorCode ? ` ${cell(attempt.errorCode)}` : ''}: ${short(attempt.errorMessage, 150)}`
    : '-';
  lines.push(
    `| ${index + 1} | ${cell(attempt.label)} | ${cell(attempt.signerRole)} | ${attempt.orderId} | ${attempt.kind} | ${attempt.fieldName} | \`${attempt.handle}\` | ${cell(resultText)} | ${errorText} | ${attempt.attempts ?? '-'} | ${attempt.durationMs ?? '-'} |`,
  );
});
lines.push('');

lines.push('## 5. Gas, HCU and timing statistics');
lines.push('');
lines.push(`Computed from ${stats.txCount ?? 'n/a'} live transactions of PASS orders.`);
lines.push('');
lines.push('| Metric | Statistic (base units of metric: gas, HCU, ms) |');
lines.push('|---|---|');
lines.push(`| Gas used per tx | ${formatStat(stats.gasUsed)} |`);
lines.push(`| HCU global per tx | ${formatStat(stats.hcuGlobal)} |`);
lines.push(`| Max HCU depth per tx | ${formatStat(stats.hcuMaxDepth)} |`);
lines.push(`| Fee per tx (wei) | total ${stats.feeWei?.totalWei ?? 'n/a'} wei (${stats.feeWei?.totalWei ? (Number(stats.feeWei.totalWei) / 1e18).toFixed(8) : 'n/a'} tBNB); mean ${stats.feeWei?.meanWei ?? 'n/a'}; median ${stats.feeWei?.medianWei ?? 'n/a'}; min ${stats.feeWei?.minWei ?? 'n/a'}; max ${stats.feeWei?.maxWei ?? 'n/a'} wei |`);
lines.push(`| Flow duration (create start to final tx) | ${formatStat(stats.flowDurationMs)} |`);
lines.push(`| Total with pre-encryption | ${formatStat(stats.totalWithPreEncryptionMs)} |`);
lines.push(`| Settlement finalization (settle/expire to finalizeSettlement) | ${formatStat(stats.settlementFinalizationMs)} |`);
lines.push(`| Resolution (decision/action to finalizeResolution) | ${formatStat(stats.resolutionMs)} |`);
const clean = stats.uninterruptedTiming ?? {};
lines.push(`| Uninterrupted flow duration (excluding resumed orders) | ${formatStat(clean.flowDurationMs)} |`);
lines.push(`| Uninterrupted total with pre-encryption | ${formatStat(clean.totalWithPreEncryptionMs)} |`);
lines.push(`| Uninterrupted settlement finalization | ${formatStat(clean.settlementFinalizationMs)} |`);
lines.push(`| Uninterrupted resolution | ${formatStat(clean.resolutionMs)} |`);
lines.push('');
lines.push(`Resumed scenario ids excluded from uninterrupted timings: ${(stats.timingOutageGapScenarioIds ?? []).length ? stats.timingOutageGapScenarioIds.map((id) => `\`${id}\``).join(', ') : 'none'}. Their timings include the pause between the first attempt and resume (RPC \`txpool is full\` congestion or a role gas top-up); the uninterrupted rows exclude them. Gas, HCU and fee statistics are unaffected.`);
lines.push('');
lines.push(`HCU limits for chain \`${evidence.fheConfig?.preset}\` were read on 2026-12-31 from the HCULimit contract and recorded in \`docs/EVIDENCE.md\` (Phase 0): \`getMaxHCUPerTx()\` = \`${evidence.fheConfig?.maxHCUPerTx ?? '20000000'}\`, \`getMaxHCUDepthPerTx()\` = \`${evidence.fheConfig?.maxHCUDepthPerTx ?? '5000000'}\`. They are not stored in the Phase 2 raw JSON. The largest observed Phase 2 values are global HCU \`${stats.hcuGlobal?.max ?? 'n/a'}\` and max depth \`${stats.hcuMaxDepth?.max ?? 'n/a'}\`, both below those limits.`);
lines.push('');
if (stats.slowestByGas?.length) {
  lines.push('| Slowest by gas | Order | Step | Tx | Gas | HCU | Max depth | ms |');
  lines.push('|---|---:|---|---|---:|---:|---:|---:|');
  for (const row of stats.slowestByGas) {
    lines.push(`| ${row.scenarioId} | ${row.orderId} | ${row.step} | ${txLink(row.txHash)} | ${row.gasUsed} | ${row.hcu ?? '-'} | ${row.maxHCUDepth ?? '-'} | ${row.durationMs ?? '-'} |`);
  }
  lines.push('');
}
if (stats.highestHCU?.length) {
  lines.push('| Highest HCU | Order | Step | Tx | HCU | Max depth | Gas | ms |');
  lines.push('|---|---:|---|---|---:|---:|---:|---:|');
  for (const row of stats.highestHCU) {
    lines.push(`| ${row.scenarioId} | ${row.orderId} | ${row.step} | ${txLink(row.txHash)} | ${row.hcu ?? '-'} | ${row.maxHCUDepth ?? '-'} | ${row.gasUsed} | ${row.durationMs ?? '-'} |`);
  }
  lines.push('');
}

lines.push('## 6. Per-scenario proofs');
lines.push('');
for (const order of orders) {
  lines.push(`### Scenario ${order.scenarioId} — \`${order.name}\` (order ${order.orderId ?? '-'})`);
  lines.push('');
  lines.push(`- **Status:** ${order.status}${order.statusFinal ? `; expected final \`${order.statusFinal}\`` : ''}; item \`${order.itemName}\`; order id \`${order.orderId}\`.`);
  lines.push(`- **Roles:** buyer \`${order.roles?.buyer}\` (${order.roles?.buyerRole}); supplier \`${order.roles?.supplier}\`; clerk \`${order.roles?.clerk}\` (${order.roles?.clerkRole}); driver \`${order.roles?.driver}\` (${order.roles?.driverRole}); auditor \`${order.roles?.auditor}\`.`);
  lines.push(`- **Deadlines (unix):** ${Object.entries(order.deadlines ?? {}).map(([key, value]) => `${key}=\`${value}\``).join(', ')}.`);
  const flags = flagSteps(order.steps);
  if (flags.length) {
    lines.push(`- **Public flag / proof-decryption records:** ${flags.map(([key, step]) => `\`${key}\`=${cell(JSON.stringify(step))}`).join('; ')}.`);
  }
  lines.push(`- **Timing:** flowMs=${order.flowDurationMs ?? '-'}, settlementFinalizationMs=${order.settlementFinalizationMs ?? '-'}, resolutionMs=${order.resolutionMs ?? '-'}, totalWithPreEncryptionMs=${order.totalWithPreEncryptionMs ?? '-'}${order.resumed ? `; resumed=${order.resumeCount ?? 0}; method=\`${order.timingMethod ?? 'unknown'}\`; ${cell(order.timingNote ?? '')}` : ''}.`);
  if (order.beforeReconstructedNote) lines.push(`- **Balance before reconstruction:** ${cell(order.beforeReconstructedNote)}.`);
  lines.push('');
  lines.push('| Field | Expected | Decrypted | Match |');
  lines.push('|---|---:|---:|---|');
  const expected = order.expected ?? {};
  const decrypted = order.decrypted ?? {};
  const fieldNames = new Set([...Object.keys(expected), ...Object.keys(decrypted)]);
  for (const name of fieldNames) {
    if (['funded', 'statusFinal', 'resolutionType'].includes(name)) continue;
    const exp = expected[name];
    const obs = decrypted[name];
    const display =
      exp !== undefined && obs !== undefined
        ? String(exp) === String(obs)
          ? 'yes'
          : 'NO'
        : obs === undefined
          ? 'expected-only'
          : 'decrypted-only';
    lines.push(`| ${name} | ${exp ?? '-'} | ${obs ?? '-'} | ${display} |`);
  }
  const balances = order.balances ?? {};
  if (balances.buyerAddress) {
    lines.push('');
    lines.push(`- **Balances:** buyer \`${balances.buyerAddress}\` ${balances.buyerBefore} -> ${balances.buyerAfter} (delta ${signed(balances.buyerDelta)}); supplier \`${balances.supplierAddress}\` ${balances.supplierBefore} -> ${balances.supplierAfter} (delta ${signed(balances.supplierDelta)}). Invariants: accounting=${order.invariants?.accountingOk}, resolutionSplit=${order.invariants?.resolutionSplitOk}, conservation=${order.invariants?.conservationOk}, valuesMatch=${order.invariants?.valuesMatchExpected}, guards=${order.invariants?.guardsOk}, allPassed=${order.invariants?.allPassed}.`);
  }
  if ((order.guards ?? []).length) {
    lines.push('');
    lines.push('| Guard check | Result | Details |');
    lines.push('|---|---|---|');
    for (const guard of order.guards) {
      const details = Object.entries(guard)
        .filter(([key, value]) => !['label', 'pass'].includes(key) && value !== undefined && value !== null && typeof value !== 'object')
        .map(([key, value]) => `${key}=${short(value, 100)}`)
        .join('; ');
      lines.push(`| ${cell(guard.label)} | ${guard.pass ? 'PASS' : 'FAIL'} | ${cell(details)} |`);
    }
  }
  const steps = txSteps(order.steps);
  if (steps.length) {
    lines.push('');
    lines.push('| Step | Tx hash | Block | Gas | HCU | Max depth | Undecoded | Duration ms | Status |');
    lines.push('|---|---|---:|---:|---:|---:|---:|---:|---|');
    for (const [stepName, step] of steps) {
      lines.push(
        `| ${stepName} | ${txLink(step.txHash)} | ${step.blockNumber} | ${step.gasUsed} | ${step.hcu?.globalHCU ?? '-'} | ${step.hcu?.maxHCUDepth ?? '-'} | ${step.hcu?.undecodedExecutorLogs ?? '-'} | ${step.durationMs ?? '-'} | ${step.status} |`,
      );
    }
  }
  if (order.error) lines.push('');
  if (order.error) lines.push(`- **Error:** ${cell(order.error)}`);
  lines.push('');
}

lines.push('## 7. Workarounds and limitations recorded honestly');
lines.push('');
const txGasPrices = [
  ...new Set(
    passOrders
      .flatMap((order) => Object.values(order.steps ?? {}))
      .map((step) => step?.effectiveGasPriceWei)
      .filter(Boolean),
  ),
];
lines.push(`- **RPC and gas price:** the final recorded batches (including all resumed scenarios and ACL checks) used \`${evidence.chain?.rpcUrl}\` for reads and sends with explicit gas price \`100000000\` wei; earlier batches used \`https://bsc-testnet-rpc.publicnode.com\` at \`50000000\` wei. PASS transactions in this evidence were therefore mined at effective gas prices ${txGasPrices.length ? txGasPrices.map((value) => `\`${value}\` wei`).join(' and ') : 'configured by env'}. Publicnode intermittently returned \`txpool is full\`, and the data-seed RPC rejected the lower 50,000,000 wei gas price (minimum 100,000,000 wei), which is why the final batches used data-seed at 100,000,000 wei. Sends use a bounded retry loop (25 attempts) and interrupted scenarios resume from saved evidence without recreating orders or paying twice. Chain 97 block times and the RPC read path were also affected by congestion. Prior top-level failures recorded while resuming: ${(evidence.previousFailures ?? []).length}.`);
lines.push('- **Pre-fund:** pre-fund step records are merged across resumed attempts (see the note in section 1). The buyer owns an extra 100,000 USDCMock underlying minted on resume; it is not part of any order escrow. The wrapped confidential pre-fund was a round 100,000 cUSDC, not an order value.');
lines.push('- **Buyer tBNB:** the buyer wallet was funded externally with testnet tBNB from a faucet; script-funded role wallets (pre-fund and top-ups below) were funded from the buyer wallet. Buyer tBNB was spent only on gas fees.');
const topUps = evidence.roleGasTopUps ?? [];
if (topUps.length) {
  lines.push(`- **Role gas top-ups:** before the resumed scenarios the script topped up low role gas balances from the buyer at the same 0.1 gwei gas price: ${topUps.map((topUp) => `${topUp.role} ${topUp.balanceBeforeWei} -> ${topUp.balanceAfterWei} wei (${topUp.sentWei} wei sent)`).join('; ')}. This fixed \`submitClerkCount\` reverting only because the clerk could not pay the gas price; the failing proof itself verified successfully once the clerk had gas.`);
} else {
  lines.push('- **Role gas top-ups:** none were needed in the recorded run.');
}
const pauseIds = stats.timingOutageGapScenarioIds ?? [];
lines.push(`- **Resumed timing:** ${pauseIds.length ? `scenario ids ${pauseIds.map((id) => `\`${id}\``).join(', ')} were resumed` : 'no scenario was resumed'} after RPC congestion or a low-gas balance; their flow, settlement and total timings are approximated from chain block timestamps and include the pause gap (flagged \`timingContainsRpcOutageGap\`). Uninterrupted medians exclude them.`);
const priorAclFailures = evidence.previousAclCheckFailures ?? [];
if (priorAclFailures.length) {
  const names = [...new Set(priorAclFailures.map((entry) => entry.errorName || entry.reason || 'unknown'))];
  lines.push(`- **Archived ACL-check script failures:** the first ACL-check pass failed with ${priorAclFailures.length} script-side error(s) (${names.join(', ')}) because \`dockAddress\` was not in scope in the check helper. Those failed check records are preserved in \`previousAclCheckFailures\` in raw evidence and were not counted as ACL denials; after fixing the scope bug the checks were rerun and only the rerun results below are counted.`);
}
lines.push(`- **Abandoned attempts:** ${abandoned.length} earlier scenario attempt(s) failed during RPC congestion and were archived in \`abandonedAttempts\` instead of being counted as PASS; see the abandoned-attempt table in section 2.${abandoned.length ? ` Scenario ids: ${abandoned.map((attempt) => `${attempt.scenarioId} (order ${attempt.orderId})`).join(', ')}.` : ''}`);
lines.push('- **Limits:** these are testnet deliveries with test money and script-derived ephemeral clerk/driver keys in memory only. The chain cannot verify physical dock contents; external cUSDCMock trust assumptions (pause/block/upgrade/observer) remain. Failed-transfer retry behavior was proven with the local mock token in Phase 1, not by injecting a live cUSDCMock failure. The live run covers normal successful transfers, zero-value transfers, underfunding, timeouts and count expiry; it does not inject live token reverts or partial transfers.');
lines.push('');

lines.push('## 8. Reproduction');
lines.push('');
lines.push('```bash');
lines.push('npm install');
lines.push('npm run compile');
lines.push('npm run phase0:local       # local mock preflight, not live evidence');
lines.push('npm run phase1:focused     # Phase 1 focused local mock suite, not live evidence');
lines.push('npm run phase1:reference   # Phase 1 fixed-seed 100-case local mock suite, not live evidence');
lines.push('npm run phase2:live        # live chain 97 deliveries, ACL attempts, statistics; writes docs/phase2-live-result.json');
lines.push('npm run phase2:verify      # Sourcify source + ABI verification; writes docs/phase2-verification.json');
lines.push('node scripts/phase2-proofs.mjs  # regenerate docs/proofs.md from raw evidence');
lines.push('```');
lines.push('');
lines.push('`npm run phase2:live` needs a git-ignored `.env` with throwaway testnet keys (`BUYER_PRIVATE_KEY`, `SUPPLIER_PRIVATE_KEY`, `AUDITOR_PRIVATE_KEY`, `OUTSIDER_PRIVATE_KEY`), `BSC_TESTNET_RPC_URL`, `BSC_TESTNET_CHAIN_ID=97`, `CUSDC_ADDRESS`, `USDC_ADDRESS`, optional `SEPOLIA_RPC_URL`; keys are never printed or committed. The final recorded batches used `BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545` and `PHASE2_GAS_PRICE_WEI=100000000`; earlier batches used publicnode at `50000000` wei, which intermittently returned `txpool is full`. `PHASE2_LIMIT=n` runs a prefix and resumes PASS entries; `PHASE2_FRESH=1` starts a fresh evidence file.');
lines.push('');

fs.writeFileSync(outputPath, `${lines.join('\n')}\n`);
console.log(`wrote ${outputPath} (${lines.length} lines; result ${evidence.result}; orders ${passOrders.length}/${orders.length})`);
