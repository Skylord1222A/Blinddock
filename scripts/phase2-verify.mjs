import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const EVIDENCE_PATH = path.join(ROOT, 'docs', 'phase2-live-result.json');
const RESULT_PATH = path.join(ROOT, 'docs', 'phase2-verification.json');
const BUILD_INFO_PATH = path.join(
  ROOT,
  'artifacts',
  'build-info',
  'solc-0_8_27-323e6cfc0b4e8f23d4aa0f54a894ae7530025cb7.json',
);
const ARTIFACT_PATH = path.join(ROOT, 'artifacts', 'contracts', 'BlindDock.sol', 'BlindDock.json');
const SOURCIFY_BASE = 'https://sourcify.dev/server';
const USER_AGENT = 'BlindDock-verify/1.0 (+https://github.com/SkyLord1222A/Blinddock)';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function canonicalAbi(abi) {
  return abi
    .map((entry) => {
      const inputs = (entry.inputs ?? []).map(
        (input) => `${input.type}${input.indexed ? ' indexed' : ''} ${input.name}`,
      );
      const outputs = (entry.outputs ?? []).map((output) => `${output.type} ${output.name}`);
      const state = entry.stateMutability ?? '';
      const name = entry.type === 'constructor' ? 'constructor' : entry.name;
      return `${entry.type}:${name}(${inputs.join(',')})->(${outputs.join(',')}) ${state}`;
    })
    .sort();
}

async function request(url, options = {}) {
  let lastError;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'User-Agent': USER_AGENT,
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(options.headers ?? {}),
        },
        signal: AbortSignal.timeout(60_000),
      });
      const text = await response.text();
      let body;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        body = text;
      }
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get('retry-after'));
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : attempt * 2000;
        console.log(`sourcify ${response.status}; waiting ${waitMs}ms before retry ${attempt + 1}/5`);
        await sleep(waitMs);
        lastError = new Error(`HTTP ${response.status}: ${typeof body === 'string' ? body : JSON.stringify(body)}`);
        continue;
      }
      return { status: response.status, body };
    } catch (error) {
      lastError = error;
      console.log(`sourcify request error (${attempt}/5): ${error.message}`);
      if (attempt < 5) await sleep(attempt * 2000);
    }
  }
  throw lastError ?? new Error('sourcify request failed');
}

