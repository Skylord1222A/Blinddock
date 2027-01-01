# BlindDock Evidence (Phase 0 gate, Phase 1 local mock, Phase 2 live, Phase 3 frontend live browser)

- **Current status (2027-01-01):** Phase 2 is deployed on BSC testnet chain 97, verified on Sourcify, and passed 40/40 live deliveries, 20/20 unauthorized-decryption denials and 2/2 authorized role reads. Phase 3 static frontend passed its live browser proof (83/83 checks, orders #46 and #47 through the frontend, contract unchanged): section 11 below. See section 10 and the generated per-scenario proofs in `docs/proofs.md`.
- **Phase 0 scope (sections 1-7, historical):** Phase 0 gate only. This is **not** Phase 1 approval and does not claim the full BlindDock contract, truth table or UI exists.
- **Date:** 2026-12-31. Machine-clock ISO times below ran about 7 minutes ahead of the relayer and chain; the relayer HTTP `Date` header and BSC block timestamps are the network references.
- **Final run commit:** `d5348f3566591251ae5db3244c10788f5744733b` (`git.trackedDirty: false`).
- **Final result:** **PASS** on live BSC testnet (chain 97) using real Zama FHE host contracts and the live cUSDCMock token.
- **Raw evidence:** `docs/phase0-live-result.json` (final PASS run), `docs/phase0-live-attempt1-clock-skew.json`, `docs/phase0-live-attempt2-balance-absolute.json` (earlier failed attempts, kept below).
- **Local mock preflight:** `npm run phase0:local` passed (1 test). It uses `contracts/mocks/MockConfidentialToken.sol`, is labelled mock, and is **not** gate evidence.

## 1. What the live gate proved

The gate contract `BlindDockGate` received four separate encrypted `euint64` inputs under one input proof:

| Input         | Plaintext test value | Unit                                                  |
| ------------- | -------------------: | ----------------------------------------------------- |
| `orderedQty`  |                  100 | whole items                                           |
| `clerkCount`  |                   92 | whole items                                           |
| `driverCount` |                   92 | whole items                                           |
| `unitPrice`   |           10,000,000 | token base units per item (6 decimals, i.e. 10 cUSDC) |

It computed `min(orderedQty, clerkCount, driverCount)` and `lowestQty * unitPrice` entirely with FHE (`FHE.min`, `FHE.mul`), then called cUSDCMock `confidentialTransfer(supplier, payment)`. There was no branch or `require` on any encrypted value.

Live results:

| Check                                                            | Result                                                    |
| ---------------------------------------------------------------- | --------------------------------------------------------- |
| Lowest quantity (decrypted by buyer, supplier and auditor)       | `92`                                                      |
| Payment amount `92 * 10,000,000`                                 | `920,000,000` base units = 920 cUSDC                      |
| `confidentialTransfer` returned `transferred` handle clear value | `920,000,000`                                             |
| Supplier cUSDC balance handle before -> after -> delta           | `1,840,000,000` -> `2,760,000,000` -> `+920,000,000`      |
| Buyer / supplier / auditor decryption of gate handles            | All succeeded and returned 92 / 920,000,000 / 920,000,000 |
| Outsider decryption of `payment`                                 | Failed: `NotEntitledError` / `NOT_ENTITLED` in 895 ms     |
| `executed` flag after run                                        | `true`                                                    |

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

| Step                                 | Tx hash                                                              |     Block |  Gas used |           Fee (wei) |
| ------------------------------------ | -------------------------------------------------------------------- | --------: | --------: | ------------------: |
| Deploy `BlindDockGate`               | `0xd50c9a001ff2ee0f82d1c35d9d194c106c04a580e5e72b821b7c5a7632327ccc` | 151600098 |   931,692 |  93,169,200,000,000 |
| Mint 5,000 USDCMock to buyer         | `0x53ccf9c0f4050b72062a1456cbbc1c905f3dc6b2a02cb43e48ad54905dd42d49` | 151600105 |    52,587 |   5,258,700,000,000 |
| Approve cUSDC wrapper                | `0xd02208e5e2bb18fa5ec1ec8a89545afe347ff844412c823f07ddb3fcde02cba8` | 151600110 |    46,904 |   4,690,400,000,000 |
| Wrap 5,000 USDCMock -> cUSDC to gate | `0x884691be134501863d4945d04495b46f494446ef9a2e83e58056c8abfea2c31b` | 151600114 |   376,973 |  37,697,300,000,000 |
| `run` (FHE min/mul + cUSDC transfer) | `0xe204b4a980b3707e8074d76dbc9827f712c9a117ff1a853bdd8d947be813f06d` | 151600175 | 1,107,997 | 110,799,700,000,000 |

Total gas fees for the five transactions: `251,615,300,000,000` wei = `0.0002516153` tBNB.

### Off-chain encryption

- `@zama-fhe/sdk` batch `sdk.encrypt` with 4 `euint64` values: **25,490 ms**, input proof **326 bytes**.
- Input handles in result: `0xcfaa...610500`, `0xc6af...610500`, `0xa144...610500`, `0xb29c...610500`.
- Output handles: `lowestQty = 0xe329e273e025737ea80b967e7b7a8ed4268e62a645ff00000000000000610500`, `payment = 0x1d45369287234f8601c6ff67b8b474314d84e148d3ff00000000000000610500`, `transferred = 0x587667fab42aac8f89d920783aad42e63b31ded54eff00000000000000610500`.

### Gas / HCU fit

Measured from the `run` transaction receipt (`run` took 1,620 ms from send to receipt in this environment):

| Executor event   |                Count | HCU each |          Subtotal |
| ---------------- | -------------------: | -------: | ----------------: |
| `VerifyInput`    |                    4 |        0 |                 0 |
| `FheMin`         |                    2 |  219,000 |           438,000 |
| `FheMul`         |                    1 |  596,000 |           596,000 |
| `FheGe`          |                    1 |  152,000 |           152,000 |
| `FheSub`         |                    1 |  162,000 |           162,000 |
| `FheIfThenElse`  |                    2 |   55,000 |           110,000 |
| `TrivialEncrypt` |                    1 |       32 |                32 |
| `FheAdd`         |                    1 |  162,000 |           162,000 |
| **Total**        | **13 executor logs** |          | **1,620,032 HCU** |

- Max HCU depth: **1,403,000**.
- Undecoded executor logs: **0**.
- Limits read from BSC testnet `HCULimit` at `0x7bDfa66E82659de3e47C6bc69E97B82f7142441E` on 2026-12-31: `getMaxHCUPerTx()` = **20,000,000**; `getMaxHCUDepthPerTx()` = **5,000,000**; version `HCULimit v0.5.0`.
- Usage: 1,620,032 / 20,000,000 = **8.1%** of per-tx HCU; 1,403,000 / 5,000,000 = **28.1%** of max depth.
- The gate's own FHE work is 2 × `FheMin` + 1 × `FheMul` = 1,034,000 HCU; the remaining events come from cUSDCMock's encrypted balance update path.

### Authorized and unauthorized decryption

| Actor                    | Handles requested                | Clear values (lowest / payment / transferred)            |      Time |
| ------------------------ | -------------------------------- | -------------------------------------------------------- | --------: |
| Buyer                    | 3 gate handles                   | 92 / 920,000,000 / 920,000,000                           | 10,354 ms |
| Supplier                 | 3 gate handles                   | 92 / 920,000,000 / 920,000,000                           |  5,080 ms |
| Auditor                  | 3 gate handles                   | 92 / 920,000,000 / 920,000,000                           |  4,307 ms |
| Supplier (cUSDC balance) | before and after balance handles | 1,840,000,000 -> 2,760,000,000 (delta 920,000,000)       |  3,899 ms |
| Outsider                 | `payment`                        | **Denied** — `NotEntitledError` (`NOT_ENTITLED`), 895 ms |    895 ms |

Outsider error text: `Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x1d4536...610500 on contract 0x07F5457d18Fe92c4F4159F98F040Eb6f0fEf6dc3. ... the account needs an on-chain ACL grant ...`

## 3. Versions, addresses and compiler config

### Exact installed versions (measured 2026-12-31)

| Component                                                         | Version                                         |
| ----------------------------------------------------------------- | ----------------------------------------------- |
| Node.js / npm                                                     | `v26.13.1` / `11.20.0` (Windows 10.0.19045 x64) |
| Hardhat                                                           | `3.25.0`                                        |
| `@fhevm/hardhat-plugin-v3`                                        | `0.14.2`                                        |
| `@fhevm/solidity`                                                 | `0.14.9`                                        |
| `encrypted-types`                                                 | `0.0.4`                                         |
| `@fhevm/sdk` (top-level devDependency)                            | `0.14.9`                                        |
| `@zama-fhe/sdk` (high-level SDK used in live script)              | `3.10.0`                                        |
| `@fhevm/sdk` nested under `@zama-fhe/sdk` (used at runtime by it) | `0.13.9`                                        |
| `viem`                                                            | `2.58.18`                                       |
| `dotenv`                                                          | `18.0.10`                                       |
| `solc` (from build info)                                          | `0.8.27+commit.40a35a09`                        |

Solidity settings in `hardhat.config.ts`: `version: 0.8.27`, `evmVersion: 'cancun'`, optimizer enabled with `runs: 200`.

### Chain 97 / Zama addresses used

| Item                                  | Address / value                                                                                                                                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Chain id                              | `97` (BSC testnet)                                                                                                                                                                                                                                                 |
| Zama gateway chain id                 | `10901`                                                                                                                                                                                                                                                            |
| Relayer                               | `https://relayer.testnet.zama.org`                                                                                                                                                                                                                                 |
| ACL                                   | `0x9Adac873Ae2f737AF011f0778305Cff0B220ac36`                                                                                                                                                                                                                       |
| FHEVM executor                        | `0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08`                                                                                                                                                                                                                       |
| HCU limit contract                    | `0x7bDfa66E82659de3e47C6bc69E97B82f7142441E`                                                                                                                                                                                                                       |
| Input verifier                        | `0xDd378841F0125656b97818d9d371e1027Df4c424`                                                                                                                                                                                                                       |
| KMS verifier                          | `0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB`                                                                                                                                                                                                                       |
| Input verification verifying contract | `0x483b9dE06E4E4C7D35CCf5837A1668487406D955`                                                                                                                                                                                                                       |
| Decryption verifying contract         | `0x5D8BD78e2ea6bbE41f26dFe9fdaEAa349e077478`                                                                                                                                                                                                                       |
| Protocol registry                     | `0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43`                                                                                                                                                                                                                       |
| Key-verification chain                | Sepolia `11155111`, key-verification contract `0x77389113d7000EcBCfc2bDed57202f5f46109934`                                                                                                                                                                         |
| **RPC overrides used by script**      | BSC: `https://data-seed-prebsc-1-s1.bnbchain.org:8545` (preset default `https://bsc-testnet.bnbchain.org`); Sepolia key verification: `https://sepolia.drpc.org` (preset default `https://ethereum-sepolia-rpc.publicnode.com` returns HTTP 403 from this machine) |

The Sepolia override keeps the preset key-verification contract and addresses unchanged; only the RPC transport URL was changed.

### cUSDCMock observed live

| Field                                | Observed value                                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Address                              | `0xbD875FBC6048461f703691793049Da082CeF9e78`                                                              |
| `symbol()` / `decimals()` / `rate()` | `cUSDCMock` / `6` / `1`                                                                                   |
| `underlying()`                       | `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC` (USDCMock)                                                   |
| Live calls that succeeded            | `wrap(gate, 5,000,000,000)`; `confidentialTransfer(supplier, payment)`; `confidentialBalanceOf(supplier)` |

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
- **Scope:** Phase 1 contract and local mock tests only. Phase 0 sections above are unchanged. At the time of this Phase 1 evidence, no Phase 2 deployment or live delivery run had happened; Phase 2 later ran — see section 10.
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

- It does not prove real Zama FHE execution, live cUSDCMock `confidentialTransferFrom`/operator behavior, live zero/insufficient transfer return values, gateway proof verification on BSC testnet, gas/HCU costs, or live ACL denial. Those were Phase 2 work on chain 97 and are now covered by the live Phase 2 evidence in section 10; this local mock evidence still does not prove them.
- The mock token was extended with local-only `setOperator`/`isOperator` and `confidentialTransferFrom` helpers to exercise the contract's operator flow; it remains a local mock.
- External token failure modes (cUSDCMock owner pause/block/upgrade/observer) are trust assumptions; `heldAmount` always tracks actual remaining contract escrow, and `retryRefund` covers failed-funding/cancelled refunds only. These belong in the Phase 4 threat model.
- No Phase 2 deployment had started at the time of this Phase 1 evidence; Phase 2 has since run and passed — see section 10.

## 9. Phase 1 retry-fix local mock evidence (2027-01-01) — NOT live / NOT real FHE

- **Scope:** fixes Phase 1 final-resolution and settlement transfer handling in local mock. At the time of this Phase 1 evidence, no Phase 2 deployment, live script, live delivery or live proof verification had started; Phase 2 later ran — see section 10.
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

- It does not prove real Zama FHE execution, live cUSDCMock `confidentialTransferFrom`/operator behavior, live zero/insufficient/partial transfer return values, live token revert behavior, gateway proof verification on BSC testnet, gas/HCU costs, or live ACL denial. Those were Phase 2 work on chain 97 and are now covered by the live Phase 2 evidence in section 10; this local mock evidence still does not prove them.
- The mock token's `setTransferFailure`/`clearTransferFailure` controls are local test-only tools; they are not an ERC-7984 or production token API.
- Completion proofs rely on the token returning the actual moved amount and on the gateway proof verifier being sound; both are assumed and only exercised with the local mock in Phase 1.
- Retry and finalization are permissionless but require some caller to submit them; if the external token permanently fails or never permits a nonzero transfer, funds stay in the pending state with retry available rather than reaching a final status. External token failure/trust assumptions belong in the Phase 4 threat model and live checks in Phase 2.
- No Phase 2 deployment had started at the time of this Phase 1 evidence; Phase 2 has since run and passed — see section 10.

## 10. Phase 2 live deployment and deliveries on BSC testnet chain 97 (2027-01-01) — LIVE

- **Scope:** live deployment, Sourcify source verification, 40 live deliveries, 20 unauthorized-decryption attempts, 2 authorized role reads, accounting/balance invariants, gas/HCU/timing statistics. Real Zama FHE host contracts and live `cUSDCMock`; no Hardhat mock network or mock token is used for this section.
- **Run window:** raw evidence `startedAt` `2026-12-31T23:53:43.063Z`, final `completedAt` `2027-01-01T11:30:44.903Z` (resumed batches after RPC congestion and role gas top-ups).
- **Git state during the run:** evidence `git.commit` `6333fe90c48a6bc5528d651b3ca14d2f21562393` with `trackedDirty: true` (Phase 2 retry/resume/ACL fixes, proofs generator and docs were uncommitted while the batch ran; they are committed after this evidence, and raw evidence is not retroactively edited). Deployed contract source commit: `fb83466423e3db6c1140cf85e08140915b6d9056`; `contracts/BlindDock.sol` is identical to that commit.
- **Raw evidence:** `docs/phase2-live-result.json` (final PASS state), `docs/phase2-verification.json` (Sourcify verify). Generated human-readable proofs: `docs/proofs.md` (every scenario, per-step tx hashes, gas, HCU, decrypted values, ACL attempts). Regenerate with `node scripts/phase2-proofs.mjs` (or `npm run phase2:proofs`).
- **Final result:** **PASS** — 40/40 orders PASS, 20/20 unauthorized attempts denied, 2/2 authorized role reads pass, all accounting/resolution/conservation/balance/value/guard invariants pass, `undecodedExecutorLogsTotal: 0`, `failures: []`.
- **Not Phase 3 (this section):** the Phase 2 evidence here did not include a frontend or judge page. The Phase 3 static frontend and judge demo were later proven live on 2027-01-01 against this same unchanged deployment — see section 11 below. Video, X/HackQuest submission, docs packaging and hosting activation remain outside both sections.

### Deployment and source verification

| Item               | Value                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| BlindDock contract | `0xfed80e9d5a04531bd6299f35a9f13b73160a7237`                                                                                                                                                                                                                                                                                                                                                                 |
| Deploy tx          | `0x87a6d949639b45795657ffbb33af47eda1c07609ab6e3db2b9a2907345802422` block `151775172`, gas `4,280,555`, fee `428,055,500,000,000` wei, success                                                                                                                                                                                                                                                              |
| Onchain code       | `18,992` bytes; init code `20,498` bytes                                                                                                                                                                                                                                                                                                                                                                     |
| Compiler           | `0.8.27+commit.40a35a09`, EVM `cancun`, optimizer runs `200`                                                                                                                                                                                                                                                                                                                                                 |
| Sourcify           | `VERIFIED`, `exact_match` creation and runtime, verifiedAt `2027-01-01T00:22:23Z`; ABI `43/43` entries exact canonical match                                                                                                                                                                                                                                                                                 |
| Lookup             | `https://sourcify.dev/server/v2/contract/97/0xfed80e9d5a04531bd6299f35a9f13b73160a7237`                                                                                                                                                                                                                                                                                                                      |
| cUSDCMock proxy    | `0xbD875FBC6048461f703691793049Da082CeF9e78` (implementation `0xc2200ccdb8900a7678f0223528536332c2496795`), underlying USDCMock `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC`, decimals `6`, rate `1`, symbol `cUSDCMock`                                                                                                                                                                                     |
| FHE host contracts | ACL `0x9Adac873Ae2f737AF011f0778305Cff0B220ac36`, HCULimit `0x7bDfa66E82659de3e47C6bc69E97B82f7142441E`, KMS verifier `0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB`, input verifier `0xDd378841F0125656b97818d9d371e1027Df4c424`, input verifying contract `0x483b9dE06E4E4C7D35CCf5837A1668487406D955`, decryption verifying contract `0x5D8BD78e2ea6bbE41f26dFe9fdaEAa349e077478`, gateway chain id `10901` |

Live role accounts: buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559`, supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`, clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36`, driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB`, auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`, outsider `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B`, poorBuyer `0x2D4b49A8C71951eF40f89a6Db000cFAfb1DE2787`. Script-derived clerk/driver keys exist only in script memory; `.env` is git-ignored and was not committed.

### Live deliveries (40/40 PASS)

Scenario ids 1–40 map to order ids 1–8, 10–41 (order 9 was abandoned during RPC congestion and replaced by scenario 9 order 10; see below). The table shows final accounting in token base units (6 decimals) and resolution supplier/buyer amounts:

|     # | Scenario                                    | Order | Final status                                  |        Escrow |             Paid |        Refund |          Held | Resolution S/B          |
| ----: | ------------------------------------------- | ----: | --------------------------------------------- | ------------: | ---------------: | ------------: | ------------: | ----------------------- |
|     1 | `exact_100`                                 |     1 | Settled                                       | 1,000,000,000 |    1,000,000,000 |             0 |             0 | 0/0                     |
|     2 | `short_92_92`                               |     2 | Settled                                       | 1,000,000,000 |      920,000,000 |    80,000,000 |             0 | 0/0                     |
|     3 | `over_counts_105_105`                       |     3 | Settled                                       | 1,000,000,000 |    1,000,000,000 |             0 |             0 | 0/0                     |
|     4 | `overbilled_120`                            |     4 | Settled                                       | 1,000,000,000 |    1,000,000,000 |             0 |             0 | 0/0                     |
|     5 | `duplicate_clerk_97`                        |     5 | Settled (duplicate guard 1/1 PASS)            | 1,000,000,000 |      970,000,000 |    30,000,000 |             0 | 0/0                     |
|     6 | `wrong_wallet_clerk_98`                     |     6 | Settled (wrong-wallet guards 2/2 PASS)        | 1,000,000,000 |      980,000,000 |    20,000,000 |             0 | 0/0                     |
|     7 | `disagree_92_95_held30`                     |     7 | Resolved (supplier accepts held)              | 1,000,000,000 |      920,000,000 |    50,000,000 |    30,000,000 | 0/30,000,000            |
|     8 | `underfunded_poor_buyer`                    |     8 | FailedFunding                                 |             0 |                0 |             0 |             0 | 0/0                     |
|     9 | `accepted_no_dispatch_refund`               |    10 | Cancelled (refund)                            | 1,000,000,000 |                0 | 1,000,000,000 |             0 | 0/0                     |
|    10 | `expired_unaccepted_refund`                 |    11 | Cancelled (refund)                            | 1,000,000,000 |                0 | 1,000,000,000 |             0 | 0/0                     |
|    11 | `driver_missing_clerk92_award92`            |    12 | Resolved (auditor award 92)                   | 1,000,000,000 |                0 |             0 | 1,000,000,000 | 920,000,000/80,000,000  |
|    12 | `missing_both_billed80_award50`             |    13 | Resolved (auditor award 50)                   | 1,000,000,000 |                0 |   200,000,000 |   800,000,000 | 500,000,000/300,000,000 |
|    13 | `auditor_timeout_odd_1_3`                   |    14 | Resolved (timeout 50/50, odd unit to buyer)   |             3 |                0 |             0 |             3 | 1/2                     |
|    14 | `zero_value_transfer_0_0`                   |    15 | Settled (zero supplier transfer, full refund) | 1,000,000,000 |                0 | 1,000,000,000 |             0 | 0/0                     |
| 15–40 | remaining exact/short/over/overbilled cases | 16–41 | Settled                                       |        varies | accepted * price | escrow - paid |             0 | 0/0                     |

Every order PASS includes: decrypted values equal the expected plaintext reference; `paidOut + refundedOut + heldAmount = escrowAmount`; when held, `resolutionToSupplier + resolutionToBuyer = heldAmount`; buyer and supplier confidential balance deltas match expected and sum to zero; every guard simulation reverted with its expected error. Details for scenarios 15–40 (`short_80_80`, `over_counts_110_110`, `overbilled_150_counts_100`, `overbilled_80_counts_90`, `exact_50`, `short_50_48`, `exact_120`, `short_88_88`, `over_counts_101_101`, `overbilled_101_counts_99`, `exact_75`, `short_70_68`, `over_counts_200_200`, `overbilled_130_counts_100`, `exact_10`, `short_10_9`, `exact_100_rice`, `short_100_92`, `overbilled_120_counts_95`, `overbilled_110_counts_92`, `exact_60`, `short_60_57`, `over_counts_80_80_ordered70`, `exact_40`, `short_40_36`, `exact_90`) are in `docs/proofs.md`; each has 9 txs with real input proofs and gateway decryptions.

### Privacy and ACL results

- **Authorized role reads (2/2 PASS):** the account that was clerk on order 5 decrypted only its own `clerkCount` handle to `97` (expected `97`); the account that was driver on order 6 decrypted only its own `driverCount` handle to `98` (expected `98`).
- **Unauthorized decryption attempts (20/20 DENIED):** every attempt targeted a real non-zero encrypted handle on the live contract with an unauthorized signer and failed before returning any clear value; all 20 returned `NotEntitledError` with code `NOT_ENTITLED`.
- **Archived ACL script failures:** the first ACL-check pass produced 22 `ReferenceError` failures (2 authorized + 20 unauthorized) because the check helper referenced `dockAddress` outside its scope. Those records are preserved in `previousAclCheckFailures` and are not counted as ACL denials; after fixing the helper scope the checks were rerun and the 2/2 and 20/20 results above are the rerun results.
- By design, only `fundingFlag`, the settlement completion flag, `heldFlag` (`held > 0`) and the resolution completion flag are publicly decryptable, each through the official gateway proof verified onchain with `FHE.checkSignatures`; sizes, prices, counts, paid/refunded/held amounts and resolution amounts remained encrypted in live batches. The script also performed authorized gateway decryptions to record evidence values; every unauthorized decryption attempt was denied (20/20 `NotEntitledError`).
- Buyer wrapped a **round** `100,000 cUSDC` pre-fund, not the exact value of any order (wrapping reveals its amount); role gas top-ups were separate tBNB transfers only.

### Gas, HCU, fee and timing statistics (347 txs)

| Metric                                           | Statistic                                                                                    |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Gas per tx                                       | median `397,614`, mean `619,718`, min `67,359`, max `1,597,596`, total `215,041,983` (n=347) |
| Global HCU per tx                                | median `0`, mean `703,550`, max `3,990,064`, total `244,131,752` (n=347)                     |
| Max HCU depth per tx                             | max `1,727,000`                                                                              |
| Total fee                                        | `19,674,798,800,000,000` wei = `0.01967480` tBNB                                             |
| Flow duration (all 40)                           | median `291,031` ms, max `1,588,017` ms (n=40)                                               |
| Total with pre-encryption (all 40)               | median `356,275` ms (n=40)                                                                   |
| Settlement finalization (all)                    | median `108,086` ms, max `713,798` ms (n=37)                                                 |
| Resolution (all)                                 | median `71,241` ms, max `73,908` ms (n=4)                                                    |
| Uninterrupted flow (excluding resumed ids 3, 33) | median `289,780` ms (n=38)                                                                   |
| Uninterrupted total with pre-encryption          | median `354,332` ms (n=38)                                                                   |
| Uninterrupted settlement finalization            | median `108,086` ms (n=35)                                                                   |
| Uninterrupted resolution                         | median `71,241` ms (n=4)                                                                     |
| Undecoded executor logs                          | `0`                                                                                          |

HCU limits read from chain `HCULimit` on 2026-12-31 (Phase 0) remain `getMaxHCUPerTx()` = `20,000,000` and `getMaxHCUDepthPerTx()` = `5,000,000`; the largest observed live Phase 2 values (`3,990,064` global HCU and `1,727,000` depth) are well inside them (they are not stored in the Phase 2 raw JSON). Highest-gas txs are `auditorAward` at `1,597,596` / `1,597,584` gas (HCU `2,414,064`) and `settle` at `1,570,815` gas (HCU `3,990,064`, max depth `1,727,000`). Representative tx hashes: deploy `0x87a6d949...5802422`; scenario 1 settle `0x24a8cf2d7e3c11b4ffe47e579569991572893793a563c0b3890cf1e7a9e27130`; scenario 11 auditorAward `0xe9b63b5907809a00209ce9850be02055bf5e2f056cb7b4dae1e9fee1169488c8`; scenario 12 auditorAward `0x2d3b0576f7954a07f0e2c12c376549ba43b482c8eac4f6fd031451b63beb0068`; scenario 33 create `0xa3430b344322efb78d66ae27612168d72e47d617b397f39971887047a2bd11ba`, finalizeFunding `0x400dd9dbf7ad61fd40da1995d799e685478c227396f1c24901a4e046ae760f9d`, supplierAccept `0x8d7125cdcd75f03574b1ef68da9dfe1a2e8b052678417bb97831193a30d271ca`, dispatch `0xf08555842103f0937cb74806977dc739cbf458c1efb9339359e4b5d3de66329d`. Full per-step tx hashes for every scenario are in `docs/proofs.md` and `docs/phase2-live-result.json`.

### Failures, corrections and workarounds recorded honestly

- **RPC/gas price:** earlier batches used `https://bsc-testnet-rpc.publicnode.com` with `0.05 gwei` (`50,000,000` wei) and intermittently hit `txpool is full`; the original RPC rejected `0.05 gwei` with minimum `0.1 gwei` (`100,000,000` wei). Final batches therefore used `https://data-seed-prebsc-1-s1.bnbchain.org:8545` for reads and sends with explicit `PHASE2_GAS_PRICE_WEI=100000000`. The script retries sends up to 25 times and resumes interrupted scenarios from saved evidence without recreating orders or paying twice. Evidence still contains transactions mined at both effective gas prices (`100,000,000` and `50,000,000` wei).
- **Prior top-level failures while resuming (4):** (1) an early assertion `BlindDock is not operator for buyer cUSDC after setOperator` (pre-fund/operator setup state from earlier Phase 0 work; corrected by the script's operator check and resumed pre-fund); (2) a publicnode `txpool is full` send failure; (3) and (4) two `submitClerkCount` failures described next.
- **Low-gas clerk diagnosis and fix:** scenario 33 order 34 `submitClerkCount` reverted with empty `execution reverted: 0x` after 25 retries. `eth_call` and `debug_traceCall` showed the input proof verified and ACL checks succeeded, and `eth_estimateGas` without a `gasPrice` override succeeded; with the explicit `0.1 gwei` gas price it failed because the clerk balance (`16550700000000` wei) was below the tx gas cost. Fix: `ensureRoleGas` topped up low role balances from the buyer at the same gas price — clerk `16550700000000 -> 2000000000000000` wei (sent `1983449300000000`, tx `0x46d66a2da76d57904ae67ba4055830702ba372e2a0e51976d0c39cc0c255e840`), driver `48626750000000 -> 2000000000000000` wei (sent `1951373250000000`, tx `0xcb28fb70886b5295d371f0dd28921ebc71812049a35f87404d60b2e2b056d976`), auditor `380482000000000 -> 2000000000000000` wei (sent `1619518000000000`, tx `0xffe920ea46365fc232c4b843b2e986a537578c27950fc6d5fb31c2f0a5122227`). After top-up scenarios 33–40 passed with fresh proofs.
- **Abandoned scenario 9 order 9:** RPC congestion delayed `supplierAccept` past the original 90 s accept deadline; it reverted (`accept deadline passed`). Order 9 was archived in `abandonedAttempts` and replaced by a fresh scenario 9 order 10 after widening mode deadlines; it is not counted as a PASS delivery.
- **Pre-fund history:** pre-fund step records are merged across resumed attempts. The recorded wrap tx (block `151775212`) predates the recorded mint tx (block `151775743`): an earlier pre-fund attempt had already obtained and approved underlying and wrapped the round `100,000 cUSDC`; a resume then minted an extra `100,000 USDCMock` underlying and approved it, while wrap was not repeated because the buyer already held `100,000 cUSDCMock`. The extra underlying sits in the buyer wallet and is not part of any order escrow. `preFund.tbnbFunding.*.balanceAfterWei` is a stale `0` from the first attempt and is not a real balance. Buyer tBNB was externally funded by faucet; script tBNB funding/top-ups came from the buyer and were spent only on gas.
- **Resumed timing:** scenarios `3` and `33` were resumed after an RPC/low-gas pause; their flow/settlement/total timings are approximated from chain block timestamps and include the pause gap (flagged `timingContainsRpcOutageGap`); uninterrupted medians exclude them. Scenario 33 flow was `1,588,017` ms including the low-gas pause. Scenario 39 flow was `758,486` ms and settlement `552,347` ms from normal chain congestion, not a resumed scenario.
- **Limits of this live evidence:** testnet and test money only; testnet keys are throwaway and ephemeral clerk/driver keys are script-derived in memory. The chain cannot verify physical dock contents. External `cUSDCMock` trust assumptions (owner pause/block/upgrade/observer, and reliance on returned moved amounts) remain. Failed-transfer retry behavior (zero-return, revert, partial) was proven against the local mock token in Phase 1, not by injecting a live cUSDCMock failure; the live run covers successful transfers, zero-value transfer (`0/0` counts), underfunding, count/accept/dispatch expiry, missing one count, missing both counts, supplier-accept held, auditor award, auditor timeout odd-unit split, duplicate and wrong-wallet guards. Live token revert/partial transfers and pause/upgrade adversarial token tests were not injected. Public holding proof exposes only `held > 0`, never amounts. This section (Phase 2) makes no claim about a frontend, judge page, video or submission; the Phase 3 frontend and judge demo are recorded in section 11, while demo video, X/HackQuest submission, submission packaging and hosting activation remain not done.

## 11. Phase 3 frontend live browser proof on BSC testnet chain 97 (2027-01-01) — LIVE BROWSER + REAL ZAMA SDK

- **Scope:** static, mobile-first frontend (`frontend/` sources, `frontend/site/` built bundle) with role screens for buyer, supplier, clerk, driver, auditor, a public status view and a no-wallet judge demo. Proven live in a headless Microsoft Edge browser on BSC testnet chain 97 against the **unchanged** Phase 2 contract `0xfed80e9d5a04531bd6299f35a9f13b73160a7237` (no redeploy, no contract edits). Real Zama FHE SDK encryption and decryption ran in the browser; no mock FHE was used in the frontend.
- **Run window (UTC):** `startedAt` `2027-01-01T14:35:58.209Z`, `finishedAt` `2027-01-01T15:04:57.196Z`; chain block `151892537` at start, `orderCountBefore 45`.
- **Git state during the run:** run from the working tree while Phase 3 frontend sources, build tooling, harness and docs were still uncommitted (last commit `1cc404d`). The committed frontend source and `frontend/site` bundle are the same formatted sources used by the evidence run.
- **Raw evidence:** `docs/phase3-frontend-live-result.json` (83 checks, per-step tx hashes, watch histories, privacy probes, wrong-wallet texts, public DOM audit, screenshot list); human-readable tables in `docs/proofs.md` section 9; 21 screenshots in `docs/frontend/`.
- **Final result:** **PASS** — `checks = 83`, `failures = []`, `console.jsExceptions = []`, `console.consoleErrors = []`.
- **Not claimed here:** demo video, X post, HackQuest submission materials, submission README/hosted site activation. The site was served locally only; no hosting was activated by this work.

### What was built

- `frontend/src/` modules: router (`main.js`), wallet connection (`wallet.js`), real Zama SDK wrapper (`zama.js`), hardened send retry (`actions.js`, 25 attempts, 5 s delay, explicit 0.1 gwei gas price, visible submitting/pending/retry/confirmed states), ABI/config (`abi.js`, `config.js`), shared UI (`ui.js`, `shared.js`) and screens (`screens/buyer.js`, `supplier.js`, `count.js` for clerk/driver, `auditor.js`, `public.js`, `demo.js` with `demo-data.js`).
- Buyer: create order (encrypted `orderedQty` + `unitPrice` in one input proof, supplier/clerk/auditor names and deadlines, cUSDCMock escrow via operator + `confidentialTransferFrom`, `funded` flag verified onchain), view own terms, cancel while unaccepted, run supplier-accept/dispatch-expiry refunds, settle, finalize, see paid/held/refunded results.
- Supplier: decrypt terms, approve auditor/deadlines, name driver, accept, dispatch encrypted `billedQty`, settle/finalize, see paid/held, accept held back to buyer.
- Clerk and driver: order ID, generic item name and own encrypted count entry only; own count readable back via the role's ACL after submit; one submission only.
- Auditor: only named held/disputed order; shows disputed context allowed to the auditor ACL (not escrowAmount/paidOut/refundedOut) and submits encrypted `awardQty`; wait for dispute deadline or finalize resolution.
- Public status: no wallet needed; wallets, timing, generic item name, status and the public `held > 0` / resolution completion flag only; never requests ordered/billed qty, counts, unit price, paid, held or refund amounts.
- Judge demo: no wallet; replays recorded Phase 2 order #2 (100 × 10 cUSDCMock, counts 92/92, accepted 92, supplier 920, buyer 80) with BscScan links to 10 real order #2 tx hashes and a 9-step, 12 s auto-advance tour (108 s, under 3 minutes).
- Testnet banner (`BSC TESTNET · chain 97 · test money only`) on every screen. Build/serve: `npm run frontend:build` (esbuild into `frontend/site`), `npm run frontend:serve` (static server on 127.0.0.1).

### Orders completed through the frontend

| Order | Item       | Flow                                                                                                                                      | Final               | Key txs                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----: | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   #46 | Dock lot A | ordered 40 × 5 cUSDCMock, billed 40, clerk 38, driver 38; paid 190 / held 0 / refund 10                                                   | Settled (status 7)  | create `0x31e9c2e0…8ba9424`, finalizeFunding `0x3a29c9f8…bc913d`, supplierAccept `0xd714c5ed…a6536c`, dispatch `0xc913cd42…f096ec`, clerk `0x518678cc…c6beec`, driver `0x918f3372…afe0a5`, settle `0xddbc1b80…6a7c8c`, retrySettlementTransfers `0x1e03139f…efde55e`, finalizeSettlementTransfers `0x5f160771…76e4b3`, finalizeSettlement(false) `0xddc168a8…98586f0f`                                                                      |
|   #47 | Dock lot B | ordered 50 × 2 cUSDCMock, billed 50, clerk 47, driver 49; paid 94 / held 2 items = 4 / refund 2; auditor awarded 1 → supplier 2 / buyer 2 | Resolved (status 9) | create `0xfc45e2eb…128201`, finalizeFunding `0x34ae0c37…e7330f`, supplierAccept `0x3a80b1e6…836101`, dispatch `0xc60e5384…135b4d`, clerk `0xb7917c8a…2e6a5e`, driver `0x0ff56347…afe425`, settle `0x48c93784…9afd026`, retrySettlementTransfers `0x339ad76c…aaca1`, finalizeSettlementTransfers `0x4b4a7dc0…9b7f8`, finalizeSettlement(true) `0xcab53e14…d512b`, auditorAward `0x32d0de9b…44299f`, finalizeResolution `0x14aaa243…5946133c` |

Full 66-character hashes and BscScan links for every step are in `docs/proofs.md` section 9 and `docs/phase3-frontend-live-result.json`. Node-side buyer-ACL decryption after the browser run matched the expected plaintext with 0 mismatches for both orders (`orderA`: orderedQty 40, unitPrice 5000000, escrowAmount 200000000, billedQty 40, billable 40, accepted 38, heldQty 0, heldAmount 0, paidOut 190000000, refundedOut 10000000; `orderB`: orderedQty 50, unitPrice 2000000, escrowAmount 100000000, billedQty 50, billable 50, accepted 47, heldQty 2, heldAmount 4000000, paidOut 94000000, refundedOut 2000000, awardedQty 1, resolutionToSupplier 2000000, resolutionToBuyer 2000000).

### Clerk and driver privacy results (browser DOM + relayer/signature audit)

- **Clerk on #46:** 6 forbidden handles checked (`orderedQty`, `unitPrice`, `escrowAmount`, `billedQty`, `billable`, `fundingFlag`). Before submit: 0 forbidden DOM nodes, no forbidden label, 0 signatures, 0 relayer requests. After submit: 0 forbidden DOM nodes, no forbidden label, no forbidden handle in relayer requests or signed typed data; only signer `0xbce32cf1…48a36`; exactly 4 relayer requests for the own count (`POST /v2/input-proof`, `GET /v2/input-proof/<uuid>`, `POST /v2/user-decrypt`, `GET /v2/user-decrypt/<uuid>`); panel showed only own count 38 items.
- **Driver on #46:** same audit with 7 forbidden handles (adds `clerkCount`). Before: all zeros/none. After: all zeros/none; only signer `0xb76cffbd…f7eb`; 4 relayer requests for the own count; panel showed only own count 38 items.
- The clerk and driver screens never receive or request ordered qty, billed qty, bill, unit price or the other role's count; ACL grants only their own count.

### Wrong-wallet / wrong-role, retry, public, demo and console results

- Wrong-wallet errors were visible and specific with 0 private DOM nodes for: buyer+outsider, supplier+outsider, clerk+driver, driver+clerk, auditor+outsider, and auditor on settled order #46 ("not held/disputed … no encrypted data was requested"). Texts are in `docs/phase3-frontend-live-result.json` (`wrongWallet`).
- Hardened retry: a one-shot injected `txpool is full` rejection before `supplierAccept` on #46 produced a visible warning state `Accept order · txpool/RPC congestion: attempt 1/25 failed (…). Retrying in 5s…` with the button disabled, then recovered and submitted the same accept tx `0xd714c5ed…a6536c`. This injection is test-only browser tooling; no live failure was injected into the cUSDCMock token.
- Public status #2 with no wallet connected (fresh browser): only wallets, item, deadlines, status and the public flag; 0 key/value nodes, 0 result tiles, 0 terms sections, no amount wording. #46 settled flag false; #47 disputed flag true; #47 resolved flag true and labelled as the resolution transfer completion flag. No amount appears in URL, localStorage or public DOM; `localStorage` held only `blinddock_recent_orders_v1 = [47,46,2]`, `sessionStorage` empty, hash routes carry only screen names (`#/demo`, `#/buyer`, …).
- Judge demo: no wallet; testnet banner present; 9 steps, 12 s per step (108 s); "Play 108s tour" → "Pause tour"; Step 1 → Step 2; 10 real Phase 2 order #2 tx hashes used (all 10 verified present in `docs/phase2-live-result.json`); mobile 390 × 844 no horizontal overflow (`scrollWidth = clientWidth = 390`), banner visible.
- No JavaScript exceptions, console errors or console messages were recorded during the run.

### Failures, corrections and workarounds recorded honestly

- **Five harness attempts on 2027-01-01.** Runs 1–4 did not produce the PASS evidence:
  - Run 1 aborted after supplier dispatch because the harness waited for a selector that is hidden at status 5 after restoring the supplier wallet (harness bug). Order #42 was left at status 5 (created, accepted, dispatched, no counts). A UI bug was also fixed: buyer create status rendered `[object Object]` when an object status phase was passed to a string-only status setter.
  - Run 2 aborted in harness-side `getOrderHandle` reads with `fetch failed` from the public RPC after the clerk count 38 was submitted; driver count was not submitted. Order #43 remains at status 5. Fix: `withRpcRetry` (12 attempts, 3 s) around harness RPC reads and higher HTTP retry settings in the harness client.
  - Run 3 hit a transient network outage (relayer and BSC RPC connect timeouts) and stalled while encrypting; it created no order and was relaunched.
  - Run 4 completed orders #44 (Settled) and #45 (Resolved) with 82/83 checks passing; the single failure was public-card wording matching "held amount" from the status badge `Disputed (held amount)`. Fix: badge changed to `Disputed (held > 0)` so public cards contain no amount wording, and the finalize-status string/object bug (status box showing `[object Object]` in a watch history) was fixed with a `noteOrStatus` helper. #44 and #45 are valid onchain test orders but are **not** counted as Phase 3 PASS evidence because their run failed a check.
  - Run 5 (final): 83/83 PASS, orders #46 and #47, 21 screenshots.
- **Abandoned harness orders left on chain (test money only):** onchain reads after the run confirm #42 = status 5, #43 = status 5, #44 = status 7 (Settled), #45 = status 9 (Resolved), #46 = status 7, #47 = status 9. #42 and #43 hold 200 cUSDCMock escrow each awaiting remaining count(s) / deadline paths; they were not force-cleaned. This mirrors the Phase 2 abandoned order #9 practice.
- **Clock skew:** local clock led the relayer by ~433 s; the harness applied the same SDK clock-shift workaround as Phase 2 (`nodeClockShiftMs = -433325`).
- **Latency:** measured frontend run latency depends on the public RPC and relayer (order #46 first input proof took ~181 s to reach `submitting`; gateway decryptions ~35 s each; full create+fund ~233 s, finalize ~132 s). The judge demo uses recorded Phase 2 data and makes no live chain calls, so it completes its tour well under 3 minutes.

### Limits of this Phase 3 evidence

- Browser automation used headless Microsoft Edge with a test-only EIP-1193 provider injected into the page; it forwards `eth_signTypedData_v4` and `eth_sendTransaction` to a localhost-only Node signer that reads the git-ignored `.env` role keys. No private key entered the browser, logs or evidence. The frontend uses the same wallet, Zama SDK and hardened retry code paths as with a normal injected wallet, but no MetaMask extension was installed and no human manually clicked the UI in this run.
- Test money only (BSC testnet chain 97, mock USDCMock/cUSDCMock wrapper; 6 decimals). The chain cannot verify physical dock contents; cUSDCMock trust assumptions from Phase 2 remain.
- Live cUSDCMock transfer revert/partial-transfer injection was not tested; that remains Phase 1 local-mock evidence. The retry UI was exercised with a test-only injected provider rejection.
- The site was served locally for proof; hosting activation, publishing, demo video, X post and submission materials were not done. Phase 4 was not started.
