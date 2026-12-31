# BlindDock settlement truth table

Status: **Phase 1 reference and local mock only.** Every row below is checked by the local Hardhat cleartext mock tests. This is **not** live testnet FHE evidence; live BSC testnet deliveries and the 20 unauthorized-decryption attempts belong to Phase 2.

## Units and limits

- Quantities (`orderedQty`, `billedQty`, clerk/driver counts, `awardQty`, `heldQty`, `accepted`) are whole items stored as `euint64`.
- `unitPrice` and all token amounts are in the ERC-7984 token's base units. `BlindDock` reads `token.decimals()` at construction; for cUSDCMock/USDCMock this is 6, so `1 cUSDC = 1,000,000` base units.
- `MAX_QTY = 1,000,000` items and `MAX_UNIT_PRICE = 1,000,000,000,000` base units. Their product is `1e18`, below `type(uint64).max = 18,446,744,073,709,551,615`.
- Orders outside those ranges are not rejected in plaintext (which would leak the encrypted input). They are clamped to a zero required amount, marked `rangeOk = false`, and end in `FailedFunding` after public proof finalization.

## Encrypted definitions

For a funded order with escrow `E` (the actual amount returned by the token's `confidentialTransferFrom`):

| Name              | Encrypted formula                                                 | Meaning                                               |
| ----------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| `billable` `B`    | `min(orderedQty, billedQty)`                                      | quantity the supplier can bill after dispatch         |
| `accepted` `A`    | `min(B, clerkCount, driverCount)`                                 | quantity accepted under both blind counts             |
| `upper` `U`       | `min(B, max(clerkCount, driverCount))`                            | highest counted quantity capped at billable           |
| `heldQty` `Hq`    | `U - A`                                                           | disputed quantity between the two counts              |
| `payReq`          | `A * unitPrice`                                                   | requested supplier payment                            |
| `heldReq`         | `Hq * unitPrice`                                                  | requested hold for the disputed quantity              |
| `refundReq`       | `E - payReq - heldReq`                                            | requested buyer refund                                |
| `paidOut` `P`     | returned amount of `token.confidentialTransfer(supplier, payReq)` | actually moved to supplier                            |
| `refundedOut` `R` | returned amount of `token.confidentialTransfer(buyer, refundReq)` | actually moved to buyer                               |
| `heldAmount` `H`  | `E - P - R`                                                       | remains in contract escrow for the dispute            |
| public flag       | `held = (H > 0)`                                                  | the only settlement boolean made publicly decryptable |

With a standard full-transfer token, `P = A * unitPrice`, `R = refundReq`, and `H = Hq * unitPrice`. The contract always uses the returned `transferred` handle, not the requested amount, because ERC-7984 transfers return a moved amount and can move 0 without reverting.

Accounting invariant after settlement or count expiry:

```
P + R + H = E
```

After dispute resolution (when held):

```
resolutionToSupplier + resolutionToBuyer = H
```

## Main truth table

Rows use local mock example values; `price = 10 cUSDC` means `10,000,000` base units. Amounts below are in base units.

| Case                               | Inputs (`ordered`, `billed`, counts, resolution)                           | Encrypted result (`accepted`, `heldQty`, `paidOut`, `refundedOut`, `heldAmount`)                                 | Public flag / status      | Final supplier / buyer outcome                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------- |
| Exact                              | `100 @ 10 cUSDC`, billed `100`, clerk `100`, driver `100`                  | `A=100`, `Hq=0`, `P=1,000,000,000`, `R=0`, `H=0`                                                                 | `held=false`, `Settled`   | supplier `+1,000,000,000`; buyer `-1,000,000,000`                                                    |
| Agreed shortage                    | `100 @ 10`, billed `92`, clerk `92`, driver `92`                           | `A=92`, `Hq=0`, `P=920,000,000`, `R=80,000,000`, `H=0`                                                           | `held=false`, `Settled`   | supplier `+920,000,000`; buyer `-920,000,000`                                                        |
| Overbilled                         | `10 @ 10`, billed `100`, clerk `10`, driver `10`                           | `B=10`, `A=10`, `Hq=0`, `P=100,000,000`, `R=0`, `H=0`                                                            | `held=false`, `Settled`   | supplier `+100,000,000`; buyer `-100,000,000`                                                        |
| Counts exceed billable             | `10 @ 10`, billed `8`, clerk `12`, driver `20`                             | `B=8`, `A=8`, `U=8`, `Hq=0`, `P=80,000,000`, `R=20,000,000`, `H=0`                                               | `held=false`, `Settled`   | supplier `+80,000,000`; buyer `-80,000,000`                                                          |
| Zero-value                         | `100 @ 10`, billed `0`, clerk `0`, driver `0`                              | `B=0`, `A=0`, `Hq=0`, `P=0`, `R=1,000,000,000`, `H=0`                                                            | `held=false`, `Settled`   | supplier `0`; buyer `0` net (full refund)                                                            |
| Counts disagree                    | `100 @ 10`, billed `100`, clerk `92`, driver `95`                          | `A=92`, `U=95`, `Hq=3`, `P=920,000,000`, `R=50,000,000`, `H=30,000,000`                                          | `held=true`, `Disputed`   | see resolution rows                                                                                  |
| Disputed, supplier accepts held    | above, supplier calls `supplierAcceptHeld` before dispute deadline         | `awardedQty=0`, `resolutionToSupplier=0`, `resolutionToBuyer=30,000,000`                                         | `Resolved`                | supplier `+920,000,000` total; buyer `-920,000,000` net (`R=50,000,000` + `30,000,000`)              |
| Disputed, auditor award            | above, auditor submits `awardQty=2`                                        | `awardedQty=2`, `resolutionToSupplier=20,000,000`, `resolutionToBuyer=10,000,000`                                | `Resolved`                | supplier `+940,000,000` total; buyer `-940,000,000` net                                              |
| Disputed, auditor award capped     | above with `heldQty=3`, auditor submits `awardQty=92`                      | `awardedQty=3`, `resolutionToSupplier=30,000,000`, `resolutionToBuyer=0`                                         | `Resolved`                | supplier `+950,000,000`; buyer `-950,000,000`                                                        |
| Disputed, auditor timeout          | above, dispute deadline passes                                             | supplier gets `H/2 = 15,000,000`; buyer gets `H - 15,000,000 = 15,000,000`                                       | `Resolved`                | supplier `+935,000,000`; buyer `-935,000,000`                                                        |
| Missing one count (driver missing) | `100 @ 10`, billed `100`, clerk `92` only at count deadline                | `A=0`, `Hq=B=100`, `P=0`, `R=0`, `H=100 * 10 = 1,000,000,000`                                                    | `held=true`, `Disputed`   | never settles on the single clerk count; see next row                                                |
| Missing driver, auditor award      | above, auditor submits `awardQty=92`                                       | `awardedQty=92`, `resolutionToSupplier=920,000,000`, `resolutionToBuyer=80,000,000`                              | `Resolved`                | supplier `+920,000,000`; buyer `-920,000,000`                                                        |
| Missing clerk with auditor award   | `100 @ 10`, billed `100`, driver `95` only, auditor submits `awardQty=95`  | `Hq=100`, `H=1,000,000,000`, `awardedQty=95`, `resolutionToSupplier=950,000,000`, `resolutionToBuyer=50,000,000` | `Disputed` -> `Resolved`  | supplier `+950,000,000`; buyer `-950,000,000`                                                        |
| Missing both counts                | `100 @ 10`, billed `80`, no counts at count deadline                       | `B=80`, `A=0`, `Hq=80`, `P=0`, `R=200,000,000`, `H=800,000,000`                                                  | `held=true`, `Disputed`   | unbilled `200,000,000` already refunded; see next row                                                |
| Missing both, auditor award        | above, auditor submits `awardQty=50`                                       | `awardedQty=50`, `resolutionToSupplier=500,000,000`, `resolutionToBuyer=300,000,000`                             | `Resolved`                | supplier `+500,000,000`; buyer `-500,000,000` net (`200,000,000` refund + `300,000,000` held return) |
| Auditor timeout, odd base unit     | `1 @ 3` base units, billed `1`, clerk `1`, driver `0`                      | `A=0`, `Hq=1`, `P=0`, `R=0`, `H=3`; timeout: supplier `floor(3/2)=1`, buyer `3-1=2`                              | `held=true` -> `Resolved` | supplier `+1`; buyer `-1`; odd base unit goes to buyer                                               |
| Underfunded buyer                  | required `100,000,000`, buyer has 0 / did not wrap enough; token moves `0` | funding flag `false`; `refundedOut=0`, `paidOut=0`, effective order zero                                         | `FailedFunding`           | no supplier payment; zero moved back; other orders' escrow untouched                                 |
| Invalid encrypted range            | ordered `0`, price `0`, `ordered > MAX_QTY`, or `price > MAX_UNIT_PRICE`   | requested transfer clamped to `0`, funding flag `false`                                                          | `FailedFunding`           | no token movement; no overflow                                                                       |
| Supplier never accepts             | funded, no `supplierAccept` before accept deadline                         | full `E` refunded to buyer (`refundedOut=E`)                                                                     | `Cancelled`               | supplier `0`; buyer `0` net                                                                          |
| Supplier accepts, never dispatches | accepted, no `dispatch` before dispatch deadline                           | full `E` refunded to buyer                                                                                       | `Cancelled`               | supplier `0`; buyer `0` net; dispatch after deadline reverts                                         |

The auditor timeout split uses floor division for the supplier (`FHE.div(H, 2)`) and gives the remainder to the buyer, so an odd number of base units always favors the buyer.

## Status transitions and guards

| From                          | Action                  | Who      | Guard                                                                                                                | To                                                                           |
| ----------------------------- | ----------------------- | -------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| none                          | `createOrder`           | buyer    | distinct nonzero roles; item 1..120 bytes; strictly increasing future deadlines                                      | `FundingPending`                                                             |
| `FundingPending`              | `finalizeFunding`       | anyone   | stored `fundingFlag` is publicly decryptable; valid gateway proof for `abi.encode(funded)`                           | `AwaitingAcceptance` if true, `FailedFunding` + refund moved amount if false |
| `AwaitingAcceptance`          | `supplierAccept`        | supplier | before/equal accept deadline; exact auditor and deadlines; nonzero driver distinct from buyer/supplier/clerk/auditor | `AwaitingDispatch`                                                           |
| `AwaitingAcceptance`          | `cancelUnaccepted`      | anyone   | after accept deadline                                                                                                | `Cancelled` + full refund                                                    |
| `AwaitingDispatch`            | `dispatch`              | supplier | before/equal dispatch deadline; encrypted `billedQty` once                                                           | `CountsPending`                                                              |
| `AwaitingDispatch`            | `refundUndispatched`    | anyone   | after dispatch deadline                                                                                              | `Cancelled` + full refund                                                    |
| `CountsPending`               | `submitClerkCount`      | clerk    | before/equal count deadline; once; own encrypted count                                                               | `CountsPending`                                                              |
| `CountsPending`               | `submitDriverCount`     | driver   | before/equal count deadline; once; own encrypted count                                                               | `CountsPending`                                                              |
| `CountsPending`               | `settle`                | anyone   | both counts present                                                                                                  | `SettlementPending`                                                          |
| `CountsPending`               | `expireCounts`          | anyone   | after count deadline and not both counts present                                                                     | `SettlementPending`                                                          |
| `SettlementPending`           | `finalizeSettlement`    | anyone   | stored `settlementFlag` is publicly decryptable; valid gateway proof for `abi.encode(held)`                          | `Disputed` if true, `Settled` if false                                       |
| `Disputed`                    | `supplierAcceptHeld`    | supplier | before/equal dispute deadline                                                                                        | `Resolved`                                                                   |
| `Disputed`                    | `auditorAward`          | auditor  | before/equal dispute deadline; encrypted award once                                                                  | `Resolved`                                                                   |
| `Disputed`                    | `resolveAuditorTimeout` | anyone   | after dispute deadline                                                                                               | `Resolved`                                                                   |
| `Cancelled` / `FailedFunding` | `retryRefund`           | anyone   | attempts to send `escrowAmount - refundedOut` to buyer; idempotent when nothing is outstanding                       | unchanged                                                                    |

All state-changing functions are `nonReentrant`. Duplicate submissions, wrong-role calls, wrong-state calls and double settlement revert. Settlement cannot happen on one count.

## Proof verification and privacy checks

- `fundingFlag` and `settlementFlag` are the only `ebool` values made publicly decryptable. `finalizeFunding` and `finalizeSettlement` require `FHE.isPubliclyDecryptable(flag)` and call `FHE.checkSignatures([flagHandle], abi.encode(value), proof)`.
- Focused local mock tests reject: dummy proofs, a correct proof for the wrong boolean, and a proof for a different order's flag handle.
- No quantity, price or amount is emitted in events or returned as plaintext by getters. Events expose wallets, deadlines, item name, status transitions, role index for count submission, resolution type and the public flags only.
- ACL checks in the local mock suite: clerk and driver can decrypt only their own count while counting; buyer and supplier cannot decrypt blind counts; auditor receives dispute record access only after `Disputed` (ordered, unit price, billed, billable, counts that exist, accepted, heldQty, heldAmount) and never `paidOut`/`refundedOut`; outsiders decrypt nothing confidential.
- The buyer must wrap a **round** cUSDC balance in advance and call `setOperator(BlindDock, expiry)`. Wrapping reveals the wrapped amount onchain, so the buyer must not wrap the exact order value.

## What this table does not prove

- Local Hardhat tests use FHEVM's cleartext mock network and a local mock token (`contracts/mocks/MockConfidentialToken.sol`), not real Zama FHE or live ERC-7984 cUSDCMock. They are labelled mock and are not live evidence.
- Live cUSDCMock `confidentialTransferFrom`, operator approval, zero/insufficient transfer return behavior, public proof verification through the official gateway, gas/HCU and live ACL denial are verified in Phase 2 on BSC testnet chain 97.
- External token failure (owner pause/block/upgrade/observer) is a trust assumption documented in the threat model; `heldAmount` is always the remaining contract escrow `E - P - R`, and `retryRefund` covers failed-funding/cancelled refunds only.
