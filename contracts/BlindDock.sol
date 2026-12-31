// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IERC7984Like {
    function decimals() external view returns (uint8);

    function confidentialTransfer(address to, euint64 amount) external returns (euint64);

    function confidentialTransferFrom(address from, address to, euint64 amount) external returns (euint64);
}

/// @title BlindDock
/// @notice Blind dock receiving against an escrowed purchase order on an ERC-7984 token.
/// Quantities are whole items. Unit price and all token amounts are in token base units.
/// MAX_QTY * MAX_UNIT_PRICE = 1e18, below type(uint64).max.
contract BlindDock is ZamaMultiChainConfig {
    enum Status {
        None,
        FundingPending,
        FailedFunding,
        AwaitingAcceptance,
        AwaitingDispatch,
        CountsPending,
        SettlementPending,
        Settled,
        Disputed,
        Resolved,
        Cancelled,
        ResolutionPending
    }

    struct CreateOrderParams {
        address supplier;
        address clerk;
        address auditor;
        string itemName;
        uint64 acceptDeadline;
        uint64 dispatchDeadline;
        uint64 countDeadline;
        uint64 disputeDeadline;
        bytes32 orderedQty;
        bytes32 unitPrice;
        bytes inputProof;
    }

    struct Order {
        address buyer;
        address supplier;
        address clerk;
        address auditor;
        address driver;
        string itemName;
        Status status;
        uint64 acceptDeadline;
        uint64 dispatchDeadline;
        uint64 countDeadline;
        uint64 disputeDeadline;
        bool clerkSubmitted;
        bool driverSubmitted;
        bool settlementTransfersDone;
        uint8 resolutionType;
        euint64 orderedQty;
        euint64 unitPrice;
        euint64 escrowAmount;
        euint64 billedQty;
        euint64 billable;
        euint64 clerkCount;
        euint64 driverCount;
        euint64 accepted;
        euint64 heldQty;
        euint64 heldAmount;
        euint64 paidOut;
        euint64 refundedOut;
        euint64 payRequest;
        euint64 refundRequest;
        euint64 awardedQty;
        euint64 resolutionToSupplier;
        euint64 resolutionToBuyer;
        euint64 resolutionPaidSupplier;
        euint64 resolutionPaidBuyer;
        ebool fundingFlag;
        ebool settlementFlag;
    }

    struct SettlementWork {
        euint64 accepted;
        euint64 heldQty;
        euint64 payReq;
        euint64 heldReq;
        euint64 refundReq;
        euint64 paidOut;
        euint64 refundedOut;
    }

    uint64 public constant MAX_QTY = 1_000_000;
    uint64 public constant MAX_UNIT_PRICE = 1_000_000_000_000;

    IERC7984Like public immutable token;
    uint8 public immutable tokenDecimals;
    uint256 public orderCount;

    uint256 private _locked = 1;
    mapping(uint256 orderId => Order) private _orders;

    event OrderCreated(
        uint256 indexed orderId,
        address indexed buyer,
        address indexed supplier,
        address clerk,
        address auditor,
        string itemName,
        uint64 acceptDeadline,
        uint64 dispatchDeadline,
        uint64 countDeadline,
        uint64 disputeDeadline
    );
    event FundingFinalized(uint256 indexed orderId, bool funded);
    event SupplierAccepted(
        uint256 indexed orderId,
        address indexed driver,
        address auditor,
        uint64 dispatchDeadline,
        uint64 countDeadline,
        uint64 disputeDeadline
    );
    event Dispatched(uint256 indexed orderId);
    event CountSubmitted(uint256 indexed orderId, uint8 indexed role);
    event SettlementStarted(uint256 indexed orderId);
    event SettlementFinalized(uint256 indexed orderId, bool held);
    event DisputeResolved(uint256 indexed orderId, uint8 indexed resolution);
    event OrderCancelled(uint256 indexed orderId, uint8 indexed reason);
    event RefundRetried(uint256 indexed orderId);

    modifier nonReentrant() {
        require(_locked == 1, "reentrant");
        _locked = 2;
        _;
        _locked = 1;
    }

    constructor(address token_) {
        require(token_ != address(0), "token zero");
        token = IERC7984Like(token_);
        tokenDecimals = IERC7984Like(token_).decimals();
    }

    function createOrder(CreateOrderParams calldata p) external nonReentrant returns (uint256 orderId) {
        require(p.supplier != address(0) && p.clerk != address(0) && p.auditor != address(0), "role zero");
        require(
            p.supplier != msg.sender && p.clerk != msg.sender && p.auditor != msg.sender
                && p.supplier != p.clerk && p.supplier != p.auditor && p.clerk != p.auditor,
            "roles not distinct"
        );
        require(bytes(p.itemName).length > 0 && bytes(p.itemName).length <= 120, "bad item");
        uint64 nowTs = uint64(block.timestamp);
        require(
            p.acceptDeadline > nowTs && p.dispatchDeadline > p.acceptDeadline && p.countDeadline > p.dispatchDeadline
                && p.disputeDeadline > p.countDeadline,
            "bad deadlines"
        );

        orderId = ++orderCount;
        Order storage o = _orders[orderId];
        o.buyer = msg.sender;
        o.supplier = p.supplier;
        o.clerk = p.clerk;
        o.auditor = p.auditor;
        o.itemName = p.itemName;
        o.acceptDeadline = p.acceptDeadline;
        o.dispatchDeadline = p.dispatchDeadline;
        o.countDeadline = p.countDeadline;
        o.disputeDeadline = p.disputeDeadline;

        euint64 ordered = FHE.fromExternal(externalEuint64.wrap(p.orderedQty), p.inputProof);
        euint64 price = FHE.fromExternal(externalEuint64.wrap(p.unitPrice), p.inputProof);

        ebool orderedOk = FHE.and(FHE.gt(ordered, uint64(0)), FHE.le(ordered, MAX_QTY));
        ebool priceOk = FHE.and(FHE.gt(price, uint64(0)), FHE.le(price, MAX_UNIT_PRICE));
        ebool rangeOk = FHE.and(orderedOk, priceOk);
        euint64 safeOrdered = FHE.select(orderedOk, ordered, FHE.asEuint64(0));
        euint64 safePrice = FHE.select(priceOk, price, FHE.asEuint64(0));
        euint64 required = FHE.mul(safeOrdered, safePrice);

        FHE.allowThis(required);
        FHE.allowTransient(required, address(token));
        euint64 transferred = token.confidentialTransferFrom(msg.sender, address(this), required);

        FHE.allowThis(transferred);
        FHE.allowThis(ordered);
        FHE.allowThis(price);
        _allowBoth(o, ordered);
        _allowBoth(o, price);
        _allowBoth(o, transferred);

        ebool fundedOk = FHE.and(rangeOk, FHE.eq(transferred, required));
        FHE.allowThis(fundedOk);
        FHE.makePubliclyDecryptable(fundedOk);

        o.orderedQty = ordered;
        o.unitPrice = price;
        o.escrowAmount = transferred;
        o.fundingFlag = fundedOk;
        o.status = Status.FundingPending;

        _emitOrderCreated(orderId, p);
    }

    function _emitOrderCreated(uint256 orderId, CreateOrderParams calldata p) internal {
        emit OrderCreated(
            orderId,
            msg.sender,
            p.supplier,
            p.clerk,
            p.auditor,
            p.itemName,
            p.acceptDeadline,
            p.dispatchDeadline,
            p.countDeadline,
            p.disputeDeadline
        );
    }

    function finalizeFunding(uint256 orderId, bool funded, bytes calldata decryptionProof) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.FundingPending, "not funding pending");
        _verifyPublicFlag(o.fundingFlag, funded, decryptionProof);

        if (funded) {
            o.status = Status.AwaitingAcceptance;
        } else {
            o.status = Status.FailedFunding;
            euint64 refunded = _send(o.buyer, o.escrowAmount);
            FHE.allow(refunded, o.buyer);
            o.refundedOut = refunded;

            euint64 zero = FHE.asEuint64(0);
            FHE.allowThis(zero);
            o.accepted = zero;
            o.heldQty = zero;
            o.heldAmount = zero;
            o.paidOut = zero;
            _allowBoth(o, zero);
        }
        emit FundingFinalized(orderId, funded);
    }

    function supplierAccept(
        uint256 orderId,
        address driver_,
        address auditor_,
        uint64 dispatchDeadline_,
        uint64 countDeadline_,
        uint64 disputeDeadline_
    ) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.AwaitingAcceptance, "not awaiting acceptance");
        require(msg.sender == o.supplier, "only supplier");
        require(block.timestamp <= o.acceptDeadline, "accept deadline passed");
        require(auditor_ == o.auditor, "auditor mismatch");
        require(
            dispatchDeadline_ == o.dispatchDeadline && countDeadline_ == o.countDeadline
                && disputeDeadline_ == o.disputeDeadline,
            "deadline mismatch"
        );
        require(driver_ != address(0), "driver zero");
        require(
            driver_ != o.buyer && driver_ != o.supplier && driver_ != o.clerk && driver_ != o.auditor,
            "driver duplicates role"
        );

        o.driver = driver_;
        o.status = Status.AwaitingDispatch;
        emit SupplierAccepted(orderId, driver_, auditor_, dispatchDeadline_, countDeadline_, disputeDeadline_);
    }

    function dispatch(uint256 orderId, externalEuint64 billedQty_, bytes calldata inputProof) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.AwaitingDispatch, "not awaiting dispatch");
        require(msg.sender == o.supplier, "only supplier");
        require(block.timestamp <= o.dispatchDeadline, "dispatch deadline passed");

        euint64 billed = FHE.fromExternal(billedQty_, inputProof);
        euint64 billable = FHE.min(o.orderedQty, billed);
        FHE.allowThis(billed);
        FHE.allowThis(billable);
        _allowBoth(o, billed);
        _allowBoth(o, billable);

        o.billedQty = billed;
        o.billable = billable;
        o.status = Status.CountsPending;
        emit Dispatched(orderId);
    }

    function submitClerkCount(uint256 orderId, externalEuint64 count_, bytes calldata inputProof)
        external
        nonReentrant
    {
        Order storage o = _orders[orderId];
        require(o.status == Status.CountsPending, "not counting");
        require(msg.sender == o.clerk, "only clerk");
        require(!o.clerkSubmitted, "clerk already submitted");
        require(block.timestamp <= o.countDeadline, "count deadline passed");

        euint64 count = FHE.fromExternal(count_, inputProof);
        FHE.allowThis(count);
        FHE.allow(count, o.clerk);
        o.clerkCount = count;
        o.clerkSubmitted = true;
        emit CountSubmitted(orderId, 1);
    }

    function submitDriverCount(uint256 orderId, externalEuint64 count_, bytes calldata inputProof)
        external
        nonReentrant
    {
        Order storage o = _orders[orderId];
        require(o.status == Status.CountsPending, "not counting");
        require(msg.sender == o.driver, "only driver");
        require(!o.driverSubmitted, "driver already submitted");
        require(block.timestamp <= o.countDeadline, "count deadline passed");

        euint64 count = FHE.fromExternal(count_, inputProof);
        FHE.allowThis(count);
        FHE.allow(count, o.driver);
        o.driverCount = count;
        o.driverSubmitted = true;
        emit CountSubmitted(orderId, 2);
    }

    function settle(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.CountsPending, "not counting");
        require(o.clerkSubmitted && o.driverSubmitted, "counts missing");
        _settleWithCounts(orderId, o);
    }

    function expireCounts(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.CountsPending, "not counting");
        require(!(o.clerkSubmitted && o.driverSubmitted), "counts present");
        require(block.timestamp > o.countDeadline, "count deadline not passed");

        SettlementWork memory w;
        w.heldQty = o.billable;
        w.heldReq = FHE.mul(w.heldQty, o.unitPrice);
        w.refundReq = FHE.sub(o.escrowAmount, w.heldReq);
        FHE.allowThis(w.heldReq);
        FHE.allowThis(w.refundReq);
        w.refundedOut = _trySend(o.buyer, w.refundReq);

        euint64 zero = _zero();
        o.accepted = zero;
        o.heldQty = w.heldQty;
        o.heldAmount = w.heldReq;
        o.paidOut = zero;
        o.refundedOut = w.refundedOut;
        o.payRequest = zero;
        o.refundRequest = w.refundReq;
        o.settlementTransfersDone = false;
        _setSettlementCompleteFlag(o);
        o.status = Status.SettlementPending;

        _allowBoth(o, zero);
        _allowBoth(o, w.heldQty);
        _allowBoth(o, w.heldReq);
        _allowBoth(o, w.refundedOut);
        emit SettlementStarted(orderId);
    }

    function retrySettlementTransfers(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.SettlementPending, "settlement not pending");
        require(!o.settlementTransfersDone, "transfers done");

        euint64 outstandingPay = FHE.sub(o.payRequest, o.paidOut);
        euint64 outstandingRefund = FHE.sub(o.refundRequest, o.refundedOut);
        euint64 movedPay = _trySend(o.supplier, outstandingPay);
        euint64 movedRefund = _trySend(o.buyer, outstandingRefund);
        euint64 newPaidOut = FHE.add(o.paidOut, movedPay);
        euint64 newRefundedOut = FHE.add(o.refundedOut, movedRefund);
        FHE.allowThis(newPaidOut);
        FHE.allowThis(newRefundedOut);
        _allowBoth(o, newPaidOut);
        _allowBoth(o, newRefundedOut);
        o.paidOut = newPaidOut;
        o.refundedOut = newRefundedOut;
        _setSettlementCompleteFlag(o);
    }

    function finalizeSettlementTransfers(uint256 orderId, bool complete, bytes calldata decryptionProof)
        external
        nonReentrant
    {
        Order storage o = _orders[orderId];
        require(o.status == Status.SettlementPending, "settlement not pending");
        require(!o.settlementTransfersDone, "transfers done");
        _verifyPublicFlag(o.settlementFlag, complete, decryptionProof);
        require(complete, "transfers incomplete");
        o.settlementTransfersDone = true;

        ebool heldFlag = FHE.gt(o.heldAmount, uint64(0));
        FHE.allowThis(heldFlag);
        FHE.makePubliclyDecryptable(heldFlag);
        o.settlementFlag = heldFlag;
    }

    function finalizeSettlement(uint256 orderId, bool held, bytes calldata decryptionProof) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.SettlementPending, "settlement not pending");
        require(o.settlementTransfersDone, "transfers not done");
        _verifyPublicFlag(o.settlementFlag, held, decryptionProof);

        if (held) {
            o.status = Status.Disputed;
            _grantAuditorDisputed(o);
        } else {
            o.status = Status.Settled;
        }
        emit SettlementFinalized(orderId, held);
    }

    function supplierAcceptHeld(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.Disputed, "not disputed");
        require(msg.sender == o.supplier, "only supplier");
        require(block.timestamp <= o.disputeDeadline, "dispute deadline passed");

        euint64 zero = _zero();
        o.awardedQty = zero;
        o.resolutionToSupplier = zero;
        o.resolutionToBuyer = o.heldAmount;
        o.resolutionType = 1;
        o.resolutionPaidSupplier = zero;
        o.resolutionPaidBuyer = _trySend(o.buyer, o.heldAmount);
        _setResolutionCompleteFlag(o);
        o.status = Status.ResolutionPending;
        _allowDisputeResult(o, zero);
        _allowDisputeResult(o, o.heldAmount);
    }

    function auditorAward(uint256 orderId, externalEuint64 awardQty_, bytes calldata inputProof)
        external
        nonReentrant
    {
        Order storage o = _orders[orderId];
        require(o.status == Status.Disputed, "not disputed");
        require(msg.sender == o.auditor, "only auditor");
        require(block.timestamp <= o.disputeDeadline, "dispute deadline passed");

        euint64 awardQty = FHE.fromExternal(awardQty_, inputProof);
        FHE.allowThis(awardQty);
        FHE.allow(awardQty, o.auditor);
        euint64 awardedQty = FHE.min(awardQty, o.heldQty);
        euint64 supplierTarget = FHE.mul(awardedQty, o.unitPrice);
        euint64 buyerTarget = FHE.sub(o.heldAmount, supplierTarget);
        FHE.allowThis(awardedQty);
        FHE.allowThis(supplierTarget);
        FHE.allowThis(buyerTarget);

        o.awardedQty = awardedQty;
        o.resolutionToSupplier = supplierTarget;
        o.resolutionToBuyer = buyerTarget;
        o.resolutionType = 2;
        o.resolutionPaidSupplier = _trySend(o.supplier, supplierTarget);
        o.resolutionPaidBuyer = _trySend(o.buyer, buyerTarget);
        _setResolutionCompleteFlag(o);
        o.status = Status.ResolutionPending;
        _allowDisputeResult(o, awardedQty);
        _allowDisputeResult(o, supplierTarget);
        _allowDisputeResult(o, buyerTarget);
    }

    function resolveAuditorTimeout(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.Disputed, "not disputed");
        require(block.timestamp > o.disputeDeadline, "dispute deadline not passed");

        euint64 supplierTarget = FHE.div(o.heldAmount, uint64(2));
        euint64 buyerTarget = FHE.sub(o.heldAmount, supplierTarget);
        FHE.allowThis(supplierTarget);
        FHE.allowThis(buyerTarget);
        euint64 zero = _zero();

        o.awardedQty = zero;
        o.resolutionToSupplier = supplierTarget;
        o.resolutionToBuyer = buyerTarget;
        o.resolutionType = 3;
        o.resolutionPaidSupplier = _trySend(o.supplier, supplierTarget);
        o.resolutionPaidBuyer = _trySend(o.buyer, buyerTarget);
        _setResolutionCompleteFlag(o);
        o.status = Status.ResolutionPending;
        _allowDisputeResult(o, zero);
        _allowDisputeResult(o, supplierTarget);
        _allowDisputeResult(o, buyerTarget);
    }

    function retryResolution(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.ResolutionPending, "resolution not pending");

        euint64 outstandingSupplier = FHE.sub(o.resolutionToSupplier, o.resolutionPaidSupplier);
        euint64 outstandingBuyer = FHE.sub(o.resolutionToBuyer, o.resolutionPaidBuyer);
        euint64 newPaidSupplier = FHE.add(o.resolutionPaidSupplier, _trySend(o.supplier, outstandingSupplier));
        euint64 newPaidBuyer = FHE.add(o.resolutionPaidBuyer, _trySend(o.buyer, outstandingBuyer));
        FHE.allowThis(newPaidSupplier);
        FHE.allowThis(newPaidBuyer);
        o.resolutionPaidSupplier = newPaidSupplier;
        o.resolutionPaidBuyer = newPaidBuyer;
        _setResolutionCompleteFlag(o);
    }

    function finalizeResolution(uint256 orderId, bool complete, bytes calldata decryptionProof)
        external
        nonReentrant
    {
        Order storage o = _orders[orderId];
        require(o.status == Status.ResolutionPending, "resolution not pending");
        _verifyPublicFlag(o.settlementFlag, complete, decryptionProof);
        require(complete, "resolution incomplete");
        o.status = Status.Resolved;
        emit DisputeResolved(orderId, o.resolutionType);
    }

    function cancelUnaccepted(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.AwaitingAcceptance, "not awaiting acceptance");
        require(block.timestamp > o.acceptDeadline, "accept deadline not passed");
        _cancelWithRefund(orderId, o, 1);
    }

    function refundUndispatched(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.AwaitingDispatch, "not awaiting dispatch");
        require(block.timestamp > o.dispatchDeadline, "dispatch deadline not passed");
        _cancelWithRefund(orderId, o, 2);
    }

    function retryRefund(uint256 orderId) external nonReentrant {
        Order storage o = _orders[orderId];
        require(o.status == Status.Cancelled || o.status == Status.FailedFunding, "not refundable");
        euint64 outstanding = FHE.sub(o.escrowAmount, o.refundedOut);
        euint64 retried = _send(o.buyer, outstanding);
        euint64 total = FHE.add(o.refundedOut, retried);
        FHE.allowThis(total);
        FHE.allow(total, o.buyer);
        o.refundedOut = total;
        emit RefundRetried(orderId);
    }

    function _settleWithCounts(uint256 orderId, Order storage o) internal {
        SettlementWork memory w;
        (w.accepted, w.heldQty) = _computeAcceptedAndHeld(o);
        w.payReq = FHE.mul(w.accepted, o.unitPrice);
        w.heldReq = FHE.mul(w.heldQty, o.unitPrice);
        w.refundReq = FHE.sub(FHE.sub(o.escrowAmount, w.payReq), w.heldReq);
        FHE.allowThis(w.payReq);
        FHE.allowThis(w.heldReq);
        FHE.allowThis(w.refundReq);
        w.paidOut = _trySend(o.supplier, w.payReq);
        w.refundedOut = _trySend(o.buyer, w.refundReq);

        o.accepted = w.accepted;
        o.heldQty = w.heldQty;
        o.heldAmount = w.heldReq;
        o.paidOut = w.paidOut;
        o.refundedOut = w.refundedOut;
        o.payRequest = w.payReq;
        o.refundRequest = w.refundReq;
        o.settlementTransfersDone = false;
        _setSettlementCompleteFlag(o);
        o.status = Status.SettlementPending;

        _allowBoth(o, w.accepted);
        _allowBoth(o, w.heldQty);
        _allowBoth(o, w.heldReq);
        _allowBoth(o, w.paidOut);
        _allowBoth(o, w.refundedOut);
        emit SettlementStarted(orderId);
    }

    function _computeAcceptedAndHeld(Order storage o) internal returns (euint64 accepted, euint64 heldQty) {
        euint64 lowest = FHE.min(o.clerkCount, o.driverCount);
        accepted = FHE.min(o.billable, lowest);
        euint64 highest = FHE.max(o.clerkCount, o.driverCount);
        euint64 upper = FHE.min(o.billable, highest);
        heldQty = FHE.sub(upper, accepted);
        FHE.allowThis(accepted);
        FHE.allowThis(heldQty);
    }

    function _cancelWithRefund(uint256 orderId, Order storage o, uint8 reason) internal {
        euint64 refunded = _send(o.buyer, o.escrowAmount);
        FHE.allow(refunded, o.buyer);
        o.refundedOut = refunded;
        euint64 zero = FHE.asEuint64(0);
        FHE.allowThis(zero);
        o.accepted = zero;
        o.heldQty = zero;
        o.heldAmount = zero;
        o.paidOut = zero;
        o.status = Status.Cancelled;
        _allowBoth(o, zero);
        emit OrderCancelled(orderId, reason);
    }

    function _zero() internal returns (euint64 zero) {
        zero = FHE.asEuint64(0);
        FHE.allowThis(zero);
    }

    function _setSettlementCompleteFlag(Order storage o) internal {
        ebool payComplete = FHE.eq(o.paidOut, o.payRequest);
        ebool refundComplete = FHE.eq(o.refundedOut, o.refundRequest);
        ebool flag = FHE.and(payComplete, refundComplete);
        FHE.allowThis(flag);
        FHE.makePubliclyDecryptable(flag);
        o.settlementFlag = flag;
    }

    function _setResolutionCompleteFlag(Order storage o) internal {
        ebool supplierComplete = FHE.eq(o.resolutionPaidSupplier, o.resolutionToSupplier);
        ebool buyerComplete = FHE.eq(o.resolutionPaidBuyer, o.resolutionToBuyer);
        ebool flag = FHE.and(supplierComplete, buyerComplete);
        FHE.allowThis(flag);
        FHE.makePubliclyDecryptable(flag);
        o.settlementFlag = flag;
    }

    function _send(address to, euint64 amount) internal returns (euint64 sent) {
        FHE.allowThis(amount);
        FHE.allowTransient(amount, address(token));
        sent = token.confidentialTransfer(to, amount);
        FHE.allowThis(sent);
    }

    function _trySend(address to, euint64 amount) internal returns (euint64 sent) {
        FHE.allowThis(amount);
        FHE.allowTransient(amount, address(token));
        try token.confidentialTransfer(to, amount) returns (euint64 moved) {
            FHE.allowThis(moved);
            sent = moved;
        } catch {
            sent = _zero();
        }
    }

    function _allowBoth(Order storage o, euint64 value) internal {
        FHE.allow(value, o.buyer);
        FHE.allow(value, o.supplier);
    }

    function _allowDisputeResult(Order storage o, euint64 value) internal {
        FHE.allow(value, o.buyer);
        FHE.allow(value, o.supplier);
        FHE.allow(value, o.auditor);
    }

    function _grantAuditorDisputed(Order storage o) internal {
        FHE.allow(o.orderedQty, o.auditor);
        FHE.allow(o.unitPrice, o.auditor);
        FHE.allow(o.billedQty, o.auditor);
        FHE.allow(o.billable, o.auditor);
        FHE.allow(o.heldQty, o.auditor);
        FHE.allow(o.heldAmount, o.auditor);
        FHE.allow(o.accepted, o.auditor);
        if (o.clerkSubmitted) FHE.allow(o.clerkCount, o.auditor);
        if (o.driverSubmitted) FHE.allow(o.driverCount, o.auditor);
    }

    function _verifyPublicFlag(ebool flag, bool value, bytes calldata decryptionProof) internal {
        require(FHE.isPubliclyDecryptable(flag), "flag not public");
        bytes32[] memory handles = new bytes32[](1);
        handles[0] = ebool.unwrap(flag);
        bytes memory proof = decryptionProof;
        FHE.checkSignatures(handles, abi.encode(value), proof);
    }

    function getOrderParties(uint256 orderId)
        external
        view
        returns (address buyer, address supplier, address clerk, address auditor, address driver)
    {
        Order storage o = _orders[orderId];
        return (o.buyer, o.supplier, o.clerk, o.auditor, o.driver);
    }

    function getOrderTerms(uint256 orderId)
        external
        view
        returns (
            string memory itemName,
            uint8 status,
            uint64 acceptDeadline,
            uint64 dispatchDeadline,
            uint64 countDeadline,
            uint64 disputeDeadline
        )
    {
        Order storage o = _orders[orderId];
        return (
            o.itemName,
            uint8(o.status),
            o.acceptDeadline,
            o.dispatchDeadline,
            o.countDeadline,
            o.disputeDeadline
        );
    }

    function getOrderHandle(uint256 orderId, uint8 kind) external view returns (bytes32) {
        Order storage o = _orders[orderId];
        if (kind == 0) return euint64.unwrap(o.orderedQty);
        if (kind == 1) return euint64.unwrap(o.unitPrice);
        if (kind == 2) return euint64.unwrap(o.escrowAmount);
        if (kind == 3) return euint64.unwrap(o.billedQty);
        if (kind == 4) return euint64.unwrap(o.billable);
        if (kind == 5) return euint64.unwrap(o.clerkCount);
        if (kind == 6) return euint64.unwrap(o.driverCount);
        if (kind == 7) return euint64.unwrap(o.accepted);
        if (kind == 8) return euint64.unwrap(o.heldQty);
        if (kind == 9) return euint64.unwrap(o.heldAmount);
        if (kind == 10) return euint64.unwrap(o.paidOut);
        if (kind == 11) return euint64.unwrap(o.refundedOut);
        if (kind == 12) return euint64.unwrap(o.awardedQty);
        if (kind == 13) return euint64.unwrap(o.resolutionToSupplier);
        if (kind == 14) return euint64.unwrap(o.resolutionToBuyer);
        if (kind == 15) return ebool.unwrap(o.fundingFlag);
        if (kind == 16) return ebool.unwrap(o.settlementFlag);
        revert("bad kind");
    }
}
