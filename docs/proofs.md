# BlindDock Phase 2 live proofs

- **Generated:** 2027-01-01T11:45:16.242Z from `docs/phase2-live-result.json` and `docs/phase2-verification.json`.
- **Network:** live BSC testnet chain `97` with real Zama FHE host contracts and live cUSDCMock. No Hardhat mock network or mock token is used for this evidence.
- **Result:** **PASS** — 40/40 orders PASS; 20/20 unauthorized decryption attempts denied; 2/2 authorized role reads passed; 0 undecoded executor logs.
- **Contract:** `0xfed80e9d5a04531bd6299f35a9f13b73160a7237` (18992 onchain bytes).
- **Deployment tx:** [`0x87a6d949639b45795657ffbb33af47eda1c07609ab6e3db2b9a2907345802422`](https://testnet.bscscan.com/tx/0x87a6d949639b45795657ffbb33af47eda1c07609ab6e3db2b9a2907345802422) at block `151775172`.
- **Compiler:** `0.8.27+commit.40a35a09`, EVM `cancun`, optimizer `{"enabled":true,"runs":200}`.
- **Source verification (Sourcify):** `VERIFIED`; match `exact_match`, creation `exact_match`, runtime `exact_match`, verifiedAt `2027-01-01T00:22:23Z`; ABI local/remote `43/43`, canonical exact match `true`. https://sourcify.dev/server/v2/contract/97/0xfed80e9d5a04531bd6299f35a9f13b73160a7237
- **Deployed contract source commit:** `fb83466423e3db6c1140cf85e08140915b6d9056` (`contracts/BlindDock.sol` identical to that commit in this checkout). Raw evidence recorded run git HEAD `6333fe90c48a6bc5528d651b3ca14d2f21562393` with trackedDirty `true` (run scripts and docs were committed after the live batch); this proofs file was generated at git HEAD `ffb5cd7d1cbee913751f27b202e9a49191e31f76` from the committed run scripts and raw evidence.
- **Raw evidence:** `docs/phase2-live-result.json`, `docs/phase2-verification.json`. Full decrypted handles, ACL handles and per-tx executor logs are in the raw JSON.
- **Clock note:** machine clock led the relayer and chain by about 432.668 s at run start; the live script shifts SDK `Date.now` backward only when needed and records `clockSync` in raw evidence.

## 1. Deployment, pre-funding and source verification

| Item                                                                                                                                     | Transaction / value                                                                                                                                                       |     Block |     Gas |       Fee (wei) | Status  |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | --------------: | ------- |
| Deploy BlindDock                                                                                                                         | [`0x87a6d949639b45795657ffbb33af47eda1c07609ab6e3db2b9a2907345802422`](https://testnet.bscscan.com/tx/0x87a6d949639b45795657ffbb33af47eda1c07609ab6e3db2b9a2907345802422) | 151775172 | 4280555 | 428055500000000 | success |
| Pre-fund: mintUnderlying                                                                                                                 | [`0x5e76337ed5dc4146566db97ef7af69439456f1593f54a9ad526f669a9934e6da`](https://testnet.bscscan.com/tx/0x5e76337ed5dc4146566db97ef7af69439456f1593f54a9ad526f669a9934e6da) | 151775743 |   52587 |   5258700000000 | success |
| Pre-fund: approveUnderlying                                                                                                              | [`0x261f2abb2e0dc803d8cdf8811fc7ff87b308c4e6e2a9adf2cc5dec53f27693ca`](https://testnet.bscscan.com/tx/0x261f2abb2e0dc803d8cdf8811fc7ff87b308c4e6e2a9adf2cc5dec53f27693ca) | 151775758 |   46904 |   4690400000000 | success |
| Pre-fund: wrap                                                                                                                           | [`0xbce66aa7e07c6bc62003571f98a688fc94543c8f8299d38583518970a5489f7c`](https://testnet.bscscan.com/tx/0xbce66aa7e07c6bc62003571f98a688fc94543c8f8299d38583518970a5489f7c) | 151775212 |  374973 |  37497300000000 | success |
| Pre-fund: setOperator                                                                                                                    | skipped: operator already set                                                                                                                                             |         - |       - |               - | skipped |
| Pre-fund: poorBuyerSetOperator                                                                                                           | [`0x5b0dbd76ce7ea6c1d6e181b4c7c8759d2567d2d32be2a0e0af362bb3b773ea31`](https://testnet.bscscan.com/tx/0x5b0dbd76ce7ea6c1d6e181b4c7c8759d2567d2d32be2a0e0af362bb3b773ea31) | 151775836 |   51234 |   5123400000000 | success |
| tBNB gas funding: supplier (3000000000000000 wei to `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`)                                        | [`0xed47e5ea8a049092d6f45141b6c5466768c39d5107ef3e2d322b31a238b70720`](https://testnet.bscscan.com/tx/0xed47e5ea8a049092d6f45141b6c5466768c39d5107ef3e2d322b31a238b70720) | 151775178 |   21000 |   2100000000000 | success |
| tBNB gas funding: clerk (800000000000000 wei to `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36`)                                            | [`0xaf0003ad7a53261ed5f545f0a968ac83dbcd9297535af92bd330229fc653847a`](https://testnet.bscscan.com/tx/0xaf0003ad7a53261ed5f545f0a968ac83dbcd9297535af92bd330229fc653847a) | 151775182 |   21000 |   2100000000000 | success |
| tBNB gas funding: driver (800000000000000 wei to `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB`)                                           | [`0x684f4215fdc6d8a2c9ae1c76de4876f5591b00cd7b87caac560049add178f5bc`](https://testnet.bscscan.com/tx/0x684f4215fdc6d8a2c9ae1c76de4876f5591b00cd7b87caac560049add178f5bc) | 151775186 |   21000 |   2100000000000 | success |
| tBNB gas funding: auditor (700000000000000 wei to `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`)                                          | [`0xbeac450b5fd652678c2cf8fb5d7fc9883360e31b44de5982d7ae0792ffa9d35a`](https://testnet.bscscan.com/tx/0xbeac450b5fd652678c2cf8fb5d7fc9883360e31b44de5982d7ae0792ffa9d35a) | 151775191 |   21000 |   2100000000000 | success |
| tBNB gas funding: outsider (700000000000000 wei to `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B`)                                         | [`0x3fe2e0dc0a6562392d5186e4811b92c98ecd0cc266af4da953b264ed35a3f4c4`](https://testnet.bscscan.com/tx/0x3fe2e0dc0a6562392d5186e4811b92c98ecd0cc266af4da953b264ed35a3f4c4) | 151775195 |   21000 |   2100000000000 | success |
| tBNB gas funding: poorBuyer (1500000000000000 wei to `0x2D4b49A8C71951eF40f89a6Db000cFAfb1DE2787`)                                       | [`0x475e38f8a400c4a49450459b67b7978ef2110f041027a26eb62410decc95e7d2`](https://testnet.bscscan.com/tx/0x475e38f8a400c4a49450459b67b7978ef2110f041027a26eb62410decc95e7d2) | 151775200 |   21000 |   2100000000000 | success |
| tBNB gas top-up: clerk (1983449300000000 wei to `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36`, 16550700000000 -> 2000000000000000 wei)    | [`0x46d66a2da76d57904ae67ba4055830702ba372e2a0e51976d0c39cc0c255e840`](https://testnet.bscscan.com/tx/0x46d66a2da76d57904ae67ba4055830702ba372e2a0e51976d0c39cc0c255e840) | 151814547 |   21000 |   2100000000000 | success |
| tBNB gas top-up: driver (1951373250000000 wei to `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB`, 48626750000000 -> 2000000000000000 wei)   | [`0xcb28fb70886b5295d371f0dd28921ebc71812049a35f87404d60b2e2b056d976`](https://testnet.bscscan.com/tx/0xcb28fb70886b5295d371f0dd28921ebc71812049a35f87404d60b2e2b056d976) | 151814623 |   21000 |   2100000000000 | success |
| tBNB gas top-up: auditor (1619518000000000 wei to `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`, 380482000000000 -> 2000000000000000 wei) | [`0xffe920ea46365fc232c4b843b2e986a537578c27950fc6d5fb31c2f0a5122227`](https://testnet.bscscan.com/tx/0xffe920ea46365fc232c4b843b2e986a537578c27950fc6d5fb31c2f0a5122227) | 151814700 |   21000 |   2100000000000 | success |

Pre-fund completed: `true`; buyer confidential balance after pre-fund: `100000000000` base units (handle `0x6953aac0c760137d6cccbd223383f7915dc5acfd7fff00000000000000610500`) (round pre-fund, not an order value). Token: `cUSDCMock`, decimals `6`, rate `1`, underlying `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC`.

Pre-fund history note: step records are merged across resumed pre-fund attempts. The recorded wrap tx (block `151775212`) predates the recorded mint tx (block `151775743`): an earlier pre-fund attempt had already obtained and approved underlying and wrapped it, then a resume minted an extra 100,000 USDCMock underlying and approved it, while the wrap step was not repeated because the buyer already held 100,000 cUSDCMock. The extra underlying sits in the buyer wallet and is not part of any order escrow; `preFund.tbnbFunding.*.balanceAfterWei` is a stale `0` field from the first attempt and is not a real balance.

Source verification record:

```json
{
  "status": "VERIFIED",
  "lookupUrl": "https://sourcify.dev/server/v2/contract/97/0xfed80e9d5a04531bd6299f35a9f13b73160a7237",
  "contract": {
    "match": "exact_match",
    "creationMatch": "exact_match",
    "runtimeMatch": "exact_match",
    "verifiedAt": "2027-01-01T00:22:23Z"
  },
  "abi": {
    "localEntries": 43,
    "remoteEntries": 43,
    "exactCanonicalMatch": true,
    "onlyLocal": [],
    "onlyRemote": []
  },
  "compilerVersion": "0.8.27+commit.40a35a09",
  "contractIdentifier": "project/contracts/BlindDock.sol:BlindDock",
  "pass": true
}
```

## 2. Scenario summary (all values in token base units, 6 decimals)

|   # | Scenario                         | Order | Final status         | Accepted |     Escrow |       Paid |     Refund |       Held | Resolution supplier/buyer | Buyer delta | Supplier delta | Invariants | Guards   |  Tx |              Flow ms |           Settle ms |     Resolve ms |
| --: | -------------------------------- | ----: | -------------------- | -------: | ---------: | ---------: | ---------: | ---------: | ------------------------- | ----------: | -------------: | ---------- | -------- | --: | -------------------: | ------------------: | -------------: |
|   1 | `exact_100`                      |     1 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |               380416 |              164946 |              - |
|   2 | `short_92_92`                    |     2 | PASS / Settled       |       92 | 1000000000 |  920000000 |   80000000 |          0 | 0/0                       |  -920000000 |      920000000 | PASS       | -        |   9 |               197652 |               94271 |              - |
|   3 | `over_counts_105_105`            |     3 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |  937256 (resume gap) | 713798 (resume gap) | - (resume gap) |
|   4 | `overbilled_120`                 |     4 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |               321716 |               98552 |              - |
|   5 | `duplicate_clerk_97`             |     5 | PASS / Settled       |       97 | 1000000000 |  970000000 |   30000000 |          0 | 0/0                       |  -970000000 |      970000000 | PASS       | 1/1 PASS |   9 |               558361 |              174844 |              - |
|   6 | `wrong_wallet_clerk_98`          |     6 | PASS / Settled       |       98 | 1000000000 |  980000000 |   20000000 |          0 | 0/0                       |  -980000000 |      980000000 | PASS       | 2/2 PASS |   9 |               468976 |              219859 |              - |
|   7 | `disagree_92_95_held30`          |     7 | PASS / Resolved      |       92 | 1000000000 |  920000000 |   50000000 |   30000000 | 0/30000000                |  -920000000 |      920000000 | PASS       | -        |  11 |               355787 |               91971 |          61408 |
|   8 | `underfunded_poor_buyer`         |     8 | PASS / FailedFunding |        0 |          0 |          0 |          0 |          0 | 0/0                       |           0 |              0 | PASS       | -        |   2 |               101841 |                   - |              - |
|   9 | `accepted_no_dispatch_refund`    |    10 | PASS / Cancelled     |        0 | 1000000000 |          0 | 1000000000 |          0 | 0/0                       |           0 |              0 | PASS       | -        |   4 |               608627 |                   - |              - |
|  10 | `expired_unaccepted_refund`      |    11 | PASS / Cancelled     |        0 | 1000000000 |          0 | 1000000000 |          0 | 0/0                       |           0 |              0 | PASS       | -        |   3 |               571316 |                   - |              - |
|  11 | `driver_missing_clerk92_award92` |    12 | PASS / Resolved      |        0 | 1000000000 |          0 |          0 | 1000000000 | 920000000/80000000        |  -920000000 |      920000000 | PASS       | -        |  10 |               779793 |               68033 |          71025 |
|  12 | `missing_both_billed80_award50`  |    13 | PASS / Resolved      |        0 | 1000000000 |          0 |  200000000 |  800000000 | 500000000/300000000       |  -500000000 |      500000000 | PASS       | -        |   9 |               760726 |               83078 |          71457 |
|  13 | `auditor_timeout_odd_1_3`        |    14 | PASS / Resolved      |        0 |          3 |          0 |          0 |          3 | 1/2                       |          -1 |              1 | PASS       | -        |  11 |              1330786 |              108187 |          73908 |
|  14 | `zero_value_transfer_0_0`        |    15 | PASS / Settled       |        0 | 1000000000 |          0 | 1000000000 |          0 | 0/0                       |           0 |              0 | PASS       | -        |   9 |               234829 |               82156 |              - |
|  15 | `short_80_80`                    |    16 | PASS / Settled       |       80 | 1000000000 |  800000000 |  200000000 |          0 | 0/0                       |  -800000000 |      800000000 | PASS       | -        |   9 |               234683 |              108965 |              - |
|  16 | `over_counts_110_110`            |    17 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |               289027 |              109585 |              - |
|  17 | `overbilled_150_counts_100`      |    18 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |               263418 |               84055 |              - |
|  18 | `overbilled_80_counts_90`        |    19 | PASS / Settled       |       80 | 1000000000 |  800000000 |  200000000 |          0 | 0/0                       |  -800000000 |      800000000 | PASS       | -        |   9 |               292269 |              108769 |              - |
|  19 | `exact_50`                       |    20 | PASS / Settled       |       50 |  500000000 |  500000000 |          0 |          0 | 0/0                       |  -500000000 |      500000000 | PASS       | -        |   9 |               290427 |              111728 |              - |
|  20 | `short_50_48`                    |    21 | PASS / Settled       |       48 |  500000000 |  480000000 |   20000000 |          0 | 0/0                       |  -480000000 |      480000000 | PASS       | -        |   9 |               287683 |              108103 |              - |
|  21 | `exact_120`                      |    22 | PASS / Settled       |      120 | 1200000000 | 1200000000 |          0 |          0 | 0/0                       | -1200000000 |     1200000000 | PASS       | -        |   9 |               288358 |              108086 |              - |
|  22 | `short_88_88`                    |    23 | PASS / Settled       |       88 | 1000000000 |  880000000 |  120000000 |          0 | 0/0                       |  -880000000 |      880000000 | PASS       | -        |   9 |               288241 |               81888 |              - |
|  23 | `over_counts_101_101`            |    24 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |               313881 |              107886 |              - |
|  24 | `overbilled_101_counts_99`       |    25 | PASS / Settled       |       99 | 1000000000 |  990000000 |   10000000 |          0 | 0/0                       |  -990000000 |      990000000 | PASS       | -        |   9 |               235208 |               81888 |              - |
|  25 | `exact_75`                       |    26 | PASS / Settled       |       75 |  750000000 |  750000000 |          0 |          0 | 0/0                       |  -750000000 |      750000000 | PASS       | -        |   9 |               315435 |              108603 |              - |
|  26 | `short_70_68`                    |    27 | PASS / Settled       |       68 |  700000000 |  680000000 |   20000000 |          0 | 0/0                       |  -680000000 |      680000000 | PASS       | -        |   9 |               288674 |               81822 |              - |
|  27 | `over_counts_200_200`            |    28 | PASS / Settled       |      200 | 2000000000 | 2000000000 |          0 |          0 | 0/0                       | -2000000000 |     2000000000 | PASS       | -        |   9 |               289133 |              109054 |              - |
|  28 | `overbilled_130_counts_100`      |    29 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |               287951 |              107703 |              - |
|  29 | `exact_10`                       |    30 | PASS / Settled       |       10 |  100000000 |  100000000 |          0 |          0 | 0/0                       |  -100000000 |      100000000 | PASS       | -        |   9 |               286933 |              107824 |              - |
|  30 | `short_10_9`                     |    31 | PASS / Settled       |        9 |  100000000 |   90000000 |   10000000 |          0 | 0/0                       |   -90000000 |       90000000 | PASS       | -        |   9 |               288251 |               82339 |              - |
|  31 | `exact_100_rice`                 |    32 | PASS / Settled       |      100 | 1000000000 | 1000000000 |          0 |          0 | 0/0                       | -1000000000 |     1000000000 | PASS       | -        |   9 |               287521 |               81573 |              - |
|  32 | `short_100_92`                   |    33 | PASS / Settled       |       92 | 1000000000 |  920000000 |   80000000 |          0 | 0/0                       |  -920000000 |      920000000 | PASS       | -        |   9 |               287990 |              108586 |              - |
|  33 | `overbilled_120_counts_95`       |    34 | PASS / Settled       |       95 | 1000000000 |  950000000 |   50000000 |          0 | 0/0                       |  -950000000 |      950000000 | PASS       | -        |   9 | 1588017 (resume gap) | 107825 (resume gap) | - (resume gap) |
|  34 | `overbilled_110_counts_92`       |    35 | PASS / Settled       |       92 | 1000000000 |  920000000 |   80000000 |          0 | 0/0                       |  -920000000 |      920000000 | PASS       | -        |   9 |               260221 |              107321 |              - |
|  35 | `exact_60`                       |    36 | PASS / Settled       |       60 |  600000000 |  600000000 |          0 |          0 | 0/0                       |  -600000000 |      600000000 | PASS       | -        |   9 |               315354 |              109720 |              - |
|  36 | `short_60_57`                    |    37 | PASS / Settled       |       57 |  600000000 |  570000000 |   30000000 |          0 | 0/0                       |  -570000000 |      570000000 | PASS       | -        |   9 |               313895 |              108237 |              - |
|  37 | `over_counts_80_80_ordered70`    |    38 | PASS / Settled       |       70 |  700000000 |  700000000 |          0 |          0 | 0/0                       |  -700000000 |      700000000 | PASS       | -        |   9 |               291634 |              110526 |              - |
|  38 | `exact_40`                       |    39 | PASS / Settled       |       40 |  400000000 |  400000000 |          0 |          0 | 0/0                       |  -400000000 |      400000000 | PASS       | -        |   9 |               313566 |              107837 |              - |
|  39 | `short_40_36`                    |    40 | PASS / Settled       |       36 |  400000000 |  360000000 |   40000000 |          0 | 0/0                       |  -360000000 |      360000000 | PASS       | -        |   9 |               758486 |              552347 |              - |
|  40 | `exact_90`                       |    41 | PASS / Settled       |       90 |  900000000 |  900000000 |          0 |          0 | 0/0                       |  -900000000 |      900000000 | PASS       | -        |   9 |               289016 |              108569 |              - |

Invariants checked per order: decrypted values equal expected plaintext reference; `paidOut + refundedOut + heldAmount = escrowAmount`; when held, `resolutionToSupplier + resolutionToBuyer = heldAmount`; buyer and supplier confidential balance deltas match expected and sum to zero; every guard simulation reverted with its expected error.

### Abandoned attempts (not counted as PASS deliveries)

|                        Scenario | Order | Abandoned at             | Reason                                                                                                                                                                                                                 | Recorded txs                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------: | ----: | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 9 `accepted_no_dispatch_refund` |     9 | 2027-01-01T01:22:31.841Z | RPC txpool congestion delayed supplierAccept past the original 90s accept deadline; supplierAccept reverted with accept deadline passed. Order was replaced by a fresh scenario 9 order after widening mode deadlines. | createOrder: [`0xd9dfc360b88fc7ced59c9e7f63c97310b3ae1192c06ba7f99a0b665d6cea3f7d`](https://testnet.bscscan.com/tx/0xd9dfc360b88fc7ced59c9e7f63c97310b3ae1192c06ba7f99a0b665d6cea3f7d)<br>finalizeFunding: [`0x40c1520295f6d8999c0f256232f2fbe3d099cc0cb46d9253a83449fa23627d19`](https://testnet.bscscan.com/tx/0x40c1520295f6d8999c0f256232f2fbe3d099cc0cb46d9253a83449fa23627d19) |

## 3. Authorized role reads

These are legitimate role reads: an account that is the clerk or driver for that order decrypts only its own count handle.

| Label                                                 | Signer                                       | Order | Kind | Field       | Expected | Value | Pass | Attempts |    ms |
| ----------------------------------------------------- | -------------------------------------------- | ----: | ---: | ----------- | -------: | ----: | ---- | -------: | ----: |
| clerk (outsider on order 5) decrypts own clerkCount   | `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B` |     5 |    5 | clerkCount  |       97 |    97 | PASS |        1 |  7038 |
| driver (outsider on order 6) decrypts own driverCount | `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B` |     6 |    6 | driverCount |       98 |    98 | PASS |        1 | 12545 |

## 4. Unauthorized decryption attempts (20)

Every attempt targets a real non-zero encrypted handle on the live BlindDock contract and must fail with a clear ACL denial before any clear value is returned.

|   # | Attempt                                       | Signer role                    | Order | Kind | Field       | Handle                                                               | Result | Error                                                                                                                                                                                   | Attempts |   ms |
| --: | --------------------------------------------- | ------------------------------ | ----: | ---: | ----------- | -------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------: | ---: |
|   1 | order 5 clerk tries orderedQty                | clerk (outsider, order 5)      |     5 |    0 | orderedQty  | `0x1921561a5fb304f1895e7157b585dfa50b0464cd5d0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x1921561a5fb304f1895e7157b585dfa50b0464cd5d000000000... |        1 |  834 |
|   2 | order 5 clerk tries unitPrice                 | clerk (outsider, order 5)      |     5 |    1 | unitPrice   | `0xf4789b76c1bbc381480552ccdc3e50dafd85b3c63f0100000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0xf4789b76c1bbc381480552ccdc3e50dafd85b3c63f010000000... |        1 |  738 |
|   3 | order 5 clerk tries billedQty                 | clerk (outsider, order 5)      |     5 |    3 | billedQty   | `0x097d6d4e7f2a17ad89c10abd4ac20201863d89e3140000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x097d6d4e7f2a17ad89c10abd4ac20201863d89e314000000000... |        1 |  751 |
|   4 | order 5 clerk tries driverCount               | clerk (outsider, order 5)      |     5 |    6 | driverCount | `0x7e1b7e4e6697936d3fdc56b82063c941705df0e8c00000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x7e1b7e4e6697936d3fdc56b82063c941705df0e8c0000000000... |        1 |  721 |
|   5 | order 5 clerk tries accepted                  | clerk (outsider, order 5)      |     5 |    7 | accepted    | `0x1b7e75105e73f70940b875f9ca618648ae6d731859ff00000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x1b7e75105e73f70940b875f9ca618648ae6d731859ff0000000... |        1 |  757 |
|   6 | order 5 clerk tries paidOut                   | clerk (outsider, order 5)      |     5 |   10 | paidOut     | `0x052e499a50eba8c1fa1ec9da36db29da7b808570d1ff00000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x052e499a50eba8c1fa1ec9da36db29da7b808570d1ff0000000... |        1 |  815 |
|   7 | order 6 driver tries orderedQty               | driver (outsider, order 6)     |     6 |    0 | orderedQty  | `0xb0f2293e96692ef0c565dcec4520d4a7b8c42cf9ee0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0xb0f2293e96692ef0c565dcec4520d4a7b8c42cf9ee000000000... |        1 |  705 |
|   8 | order 6 driver tries unitPrice                | driver (outsider, order 6)     |     6 |    1 | unitPrice   | `0x0f5097d3ceb2ca945485e278da823ae9b692f63be90100000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x0f5097d3ceb2ca945485e278da823ae9b692f63be9010000000... |        1 |  827 |
|   9 | order 6 driver tries billedQty                | driver (outsider, order 6)     |     6 |    3 | billedQty   | `0xeba360fbf0fc33af148c375e55014c097dbd56138d0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0xeba360fbf0fc33af148c375e55014c097dbd56138d000000000... |        1 |  864 |
|  10 | order 6 driver tries clerkCount               | driver (outsider, order 6)     |     6 |    5 | clerkCount  | `0x1339174f9f2acf11386449fab4ba67fe0bc4b237ff0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x1339174f9f2acf11386449fab4ba67fe0bc4b237ff000000000... |        1 |  844 |
|  11 | order 6 driver tries accepted                 | driver (outsider, order 6)     |     6 |    7 | accepted    | `0x008b76ab38cc321c310df84605eb9517058dbf0832ff00000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x008b76ab38cc321c310df84605eb9517058dbf0832ff0000000... |        1 |  880 |
|  12 | order 6 driver tries paidOut                  | driver (outsider, order 6)     |     6 |   10 | paidOut     | `0x44c861d47a325086ec06e9796e83bb24bf4776ea08ff00000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0x44c861d47a325086ec06e9796e83bb24bf4776ea08ff0000000... |        1 |  754 |
|  13 | order 2 supplier tries clerkCount             | supplier (order 2)             |     2 |    5 | clerkCount  | `0x2b2efbce33be07a4f59d9e795bc48f51d87e4f852d0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3 is not entitled to decrypt encrypted value 0x2b2efbce33be07a4f59d9e795bc48f51d87e4f852d000000000... |        1 |  790 |
|  14 | order 2 supplier tries driverCount            | supplier (order 2)             |     2 |    6 | driverCount | `0xdd9c449d04156482f2ba46621638bedc3f8f65feb70000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3 is not entitled to decrypt encrypted value 0xdd9c449d04156482f2ba46621638bedc3f8f65feb7000000000... |        1 |  788 |
|  15 | order 2 auditor tries orderedQty              | auditor (order 2, settled)     |     2 |    0 | orderedQty  | `0xd53f1e606f49873553dc640aebfd7cf0a5c946db5d0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7 is not entitled to decrypt encrypted value 0xd53f1e606f49873553dc640aebfd7cf0a5c946db5d000000000... |        1 |  865 |
|  16 | order 2 auditor tries unitPrice               | auditor (order 2, settled)     |     2 |    1 | unitPrice   | `0xdcdba7c639323366fc713039eb7cdae880229d8d6c0100000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7 is not entitled to decrypt encrypted value 0xdcdba7c639323366fc713039eb7cdae880229d8d6c010000000... |        1 | 1021 |
|  17 | order 2 auditor tries paidOut                 | auditor (order 2, settled)     |     2 |   10 | paidOut     | `0xd75b85c8d69301296289ab0936d6ba4050a8c16d30ff00000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7 is not entitled to decrypt encrypted value 0xd75b85c8d69301296289ab0936d6ba4050a8c16d30ff0000000... |        1 |  803 |
|  18 | order 2 auditor tries clerkCount              | auditor (order 2, settled)     |     2 |    5 | clerkCount  | `0x2b2efbce33be07a4f59d9e795bc48f51d87e4f852d0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7 is not entitled to decrypt encrypted value 0x2b2efbce33be07a4f59d9e795bc48f51d87e4f852d000000000... |        1 | 1990 |
|  19 | order 2 outsider tries orderedQty             | outsider (order 2)             |     2 |    0 | orderedQty  | `0xd53f1e606f49873553dc640aebfd7cf0a5c946db5d0000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B is not entitled to decrypt encrypted value 0xd53f1e606f49873553dc640aebfd7cf0a5c946db5d000000000... |        1 |  991 |
|  20 | order 8 non-party main buyer tries orderedQty | non-party main buyer (order 8) |     8 |    0 | orderedQty  | `0xb3d5acf41d057f618d029ae26fd193129f444642e20000000000000000610500` | DENIED | `NotEntitledError` NOT_ENTITLED: Account 0x4756e3a5348238138ECa8A82d02a7E9fFB461559 is not entitled to decrypt encrypted value 0xb3d5acf41d057f618d029ae26fd193129f444642e2000000000... |        1 |  742 |

## 5. Gas, HCU and timing statistics

Computed from 347 live transactions of PASS orders.

| Metric                                                        | Statistic (base units of metric: gas, HCU, ms)                                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Gas used per tx                                               | 397614 (mean 619718, min 67359, max 1597596, n=347)                                                                                   |
| HCU global per tx                                             | 0 (mean 703550, min 0, max 3990064, n=347)                                                                                            |
| Max HCU depth per tx                                          | 0 (mean 366573, min 0, max 1727000, n=347)                                                                                            |
| Fee per tx (wei)                                              | total 19674798800000000 wei (0.01967480 tBNB); mean 56699708357348; median 39759000000000; min 3369750000000; max 159759600000000 wei |
| Flow duration (create start to final tx)                      | 291031 (mean 421334, min 101841, max 1588017, n=40)                                                                                   |
| Total with pre-encryption                                     | 356275 (mean 487577, min 135042, max 1588017, n=40)                                                                                   |
| Settlement finalization (settle/expire to finalizeSettlement) | 108086 (mean 135420, min 68033, max 713798, n=37)                                                                                     |
| Resolution (decision/action to finalizeResolution)            | 71241 (mean 69450, min 61408, max 73908, n=4)                                                                                         |
| Uninterrupted flow duration (excluding resumed orders)        | 289780 (mean 377055, min 101841, max 1330786, n=38)                                                                                   |
| Uninterrupted total with pre-encryption                       | 354332 (mean 446784, min 135042, max 1444733, n=38)                                                                                   |
| Uninterrupted settlement finalization                         | 108086 (mean 119683, min 68033, max 552347, n=35)                                                                                     |
| Uninterrupted resolution                                      | 71241 (mean 69450, min 61408, max 73908, n=4)                                                                                         |

Resumed scenario ids excluded from uninterrupted timings: `3`, `33`. Their timings include the pause between the first attempt and resume (RPC `txpool is full` congestion or a role gas top-up); the uninterrupted rows exclude them. Gas, HCU and fee statistics are unaffected.

HCU limits for chain `bscTestnet` were read on 2026-12-31 from the HCULimit contract and recorded in `docs/EVIDENCE.md` (Phase 0): `getMaxHCUPerTx()` = `20000000`, `getMaxHCUDepthPerTx()` = `5000000`. They are not stored in the Phase 2 raw JSON. The largest observed Phase 2 values are global HCU `3990064` and max depth `1727000`, both below those limits.

| Slowest by gas | Order | Step         | Tx                                                                                                                                                                        |     Gas |     HCU | Max depth |    ms |
| -------------- | ----: | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------: | ------: | --------: | ----: |
| 11             |    12 | auditorAward | [`0xe9b63b5907809a00209ce9850be02055bf5e2f056cb7b4dae1e9fee1169488c8`](https://testnet.bscscan.com/tx/0xe9b63b5907809a00209ce9850be02055bf5e2f056cb7b4dae1e9fee1169488c8) | 1597596 | 2414064 |   1401000 | 33726 |
| 12             |    13 | auditorAward | [`0x2d3b0576f7954a07f0e2c12c376549ba43b482c8eac4f6fd031451b63beb0068`](https://testnet.bscscan.com/tx/0x2d3b0576f7954a07f0e2c12c376549ba43b482c8eac4f6fd031451b63beb0068) | 1597584 | 2414064 |   1401000 | 34229 |
| 1              |     1 | settle       | [`0x24a8cf2d7e3c11b4ffe47e579569991572893793a563c0b3890cf1e7a9e27130`](https://testnet.bscscan.com/tx/0x24a8cf2d7e3c11b4ffe47e579569991572893793a563c0b3890cf1e7a9e27130) | 1570815 | 3990064 |   1727000 | 34061 |
| 2              |     2 | settle       | [`0x6585a2561ca77868dd6aaa7ef7a506287c6b8ed39097b09941feb9aa053b72d9`](https://testnet.bscscan.com/tx/0x6585a2561ca77868dd6aaa7ef7a506287c6b8ed39097b09941feb9aa053b72d9) | 1570815 | 3990064 |   1727000 | 23452 |
| 3              |     3 | settle       | [`0x435e94547c9800547db3274a2639b9f923eef738a315d9807b575325ee91b72f`](https://testnet.bscscan.com/tx/0x435e94547c9800547db3274a2639b9f923eef738a315d9807b575325ee91b72f) | 1570815 | 3990064 |   1727000 |  7798 |
| 4              |     4 | settle       | [`0xa87c1e5d794146319dea8579e41fca6d940d04db0f6d81eabdd368844da25135`](https://testnet.bscscan.com/tx/0xa87c1e5d794146319dea8579e41fca6d940d04db0f6d81eabdd368844da25135) | 1570815 | 3990064 |   1727000 | 27901 |
| 5              |     5 | settle       | [`0x739f1f08691a46ba334d20d9a4fe3bd9a813ab6dc1de124c26d94b10b1d850da`](https://testnet.bscscan.com/tx/0x739f1f08691a46ba334d20d9a4fe3bd9a813ab6dc1de124c26d94b10b1d850da) | 1570815 | 3990064 |   1727000 | 39044 |
| 6              |     6 | settle       | [`0x9bee2ec7fae8007b4db9007be282f8283c1c8ef171d77eaccf7840191ffab3f1`](https://testnet.bscscan.com/tx/0x9bee2ec7fae8007b4db9007be282f8283c1c8ef171d77eaccf7840191ffab3f1) | 1570815 | 3990064 |   1727000 | 63474 |

| Highest HCU | Order | Step   | Tx                                                                                                                                                                        |     HCU | Max depth |     Gas |    ms |
| ----------- | ----: | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------: | --------: | ------: | ----: |
| 1           |     1 | settle | [`0x24a8cf2d7e3c11b4ffe47e579569991572893793a563c0b3890cf1e7a9e27130`](https://testnet.bscscan.com/tx/0x24a8cf2d7e3c11b4ffe47e579569991572893793a563c0b3890cf1e7a9e27130) | 3990064 |   1727000 | 1570815 | 34061 |
| 2           |     2 | settle | [`0x6585a2561ca77868dd6aaa7ef7a506287c6b8ed39097b09941feb9aa053b72d9`](https://testnet.bscscan.com/tx/0x6585a2561ca77868dd6aaa7ef7a506287c6b8ed39097b09941feb9aa053b72d9) | 3990064 |   1727000 | 1570815 | 23452 |
| 3           |     3 | settle | [`0x435e94547c9800547db3274a2639b9f923eef738a315d9807b575325ee91b72f`](https://testnet.bscscan.com/tx/0x435e94547c9800547db3274a2639b9f923eef738a315d9807b575325ee91b72f) | 3990064 |   1727000 | 1570815 |  7798 |
| 4           |     4 | settle | [`0xa87c1e5d794146319dea8579e41fca6d940d04db0f6d81eabdd368844da25135`](https://testnet.bscscan.com/tx/0xa87c1e5d794146319dea8579e41fca6d940d04db0f6d81eabdd368844da25135) | 3990064 |   1727000 | 1570815 | 27901 |
| 5           |     5 | settle | [`0x739f1f08691a46ba334d20d9a4fe3bd9a813ab6dc1de124c26d94b10b1d850da`](https://testnet.bscscan.com/tx/0x739f1f08691a46ba334d20d9a4fe3bd9a813ab6dc1de124c26d94b10b1d850da) | 3990064 |   1727000 | 1570815 | 39044 |
| 6           |     6 | settle | [`0x9bee2ec7fae8007b4db9007be282f8283c1c8ef171d77eaccf7840191ffab3f1`](https://testnet.bscscan.com/tx/0x9bee2ec7fae8007b4db9007be282f8283c1c8ef171d77eaccf7840191ffab3f1) | 3990064 |   1727000 | 1570815 | 63474 |
| 7           |     7 | settle | [`0xcef554773e9e7ca5e7fb613322bb4537ac497ca7484019ce20e724e8af399aa9`](https://testnet.bscscan.com/tx/0xcef554773e9e7ca5e7fb613322bb4537ac497ca7484019ce20e724e8af399aa9) | 3990064 |   1727000 | 1570811 | 57424 |
| 13          |    14 | settle | [`0x7239d89a4cb3b83f868c24ac3267aa1efc05da78540155d5ee7b6623920a7283`](https://testnet.bscscan.com/tx/0x7239d89a4cb3b83f868c24ac3267aa1efc05da78540155d5ee7b6623920a7283) | 3990064 |   1727000 | 1570815 | 33778 |

## 6. Per-scenario proofs

### Scenario 1 — `exact_100` (order 1)

- **Status:** PASS; expected final `Settled`; item `Goods lot 1`; order id `1`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798768399`, dispatch=`1798770199`, count=`1798771999`, dispute=`1798773799`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xdb70a99257dd57bf5bb0c92d5038c5cd05ee119b55ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x7d936aa8d937ff6c72971cb33bd9a8efd82300b074ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=380416, settlementFinalizationMs=164946, resolutionMs=-, totalWithPreEncryptionMs=514791.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         100 |        100 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 100000000000 -> 99000000000 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 2760000000 -> 3760000000 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x1dc93754ac625d4ae49c95f15a95edc367aa1ae36a29ab197080240670c98a92`](https://testnet.bscscan.com/tx/0x1dc93754ac625d4ae49c95f15a95edc367aa1ae36a29ab197080240670c98a92) | 151776072 | 1439550 | 1984128 |   1164000 |         0 |       34225 | success |
| finalizeFunding             | [`0xa5158ce764999eea7840ea799baa0ce38bbc9331536f312ef97cc5632cdee128`](https://testnet.bscscan.com/tx/0xa5158ce764999eea7840ea799baa0ce38bbc9331536f312ef97cc5632cdee128) | 151776159 |  395444 |       0 |         0 |         0 |       33589 | success |
| supplierAccept              | [`0xc04fd7b3154d9224870fa640b5b2aa748197de6054fb8da0110cff3e3a4fafe4`](https://testnet.bscscan.com/tx/0xc04fd7b3154d9224870fa640b5b2aa748197de6054fb8da0110cff3e3a4fafe4) | 151776238 |   67395 |       0 |         0 |         0 |       34036 | success |
| dispatch                    | [`0x37444b575295365593328b525d34f7b8811d66a801fb393ec21655caed6f2190`](https://testnet.bscscan.com/tx/0x37444b575295365593328b525d34f7b8811d66a801fb393ec21655caed6f2190) | 151776315 |  490986 |  219000 |    219000 |         0 |       34994 | success |
| clerkCount                  | [`0xc4aa248ab73a0ac75437097d08ca792ca8d902337f1465c96aa641cc02a22fdf`](https://testnet.bscscan.com/tx/0xc4aa248ab73a0ac75437097d08ca792ca8d902337f1465c96aa641cc02a22fdf) | 151776393 |  319762 |       0 |         0 |         0 |       34961 | success |
| driverCount                 | [`0xff2e955a3c5d5360f554a61d66ba52c5e69a1ba2665599018d3ae0fe023fc331`](https://testnet.bscscan.com/tx/0xff2e955a3c5d5360f554a61d66ba52c5e69a1ba2665599018d3ae0fe023fc331) | 151776475 |  319743 |       0 |         0 |         0 |       37211 | success |
| settle                      | [`0x24a8cf2d7e3c11b4ffe47e579569991572893793a563c0b3890cf1e7a9e27130`](https://testnet.bscscan.com/tx/0x24a8cf2d7e3c11b4ffe47e579569991572893793a563c0b3890cf1e7a9e27130) | 151776551 | 1570815 | 3990064 |   1727000 |         0 |       34061 | success |
| finalizeSettlementTransfers | [`0x7c56d44b8a308b127c604f363bd3335aa9e86d2fcf42695d730df93f18afd0af`](https://testnet.bscscan.com/tx/0x7c56d44b8a308b127c604f363bd3335aa9e86d2fcf42695d730df93f18afd0af) | 151776657 |  496084 |  117000 |    117000 |         0 |       36533 | success |
| finalizeSettlement          | [`0xd21c1208c827e2f436840423152f8f029c972bc4ee65a03af16869f5a19675df`](https://testnet.bscscan.com/tx/0xd21c1208c827e2f436840423152f8f029c972bc4ee65a03af16869f5a19675df) | 151776841 |  397626 |       0 |         0 |         0 |       53291 | success |

### Scenario 2 — `short_92_92` (order 2)

- **Status:** PASS; expected final `Settled`; item `Goods lot 2`; order id `2`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798769564`, dispatch=`1798771364`, count=`1798773164`, dispute=`1798774964`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x6d027c864cad34d349fd229b6c1fea205ae8ccd401ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x27e2f3ef6a5069258676b2b4ffd9a5c77f6ba245cfff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=197652, settlementFinalizationMs=94271, resolutionMs=-, totalWithPreEncryptionMs=297695.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         92 |         92 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  920000000 |  920000000 | yes           |
| refundedOut          |   80000000 |   80000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  920000000 |          - | expected-only |
| buyerDelta           | -920000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 99000000000 -> 98080000000 (delta -920000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 3760000000 -> 4680000000 (delta +920000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x6e7ff38351c2a85be17aa108b570166f2b5e9b63c06e2b98767e66338e98057f`](https://testnet.bscscan.com/tx/0x6e7ff38351c2a85be17aa108b570166f2b5e9b63c06e2b98767e66338e98057f) | 151778656 | 1397061 | 1984096 |   1164000 |         0 |        6643 | success |
| finalizeFunding             | [`0x2e22c40816352f6c3064cd8ed27d4ca6a85db5336eb73fc11eba4e52f24152fa`](https://testnet.bscscan.com/tx/0x2e22c40816352f6c3064cd8ed27d4ca6a85db5336eb73fc11eba4e52f24152fa) | 151778712 |  395492 |       0 |         0 |         0 |       19152 | success |
| supplierAccept              | [`0xe6eca8a92e01f710b9826585097b7540dd8a3fb301ce59eae46128fdb4956bb3`](https://testnet.bscscan.com/tx/0xe6eca8a92e01f710b9826585097b7540dd8a3fb301ce59eae46128fdb4956bb3) | 151778728 |   67395 |       0 |         0 |         0 |        6720 | success |
| dispatch                    | [`0x92f00c7f27d700cf18c587cb06a77a80eaf56aaac187ff1d1fd62a62f0e2b76a`](https://testnet.bscscan.com/tx/0x92f00c7f27d700cf18c587cb06a77a80eaf56aaac187ff1d1fd62a62f0e2b76a) | 151778784 |  490986 |  219000 |    219000 |         0 |       27549 | success |
| clerkCount                  | [`0xeecc5fc18479533c7f995c2fd919fcdaf65a77da0a16bf025a9563cd4fa8fdeb`](https://testnet.bscscan.com/tx/0xeecc5fc18479533c7f995c2fd919fcdaf65a77da0a16bf025a9563cd4fa8fdeb) | 151778856 |  319786 |       0 |         0 |         0 |       32380 | success |
| driverCount                 | [`0xbcc1442421093a51584015954865bfefc3d42fd2f1fbf1ab91694791ff1b154d`](https://testnet.bscscan.com/tx/0xbcc1442421093a51584015954865bfefc3d42fd2f1fbf1ab91694791ff1b154d) | 151778872 |  319731 |       0 |         0 |         0 |        6677 | success |
| settle                      | [`0x6585a2561ca77868dd6aaa7ef7a506287c6b8ed39097b09941feb9aa053b72d9`](https://testnet.bscscan.com/tx/0x6585a2561ca77868dd6aaa7ef7a506287c6b8ed39097b09941feb9aa053b72d9) | 151778928 | 1570815 | 3990064 |   1727000 |         0 |       23452 | success |
| finalizeSettlementTransfers | [`0x330bd08937ee03370c486d28fdd83091a13d06a2b600d5f73cbb8f0f8fed6a3c`](https://testnet.bscscan.com/tx/0x330bd08937ee03370c486d28fdd83091a13d06a2b600d5f73cbb8f0f8fed6a3c) | 151779001 |  496084 |  117000 |    117000 |         0 |       23783 | success |
| finalizeSettlement          | [`0xbe9428d96219fd636aef6218976460af40db691e3dadfd4a46a4b58c721597c9`](https://testnet.bscscan.com/tx/0xbe9428d96219fd636aef6218976460af40db691e3dadfd4a46a4b58c721597c9) | 151779020 |  397614 |       0 |         0 |         0 |       32806 | success |

### Scenario 3 — `over_counts_105_105` (order 3)

- **Status:** PASS; expected final `Settled`; item `Goods lot 3`; order id `3`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798769892`, dispatch=`1798771692`, count=`1798773492`, dispute=`1798775292`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xe50bab46dc08caf622f6a68e27f59419d2f38c870cff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x0a828203af8021dc12006ae443df02c9dcbab2edfeff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=937256, settlementFinalizationMs=713798, resolutionMs=-, totalWithPreEncryptionMs=937256; resumed=1; method=`chain-block-timestamps-approx-after-resume`; Resumed after a prior RPC failure; flow/settlement/resolution durations are approximated from mined block timestamps and include the outage gap. totalWithPreEncryptionMs is set to the same full-window approximation..
- **Balance before reconstruction:** Resumed after create; before-balances taken from prior PASS order after-balances.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         100 |        100 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 98080000000 -> 97080000000 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 4680000000 -> 5680000000 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x7e066be06d158ed4439eea26de900bb94ecdd5813a46527982c1c4497a7c340f`](https://testnet.bscscan.com/tx/0x7e066be06d158ed4439eea26de900bb94ecdd5813a46527982c1c4497a7c340f) | 151779383 | 1397037 | 1984096 |   1164000 |         0 |        7256 | success |
| finalizeFunding             | [`0x3b1a0f3601568a6f3544164701e7ed8b47cdf8543d52d74cb9f8f33a6d094f57`](https://testnet.bscscan.com/tx/0x3b1a0f3601568a6f3544164701e7ed8b47cdf8543d52d74cb9f8f33a6d094f57) | 151779432 |  395480 |       0 |         0 |         0 |       36237 | success |
| supplierAccept              | [`0x53efcac82bf44b9b32b2e2a6104cdfb0e36d99f600076f47bedd96c7045cc356`](https://testnet.bscscan.com/tx/0x53efcac82bf44b9b32b2e2a6104cdfb0e36d99f600076f47bedd96c7045cc356) | 151779583 |   67395 |       0 |         0 |         0 |       33321 | success |
| dispatch                    | [`0x2989257c0b8996b6c5cf3915e51c81cdd40ec9d1c985c6e29f716be09e6bf710`](https://testnet.bscscan.com/tx/0x2989257c0b8996b6c5cf3915e51c81cdd40ec9d1c985c6e29f716be09e6bf710) | 151779720 |  490974 |  219000 |    219000 |         0 |       65371 | success |
| clerkCount                  | [`0x5decefb68a0e1f1ea447ba78fa83c5649d8419bff60a5d22fddb44289ca58eea`](https://testnet.bscscan.com/tx/0x5decefb68a0e1f1ea447ba78fa83c5649d8419bff60a5d22fddb44289ca58eea) | 151779808 |  319786 |       0 |         0 |         0 |        8268 | success |
| driverCount                 | [`0x158f50bddf887f813bf7aac289f63e76bb28b572ff66e2602dfe32fb58aea02b`](https://testnet.bscscan.com/tx/0x158f50bddf887f813bf7aac289f63e76bb28b572ff66e2602dfe32fb58aea02b) | 151779864 |  319731 |       0 |         0 |         0 |       24247 | success |
| settle                      | [`0x435e94547c9800547db3274a2639b9f923eef738a315d9807b575325ee91b72f`](https://testnet.bscscan.com/tx/0x435e94547c9800547db3274a2639b9f923eef738a315d9807b575325ee91b72f) | 151779881 | 1570815 | 3990064 |   1727000 |         0 |        7798 | success |
| finalizeSettlementTransfers | [`0xea5c441930fe338b90b641956a001ab8988411d30024bcb4649ce327390adeed`](https://testnet.bscscan.com/tx/0xea5c441930fe338b90b641956a001ab8988411d30024bcb4649ce327390adeed) | 151781392 |  496096 |  117000 |    117000 |         0 |       13050 | success |
| finalizeSettlement          | [`0x8b49fe52d23c4ec323b5fc3c500647deb66f773eb1c1b24ca210aa134848a21a`](https://testnet.bscscan.com/tx/0x8b49fe52d23c4ec323b5fc3c500647deb66f773eb1c1b24ca210aa134848a21a) | 151781448 |  397626 |       0 |         0 |         0 |       18401 | success |

### Scenario 4 — `overbilled_120` (order 4)

- **Status:** PASS; expected final `Settled`; item `Goods lot 4`; order id `4`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798770966`, dispatch=`1798772766`, count=`1798774566`, dispute=`1798776366`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x4abf350581bacfb85d5a5785f3909cc37ae8d6070fff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xb99a64e735e369a27225ff60c2d8422848d2aa6699ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=321716, settlementFinalizationMs=98552, resolutionMs=-, totalWithPreEncryptionMs=461862.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         120 |        120 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 97080000000 -> 96080000000 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 5680000000 -> 6680000000 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x3ed271a9d67d0a21bdba2c96d112e41696b271951bf008b1c500c8d690ce68f6`](https://testnet.bscscan.com/tx/0x3ed271a9d67d0a21bdba2c96d112e41696b271951bf008b1c500c8d690ce68f6) | 151781808 | 1397037 | 1984096 |   1164000 |         0 |       53367 | success |
| finalizeFunding             | [`0x00c582bb314c711749cffbc90374c0293d7ef416f2a83ca9b0261d7e6da4d332`](https://testnet.bscscan.com/tx/0x00c582bb314c711749cffbc90374c0293d7ef416f2a83ca9b0261d7e6da4d332) | 151781903 |  395504 |       0 |         0 |         0 |       33528 | success |
| supplierAccept              | [`0x040d87f6ea5c5786b3b0e9c98e057eb0c0938a201c581a1636bf9e266d45ba7c`](https://testnet.bscscan.com/tx/0x040d87f6ea5c5786b3b0e9c98e057eb0c0938a201c581a1636bf9e266d45ba7c) | 151782024 |   67395 |       0 |         0 |         0 |       24636 | success |
| dispatch                    | [`0x1d974e66cba5cd93489ee168ef8c224a3caca3ee08699ba8c7fbae539dde8173`](https://testnet.bscscan.com/tx/0x1d974e66cba5cd93489ee168ef8c224a3caca3ee08699ba8c7fbae539dde8173) | 151782096 |  490986 |  219000 |    219000 |         0 |       60960 | success |
| clerkCount                  | [`0x8eed95889aacf5083358ed9cb4e7d7c873053320db8b2bc907b5aa58b0116792`](https://testnet.bscscan.com/tx/0x8eed95889aacf5083358ed9cb4e7d7c873053320db8b2bc907b5aa58b0116792) | 151782172 |  319786 |       0 |         0 |         0 |       34143 | success |
| driverCount                 | [`0x301b013c5339ed2f358a203ef6f58c59fabf38f3cf83f79e060d4b27f441218f`](https://testnet.bscscan.com/tx/0x301b013c5339ed2f358a203ef6f58c59fabf38f3cf83f79e060d4b27f441218f) | 151782247 |  319743 |       0 |         0 |         0 |        7616 | success |
| settle                      | [`0xa87c1e5d794146319dea8579e41fca6d940d04db0f6d81eabdd368844da25135`](https://testnet.bscscan.com/tx/0xa87c1e5d794146319dea8579e41fca6d940d04db0f6d81eabdd368844da25135) | 151782312 | 1570815 | 3990064 |   1727000 |         0 |       27901 | success |
| finalizeSettlementTransfers | [`0x24cb6937ad57a9eb2443a0416d93d0c4fc577f6d351a8b1b06515401e25dba1a`](https://testnet.bscscan.com/tx/0x24cb6937ad57a9eb2443a0416d93d0c4fc577f6d351a8b1b06515401e25dba1a) | 151782384 |  496108 |  117000 |    117000 |         0 |       49872 | success |
| finalizeSettlement          | [`0xd3d31b5950be7a3c2e6cb30e2645d1ac6dd03982488b9a1c3af4befd021b4816`](https://testnet.bscscan.com/tx/0xd3d31b5950be7a3c2e6cb30e2645d1ac6dd03982488b9a1c3af4befd021b4816) | 151782472 |  397614 |       0 |         0 |         0 |        6811 | success |

### Scenario 5 — `duplicate_clerk_97` (order 5)

- **Status:** PASS; expected final `Settled`; item `Goods lot 5`; order id `5`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B` (outsider); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798771379`, dispatch=`1798773179`, count=`1798774979`, dispute=`1798776779`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x615d64f1deb2734687f8687dfd8c4ba17c2fc9f99aff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xbab2341506e4012c265cb14c88d3c2a3f2a64d663eff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=558361, settlementFinalizationMs=174844, resolutionMs=-, totalWithPreEncryptionMs=648273.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         97 |         97 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  970000000 |  970000000 | yes           |
| refundedOut          |   30000000 |   30000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  970000000 |          - | expected-only |
| buyerDelta           | -970000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 96080000000 -> 95110000000 (delta -970000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 6680000000 -> 7650000000 (delta +970000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Guard check                        | Result | Details                                                                                                                                                                                                                                                        |
| ---------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| order 5 duplicate submitClerkCount | PASS   | expectedSubstring=clerk already submitted; signer=0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B; functionName=submitClerkCount; errorMessage=The contract function "submitClerkCount" reverted with the following reason: clerk already submitted; durationMs=654 |

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xf2dadbaeba9ff7c43ccbb7955cf5070a53a2f4dc2b31aecf1a8870fd52c7c073`](https://testnet.bscscan.com/tx/0xf2dadbaeba9ff7c43ccbb7955cf5070a53a2f4dc2b31aecf1a8870fd52c7c073) | 151782744 | 1397037 | 1984096 |   1164000 |         0 |       60958 | success |
| finalizeFunding             | [`0x206b4dd69472e45c3d0cd4ea6d08d45a2184364c01c54764ba6425b32801868d`](https://testnet.bscscan.com/tx/0x206b4dd69472e45c3d0cd4ea6d08d45a2184364c01c54764ba6425b32801868d) | 151782888 |  395480 |       0 |         0 |         0 |       32019 | success |
| supplierAccept              | [`0xe97f0f9ef41950bcd6bd5cfea800677518bae515f577e912a381567a2e2084d9`](https://testnet.bscscan.com/tx/0xe97f0f9ef41950bcd6bd5cfea800677518bae515f577e912a381567a2e2084d9) | 151783168 |   67395 |       0 |         0 |         0 |      153737 | success |
| dispatch                    | [`0xdecbf786713adcd220337de642d8cd529a4ad02ad3c632f42f6b381c3a31326d`](https://testnet.bscscan.com/tx/0xdecbf786713adcd220337de642d8cd529a4ad02ad3c632f42f6b381c3a31326d) | 151783257 |  490986 |  219000 |    219000 |         0 |       39877 | success |
| clerkCount                  | [`0x504dc61b7e99c567cfb76c6637cc6b38d2e13b79feb8cdd18b63341e6007e34d`](https://testnet.bscscan.com/tx/0x504dc61b7e99c567cfb76c6637cc6b38d2e13b79feb8cdd18b63341e6007e34d) | 151783385 |  319750 |       0 |         0 |         0 |       57491 | success |
| driverCount                 | [`0x1c5f543682f499eb4709fe6122ce8108dd6b02610a0b2dc891b8da8adc6923c7`](https://testnet.bscscan.com/tx/0x1c5f543682f499eb4709fe6122ce8108dd6b02610a0b2dc891b8da8adc6923c7) | 151783461 |  319743 |       0 |         0 |         0 |       33675 | success |
| settle                      | [`0x739f1f08691a46ba334d20d9a4fe3bd9a813ab6dc1de124c26d94b10b1d850da`](https://testnet.bscscan.com/tx/0x739f1f08691a46ba334d20d9a4fe3bd9a813ab6dc1de124c26d94b10b1d850da) | 151783549 | 1570815 | 3990064 |   1727000 |         0 |       39044 | success |
| finalizeSettlementTransfers | [`0xa8e8c69d3a0e6336220ce20352466e1752b7a5ac79743dfcfd4212b14a61e415`](https://testnet.bscscan.com/tx/0xa8e8c69d3a0e6336220ce20352466e1752b7a5ac79743dfcfd4212b14a61e415) | 151783672 |  496068 |  117000 |    117000 |         0 |       21107 | success |
| finalizeSettlement          | [`0xc0958724f8188e2a74dffa507a11bc902ed73a19ee01985619edd15a880fd864`](https://testnet.bscscan.com/tx/0xc0958724f8188e2a74dffa507a11bc902ed73a19ee01985619edd15a880fd864) | 151783909 |  397614 |       0 |         0 |         0 |      103877 | success |

### Scenario 6 — `wrong_wallet_clerk_98` (order 6)

- **Status:** PASS; expected final `Settled`; item `Goods lot 6`; order id `6`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B` (outsider); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798772008`, dispatch=`1798773808`, count=`1798775608`, dispute=`1798777408`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xc69ae85052b26e7cc131fc45cd6f12bd535795337bff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xf6c91a984229bc1fe985bdcab44438bb91b367adfeff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=468976, settlementFinalizationMs=219859, resolutionMs=-, totalWithPreEncryptionMs=533238.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         98 |         98 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  980000000 |  980000000 | yes           |
| refundedOut          |   20000000 |   20000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  980000000 |          - | expected-only |
| buyerDelta           | -980000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 95110000000 -> 94130000000 (delta -980000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 7650000000 -> 8630000000 (delta +980000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Guard check                            | Result | Details                                                                                                                                                                                                                                  |
| -------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| order 6 wrong wallet submitClerkCount  | PASS   | expectedSubstring=only clerk; signer=0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7; functionName=submitClerkCount; errorMessage=The contract function "submitClerkCount" reverted with the following reason: only clerk; durationMs=1143    |
| order 6 wrong wallet submitDriverCount | PASS   | expectedSubstring=only driver; signer=0x4756e3a5348238138ECa8A82d02a7E9fFB461559; functionName=submitDriverCount; errorMessage=The contract function "submitDriverCount" reverted with the following reason: only driver; durationMs=195 |

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x98588bc88495f40e9b4ee109ff2a068a30608b6c3b48095b227f1a585f41d4b2`](https://testnet.bscscan.com/tx/0x98588bc88495f40e9b4ee109ff2a068a30608b6c3b48095b227f1a585f41d4b2) | 151784120 | 1397061 | 1984096 |   1164000 |         0 |       23761 | success |
| finalizeFunding             | [`0x139cbf35425414354aeb0f051225da29415296c34afeb77d428556763c6fb5f0`](https://testnet.bscscan.com/tx/0x139cbf35425414354aeb0f051225da29415296c34afeb77d428556763c6fb5f0) | 151784264 |  395480 |       0 |         0 |         0 |       60687 | success |
| supplierAccept              | [`0x4e902f1ee9f6c4e7634e192f31d5778be291dd6e31e1063ceea60a15b9b08a8d`](https://testnet.bscscan.com/tx/0x4e902f1ee9f6c4e7634e192f31d5778be291dd6e31e1063ceea60a15b9b08a8d) | 151784336 |   67395 |       0 |         0 |         0 |       31013 | success |
| dispatch                    | [`0x6816fef35415dc634a00a6d919f933d20b35e5e354409152bb3b49f1ca68956b`](https://testnet.bscscan.com/tx/0x6816fef35415dc634a00a6d919f933d20b35e5e354409152bb3b49f1ca68956b) | 151784408 |  490982 |  219000 |    219000 |         0 |       61074 | success |
| clerkCount                  | [`0xe86bc2d034ab6cb74cddc1525fdbef5e9ca92ca730dc648f872f26d782e9441b`](https://testnet.bscscan.com/tx/0xe86bc2d034ab6cb74cddc1525fdbef5e9ca92ca730dc648f872f26d782e9441b) | 151784486 |  319786 |       0 |         0 |         0 |       32906 | success |
| driverCount                 | [`0xf1be9202949d651e11efe1bf8a7eb1d982d568ea33ffb4eb268b53b988ad9d86`](https://testnet.bscscan.com/tx/0xf1be9202949d651e11efe1bf8a7eb1d982d568ea33ffb4eb268b53b988ad9d86) | 151784561 |  319719 |       0 |         0 |         0 |       34279 | success |
| settle                      | [`0x9bee2ec7fae8007b4db9007be282f8283c1c8ef171d77eaccf7840191ffab3f1`](https://testnet.bscscan.com/tx/0x9bee2ec7fae8007b4db9007be282f8283c1c8ef171d77eaccf7840191ffab3f1) | 151784768 | 1570815 | 3990064 |   1727000 |         0 |       63474 | success |
| finalizeSettlementTransfers | [`0x3d372251870f977f18be5c718c47ba9efb2b9b1f364249a7ae502ab1c76ae10b`](https://testnet.bscscan.com/tx/0x3d372251870f977f18be5c718c47ba9efb2b9b1f364249a7ae502ab1c76ae10b) | 151785056 |  496092 |  117000 |    117000 |         0 |      120777 | success |
| finalizeSettlement          | [`0xbcdd5d7f1ac48f8b2a6819c7ba8db60b6048b533470a04d2c769495b43c1df24`](https://testnet.bscscan.com/tx/0xbcdd5d7f1ac48f8b2a6819c7ba8db60b6048b533470a04d2c769495b43c1df24) | 151785112 |  397614 |       0 |         0 |         0 |       20989 | success |

### Scenario 7 — `disagree_92_95_held30` (order 7)

- **Status:** PASS; expected final `Resolved`; item `Goods lot 7`; order id `7`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798772538`, dispatch=`1798774338`, count=`1798776138`, dispute=`1798777938`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x8d0bc3627614d3a5369f1fc47f203a81d40fd3622aff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xc1e6ea076085f12e4e507626483688c533efa16d94ff00000000000000610000","value":true,"attempts":1}; `resolutionCompletionFlag`={"value":true,"attempts":1}.
- **Timing:** flowMs=355787, settlementFinalizationMs=91971, resolutionMs=61408, totalWithPreEncryptionMs=419557.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         92 |         92 | yes           |
| heldQty              |          3 |          3 | yes           |
| heldAmount           |   30000000 |   30000000 | yes           |
| paidOut              |  920000000 |  920000000 | yes           |
| refundedOut          |   50000000 |   50000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |   30000000 |   30000000 | yes           |
| supplierDelta        |  920000000 |          - | expected-only |
| buyerDelta           | -920000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 94130000000 -> 93210000000 (delta -920000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 8630000000 -> 9550000000 (delta +920000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x21ff6f8f7f21f3a735918307a9aac9f04efb7d947cebe2039a15e65dc4ed4fec`](https://testnet.bscscan.com/tx/0x21ff6f8f7f21f3a735918307a9aac9f04efb7d947cebe2039a15e65dc4ed4fec) | 151785259 | 1397061 | 1984096 |   1164000 |         0 |       33178 | success |
| finalizeFunding             | [`0xe64e37ea2c72fb58ca91be72f7334e99d54589f73e8bb4c927954ef74997f189`](https://testnet.bscscan.com/tx/0xe64e37ea2c72fb58ca91be72f7334e99d54589f73e8bb4c927954ef74997f189) | 151785488 |  395468 |       0 |         0 |         0 |       71673 | success |
| supplierAccept              | [`0xeca12f7b5fb6e08448d6979923d0542043f2cc76a3b730f90f5b4d841b1f8e44`](https://testnet.bscscan.com/tx/0xeca12f7b5fb6e08448d6979923d0542043f2cc76a3b730f90f5b4d841b1f8e44) | 151785544 |   67395 |       0 |         0 |         0 |       24408 | success |
| dispatch                    | [`0x742ed71ac95faab46c43a4f4303f95ad2c1f56a4b90a7a05c161367a47a3f4c9`](https://testnet.bscscan.com/tx/0x742ed71ac95faab46c43a4f4303f95ad2c1f56a4b90a7a05c161367a47a3f4c9) | 151785560 |  490946 |  219000 |    219000 |         0 |        6850 | success |
| clerkCount                  | [`0xee1e90edcd14e8dded6d28946b517e3052bba7fc0bd54f3e20d819448a9a4667`](https://testnet.bscscan.com/tx/0xee1e90edcd14e8dded6d28946b517e3052bba7fc0bd54f3e20d819448a9a4667) | 151785616 |  319762 |       0 |         0 |         0 |       23784 | success |
| driverCount                 | [`0xb38a1c1f74496814b506fcfd4bd5eae91ddffd764604377f6128c5d96cf7738b`](https://testnet.bscscan.com/tx/0xb38a1c1f74496814b506fcfd4bd5eae91ddffd764604377f6128c5d96cf7738b) | 151785632 |  319719 |       0 |         0 |         0 |       38041 | success |
| settle                      | [`0xcef554773e9e7ca5e7fb613322bb4537ac497ca7484019ce20e724e8af399aa9`](https://testnet.bscscan.com/tx/0xcef554773e9e7ca5e7fb613322bb4537ac497ca7484019ce20e724e8af399aa9) | 151785761 | 1570811 | 3990064 |   1727000 |         0 |       57424 | success |
| finalizeSettlementTransfers | [`0x5d2567d02580cea3b6ee13af7bd5843690d563f184045ce511c60f14eeccbcab`](https://testnet.bscscan.com/tx/0x5d2567d02580cea3b6ee13af7bd5843690d563f184045ce511c60f14eeccbcab) | 151785848 |  496108 |  117000 |    117000 |         0 |        6762 | success |
| finalizeSettlement          | [`0x78203beb135c4110502aba8d05bb6ea90e615f35b02b4e7f62523cdd24a8a826`](https://testnet.bscscan.com/tx/0x78203beb135c4110502aba8d05bb6ea90e615f35b02b4e7f62523cdd24a8a826) | 151785904 |  696622 |       0 |         0 |         0 |       19619 | success |
| supplierAcceptHeld          | [`0x3f368a9928d85db60f54635e94fc011b9b5adaeb43981bbffe77fe70040dd7da`](https://testnet.bscscan.com/tx/0x3f368a9928d85db60f54635e94fc011b9b5adaeb43981bbffe77fe70040dd7da) | 151785920 |  798081 |  851064 |    369000 |         0 |        6715 | success |
| finalizeResolution          | [`0x8101ba3cd37649302d0a07c9c7fa87dc5011364f3e5196ef96eea5a826d66a56`](https://testnet.bscscan.com/tx/0x8101ba3cd37649302d0a07c9c7fa87dc5011364f3e5196ef96eea5a826d66a56) | 151785976 |  397635 |       0 |         0 |         0 |       47066 | success |

### Scenario 8 — `underfunded_poor_buyer` (order 8)

- **Status:** PASS; expected final `FailedFunding`; item `Unfunded lot`; order id `8`.
- **Roles:** buyer `0x2D4b49A8C71951eF40f89a6Db000cFAfb1DE2787` (poorBuyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798772935`, dispatch=`1798774735`, count=`1798776535`, dispute=`1798778335`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xfa9616375eb6d03f14021acef57075c8860dc8a2a7ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=101841, settlementFinalizationMs=-, resolutionMs=-, totalWithPreEncryptionMs=135042.

| Field                | Expected | Decrypted | Match         |
| -------------------- | -------: | --------: | ------------- |
| orderedQty           |       10 |        10 | yes           |
| unitPrice            | 20000000 |  20000000 | yes           |
| escrowAmount         |        0 |         0 | yes           |
| billedQty            |        0 |         0 | yes           |
| billable             |        0 |         0 | yes           |
| accepted             |        0 |         0 | yes           |
| heldQty              |        0 |         0 | yes           |
| heldAmount           |        0 |         0 | yes           |
| paidOut              |        0 |         0 | yes           |
| refundedOut          |        0 |         0 | yes           |
| awardedQty           |        0 |         0 | yes           |
| resolutionToSupplier |        0 |         0 | yes           |
| resolutionToBuyer    |        0 |         0 | yes           |
| supplierDelta        |        0 |         - | expected-only |
| buyerDelta           |        0 |         - | expected-only |

- **Balances:** buyer `0x2D4b49A8C71951eF40f89a6Db000cFAfb1DE2787` 0 -> 0 (delta +0); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 9550000000 -> 9550000000 (delta +0). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step            | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder     | [`0x1918fe908288e4c1afe2aa9fbca3300e8fd5b3770183aa74b461c429b3c4cf27`](https://testnet.bscscan.com/tx/0x1918fe908288e4c1afe2aa9fbca3300e8fd5b3770183aa74b461c429b3c4cf27) | 151786144 | 1387472 | 1698128 |   1095000 |         0 |       35326 | success |
| finalizeFunding | [`0x530de9671397e13fd5edde007eb48af84d7f2968808baaf75b476f0edfcdb0cd`](https://testnet.bscscan.com/tx/0x530de9671397e13fd5edde007eb48af84d7f2968808baaf75b476f0edfcdb0cd) | 151786288 |  976186 |  586064 |    369000 |         0 |       61649 | success |

### Scenario 9 — `accepted_no_dispatch_refund` (order 10)

- **Status:** PASS; expected final `Cancelled`; item `Undispatched lot`; order id `10`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798766480`, dispatch=`1798766600`, count=`1798766660`, dispute=`1798766720`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x9da0328d939369ea2e5bf02cf2c410a994f90eac67ff00000000000000610000","value":true,"attempts":1}.
- **Timing:** flowMs=608627, settlementFinalizationMs=-, resolutionMs=-, totalWithPreEncryptionMs=665776.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |          0 |          0 | yes           |
| billable             |          0 |          0 | yes           |
| accepted             |          0 |          0 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |          0 |          0 | yes           |
| refundedOut          | 1000000000 | 1000000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |          0 |          - | expected-only |
| buyerDelta           |          0 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 92210000000 -> 92210000000 (delta +0); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 9550000000 -> 9550000000 (delta +0). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step               | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder        | [`0x061c92c54f654a15083d9c93a7788bf32a19b51b739bc3f909e7ec2783c8c421`](https://testnet.bscscan.com/tx/0x061c92c54f654a15083d9c93a7788bf32a19b51b739bc3f909e7ec2783c8c421) | 151787138 | 1397085 | 1984096 |   1164000 |         0 |       35580 | success |
| finalizeFunding    | [`0x036da645aadcea8be9ad116223015a142bb09fb8810f2e06ab887c41f6509715`](https://testnet.bscscan.com/tx/0x036da645aadcea8be9ad116223015a142bb09fb8810f2e06ab887c41f6509715) | 151787281 |  395504 |       0 |         0 |         0 |       22343 | success |
| supplierAccept     | [`0x2df8e18a6c397400e7f0080df751931517c7c38b265c14a5bb7a5982cf439a35`](https://testnet.bscscan.com/tx/0x2df8e18a6c397400e7f0080df751931517c7c38b265c14a5bb7a5982cf439a35) | 151787301 |   67359 |       0 |         0 |         0 |       35992 | success |
| refundUndispatched | [`0x64b9dce848800961c88e282316b5f8c11fc4292041d7a860c0148ff101c41a88`](https://testnet.bscscan.com/tx/0x64b9dce848800961c88e282316b5f8c11fc4292041d7a860c0148ff101c41a88) | 151788411 |  629583 |  586064 |    369000 |         0 |       33391 | success |

### Scenario 10 — `expired_unaccepted_refund` (order 11)

- **Status:** PASS; expected final `Cancelled`; item `Unaccepted lot`; order id `11`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798767057`, dispatch=`1798767117`, count=`1798767177`, dispute=`1798767237`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x7269c57b8c39670375b5134c4b773f00ba1e874953ff00000000000000610000","value":true,"attempts":1}.
- **Timing:** flowMs=571316, settlementFinalizationMs=-, resolutionMs=-, totalWithPreEncryptionMs=600868.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |          0 |          0 | yes           |
| billable             |          0 |          0 | yes           |
| accepted             |          0 |          0 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |          0 |          0 | yes           |
| refundedOut          | 1000000000 | 1000000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |          0 |          - | expected-only |
| buyerDelta           |          0 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 92210000000 -> 92210000000 (delta +0); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 9550000000 -> 9550000000 (delta +0). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step             | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder      | [`0x5f9979799bfb92e00e6238b604326a6541a8deafa7af5b00bbd46882ff62a13f`](https://testnet.bscscan.com/tx/0x5f9979799bfb92e00e6238b604326a6541a8deafa7af5b00bbd46882ff62a13f) | 151788547 | 1397097 | 1984096 |   1164000 |         0 |       33329 | success |
| finalizeFunding  | [`0x4328f213f410cd6191cc311311c0bf4131b5b3c72d6d44934e4251649bd892e4`](https://testnet.bscscan.com/tx/0x4328f213f410cd6191cc311311c0bf4131b5b3c72d6d44934e4251649bd892e4) | 151788633 |  395492 |       0 |         0 |         0 |       34511 | success |
| cancelUnaccepted | [`0xdebc9724dc81cc4abc0302eae07f702d73fbfd49de5e345b80631727308331b1`](https://testnet.bscscan.com/tx/0xdebc9724dc81cc4abc0302eae07f702d73fbfd49de5e345b80631727308331b1) | 151789740 |  629555 |  586064 |    369000 |         0 |       33521 | success |

### Scenario 11 — `driver_missing_clerk92_award92` (order 12)

- **Status:** PASS; expected final `Resolved`; item `Demo bags`; order id `12`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798767764`, dispatch=`1798767884`, count=`1798768064`, dispute=`1798768364`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x29bdfc8246c716a91b5fe4d347c641d767783b5fadff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xeedde276404b919391ae7bdefca94ea680776361c1ff00000000000000610000","value":true,"attempts":1}; `resolutionCompletionFlag`={"value":true,"attempts":1}.
- **Timing:** flowMs=779793, settlementFinalizationMs=68033, resolutionMs=71025, totalWithPreEncryptionMs=864893.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |          0 |          0 | yes           |
| heldQty              |        100 |        100 | yes           |
| heldAmount           | 1000000000 | 1000000000 | yes           |
| paidOut              |          0 |          0 | yes           |
| refundedOut          |          0 |          0 | yes           |
| awardedQty           |         92 |         92 | yes           |
| resolutionToSupplier |  920000000 |  920000000 | yes           |
| resolutionToBuyer    |   80000000 |   80000000 | yes           |
| supplierDelta        |  920000000 |          - | expected-only |
| buyerDelta           | -920000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 92210000000 -> 91290000000 (delta -920000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 9550000000 -> 10470000000 (delta +920000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x1574367ee31c0bf18864b10e7c4acb9af94a01fb16d4dcfcab2b6f969a7f7419`](https://testnet.bscscan.com/tx/0x1574367ee31c0bf18864b10e7c4acb9af94a01fb16d4dcfcab2b6f969a7f7419) | 151789982 | 1397013 | 1984096 |   1164000 |         0 |       34003 | success |
| finalizeFunding             | [`0xaa90a0e9331d6923448ba4bdcdb997c46dc65096a1d33bea96a3d36f299963d5`](https://testnet.bscscan.com/tx/0xaa90a0e9331d6923448ba4bdcdb997c46dc65096a1d33bea96a3d36f299963d5) | 151790068 |  395480 |       0 |         0 |         0 |       33318 | success |
| supplierAccept              | [`0x2d98ff1d2eab3c99470725c54736fdda9ee302e52ec5f14ef018208d40269850`](https://testnet.bscscan.com/tx/0x2d98ff1d2eab3c99470725c54736fdda9ee302e52ec5f14ef018208d40269850) | 151790144 |   67395 |       0 |         0 |         0 |       33302 | success |
| dispatch                    | [`0x0c339ab67fbfaaca226d25e47692d26cd4eb1d27e585d5de2b63b2b93e17e1c7`](https://testnet.bscscan.com/tx/0x0c339ab67fbfaaca226d25e47692d26cd4eb1d27e585d5de2b63b2b93e17e1c7) | 151790219 |  490986 |  219000 |    219000 |         0 |       34229 | success |
| clerkCount                  | [`0x70268c6c4e3caa27d1d6b18d238da9911b3ab586b6525c8579df87da1a1fca60`](https://testnet.bscscan.com/tx/0x70268c6c4e3caa27d1d6b18d238da9911b3ab586b6525c8579df87da1a1fca60) | 151790296 |  319774 |       0 |         0 |         0 |       34760 | success |
| expireCounts                | [`0xe305da577758ab6f4dcc0a6aa03ace5c802636332a7d5bb03101a2190127ca09`](https://testnet.bscscan.com/tx/0xe305da577758ab6f4dcc0a6aa03ace5c802636332a7d5bb03101a2190127ca09) | 151791408 | 1008905 | 1609064 |   1127000 |         0 |        7141 | success |
| finalizeSettlementTransfers | [`0x9049432e7ecbf6d105b0afabab3f966bcee10e792195cac31b226ceebcb82fad`](https://testnet.bscscan.com/tx/0x9049432e7ecbf6d105b0afabab3f966bcee10e792195cac31b226ceebcb82fad) | 151791455 |  496108 |  117000 |    117000 |         0 |       34676 | success |
| finalizeSettlement          | [`0x49278bd2fe5178d624f8b66a79bf14976ac442df7d0668b7daed29b1f5a40230`](https://testnet.bscscan.com/tx/0x49278bd2fe5178d624f8b66a79bf14976ac442df7d0668b7daed29b1f5a40230) | 151791539 |  640191 |       0 |         0 |         0 |        7139 | success |
| auditorAward                | [`0xe9b63b5907809a00209ce9850be02055bf5e2f056cb7b4dae1e9fee1169488c8`](https://testnet.bscscan.com/tx/0xe9b63b5907809a00209ce9850be02055bf5e2f056cb7b4dae1e9fee1169488c8) | 151791555 | 1597596 | 2414064 |   1401000 |         0 |       33726 | success |
| finalizeResolution          | [`0x57c1500eb76ff49d7a75ce91f0339f324916baca7b0d32046c4786994bf82538`](https://testnet.bscscan.com/tx/0x57c1500eb76ff49d7a75ce91f0339f324916baca7b0d32046c4786994bf82538) | 151791637 |  397683 |       0 |         0 |         0 |       33387 | success |

### Scenario 12 — `missing_both_billed80_award50` (order 13)

- **Status:** PASS; expected final `Resolved`; item `Short shipment`; order id `13`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798768603`, dispatch=`1798768723`, count=`1798768903`, dispute=`1798769203`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x5d03d2016966bea39c2f940d270dba6b9f65e673e1ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x11d5d14cbd884d652ab144538945d8ab45b3c2aca9ff00000000000000610000","value":true,"attempts":1}; `resolutionCompletionFlag`={"value":true,"attempts":1}.
- **Timing:** flowMs=760726, settlementFinalizationMs=83078, resolutionMs=71457, totalWithPreEncryptionMs=820469.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |         80 |         80 | yes           |
| billable             |         80 |         80 | yes           |
| accepted             |          0 |          0 | yes           |
| heldQty              |         80 |         80 | yes           |
| heldAmount           |  800000000 |  800000000 | yes           |
| paidOut              |          0 |          0 | yes           |
| refundedOut          |  200000000 |  200000000 | yes           |
| awardedQty           |         50 |         50 | yes           |
| resolutionToSupplier |  500000000 |  500000000 | yes           |
| resolutionToBuyer    |  300000000 |  300000000 | yes           |
| supplierDelta        |  500000000 |          - | expected-only |
| buyerDelta           | -500000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 91290000000 -> 90790000000 (delta -500000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 10470000000 -> 10970000000 (delta +500000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x6c0f141c9a8f962a67d25e329f75b9cedcd72ed1bdcb6e1302285a11f25e677a`](https://testnet.bscscan.com/tx/0x6c0f141c9a8f962a67d25e329f75b9cedcd72ed1bdcb6e1302285a11f25e677a) | 151791842 | 1397097 | 1984096 |   1164000 |         0 |       33519 | success |
| finalizeFunding             | [`0x0c0b1106d6e16d9c4a368a5ed910b69a3d6ee2f6df04d72e27c109154dc67bf2`](https://testnet.bscscan.com/tx/0x0c0b1106d6e16d9c4a368a5ed910b69a3d6ee2f6df04d72e27c109154dc67bf2) | 151791927 |  395492 |       0 |         0 |         0 |       33328 | success |
| supplierAccept              | [`0x960a5550e8103b78314b97cf20c77e67c13e22919c60a3575176a96c54b09632`](https://testnet.bscscan.com/tx/0x960a5550e8103b78314b97cf20c77e67c13e22919c60a3575176a96c54b09632) | 151792003 |   67395 |       0 |         0 |         0 |       33231 | success |
| dispatch                    | [`0x0ed4f3a0c1ce2e8e134e99d38b99ef9bda739f1cb85b74176ed69958ad11465e`](https://testnet.bscscan.com/tx/0x0ed4f3a0c1ce2e8e134e99d38b99ef9bda739f1cb85b74176ed69958ad11465e) | 151792077 |  490974 |  219000 |    219000 |         0 |       33767 | success |
| expireCounts                | [`0x845cac5bac09a9a4858967ed68ae8d956d44acbb7f3a667a9aa7944e7d4f67e8`](https://testnet.bscscan.com/tx/0x845cac5bac09a9a4858967ed68ae8d956d44acbb7f3a667a9aa7944e7d4f67e8) | 151793185 | 1008771 | 1609064 |   1127000 |         0 |       33201 | success |
| finalizeSettlementTransfers | [`0xf558e0a9752521cb9c8b01017f095186a7eb48535d4033bb7f663d233505e3f8`](https://testnet.bscscan.com/tx/0xf558e0a9752521cb9c8b01017f095186a7eb48535d4033bb7f663d233505e3f8) | 151793280 |  496072 |  117000 |    117000 |         0 |        7729 | success |
| finalizeSettlement          | [`0x34ea9f7097e442feebd093128d7f2c701302a0fd8b74b3c7a93bbbda5023aad1`](https://testnet.bscscan.com/tx/0x34ea9f7097e442feebd093128d7f2c701302a0fd8b74b3c7a93bbbda5023aad1) | 151793296 |  607708 |       0 |         0 |         0 |       33154 | success |
| auditorAward                | [`0x2d3b0576f7954a07f0e2c12c376549ba43b482c8eac4f6fd031451b63beb0068`](https://testnet.bscscan.com/tx/0x2d3b0576f7954a07f0e2c12c376549ba43b482c8eac4f6fd031451b63beb0068) | 151793371 | 1597584 | 2414064 |   1401000 |         0 |       34229 | success |
| finalizeResolution          | [`0x730cc79cc4fe2e86796996e81c04b3c442caab276d9b10dd04c9a931257065ef`](https://testnet.bscscan.com/tx/0x730cc79cc4fe2e86796996e81c04b3c442caab276d9b10dd04c9a931257065ef) | 151793455 |  397683 |       0 |         0 |         0 |       33280 | success |

### Scenario 13 — `auditor_timeout_odd_1_3` (order 14)

- **Status:** PASS; expected final `Resolved`; item `Odd unit lot`; order id `14`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798769506`, dispatch=`1798769626`, count=`1798769806`, dispute=`1798770106`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xa54f013bce6b006608e98288a05b8f7661efa88013ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x5c2e53040825ff565650275fa5eec3cca1cbd7a431ff00000000000000610000","value":true,"attempts":1}; `resolutionCompletionFlag`={"value":true,"attempts":1}.
- **Timing:** flowMs=1330786, settlementFinalizationMs=108187, resolutionMs=73908, totalWithPreEncryptionMs=1444733.

| Field                | Expected | Decrypted | Match         |
| -------------------- | -------: | --------: | ------------- |
| orderedQty           |        1 |         1 | yes           |
| unitPrice            |        3 |         3 | yes           |
| escrowAmount         |        3 |         3 | yes           |
| billedQty            |        1 |         1 | yes           |
| billable             |        1 |         1 | yes           |
| accepted             |        0 |         0 | yes           |
| heldQty              |        1 |         1 | yes           |
| heldAmount           |        3 |         3 | yes           |
| paidOut              |        0 |         0 | yes           |
| refundedOut          |        0 |         0 | yes           |
| awardedQty           |        0 |         0 | yes           |
| resolutionToSupplier |        1 |         1 | yes           |
| resolutionToBuyer    |        2 |         2 | yes           |
| supplierDelta        |        1 |         - | expected-only |
| buyerDelta           |       -1 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 90790000000 -> 90789999999 (delta -1); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 10970000000 -> 10970000001 (delta +1). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x122f1c1b51c735d1edb5c626d3e0ce79e6ac40950fd92cf50073c7c344f28100`](https://testnet.bscscan.com/tx/0x122f1c1b51c735d1edb5c626d3e0ce79e6ac40950fd92cf50073c7c344f28100) | 151793843 | 1397061 | 1984096 |   1164000 |         0 |       33717 | success |
| finalizeFunding             | [`0x93d3bb0ca0ec94e4d3a243c8097d8b332812b7a3a9fbe1867aca09a755b3e199`](https://testnet.bscscan.com/tx/0x93d3bb0ca0ec94e4d3a243c8097d8b332812b7a3a9fbe1867aca09a755b3e199) | 151793928 |  395492 |       0 |         0 |         0 |        7087 | success |
| supplierAccept              | [`0xc21823bbf5df9009b239a3edb28aa3743ab1ec1e1a78d0782d0afef51092f8ec`](https://testnet.bscscan.com/tx/0xc21823bbf5df9009b239a3edb28aa3743ab1ec1e1a78d0782d0afef51092f8ec) | 151793943 |   67395 |       0 |         0 |         0 |       33418 | success |
| dispatch                    | [`0xb7eed2a69cd9c0b5a8678f49ac955705dc8f489ab33f0ba76f3c8eda0d47f5bf`](https://testnet.bscscan.com/tx/0xb7eed2a69cd9c0b5a8678f49ac955705dc8f489ab33f0ba76f3c8eda0d47f5bf) | 151794018 |  490986 |  219000 |    219000 |         0 |       33896 | success |
| clerkCount                  | [`0x3e7ba35e63474c31aa69d7af02e8407a39169f82af4d12a496f9d05917d55030`](https://testnet.bscscan.com/tx/0x3e7ba35e63474c31aa69d7af02e8407a39169f82af4d12a496f9d05917d55030) | 151794093 |  319774 |       0 |         0 |         0 |       34061 | success |
| driverCount                 | [`0x76926222031286da57e05e78da241e0fdc1085870e69443703f29745ab6fa80c`](https://testnet.bscscan.com/tx/0x76926222031286da57e05e78da241e0fdc1085870e69443703f29745ab6fa80c) | 151794169 |  319719 |       0 |         0 |         0 |       33928 | success |
| settle                      | [`0x7239d89a4cb3b83f868c24ac3267aa1efc05da78540155d5ee7b6623920a7283`](https://testnet.bscscan.com/tx/0x7239d89a4cb3b83f868c24ac3267aa1efc05da78540155d5ee7b6623920a7283) | 151794244 | 1570815 | 3990064 |   1727000 |         0 |       33778 | success |
| finalizeSettlementTransfers | [`0x127ad1eebd5b0668423bc87628296c64dd1101e4e9755a22de58166dc24eae6a`](https://testnet.bscscan.com/tx/0x127ad1eebd5b0668423bc87628296c64dd1101e4e9755a22de58166dc24eae6a) | 151794326 |  496072 |  117000 |    117000 |         0 |       33225 | success |
| finalizeSettlement          | [`0x28bab17fc2081f1f78bfac8cc68267fde0d09ecdd19ce406ac5c9616216500db`](https://testnet.bscscan.com/tx/0x28bab17fc2081f1f78bfac8cc68267fde0d09ecdd19ce406ac5c9616216500db) | 151794409 |  696622 |       0 |         0 |         0 |       33328 | success |
| resolveAuditorTimeout       | [`0x8f670e58403dba1198eca81e3ad0bb87681a060a1882de18e01e7cd77dc50a5e`](https://testnet.bscscan.com/tx/0x8f670e58403dba1198eca81e3ad0bb87681a060a1882de18e01e7cd77dc50a5e) | 151796625 | 1340387 | 2314096 |   1301000 |         0 |       33262 | success |
| finalizeResolution          | [`0xb35249e769e925f7f22db847f85c3ea7f2832091f53f9f2b814da78771b0ad1d`](https://testnet.bscscan.com/tx/0xb35249e769e925f7f22db847f85c3ea7f2832091f53f9f2b814da78771b0ad1d) | 151796715 |  397683 |       0 |         0 |         0 |       33823 | success |

### Scenario 14 — `zero_value_transfer_0_0` (order 15)

- **Status:** PASS; expected final `Settled`; item `Goods lot 14`; order id `15`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798777810`, dispatch=`1798779610`, count=`1798781410`, dispute=`1798783210`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xe23d649597baf10eef08c5b7ccbd5bbe0e5f9aee4bff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xcb2ce60d26ca8b10a461977f6fdc1dd3462cfea14bff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=234829, settlementFinalizationMs=82156, resolutionMs=-, totalWithPreEncryptionMs=304154.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |          0 |          0 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |          0 |          0 | yes           |
| refundedOut          | 1000000000 | 1000000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |          0 |          - | expected-only |
| buyerDelta           |          0 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 90789999999 -> 90789999999 (delta +0); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 10970000001 -> 10970000001 (delta +0). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x081c8283404bb73c0fc2c20e98d42a3e4146b4c3abb3910221b5b7cfea79440b`](https://testnet.bscscan.com/tx/0x081c8283404bb73c0fc2c20e98d42a3e4146b4c3abb3910221b5b7cfea79440b) | 151796950 | 1397073 | 1984096 |   1164000 |         0 |        7108 | success |
| finalizeFunding             | [`0xe97260e774265404d71840c663f05a9958ddc6bb3e50be79e0a72af4514f576c`](https://testnet.bscscan.com/tx/0xe97260e774265404d71840c663f05a9958ddc6bb3e50be79e0a72af4514f576c) | 151796973 |  395492 |       0 |         0 |         0 |       33163 | success |
| supplierAccept              | [`0x36d3cf8b2823a8913e3ed33405f724b57353872f5ff752bb6096ca1e8d128518`](https://testnet.bscscan.com/tx/0x36d3cf8b2823a8913e3ed33405f724b57353872f5ff752bb6096ca1e8d128518) | 151797049 |   67395 |       0 |         0 |         0 |       33192 | success |
| dispatch                    | [`0x641f5a2aaf18d2e8769f2f61524a0bdf8d08a61cdebbb25223d6c5b019dfdc50`](https://testnet.bscscan.com/tx/0x641f5a2aaf18d2e8769f2f61524a0bdf8d08a61cdebbb25223d6c5b019dfdc50) | 151797124 |  490986 |  219000 |    219000 |         0 |       33779 | success |
| clerkCount                  | [`0xe343f6cea01ae41d5248a67440f69c6ca132348d6f1d49b38c1f7a2107b93f7a`](https://testnet.bscscan.com/tx/0xe343f6cea01ae41d5248a67440f69c6ca132348d6f1d49b38c1f7a2107b93f7a) | 151797200 |  319774 |       0 |         0 |         0 |        7648 | success |
| driverCount                 | [`0xcbf035795a14747affcaad8e3c74217ec43aeb8f6f73b06f3b0f616ed77692eb`](https://testnet.bscscan.com/tx/0xcbf035795a14747affcaad8e3c74217ec43aeb8f6f73b06f3b0f616ed77692eb) | 151797215 |  319743 |       0 |         0 |         0 |       33211 | success |
| settle                      | [`0x6ba9b9fd41dadc81262f31ae83a94fca4c6e4dabc29b553e5089dac6c05a20cf`](https://testnet.bscscan.com/tx/0x6ba9b9fd41dadc81262f31ae83a94fca4c6e4dabc29b553e5089dac6c05a20cf) | 151797290 | 1570815 | 3990064 |   1727000 |         0 |       33878 | success |
| finalizeSettlementTransfers | [`0x59696c19f3c44320b9261a8782aa08fcbce72478abd088614bf07d8bbfa7f634`](https://testnet.bscscan.com/tx/0x59696c19f3c44320b9261a8782aa08fcbce72478abd088614bf07d8bbfa7f634) | 151797373 |  496096 |  117000 |    117000 |         0 |       33178 | success |
| finalizeSettlement          | [`0xc4a7d48c59b3648ba444664ae535a04efb1359b3e15850b44da8e0818a89912f`](https://testnet.bscscan.com/tx/0xc4a7d48c59b3648ba444664ae535a04efb1359b3e15850b44da8e0818a89912f) | 151797456 |  397614 |       0 |         0 |         0 |        7079 | success |

### Scenario 15 — `short_80_80` (order 16)

- **Status:** PASS; expected final `Settled`; item `Goods lot 15`; order id `16`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798778110`, dispatch=`1798779910`, count=`1798781710`, dispute=`1798783510`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x658870a515db7a6d5108e598bf8da774117b4f47a0ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xb17b6654efbb202a35343da94b84a479c785d32426ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=234683, settlementFinalizationMs=108965, resolutionMs=-, totalWithPreEncryptionMs=299655.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         80 |         80 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  800000000 |  800000000 | yes           |
| refundedOut          |  200000000 |  200000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  800000000 |          - | expected-only |
| buyerDelta           | -800000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 90789999999 -> 89989999999 (delta -800000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 10970000001 -> 11770000001 (delta +800000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xf4d2f17eef6f6133b33904325ba70e2cd46b26cfd24e2f94ca6e017b02fdeed4`](https://testnet.bscscan.com/tx/0xf4d2f17eef6f6133b33904325ba70e2cd46b26cfd24e2f94ca6e017b02fdeed4) | 151797619 | 1397037 | 1984096 |   1164000 |         0 |       33209 | success |
| finalizeFunding             | [`0x90aa14610d981446a8b89ecd634e11185fa63537a3f41e6ab191d429bcc8fa48`](https://testnet.bscscan.com/tx/0x90aa14610d981446a8b89ecd634e11185fa63537a3f41e6ab191d429bcc8fa48) | 151797703 |  395480 |       0 |         0 |         0 |        7028 | success |
| supplierAccept              | [`0x9f57d372a69c7197770789b35c27ca2c214e467bb068cb6c74a582201bf3dc4e`](https://testnet.bscscan.com/tx/0x9f57d372a69c7197770789b35c27ca2c214e467bb068cb6c74a582201bf3dc4e) | 151797719 |   67395 |       0 |         0 |         0 |        7036 | success |
| dispatch                    | [`0xe1569853db42a19ca2d105c596cbf8d0ec10bf7373d314285d444dfb8fd6f2aa`](https://testnet.bscscan.com/tx/0xe1569853db42a19ca2d105c596cbf8d0ec10bf7373d314285d444dfb8fd6f2aa) | 151797735 |  490986 |  219000 |    219000 |         0 |        6999 | success |
| clerkCount                  | [`0x184bab5ce8714f3c39655f3e58a8d95be765c5d71a9783784634f00c6420003b`](https://testnet.bscscan.com/tx/0x184bab5ce8714f3c39655f3e58a8d95be765c5d71a9783784634f00c6420003b) | 151797750 |  319774 |       0 |         0 |         0 |       33194 | success |
| driverCount                 | [`0xaeec6ec59f4bf457d9c68da7ec773e73537c4193b8f158c94e52e7b2ffaae850`](https://testnet.bscscan.com/tx/0xaeec6ec59f4bf457d9c68da7ec773e73537c4193b8f158c94e52e7b2ffaae850) | 151797824 |  319731 |       0 |         0 |         0 |       33767 | success |
| settle                      | [`0x9a1f8a979411b5812a033e4c410124791c1f8f2e4240a61229c696cca397c2a6`](https://testnet.bscscan.com/tx/0x9a1f8a979411b5812a033e4c410124791c1f8f2e4240a61229c696cca397c2a6) | 151797900 | 1570815 | 3990064 |   1727000 |         0 |       33858 | success |
| finalizeSettlementTransfers | [`0x28178a6f31f5728b49766fdaa51faee79eb8e5ee4cf3cc16bff79a4ec20fa00b`](https://testnet.bscscan.com/tx/0x28178a6f31f5728b49766fdaa51faee79eb8e5ee4cf3cc16bff79a4ec20fa00b) | 151797982 |  496072 |  117000 |    117000 |         0 |       33586 | success |
| finalizeSettlement          | [`0xd03e04249d47d9229abc6041d17c9cc4db38010357cc9ab5bdf94c2a2d26148c`](https://testnet.bscscan.com/tx/0xd03e04249d47d9229abc6041d17c9cc4db38010357cc9ab5bdf94c2a2d26148c) | 151798067 |  397590 |       0 |         0 |         0 |       33173 | success |

### Scenario 16 — `over_counts_110_110` (order 17)

- **Status:** PASS; expected final `Settled`; item `Goods lot 16`; order id `17`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798778411`, dispatch=`1798780211`, count=`1798782011`, dispute=`1798783811`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x2723370b55f11854a4ab2eb1d917d26d3bd20392d5ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x300a79cccb9592117bedc5310c255a896c3270ed93ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=289027, settlementFinalizationMs=109585, resolutionMs=-, totalWithPreEncryptionMs=357214.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         100 |        100 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 89989999999 -> 88989999999 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 11770000001 -> 12770000001 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x150540ce0d54dd0b3ff5d29a8ff2a7a786a7c97196ca5eb9c8aa8416582df14a`](https://testnet.bscscan.com/tx/0x150540ce0d54dd0b3ff5d29a8ff2a7a786a7c97196ca5eb9c8aa8416582df14a) | 151798284 | 1397073 | 1984096 |   1164000 |         0 |       33309 | success |
| finalizeFunding             | [`0xcc719526fcd91609ae2fe5367f66a9998a0f85613bd03182a891cf46c47f0a15`](https://testnet.bscscan.com/tx/0xcc719526fcd91609ae2fe5367f66a9998a0f85613bd03182a891cf46c47f0a15) | 151798368 |  395492 |       0 |         0 |         0 |        7068 | success |
| supplierAccept              | [`0x0e011fbdf6c301aac1f30ade95ec8a2300fd9d95f11348e18b5fb70be4d96dbd`](https://testnet.bscscan.com/tx/0x0e011fbdf6c301aac1f30ade95ec8a2300fd9d95f11348e18b5fb70be4d96dbd) | 151798383 |   67395 |       0 |         0 |         0 |       33164 | success |
| dispatch                    | [`0x7559d025045d7fe509728a3ff42185f1bd062242db7bd7a8ce06a60e05b7782b`](https://testnet.bscscan.com/tx/0x7559d025045d7fe509728a3ff42185f1bd062242db7bd7a8ce06a60e05b7782b) | 151798458 |  490986 |  219000 |    219000 |         0 |       33811 | success |
| clerkCount                  | [`0x60f8ed52088097b4a06f7c3f5fd40bde365403aedf005854c016d1762163d4d2`](https://testnet.bscscan.com/tx/0x60f8ed52088097b4a06f7c3f5fd40bde365403aedf005854c016d1762163d4d2) | 151798533 |  319786 |       0 |         0 |         0 |       33728 | success |
| driverCount                 | [`0x5cba32f42ebaf471ad9c66d07dde3f8e25da5be7b107242a0097a2a2686132e2`](https://testnet.bscscan.com/tx/0x5cba32f42ebaf471ad9c66d07dde3f8e25da5be7b107242a0097a2a2686132e2) | 151798608 |  319743 |       0 |         0 |         0 |       33812 | success |
| settle                      | [`0x5f55f551f039f0e35814279f04bc2a2cb61eb8a4722a751d1b1a5d3ceca8de05`](https://testnet.bscscan.com/tx/0x5f55f551f039f0e35814279f04bc2a2cb61eb8a4722a751d1b1a5d3ceca8de05) | 151798683 | 1570815 | 3990064 |   1727000 |         0 |       33778 | success |
| finalizeSettlementTransfers | [`0xf796fa4d6a6faadab5f040958fbc705ad555f053d4d6bbcc9098ecff37365904`](https://testnet.bscscan.com/tx/0xf796fa4d6a6faadab5f040958fbc705ad555f053d4d6bbcc9098ecff37365904) | 151798769 |  496096 |  117000 |    117000 |         0 |       33186 | success |
| finalizeSettlement          | [`0x99290f1c4d9df3a435d20afa28b7b169c5d653dea2432ebef4f70ddb2f6dfa88`](https://testnet.bscscan.com/tx/0x99290f1c4d9df3a435d20afa28b7b169c5d653dea2432ebef4f70ddb2f6dfa88) | 151798852 |  397578 |       0 |         0 |         0 |       33223 | success |

### Scenario 17 — `overbilled_150_counts_100` (order 18)

- **Status:** PASS; expected final `Settled`; item `Goods lot 17`; order id `18`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798778769`, dispatch=`1798780569`, count=`1798782369`, dispute=`1798784169`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xe773ae90f1c8b756164a7bee7838d9b9076a916b8bff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x59b97bc1de3c5fbb825f22e0dd3e877e2fdfa4a11fff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=263418, settlementFinalizationMs=84055, resolutionMs=-, totalWithPreEncryptionMs=325003.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         150 |        150 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 88989999999 -> 87989999999 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 12770000001 -> 13770000001 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xbb95ba66b93e95ba5536e6f472a79e56d8ec1ef33cac09a2ac6b684b5ae755b5`](https://testnet.bscscan.com/tx/0xbb95ba66b93e95ba5536e6f472a79e56d8ec1ef33cac09a2ac6b684b5ae755b5) | 151799080 | 1397073 | 1984096 |   1164000 |         0 |       33285 | success |
| finalizeFunding             | [`0xc511250ac1f8ac9d148ca3a0ed32d573b0bcabf75d9009679843ef488ee1d967`](https://testnet.bscscan.com/tx/0xc511250ac1f8ac9d148ca3a0ed32d573b0bcabf75d9009679843ef488ee1d967) | 151799163 |  395480 |       0 |         0 |         0 |       33216 | success |
| supplierAccept              | [`0x02d6e6407e0853f7386fd5b89fd8df1cf013e0e67f29b947f82a3bbb50a34819`](https://testnet.bscscan.com/tx/0x02d6e6407e0853f7386fd5b89fd8df1cf013e0e67f29b947f82a3bbb50a34819) | 151799238 |   67395 |       0 |         0 |         0 |       33151 | success |
| dispatch                    | [`0x68f1fcb1a50852de71d5bac917502df45c4d3ba443daad3a030a56f82c9ea3a5`](https://testnet.bscscan.com/tx/0x68f1fcb1a50852de71d5bac917502df45c4d3ba443daad3a030a56f82c9ea3a5) | 151799314 |  490974 |  219000 |    219000 |         0 |        7598 | success |
| clerkCount                  | [`0xf6f2dba021e53854c75ac2bb3c1eefcbf8c2ef325e13d80e9b2f63ca339e1fe7`](https://testnet.bscscan.com/tx/0xf6f2dba021e53854c75ac2bb3c1eefcbf8c2ef325e13d80e9b2f63ca339e1fe7) | 151799329 |  319774 |       0 |         0 |         0 |       33244 | success |
| driverCount                 | [`0x54200a8e2702df929ec1bd0c0ac4da1fd0fdcf537a1fbb26a8ae4571fb47d3e1`](https://testnet.bscscan.com/tx/0x54200a8e2702df929ec1bd0c0ac4da1fd0fdcf537a1fbb26a8ae4571fb47d3e1) | 151799404 |  319731 |       0 |         0 |         0 |       33762 | success |
| settle                      | [`0x5aa1d5e487055e4b8c9c06b8f78c6de1fa998a0a2fcd5058914b3268a6ce1b00`](https://testnet.bscscan.com/tx/0x5aa1d5e487055e4b8c9c06b8f78c6de1fa998a0a2fcd5058914b3268a6ce1b00) | 151799478 | 1570811 | 3990064 |   1727000 |         0 |       33961 | success |
| finalizeSettlementTransfers | [`0x4e8e782fba32e61f2daaee2aaf2bc5b17cab5130d1c3244c672f4e3e7f8df9bd`](https://testnet.bscscan.com/tx/0x4e8e782fba32e61f2daaee2aaf2bc5b17cab5130d1c3244c672f4e3e7f8df9bd) | 151799565 |  496096 |  117000 |    117000 |         0 |       33824 | success |
| finalizeSettlement          | [`0xdcc823dd82ca10ea92cb902540214d409964d5f242de51c1bc70afbae56a50b7`](https://testnet.bscscan.com/tx/0xdcc823dd82ca10ea92cb902540214d409964d5f242de51c1bc70afbae56a50b7) | 151799648 |  397614 |       0 |         0 |         0 |        7071 | success |

### Scenario 18 — `overbilled_80_counts_90` (order 19)

- **Status:** PASS; expected final `Settled`; item `Goods lot 18`; order id `19`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798779094`, dispatch=`1798780894`, count=`1798782694`, dispute=`1798784494`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xe2b7e0947c8694813bf50bf573c3de2fcc18d6f0b2ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x13bdc1195958820157739ed5ed625edb9293d1de6dff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=292269, settlementFinalizationMs=108769, resolutionMs=-, totalWithPreEncryptionMs=352850.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |         80 |         80 | yes           |
| billable             |         80 |         80 | yes           |
| accepted             |         80 |         80 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  800000000 |  800000000 | yes           |
| refundedOut          |  200000000 |  200000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  800000000 |          - | expected-only |
| buyerDelta           | -800000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 87989999999 -> 87189999999 (delta -800000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 13770000001 -> 14570000001 (delta +800000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x0c42ebc1dfd59610c6d4427739f62169d89a91d85ee8f7cfb4b5d6a088155f3d`](https://testnet.bscscan.com/tx/0x0c42ebc1dfd59610c6d4427739f62169d89a91d85ee8f7cfb4b5d6a088155f3d) | 151799796 | 1397037 | 1984096 |   1164000 |         0 |       33251 | success |
| finalizeFunding             | [`0xb1e5fb7678a8b2b96d842ae3f6309f72aba29a5bf1af5698c94da8b7921cd6c3`](https://testnet.bscscan.com/tx/0xb1e5fb7678a8b2b96d842ae3f6309f72aba29a5bf1af5698c94da8b7921cd6c3) | 151799880 |  395480 |       0 |         0 |         0 |        7059 | success |
| supplierAccept              | [`0x826a5dc2536067ca9dadad6aa37fe428edd51696e9cca5b347a18a58aeb86d9b`](https://testnet.bscscan.com/tx/0x826a5dc2536067ca9dadad6aa37fe428edd51696e9cca5b347a18a58aeb86d9b) | 151799904 |   67395 |       0 |         0 |         0 |       37261 | success |
| dispatch                    | [`0x79b2fb36dd3518e8eb3edaa974d163ef358dc4adca7a3d80e0e53a809a481cb1`](https://testnet.bscscan.com/tx/0x79b2fb36dd3518e8eb3edaa974d163ef358dc4adca7a3d80e0e53a809a481cb1) | 151799979 |  490986 |  219000 |    219000 |         0 |       33696 | success |
| clerkCount                  | [`0xc1e302092890067f583e52640f13baa78f7cea874569303d7f37c7cb0ef2d97e`](https://testnet.bscscan.com/tx/0xc1e302092890067f583e52640f13baa78f7cea874569303d7f37c7cb0ef2d97e) | 151800053 |  319786 |       0 |         0 |         0 |       33926 | success |
| driverCount                 | [`0x577f75ebaf66784f37a898f47493262d306edd86ea9868659fb2c79c2c9ac35a`](https://testnet.bscscan.com/tx/0x577f75ebaf66784f37a898f47493262d306edd86ea9868659fb2c79c2c9ac35a) | 151800129 |  319707 |       0 |         0 |         0 |       33814 | success |
| settle                      | [`0xba0dd2beba2385165887c8932d14fd626b794b52d29bf7e9bff7e958d66232c0`](https://testnet.bscscan.com/tx/0xba0dd2beba2385165887c8932d14fd626b794b52d29bf7e9bff7e958d66232c0) | 151800206 | 1570815 | 3990064 |   1727000 |         0 |       34711 | success |
| finalizeSettlementTransfers | [`0x6bd3198d1a1a567c6a87c5fa74c22d07b188780a925aee1e8cae54cf24f2f98a`](https://testnet.bscscan.com/tx/0x6bd3198d1a1a567c6a87c5fa74c22d07b188780a925aee1e8cae54cf24f2f98a) | 151800288 |  496096 |  117000 |    117000 |         0 |       33194 | success |
| finalizeSettlement          | [`0x04d8a7755335aa10c164272742d5d9a1b912fb68a09a3f59f7fbcc380bcb9f8f`](https://testnet.bscscan.com/tx/0x04d8a7755335aa10c164272742d5d9a1b912fb68a09a3f59f7fbcc380bcb9f8f) | 151800370 |  397590 |       0 |         0 |         0 |       33145 | success |

### Scenario 19 — `exact_50` (order 20)

- **Status:** PASS; expected final `Settled`; item `Goods lot 19`; order id `20`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798779446`, dispatch=`1798781246`, count=`1798783046`, dispute=`1798784846`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x05b6a081386b3c4dee38e6f9e6a38d2db6052a1acaff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x4b6c65538118a026836bc094d0fc797c8d29668efeff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=290427, settlementFinalizationMs=111728, resolutionMs=-, totalWithPreEncryptionMs=352467.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         50 |        50 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  500000000 | 500000000 | yes           |
| billedQty            |         50 |        50 | yes           |
| billable             |         50 |        50 | yes           |
| accepted             |         50 |        50 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  500000000 | 500000000 | yes           |
| refundedOut          |          0 |         0 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  500000000 |         - | expected-only |
| buyerDelta           | -500000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 87189999999 -> 86689999999 (delta -500000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 14570000001 -> 15070000001 (delta +500000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x09f5ebd22aca4e911a89e0a48a6a5125ad4e40ee20b41feca0eef27378cc36a8`](https://testnet.bscscan.com/tx/0x09f5ebd22aca4e911a89e0a48a6a5125ad4e40ee20b41feca0eef27378cc36a8) | 151800576 | 1397061 | 1984096 |   1164000 |         0 |       33225 | success |
| finalizeFunding             | [`0xcb586dd171a7c46f7da45763c8e81763cffb29087f066f2196f7faa2235d5d97`](https://testnet.bscscan.com/tx/0xcb586dd171a7c46f7da45763c8e81763cffb29087f066f2196f7faa2235d5d97) | 151800659 |  395480 |       0 |         0 |         0 |       33205 | success |
| supplierAccept              | [`0xf6eb84527adbdc8def9e130dccc808af985150c3a1dcd594f64e5f35f9333c9a`](https://testnet.bscscan.com/tx/0xf6eb84527adbdc8def9e130dccc808af985150c3a1dcd594f64e5f35f9333c9a) | 151800735 |   67395 |       0 |         0 |         0 |       33583 | success |
| dispatch                    | [`0xf8f0a5228e7e193c0f51b3ddb97a7be51793ba3662bf5ea388da27f8e9fada59`](https://testnet.bscscan.com/tx/0xf8f0a5228e7e193c0f51b3ddb97a7be51793ba3662bf5ea388da27f8e9fada59) | 151800810 |  490974 |  219000 |    219000 |         0 |       33862 | success |
| clerkCount                  | [`0x4b9c73bc4a518031926363b95d86969d1202e99b1bd1081ee7c132453a8ded32`](https://testnet.bscscan.com/tx/0x4b9c73bc4a518031926363b95d86969d1202e99b1bd1081ee7c132453a8ded32) | 151800886 |  319774 |       0 |         0 |         0 |       34294 | success |
| driverCount                 | [`0x35c00ce01f25b5e032128b6dfae5e1d66860030332e0ad87e6a00b018928e818`](https://testnet.bscscan.com/tx/0x35c00ce01f25b5e032128b6dfae5e1d66860030332e0ad87e6a00b018928e818) | 151800962 |  319707 |       0 |         0 |         0 |        5274 | success |
| settle                      | [`0x6566d5687a443fddaac4131cc404ef752c634675b0c78ec707a67fde5bc30435`](https://testnet.bscscan.com/tx/0x6566d5687a443fddaac4131cc404ef752c634675b0c78ec707a67fde5bc30435) | 151800972 | 1570815 | 3990064 |   1727000 |         0 |       35292 | success |
| finalizeSettlementTransfers | [`0x13f6f57feb9ef3b99c4feb8cee2776752e254b2e7f0912b0bd9df779abf7e0d5`](https://testnet.bscscan.com/tx/0x13f6f57feb9ef3b99c4feb8cee2776752e254b2e7f0912b0bd9df779abf7e0d5) | 151801064 |  496096 |  117000 |    117000 |         0 |       33756 | success |
| finalizeSettlement          | [`0x71553d09f96514a08b92418fcabd320dd4db70fb733270bc73f1b0c4adcf099e`](https://testnet.bscscan.com/tx/0x71553d09f96514a08b92418fcabd320dd4db70fb733270bc73f1b0c4adcf099e) | 151801146 |  397590 |       0 |         0 |         0 |       33098 | success |

### Scenario 20 — `short_50_48` (order 21)

- **Status:** PASS; expected final `Settled`; item `Goods lot 20`; order id `21`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798779801`, dispatch=`1798781601`, count=`1798783401`, dispute=`1798785201`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x030a52bbd970c0af32eb8e3e86ed7e8bf23fe63cdfff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x9d2c81e7fefad13da0d21f8356c03dddee5f949f78ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=287683, settlementFinalizationMs=108103, resolutionMs=-, totalWithPreEncryptionMs=351516.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         50 |        50 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  500000000 | 500000000 | yes           |
| billedQty            |         50 |        50 | yes           |
| billable             |         50 |        50 | yes           |
| accepted             |         48 |        48 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  480000000 | 480000000 | yes           |
| refundedOut          |   20000000 |  20000000 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  480000000 |         - | expected-only |
| buyerDelta           | -480000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 86689999999 -> 86209999999 (delta -480000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 15070000001 -> 15550000001 (delta +480000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xd5fcd4026fefc59b584af582e9a1b0117af2457a1f621757ea6470b3913204a5`](https://testnet.bscscan.com/tx/0xd5fcd4026fefc59b584af582e9a1b0117af2457a1f621757ea6470b3913204a5) | 151801361 | 1397061 | 1984096 |   1164000 |         0 |       33232 | success |
| finalizeFunding             | [`0x1233a4547a80590ebe41a6544f77a7554e8d2da411cd70a75d1720dc57d2b8fd`](https://testnet.bscscan.com/tx/0x1233a4547a80590ebe41a6544f77a7554e8d2da411cd70a75d1720dc57d2b8fd) | 151801445 |  395456 |       0 |         0 |         0 |       33246 | success |
| supplierAccept              | [`0xedf0f970593223b6d858383c03ba2fa7581a1ae05ec3071b5c1b677b2bdab6b6`](https://testnet.bscscan.com/tx/0xedf0f970593223b6d858383c03ba2fa7581a1ae05ec3071b5c1b677b2bdab6b6) | 151801520 |   67395 |       0 |         0 |         0 |       33226 | success |
| dispatch                    | [`0x91e55d03c7b3c10d458acf375bb7ba1221cad28e31de5ebb423c355406f33330`](https://testnet.bscscan.com/tx/0x91e55d03c7b3c10d458acf375bb7ba1221cad28e31de5ebb423c355406f33330) | 151801596 |  490974 |  219000 |    219000 |         0 |       34016 | success |
| clerkCount                  | [`0xa46a34733d72d8d12044c48df8b8efed447a5bdf1f5dd232745a668ac06e1d7b`](https://testnet.bscscan.com/tx/0xa46a34733d72d8d12044c48df8b8efed447a5bdf1f5dd232745a668ac06e1d7b) | 151801671 |  319774 |       0 |         0 |         0 |        7661 | success |
| driverCount                 | [`0x83bbc50563ab7884a2a0c2089148a4e615ce686f580dfc49160312483bb6a3b0`](https://testnet.bscscan.com/tx/0x83bbc50563ab7884a2a0c2089148a4e615ce686f580dfc49160312483bb6a3b0) | 151801686 |  319743 |       0 |         0 |         0 |       33178 | success |
| settle                      | [`0x4d74a5116a5eaba87e86ac9583efa91b5d838bc1b9587617e2d0ce71309dd903`](https://testnet.bscscan.com/tx/0x4d74a5116a5eaba87e86ac9583efa91b5d838bc1b9587617e2d0ce71309dd903) | 151801761 | 1570815 | 3990064 |   1727000 |         0 |       33829 | success |
| finalizeSettlementTransfers | [`0x73ba1f9f90707bbf82b85470fd9554297b091c2336613318914130102b378a17`](https://testnet.bscscan.com/tx/0x73ba1f9f90707bbf82b85470fd9554297b091c2336613318914130102b378a17) | 151801843 |  496108 |  117000 |    117000 |         0 |       33218 | success |
| finalizeSettlement          | [`0x9d65f0881b887447f7e29213f18867bef3e3262cbd962eb449449e22225c3a40`](https://testnet.bscscan.com/tx/0x9d65f0881b887447f7e29213f18867bef3e3262cbd962eb449449e22225c3a40) | 151801924 |  397626 |       0 |         0 |         0 |       33255 | success |

### Scenario 21 — `exact_120` (order 22)

- **Status:** PASS; expected final `Settled`; item `Goods lot 21`; order id `22`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798780150`, dispatch=`1798781950`, count=`1798783750`, dispute=`1798785550`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x5a7a3a8fa0bf36197227a9885aba997116423743b8ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x1e9af03b3ac0bd665cd4167c51b78b8bfb17b24690ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=288358, settlementFinalizationMs=108086, resolutionMs=-, totalWithPreEncryptionMs=355814.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         120 |        120 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1200000000 | 1200000000 | yes           |
| billedQty            |         120 |        120 | yes           |
| billable             |         120 |        120 | yes           |
| accepted             |         120 |        120 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1200000000 | 1200000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1200000000 |          - | expected-only |
| buyerDelta           | -1200000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 86209999999 -> 85009999999 (delta -1200000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 15550000001 -> 16750000001 (delta +1200000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xe49983235798f33f645c80c202d585875615049bacf85d0da954aded3d8816a8`](https://testnet.bscscan.com/tx/0xe49983235798f33f645c80c202d585875615049bacf85d0da954aded3d8816a8) | 151802138 | 1397061 | 1984096 |   1164000 |         0 |       33240 | success |
| finalizeFunding             | [`0xab299ec705444fa571d72c97e84b4fec83116c316673fde63262eb538fd6a0ec`](https://testnet.bscscan.com/tx/0xab299ec705444fa571d72c97e84b4fec83116c316673fde63262eb538fd6a0ec) | 151802222 |  395480 |       0 |         0 |         0 |       33243 | success |
| supplierAccept              | [`0x3073ffb289a46d0772abde77ce9f04330828e8b1b0a782549856bfda9c5fb5a4`](https://testnet.bscscan.com/tx/0x3073ffb289a46d0772abde77ce9f04330828e8b1b0a782549856bfda9c5fb5a4) | 151802299 |   67395 |       0 |         0 |         0 |       33114 | success |
| dispatch                    | [`0x116de743d584e07b0e5942d86a43e2ec2a59c7048b1b05c703969c7faeaacd1f`](https://testnet.bscscan.com/tx/0x116de743d584e07b0e5942d86a43e2ec2a59c7048b1b05c703969c7faeaacd1f) | 151802375 |  490974 |  219000 |    219000 |         0 |        7632 | success |
| clerkCount                  | [`0xb6c654144ef9574f6bc68cf340238510d9e2f1b6322d6185d5083d8c4b0c81b6`](https://testnet.bscscan.com/tx/0xb6c654144ef9574f6bc68cf340238510d9e2f1b6322d6185d5083d8c4b0c81b6) | 151802390 |  319774 |       0 |         0 |         0 |       33129 | success |
| driverCount                 | [`0xa0381c9c9099108c90b3c0d6f3f42b474d4960652df294b3c20262d3285e6ddd`](https://testnet.bscscan.com/tx/0xa0381c9c9099108c90b3c0d6f3f42b474d4960652df294b3c20262d3285e6ddd) | 151802465 |  319731 |       0 |         0 |         0 |       33844 | success |
| settle                      | [`0xf786923dfb1cd8a886c58d7619587274b63e459f9eb6a9b6426bda7d9e139810`](https://testnet.bscscan.com/tx/0xf786923dfb1cd8a886c58d7619587274b63e459f9eb6a9b6426bda7d9e139810) | 151802540 | 1570815 | 3990064 |   1727000 |         0 |       33861 | success |
| finalizeSettlementTransfers | [`0xbdc1183f3bfe4e02442acc175c5a26b4ff235e22cad28800061a73dfe68abf99`](https://testnet.bscscan.com/tx/0xbdc1183f3bfe4e02442acc175c5a26b4ff235e22cad28800061a73dfe68abf99) | 151802622 |  496096 |  117000 |    117000 |         0 |       33253 | success |
| finalizeSettlement          | [`0xeebed5a3b2f03a6a0d27f40bac33a692102cccea95be8f0ac6f04ed7e0c6ea81`](https://testnet.bscscan.com/tx/0xeebed5a3b2f03a6a0d27f40bac33a692102cccea95be8f0ac6f04ed7e0c6ea81) | 151802705 |  397566 |       0 |         0 |         0 |       33131 | success |

### Scenario 22 — `short_88_88` (order 23)

- **Status:** PASS; expected final `Settled`; item `Goods lot 22`; order id `23`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798780505`, dispatch=`1798782305`, count=`1798784105`, dispute=`1798785905`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xcc9a6b608986d9aa0fc1b4e5709a06477e51b0f338ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x88db6f3e638921b99cd14dca36239f5bbbe7edd323ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=288241, settlementFinalizationMs=81888, resolutionMs=-, totalWithPreEncryptionMs=350273.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         88 |         88 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  880000000 |  880000000 | yes           |
| refundedOut          |  120000000 |  120000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  880000000 |          - | expected-only |
| buyerDelta           | -880000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 85009999999 -> 84129999999 (delta -880000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 16750000001 -> 17630000001 (delta +880000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xeb381f4393ff2e4cc8eaa3467edd4a2c5545fe90dd587a5cd2c9a7a334089620`](https://testnet.bscscan.com/tx/0xeb381f4393ff2e4cc8eaa3467edd4a2c5545fe90dd587a5cd2c9a7a334089620) | 151802927 | 1397073 | 1984096 |   1164000 |         0 |       33140 | success |
| finalizeFunding             | [`0x6e39d17224eb59d8aa60dd2afc60dfbcfbdaa0ec3a30b3067611ff685262f9c3`](https://testnet.bscscan.com/tx/0x6e39d17224eb59d8aa60dd2afc60dfbcfbdaa0ec3a30b3067611ff685262f9c3) | 151803011 |  395444 |       0 |         0 |         0 |       33122 | success |
| supplierAccept              | [`0x604f2eeec867992638689e15ce1ad05a798bf283848fdf97a9622f87f4541657`](https://testnet.bscscan.com/tx/0x604f2eeec867992638689e15ce1ad05a798bf283848fdf97a9622f87f4541657) | 151803086 |   67395 |       0 |         0 |         0 |       33165 | success |
| dispatch                    | [`0x6d582c4d01fd39943e9f54e6d460d885062bf646b70f999822bd3748fb1df2f0`](https://testnet.bscscan.com/tx/0x6d582c4d01fd39943e9f54e6d460d885062bf646b70f999822bd3748fb1df2f0) | 151803161 |  490986 |  219000 |    219000 |         0 |       33845 | success |
| clerkCount                  | [`0x3154f8d60df82c0abf1896129bb614d7ec56bbe96877f77c912aa571553c1a33`](https://testnet.bscscan.com/tx/0x3154f8d60df82c0abf1896129bb614d7ec56bbe96877f77c912aa571553c1a33) | 151803236 |  319786 |       0 |         0 |         0 |       33762 | success |
| driverCount                 | [`0xfa66ec580497b36f3ee173fadb2709176c24f843daf691aa44e3081e8cf20ce9`](https://testnet.bscscan.com/tx/0xfa66ec580497b36f3ee173fadb2709176c24f843daf691aa44e3081e8cf20ce9) | 151803311 |  319719 |       0 |         0 |         0 |       33979 | success |
| settle                      | [`0x00dff00f20783f546c1c63a045cff6785c2cdb4ce60ffe4bb58b8fcd69314f9d`](https://testnet.bscscan.com/tx/0x00dff00f20783f546c1c63a045cff6785c2cdb4ce60ffe4bb58b8fcd69314f9d) | 151803387 | 1570815 | 3990064 |   1727000 |         0 |       33795 | success |
| finalizeSettlementTransfers | [`0xbc6890b001e0cd02ad889fc6f99ccaa02ffc01ff78ff7635b3f3934c34c6c20c`](https://testnet.bscscan.com/tx/0xbc6890b001e0cd02ad889fc6f99ccaa02ffc01ff78ff7635b3f3934c34c6c20c) | 151803472 |  496080 |  117000 |    117000 |         0 |        7022 | success |
| finalizeSettlement          | [`0x4a48cd8643ca03e8b3ecdb6f7a40dff9d3d9cd66e21b5cf7bcbfe3a3c48aa056`](https://testnet.bscscan.com/tx/0x4a48cd8643ca03e8b3ecdb6f7a40dff9d3d9cd66e21b5cf7bcbfe3a3c48aa056) | 151803493 |  397602 |       0 |         0 |         0 |       33198 | success |

### Scenario 23 — `over_counts_101_101` (order 24)

- **Status:** PASS; expected final `Settled`; item `Goods lot 23`; order id `24`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798780857`, dispatch=`1798782657`, count=`1798784457`, dispute=`1798786257`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xfaf90ee49a2c067156184ebb87a52dc7e78dbdb8c9ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x771ff7831a890ba39d1a32950f3a6c52d6b1818a5aff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=313881, settlementFinalizationMs=107886, resolutionMs=-, totalWithPreEncryptionMs=378013.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         100 |        100 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 84129999999 -> 83129999999 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 17630000001 -> 18630000001 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xb6575ec8297ed0bf478227195595da9e92a73e5fbdaadb547ba8fdb8471600f4`](https://testnet.bscscan.com/tx/0xb6575ec8297ed0bf478227195595da9e92a73e5fbdaadb547ba8fdb8471600f4) | 151803706 | 1397073 | 1984096 |   1164000 |         0 |       33200 | success |
| finalizeFunding             | [`0xf9c22e14038dd64294529604c097c9af9240803c4dfb22a5cf77a78fb4b3a21e`](https://testnet.bscscan.com/tx/0xf9c22e14038dd64294529604c097c9af9240803c4dfb22a5cf77a78fb4b3a21e) | 151803789 |  395456 |       0 |         0 |         0 |       33126 | success |
| supplierAccept              | [`0x5c7f1bf5e2e1afe6afb5c00c484d41a3006e11569b9fab0a68be9c268d8d34d7`](https://testnet.bscscan.com/tx/0x5c7f1bf5e2e1afe6afb5c00c484d41a3006e11569b9fab0a68be9c268d8d34d7) | 151803865 |   67395 |       0 |         0 |         0 |       33163 | success |
| dispatch                    | [`0x2572c37acf2b40cf7beaff49fffbb492186c0763d65e3a9b96026defbfd5e516`](https://testnet.bscscan.com/tx/0x2572c37acf2b40cf7beaff49fffbb492186c0763d65e3a9b96026defbfd5e516) | 151803939 |  490974 |  219000 |    219000 |         0 |       33681 | success |
| clerkCount                  | [`0x3340433f82ecb34ecdd368df1657c0a7f2b1f534eb3daa4123379ab3da820d8a`](https://testnet.bscscan.com/tx/0x3340433f82ecb34ecdd368df1657c0a7f2b1f534eb3daa4123379ab3da820d8a) | 151804014 |  319774 |       0 |         0 |         0 |       33760 | success |
| driverCount                 | [`0x65d5dda307c0077d1f964bf41081500ce8d2c1f50d7b115379b1462d0eed0759`](https://testnet.bscscan.com/tx/0x65d5dda307c0077d1f964bf41081500ce8d2c1f50d7b115379b1462d0eed0759) | 151804090 |  319743 |       0 |         0 |         0 |       33894 | success |
| settle                      | [`0x5018396f5adcdc8c51a7e484faf2c62c13437cd6fb0e894c680892953cdb13ed`](https://testnet.bscscan.com/tx/0x5018396f5adcdc8c51a7e484faf2c62c13437cd6fb0e894c680892953cdb13ed) | 151804164 | 1570815 | 3990064 |   1727000 |         0 |       33713 | success |
| finalizeSettlementTransfers | [`0xa31573d0029b80e02853be0b4ee62e4c36bc638ae57523a24cebb142a3c8624a`](https://testnet.bscscan.com/tx/0xa31573d0029b80e02853be0b4ee62e4c36bc638ae57523a24cebb142a3c8624a) | 151804247 |  496108 |  117000 |    117000 |         0 |       33061 | success |
| finalizeSettlement          | [`0xe3fb4ddf3e103da92133c70ea1a27809c118402b842166fc7ef4e1adb7e85152`](https://testnet.bscscan.com/tx/0xe3fb4ddf3e103da92133c70ea1a27809c118402b842166fc7ef4e1adb7e85152) | 151804329 |  397626 |       0 |         0 |         0 |       33098 | success |

### Scenario 24 — `overbilled_101_counts_99` (order 25)

- **Status:** PASS; expected final `Settled`; item `Goods lot 24`; order id `25`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798781233`, dispatch=`1798783033`, count=`1798784833`, dispute=`1798786633`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xb057ccbb522dc222f4319fc6b8e07cae1990d35c18ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xe052a7754f9d9f51314177897f52eda456b2d23e72ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=235208, settlementFinalizationMs=81888, resolutionMs=-, totalWithPreEncryptionMs=295627.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        101 |        101 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         99 |         99 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  990000000 |  990000000 | yes           |
| refundedOut          |   10000000 |   10000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  990000000 |          - | expected-only |
| buyerDelta           | -990000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 83129999999 -> 82139999999 (delta -990000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 18630000001 -> 19620000001 (delta +990000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x6c45f4bbe56fbd7306f07f26095249a7162b60b21aad05bef726cae48336d9dc`](https://testnet.bscscan.com/tx/0x6c45f4bbe56fbd7306f07f26095249a7162b60b21aad05bef726cae48336d9dc) | 151804541 | 1397073 | 1984096 |   1164000 |         0 |       33267 | success |
| finalizeFunding             | [`0x41bea321bf38fe2c461c71c22e1a5ac5307af66140aa8a25251d01b1eff46718`](https://testnet.bscscan.com/tx/0x41bea321bf38fe2c461c71c22e1a5ac5307af66140aa8a25251d01b1eff46718) | 151804625 |  395492 |       0 |         0 |         0 |       33170 | success |
| supplierAccept              | [`0x2b52c188d6efcce3a0db340f0ec3566fd5653ee7792344bbf6da32cae531aad4`](https://testnet.bscscan.com/tx/0x2b52c188d6efcce3a0db340f0ec3566fd5653ee7792344bbf6da32cae531aad4) | 151804701 |   67395 |       0 |         0 |         0 |        7099 | success |
| dispatch                    | [`0x687307e1fc5afa073c7e774413bfcb471b46c87f44787c7469bd9201dc679326`](https://testnet.bscscan.com/tx/0x687307e1fc5afa073c7e774413bfcb471b46c87f44787c7469bd9201dc679326) | 151804716 |  490986 |  219000 |    219000 |         0 |       33128 | success |
| clerkCount                  | [`0x0b688396404ae2b071aaae2a46f1d90e3c5318b63f2c11eaba3f8250f9274d52`](https://testnet.bscscan.com/tx/0x0b688396404ae2b071aaae2a46f1d90e3c5318b63f2c11eaba3f8250f9274d52) | 151804792 |  319774 |       0 |         0 |         0 |        7632 | success |
| driverCount                 | [`0xec2279b3da23de4795709402c572fe4701d3585d6b4454a9e572f5bc76e9acf5`](https://testnet.bscscan.com/tx/0xec2279b3da23de4795709402c572fe4701d3585d6b4454a9e572f5bc76e9acf5) | 151804806 |  319743 |       0 |         0 |         0 |       34096 | success |
| settle                      | [`0xf350e7ff027c51b368532ef203efb542d9bdde13dbb4ee33ca4ee78d6fec4550`](https://testnet.bscscan.com/tx/0xf350e7ff027c51b368532ef203efb542d9bdde13dbb4ee33ca4ee78d6fec4550) | 151804884 | 1570815 | 3990064 |   1727000 |         0 |       33760 | success |
| finalizeSettlementTransfers | [`0x6b5b1f904d18fd822e56f00253874898a30db23e778ef4d24b0cfe20cefbd1c9`](https://testnet.bscscan.com/tx/0x6b5b1f904d18fd822e56f00253874898a30db23e778ef4d24b0cfe20cefbd1c9) | 151804966 |  496060 |  117000 |    117000 |         0 |       33205 | success |
| finalizeSettlement          | [`0x16c820b42da7c4d118fa6e7a40da1dbc8e17913e8da310ecd62eb664cedf9047`](https://testnet.bscscan.com/tx/0x16c820b42da7c4d118fa6e7a40da1dbc8e17913e8da310ecd62eb664cedf9047) | 151805049 |  397590 |       0 |         0 |         0 |        7152 | success |

### Scenario 25 — `exact_75` (order 26)

- **Status:** PASS; expected final `Settled`; item `Goods lot 25`; order id `26`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798781585`, dispatch=`1798783385`, count=`1798785185`, dispute=`1798786985`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x2b8cdec156aefb68c39ff99aa034d46793a2b449caff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x89cb57b68554b71e23ce4727897c065ee73ee721fbff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=315435, settlementFinalizationMs=108603, resolutionMs=-, totalWithPreEncryptionMs=406430.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         75 |        75 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  750000000 | 750000000 | yes           |
| billedQty            |         75 |        75 | yes           |
| billable             |         75 |        75 | yes           |
| accepted             |         75 |        75 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  750000000 | 750000000 | yes           |
| refundedOut          |          0 |         0 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  750000000 |         - | expected-only |
| buyerDelta           | -750000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 82139999999 -> 81389999999 (delta -750000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 19620000001 -> 20370000001 (delta +750000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xc1f517fe5cd0df2360bffd9db577d76cd4e83f8cba6717985dcad0322da06881`](https://testnet.bscscan.com/tx/0xc1f517fe5cd0df2360bffd9db577d76cd4e83f8cba6717985dcad0322da06881) | 151805324 | 1397061 | 1984096 |   1164000 |         0 |       33404 | success |
| finalizeFunding             | [`0x618c40bcabfa0ed3ba02fac1051f6d9cbb99cf46aef6c0be3e2f1c5605c3b382`](https://testnet.bscscan.com/tx/0x618c40bcabfa0ed3ba02fac1051f6d9cbb99cf46aef6c0be3e2f1c5605c3b382) | 151805407 |  395456 |       0 |         0 |         0 |       33172 | success |
| supplierAccept              | [`0x6146b345a66c0a9057ca0e48e5912bea3d81ae97d114a2ac230a60ed893830d4`](https://testnet.bscscan.com/tx/0x6146b345a66c0a9057ca0e48e5912bea3d81ae97d114a2ac230a60ed893830d4) | 151805483 |   67395 |       0 |         0 |         0 |       33401 | success |
| dispatch                    | [`0x90613197044ad3deb29500ba3008d088cc8c5bf3e6f3bab9464d1ca3c9a3bf86`](https://testnet.bscscan.com/tx/0x90613197044ad3deb29500ba3008d088cc8c5bf3e6f3bab9464d1ca3c9a3bf86) | 151805558 |  490986 |  219000 |    219000 |         0 |       33695 | success |
| clerkCount                  | [`0x56b79893c2d49033f6788a6f116c7925e3d56ed4d12054c79dfdc3c0f8c70d2d`](https://testnet.bscscan.com/tx/0x56b79893c2d49033f6788a6f116c7925e3d56ed4d12054c79dfdc3c0f8c70d2d) | 151805633 |  319774 |       0 |         0 |         0 |       33994 | success |
| driverCount                 | [`0x0ce0a5a074e959780b249aa4491e844af1cb9b3bc44e34803862903acbc5aa1c`](https://testnet.bscscan.com/tx/0x0ce0a5a074e959780b249aa4491e844af1cb9b3bc44e34803862903acbc5aa1c) | 151805709 |  319743 |       0 |         0 |         0 |       34095 | success |
| settle                      | [`0x908d0556ff0ce643fcd0b6fb64c41350dc458457895bad539878e1abc8e5a020`](https://testnet.bscscan.com/tx/0x908d0556ff0ce643fcd0b6fb64c41350dc458457895bad539878e1abc8e5a020) | 151805785 | 1570815 | 3990064 |   1727000 |         0 |       33795 | success |
| finalizeSettlementTransfers | [`0xd559e555ed8b40d00c75c40d6216071ccb9ccb3db1044840dfcd3f9514c1ec02`](https://testnet.bscscan.com/tx/0xd559e555ed8b40d00c75c40d6216071ccb9ccb3db1044840dfcd3f9514c1ec02) | 151805868 |  496084 |  117000 |    117000 |         0 |       33297 | success |
| finalizeSettlement          | [`0x2f0685aba0681b67b63d0c82184828c30432aa73087250168955f21079cdbf65`](https://testnet.bscscan.com/tx/0x2f0685aba0681b67b63d0c82184828c30432aa73087250168955f21079cdbf65) | 151805951 |  397590 |       0 |         0 |         0 |       33204 | success |

### Scenario 26 — `short_70_68` (order 27)

- **Status:** PASS; expected final `Settled`; item `Goods lot 26`; order id `27`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798781963`, dispatch=`1798783763`, count=`1798785563`, dispute=`1798787363`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xa60a1553eca1cd922ae9d2c811fab3316fd8c1024aff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x7397a88d7700af314c1d5f827b76c9a8a10f007150ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=288674, settlementFinalizationMs=81822, resolutionMs=-, totalWithPreEncryptionMs=349077.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         70 |        70 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  700000000 | 700000000 | yes           |
| billedQty            |         70 |        70 | yes           |
| billable             |         70 |        70 | yes           |
| accepted             |         68 |        68 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  680000000 | 680000000 | yes           |
| refundedOut          |   20000000 |  20000000 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  680000000 |         - | expected-only |
| buyerDelta           | -680000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 81389999999 -> 80709999999 (delta -680000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 20370000001 -> 21050000001 (delta +680000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x3181ca3eba3be42eb487e793ff2f7dad12320a04dc7443d3afdb433ee64453c1`](https://testnet.bscscan.com/tx/0x3181ca3eba3be42eb487e793ff2f7dad12320a04dc7443d3afdb433ee64453c1) | 151806160 | 1397073 | 1984096 |   1164000 |         0 |       33241 | success |
| finalizeFunding             | [`0xfc2f88c37a6136c0f9d5388dca88c5790b372f287fc36ef983f4cd5c0f82ebc5`](https://testnet.bscscan.com/tx/0xfc2f88c37a6136c0f9d5388dca88c5790b372f287fc36ef983f4cd5c0f82ebc5) | 151806243 |  395480 |       0 |         0 |         0 |       33253 | success |
| supplierAccept              | [`0xf044ae44b28f4dd33b3a272af4105c6a6a8e85317db2191594fb4cebf1808f01`](https://testnet.bscscan.com/tx/0xf044ae44b28f4dd33b3a272af4105c6a6a8e85317db2191594fb4cebf1808f01) | 151806319 |   67395 |       0 |         0 |         0 |       33126 | success |
| dispatch                    | [`0x464e2017fe2624c7fc5e265502ea6d465e4b6bf2cfe6085fc90622485e0fd21a`](https://testnet.bscscan.com/tx/0x464e2017fe2624c7fc5e265502ea6d465e4b6bf2cfe6085fc90622485e0fd21a) | 151806393 |  490974 |  219000 |    219000 |         0 |       33729 | success |
| clerkCount                  | [`0x6de5d63c053bc7433e4a0097db27042534e1a54a977c6773278a09fffda7ddf4`](https://testnet.bscscan.com/tx/0x6de5d63c053bc7433e4a0097db27042534e1a54a977c6773278a09fffda7ddf4) | 151806468 |  319762 |       0 |         0 |         0 |       33612 | success |
| driverCount                 | [`0xc4702331ce6177ba81c49e1bd861b79222446e155a7c36243c596b01cdb18cf1`](https://testnet.bscscan.com/tx/0xc4702331ce6177ba81c49e1bd861b79222446e155a7c36243c596b01cdb18cf1) | 151806545 |  319743 |       0 |         0 |         0 |       34812 | success |
| settle                      | [`0x4d0fe126c09aa6d390739d140db328e4f60a42be7d01d16a899ad6c04be8ea37`](https://testnet.bscscan.com/tx/0x4d0fe126c09aa6d390739d140db328e4f60a42be7d01d16a899ad6c04be8ea37) | 151806620 | 1570815 | 3990064 |   1727000 |         0 |       33713 | success |
| finalizeSettlementTransfers | [`0xed8d15d87b3fb3f1d40a318295e103432af11b31e24c786543b97901686faa70`](https://testnet.bscscan.com/tx/0xed8d15d87b3fb3f1d40a318295e103432af11b31e24c786543b97901686faa70) | 151806703 |  496084 |  117000 |    117000 |         0 |       33198 | success |
| finalizeSettlement          | [`0x45011ea4d7f4375fa5558382f78522c2b6b2120eaaeb19f9407ebda4391701f6`](https://testnet.bscscan.com/tx/0x45011ea4d7f4375fa5558382f78522c2b6b2120eaaeb19f9407ebda4391701f6) | 151806785 |  397614 |       0 |         0 |         0 |        7018 | success |

### Scenario 27 — `over_counts_200_200` (order 28)

- **Status:** PASS; expected final `Settled`; item `Goods lot 27`; order id `28`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798782312`, dispatch=`1798784112`, count=`1798785912`, dispute=`1798787712`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xaf0813eb0421361e2ad17d18e81c83bca59672cc3bff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x47d0e128614ed7a3d2eaa795d6027db3320d648ef9ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=289133, settlementFinalizationMs=109054, resolutionMs=-, totalWithPreEncryptionMs=356736.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         200 |        200 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  2000000000 | 2000000000 | yes           |
| billedQty            |         200 |        200 | yes           |
| billable             |         200 |        200 | yes           |
| accepted             |         200 |        200 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  2000000000 | 2000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  2000000000 |          - | expected-only |
| buyerDelta           | -2000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 80709999999 -> 78709999999 (delta -2000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 21050000001 -> 23050000001 (delta +2000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x5cf37aac0f61ef4771ad1e4852443b5a2575fc4199077b4c136350c85b65104a`](https://testnet.bscscan.com/tx/0x5cf37aac0f61ef4771ad1e4852443b5a2575fc4199077b4c136350c85b65104a) | 151806934 | 1397073 | 1984096 |   1164000 |         0 |       33231 | success |
| finalizeFunding             | [`0xe4c7e7001ec3c494d24f32a3803dfe019418e9ba680f7c8be6f8185ee431ef48`](https://testnet.bscscan.com/tx/0xe4c7e7001ec3c494d24f32a3803dfe019418e9ba680f7c8be6f8185ee431ef48) | 151807017 |  395492 |       0 |         0 |         0 |       33182 | success |
| supplierAccept              | [`0x050f2796a38ec99855f2101bf42250a66118301494fc952a8e7467f9bd079bfb`](https://testnet.bscscan.com/tx/0x050f2796a38ec99855f2101bf42250a66118301494fc952a8e7467f9bd079bfb) | 151807094 |   67395 |       0 |         0 |         0 |        7030 | success |
| dispatch                    | [`0xa07fda5532da77685d3ab099efc982206f72109a075427f4e27aa69e11e091b7`](https://testnet.bscscan.com/tx/0xa07fda5532da77685d3ab099efc982206f72109a075427f4e27aa69e11e091b7) | 151807108 |  490974 |  219000 |    219000 |         0 |       33180 | success |
| clerkCount                  | [`0xc87407f72071d536f0e08557c33cf68b8f29ae2e6d003a0a44e28758dfd92253`](https://testnet.bscscan.com/tx/0xc87407f72071d536f0e08557c33cf68b8f29ae2e6d003a0a44e28758dfd92253) | 151807184 |  319762 |       0 |         0 |         0 |       33828 | success |
| driverCount                 | [`0x5f4a686b053ec0717e22e3d82c93e805dbaefed7745cb24d8c62834aa10d55ff`](https://testnet.bscscan.com/tx/0x5f4a686b053ec0717e22e3d82c93e805dbaefed7745cb24d8c62834aa10d55ff) | 151807260 |  319743 |       0 |         0 |         0 |       34528 | success |
| settle                      | [`0xbeaac0755827dae2a13de130d8eea032af7655b20530413aab162e667bace060`](https://testnet.bscscan.com/tx/0xbeaac0755827dae2a13de130d8eea032af7655b20530413aab162e667bace060) | 151807335 | 1570815 | 3990064 |   1727000 |         0 |       33650 | success |
| finalizeSettlementTransfers | [`0x1c9763bcdfe8131795cef01a462ac30c70d9e73228e3f94a3f4283ab2d82d954`](https://testnet.bscscan.com/tx/0x1c9763bcdfe8131795cef01a462ac30c70d9e73228e3f94a3f4283ab2d82d954) | 151807420 |  496096 |  117000 |    117000 |         0 |       33116 | success |
| finalizeSettlement          | [`0xb65203f088982a91455a9334cdbdbcfeea25ca8a2f2614181be4adc8df69b041`](https://testnet.bscscan.com/tx/0xb65203f088982a91455a9334cdbdbcfeea25ca8a2f2614181be4adc8df69b041) | 151807502 |  397590 |       0 |         0 |         0 |       33339 | success |

### Scenario 28 — `overbilled_130_counts_100` (order 29)

- **Status:** PASS; expected final `Settled`; item `Goods lot 28`; order id `29`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798782670`, dispatch=`1798784470`, count=`1798786270`, dispute=`1798788070`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x833807db6b0cfa19e8de8043296013abf0c3e9523fff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0xa8699a8b459943d2e807ecc67228d81895934f71ddff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=287951, settlementFinalizationMs=107703, resolutionMs=-, totalWithPreEncryptionMs=349577.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         130 |        130 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 78709999999 -> 77709999999 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 23050000001 -> 24050000001 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x68866dbf6a144bcadecddf57533688c40340480d2b282a3436c588531ff13af6`](https://testnet.bscscan.com/tx/0x68866dbf6a144bcadecddf57533688c40340480d2b282a3436c588531ff13af6) | 151807728 | 1397049 | 1984096 |   1164000 |         0 |       33299 | success |
| finalizeFunding             | [`0x5a0b955f8ed90f012c7c7a6e98b7dbbbf2140817a6104be563e2c48ec561f8ab`](https://testnet.bscscan.com/tx/0x5a0b955f8ed90f012c7c7a6e98b7dbbbf2140817a6104be563e2c48ec561f8ab) | 151807812 |  395480 |       0 |         0 |         0 |       33244 | success |
| supplierAccept              | [`0x7e32daac8b5db92a448b7ac6bf092b8fd33c2196e954470b3bb6dabbb2b99465`](https://testnet.bscscan.com/tx/0x7e32daac8b5db92a448b7ac6bf092b8fd33c2196e954470b3bb6dabbb2b99465) | 151807888 |   67395 |       0 |         0 |         0 |        7016 | success |
| dispatch                    | [`0x83a0240d2f58fb5d62f167e6e37540f4dca0cdbb341eec78b2c5f89d41161f30`](https://testnet.bscscan.com/tx/0x83a0240d2f58fb5d62f167e6e37540f4dca0cdbb341eec78b2c5f89d41161f30) | 151807903 |  490986 |  219000 |    219000 |         0 |       33145 | success |
| clerkCount                  | [`0x2c748280deb1225c677158bc4b0f04ecfae11104a5d868d57f79ccd35e4212e3`](https://testnet.bscscan.com/tx/0x2c748280deb1225c677158bc4b0f04ecfae11104a5d868d57f79ccd35e4212e3) | 151807980 |  319774 |       0 |         0 |         0 |       34699 | success |
| driverCount                 | [`0x8358a830b339cb5787c3ce0be5dbfb330c54554ea3112ed75e844917884e4005`](https://testnet.bscscan.com/tx/0x8358a830b339cb5787c3ce0be5dbfb330c54554ea3112ed75e844917884e4005) | 151808055 |  319731 |       0 |         0 |         0 |       33775 | success |
| settle                      | [`0xeaedccf3c827cd30370136722d85574c81bb1663997a66c61dd59eb9d629eaa8`](https://testnet.bscscan.com/tx/0xeaedccf3c827cd30370136722d85574c81bb1663997a66c61dd59eb9d629eaa8) | 151808130 | 1570815 | 3990064 |   1727000 |         0 |       33695 | success |
| finalizeSettlementTransfers | [`0x141829227e5ab83cd09e57f8824298012561eb4d50486e628c47aef84ee8e5fd`](https://testnet.bscscan.com/tx/0x141829227e5ab83cd09e57f8824298012561eb4d50486e628c47aef84ee8e5fd) | 151808212 |  496108 |  117000 |    117000 |         0 |       33193 | success |
| finalizeSettlement          | [`0x22fbc9ea821826ec1d13b7c6a430a708e4945a0abb8a1b2bd600cbeb7d4520c5`](https://testnet.bscscan.com/tx/0x22fbc9ea821826ec1d13b7c6a430a708e4945a0abb8a1b2bd600cbeb7d4520c5) | 151808294 |  397626 |       0 |         0 |         0 |       33184 | success |

### Scenario 29 — `exact_10` (order 30)

- **Status:** PASS; expected final `Settled`; item `Goods lot 29`; order id `30`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798783019`, dispatch=`1798784819`, count=`1798786619`, dispute=`1798788419`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x82eac480df63916af25dff41388c8c098fe6d5abe8ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x4f5b228bf05b0e8bec4a160e261ef8cb056452a37cff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=286933, settlementFinalizationMs=107824, resolutionMs=-, totalWithPreEncryptionMs=349976.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         10 |        10 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  100000000 | 100000000 | yes           |
| billedQty            |         10 |        10 | yes           |
| billable             |         10 |        10 | yes           |
| accepted             |         10 |        10 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  100000000 | 100000000 | yes           |
| refundedOut          |          0 |         0 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  100000000 |         - | expected-only |
| buyerDelta           | -100000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 77709999999 -> 77609999999 (delta -100000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 24050000001 -> 24150000001 (delta +100000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x0db522c2248fe0c2771ad26a962049377f6b17f9bcd1b857eeaec81696a0a927`](https://testnet.bscscan.com/tx/0x0db522c2248fe0c2771ad26a962049377f6b17f9bcd1b857eeaec81696a0a927) | 151808502 | 1397073 | 1984096 |   1164000 |         0 |       33227 | success |
| finalizeFunding             | [`0xe89ebe74c021cf57a60809c53e6517f5b227d599a67a9f4ef1d16b2f9b10c494`](https://testnet.bscscan.com/tx/0xe89ebe74c021cf57a60809c53e6517f5b227d599a67a9f4ef1d16b2f9b10c494) | 151808585 |  395480 |       0 |         0 |         0 |       33225 | success |
| supplierAccept              | [`0x304e11b1ccda1b6e6312fde4978e241d0f0536443feebaf76886b85a137a874d`](https://testnet.bscscan.com/tx/0x304e11b1ccda1b6e6312fde4978e241d0f0536443feebaf76886b85a137a874d) | 151808661 |   67395 |       0 |         0 |         0 |       33169 | success |
| dispatch                    | [`0x7dd2eb25c8989682d575a53d5b25b014c96913f3d6d8cfa3388c77c21f32373b`](https://testnet.bscscan.com/tx/0x7dd2eb25c8989682d575a53d5b25b014c96913f3d6d8cfa3388c77c21f32373b) | 151808736 |  490986 |  219000 |    219000 |         0 |        7582 | success |
| clerkCount                  | [`0xfaa962e73ef1431076f93945eda24884242c23d00c7b665aefd688eb52f5e7ef`](https://testnet.bscscan.com/tx/0xfaa962e73ef1431076f93945eda24884242c23d00c7b665aefd688eb52f5e7ef) | 151808751 |  319762 |       0 |         0 |         0 |       33113 | success |
| driverCount                 | [`0x68d0d84fdb6bf2d2c9b20eaeec4275c027df477734f85f52edcb51b589f044a2`](https://testnet.bscscan.com/tx/0x68d0d84fdb6bf2d2c9b20eaeec4275c027df477734f85f52edcb51b589f044a2) | 151808826 |  319707 |       0 |         0 |         0 |       33695 | success |
| settle                      | [`0x03a523434d1fb34d791fa05ed5d3dba56642f56ea5ae00d01df2771822701f96`](https://testnet.bscscan.com/tx/0x03a523434d1fb34d791fa05ed5d3dba56642f56ea5ae00d01df2771822701f96) | 151808901 | 1570815 | 3990064 |   1727000 |         0 |       33795 | success |
| finalizeSettlementTransfers | [`0x11115808bcbc8941d0d053bc86d6379f2b77ad59b60a251cc068bfef74623226`](https://testnet.bscscan.com/tx/0x11115808bcbc8941d0d053bc86d6379f2b77ad59b60a251cc068bfef74623226) | 151808983 |  496084 |  117000 |    117000 |         0 |       33145 | success |
| finalizeSettlement          | [`0x0dea9322ccdbe0eb942fac749ce57e3017bd681f6d5884724fb92b1e93d435e4`](https://testnet.bscscan.com/tx/0x0dea9322ccdbe0eb942fac749ce57e3017bd681f6d5884724fb92b1e93d435e4) | 151809064 |  397602 |       0 |         0 |         0 |       33222 | success |

### Scenario 30 — `short_10_9` (order 31)

- **Status:** PASS; expected final `Settled`; item `Goods lot 30`; order id `31`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798783368`, dispatch=`1798785168`, count=`1798786968`, dispute=`1798788768`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xa8c81032b766351d5b14a622116fe85da442f517afff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x7cf9e472b35277c45074ed64719c9e0cf2b1e57fe6ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=288251, settlementFinalizationMs=82339, resolutionMs=-, totalWithPreEncryptionMs=349768.

| Field                |  Expected | Decrypted | Match         |
| -------------------- | --------: | --------: | ------------- |
| orderedQty           |        10 |        10 | yes           |
| unitPrice            |  10000000 |  10000000 | yes           |
| escrowAmount         | 100000000 | 100000000 | yes           |
| billedQty            |        10 |        10 | yes           |
| billable             |        10 |        10 | yes           |
| accepted             |         9 |         9 | yes           |
| heldQty              |         0 |         0 | yes           |
| heldAmount           |         0 |         0 | yes           |
| paidOut              |  90000000 |  90000000 | yes           |
| refundedOut          |  10000000 |  10000000 | yes           |
| awardedQty           |         0 |         0 | yes           |
| resolutionToSupplier |         0 |         0 | yes           |
| resolutionToBuyer    |         0 |         0 | yes           |
| supplierDelta        |  90000000 |         - | expected-only |
| buyerDelta           | -90000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 77609999999 -> 77519999999 (delta -90000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 24150000001 -> 24240000001 (delta +90000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x11db472f5e588feca879d5d3fa1abbb7f420fe05f65cdf9854eddd7fd7c4509a`](https://testnet.bscscan.com/tx/0x11db472f5e588feca879d5d3fa1abbb7f420fe05f65cdf9854eddd7fd7c4509a) | 151809281 | 1397061 | 1984096 |   1164000 |         0 |       33117 | success |
| finalizeFunding             | [`0x976e0833647e6e0b57d9582a802434341a6f17207faa5760be33712bb34035f0`](https://testnet.bscscan.com/tx/0x976e0833647e6e0b57d9582a802434341a6f17207faa5760be33712bb34035f0) | 151809364 |  395504 |       0 |         0 |         0 |       33128 | success |
| supplierAccept              | [`0x6e6155f07fa3c060b22c982e78638a1506e6cbfd4a5b5e90e819657e9be28ff1`](https://testnet.bscscan.com/tx/0x6e6155f07fa3c060b22c982e78638a1506e6cbfd4a5b5e90e819657e9be28ff1) | 151809440 |   67395 |       0 |         0 |         0 |       33167 | success |
| dispatch                    | [`0xa8d3fcc8944f9be002cba087179219719f1bb1d256ab3fa0ae194f91eadfa54e`](https://testnet.bscscan.com/tx/0xa8d3fcc8944f9be002cba087179219719f1bb1d256ab3fa0ae194f91eadfa54e) | 151809514 |  490974 |  219000 |    219000 |         0 |       33795 | success |
| clerkCount                  | [`0xef250ad79f6015b144b6fde399a1805f54a6ab027566f84753198d9a2cd884eb`](https://testnet.bscscan.com/tx/0xef250ad79f6015b144b6fde399a1805f54a6ab027566f84753198d9a2cd884eb) | 151809589 |  319774 |       0 |         0 |         0 |       33828 | success |
| driverCount                 | [`0x03d59313889422db0e4e3a867b57a714f1194d1c65c0011dc94aa8fb9e9fffbc`](https://testnet.bscscan.com/tx/0x03d59313889422db0e4e3a867b57a714f1194d1c65c0011dc94aa8fb9e9fffbc) | 151809664 |  319743 |       0 |         0 |         0 |       33679 | success |
| settle                      | [`0x1c4caa766aac9bc0a6320b6e01523147f7817c6eb2eaee022a84af5574b935d1`](https://testnet.bscscan.com/tx/0x1c4caa766aac9bc0a6320b6e01523147f7817c6eb2eaee022a84af5574b935d1) | 151809739 | 1570815 | 3990064 |   1727000 |         0 |       33812 | success |
| finalizeSettlementTransfers | [`0xd6dc87b731d72c398c606e42fdeb87a394de4c771e6598bac20f0a2b263a9320`](https://testnet.bscscan.com/tx/0xd6dc87b731d72c398c606e42fdeb87a394de4c771e6598bac20f0a2b263a9320) | 151809822 |  496084 |  117000 |    117000 |         0 |       33276 | success |
| finalizeSettlement          | [`0xff7ef60642d6bbf21da03272decd659d202be67deeb1c365a285cb30f1766f8f`](https://testnet.bscscan.com/tx/0xff7ef60642d6bbf21da03272decd659d202be67deeb1c365a285cb30f1766f8f) | 151809912 |  397614 |       0 |         0 |         0 |        7018 | success |

### Scenario 31 — `exact_100_rice` (order 32)

- **Status:** PASS; expected final `Settled`; item `Rice bags`; order id `32`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798783719`, dispatch=`1798785519`, count=`1798787319`, dispute=`1798789119`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x58b9c40a447076180384afa476f1555b39b3967548ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x9131d02a80e6c44a21f967ec77bdc85aa4a59c2f7fff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=287521, settlementFinalizationMs=81573, resolutionMs=-, totalWithPreEncryptionMs=349894.

| Field                |    Expected |  Decrypted | Match         |
| -------------------- | ----------: | ---------: | ------------- |
| orderedQty           |         100 |        100 | yes           |
| unitPrice            |    10000000 |   10000000 | yes           |
| escrowAmount         |  1000000000 | 1000000000 | yes           |
| billedQty            |         100 |        100 | yes           |
| billable             |         100 |        100 | yes           |
| accepted             |         100 |        100 | yes           |
| heldQty              |           0 |          0 | yes           |
| heldAmount           |           0 |          0 | yes           |
| paidOut              |  1000000000 | 1000000000 | yes           |
| refundedOut          |           0 |          0 | yes           |
| awardedQty           |           0 |          0 | yes           |
| resolutionToSupplier |           0 |          0 | yes           |
| resolutionToBuyer    |           0 |          0 | yes           |
| supplierDelta        |  1000000000 |          - | expected-only |
| buyerDelta           | -1000000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 77519999999 -> 76519999999 (delta -1000000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 24240000001 -> 25240000001 (delta +1000000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x23089421cb4ebd3628f8864d58f74f4459de70f7c5b5cf488ca9764f6dc21fa8`](https://testnet.bscscan.com/tx/0x23089421cb4ebd3628f8864d58f74f4459de70f7c5b5cf488ca9764f6dc21fa8) | 151810058 | 1397037 | 1984096 |   1164000 |         0 |       33136 | success |
| finalizeFunding             | [`0x0ef6df6f09e13f25959d2ee1d39f97622d5a0da7b56c974fa9f70bd0c9748af1`](https://testnet.bscscan.com/tx/0x0ef6df6f09e13f25959d2ee1d39f97622d5a0da7b56c974fa9f70bd0c9748af1) | 151810141 |  395480 |       0 |         0 |         0 |       33135 | success |
| supplierAccept              | [`0x24c9e6d23d28a5e441b2c0d6932fb844b97497e1d907aef083dd019f8e4b38c1`](https://testnet.bscscan.com/tx/0x24c9e6d23d28a5e441b2c0d6932fb844b97497e1d907aef083dd019f8e4b38c1) | 151810217 |   67395 |       0 |         0 |         0 |       33167 | success |
| dispatch                    | [`0x4d2dcb1f656402d34f779cac970e35813db5768737209348a823c076cb263f43`](https://testnet.bscscan.com/tx/0x4d2dcb1f656402d34f779cac970e35813db5768737209348a823c076cb263f43) | 151810292 |  490986 |  219000 |    219000 |         0 |       33709 | success |
| clerkCount                  | [`0x729b4d8f014490e70c3c4202e4ca579c5ff451fb8686626edd56bca24970fdb3`](https://testnet.bscscan.com/tx/0x729b4d8f014490e70c3c4202e4ca579c5ff451fb8686626edd56bca24970fdb3) | 151810367 |  319786 |       0 |         0 |         0 |       33730 | success |
| driverCount                 | [`0x36dad0fd1c8464fa84c9ec234824ed2a211c00c64f15ebfab8f47ca82d13d0c3`](https://testnet.bscscan.com/tx/0x36dad0fd1c8464fa84c9ec234824ed2a211c00c64f15ebfab8f47ca82d13d0c3) | 151810440 |  319743 |       0 |         0 |         0 |       33829 | success |
| settle                      | [`0x1143dfa28ee9b2c2bc4faa88ea61a4d96ea1c448921087fe31e8eff4b5194eea`](https://testnet.bscscan.com/tx/0x1143dfa28ee9b2c2bc4faa88ea61a4d96ea1c448921087fe31e8eff4b5194eea) | 151810513 | 1570815 | 3990064 |   1727000 |         0 |       33846 | success |
| finalizeSettlementTransfers | [`0x376dbbc4493a3337ed95e3dc62f9aa3114e1b630fd6be3a35a79bc8f2abdc79e`](https://testnet.bscscan.com/tx/0x376dbbc4493a3337ed95e3dc62f9aa3114e1b630fd6be3a35a79bc8f2abdc79e) | 151810597 |  496084 |  117000 |    117000 |         0 |        6982 | success |
| finalizeSettlement          | [`0x20ec1f4a4668dbc4a7933fb006708c5e1f84fdebe54ec27aa8b5af511c3f59be`](https://testnet.bscscan.com/tx/0x20ec1f4a4668dbc4a7933fb006708c5e1f84fdebe54ec27aa8b5af511c3f59be) | 151810619 |  397590 |       0 |         0 |         0 |       33257 | success |

### Scenario 32 — `short_100_92` (order 33)

- **Status:** PASS; expected final `Settled`; item `Bagged cement`; order id `33`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798784069`, dispatch=`1798785869`, count=`1798787669`, dispute=`1798789469`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xb9184ef201acc2380a4c05422cb81078b7641d98b9ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x509cdbd614536cc7b94090094c88da841a69d54764ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=287990, settlementFinalizationMs=108586, resolutionMs=-, totalWithPreEncryptionMs=349503.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        100 |        100 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         92 |         92 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  920000000 |  920000000 | yes           |
| refundedOut          |   80000000 |   80000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  920000000 |          - | expected-only |
| buyerDelta           | -920000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 76519999999 -> 75599999999 (delta -920000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 25240000001 -> 26160000001 (delta +920000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xe90bacf59008118a3ae7c53e5efdbd7977c16e9a156ec7dab09e81096232fa69`](https://testnet.bscscan.com/tx/0xe90bacf59008118a3ae7c53e5efdbd7977c16e9a156ec7dab09e81096232fa69) | 151810829 | 1397061 | 1984096 |   1164000 |         0 |       33272 | success |
| finalizeFunding             | [`0x4bb1e6cfe78fdb74ad69db2bb7f37150488a082cbcdb8ad1c244c6c7617e0379`](https://testnet.bscscan.com/tx/0x4bb1e6cfe78fdb74ad69db2bb7f37150488a082cbcdb8ad1c244c6c7617e0379) | 151810912 |  395456 |       0 |         0 |         0 |       33070 | success |
| supplierAccept              | [`0x6a02dd1269cc6d51f5bd1328f7a8c7aa271086ff1aea18e6eb55d832ba24f01d`](https://testnet.bscscan.com/tx/0x6a02dd1269cc6d51f5bd1328f7a8c7aa271086ff1aea18e6eb55d832ba24f01d) | 151810987 |   67395 |       0 |         0 |         0 |       33176 | success |
| dispatch                    | [`0x063856346d1af9dd9248651f3b0f46077c8e6565dbe5d3e5947826b0143d4e6b`](https://testnet.bscscan.com/tx/0x063856346d1af9dd9248651f3b0f46077c8e6565dbe5d3e5947826b0143d4e6b) | 151811064 |  490950 |  219000 |    219000 |         0 |        7699 | success |
| clerkCount                  | [`0x20760db5615d333cb268316f278f801990ba3a2953fa2e5fc6db2be961edd34c`](https://testnet.bscscan.com/tx/0x20760db5615d333cb268316f278f801990ba3a2953fa2e5fc6db2be961edd34c) | 151811078 |  319786 |       0 |         0 |         0 |       33129 | success |
| driverCount                 | [`0x724be5c2dfb6cd771d91f7b25468de2fc56a8661ad6d638eeed7ec39a633f0b1`](https://testnet.bscscan.com/tx/0x724be5c2dfb6cd771d91f7b25468de2fc56a8661ad6d638eeed7ec39a633f0b1) | 151811153 |  319743 |       0 |         0 |         0 |       33928 | success |
| settle                      | [`0x300d0111600188d6f30aa2d99f84a6d51f63d0d06704484428765b7283a17034`](https://testnet.bscscan.com/tx/0x300d0111600188d6f30aa2d99f84a6d51f63d0d06704484428765b7283a17034) | 151811228 | 1570815 | 3990064 |   1727000 |         0 |       33829 | success |
| finalizeSettlementTransfers | [`0x2621ec5cdc02d503355de8bd2cb1944709a707597bdf61d6e7754ec80053d155`](https://testnet.bscscan.com/tx/0x2621ec5cdc02d503355de8bd2cb1944709a707597bdf61d6e7754ec80053d155) | 151811312 |  496084 |  117000 |    117000 |         0 |       33255 | success |
| finalizeSettlement          | [`0x8e8575f55d8173fd6beb155a92f65a5f600862dd9fb03f9d76ac711471b7b343`](https://testnet.bscscan.com/tx/0x8e8575f55d8173fd6beb155a92f65a5f600862dd9fb03f9d76ac711471b7b343) | 151811394 |  397626 |       0 |         0 |         0 |       33209 | success |

### Scenario 33 — `overbilled_120_counts_95` (order 34)

- **Status:** PASS; expected final `Settled`; item `Goods lot 33`; order id `34`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798784420`, dispatch=`1798786220`, count=`1798788020`, dispute=`1798789820`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x9a3d21cac63ab9d1a2c695afb57981b8a6b238a94fff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x5b25234117451c7202ea48830ad88a4ac5107830acff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=1588017, settlementFinalizationMs=107825, resolutionMs=-, totalWithPreEncryptionMs=1588017; resumed=2; method=`chain-block-timestamps-approx-after-resume`; Resumed after a prior RPC failure; flow/settlement/resolution durations are approximated from mined block timestamps and include the outage gap. totalWithPreEncryptionMs is set to the same full-window approximation..

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        120 |        120 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         95 |         95 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  950000000 |  950000000 | yes           |
| refundedOut          |   50000000 |   50000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  950000000 |          - | expected-only |
| buyerDelta           | -950000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 75599999999 -> 74649999999 (delta -950000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 26160000001 -> 27110000001 (delta +950000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xa3430b344322efb78d66ae27612168d72e47d617b397f39971887047a2bd11ba`](https://testnet.bscscan.com/tx/0xa3430b344322efb78d66ae27612168d72e47d617b397f39971887047a2bd11ba) | 151811609 | 1397061 | 1984096 |   1164000 |         0 |        7017 | success |
| finalizeFunding             | [`0x400dd9dbf7ad61fd40da1995d799e685478c227396f1c24901a4e046ae760f9d`](https://testnet.bscscan.com/tx/0x400dd9dbf7ad61fd40da1995d799e685478c227396f1c24901a4e046ae760f9d) | 151811640 |  395480 |       0 |         0 |         0 |        7569 | success |
| supplierAccept              | [`0x8d7125cdcd75f03574b1ef68da9dfe1a2e8b052678417bb97831193a30d271ca`](https://testnet.bscscan.com/tx/0x8d7125cdcd75f03574b1ef68da9dfe1a2e8b052678417bb97831193a30d271ca) | 151811654 |   67395 |       0 |         0 |         0 |       33228 | success |
| dispatch                    | [`0xf08555842103f0937cb74806977dc739cbf458c1efb9339359e4b5d3de66329d`](https://testnet.bscscan.com/tx/0xf08555842103f0937cb74806977dc739cbf458c1efb9339359e4b5d3de66329d) | 151811729 |  490986 |  219000 |    219000 |         0 |       33828 | success |
| clerkCount                  | [`0x0031cfab79356a1bb14c6991de40aeef59c8c9a1b8630b29b4a3749ab41acbbe`](https://testnet.bscscan.com/tx/0x0031cfab79356a1bb14c6991de40aeef59c8c9a1b8630b29b4a3749ab41acbbe) | 151814797 |  319762 |       0 |         0 |         0 |       33956 | success |
| driverCount                 | [`0x0e20cdef35e9141e4425acfd19060e8329885053ee70fdba5a6c976a01e2c04a`](https://testnet.bscscan.com/tx/0x0e20cdef35e9141e4425acfd19060e8329885053ee70fdba5a6c976a01e2c04a) | 151814872 |  319743 |       0 |         0 |         0 |       33980 | success |
| settle                      | [`0x459d0025a6c2699f0b9a3cd734945eca857a509add8a3b4e05c8044dde355740`](https://testnet.bscscan.com/tx/0x459d0025a6c2699f0b9a3cd734945eca857a509add8a3b4e05c8044dde355740) | 151814947 | 1570815 | 3990064 |   1727000 |         0 |       33825 | success |
| finalizeSettlementTransfers | [`0xde8e3f87e1c085b6ed2a2c4d78ddf5f7a07d88912520b25218833329bcbdd50c`](https://testnet.bscscan.com/tx/0xde8e3f87e1c085b6ed2a2c4d78ddf5f7a07d88912520b25218833329bcbdd50c) | 151815030 |  496108 |  117000 |    117000 |         0 |       33298 | success |
| finalizeSettlement          | [`0x4dc9a4038e4ce155dc4c7765e8f991a83804290e13271b7a27bd882361d741fe`](https://testnet.bscscan.com/tx/0x4dc9a4038e4ce155dc4c7765e8f991a83804290e13271b7a27bd882361d741fe) | 151815112 |  397602 |       0 |         0 |         0 |       33204 | success |

### Scenario 34 — `overbilled_110_counts_92` (order 35)

- **Status:** PASS; expected final `Settled`; item `Goods lot 34`; order id `35`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798786107`, dispatch=`1798787907`, count=`1798789707`, dispute=`1798791507`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x14ad95154cc8ac6c349de8f0d43034be167bab8360ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x0dba7be41a1c3a101fe1d87cf8f83c72cd55b10c19ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=260221, settlementFinalizationMs=107321, resolutionMs=-, totalWithPreEncryptionMs=328192.

| Field                |   Expected |  Decrypted | Match         |
| -------------------- | ---------: | ---------: | ------------- |
| orderedQty           |        100 |        100 | yes           |
| unitPrice            |   10000000 |   10000000 | yes           |
| escrowAmount         | 1000000000 | 1000000000 | yes           |
| billedQty            |        110 |        110 | yes           |
| billable             |        100 |        100 | yes           |
| accepted             |         92 |         92 | yes           |
| heldQty              |          0 |          0 | yes           |
| heldAmount           |          0 |          0 | yes           |
| paidOut              |  920000000 |  920000000 | yes           |
| refundedOut          |   80000000 |   80000000 | yes           |
| awardedQty           |          0 |          0 | yes           |
| resolutionToSupplier |          0 |          0 | yes           |
| resolutionToBuyer    |          0 |          0 | yes           |
| supplierDelta        |  920000000 |          - | expected-only |
| buyerDelta           | -920000000 |          - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 74649999999 -> 73729999999 (delta -920000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 27110000001 -> 28030000001 (delta +920000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x2a78acf910ae5b30a246120575921a480287c912526c42e8a073e61484ad14dc`](https://testnet.bscscan.com/tx/0x2a78acf910ae5b30a246120575921a480287c912526c42e8a073e61484ad14dc) | 151815345 | 1397061 | 1984096 |   1164000 |         0 |       33131 | success |
| finalizeFunding             | [`0x7b072f647f5bfdc8117ef8ebc61ac9c3a213bbe0f589d461531ea632080c6468`](https://testnet.bscscan.com/tx/0x7b072f647f5bfdc8117ef8ebc61ac9c3a213bbe0f589d461531ea632080c6468) | 151815427 |  395492 |       0 |         0 |         0 |       33141 | success |
| supplierAccept              | [`0x841b85eaf319a1f60d8981c5bc9bc3eee60b33ed07d190811924cb6bb7a20194`](https://testnet.bscscan.com/tx/0x841b85eaf319a1f60d8981c5bc9bc3eee60b33ed07d190811924cb6bb7a20194) | 151815503 |   67395 |       0 |         0 |         0 |       33411 | success |
| dispatch                    | [`0x6a1cc2b2e45ca3df0e9c766ef749d69fe9d9bde55ab1c604ad9615f6bdd36a3e`](https://testnet.bscscan.com/tx/0x6a1cc2b2e45ca3df0e9c766ef749d69fe9d9bde55ab1c604ad9615f6bdd36a3e) | 151815577 |  490986 |  219000 |    219000 |         0 |       33728 | success |
| clerkCount                  | [`0xfcd959e46b42e7e3e684fd5b9726cfdb3977f1fcd802213ef0606951cb09a7ff`](https://testnet.bscscan.com/tx/0xfcd959e46b42e7e3e684fd5b9726cfdb3977f1fcd802213ef0606951cb09a7ff) | 151815652 |  319786 |       0 |         0 |         0 |        7515 | success |
| driverCount                 | [`0x337d0ee95862d0645342c04fede21d9b5948cc0a3fae9cba82a180c35885ad61`](https://testnet.bscscan.com/tx/0x337d0ee95862d0645342c04fede21d9b5948cc0a3fae9cba82a180c35885ad61) | 151815672 |  319719 |       0 |         0 |         0 |        6982 | success |
| settle                      | [`0xdb82e536c7c1022ca4bf7654b31e9e2a860680b40d55af81c8bf3682b33d8aab`](https://testnet.bscscan.com/tx/0xdb82e536c7c1022ca4bf7654b31e9e2a860680b40d55af81c8bf3682b33d8aab) | 151815682 | 1570815 | 3990064 |   1727000 |         0 |       33178 | success |
| finalizeSettlementTransfers | [`0xf3a2da6bcd94a723eb04a63ab14e90e4fb4c5265f62016d466cb46d9b2274744`](https://testnet.bscscan.com/tx/0xf3a2da6bcd94a723eb04a63ab14e90e4fb4c5265f62016d466cb46d9b2274744) | 151815764 |  496060 |  117000 |    117000 |         0 |       33310 | success |
| finalizeSettlement          | [`0x3cf6f023b2ee76a978e25cb1a0b21cc416a394903c9bb0cb129c577ce1d1d318`](https://testnet.bscscan.com/tx/0x3cf6f023b2ee76a978e25cb1a0b21cc416a394903c9bb0cb129c577ce1d1d318) | 151815845 |  397614 |       0 |         0 |         0 |       33157 | success |

### Scenario 35 — `exact_60` (order 36)

- **Status:** PASS; expected final `Settled`; item `Goods lot 35`; order id `36`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798786426`, dispatch=`1798788226`, count=`1798790026`, dispute=`1798791826`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x84557264ee9d63cc82345e50ebc77174ceabb594ffff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x17c118907bd9e1e1bb23a4ed4fd85586d98061598bff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=315354, settlementFinalizationMs=109720, resolutionMs=-, totalWithPreEncryptionMs=382161.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         60 |        60 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  600000000 | 600000000 | yes           |
| billedQty            |         60 |        60 | yes           |
| billable             |         60 |        60 | yes           |
| accepted             |         60 |        60 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  600000000 | 600000000 | yes           |
| refundedOut          |          0 |         0 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  600000000 |         - | expected-only |
| buyerDelta           | -600000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 73729999999 -> 73129999999 (delta -600000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 28030000001 -> 28630000001 (delta +600000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x270f6fee3e2404e1e17db28f35c72cacbd2aab0eb20be3ea35426048cce22d78`](https://testnet.bscscan.com/tx/0x270f6fee3e2404e1e17db28f35c72cacbd2aab0eb20be3ea35426048cce22d78) | 151816055 | 1397061 | 1984096 |   1164000 |         0 |       33205 | success |
| finalizeFunding             | [`0x4bf2e30cc55434d88961e9dfe9bafd91ab1a6dfadcd0e4c88422f661f513a2ef`](https://testnet.bscscan.com/tx/0x4bf2e30cc55434d88961e9dfe9bafd91ab1a6dfadcd0e4c88422f661f513a2ef) | 151816138 |  395504 |       0 |         0 |         0 |       33196 | success |
| supplierAccept              | [`0x6c8415570ce9db774ae0a2be3ffb83926b203d11cbf06388346af9ba657eed7e`](https://testnet.bscscan.com/tx/0x6c8415570ce9db774ae0a2be3ffb83926b203d11cbf06388346af9ba657eed7e) | 151816213 |   67395 |       0 |         0 |         0 |       33129 | success |
| dispatch                    | [`0xa6e79a7a2398106f228c5073e4d59107c4a649cdd77fee49bf4b367bb63b8cbb`](https://testnet.bscscan.com/tx/0xa6e79a7a2398106f228c5073e4d59107c4a649cdd77fee49bf4b367bb63b8cbb) | 151816288 |  490974 |  219000 |    219000 |         0 |       33679 | success |
| clerkCount                  | [`0x3e40968745a115d2b18ef69e65f302804143aeb07708907387ae09adf42029c6`](https://testnet.bscscan.com/tx/0x3e40968745a115d2b18ef69e65f302804143aeb07708907387ae09adf42029c6) | 151816363 |  319774 |       0 |         0 |         0 |       33711 | success |
| driverCount                 | [`0x92885ad39dd7c036a4eef295f2cf031ac2c5bed153009dd2ba8cc8d7951291c2`](https://testnet.bscscan.com/tx/0x92885ad39dd7c036a4eef295f2cf031ac2c5bed153009dd2ba8cc8d7951291c2) | 151816437 |  319719 |       0 |         0 |         0 |       33711 | success |
| settle                      | [`0x660e052e3e12b8a92eee42b44320a7c63437b0b82dbe7b611d50fdc44fb2ff89`](https://testnet.bscscan.com/tx/0x660e052e3e12b8a92eee42b44320a7c63437b0b82dbe7b611d50fdc44fb2ff89) | 151816512 | 1570815 | 3990064 |   1727000 |         0 |       33684 | success |
| finalizeSettlementTransfers | [`0x2af8486ea2eb271938466b1bbaf574c8bcb3e4ca773a6091259119565ba1773a`](https://testnet.bscscan.com/tx/0x2af8486ea2eb271938466b1bbaf574c8bcb3e4ca773a6091259119565ba1773a) | 151816596 |  496084 |  117000 |    117000 |         0 |       33106 | success |
| finalizeSettlement          | [`0xdeaecee43c3870c7f81da66363d27d902156db9bf799cb0caf21dddb8d5dfdfd`](https://testnet.bscscan.com/tx/0xdeaecee43c3870c7f81da66363d27d902156db9bf799cb0caf21dddb8d5dfdfd) | 151816680 |  397578 |       0 |         0 |         0 |       33239 | success |

### Scenario 36 — `short_60_57` (order 37)

- **Status:** PASS; expected final `Settled`; item `Goods lot 36`; order id `37`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798786811`, dispatch=`1798788611`, count=`1798790411`, dispute=`1798792211`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xc8587a7761b7f694bc457227df90a6fb265123bbe0ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x3b1e3d9b3bff173482a59b5f878e918363d9bb12eaff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=313895, settlementFinalizationMs=108237, resolutionMs=-, totalWithPreEncryptionMs=376438.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         60 |        60 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  600000000 | 600000000 | yes           |
| billedQty            |         60 |        60 | yes           |
| billable             |         60 |        60 | yes           |
| accepted             |         57 |        57 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  570000000 | 570000000 | yes           |
| refundedOut          |   30000000 |  30000000 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  570000000 |         - | expected-only |
| buyerDelta           | -570000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 73129999999 -> 72559999999 (delta -570000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 28630000001 -> 29200000001 (delta +570000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xd9f8c661c12892317f481d04224afb07320440a64ca398f84ce02f9f547da098`](https://testnet.bscscan.com/tx/0xd9f8c661c12892317f481d04224afb07320440a64ca398f84ce02f9f547da098) | 151816907 | 1397061 | 1984096 |   1164000 |         0 |       33195 | success |
| finalizeFunding             | [`0x757a86857140dd16a42fd7904118b83710195397dc3723cc02ce9a134d98a561`](https://testnet.bscscan.com/tx/0x757a86857140dd16a42fd7904118b83710195397dc3723cc02ce9a134d98a561) | 151816990 |  395504 |       0 |         0 |         0 |       33186 | success |
| supplierAccept              | [`0x0717ce9cf12e21f0a50d56b07c6ddd5a67095b5a4a99169c9276abebd96bacba`](https://testnet.bscscan.com/tx/0x0717ce9cf12e21f0a50d56b07c6ddd5a67095b5a4a99169c9276abebd96bacba) | 151817065 |   67395 |       0 |         0 |         0 |       33142 | success |
| dispatch                    | [`0x558bbd5484079310ed20b54fd581782afe10a093f01277cc8f9862cf36ba041e`](https://testnet.bscscan.com/tx/0x558bbd5484079310ed20b54fd581782afe10a093f01277cc8f9862cf36ba041e) | 151817140 |  490986 |  219000 |    219000 |         0 |       33712 | success |
| clerkCount                  | [`0xd8139957485d9940911fbd3acba5596c68f48ab3b783d75b0b918d74eec91a7b`](https://testnet.bscscan.com/tx/0xd8139957485d9940911fbd3acba5596c68f48ab3b783d75b0b918d74eec91a7b) | 151817215 |  319786 |       0 |         0 |         0 |       33732 | success |
| driverCount                 | [`0xadb38eb547f718738f14f8c0f644ace12087e36b4c7e73b0605fe647802c01f1`](https://testnet.bscscan.com/tx/0xadb38eb547f718738f14f8c0f644ace12087e36b4c7e73b0605fe647802c01f1) | 151817290 |  319743 |       0 |         0 |         0 |       33726 | success |
| settle                      | [`0x4acdab379612c0389ca0f3428f000838d7bfeaa9604df47674fb34ff233fee9f`](https://testnet.bscscan.com/tx/0x4acdab379612c0389ca0f3428f000838d7bfeaa9604df47674fb34ff233fee9f) | 151817365 | 1570815 | 3990064 |   1727000 |         0 |       33744 | success |
| finalizeSettlementTransfers | [`0xe2665eb9eaaf8cab80957ef7b1ebf347ae8f9a618c501448c91eeebda2bc9ded`](https://testnet.bscscan.com/tx/0xe2665eb9eaaf8cab80957ef7b1ebf347ae8f9a618c501448c91eeebda2bc9ded) | 151817448 |  496036 |  117000 |    117000 |         0 |       33182 | success |
| finalizeSettlement          | [`0xe4df0d95e8423d54c558a388fcdafd30203f7806774aebe39c839da7083a3f5c`](https://testnet.bscscan.com/tx/0xe4df0d95e8423d54c558a388fcdafd30203f7806774aebe39c839da7083a3f5c) | 151817530 |  397614 |       0 |         0 |         0 |       33128 | success |

### Scenario 37 — `over_counts_80_80_ordered70` (order 38)

- **Status:** PASS; expected final `Settled`; item `Goods lot 37`; order id `38`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798787188`, dispatch=`1798788988`, count=`1798790788`, dispute=`1798792588`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xc3a5e2dd7da56a7c9b84707ccaf7f54495984f26d6ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x0184fc77541b554eb6950a9a089316141f7f3594d5ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=291634, settlementFinalizationMs=110526, resolutionMs=-, totalWithPreEncryptionMs=352230.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         70 |        70 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  700000000 | 700000000 | yes           |
| billedQty            |         70 |        70 | yes           |
| billable             |         70 |        70 | yes           |
| accepted             |         70 |        70 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  700000000 | 700000000 | yes           |
| refundedOut          |          0 |         0 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  700000000 |         - | expected-only |
| buyerDelta           | -700000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 72559999999 -> 71859999999 (delta -700000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 29200000001 -> 29900000001 (delta +700000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xfaad3147f824133a9c039acceb41323b0099d81691758ff49cbe9b7966139018`](https://testnet.bscscan.com/tx/0xfaad3147f824133a9c039acceb41323b0099d81691758ff49cbe9b7966139018) | 151817738 | 1397073 | 1984096 |   1164000 |         0 |       33278 | success |
| finalizeFunding             | [`0x7de97fbece90433c5249e63c9ef019680d1c5cef981be92444423f78ba0d50bd`](https://testnet.bscscan.com/tx/0x7de97fbece90433c5249e63c9ef019680d1c5cef981be92444423f78ba0d50bd) | 151817825 |  395468 |       0 |         0 |         0 |       33122 | success |
| supplierAccept              | [`0x55a4f22f4de437b1732670534d49df4eda60207b01ae3ce21639c4571ffc665a`](https://testnet.bscscan.com/tx/0x55a4f22f4de437b1732670534d49df4eda60207b01ae3ce21639c4571ffc665a) | 151817900 |   67395 |       0 |         0 |         0 |       33194 | success |
| dispatch                    | [`0x4ff4f660163ca87f52082fe6887054284a855a8d16aea895196d18198044219a`](https://testnet.bscscan.com/tx/0x4ff4f660163ca87f52082fe6887054284a855a8d16aea895196d18198044219a) | 151817975 |  490974 |  219000 |    219000 |         0 |       33962 | success |
| clerkCount                  | [`0x5c88cfe66334968467cef715ffc8547d7477fce45b0b6c5611339164ca345025`](https://testnet.bscscan.com/tx/0x5c88cfe66334968467cef715ffc8547d7477fce45b0b6c5611339164ca345025) | 151818051 |  319786 |       0 |         0 |         0 |        7598 | success |
| driverCount                 | [`0xa4616afcba3086a866d8aef842ea6770fc071b0c230374e733fe7910b73bd9e4`](https://testnet.bscscan.com/tx/0xa4616afcba3086a866d8aef842ea6770fc071b0c230374e733fe7910b73bd9e4) | 151818066 |  319707 |       0 |         0 |         0 |       33196 | success |
| settle                      | [`0xf81cc2a10e54a33ac23ea8c8ef3cbd1fe6efde00bfab4992758f495a39760497`](https://testnet.bscscan.com/tx/0xf81cc2a10e54a33ac23ea8c8ef3cbd1fe6efde00bfab4992758f495a39760497) | 151818141 | 1570815 | 3990064 |   1727000 |         0 |       33729 | success |
| finalizeSettlementTransfers | [`0xf1d3156970b6f2cfdb8289b9734061374e2c8d0c5d55861823f1f63b431e8368`](https://testnet.bscscan.com/tx/0xf1d3156970b6f2cfdb8289b9734061374e2c8d0c5d55861823f1f63b431e8368) | 151818229 |  496072 |  117000 |    117000 |         0 |       33776 | success |
| finalizeSettlement          | [`0x5f6423a28f97d2b56bbf0b61d5d9db1a1c208b4542861534014e5e06f7812fdd`](https://testnet.bscscan.com/tx/0x5f6423a28f97d2b56bbf0b61d5d9db1a1c208b4542861534014e5e06f7812fdd) | 151818311 |  397602 |       0 |         0 |         0 |       33183 | success |

### Scenario 38 — `exact_40` (order 39)

- **Status:** PASS; expected final `Settled`; item `Goods lot 38`; order id `39`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798787539`, dispatch=`1798789339`, count=`1798791139`, dispute=`1798792939`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0xb23191762c42b81d37b0bc3ae142b2ef4162b138f9ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x6f5086fd6dd953136ef3edaefe39d5cc3cac87cdafff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=313566, settlementFinalizationMs=107837, resolutionMs=-, totalWithPreEncryptionMs=374831.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         40 |        40 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  400000000 | 400000000 | yes           |
| billedQty            |         40 |        40 | yes           |
| billable             |         40 |        40 | yes           |
| accepted             |         40 |        40 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  400000000 | 400000000 | yes           |
| refundedOut          |          0 |         0 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  400000000 |         - | expected-only |
| buyerDelta           | -400000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 71859999999 -> 71459999999 (delta -400000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 29900000001 -> 30300000001 (delta +400000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0xc7152807c0de9f278d9b95b5e2ad4da3997f6fea08299eacef0a47e8286f8bd7`](https://testnet.bscscan.com/tx/0xc7152807c0de9f278d9b95b5e2ad4da3997f6fea08299eacef0a47e8286f8bd7) | 151818519 | 1397073 | 1984096 |   1164000 |         0 |       33135 | success |
| finalizeFunding             | [`0x00b936ad4025f78c9c1803d70a902ad5d8b95f0f9fd8326f7328d8e1ad8eeae0`](https://testnet.bscscan.com/tx/0x00b936ad4025f78c9c1803d70a902ad5d8b95f0f9fd8326f7328d8e1ad8eeae0) | 151818602 |  395504 |       0 |         0 |         0 |       33163 | success |
| supplierAccept              | [`0x135d7aace10397e4e156a8f1c2d6c4eed7fa80452d15c1389058fee8aa2b2190`](https://testnet.bscscan.com/tx/0x135d7aace10397e4e156a8f1c2d6c4eed7fa80452d15c1389058fee8aa2b2190) | 151818677 |   67395 |       0 |         0 |         0 |       33183 | success |
| dispatch                    | [`0x21929d37bbe0a6f9548018bb3017a0f8d7a0924813acbd83bb3d62a9fb17ffdf`](https://testnet.bscscan.com/tx/0x21929d37bbe0a6f9548018bb3017a0f8d7a0924813acbd83bb3d62a9fb17ffdf) | 151818752 |  490962 |  219000 |    219000 |         0 |       33711 | success |
| clerkCount                  | [`0xe066894c6cb93567222d02f0085af4d110653b575591b768d4176c28fa375012`](https://testnet.bscscan.com/tx/0xe066894c6cb93567222d02f0085af4d110653b575591b768d4176c28fa375012) | 151818825 |  319774 |       0 |         0 |         0 |       33712 | success |
| driverCount                 | [`0x352ad17cfe5e3e9ea61c77ba269236535d9daa960bde64511e48a9e524b1a441`](https://testnet.bscscan.com/tx/0x352ad17cfe5e3e9ea61c77ba269236535d9daa960bde64511e48a9e524b1a441) | 151818900 |  319707 |       0 |         0 |         0 |       33761 | success |
| settle                      | [`0xe06f433be7e3277938e484fd67e1a63427d529f017ba8481a575cfb61a0b4e19`](https://testnet.bscscan.com/tx/0xe06f433be7e3277938e484fd67e1a63427d529f017ba8481a575cfb61a0b4e19) | 151818975 | 1570815 | 3990064 |   1727000 |         0 |       33681 | success |
| finalizeSettlementTransfers | [`0x10ee824eaa29054c1e71db9a888d359f521e01ba160b6c29c69a5b2bce0a69e9`](https://testnet.bscscan.com/tx/0x10ee824eaa29054c1e71db9a888d359f521e01ba160b6c29c69a5b2bce0a69e9) | 151819057 |  496072 |  117000 |    117000 |         0 |       33244 | success |
| finalizeSettlement          | [`0x784109ce88cb1e2e5fc33e27ab11e28eed933488e3e1ebf4d7c0eb109ebd2825`](https://testnet.bscscan.com/tx/0x784109ce88cb1e2e5fc33e27ab11e28eed933488e3e1ebf4d7c0eb109ebd2825) | 151819140 |  397614 |       0 |         0 |         0 |       33186 | success |

### Scenario 39 — `short_40_36` (order 40)

- **Status:** PASS; expected final `Settled`; item `Goods lot 39`; order id `40`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798787915`, dispatch=`1798789715`, count=`1798791515`, dispute=`1798793315`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x1362782b489c3844e7fddd4af4ea2106415a5587e0ff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x47e39779024ec57a8a324aff224280f49da4cae9b4ff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=758486, settlementFinalizationMs=552347, resolutionMs=-, totalWithPreEncryptionMs=822563.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         40 |        40 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  400000000 | 400000000 | yes           |
| billedQty            |         40 |        40 | yes           |
| billable             |         40 |        40 | yes           |
| accepted             |         36 |        36 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  360000000 | 360000000 | yes           |
| refundedOut          |   40000000 |  40000000 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  360000000 |         - | expected-only |
| buyerDelta           | -360000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 71459999999 -> 71099999999 (delta -360000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 30300000001 -> 30660000001 (delta +360000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x0fb7d7561110a6027209d4d4f436807e8ce229e3859309423db11fe583615f48`](https://testnet.bscscan.com/tx/0x0fb7d7561110a6027209d4d4f436807e8ce229e3859309423db11fe583615f48) | 151819351 | 1397037 | 1984096 |   1164000 |         0 |       33177 | success |
| finalizeFunding             | [`0x03d7a10571367b13c11b720e0987e31789a8d10a3dae69fb1b2f112d277e5bec`](https://testnet.bscscan.com/tx/0x03d7a10571367b13c11b720e0987e31789a8d10a3dae69fb1b2f112d277e5bec) | 151819434 |  395468 |       0 |         0 |         0 |       33155 | success |
| supplierAccept              | [`0x042fc3152e59d94843f6957f535fef0a4e2653a2b921200929646c95875fba05`](https://testnet.bscscan.com/tx/0x042fc3152e59d94843f6957f535fef0a4e2653a2b921200929646c95875fba05) | 151819509 |   67395 |       0 |         0 |         0 |       33377 | success |
| dispatch                    | [`0xf7a10a8db8b19adbef318120d7b09557bb3eb582d6d6176d0b2fb6312fea2c4b`](https://testnet.bscscan.com/tx/0xf7a10a8db8b19adbef318120d7b09557bb3eb582d6d6176d0b2fb6312fea2c4b) | 151819585 |  490962 |  219000 |    219000 |         0 |       33795 | success |
| clerkCount                  | [`0x490b3f0c2c5a39d82ebb0abefe6acd683c0425d8b0da3af68b9e759fb0afcfee`](https://testnet.bscscan.com/tx/0x490b3f0c2c5a39d82ebb0abefe6acd683c0425d8b0da3af68b9e759fb0afcfee) | 151819660 |  319774 |       0 |         0 |         0 |       33795 | success |
| driverCount                 | [`0x55d28c37bc5995f8da78fbca1f835fba9c9eff8fac3f48f29e517a06e4cb760b`](https://testnet.bscscan.com/tx/0x55d28c37bc5995f8da78fbca1f835fba9c9eff8fac3f48f29e517a06e4cb760b) | 151819735 |  319743 |       0 |         0 |         0 |       33778 | success |
| settle                      | [`0xa109fa91812888e403e7abc6646675aef46f7051b30e29b736df407e9aa35c7b`](https://testnet.bscscan.com/tx/0xa109fa91812888e403e7abc6646675aef46f7051b30e29b736df407e9aa35c7b) | 151820789 | 1570815 | 3990064 |   1727000 |         0 |      475590 | success |
| finalizeSettlementTransfers | [`0x7b9b770a8f3e1afb91d7a01e05a8cd6874c1c5f43b553ac9df902dda8ebb83a7`](https://testnet.bscscan.com/tx/0x7b9b770a8f3e1afb91d7a01e05a8cd6874c1c5f43b553ac9df902dda8ebb83a7) | 151820877 |  496072 |  117000 |    117000 |         0 |       33932 | success |
| finalizeSettlement          | [`0x6d936ff6c2ab286b9a3dffafe09d3286f4af2424a3edfaa309277fc81de48efa`](https://testnet.bscscan.com/tx/0x6d936ff6c2ab286b9a3dffafe09d3286f4af2424a3edfaa309277fc81de48efa) | 151820960 |  397626 |       0 |         0 |         0 |       33108 | success |

### Scenario 40 — `exact_90` (order 41)

- **Status:** PASS; expected final `Settled`; item `Goods lot 40`; order id `41`.
- **Roles:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` (buyer); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`; clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (clerk); driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (driver); auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`.
- **Deadlines (unix):** accept=`1798788736`, dispatch=`1798790536`, count=`1798792336`, dispute=`1798794136`.
- **Public flag / proof-decryption records:** `fundingFlag`={"handle":"0x85d4fcbb30c8015053a1e55eb8f058108632399daeff00000000000000610000","value":true,"attempts":1}; `settlementCompletionFlag`={"value":true,"attempts":1}; `heldFlag`={"handle":"0x2aa94d7022e038f1a22c19e3e80beb7d384700ab7fff00000000000000610000","value":false,"attempts":1}.
- **Timing:** flowMs=289016, settlementFinalizationMs=108569, resolutionMs=-, totalWithPreEncryptionMs=350628.

| Field                |   Expected | Decrypted | Match         |
| -------------------- | ---------: | --------: | ------------- |
| orderedQty           |         90 |        90 | yes           |
| unitPrice            |   10000000 |  10000000 | yes           |
| escrowAmount         |  900000000 | 900000000 | yes           |
| billedQty            |         90 |        90 | yes           |
| billable             |         90 |        90 | yes           |
| accepted             |         90 |        90 | yes           |
| heldQty              |          0 |         0 | yes           |
| heldAmount           |          0 |         0 | yes           |
| paidOut              |  900000000 | 900000000 | yes           |
| refundedOut          |          0 |         0 | yes           |
| awardedQty           |          0 |         0 | yes           |
| resolutionToSupplier |          0 |         0 | yes           |
| resolutionToBuyer    |          0 |         0 | yes           |
| supplierDelta        |  900000000 |         - | expected-only |
| buyerDelta           | -900000000 |         - | expected-only |

- **Balances:** buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559` 71099999999 -> 70199999999 (delta -900000000); supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3` 30660000001 -> 31560000001 (delta +900000000). Invariants: accounting=true, resolutionSplit=true, conservation=true, valuesMatch=true, guards=true, allPassed=true.

| Step                        | Tx hash                                                                                                                                                                   |     Block |     Gas |     HCU | Max depth | Undecoded | Duration ms | Status  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ------: | ------: | --------: | --------: | ----------: | ------- |
| createOrder                 | [`0x094ecf963edc940b319a8e3ade4a8f932e8fcec5df37160b3c25098145ba570a`](https://testnet.bscscan.com/tx/0x094ecf963edc940b319a8e3ade4a8f932e8fcec5df37160b3c25098145ba570a) | 151821174 | 1397061 | 1984096 |   1164000 |         0 |       33281 | success |
| finalizeFunding             | [`0x86964b3fd58fbb290706193b4e985affded7a6c8f06f130d8b109a0d76010b6d`](https://testnet.bscscan.com/tx/0x86964b3fd58fbb290706193b4e985affded7a6c8f06f130d8b109a0d76010b6d) | 151821259 |  395492 |       0 |         0 |         0 |       33209 | success |
| supplierAccept              | [`0x05608b0ac270ba50ad4aab15f0139791e19935bee84647086aebf5f42cac848e`](https://testnet.bscscan.com/tx/0x05608b0ac270ba50ad4aab15f0139791e19935bee84647086aebf5f42cac848e) | 151821335 |   67395 |       0 |         0 |         0 |        7106 | success |
| dispatch                    | [`0x0bce3f4cb46450e0a508f8a33ee88556c4cee427778d4762b86db8502043d6d5`](https://testnet.bscscan.com/tx/0x0bce3f4cb46450e0a508f8a33ee88556c4cee427778d4762b86db8502043d6d5) | 151821350 |  490962 |  219000 |    219000 |         0 |       33261 | success |
| clerkCount                  | [`0xdae82209c9e6d951c97d872659e290a9ac891afe80c1634e763544301735e093`](https://testnet.bscscan.com/tx/0xdae82209c9e6d951c97d872659e290a9ac891afe80c1634e763544301735e093) | 151821425 |  319786 |       0 |         0 |         0 |       33912 | success |
| driverCount                 | [`0xa0aa0bd21a1e9652ff948c68f1a1fc1e4b172e8c3983f5d1de7e6e6d54bd8fa4`](https://testnet.bscscan.com/tx/0xa0aa0bd21a1e9652ff948c68f1a1fc1e4b172e8c3983f5d1de7e6e6d54bd8fa4) | 151821501 |  319719 |       0 |         0 |         0 |       33979 | success |
| settle                      | [`0x0bc56953ec82b1c51c6293f0701dc0ffb1416c1fcbb7b5e8dcd5ca5b6adf57ba`](https://testnet.bscscan.com/tx/0x0bc56953ec82b1c51c6293f0701dc0ffb1416c1fcbb7b5e8dcd5ca5b6adf57ba) | 151821576 | 1570815 | 3990064 |   1727000 |         0 |       33912 | success |
| finalizeSettlementTransfers | [`0x563c20574dc46a111f8937521cd99c11e0c4065a705e4a91bbc50afd6229b9b2`](https://testnet.bscscan.com/tx/0x563c20574dc46a111f8937521cd99c11e0c4065a705e4a91bbc50afd6229b9b2) | 151821660 |  496108 |  117000 |    117000 |         0 |       33718 | success |
| finalizeSettlement          | [`0xed885c7154e409c0ac979294b403664cd7b34883ab4e261fe1968be5d2e508b5`](https://testnet.bscscan.com/tx/0xed885c7154e409c0ac979294b403664cd7b34883ab4e261fe1968be5d2e508b5) | 151821742 |  397590 |       0 |         0 |         0 |       33126 | success |

## 7. Workarounds and limitations recorded honestly

- **RPC and gas price:** the final recorded batches (including all resumed scenarios and ACL checks) used `https://data-seed-prebsc-1-s1.bnbchain.org:8545` for reads and sends with explicit gas price `100000000` wei; earlier batches used `https://bsc-testnet-rpc.publicnode.com` at `50000000` wei. PASS transactions in this evidence were therefore mined at effective gas prices `100000000` wei and `50000000` wei. Publicnode intermittently returned `txpool is full`, and the data-seed RPC rejected the lower 50,000,000 wei gas price (minimum 100,000,000 wei), which is why the final batches used data-seed at 100,000,000 wei. Sends use a bounded retry loop (25 attempts) and interrupted scenarios resume from saved evidence without recreating orders or paying twice. Chain 97 block times and the RPC read path were also affected by congestion. Prior top-level failures recorded while resuming: 4.
- **Pre-fund:** pre-fund step records are merged across resumed attempts (see the note in section 1). The buyer owns an extra 100,000 USDCMock underlying minted on resume; it is not part of any order escrow. The wrapped confidential pre-fund was a round 100,000 cUSDC, not an order value.
- **Buyer tBNB:** the buyer wallet was funded externally with testnet tBNB from a faucet; script-funded role wallets (pre-fund and top-ups below) were funded from the buyer wallet. Buyer tBNB was spent only on gas fees.
- **Role gas top-ups:** before the resumed scenarios the script topped up low role gas balances from the buyer at the same 0.1 gwei gas price: clerk 16550700000000 -> 2000000000000000 wei (1983449300000000 wei sent); driver 48626750000000 -> 2000000000000000 wei (1951373250000000 wei sent); auditor 380482000000000 -> 2000000000000000 wei (1619518000000000 wei sent). This fixed `submitClerkCount` reverting only because the clerk could not pay the gas price; the failing proof itself verified successfully once the clerk had gas.
- **Resumed timing:** scenario ids `3`, `33` were resumed after RPC congestion or a low-gas balance; their flow, settlement and total timings are approximated from chain block timestamps and include the pause gap (flagged `timingContainsRpcOutageGap`). Uninterrupted medians exclude them.
- **Archived ACL-check script failures:** the first ACL-check pass failed with 22 script-side error(s) (ReferenceError) because `dockAddress` was not in scope in the check helper. Those failed check records are preserved in `previousAclCheckFailures` in raw evidence and were not counted as ACL denials; after fixing the scope bug the checks were rerun and only the rerun results below are counted.
- **Abandoned attempts:** 1 earlier scenario attempt(s) failed during RPC congestion and were archived in `abandonedAttempts` instead of being counted as PASS; see the abandoned-attempt table in section 2. Scenario ids: 9 (order 9).
- **Limits:** these are testnet deliveries with test money and script-derived ephemeral clerk/driver keys in memory only. The chain cannot verify physical dock contents; external cUSDCMock trust assumptions (pause/block/upgrade/observer) remain. Failed-transfer retry behavior was proven with the local mock token in Phase 1, not by injecting a live cUSDCMock failure. The live run covers normal successful transfers, zero-value transfers, underfunding, timeouts and count expiry; it does not inject live token reverts or partial transfers.

## 8. Reproduction

```bash
npm install
npm run compile
npm run phase0:local       # local mock preflight, not live evidence
npm run phase1:focused     # Phase 1 focused local mock suite, not live evidence
npm run phase1:reference   # Phase 1 fixed-seed 100-case local mock suite, not live evidence
npm run phase2:live        # live chain 97 deliveries, ACL attempts, statistics; writes docs/phase2-live-result.json
npm run phase2:verify      # Sourcify source + ABI verification; writes docs/phase2-verification.json
node scripts/phase2-proofs.mjs  # regenerate docs/proofs.md from raw evidence
```

`npm run phase2:live` needs a git-ignored `.env` with throwaway testnet keys (`BUYER_PRIVATE_KEY`, `SUPPLIER_PRIVATE_KEY`, `AUDITOR_PRIVATE_KEY`, `OUTSIDER_PRIVATE_KEY`), `BSC_TESTNET_RPC_URL`, `BSC_TESTNET_CHAIN_ID=97`, `CUSDC_ADDRESS`, `USDC_ADDRESS`, optional `SEPOLIA_RPC_URL`; keys are never printed or committed. The final recorded batches used `BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545` and `PHASE2_GAS_PRICE_WEI=100000000`; earlier batches used publicnode at `50000000` wei, which intermittently returned `txpool is full`. `PHASE2_LIMIT=n` runs a prefix and resumes PASS entries; `PHASE2_FRESH=1` starts a fresh evidence file.

## 9. Phase 3 frontend live browser proof (2027-01-01) — LIVE BROWSER + REAL ZAMA SDK

Phase 3 proves the static frontend against the **already deployed, unchanged** BlindDock contract `0xfed80e9d5a04531bd6299f35a9f13b73160a7237` on BSC testnet chain 97 (no redeploy, no contract code change). Every encrypted input and authorized decryption in this run used the real Zama FHE SDK flow in the browser; no mock FHE was used.

> Regeneration note: `node scripts/phase2-proofs.mjs` (section 8) regenerates this file from raw Phase 2 evidence and would drop this appended section 9. To regenerate Phase 2 tables, re-append section 9 from git history (or copy it from the committed file).

### Run summary

| Item                               | Value                                                                                                                                                                                                             |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Result                             | **PASS** — `checks = 83`, failures = `0`                                                                                                                                                                          |
| Mode                               | live BSC testnet chain 97 through the static frontend in headless Microsoft Edge, with real Zama FHE SDK encryption/decryption in the browser                                                                     |
| Run window (UTC)                   | `startedAt` `2027-01-01T14:35:58.209Z`, `finishedAt` `2027-01-01T15:04:57.196Z`                                                                                                                                   |
| Chain reference at start           | block `151892537`, block time `2027-01-01T14:28:45.000Z`; `orderCountBefore = 45`                                                                                                                                 |
| Orders created by the frontend run | Order A = **#46** (Settled), Order B = **#47** (Disputed → auditor award → Resolved)                                                                                                                              |
| Contract / token                   | BlindDock `0xfed80e9d5a04531bd6299f35a9f13b73160a7237`, cUSDCMock proxy `0xbD875FBC6048461f703691793049Da082CeF9e78`, underlying USDCMock `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC`                            |
| Raw evidence                       | `docs/phase3-frontend-live-result.json` (83 checks, per-step tx hashes, watch status histories, privacy probes, screenshots list)                                                                                 |
| Screenshots                        | 21 PNG files in `docs/frontend/` (list below)                                                                                                                                                                     |
| Reproduction                       | `npm run frontend:build`, `npm run frontend:serve`, then `node scripts/phase3-frontend-live.mjs` (needs git-ignored `.env` role keys; starts its own static server, localhost-only test signer and headless Edge) |

Browser roles are the same accounts as Phase 2: buyer `0x4756e3a5348238138ECa8A82d02a7E9fFB461559`, supplier `0x3FeB895F1e5C21D5513Eb3A0000FC2d3aFDb23d3`, clerk `0xbCE32Cf1Fa4CC03558f4275118a9Ab1d34048A36` (on order #46/#47), driver `0xb76cfFBD92517d5B9a72c9c763cEbeca2d94F7EB` (on order #46/#47), auditor `0x8603927Ae8C7E4747B3f6FC24BBFf8c484A64Cf7`, outsider `0x0f237Ccf984A587c1019603Dbb313Ab634A80b6B`. `walletSignerStats`: 6 `signTypedData`, 22 `sendTransaction`; `gasSetup.topups = []` (no tBNB top-ups were needed).

### Screenshots (`docs/frontend/`)

| File                          | What it shows                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `01-demo.png`                 | Judge demo page, no wallet, Phase 2 order #2 (100 × 10 cUSDC, counts 92/92, supplier 920 / buyer 80) with real BscScan links, 9-step 108 s tour, testnet banner                |
| `02-public-no-wallet.png`     | Public status for order #2 in a fresh browser with no wallet connected; `held > 0` flag false (Settled)                                                                        |
| `03-buyer-order-created.png`  | Buyer screen: order #46 created and funding finalized (`funded = true` proof)                                                                                                  |
| `04-buyer-wrong-wallet.png`   | Buyer screen with outsider wallet: clear wrong-wallet error, 0 private DOM nodes                                                                                               |
| `05-supplier-accept.png`      | Supplier screen after `supplierAccept` (encrypted terms decrypted, deadlines/auditor approved)                                                                                 |
| `06-supplier-dispatched.png`  | Supplier screen after encrypted `billedQty` dispatch; status Awaiting blind counts                                                                                             |
| `07-clerk-entry.png`          | Clerk screen: order ID, item name, own encrypted count entry only                                                                                                              |
| `08-clerk-own-count.png`      | Clerk screen after submitting count 38: only own count readable                                                                                                                |
| `09-driver-entry.png`         | Driver screen: order ID, item name, own encrypted count entry only                                                                                                             |
| `10-driver-own-count.png`     | Driver screen after submitting count 38: only own count readable                                                                                                               |
| `11-buyer-settled.png`        | Buyer results for order #46: supplier paid 190 / held 0 / buyer refunded 10 cUSDCMock, Settled                                                                                 |
| `12-public-settled.png`       | Public status order #46: Settled, `held > 0` flag false                                                                                                                        |
| `13-auditor-not-disputed.png` | Auditor screen on settled order #46: clear "not held/disputed", no encrypted data requested                                                                                    |
| `14-buyer-disputed.png`       | Buyer results for order #47: final status Disputed (held > 0), encrypted held/resolution fields                                                                                |
| `15-public-disputed.png`      | Public status order #47: Disputed (held > 0), public flag decrypted true                                                                                                       |
| `16-auditor-disputed.png`     | Auditor screen for named order #47: disputed context (ordered 50, unit 2, billed 50, clerk 47, driver 49, accepted 47, held qty 2, held 4 cUSDCMock) and encrypted award entry |
| `17-auditor-awarded.png`      | Auditor screen after encrypted award 1 submitted: awarded qty 1, resolution supplier 2 / buyer 2 cUSDCMock, pending finalization                                               |
| `18-auditor-resolved.png`     | Auditor screen after resolution finalized: order #47 Resolved, resolution 2/2 cUSDCMock                                                                                        |
| `19-auditor-wrong-wallet.png` | Auditor screen with outsider wallet: wrong-wallet error, 0 private DOM nodes                                                                                                   |
| `20-public-resolved.png`      | Public status order #47: Resolved; public flag still true and labelled as resolution transfer completion flag                                                                  |
| `21-demo-mobile.png`          | Judge demo at 390 × 844 mobile viewport: no horizontal overflow, banner visible                                                                                                |

### Order A — #46 `Dock lot A` (Settled)

Buyer ordered 40 items at 5 cUSDCMock (200 cUSDCMock escrow), supplier billed 40, clerk counted 38, driver counted 38. All steps were driven through the static frontend UI in headless Edge; tx hashes below are from the browser-submitted transactions recorded in the raw evidence.

| Step                             | Tx hash                                                              | Explorer                                                                                                     |
| -------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `createOrder`                    | `0x31e9c2e0b1f8e6404ba296c24c73649dcb46eebbba4b5755af5c412aa8ba9424` | [BscScan](https://testnet.bscscan.com/tx/0x31e9c2e0b1f8e6404ba296c24c73649dcb46eebbba4b5755af5c412aa8ba9424) |
| `finalizeFunding(true)`          | `0x3a29c9f82cf560fe58e3ea43abc7ca3bf38d174df4a4bbeaae87691046bc913d` | [BscScan](https://testnet.bscscan.com/tx/0x3a29c9f82cf560fe58e3ea43abc7ca3bf38d174df4a4bbeaae87691046bc913d) |
| `supplierAccept`                 | `0xd714c5ed3e98ae885f8ac09a0344039e21c99ae95d3bd4874ef45024e1a6536c` | [BscScan](https://testnet.bscscan.com/tx/0xd714c5ed3e98ae885f8ac09a0344039e21c99ae95d3bd4874ef45024e1a6536c) |
| `dispatch`                       | `0xc913cd42176952eb010adaee346f108a9649baf6a821c4dff409ae3dd2f096ec` | [BscScan](https://testnet.bscscan.com/tx/0xc913cd42176952eb010adaee346f108a9649baf6a821c4dff409ae3dd2f096ec) |
| `submitClerkCount`               | `0x518678cc1423fda3d5f93c4e12003915d909d01b6c38f4f909d34d9994c6beec` | [BscScan](https://testnet.bscscan.com/tx/0x518678cc1423fda3d5f93c4e12003915d909d01b6c38f4f909d34d9994c6beec) |
| `submitDriverCount`              | `0x918f3372434f5fd522fdfdba88d765e92ee8d0d1dc21aa4fd2c0f5d426afe0a5` | [BscScan](https://testnet.bscscan.com/tx/0x918f3372434f5fd522fdfdba88d765e92ee8d0d1dc21aa4fd2c0f5d426afe0a5) |
| `settle`                         | `0xddbc1b8082975479ffb9af5f89f9251b0089661561b66c0dbe211011ec6a7c8c` | [BscScan](https://testnet.bscscan.com/tx/0xddbc1b8082975479ffb9af5f89f9251b0089661561b66c0dbe211011ec6a7c8c) |
| `retrySettlementTransfers`       | `0x1e03139fa99fa90d2d8393f8170afe7964c863eb8223d6ba516981a91efde55e` | [BscScan](https://testnet.bscscan.com/tx/0x1e03139fa99fa90d2d8393f8170afe7964c863eb8223d6ba516981a91efde55e) |
| `finalizeSettlementTransfers`    | `0x5f16077195bb7c146fdf9e9b422b41db0b32b2d8194255a65bc083027376e4b3` | [BscScan](https://testnet.bscscan.com/tx/0x5f16077195bb7c146fdf9e9b422b41db0b32b2d8194255a65bc083027376e4b3) |
| `finalizeSettlement(held=false)` | `0xddc168a84c9890f4aaaf849ef8c5ec42f70e5fcb29f75b6ddc09f9bf98586f0f` | [BscScan](https://testnet.bscscan.com/tx/0xddc168a84c9890f4aaaf849ef8c5ec42f70e5fcb29f75b6ddc09f9bf98586f0f) |

Note: the retry step is the frontend's own two-stage settlement finalization (the hardened flow calls `retrySettlementTransfers`, proves completion, `finalizeSettlementTransfers`, decrypts `held > 0`, then `finalizeSettlement`); no transfer failure was injected.

Node-side buyer-ACL decryption verification after the frontend run matched the expected plaintext reference with 0 mismatches: `orderedQty 40`, `unitPrice 5000000`, `escrowAmount 200000000`, `billedQty 40`, `billable 40`, `accepted 38`, `heldQty 0`, `heldAmount 0`, `paidOut 190000000`, `refundedOut 10000000` base units. Buyer results text: "Supplier paid 190 cUSDCMock / Held amount 0 cUSDCMock / Buyer refunded 10 cUSDCMock".

Observed UI status history (sampled from the status box; times after the action started): create — encrypting 237 ms, submitting 181,012 ms, pending 185,454 ms, created 193,909 ms, decrypting funding flag 194,114 ms, submitting `finalizeFunding` 198,598 ms, pending 200,085 ms, confirmed 232,830 ms. Settle — submitting 16 ms, pending 1,944 ms, confirmed 34,430 ms, completed 46,853 ms. Finalize — submitting 2,381 ms, pending 3,718 ms, decrypt completion flag 36,201 ms, submitting 39,859 ms, pending 41,444 ms, decrypt `held > 0` 73,882 ms, submitting 80,487 ms, pending 82,071 ms, confirmed 114,505 ms, "Final status: Settled (held = 0)." at 132,134 ms.

### Order B — #47 `Dock lot B` (Disputed → auditor award → Resolved)

Buyer ordered 50 items at 2 cUSDCMock (100 cUSDCMock escrow), supplier billed 50, clerk counted 47, driver counted 49. Settlement therefore accepted 47, held 2 items = 4 cUSDCMock, paid 94, refunded 2. Auditor awarded 1 item; resolution paid supplier 2 and buyer 2 cUSDCMock.

| Step                            | Tx hash                                                              | Explorer                                                                                                     |
| ------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `createOrder`                   | `0xfc45e2eb08ff5e4d2d7b1a236bdfc50be6be451a96e8320ceddbb92f00128201` | [BscScan](https://testnet.bscscan.com/tx/0xfc45e2eb08ff5e4d2d7b1a236bdfc50be6be451a96e8320ceddbb92f00128201) |
| `finalizeFunding(true)`         | `0x34ae0c379c34b4149e9ea3aec554435ee4c4c9a1c287e272dfc897e0a2e7330f` | [BscScan](https://testnet.bscscan.com/tx/0x34ae0c379c34b4149e9ea3aec554435ee4c4c9a1c287e272dfc897e0a2e7330f) |
| `supplierAccept`                | `0x3a80b1e6a62e0e23276926d8132a69f7184590b9ed572245406dd27e92836101` | [BscScan](https://testnet.bscscan.com/tx/0x3a80b1e6a62e0e23276926d8132a69f7184590b9ed572245406dd27e92836101) |
| `dispatch`                      | `0xc60e5384cd06757fc20b6489c163059492baf320b4fd3ffebeb4c5de69135b4d` | [BscScan](https://testnet.bscscan.com/tx/0xc60e5384cd06757fc20b6489c163059492baf320b4fd3ffebeb4c5de69135b4d) |
| `submitClerkCount`              | `0xb7917c8a1f6f30d56e2096ed1b1f7a7fa1df62261dcbb5c830308ebdd72e6a5e` | [BscScan](https://testnet.bscscan.com/tx/0xb7917c8a1f6f30d56e2096ed1b1f7a7fa1df62261dcbb5c830308ebdd72e6a5e) |
| `submitDriverCount`             | `0x0ff563476c5782e63db2f2fdd4376b2c1c71eade6da5ad2f45e340ad70afe425` | [BscScan](https://testnet.bscscan.com/tx/0x0ff563476c5782e63db2f2fdd4376b2c1c71eade6da5ad2f45e340ad70afe425) |
| `settle`                        | `0x48c937841b83613592957e547da01bfd2340b0ab7f42644b2d0f7b1329afd026` | [BscScan](https://testnet.bscscan.com/tx/0x48c937841b83613592957e547da01bfd2340b0ab7f42644b2d0f7b1329afd026) |
| `retrySettlementTransfers`      | `0x339ad76cff700a4bc64e818afcb8e6b0b51c95e32faa9eca516bfc7fde4aaca1` | [BscScan](https://testnet.bscscan.com/tx/0x339ad76cff700a4bc64e818afcb8e6b0b51c95e32faa9eca516bfc7fde4aaca1) |
| `finalizeSettlementTransfers`   | `0x4b4a7dc0085d00916ab73b6bca68e33b24a009a1758d66c2575e37629e29b7f8` | [BscScan](https://testnet.bscscan.com/tx/0x4b4a7dc0085d00916ab73b6bca68e33b24a009a1758d66c2575e37629e29b7f8) |
| `finalizeSettlement(held=true)` | `0xcab53e140c7a9a63bebf44fd819520496dd0112a6e4d730274b5fb4fd5ad512b` | [BscScan](https://testnet.bscscan.com/tx/0xcab53e140c7a9a63bebf44fd819520496dd0112a6e4d730274b5fb4fd5ad512b) |
| `auditorAward`                  | `0x32d0de9b755580b114ceb4636bd517718c4cd48b40f451641ad34df2b644299f` | [BscScan](https://testnet.bscscan.com/tx/0x32d0de9b755580b114ceb4636bd517718c4cd48b40f451641ad34df2b644299f) |
| `finalizeResolution`            | `0x14aaa243fe0bd18187ba884e4977e2106eb2fc532cd1ac473b7ea7995946133c` | [BscScan](https://testnet.bscscan.com/tx/0x14aaa243fe0bd18187ba884e4977e2106eb2fc532cd1ac473b7ea7995946133c) |

Node-side buyer-ACL decryption verification after the frontend run matched the expected plaintext reference with 0 mismatches: `orderedQty 50`, `unitPrice 2000000`, `escrowAmount 100000000`, `billedQty 50`, `billable 50`, `accepted 47`, `heldQty 2`, `heldAmount 4000000`, `paidOut 94000000`, `refundedOut 2000000`, `awardedQty 1`, `resolutionToSupplier 2000000`, `resolutionToBuyer 2000000` base units. Auditor screen values observed: ordered 50, unit 2 cUSDCMock, billed 50, clerk 47, driver 49, accepted 47, held qty 2, held 4 cUSDCMock; after award, awarded 1, resolution supplier 2 / buyer 2 cUSDCMock.

Observed UI status history: create — encrypting shown at 33,154 ms, submitting 38,568 ms, pending 40,104 ms, created 74,755 ms, decrypting funding flag 74,965 ms, submitting `finalizeFunding` 79,086 ms, pending 80,580 ms, confirmed 112,909 ms. Settle — submitting 11 ms, pending 1,498 ms, confirmed 33,914 ms, completed 44,865 ms. Finalize — submitting 523 ms, pending 2,100 ms, decrypt completion flag 34,703 ms, submitting 38,399 ms, pending 40,245 ms, decrypt `held > 0` 72,761 ms, submitting 76,413 ms, pending 78,538 ms, confirmed 110,701 ms, "Final status: Disputed (held > 0)." at 138,044 ms. Award — encrypting locally 2 ms, submitting 45,661 ms, pending 47,634 ms, confirmed 80,306 ms, "Submit encrypted award completed." at 91,388 ms. Resolution — decrypt resolution completion flag 8 ms, submitting 4,026 ms, pending 5,843 ms, confirmed 38,442 ms, "Finalize resolution completed." at 42,162 ms.

### Congestion retry visibility

Before `supplierAccept` on order #46 the harness armed a one-shot injected provider rejection (`txpool is full`) to exercise the frontend's Phase 2 hardened send retry (25 attempts, 5 s delay, explicit 0.1 gwei gas price). The status box showed a visible warning state `Accept order · txpool/RPC congestion: attempt 1/25 failed (…). Retrying in 5s…` while the button stayed disabled, then recovered and mined the same `supplierAccept` tx `0xd714c5ed…536c`. Recorded in raw evidence under `retry` (`seenVisibleCongestionState: true`).

### Clerk and driver privacy verification (browser DOM + network)

For both roles the harness inspected the role panel DOM and the browser-observed Zama relayer requests / wallet signatures before and after submitting the own count on order #46:

| Role   | Forbidden handles checked                                                            | DOM nodes with forbidden data (before → after) | Forbidden label in panel | Leaked forbidden handles in relayer/signature or panel | Signer accounts used    | Relayer requests                                                                                                                 | Own count shown after submit   |
| ------ | ------------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------ | ------------------------------------------------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Clerk  | 6: orderedQty, unitPrice, escrowAmount, billedQty, billable, fundingFlag             | 0 → 0                                          | none                     | none / none                                            | only `0xbce32cf1…48a36` | 4 (own count only): `POST /v2/input-proof`, `GET /v2/input-proof/<uuid>`, `POST /v2/user-decrypt`, `GET /v2/user-decrypt/<uuid>` | yes (38 items, own count only) |
| Driver | 7: orderedQty, unitPrice, escrowAmount, billedQty, billable, clerkCount, fundingFlag | 0 → 0                                          | none                     | none / none                                            | only `0xb76cffbd…f7eb`  | 4 (own count only): same endpoints                                                                                               | yes (38 items, own count only) |

Before submit both screens made 0 signatures and 0 relayer requests; panel text contained only order ID, generic item name, the own-count entry and the one-submission notice. No mock encryption was used: the clerk and driver counts were encrypted and submitted by the real Zama SDK input-proof flow; only the role's own encrypted count handle was decrypted via the real user-decrypt flow.

### Wrong-wallet and wrong-role errors

| Screen                 | Connected wallet | Visible error                                                                                                                                              | Private DOM nodes |
| ---------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------: |
| Buyer                  | outsider         | "Wrong wallet: connected 0x0f237Ccf… is not a named party on this order. This screen needs the buyer wallet (0x4756e3a53…)"                                |                 0 |
| Supplier               | outsider         | "…needs the supplier wallet (0x3FeB89…)"                                                                                                                   |                 0 |
| Clerk                  | driver           | "Wrong wallet: connected 0xb76cfFBD… is not the named clerk for this order. No private data was requested and no count can be submitted from this wallet." |                 0 |
| Driver                 | clerk            | "Wrong wallet: connected 0xbCE32Cf1… is not the named driver for this order. No private data was requested…"                                               |                 0 |
| Auditor                | outsider         | "…needs the auditor wallet (0x8603927…)"                                                                                                                   |                 0 |
| Auditor on settled #46 | auditor          | "This order is not held/disputed. The auditor ACL is granted only when settlement is finalized as Disputed (held > 0); no encrypted data was requested."   |                 0 |

### Public view, URL, storage, console and demo audits

- Public status #2 (fresh browser, no wallet connected): shows 5 party nodes and 4 deadline nodes, `kvNodes 0`, `resultTiles 0`, `termsSections 0`, no amount-word match in the card; `held > 0` flag text "false (Settled: public flag decrypted false)". Wallet connection is not required; later public checks (#46, #47) ran while a wallet session was still connected as a leftover from role testing and the public view still rendered only wallets, item name, deadlines, status and the public flag.
- Public status #46 (Settled): flag "false (Settled: public flag decrypted false)". Public status #47 (Disputed): "true (Disputed: public flag decrypted true)". Public status #47 (Resolved): "true (Disputed earlier with held > 0; the current public flag now reports resolution transfer completion = true)" — the public flag in status 9/11 is the resolution transfer completion flag, not the held amount.
- URLs: hash routes only (`#/demo`, `#/buyer`, `#/supplier`, `#/clerk`, `#/driver`, `#/auditor`, `#/public`); no order IDs or amounts in any visited URL. `localStorage` held only `blinddock_recent_orders_v1 = "[47,46,2]"` (order IDs for the convenience chips); `sessionStorage` empty.
- Console: `jsExceptions []`, `consoleErrors []`, `consoleMessages []` across the whole run.
- Judge demo (no wallet): banner "BSC TESTNET · chain 97 · test money only / cUSDCMock is a test token. No real funds. Contract is not on mainnet."; 9 steps, 12 s auto-advance each (108 s total, under 3 minutes), "Play 108s tour" → "Pause tour", Step 1 → Step 2 navigation verified; 5 summary cards; 10 real Phase 2 order #2 tx hashes used for BscScan links — all 10 were checked to exist in `docs/phase2-live-result.json`; no fake transactions. Mobile 390 × 844: `scrollWidth 390 = clientWidth 390`, banner visible.

### Workarounds, discarded runs and honest limits

- Browser automation used headless Microsoft Edge with a test-only EIP-1193 provider injected into the page; it forwards `eth_signTypedData_v4` and `eth_sendTransaction` to a localhost-only Node signer that reads the git-ignored `.env` role keys. No private key entered the browser, logs or evidence; the frontend code paths (wallet connection, Zama SDK encryption/decryption, hardened retry) are the same as for a normal injected wallet. No MetaMask extension was installed and no human manually clicked the UI in this run.
- Timing note: the local clock led the relayer by ~433 s; the harness applied the same SDK clock-shift workaround as Phase 2 (`nodeClockShiftMs = -433325`) and `withRpcRetry` (12 attempts, 3 s) around harness-side RPC reads after intermittent public RPC `fetch failed` errors.
- The evidence run was executed from the working tree before Phase 3 was committed; the committed frontend sources and `frontend/site` bundle are the same formatted sources the evidence run used (rebuilt before the final run and again before commit if needed).
- Earlier harness attempts on 2027-01-01 are kept honestly on chain (all test money only): #42 and #43 remain at status 5 (Awaiting blind counts) — #42 was created/accepted/dispatched in run 1, which aborted on a harness wait-selector bug; #43 had a clerk count 38 submitted in run 2, which aborted on a harness-side RPC `fetch failed`, with no driver count; both escrows (200 cUSDCMock each) stay in the contract until counts or deadline paths are used. #44 and #45 from run 4 are fully Settled and Resolved respectively but that run had 1 failed public-label wording check (public status badge read "Disputed (held amount)"); the label was corrected to "Disputed (held > 0)" and the status string/`[object Object]` status bug was fixed before the final PASS run (#46/#47). Run 3 hit a transient network outage during encryption and created no order. Only run 5 (#46/#47, 83/83 checks) counts as the Phase 3 PASS evidence; #44/#45 are not counted.
- Latency in this run depends on the public BSC testnet RPC and the Zama relayer (for example order #46 first input proof took ~181 s to reach `submitting`, and gateway decryptions took ~35 s each); measured timings are recorded above and in the raw JSON. The judge demo replays recorded Phase 2 evidence and makes no chain calls, so it does not depend on relayer latency.
- Test money only: BSC testnet chain 97 with mock USDCMock and cUSDCMock wrapper; not real funds or production hosting. No hosting activation/publishing was done in Phase 3; the site is served locally for proof. Live token revert/partial-transfer injection remains Phase 1 local-mock evidence only. No demo video, X post or submission materials were produced in Phase 3.
