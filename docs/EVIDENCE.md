# BlindDock Phase 0 Gate Evidence

- **Date:** 2026-12-31. Machine-clock ISO times below ran about 7 minutes ahead of the relayer and chain; the relayer HTTP `Date` header and BSC block timestamps are the network references.
- **Scope:** Phase 0 gate only. This is **not** Phase 1 approval and does not claim the full BlindDock contract, truth table or UI exists.
- **Final run commit:** `d5348f3566591251ae5db3244c10788f5744733b` (`git.trackedDirty: false`).
- **Final result:** **PASS** on live BSC testnet (chain 97) using real Zama FHE host contracts and the live cUSDCMock token.
- **Raw evidence:** `docs/phase0-live-result.json` (final PASS run), `docs/phase0-live-attempt1-clock-skew.json`, `docs/phase0-live-attempt2-balance-absolute.json` (earlier failed attempts, kept below).
- **Local mock preflight:** `npm run phase0:local` passed (1 test). It uses `contracts/mocks/MockConfidentialToken.sol`, is labelled mock, and is **not** gate evidence.

## 1. What the live gate proved

The gate contract `BlindDockGate` received four separate encrypted `euint64` inputs under one input proof:

| Input | Plaintext test value | Unit |
|---|---:|---|
| `orderedQty` | 100 | whole items |
| `clerkCount` | 92 | whole items |
| `driverCount` | 92 | whole items |
| `unitPrice` | 10,000,000 | token base units per item (6 decimals, i.e. 10 cUSDC) |

It computed `min(orderedQty, clerkCount, driverCount)` and `lowestQty * unitPrice` entirely with FHE (`FHE.min`, `FHE.mul`), then called cUSDCMock `confidentialTransfer(supplier, payment)`. There was no branch or `require` on any encrypted value.

Live results:

| Check | Result |
|---|---|
| Lowest quantity (decrypted by buyer, supplier and auditor) | `92` |
| Payment amount `92 * 10,000,000` | `920,000,000` base units = 920 cUSDC |
| `confidentialTransfer` returned `transferred` handle clear value | `920,000,000` |
| Supplier cUSDC balance handle before -> after -> delta | `1,840,000,000` -> `2,760,000,000` -> `+920,000,000` |
| Buyer / supplier / auditor decryption of gate handles | All succeeded and returned 92 / 920,000,000 / 920,000,000 |
| Outsider decryption of `payment` | Failed: `NotEntitledError` / `NOT_ENTITLED` in 895 ms |
| `executed` flag after run | `true` |

The supplier already held 920 cUSDC from earlier failed-attempt transactions, so the live proof uses the **balance delta**, not an absolute balance. The 5,000 cUSDC pre-funding was a round amount, not the order value (order value was 1,000 cUSDC).

## 2. Final passing run (attempt 3)

- **Run window (machine clock ISO):** `2026-12-31T01:58:13.122Z` to `2026-12-31T01:59:19.725Z`
- **Run block timestamp:** `1798681900` (2026-12-31T01:51:40Z network time)
- **Chain / RPC:** chain `97`, `https://data-seed-prebsc-1-s1.bnbchain.org:8545`
- **Gate contract:** `0x07f5457d18fe92c4f4159f98f040eb6f0fef6dc3`
- **Buyer / deployer:** `0x4756e3a5348238138ECa8A82d02a7E9fFB461559`
- **Supplier:** `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`
- **Auditor:** `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`
- **Outsider:** `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B`
- **Buyer tBNB before run:** `0.0194942273` tBNB (`19494227300000000` wei)

### Transactions

All transactions returned status `success`, effective gas price `100,000,000` wei (0.1 gwei).

| Step | Tx hash | Block | Gas used | Fee (wei) |
|---|---|---:|---:|---:|
| Deploy `BlindDockGate` | `0xd50c9a001ff2ee0f82d1c35d9d194c106c04a580e5e72b821b7c5a7632327ccc` | 151600098 | 931,692 | 93,169,200,000,000 |
| Mint 5,000 USDCMock to buyer | `0x53ccf9c0f4050b72062a1456cbbc1c905f3dc6b2a02cb43e48ad54905dd42d49` | 151600105 | 52,587 | 5,258,700,000,000 |
| Approve cUSDC wrapper | `0xd02208e5e2bb18fa5ec1ec8a89545afe347ff844412c823f07ddb3fcde02cba8` | 151600110 | 46,904 | 4,690,400,000,000 |
| Wrap 5,000 USDCMock -> cUSDC to gate | `0x884691be134501863d4945d04495b46f494446ef9a2e83e58056c8abfea2c31b` | 151600114 | 376,973 | 37,697,300,000,000 |
| `run` (FHE min/mul + cUSDC transfer) | `0xe204b4a980b3707e8074d76dbc9827f712c9a117ff1a853bdd8d947be813f06d` | 151600175 | 1,107,997 | 110,799,700,000,000 |

