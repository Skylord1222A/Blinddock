# BlindDock

Blind receiving and confidential settlement on BNB Chain with Zama FHE.

**Current status: Phase 0 gate passed on BSC testnet (chain 97) on 2026-12-31.** Only the Phase 0 gate exists. The full BlindDock contract, settlement truth table, live delivery suite, frontend and submission docs are **not built yet** and await explicit Phase 1 approval.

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
npm run phase0:local   # local mock preflight (not live evidence)
npm run phase0:live    # live BSC testnet gate; writes docs/phase0-live-result.json
```

`npm run phase0:live` reads a git-ignored `.env` with throwaway testnet keys, RPC URLs and the cUSDCMock/USDCMock addresses (see [docs/EVIDENCE.md](docs/EVIDENCE.md), section 6). The buyer wallet needs tBNB for gas. Never commit `.env` or share private keys.

## Layout

- `contracts/BlindDockGate.sol` — Phase 0 gate contract (one-shot, buyer-only `run`).
- `contracts/mocks/MockConfidentialToken.sol` — local-only mock token, not ERC-7984.
- `test/BlindDockGate.ts` — local mock preflight.
- `scripts/phase0-live.mjs` — live BSC testnet gate script and evidence recorder.
- `docs/EVIDENCE.md`, `docs/phase0-live-*.json` — Phase 0 evidence, including failed attempts.

## Privacy boundary and limits for Phase 0

- Test values and testnet funds only; no real users or revenue.
- The gate intentionally lets buyer, supplier and auditor decrypt all three gate handles. Clerk/driver minimal ACL isolation is part of Phase 1, not this gate.
- The chain cannot know physical contents; Phase 0 does not test underfunding, zero-value transfers, missing counts, timeouts or auditor flows live. Those belong to Phase 1.
- cUSDCMock was compiled on FHEVM 0.13.0 / OZ confidential 0.5.3 while this repo uses `@fhevm/solidity` 0.14.9; live calls succeeded but the version skew must be re-checked.
- The live script overrides the Sepolia key-verification RPC to `https://sepolia.drpc.org` (preset publicnode URL returned HTTP 403 here) and shifts SDK `Date.now` backward when the local clock leads the relayer clock. Both are test-harness workarounds recorded in evidence.

## License

[BSD-3-Clause-Clear](LICENSE)
