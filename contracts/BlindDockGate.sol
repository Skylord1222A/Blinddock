// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IERC7984Like {
    function decimals() external view returns (uint8);

    function confidentialTransfer(address to, euint64 amount) external returns (euint64);
}

contract BlindDockGate is ZamaMultiChainConfig {
    IERC7984Like public immutable token;
    address public immutable buyer;
    address public immutable supplier;
    address public immutable auditor;
    uint8 public immutable tokenDecimals;

    euint64 public lowestQty;
    euint64 public payment;
    euint64 public transferred;
    bool public executed;

    constructor(address token_, address buyer_, address supplier_, address auditor_) {
        token = IERC7984Like(token_);
        tokenDecimals = IERC7984Like(token_).decimals();
        buyer = buyer_;
        supplier = supplier_;
        auditor = auditor_;
    }

    function run(
        externalEuint64 orderedQty,
        externalEuint64 clerkCount,
        externalEuint64 driverCount,
        externalEuint64 unitPrice,
        bytes calldata inputProof
    ) external {
        require(msg.sender == buyer, "only buyer");
        require(!executed, "already executed");
        executed = true;

        euint64 ordered = FHE.fromExternal(orderedQty, inputProof);
        euint64 clerk = FHE.fromExternal(clerkCount, inputProof);
        euint64 driver = FHE.fromExternal(driverCount, inputProof);
        euint64 price = FHE.fromExternal(unitPrice, inputProof);

        euint64 lowest = FHE.min(FHE.min(ordered, clerk), driver);
        euint64 pay = FHE.mul(lowest, price);

        FHE.allowThis(lowest);
        FHE.allowThis(pay);
        FHE.allow(lowest, buyer);
        FHE.allow(pay, buyer);
        FHE.allow(lowest, supplier);
        FHE.allow(pay, supplier);
        FHE.allow(lowest, auditor);
        FHE.allow(pay, auditor);

        FHE.allowTransient(pay, address(token));
        euint64 sent = token.confidentialTransfer(supplier, pay);

        FHE.allowThis(sent);
        FHE.allow(sent, buyer);
        FHE.allow(sent, supplier);
        FHE.allow(sent, auditor);

        lowestQty = lowest;
        payment = pay;
        transferred = sent;
    }
}