Total gas fees for the five transactions: `251,615,300,000,000` wei = `0.0002516153` tBNB.

### Off-chain encryption

- `@zama-fhe/sdk` batch `sdk.encrypt` with 4 `euint64` values: **25,490 ms**, input proof **326 bytes**.
- Input handles in result: `0xcfaa...610500`, `0xc6af...610500`, `0xa144...610500`, `0xb29c...610500`.
- Output handles: `lowestQty = 0xe329e273e025737ea80b967e7b7a8ed4268e62a645ff00000000000000610500`, `payment = 0x1d45369287234f8601c6ff67b8b474314d84e148d3ff00000000000000610500`, `transferred = 0x587667fab42aac8f89d920783aad42e63b31ded54eff00000000000000610500`.

### Gas / HCU fit

Measured from the `run` transaction receipt (`run` took 1,620 ms from send to receipt in this environment):

| Executor event | Count | HCU each | Subtotal |
|---|---:|---:|---:|
| `VerifyInput` | 4 | 0 | 0 |
| `FheMin` | 2 | 219,000 | 438,000 |
| `FheMul` | 1 | 596,000 | 596,000 |
| `FheGe` | 1 | 152,000 | 152,000 |
| `FheSub` | 1 | 162,000 | 162,000 |
| `FheIfThenElse` | 2 | 55,000 | 110,000 |
| `TrivialEncrypt` | 1 | 32 | 32 |
| `FheAdd` | 1 | 162,000 | 162,000 |
| **Total** | **13 executor logs** | | **1,620,032 HCU** |

- Max HCU depth: **1,403,000**.
- Undecoded executor logs: **0**.
- Limits read from BSC testnet `HCULimit` at `0x7bDfa66E82659de3e47C6bc69E97B82f7142441E` on 2026-12-31: `getMaxHCUPerTx()` = **20,000,000**; `getMaxHCUDepthPerTx()` = **5,000,000**; version `HCULimit v0.5.0`.
- Usage: 1,620,032 / 20,000,000 = **8.1%** of per-tx HCU; 1,403,000 / 5,000,000 = **28.1%** of max depth.
- The gate's own FHE work is 2 × `FheMin` + 1 × `FheMul` = 1,034,000 HCU; the remaining events come from cUSDCMock's encrypted balance update path.

### Authorized and unauthorized decryption

| Actor | Handles requested | Clear values (lowest / payment / transferred) | Time |
|---|---|---|---:|
| Buyer | 3 gate handles | 92 / 920,000,000 / 920,000,000 | 10,354 ms |
| Supplier | 3 gate handles | 92 / 920,000,000 / 920,000,000 | 5,080 ms |
| Auditor | 3 gate handles | 92 / 920,000,000 / 920,000,000 | 4,307 ms |
| Supplier (cUSDC balance) | before and after balance handles | 1,840,000,000 -> 2,760,000,000 (delta 920,000,000) | 3,899 ms |
| Outsider | `payment` | **Denied** — `NotEntitledError` (`NOT_ENTITLED`), 895 ms | 895 ms |

Outsider error text: `Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x1d4536...610500 on contract 0x07F5457d18Fe92c4F4159F98F040Eb6f0fEf6dc3. ... the account needs an on-chain ACL grant ...`

## 3. Versions, addresses and compiler config

### Exact installed versions (measured 2026-12-31)

| Component | Version |
|---|---|
| Node.js / npm | `v26.13.1` / `11.20.0` (Windows 10.0.19045 x64) |
| Hardhat | `3.25.0` |
| `@fhevm/hardhat-plugin-v3` | `0.14.2` |
| `@fhevm/solidity` | `0.14.9` |
| `encrypted-types` | `0.0.4` |
| `@fhevm/sdk` (top-level devDependency) | `0.14.9` |
| `@zama-fhe/sdk` (high-level SDK used in live script) | `3.10.0` |
| `@fhevm/sdk` nested under `@zama-fhe/sdk` (used at runtime by it) | `0.13.9` |
| `viem` | `2.58.18` |
| `dotenv` | `18.0.10` |
| `solc` (from build info) | `0.8.27+commit.40a35a09` |

Solidity settings in `hardhat.config.ts`: `version: 0.8.27`, `evmVersion: 'cancun'`, optimizer enabled with `runs: 200`.

### Chain 97 / Zama addresses used

