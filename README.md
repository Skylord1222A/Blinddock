# BlindDock

Blind receiving and confidential settlement on BNB Chain with Zama FHE.

**Current status (2027-01-01): Phase 0 gate and Phase 2 live evidence PASS on BSC testnet (chain 97). Phase 1 local mock suites pass; BlindDock is deployed at `0xfed80e9d5a04531bd6299f35a9f13b73160a7237`, Sourcify-verified, and passed 40/40 live deliveries, 20/20 unauthorized-decryption denials and 2/2 authorized role reads with all invariants passing. Phase 3 frontend has not started. Live failed-transfer retry injection remains local-mock evidence only.**

## Phase 1 (local mock only — not live evidence)

`contracts/BlindDock.sol` implements the full per-order product line:

- buyer creates an order with encrypted `orderedQty` and `unitPrice`, escrows via ERC-7984 `confidentialTransferFrom` using a pre-approved operator, and the public `funded` flag is verified onchain with the gateway proof;
- supplier decrypts terms, names one driver, confirms the auditor and deadlines, accepts and later submits encrypted `billedQty` once;
- clerk and driver each submit one encrypted blind count; each role is ACL-allowed only on its own count;
- settlement computes `accepted = min(billable, clerkCount, driverCount)` and `heldQty = min(billable, max(clerkCount, driverCount)) - accepted` with FHE, fixes encrypted targets `payReq`, `heldReq` (stored as `heldAmount`) and `refundReq = escrow - payReq - heldReq`, and attempts supplier pay and buyer refund with `_trySend`;
- failed, reverted or zero-return transfers leave the order in `SettlementPending` with a public encrypted completion flag `(paidOut == payReq) && (refundedOut == refundReq)`. Anyone may call `retrySettlementTransfers`; it sends only encrypted outstanding `payReq - paidOut` and `refundReq - refundedOut` to the fixed supplier and buyer and never changes targets or recipients. `finalizeSettlementTransfers` verifies the completion proof and must see true; only then does the public `heldAmount > 0` flag become active for `finalizeSettlement` to move to `Settled` or `Disputed`;
- if held, the supplier may accept the held amount back to the buyer, the auditor may submit one encrypted `awardQty`, or after the dispute deadline anyone may trigger a 50/50 split with the odd base unit to the buyer. Each decision fixes encrypted supplier/buyer targets and attempts transfers; the order enters `ResolutionPending`, not `Resolved`. Anyone may call `retryResolution` to send only encrypted outstanding differences to the fixed recipients; `finalizeResolution` verifies the public completion proof and must see true before `Resolved` (and `DisputeResolved`) is emitted;
- retries track cumulative actual moved amounts, so a failed, zero or partial transfer cannot lose funds or pay the same amount twice. All amounts stay encrypted, events/getters/errors reveal no amounts, and the public getter surface is unchanged: only the public encrypted booleans in the existing `settlementFlag` handle slot are decryptable, and status `ResolutionPending = 11` is appended without changing status numbers `0..10`;
- missing counts at the count deadline hold `billable * unitPrice` and never settle on a single count; unaccepted or undispatched orders refund the buyer; `retryRefund` is idempotent.

Local mock verification (Hardhat cleartext mock network + local `MockConfidentialToken`, **labelled mock and NOT real Zama FHE or live evidence**):

- `npm run phase1:focused` — 19 focused local mock tests, including 13 original cases plus 6 fail-then-retry tests: settlement supplier pay zero-return failure, settlement refund failure while supplier pay succeeds, count-expiry refund revert, supplier-accept zero-transfer resolution failure, auditor-award double zero-transfer failure, and auditor-timeout double revert failure. Each retry test checks pending state, completion-proof gating, no double payment, immutable decided targets, attacker retry/finalize behavior, and final balances against the plaintext reference.
- `npm run phase1:reference` — fixed-seed (`0xb11d0c`) 100-case suite compared against a plaintext reference, checking encrypted handles, accounting invariants and token balance deltas on every case through the two-stage settlement proof and resolution finalization. Exact run output: [docs/phase1-mock-reference-output.txt](docs/phase1-mock-reference-output.txt).
- Settlement truth table, guards, retry flow and privacy notes: [docs/TRUTH_TABLE.md](docs/TRUTH_TABLE.md).

These tests only prove local logic. Phase 2 later verified live on chain 97: real Zama FHE host contracts, cUSDCMock `confidentialTransferFrom`/operator behavior, gateway proof verification, gas/HCU, live ACL denial and live finalization with completion/held proofs. The live run did not inject cUSDCMock reverts or partial transfers, so those retry paths remain local-mock evidence; the mock token's `setTransferFailure` injection is local test tooling only.

## Phase 2 live evidence (BSC testnet chain 97)

Live deployment on 2027-01-01, using real Zama FHE host contracts and live cUSDCMock (no mock network or mock token):

