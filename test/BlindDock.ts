/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/restrict-template-expressions */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';
import { deployDock, K, MAX_QTY, MAX_UNIT_PRICE, addressOf } from '../test-harness/BlindDockHarness.js';

const realDateNow = Date.now.bind(Date);
Date.now = () => realDateNow() - 3_600_000;

const STATUS = {
  fundingPending: 1,
  failedFunding: 2,
  awaitingAcceptance: 3,
  awaitingDispatch: 4,
  countsPending: 5,
  settlementPending: 6,
  settled: 7,
  disputed: 8,
  resolved: 9,
  cancelled: 10,
  resolutionPending: 11,
} as const;

void describe('BlindDock local mock suite (NOT live evidence)', async function () {
  const connection = await network.create();
  const dock = await deployDock(connection);
  const { wallets } = dock;

  const statusOf = async (orderId: bigint) => (await dock.readTerms(orderId)).status;

  void it('settles an exact count and enforces duplicate/role/state guards', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    assert.equal(created.funded, true);
    assert.equal(await statusOf(created.orderId), STATUS.awaitingAcceptance);

    await dock.acceptOrder(created.orderId);
    assert.equal(await statusOf(created.orderId), STATUS.awaitingDispatch);

    await dock.dispatchOrder(created.orderId, 100n);
    await dock.expectRevert(() => dock.dispatchOrder(created.orderId, 100n), 'duplicate dispatch');
    assert.equal(await statusOf(created.orderId), STATUS.countsPending);

    await dock.submitClerkCount(created.orderId, 100n);
    await dock.expectRevert(() => dock.submitClerkCount(created.orderId, 100n), 'duplicate clerk count');
    await dock.expectRevert(
      () => dock.submitClerkCount(created.orderId, 99n, wallets.driver),
      'wrong wallet clerk count',
    );
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([created.orderId])),
      'settle missing count',
    );
    await dock.submitDriverCount(created.orderId, 100n);
    await dock.expectRevert(() => dock.submitDriverCount(created.orderId, 99n), 'duplicate driver count');

    const held = await dock.finishSettlement(created.orderId);
    assert.equal(held, false);
    assert.equal(await statusOf(created.orderId), STATUS.settled);
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([created.orderId])),
      'double settle',
    );
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.finalizeSettlement([created.orderId, false, '0x'])),
      'replay finalize settlement',
    );

    assert.equal(await dock.decryptAs(created.orderId, K.accepted, wallets.buyer), 100n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldQty, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 1_000_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 0n);

    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 1_000_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -1_000_000_000n);
  });

  void it('settles an agreed shortage as fully settled with unused escrow refunded', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.submitDriverCount(created.orderId, 92n);
    assert.equal(await dock.finishSettlement(created.orderId), false);
    assert.equal(await statusOf(created.orderId), STATUS.settled);
    assert.equal(await dock.decryptAs(created.orderId, K.accepted, wallets.buyer), 92n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldQty, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 920_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 80_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -920_000_000n);
  });

  void it('holds only the disputed difference for counts 92/95 and supplier accepts held', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.submitDriverCount(created.orderId, 95n);
    assert.equal(await dock.finishSettlement(created.orderId), true);
    assert.equal(await statusOf(created.orderId), STATUS.disputed);

    assert.equal(await dock.decryptAs(created.orderId, K.accepted, wallets.buyer), 92n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldQty, wallets.buyer), 3n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer), 30_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 920_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 50_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.clerk, wallets.auditor), 92n);
    assert.equal(await dock.decryptAs(created.orderId, K.driver, wallets.auditor), 95n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.auditor), 30_000_000n);
    assert.equal((await dock.tryDecryptAs(created.orderId, K.paidOut, wallets.auditor)).ok, false);
    assert.equal((await dock.tryDecryptAs(created.orderId, K.refundedOut, wallets.auditor)).ok, false);

    await dock.resolveSupplierAccept(created.orderId);
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 30_000_000n);
    await dock.expectRevert(
      () => dock.resolveAuditorAward(created.orderId, 95n),
      'auditor award after supplier accepted held',
    );
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -920_000_000n);
  });

  void it('handles missing driver count: holds billable, never uses single count, auditor awards 92', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([created.orderId])),
      'settle with single count',
    );
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.expireCounts([created.orderId])),
      'expire counts before deadline',
    );
    await dock.advanceTo(created.deadlines.countDeadline);
    assert.equal(await dock.finishSettlement(created.orderId, { expire: true }), true);
    assert.equal(await statusOf(created.orderId), STATUS.disputed);

    assert.equal(await dock.decryptAs(created.orderId, K.accepted, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldQty, wallets.buyer), 100n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer), 1_000_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 0n);

    assert.equal(await dock.decryptAs(created.orderId, K.clerk, wallets.auditor), 92n);
    assert.equal(await dock.decryptAs(created.orderId, K.billable, wallets.auditor), 100n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.auditor), 1_000_000_000n);
    assert.equal((await dock.tryDecryptAs(created.orderId, K.driver, wallets.auditor)).ok, false);

    await dock.resolveAuditorAward(created.orderId, 92n);
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.buyer), 92n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 920_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 80_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.auditor), 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -920_000_000n);
  });

  void it('handles missing both counts: refunds unbilled escrow, holds billable, auditor awards', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 80n);
    await dock.advanceTo(created.deadlines.countDeadline);
    assert.equal(await dock.finishSettlement(created.orderId, { expire: true }), true);
    assert.equal(await statusOf(created.orderId), STATUS.disputed);

    assert.equal(await dock.decryptAs(created.orderId, K.accepted, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.billed, wallets.auditor), 80n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldQty, wallets.auditor), 80n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.auditor), 800_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 200_000_000n);

    await dock.resolveAuditorAward(created.orderId, 50n);
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.buyer), 50n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 500_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 300_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 500_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -500_000_000n);
  });

  void it('auditor timeout splits held 50/50 with odd base unit to buyer and expires actions first', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 1n, unitPrice: 3n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 1n);
    await dock.submitClerkCount(created.orderId, 1n);
    await dock.submitDriverCount(created.orderId, 0n);
    assert.equal(await dock.finishSettlement(created.orderId), true);
    assert.equal(await statusOf(created.orderId), STATUS.disputed);
    assert.equal(await dock.decryptAs(created.orderId, K.accepted, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldQty, wallets.buyer), 1n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer), 3n);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 0n);

    await dock.expectRevert(() => dock.resolveAuditorTimeout(created.orderId), 'timeout before deadline');
    await dock.expectRevert(
      () => dock.dockFor(wallets.outsider).then((c: any) => c.write.supplierAcceptHeld([created.orderId])),
      'wrong wallet supplier accept held',
    );

    await dock.advanceTo(created.deadlines.disputeDeadline);
    await dock.expectRevert(
      () => dock.dockFor(wallets.supplier).then((c: any) => c.write.supplierAcceptHeld([created.orderId])),
      'supplier accept held after dispute deadline',
    );
    await dock.resolveAuditorTimeout(created.orderId, wallets.outsider);
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 1n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 2n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 1n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -1n);
  });

  void it('refunds full escrow when supplier never accepts or never dispatches, and retryRefund is idempotent', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);

    const unaccepted = await dock.createAndFinalize({
      orderedQty: 10n,
      unitPrice: 10_000_000n,
      acceptIn: 30,
      dispatchIn: 60,
      countIn: 90,
      disputeIn: 120,
    });
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.cancelUnaccepted([unaccepted.orderId])),
      'cancel before accept deadline',
    );
    await dock.advanceTo(unaccepted.deadlines.acceptDeadline);
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.cancelUnaccepted([unaccepted.orderId]));
    assert.equal(await statusOf(unaccepted.orderId), STATUS.cancelled);
    assert.equal(await dock.decryptAs(unaccepted.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(unaccepted.orderId, K.refundedOut, wallets.buyer), 100_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, 0n);
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryRefund([unaccepted.orderId]));
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, 0n);
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.cancelUnaccepted([unaccepted.orderId])),
      'double cancel',
    );

    const undispatched = await dock.createAndFinalize({
      orderedQty: 10n,
      unitPrice: 10_000_000n,
      acceptIn: 30,
      dispatchIn: 60,
      countIn: 90,
      disputeIn: 120,
    });
    await dock.acceptOrder(undispatched.orderId);
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.refundUndispatched([undispatched.orderId])),
      'refund before dispatch deadline',
    );
    await dock.advanceTo(undispatched.deadlines.dispatchDeadline);
    await dock.expectRevert(() => dock.dispatchOrder(undispatched.orderId, 10n), 'dispatch after deadline');
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.refundUndispatched([undispatched.orderId]));
    assert.equal(await statusOf(undispatched.orderId), STATUS.cancelled);
    assert.equal(await dock.decryptAs(undispatched.orderId, K.refundedOut, wallets.buyer), 100_000_000n);
    const buyerMid = await dock.decryptBalance(wallets.buyer);
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryRefund([undispatched.orderId]));
    assert.equal(await dock.decryptBalance(wallets.buyer), buyerMid);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 0n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, 0n);
  });

  void it('handles zero-value transfers and overbilled settlement', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);

    const zero = await dock.createAndFinalize({ orderedQty: 10n, unitPrice: 10_000_000n });
    await dock.acceptOrder(zero.orderId);
    await dock.dispatchOrder(zero.orderId, 0n);
    await dock.submitClerkCount(zero.orderId, 0n);
    await dock.submitDriverCount(zero.orderId, 0n);
    assert.equal(await dock.finishSettlement(zero.orderId), false);
    assert.equal(await statusOf(zero.orderId), STATUS.settled);
    assert.equal(await dock.decryptAs(zero.orderId, K.accepted, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(zero.orderId, K.heldAmount, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(zero.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(zero.orderId, K.refundedOut, wallets.buyer), 100_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 0n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, 0n);

    const over = await dock.createAndFinalize({ orderedQty: 10n, unitPrice: 10_000_000n });
    await dock.acceptOrder(over.orderId);
    await dock.dispatchOrder(over.orderId, 100n);
    await dock.submitClerkCount(over.orderId, 10n);
    await dock.submitDriverCount(over.orderId, 10n);
    assert.equal(await dock.finishSettlement(over.orderId), false);
    assert.equal(await dock.decryptAs(over.orderId, K.billable, wallets.buyer), 10n);
    assert.equal(await dock.decryptAs(over.orderId, K.accepted, wallets.buyer), 10n);
    assert.equal(await dock.decryptAs(over.orderId, K.paidOut, wallets.buyer), 100_000_000n);
    assert.equal(await dock.decryptAs(over.orderId, K.refundedOut, wallets.buyer), 0n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 100_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -100_000_000n);
  });

  void it('rejects underfunded orders as explicit failed funding without touching other escrow', async function () {
    const poorBefore = await dock.decryptBalance(wallets.poorBuyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const poor = await dock.createOrder({ caller: wallets.poorBuyer, orderedQty: 100n, unitPrice: 10_000_000n });
    assert.equal(await dock.finalizeFunding(poor.orderId, wallets.poorBuyer), false);
    assert.equal(await statusOf(poor.orderId), STATUS.failedFunding);
    assert.equal(await dock.decryptBalance(wallets.poorBuyer), poorBefore);
    assert.equal(await dock.decryptBalance(wallets.supplier), supplierBefore);
    assert.equal(await dock.decryptAs(poor.orderId, K.paidOut, wallets.poorBuyer), 0n);
    await dock.expectRevert(
      () => dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([poor.orderId])),
      'settle failed funding',
    );
    await dock.dockFor(wallets.poorBuyer).then((c: any) => c.write.retryRefund([poor.orderId]));
    assert.equal(await dock.decryptBalance(wallets.poorBuyer), poorBefore);

    const valid = await dock.createAndFinalize({ orderedQty: 10n, unitPrice: 10_000_000n });
    await dock.acceptOrder(valid.orderId);
    await dock.dispatchOrder(valid.orderId, 10n);
    await dock.submitClerkCount(valid.orderId, 10n);
    await dock.submitDriverCount(valid.orderId, 10n);
    assert.equal(await dock.finishSettlement(valid.orderId), false);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 100_000_000n);
  });

  void it('rejects out-of-range quantity and price as failed funding', async function () {
    const invalidCases: [bigint, bigint][] = [
      [0n, 10_000_000n],
      [100n, 0n],
      [MAX_QTY + 1n, 10_000_000n],
      [100n, MAX_UNIT_PRICE + 1n],
    ];
    for (const [orderedQty, unitPrice] of invalidCases) {
      const buyerBefore = await dock.decryptBalance(wallets.buyer);
      const supplierBefore = await dock.decryptBalance(wallets.supplier);
      const created = await dock.createOrder({ orderedQty, unitPrice });
      assert.equal(await dock.finalizeFunding(created.orderId), false);
      assert.equal(await statusOf(created.orderId), STATUS.failedFunding);
      assert.equal(await dock.decryptBalance(wallets.buyer), buyerBefore);
      assert.equal(await dock.decryptBalance(wallets.supplier), supplierBefore);
    }
  });

  void it('enforces operator prerequisite and create/accept guards', async function () {
    const noOperator = wallets.outsider;
    await dock.token.write.mint([addressOf(noOperator), 10_000_000_000n]);
    await dock.expectRevert(
      () => dock.createOrder({ caller: noOperator, orderedQty: 10n, unitPrice: 10_000_000n }),
      'buyer without operator approval',
    );

    await dock.expectRevert(
      () => dock.createOrder({ orderedQty: 10n, unitPrice: 10_000_000n, supplier: wallets.buyer }),
      'buyer equals supplier',
    );
    await dock.expectRevert(
      () =>
        dock.createOrder({
          orderedQty: 10n,
          unitPrice: 10_000_000n,
          acceptIn: 100,
          dispatchIn: 100,
          countIn: 200,
          disputeIn: 300,
        }),
      'non-increasing deadlines',
    );

    const created = await dock.createAndFinalize({
      orderedQty: 10n,
      unitPrice: 10_000_000n,
      acceptIn: 30,
      dispatchIn: 60,
      countIn: 90,
      disputeIn: 120,
    });
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) =>
            c.write.supplierAccept([
              created.orderId,
              addressOf(wallets.driver),
              addressOf(wallets.auditor),
              created.deadlines.dispatchDeadline,
              created.deadlines.countDeadline,
              created.deadlines.disputeDeadline,
            ]),
          ),
      'buyer cannot accept',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.supplier)
          .then((c: any) =>
            c.write.supplierAccept([
              created.orderId,
              addressOf(wallets.driver),
              addressOf(wallets.driver),
              created.deadlines.dispatchDeadline,
              created.deadlines.countDeadline,
              created.deadlines.disputeDeadline,
            ]),
          ),
      'auditor mismatch',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.supplier)
          .then((c: any) =>
            c.write.supplierAccept([
              created.orderId,
              addressOf(wallets.buyer),
              addressOf(wallets.auditor),
              created.deadlines.dispatchDeadline,
              created.deadlines.countDeadline,
              created.deadlines.disputeDeadline,
            ]),
          ),
      'driver duplicates role',
    );
    await dock.advanceTo(created.deadlines.acceptDeadline);
    await dock.expectRevert(() => dock.acceptOrder(created.orderId), 'accept after deadline');
  });

  void it('verifies KMS proofs for funding and settlement flags and rejects bad proofs', async function () {
    const created = await dock.createOrder({
      orderedQty: 10n,
      unitPrice: 10_000_000n,
      acceptIn: 30,
      dispatchIn: 60,
      countIn: 90,
      disputeIn: 120,
    });
    const fundingHandle = await dock.getHandle(created.orderId, K.fundingFlag);
    const funding = await dock.decryptPublicBool(fundingHandle);
    assert.equal(funding.value, true);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) => c.write.finalizeFunding([created.orderId, true, '0x' + '00'.repeat(654)])),
      'bad funding proof',
    );
    await dock.expectRevert(
      () =>
        dock.dockFor(wallets.buyer).then((c: any) => c.write.finalizeFunding([created.orderId, false, funding.proof])),
      'wrong funding value',
    );

    const second = await dock.createOrder({
      orderedQty: 10n,
      unitPrice: 10_000_000n,
      acceptIn: 30,
      dispatchIn: 60,
      countIn: 90,
      disputeIn: 120,
    });
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) => c.write.finalizeFunding([second.orderId, funding.value, funding.proof])),
      'proof from another order handle',
    );
    await dock
      .dockFor(wallets.buyer)
      .then((c: any) => c.write.finalizeFunding([created.orderId, funding.value, funding.proof]));
    await dock.finalizeFunding(second.orderId);

    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 10n);
    await dock.submitClerkCount(created.orderId, 10n);
    await dock.submitDriverCount(created.orderId, 10n);
    await dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([created.orderId]));
    const completionHandle = await dock.getHandle(created.orderId, K.settlementFlag);
    const completion = await dock.decryptPublicBool(completionHandle);
    assert.equal(completion.value, true);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) => c.write.finalizeSettlementTransfers([created.orderId, false, completion.proof])),
      'wrong transfers value',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) =>
            c.write.finalizeSettlementTransfers([created.orderId, true, '0x' + '00'.repeat(654)]),
          ),
      'bad transfers proof',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) => c.write.finalizeSettlement([created.orderId, true, completion.proof])),
      'settlement before transfers done',
    );
    await dock
      .dockFor(wallets.buyer)
      .then((c: any) =>
        c.write.finalizeSettlementTransfers([created.orderId, completion.value, completion.proof]),
      );

    const settlementHandle = await dock.getHandle(created.orderId, K.settlementFlag);
    const settlement = await dock.decryptPublicBool(settlementHandle);
    assert.equal(settlement.value, false);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) => c.write.finalizeSettlement([created.orderId, true, settlement.proof])),
      'wrong settlement value',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.buyer)
          .then((c: any) => c.write.finalizeSettlement([created.orderId, false, '0x' + '00'.repeat(654)])),
      'bad settlement proof',
    );
    await dock
      .dockFor(wallets.buyer)
      .then((c: any) => c.write.finalizeSettlement([created.orderId, settlement.value, settlement.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.settled);
  });

  void it('keeps minimum ACL per role before and after a dispute', async function () {
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.submitDriverCount(created.orderId, 95n);

    assert.equal(await dock.tryDecryptAs(created.orderId, K.ordered, wallets.clerk).then((r: any) => r.ok), false);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.price, wallets.clerk).then((r: any) => r.ok), false);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.billable, wallets.clerk).then((r: any) => r.ok), false);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.driver, wallets.clerk).then((r: any) => r.ok), false);
    assert.equal(await dock.decryptAs(created.orderId, K.clerk, wallets.clerk), 92n);

    assert.equal(await dock.tryDecryptAs(created.orderId, K.ordered, wallets.driver).then((r: any) => r.ok), false);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.clerk, wallets.driver).then((r: any) => r.ok), false);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.billed, wallets.driver).then((r: any) => r.ok), false);
    assert.equal(await dock.decryptAs(created.orderId, K.driver, wallets.driver), 95n);

    for (const kind of [K.clerk, K.driver]) {
      assert.equal(await dock.tryDecryptAs(created.orderId, kind, wallets.buyer).then((r: any) => r.ok), false);
      assert.equal(await dock.tryDecryptAs(created.orderId, kind, wallets.supplier).then((r: any) => r.ok), false);
    }
    assert.equal(await dock.decryptAs(created.orderId, K.ordered, wallets.buyer), 100n);
    assert.equal(await dock.decryptAs(created.orderId, K.billed, wallets.supplier), 100n);

    for (const kind of [K.ordered, K.price, K.clerk, K.driver, K.billable]) {
      assert.equal(await dock.tryDecryptAs(created.orderId, kind, wallets.auditor).then((r: any) => r.ok), false);
      assert.equal(await dock.tryDecryptAs(created.orderId, kind, wallets.outsider).then((r: any) => r.ok), false);
    }

    await dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([created.orderId]));
    const completion = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(completion.value, true);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.heldAmount, wallets.auditor).then((r: any) => r.ok), false);
    await dock
      .dockFor(wallets.buyer)
      .then((c: any) =>
        c.write.finalizeSettlementTransfers([created.orderId, completion.value, completion.proof]),
      );
    const settlement = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(settlement.value, true);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.heldAmount, wallets.auditor).then((r: any) => r.ok), false);
    await dock
      .dockFor(wallets.buyer)
      .then((c: any) => c.write.finalizeSettlement([created.orderId, settlement.value, settlement.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.disputed);

    for (const kind of [
      K.ordered,
      K.price,
      K.billed,
      K.billable,
      K.clerk,
      K.driver,
      K.accepted,
      K.heldQty,
      K.heldAmount,
    ]) {
      assert.equal(
        await dock.tryDecryptAs(created.orderId, kind, wallets.auditor).then((r: any) => r.ok),
        true,
        `auditor should decrypt kind ${kind}`,
      );
    }
    for (const kind of [K.paidOut, K.refundedOut]) {
      assert.equal(await dock.tryDecryptAs(created.orderId, kind, wallets.auditor).then((r: any) => r.ok), false);
    }
    assert.equal(await dock.tryDecryptAs(created.orderId, K.price, wallets.clerk).then((r: any) => r.ok), false);
    assert.equal(await dock.tryDecryptAs(created.orderId, K.heldAmount, wallets.clerk).then((r: any) => r.ok), false);
    assert.equal(
      await dock.tryDecryptAs(created.orderId, K.heldAmount, wallets.outsider).then((r: any) => r.ok),
      false,
    );
    assert.equal(await dock.tryDecryptAs(created.orderId, K.clerk, wallets.buyer).then((r: any) => r.ok), false);
    await dock.resolveAuditorAward(created.orderId, 92n);
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.auditor), 3n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.auditor), 30_000_000n);
  });

  void it('retries failed settlement supplier pay, blocks premature finalization, and never double pays', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.submitDriverCount(created.orderId, 95n);
    const parties = await dock.readParties(created.orderId);

    await dock.setTransferFailure(1, 1, parties.supplier);
    await dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.settlementPending);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 50_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 0n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -950_000_000n);

    const incomplete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(incomplete.value, false);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeSettlementTransfers([created.orderId, false, incomplete.proof])),
      'incomplete transfers',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeSettlementTransfers([created.orderId, true, incomplete.proof])),
      'incomplete transfers wrong bool',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeSettlement([created.orderId, false, incomplete.proof])),
      'finalize settlement before transfers',
    );

    await dock.clearTransferFailure();
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retrySettlementTransfers([created.orderId]));
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 920_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 50_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -950_000_000n);

    const complete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(complete.value, true);
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retrySettlementTransfers([created.orderId]));
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -950_000_000n);
    const completeAfterRetry = await dock.decryptPublicBool(
      await dock.getHandle(created.orderId, K.settlementFlag),
    );
    assert.equal(completeAfterRetry.value, true);

    await dock
      .dockFor(wallets.outsider)
      .then((c: any) =>
        c.write.finalizeSettlementTransfers([created.orderId, completeAfterRetry.value, completeAfterRetry.proof]),
      );
    const heldFlag = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(heldFlag.value, true);
    assert.equal(await statusOf(created.orderId), STATUS.settlementPending);
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) => c.write.finalizeSettlement([created.orderId, heldFlag.value, heldFlag.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.disputed);

    await dock.resolveSupplierAccept(created.orderId);
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -920_000_000n);
  });

  void it('retries a failed settlement refund while preserving the successful supplier pay', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.submitDriverCount(created.orderId, 95n);
    const parties = await dock.readParties(created.orderId);

    await dock.setTransferFailure(1, 1, parties.buyer);
    await dock.dockFor(wallets.buyer).then((c: any) => c.write.settle([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.settlementPending);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 920_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 0n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -1_000_000_000n);
    const incomplete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(incomplete.value, false);

    await dock.clearTransferFailure();
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retrySettlementTransfers([created.orderId]));
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 920_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 50_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -950_000_000n);

    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retrySettlementTransfers([created.orderId]));
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -950_000_000n);
    const complete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(complete.value, true);
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) =>
        c.write.finalizeSettlementTransfers([created.orderId, complete.value, complete.proof]),
      );
    const heldFlag = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(heldFlag.value, true);
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) => c.write.finalizeSettlement([created.orderId, heldFlag.value, heldFlag.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.disputed);
    await dock.resolveSupplierAccept(created.orderId);
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -920_000_000n);
  });

  void it('retries a reverted settlement refund after count expiry without double payment', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 80n);
    await dock.submitClerkCount(created.orderId, 50n);
    await dock.advanceTo(created.deadlines.countDeadline);
    const parties = await dock.readParties(created.orderId);

    await dock.setTransferFailure(2, 1, parties.buyer);
    await dock.dockFor(wallets.buyer).then((c: any) => c.write.expireCounts([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.settlementPending);
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer), 800_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 0n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -1_000_000_000n);

    const incomplete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(incomplete.value, false);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeSettlementTransfers([created.orderId, false, incomplete.proof])),
      'expired incomplete transfers',
    );
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retrySettlementTransfers([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.settlementPending);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 0n);

    await dock.clearTransferFailure();
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retrySettlementTransfers([created.orderId]));
    assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 200_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 0n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -800_000_000n);

    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retrySettlementTransfers([created.orderId]));
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -800_000_000n);
    const complete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(complete.value, true);
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) =>
        c.write.finalizeSettlementTransfers([created.orderId, complete.value, complete.proof]),
      );
    const heldFlag = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(heldFlag.value, true);
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) => c.write.finalizeSettlement([created.orderId, heldFlag.value, heldFlag.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.disputed);

    await dock.resolveAuditorAward(created.orderId, 50n);
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.auditor), 500_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.auditor), 300_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 500_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -500_000_000n);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.retrySettlementTransfers([created.orderId])),
      'settlement retry after resolution',
    );
  });

  void it('retries supplier-accept resolution after a zero transfer and keeps decided targets fixed', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.submitDriverCount(created.orderId, 95n);
    assert.equal(await dock.finishSettlement(created.orderId), true);
    assert.equal(await statusOf(created.orderId), STATUS.disputed);
    const parties = await dock.readParties(created.orderId);

    await dock.setTransferFailure(1, 1, parties.buyer);
    await dock.dockFor(wallets.supplier).then((c: any) => c.write.supplierAcceptHeld([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.resolutionPending);
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 30_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -950_000_000n);

    const incomplete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(incomplete.value, false);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeResolution([created.orderId, false, incomplete.proof])),
      'incomplete resolution',
    );
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeResolution([created.orderId, true, incomplete.proof])),
      'incomplete resolution wrong bool',
    );
    await dock.expectRevert(
      () => dock.dockFor(wallets.outsider).then((c: any) => c.write.supplierAcceptHeld([created.orderId])),
      'supplier decision replay',
    );
    const awardEnc = await dock.encryptValues(wallets.auditor, [1n]);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.auditor)
          .then((c: any) => c.write.auditorAward([created.orderId, awardEnc.handles[0], awardEnc.proof])),
      'award after supplier decision',
    );

    await dock.clearTransferFailure();
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.resolutionPending);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 30_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -920_000_000n);

    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId]));
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -920_000_000n);
    const complete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(complete.value, true);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeResolution([created.orderId, true, '0x' + '00'.repeat(654)])),
      'bad resolution proof',
    );
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) => c.write.finalizeResolution([created.orderId, complete.value, complete.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 0n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 30_000_000n);
    await dock.expectRevert(
      () => dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId])),
      'resolution retry after resolved',
    );
  });

  void it('retries auditor-award resolution after both zero transfers and keeps decided targets fixed', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 100n, unitPrice: 10_000_000n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 100n);
    await dock.submitClerkCount(created.orderId, 92n);
    await dock.submitDriverCount(created.orderId, 95n);
    assert.equal(await dock.finishSettlement(created.orderId), true);
    assert.equal(await statusOf(created.orderId), STATUS.disputed);

    await dock.setTransferFailure(1, 2);
    const awardEnc = await dock.encryptValues(wallets.auditor, [2n]);
    await dock
      .dockFor(wallets.auditor)
      .then((c: any) => c.write.auditorAward([created.orderId, awardEnc.handles[0], awardEnc.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.resolutionPending);
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.auditor), 2n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.auditor), 20_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.auditor), 10_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 920_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -950_000_000n);

    const incomplete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(incomplete.value, false);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeResolution([created.orderId, false, incomplete.proof])),
      'incomplete award resolution',
    );

    await dock.clearTransferFailure();
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId]));
    assert.equal(await dock.decryptAs(created.orderId, K.awardedQty, wallets.auditor), 2n);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.auditor), 20_000_000n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.auditor), 10_000_000n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 940_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -940_000_000n);

    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId]));
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 940_000_000n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -940_000_000n);
    const complete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(complete.value, true);
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) => c.write.finalizeResolution([created.orderId, complete.value, complete.proof]));
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
  });

  void it('retries a reverted auditor-timeout resolution and keeps the odd base unit with the buyer', async function () {
    const buyerBefore = await dock.decryptBalance(wallets.buyer);
    const supplierBefore = await dock.decryptBalance(wallets.supplier);
    const created = await dock.createAndFinalize({ orderedQty: 1n, unitPrice: 3n });
    await dock.acceptOrder(created.orderId);
    await dock.dispatchOrder(created.orderId, 1n);
    await dock.submitClerkCount(created.orderId, 1n);
    await dock.advanceTo(created.deadlines.countDeadline);
    assert.equal(await dock.finishSettlement(created.orderId, { expire: true }), true);
    assert.equal(await statusOf(created.orderId), STATUS.disputed);
    await dock.advanceTo(created.deadlines.disputeDeadline);

    await dock.setTransferFailure(2, 2);
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.resolveAuditorTimeout([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.resolutionPending);
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 1n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 2n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 0n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -3n);

    const incomplete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(incomplete.value, false);
    await dock.expectRevert(
      () =>
        dock
          .dockFor(wallets.outsider)
          .then((c: any) => c.write.finalizeResolution([created.orderId, false, incomplete.proof])),
      'incomplete timeout resolution',
    );
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId]));
    assert.equal(await statusOf(created.orderId), STATUS.resolutionPending);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 0n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -3n);

    await dock.clearTransferFailure();
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId]));
    assert.equal(await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer), 1n);
    assert.equal(await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer), 2n);
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 1n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -1n);
    const complete = await dock.decryptPublicBool(await dock.getHandle(created.orderId, K.settlementFlag));
    assert.equal(complete.value, true);
    await dock.dockFor(wallets.outsider).then((c: any) => c.write.retryResolution([created.orderId]));
    assert.equal((await dock.decryptBalance(wallets.supplier)) - supplierBefore, 1n);
    assert.equal((await dock.decryptBalance(wallets.buyer)) - buyerBefore, -1n);
    const completeAfterRetry = await dock.decryptPublicBool(
      await dock.getHandle(created.orderId, K.settlementFlag),
    );
    assert.equal(completeAfterRetry.value, true);
    await dock
      .dockFor(wallets.outsider)
      .then((c: any) =>
        c.write.finalizeResolution([created.orderId, completeAfterRetry.value, completeAfterRetry.proof]),
      );
    assert.equal(await statusOf(created.orderId), STATUS.resolved);
  });
});