| Item | Address / value |
|---|---|
| Chain id | `97` (BSC testnet) |
| Zama gateway chain id | `10901` |
| Relayer | `https://relayer.testnet.zama.org` |
| ACL | `0x9Adac873Ae2f737AF011f0778305Cff0B220ac36` |
| FHEVM executor | `0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08` |
| HCU limit contract | `0x7bDfa66E82659de3e47C6bc69E97B82f7142441E` |
| Input verifier | `0xDd378841F0125656b97818d9d371e1027Df4c424` |
| KMS verifier | `0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB` |
| Input verification verifying contract | `0x483b9dE06E4E4C7D35CCf5837A1668487406D955` |
| Decryption verifying contract | `0x5D8BD78e2ea6bbE41f26dFe9fdaEAa349e077478` |
| Protocol registry | `0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43` |
| Key-verification chain | Sepolia `11155111`, key-verification contract `0x77389113d7000EcBCfc2bDed57202f5f46109934` |
| **RPC overrides used by script** | BSC: `https://data-seed-prebsc-1-s1.bnbchain.org:8545` (preset default `https://bsc-testnet.bnbchain.org`); Sepolia key verification: `https://sepolia.drpc.org` (preset default `https://ethereum-sepolia-rpc.publicnode.com` returns HTTP 403 from this machine) |

The Sepolia override keeps the preset key-verification contract and addresses unchanged; only the RPC transport URL was changed.

### cUSDCMock observed live

| Field | Observed value |
|---|---|
| Address | `0xbD875FBC6048461f703691793049Da082CeF9e78` |
| `symbol()` / `decimals()` / `rate()` | `cUSDCMock` / `6` / `1` |
| `underlying()` | `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC` (USDCMock) |
| Live calls that succeeded | `wrap(gate, 5,000,000,000)`; `confidentialTransfer(supplier, payment)`; `confidentialBalanceOf(supplier)` |

Earlier source inspection (Sourcify match) recorded cUSDCMock's implementation as `0xc2200ccdb8900a7678f0223528536332c2496795`, compiled with FHEVM `0.13.0` / OZ confidential `0.5.3`. That is a version skew relative to our `0.14.9` build. The live `wrap` and `confidentialTransfer` calls succeeded, but the skew remains a risk to re-check in Phase 1/2.

### Token semantics relied on (read from verified cUSDCMock source; not all exercised live)

- `confidentialTransfer` computes `transferred = select(success, amount, 0)`; insufficient balance moves 0 without reverting, and there is no zero-amount revert. The gate uses the returned `transferred` handle; it does not assume the requested amount moved.
- Live gate used the returned `transferred` handle and decrypted `920,000,000`, matching `payment`.
- Underfunded/zero-value confidential transfer was **not** exercised by this live gate; only the Happy-path live transfer above is gate evidence. Phase 1 must test the failed-funding and zero-value cases live.

## 4. All failures and corrections

### Initial preflight (no transaction)

`docs/phase0-live-result.json` originally recorded a preflight stop because the buyer had 0 tBNB. Buyer `0x4756...1559` was funded with 0.02 tBNB and the live runs proceeded. No tx was sent in that preflight.

### Attempt 1 — decryption permit rejected as future timestamp (on-chain steps succeeded)

- **Window:** `2026-12-31T01:28:42.807Z` to `2026-12-31T01:29:53.431Z` (machine clock)
- **Gate:** `0xd08ad6ab5ffd2f066d3e7d33c5371e66c8bf5ae5` (attempt 1)
- **Txs (all status success):**
  - deploy `0xf24e76c234f0c7866397d86273ea45d8229f007ad0db56d70f8f517ca3ec4361` (931,692 gas)
  - mint `0xd0d670e31b68c127c02c0546746c9fb07a04caf1f00fedc21042e259e51cde2b` (52,587 gas)
  - approve `0xd1489533829570699efceb74caa9b4b7748118f385c68e0a034a97378b5e8566` (46,904 gas)
  - wrap `0x816b81c1c724accbecc9f9b1762cceae413ced6514cad28820a2dfb4ee94a56a` (376,973 gas)
  - run `0xfe018649c500d3fa8529bb93c3ac4b41f044c4072bd86e349f1446a08b4b1336` (1,133,410 gas, HCU 1,620,064, max depth 1,403,000, 14 executor logs, 0 undecoded)