async function main() {
  const evidence = loadJson(EVIDENCE_PATH);
  const buildInfo = loadJson(BUILD_INFO_PATH);
  const artifact = loadJson(ARTIFACT_PATH);

  const chainId = '97';
  const address = evidence.deployment.dockAddress;
  const creationTransactionHash = evidence.deployment.deployTxHash;
  const compilerVersion = buildInfo.solcLongVersion;
  const contractIdentifier = 'project/contracts/BlindDock.sol:BlindDock';
  const stdJsonInput = {
    language: buildInfo.input.language,
    sources: buildInfo.input.sources,
    settings: buildInfo.input.settings,
  };

  const result = {
    date: new Date().toISOString(),
    chainId: Number(chainId),
    address,
    creationTransactionHash,
    compilerVersion,
    contractIdentifier,
    buildInfoFile: path.relative(ROOT, BUILD_INFO_PATH).replace(/\\/g, '/'),
    artifactAbiEntries: artifact.abi.length,
    status: 'NOT_VERIFIED',
  };

  let verificationId = null;
  let submitStatus = null;
  let submitBody = null;

  console.log(`submitting ${contractIdentifier} on chain ${chainId} at ${address}`);
  const submit = await request(`${SOURCIFY_BASE}/v2/verify/${chainId}/${address}`, {
    method: 'POST',
    body: JSON.stringify({ stdJsonInput, compilerVersion, contractIdentifier, creationTransactionHash }),
  });
  submitStatus = submit.status;
  submitBody = submit.body;
  console.log(`submit HTTP ${submit.status}: ${JSON.stringify(submit.body)}`);
  if (submit.status === 202 && submit.body?.verificationId) {
    verificationId = submit.body.verificationId;
  } else if (submit.status === 409) {
    console.log('Sourcify reports already verified or duplicate verification; checking contract lookup');
  } else if (submit.status >= 400) {
    result.submitStatus = submit.status;
    result.submitBody = submit.body;
    result.error = 'verification submission rejected';
    fs.writeFileSync(RESULT_PATH, `${JSON.stringify(result, null, 2)}\n`);
    process.exitCode = 1;
    return;
  }

  if (verificationId) {
    result.verificationId = verificationId;
    const started = Date.now();
    let job;
    for (let poll = 1; poll <= 60; poll += 1) {
      const check = await request(`${SOURCIFY_BASE}/v2/verify/${verificationId}`);
      job = check.body;
      if (check.status !== 200) {
        throw new Error(`status poll HTTP ${check.status}: ${JSON.stringify(job)}`);
      }
      console.log(
        `poll ${poll}: completed=${job.isJobCompleted} match=${job.contract?.match ?? null} creation=${job.contract?.creationMatch ?? null} runtime=${job.contract?.runtimeMatch ?? null} error=${job.error?.customCode ?? 'none'}`,
      );
      if (job.isJobCompleted) break;
      if (Date.now() - started > 10 * 60 * 1000) break;
      await sleep(3000);
    }
    result.job = job;
    if (!job?.isJobCompleted) {
      result.error = 'verification job did not complete within 10 minutes';
      fs.writeFileSync(RESULT_PATH, `${JSON.stringify(result, null, 2)}\n`);
      process.exitCode = 1;
      return;
    }
    if (job.error) {
      result.error = {
        customCode: job.error.customCode,
        message: job.error.message,
        errorId: job.error.errorId,
        errorData: job.error.errorData,
      };
      fs.writeFileSync(RESULT_PATH, `${JSON.stringify(result, null, 2)}\n`);
      process.exitCode = 1;
      return;
    }
  }

  const lookup = await request(
    `${SOURCIFY_BASE}/v2/contract/${chainId}/${address}?fields=creationMatch,runtimeMatch,verifiedAt,abi`,
  );
  console.log(`lookup HTTP ${lookup.status}: ${JSON.stringify(lookup.body).slice(0, 800)}`);
  if (lookup.status !== 200) {
    result.lookupStatus = lookup.status;
    result.lookupBody = lookup.body;
    result.error = 'contract lookup failed';
    fs.writeFileSync(RESULT_PATH, `${JSON.stringify(result, null, 2)}\n`);
    process.exitCode = 1;
    return;
  }

  const remote = lookup.body;
  const remoteAbi = remote.abi ?? null;
  const localCanonical = canonicalAbi(artifact.abi);
  const remoteCanonical = remoteAbi ? canonicalAbi(remoteAbi) : [];
  const onlyLocal = localCanonical.filter((entry) => !remoteCanonical.includes(entry));
  const onlyRemote = remoteCanonical.filter((entry) => !localCanonical.includes(entry));

  result.contract = {
    match: remote.match ?? null,
    creationMatch: remote.creationMatch ?? null,
    runtimeMatch: remote.runtimeMatch ?? null,
    verifiedAt: remote.verifiedAt ?? null,
  };
  result.abi = {
    localEntries: artifact.abi.length,
    remoteEntries: remoteAbi ? remoteAbi.length : 0,
    exactCanonicalMatch: localCanonical.length === remoteCanonical.length && onlyLocal.length === 0 && onlyRemote.length === 0,
    onlyLocal,
    onlyRemote,
  };
  result.lookupUrl = `${SOURCIFY_BASE}/v2/contract/${chainId}/${address}`;
  result.submitStatus = submitStatus;
  if (submitBody && submitStatus !== 202) result.submitBody = submitBody;

  const verified =
    (result.contract.match === 'match' || result.contract.match === 'exact_match') &&
    (result.contract.creationMatch === 'match' || result.contract.creationMatch === 'exact_match') &&
    (result.contract.runtimeMatch === 'match' || result.contract.runtimeMatch === 'exact_match') &&
    result.abi.exactCanonicalMatch;

  result.status = verified ? 'VERIFIED' : 'NOT_VERIFIED';
  result.pass = verified;
  fs.writeFileSync(RESULT_PATH, `${JSON.stringify(result, null, 2)}\n`);
  console.log(
    `${result.status}: match=${result.contract.match} creation=${result.contract.creationMatch} runtime=${result.contract.runtimeMatch} abiExact=${result.abi.exactCanonicalMatch} local=${result.abi.localEntries} remote=${result.abi.remoteEntries}`,
  );
  if (!verified) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