- Contract `0xfed80e9d5a04531bd6299f35a9f13b73160a7237`, deploy tx [`0x87a6d949639b45795657ffbb33af47eda1c07609ab6e3db2b9a2907345802422`](https://testnet.bscscan.com/tx/0x87a6d949639b45795657ffbb33af47eda1c07609ab6e3db2b9a2907345802422) at block `151775172`, gas `4,280,555`, onchain code `18,992` bytes; compiler `0.8.27+commit.40a35a09`, EVM `cancun`, optimizer runs `200`. Deployed source commit `fb83466423e3db6c1140cf85e08140915b6d9056`, unchanged.
- Sourcify: `VERIFIED`, exact match creation and runtime, ABI `43/43` entries exact canonical match, verifiedAt `2027-01-01T00:22:23Z`; lookup `https://sourcify.dev/server/v2/contract/97/0xfed80e9d5a04531bd6299f35a9f13b73160a7237`.
- **40/40 live deliveries PASS**: exact, short, over, overbilled, disagreeing counts 92/95 held 30 cUSDC, duplicate `submitClerkCount` guard, wrong-wallet clerk/driver guards, underfunded poor buyer (`FailedFunding`), expired unaccepted refund, accepted-no-dispatch refund, missing one count with auditor award 92 (supplier 920 / buyer 80 cUSDC), missing both counts with billed 80 and award 50 (supplier 500 / buyer 300 cUSDC, 200 refund), auditor timeout 50/50 odd base unit to buyer, zero-value transfer 0/0, plus further exact/short/over/overbilled cases. Every PASS checks decrypted values against the plaintext reference, `paid + refund + held = escrow`, held-resolution split, buyer/supplier confidential balance deltas, and guard revert simulations.
- **20/20 unauthorized decryption attempts denied** with `NotEntitledError` (`NOT_ENTITLED`); **2/2 authorized role reads** pass (`clerkCount=97` on order 5, `driverCount=98` on order 6). Only public booleans (`fundingFlag`, settlement completion, `held > 0` held flag, resolution completion) are publicly decryptable; no qty, price or amount is public.
- **347 txs**: gas median `397,614` (max `1,597,596`), global HCU max `3,990,064` of `20,000,000`, max depth `1,727,000` of `5,000,000`, 0 undecoded executor logs, total fee `0.01967480 tBNB`.
- **Timing medians**: flow `291,031` ms (uninterrupted `289,780`, n=38 excluding resumed ids 3 and 33), settlement finalization `108,086` ms, resolution `71,241` ms, total with pre-encryption `356,275` ms (uninterrupted `354,332`).
- Honest workarounds: RPC `txpool is full` congestion, explicit `0.1 gwei` gas price on the data-seed RPC, role tBNB gas top-ups after diagnosing low-gas `submitClerkCount` reverts, one abandoned scenario 9 order replaced by order 10, resumed timing gaps for scenarios 3 and 33, archived 22 ACL-check script `ReferenceError` records, and a duplicate extra `100,000 USDCMock` underlying mint in pre-fund. All raw records are kept.
- Limits: testnet and test money only; chain cannot verify physical contents; external cUSDCMock trust assumptions remain; live token revert/partial-transfer failure injection was not tested (Phase 1 mock only); Phase 3 frontend not started.

Full per-scenario proof tables with tx hashes, gas/HCU, decrypted values, ACL attempts and limitations: [docs/proofs.md](docs/proofs.md). Narrative and raw files: [docs/EVIDENCE.md](docs/EVIDENCE.md) section 10, [docs/phase2-live-result.json](docs/phase2-live-result.json), [docs/phase2-verification.json](docs/phase2-verification.json). Regenerate proofs with `npm run phase2:proofs`.

## Phase 0 proof

Live gate transaction on BSC testnet:
[`0xe204b4a980b3707e8074d76dbc9827f712c9a117ff1a853bdd8d947be813f06d`](https://testnet.bscscan.com/tx/0xe204b4a980b3707e8074d76dbc9827f712c9a117ff1a853bdd8d947be813f06d)
at gate contract `0x07f5457d18fe92c4f4159f98f040eb6f0fef6dc3`.

What that live run proved with real Zama FHE host contracts and live cUSDCMock:

- four encrypted `euint64` inputs under one input proof: ordered qty `100`, clerk count `92`, driver count `92`, unit price `10,000,000` base units (10 cUSDC at 6 decimals);
- encrypted `min(ordered, clerk, driver)` and `min * price` gave `92` and `920,000,000` base units (920 cUSDC);
- cUSDCMock `confidentialTransfer` returned a `transferred` handle whose decrypted value was `920,000,000`;
- buyer, supplier and auditor could each decrypt `lowestQty`, `payment` and `transferred`; supplier cUSDC balance delta was `+920,000,000`;
- outsider decryption of `payment` failed with `NotEntitledError` (`NOT_ENTITLED`);
- gas used for the gate run: `1,107,997`; HCU `1,620,032` of the `20,000,000` per-tx limit; max HCU depth `1,403,000` of `5,000,000`.

Full proof tables, tx hashes for every step, versions, addresses, failures from earlier attempts and limits: [docs/EVIDENCE.md](docs/EVIDENCE.md). Raw result JSON: [docs/phase0-live-result.json](docs/phase0-live-result.json).

The local test `npm run phase0:local` uses a mock token on the Hardhat cleartext network. It is labelled mock and is **not** gate evidence.

## Reproduce

Requires Node.js >= 22.23.4 (measured with Node v26.13.1 / npm 11.20.0).

```bash
npm install
npm run compile
npm run phase0:local       # local mock preflight (not live evidence)
npm run phase1:focused     # Phase 1 focused local mock suite (not live evidence)
npm run phase1:reference   # Phase 1 fixed-seed 100-case local mock suite (recorded run: 140,866 ms)
npm run phase0:live        # live BSC testnet gate; writes docs/phase0-live-result.json
npm run phase2:live        # live chain 97 deliveries, ACL attempts, stats; resumes PASS entries; writes docs/phase2-live-result.json
npm run phase2:verify      # Sourcify source + ABI verification; writes docs/phase2-verification.json
npm run phase2:proofs      # regenerate docs/proofs.md from raw Phase 2 evidence
```

`npm run phase0:live` reads a git-ignored `.env` with throwaway testnet keys, RPC URLs and the cUSDCMock/USDCMock addresses (see [docs/EVIDENCE.md](docs/EVIDENCE.md), section 6). `npm run phase2:live` uses throwaway testnet keys (`BUYER_PRIVATE_KEY`, `SUPPLIER_PRIVATE_KEY`, `AUDITOR_PRIVATE_KEY`, `OUTSIDER_PRIVATE_KEY`), `BSC_TESTNET_RPC_URL`, `BSC_TESTNET_CHAIN_ID=97`, `CUSDC_ADDRESS`, `USDC_ADDRESS`, optional `SEPOLIA_RPC_URL`; the final recorded batches used `BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545 PHASE2_GAS_PRICE_WEI=100000000`. The buyer wallet needs tBNB for gas. Never commit `.env` or share private keys.

## Layout

- `contracts/BlindDockGate.sol` — Phase 0 gate contract (one-shot, buyer-only `run`).
- `contracts/BlindDock.sol` — Phase 1 full BlindDock contract.
- `contracts/mocks/MockConfidentialToken.sol` — local-only mock token with local-only failure injection (`setTransferFailure`/`clearTransferFailure`) for retry tests; not ERC-7984 and not production token code.
- `test/BlindDockGate.ts` — Phase 0 local mock preflight.
- `test-harness/BlindDockHarness.ts` — shared local mock test harness.
- `test/BlindDock.ts` — Phase 1 focused local mock suite.
- `test/BlindDockReference.ts` — Phase 1 fixed-seed 100-case local mock suite.
- `docs/TRUTH_TABLE.md` — settlement truth table, guards and privacy notes.
- `docs/phase1-focused-output.txt` — exact local mock output for the focused suite and Phase 0 local preflight (`20 passing` = 19 focused + 1 preflight).
- `docs/phase1-mock-reference-output.txt` — exact local mock run output for the reference suite.
- `scripts/phase0-live.mjs` — live BSC testnet gate script and evidence recorder.
- `scripts/phase2-live.mjs` — live chain 97 deployment/delivery/ACL/statistics script with bounded retries and step-aware resume.
- `scripts/phase2-verify.mjs` — Sourcify source + ABI verification script.
- `scripts/phase2-proofs.mjs` — generates `docs/proofs.md` from raw Phase 2 evidence.
- `docs/EVIDENCE.md`, `docs/phase0-live-*.json` — Phase 0 evidence, including failed attempts; `docs/EVIDENCE.md` section 10 covers Phase 2.
- `docs/proofs.md`, `docs/phase2-live-result.json`, `docs/phase2-verification.json` — Phase 2 live proof tables, raw evidence and Sourcify verification.

## Privacy boundary and limits for Phase 0

- Test values and testnet funds only; no real users or revenue.
- The gate intentionally lets buyer, supplier and auditor decrypt all three gate handles. Clerk/driver minimal ACL isolation is part of Phase 1, not this gate.
- The chain cannot know physical contents; Phase 0 does not test underfunding, zero-value transfers, missing counts, timeouts or auditor flows live. Those belong to Phase 1.
- cUSDCMock was compiled on FHEVM 0.13.0 / OZ confidential 0.5.3 while this repo uses `@fhevm/solidity` 0.14.9; live calls succeeded but the version skew must be re-checked.
- The live script overrides the Sepolia key-verification RPC to `https://sepolia.drpc.org` (preset publicnode URL returned HTTP 403 here) and shifts SDK `Date.now` backward when the local clock leads the relayer clock. Both are test-harness workarounds recorded in evidence.

## License

[BSD-3-Clause-Clear](LICENSE)