- **Failure:** first buyer user-decrypt call failed with `NoCiphertextError` / `NO_CIPHERTEXT`: relayer `/v2/user-decrypt` returned HTTP 400 `validation_failed`, field `requestValidity`: **"Timestamp must not be in the future"**.
- **Root cause:** local machine clock was about 7m12s ahead of the relayer HTTP `Date` header (and about 7m14s ahead of BSC block time). The SDK signs `startTimestamp = Date.now()`.
- **Fix:** `alignSdkClock` in `scripts/phase0-live.mjs` reads the relayer HTTP `Date` header (fallback: latest block timestamp), shifts `Date.now` backward only when local time leads the reference, and records `clockSync` in evidence. Re-verified separately against the attempt-1 gate: buyer, supplier and auditor decrypted `92 / 920,000,000 / 920,000,000`; supplier balance decrypted to `920,000,000`; outsider failed with `NotEntitledError`.
- **Other defect found:** the script wrote evidence but did not exit because SDK handles kept Node alive; the shell killed it at the 600s limit. Fixed by explicitly exiting after evidence is written and flushed.
- **Raw evidence:** `docs/phase0-live-attempt1-clock-skew.json`.

### Attempt 2 — script compared supplier balance to an absolute value

- **Commit:** `4dcbbecf223a03631792a54482e9e7eac0102a62`
- **Window:** `2026-12-31T01:56:15.513Z` to `2026-12-31T01:57:26.658Z` (machine clock)
- **Gate:** `0x4e65dce66e08428117daae4174b11ba004d81fed` (attempt 2)
- **Txs (all status success):**
  - deploy `0x7aa57c105357e04f64e35a99c354dbceedae49503127562694ba622ecf52349b` (931,692 gas)
  - mint `0xf0a7b16630663a1fdca1cbfa4f386d09b7f7d7dc35d3e0c676b1c2a9a808a71e` (52,587 gas)
  - approve `0x6c57048cb6a2e44a72b6d58f4dcb2297d29bb15def9dd18f0cc7a12c7fcbfacb` (46,904 gas)
  - wrap `0xbf834907296622279b9728db877ec489b02d131bc42b8251696ca670f898b1d4` (376,969 gas)
  - run `0xe2b9434315bc7a7d3705b3de0cec4909089ea9eb77cfa285c8b6652a659b10a6` (1,108,009 gas, HCU 1,620,032, max depth 1,403,000)
- **What passed:** clock-aligned decryption for buyer (`92 / 920,000,000 / 920,000,000`, 8,014 ms), supplier (`5,045 ms`) and auditor (`4,215 ms`).
- **Failure:** script assertion `Supplier cUSDC balance 1840000000 != 920000000`. The supplier already had 920,000,000 from attempt 1, and attempt 2 added another 920,000,000, so absolute balance was 1,840,000,000.
- **Fix:** map `confidentialBalanceOf(supplier)` handles before and after `run` and assert `after - before == 920,000,000`. Recorded before/after/delta.
- **Raw evidence:** `docs/phase0-live-attempt2-balance-absolute.json`.

### Attempt 3 — final PASS

Commit `d5348f3566591251ae5db3244c10788f5744733b`, gate `0x07f5457d18fe92c4f4159f98f040eb6f0fef6dc3`, tx hashes and results in sections 1–2. Raw evidence: `docs/phase0-live-result.json`.

## 5. Local mock preflight (not gate evidence)

- Command: `npm run phase0:local` (`hardhat test test/BlindDockGate.ts`).
- Result: `1 passing (1 nodejs)` in ~2.1 s (rerun after the fix below).
- Uses `MockConfidentialToken.sol` on the Hardhat cleartext mock network, which is **not** real ERC-7984 and does not prove live FHE execution. It only checks compile, batched 4-input mock encryption, encrypted min/mul, ACL allow/transient semantics, returned transferred handling, and outsider denial locally.
- **Failure seen and fixed during final cleanup:** the mock preflight failed with `CleartextErrorStartTimestampInFuture` because the cleartext mock KMSVerifier rejects a permit whose `startTimestamp` leads the local chain timestamp (same machine clock skew as attempt 1). The test now shifts `Date.now` backward 60 s for the mock helper; rerun passed. This workaround affects only the local mock test.
- Live proof in this file does **not** depend on the mock token.

## 6. Reproduce

```bash
# Node >= 22.23.4 (measured with v26.13.1, npm 11.20.0)
npm install
npm run compile
npm run phase0:local      # local mock preflight, NOT live evidence
npm run phase0:live       # live BSC testnet gate; writes docs/phase0-live-result.json
```

`npm run phase0:live` needs a git-ignored `.env` (never committed) with:

- `BSC_TESTNET_RPC_URL`, `BSC_TESTNET_CHAIN_ID` (97)
- `BUYER_PRIVATE_KEY`, `SUPPLIER_PRIVATE_KEY`, `AUDITOR_PRIVATE_KEY`, `OUTSIDER_PRIVATE_KEY` (throwaway testnet keys only)
- `CUSDC_ADDRESS`, `USDC_ADDRESS`
- optional `SEPOLIA_RPC_URL` (defaults to `https://sepolia.drpc.org`)

The buyer wallet needs tBNB for gas (0.02 tBNB funded all attempts here). The live script deploys a fresh gate each run, pre-funds the new gate with a round 5,000 cUSDC, and asserts the supplier balance delta, so it can be rerun against an existing supplier balance.

## 7. Limits and open risks

- This is a one-shot Phase 0 gate, not the product contract: no order state machine, no per-role minimal ACL (the gate intentionally allows buyer, supplier and auditor to all three handles), no clerk/driver isolation, no truth table, no timeouts, no auditor award flow, no failure-path accounting, no frontend, and no source verification of the gate on BscScan yet.
- Test values only (100 / 92 / 92 items, 10 cUSDC unit price); no real funds or users.
- cUSDCMock source/implementation is compiled on a different FHEVM line (0.13.0 / OZ confidential 0.5.3) than our 0.14.9 contracts. Live `wrap`, `confidentialTransfer` and balance decryption worked; watch for version skew on other token functions.
- BSC testnet preset's Sepolia key-verification RPC (`ethereum-sepolia-rpc.publicnode.com`) returned HTTP 403 from this machine; the script overrides only that RPC URL to `https://sepolia.drpc.org` while keeping the Zama key-verification contract/addresses unchanged.
- This machine's clock led the relayer by ~7m12–14s. The live script compensates by shifting SDK `Date.now` backward (with a 60 s safety margin) only when needed. This is a test-harness workaround, not a product feature; frontend/Phase 2 flows must not assume local clock accuracy.
- Live decryption timing (4–10 s per role in this environment) and relayer availability are external dependencies; `sdk.encrypt` took 25–41 s.
- High-level `@zama-fhe/sdk@3.10.0` ran its nested `@fhevm/sdk@0.13.9` at runtime; top-level `@fhevm/sdk@0.14.9` is also installed. Re-check SDK compatibility before Phase 2/3.
- At Phase 0 completion no Phase 1 work had started; Phase 1 local mock results are recorded in section 8 below.

## 8. Phase 1 local mock evidence (2026-12-31) — NOT live / NOT real FHE

- **Note:** this section records the first Phase 1 local mock run. Section 9 below records the settlement/resolution transfer-retry fix and supersedes the parts of this section that describe immediate final resolution or `heldAmount = E - P - R`.
- **Scope:** Phase 1 contract and local mock tests only. Phase 0 sections above are unchanged. No Phase 2 deployment or live delivery run has happened.
- **Contract commit:** `113648a9226c6b38eb56ff2c228d22a058e2ef14` (`Implement BlindDock encrypted order and settlement contract`).
- **Test/harness commit:** `6ea3054779bf8eca2c62ca63ff30005c258f577a` (`Add Phase 1 local mock harness, focused suite, and 100-case reference suite`).
- **Build:** Solidity `0.8.27`, `evmVersion: cancun`, optimizer enabled `runs: 200`. Deployed bytecode `17,094` bytes, init code `18,586` bytes (both below EIP-170 `24,576`).
- **Environment:** Hardhat 3 cleartext mock network with `@fhevm/hardhat-plugin-v3@0.14.2` and the local `contracts/mocks/MockConfidentialToken.sol`. The mock token is not ERC-7984 and the cleartext network does not execute real Zama FHE. `Date.now` is shifted backward 60 s only inside the local mock tests to match chain time.
- **Result:** **PASS local mock only.** `npx eslint .` and `npm run build:ts` pass. `prettier --check` still reports pre-existing formatting issues (including `docs/EVIDENCE.md` and the raw Phase 0 JSON evidence, which was intentionally not reformatted), so full `npm run lint` is not claimed green.

### Focused suite and Phase 0 local preflight

Command:

```bash
npx hardhat test test/BlindDock.ts test/BlindDockGate.ts
```

Result: `14 passing (14 nodejs)` — 13 Phase 1 focused tests plus the Phase 0 local mock preflight. Raw output: `docs/phase1-focused-output.txt`.

The 13 focused local mock tests cover:

- exact 100/100 counts at 10 cUSDC with duplicate, wrong-wallet and double-settle guards;
- agreed shortage 92/92 with unused escrow refunded;
- counts disagree 92/95: held `3` items / `30,000,000` base units, supplier accepts held;
- missing driver count: holds `billable`, never settles on the single clerk count, auditor award `92` splits `920,000,000` supplier / `80,000,000` buyer;
- missing both counts with billed `80`: refunds `200,000,000`, holds `800,000,000`, auditor award `50`;
- auditor timeout on `1 @ 3` base units: supplier `1`, buyer `2` (odd base unit to buyer);
- supplier never accepts / accepts and never dispatches: full refund and idempotent `retryRefund`;
- zero-value transfers and overbilled settlement;
- underfunded `poorBuyer` explicit `FailedFunding` without touching another order's escrow;
- out-of-range encrypted quantity/price clamped to zero and `FailedFunding`;
- operator prerequisite and create/accept guards;
- stored public-flag proof verification: valid proof accepted; dummy proof, wrong boolean, and proof copied from another order's handle rejected for both funding and settlement flags;
- minimum ACL before and after dispute: clerk/driver only own count; buyer/supplier cannot decrypt blind counts; auditor sees dispute records only after `Disputed` and never `paidOut`/`refundedOut`; outsider denied.

### Fixed-seed 100-case reference suite

Command:

```bash
npm run phase1:reference
# equivalent: npx hardhat test test/BlindDockReference.ts
```

Result: `1 passing (1 nodejs)` in `154,048 ms`. Seed `0xb11d0c`; default case count `100` (not set through environment in this run). Exact raw output: `docs/phase1-mock-reference-output.txt`.

Summary printed by the run:

```text
[mock reference] PASS seed=0xb11d0c stats={"cases":100,"invalidRange":4,"underfunded":6,"funded":90,"bothPresent":60,"missingClerk":10,"missingDriver":10,"missingBoth":10,"settled":23,"resolvedSupplierAccept":21,"resolvedAuditorAward":23,"resolvedTimeout":23,"zeroHeld":23}
```

Each case compares the encrypted contract output against a plaintext reference and asserts:

- `escrow`, `billable`, `accepted`, `heldQty`, `heldAmount`, `paidOut`, `refundedOut` match the reference;
- when held, `awardedQty`, `resolutionToSupplier`, `resolutionToBuyer` match the reference;
- accounting invariants `paidOut + refundedOut + heldAmount = escrow` and (when held) `resolutionToSupplier + resolutionToBuyer = heldAmount`;
- actual mock-token balance delta matches the supplier's final expected payout and the buyer's net outflow on every funded case;
- invalid-range and underfunded cases decrypt zero result handles and leave buyer/supplier token balances unchanged.

The 90 funded reference cases exercise: 60 with both counts present, 10 missing clerk, 10 missing driver, 10 missing both counts; among them 23 `Settled` with zero held, 21 supplier accepts held, 23 auditor awards, and 23 auditor timeouts. Truth table, guards and privacy notes: `docs/TRUTH_TABLE.md`.

### What this local mock evidence does NOT prove

- It does not prove real Zama FHE execution, live cUSDCMock `confidentialTransferFrom`/operator behavior, live zero/insufficient transfer return values, gateway proof verification on BSC testnet, gas/HCU costs, or live ACL denial. Those are Phase 2 work on chain 97.
- The mock token was extended with local-only `setOperator`/`isOperator` and `confidentialTransferFrom` helpers to exercise the contract's operator flow; it remains a local mock.
- External token failure modes (cUSDCMock owner pause/block/upgrade/observer) are trust assumptions; `heldAmount` always tracks actual remaining contract escrow, and `retryRefund` covers failed-funding/cancelled refunds only. These belong in the Phase 4 threat model.
- No Phase 2 deployment has started.

## 9. Phase 1 retry-fix local mock evidence (2027-01-01) — NOT live / NOT real FHE

- **Scope:** fixes Phase 1 final-resolution and settlement transfer handling. No Phase 2 deployment, live script, live delivery or live proof verification has started.
- **Base Phase 1 commits:** contract `113648a9226c6b38eb56ff2c228d22a058e2ef14`; tests/harness `6ea3054779bf8eca2c62ca63ff30005c258f577a`; docs `6efa088`. **Retry-fix code/test commit:** `fb83466423e3db6c1140cf85e08140915b6d9056` (`Add retryable settlement and resolution transfers with completion proof gating`); documentation is committed separately after it.
- **Build:** Solidity `0.8.27`, `evmVersion: cancun`, optimizer enabled `runs: 200`. Deployed bytecode `18,992` bytes, init code `20,498` bytes (both below EIP-170 `24,576`).
- **Environment:** Hardhat 3 cleartext mock network with `@fhevm/hardhat-plugin-v3@0.14.2` and the local `contracts/mocks/MockConfidentialToken.sol`. The mock token is not ERC-7984 and the cleartext network does not execute real Zama FHE. Local tests shift `Date.now` backward 3,600 s so the mock KMS `startTimestamp` stays behind the simulated chain time; this is a local test-harness clock workaround only.
- **Local-only failure injection:** `MockConfidentialToken.setTransferFailure(uint8 mode, uint256 count, address recipient)` with mode `1` returning an encrypted zero moved amount and mode `2` reverting for a matching recipient; `clearTransferFailure()` clears it. These controls exist only on the local mock to test external token failure; they are not a production token API and this is not live evidence.
- **Design implemented:** settlement `settle`/`expireCounts` now store fixed encrypted targets (`payRequest`, `refundRequest`, `heldAmount = heldReq`), use `_trySend` (revert caught as encrypted zero; zero returned stored as zero), and track cumulative actual `paidOut`/`refundedOut`. `retrySettlementTransfers(orderId)` is permissionless while `SettlementPending` before completion, takes no amount/recipient argument, sends only encrypted outstanding `payRequest - paidOut` and `refundRequest - refundedOut` to fixed supplier/buyer, and updates completion flag `(paidOut == payRequest) && (refundedOut == refundRequest)`. `finalizeSettlementTransfers(orderId, complete, proof)` verifies the public completion proof and requires `complete == true`; on success it marks transfers done and replaces the flag with the public held flag `heldAmount > 0`. `finalizeSettlement` then verifies that held flag proof and moves to `Disputed` or `Settled`. It reverts before transfers are done.
- **Resolution design:** `supplierAcceptHeld`, `auditorAward` and `resolveAuditorTimeout` fix encrypted targets (`awardedQty`, `resolutionToSupplier`, `resolutionToBuyer`) and resolution type, attempt both transfers through `_trySend`, track internal cumulative `resolutionPaidSupplier`/`resolutionPaidBuyer`, set a public completion flag, and enter new status `ResolutionPending = 11` (appended; statuses `0..10` unchanged) instead of `Resolved`. `retryResolution(orderId)` is permissionless, accepts no amount/recipient parameter, sends only encrypted outstanding `target - paid` to the same fixed recipients, and never changes decided amounts or recipients. `finalizeResolution(orderId, complete, proof)` verifies the completion proof, requires `complete == true`, then sets `Resolved` and emits `DisputeResolved(orderId, resolutionType)`. A failed/zero/reverted/partial transfer therefore leaves the order retryable, not final.
- **Public surface/privacy:** no new getters, handle kinds or events; `getOrderHandle` remains kinds `0..16`. Kind `16` (`settlementFlag`) is reused sequentially as the current public boolean completion/held flag. Only booleans become publicly decryptable; never quantities, prices or amounts. Error strings contain no amounts. Retry functions expose no way to change recipients or amounts; decision functions remain role/status/deadline guarded.
- **Result:** **PASS local mock only.** `npx eslint .` and `npm run build:ts` pass. `prettier --check` still reports pre-existing formatting issues (including `docs/EVIDENCE.md` and raw Phase 0 JSON evidence, intentionally not reformatted), so full `npm run lint` is not claimed green.

### Focused suite and Phase 0 local preflight

Command:

```bash
npx hardhat test test/BlindDock.ts test/BlindDockGate.ts
```

Result: `20 passing (20 nodejs)` — 19 Phase 1 focused local mock tests plus the 1 Phase 0 local mock preflight. Raw output: `docs/phase1-focused-output.txt`. (`npm run phase1:focused` runs only `test/BlindDock.ts`: `19 passing (19 nodejs)`.)

The 13 original focused tests still pass with the two-stage settlement proof and final resolution proof flows. The 6 new focused tests cover every final-resolution and settlement transfer path:

- **Settlement supplier pay zero-return:** counts 92/95 make supplier pay `920,000,000`, buyer refund `50,000,000`, held `30,000,000`. The mock token returns zero to supplier only on the first attempt. `settle` leaves `SettlementPending`, `paidOut=0`, `refundedOut=50,000,000`, completion proof false; completion proof false/true mismatch and premature `finalizeSettlement` revert. Retry by an outsider sends only the encrypted `920,000,000` outstanding supplier difference; a second retry before finalization sends zero and balances do not change; finalization uses the completion proof then held proof to reach `Disputed` and supplier-accept resolution; final balances match supplier `+920,000,000`, buyer `-920,000,000`.
- **Settlement refund zero-return with successful supplier pay:** supplier pay succeeds (`920,000,000`) and buyer refund returns zero (`0` moved). Order stays `SettlementPending` with completion proof false. Retry by outsider sends only the `50,000,000` outstanding refund and never pays the supplier again; completion finalization and supplier-accept resolution produce the reference final balances.
- **Count-expiry refund revert:** missing driver count with billed `80` holds `800,000,000`, refund target `200,000,000`. The mock token reverts for the buyer refund on `expireCounts`; the catch leaves `SettlementPending`, `refundedOut=0`, and completion false. A retry while the revert is still armed remains pending with zero moved. After clearing the failure, retry sends `200,000,000` once, a second retry does not double pay, finalization reaches `Disputed`, auditor award `50` splits `500,000,000` supplier / `300,000,000` buyer, and final balances match the plaintext reference (supplier `+500,000,000`, buyer `-500,000,000`).
- **Supplier-accept zero-transfer resolution:** held `30,000,000`; mock token returns zero to buyer on the first resolution transfer. `supplierAcceptHeld` enters `ResolutionPending`, not `Resolved`; decided targets stay `awardedQty=0`, `resolutionToSupplier=0`, `resolutionToBuyer=30,000,000`; balances do not include the held payout. False completion proof, replay of `supplierAcceptHeld`, and `auditorAward` after the decision all revert. Retrying via outsider sends `30,000,000` once, a second retry does not double pay, targets stay unchanged, and `finalizeResolution` with the true proof reaches `Resolved`; final balances match the reference.
- **Auditor-award double zero-transfer resolution:** held `30,000,000`; mock token returns zero for both transfers on the first attempt. `auditorAward(2)` fixes `awardedQty=2`, supplier target `20,000,000`, buyer target `10,000,000`, and enters `ResolutionPending` with completion false and no balance movement. Retry by outsider sends both outstanding targets once; second retry before finalization moves nothing; targets stay unchanged; finalization reaches `Resolved`; final balances match supplier `+940,000,000`, buyer `-940,000,000` from before the order.
- **Auditor-timeout double revert resolution:** odd order `1 @ 3` base units, held `3`, targets supplier `1`, buyer `2` (floor split, odd unit to buyer). Both timeout transfers revert on the first attempt; order stays `ResolutionPending` with no movement; a retry while failure remains armed stays pending. After clearing the failure, retry sends supplier `1` and buyer `2` once; second retry moves nothing; finalization reaches `Resolved`; final balances match buyer `-1`, supplier `+1` from before the order.
- Existing proof/ACL tests were updated for the sequential completion and held proofs: stale/dummy/wrong proofs are rejected; auditor still cannot decrypt `paidOut`/`refundedOut` or held records before `Disputed`; only buyer/supplier/auditor can decrypt resolution result handles.

### Fixed-seed 100-case reference suite

Command:

```bash
npm run phase1:reference
# equivalent: npx hardhat test test/BlindDockReference.ts
```

Result: `1 passing (1 nodejs)` in `140,866 ms`. Seed `0xb11d0c`; default case count `100` (not set through environment in this run). Exact raw output: `docs/phase1-mock-reference-output.txt`.

Summary printed by the run:

```text
[mock reference] PASS seed=0xb11d0c stats={"cases":100,"invalidRange":4,"underfunded":6,"funded":90,"bothPresent":60,"missingClerk":10,"missingDriver":10,"missingBoth":10,"settled":23,"resolvedSupplierAccept":21,"resolvedAuditorAward":23,"resolvedTimeout":23,"zeroHeld":23}
```

Each case now runs through the new settlement completion proof + held proof stages and the resolution decision + completion proof + finalization stages, then compares encrypted contract output and token balances against the plaintext reference:

- `escrow`, `billable`, `accepted`, `heldQty`, `heldAmount`, `paidOut`, `refundedOut` match the reference;
- when held, `awardedQty`, `resolutionToSupplier`, `resolutionToBuyer` match the reference;
- accounting invariants `paidOut + refundedOut + heldAmount = escrow` and (when held) `resolutionToSupplier + resolutionToBuyer = heldAmount`;
- actual mock-token balance delta matches the supplier's final expected payout and the buyer's net outflow on every funded case;
- invalid-range and underfunded cases decrypt zero result handles and leave buyer/supplier token balances unchanged.

The 90 funded reference cases exercise: 60 with both counts present, 10 missing clerk, 10 missing driver, 10 missing both counts; among them 23 `Settled` with zero held, 21 supplier accepts held, 23 auditor awards, and 23 auditor timeouts. Failure/retry injection is covered by the focused suite above, not by reference cases. Truth table, guards and privacy notes: `docs/TRUTH_TABLE.md`.

### What this local mock evidence does NOT prove

- It does not prove real Zama FHE execution, live cUSDCMock `confidentialTransferFrom`/operator behavior, live zero/insufficient/partial transfer return values, live token revert behavior, gateway proof verification on BSC testnet, gas/HCU costs, or live ACL denial. Those are Phase 2 work on chain 97.
- The mock token's `setTransferFailure`/`clearTransferFailure` controls are local test-only tools; they are not an ERC-7984 or production token API.
- Completion proofs rely on the token returning the actual moved amount and on the gateway proof verifier being sound; both are assumed and only exercised with the local mock in Phase 1.
- Retry and finalization are permissionless but require some caller to submit them; if the external token permanently fails or never permits a nonzero transfer, funds stay in the pending state with retry available rather than reaching a final status. External token failure/trust assumptions belong in the Phase 4 threat model and live checks in Phase 2.
- No Phase 2 deployment has started.
