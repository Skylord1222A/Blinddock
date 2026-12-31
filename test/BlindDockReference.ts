/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/restrict-template-expressions, @typescript-eslint/restrict-plus-operands */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';
import { deployDock, K, MAX_QTY, MAX_UNIT_PRICE } from '../test-harness/BlindDockHarness.js';

const realDateNow = Date.now.bind(Date);
Date.now = () => realDateNow() - 3_600_000;

const SEED = 0xb11d0c;
const DEFAULT_CASES = 100;
const TOTAL_CASES = process.env.BLINDDOCK_CASES === undefined ? DEFAULT_CASES : Number(process.env.BLINDDOCK_CASES);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

void describe('BlindDock fixed-seed reference suite (local mock, NOT live evidence)', async function () {
  const connection = await network.create();
  const dock = await deployDock(connection);
  const { wallets } = dock;

  void it(`matches plaintext reference for ${TOTAL_CASES} fixed-seed cases`, async function () {
    const rng = mulberry32(SEED);
    const randInt = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
    const minBig = (...values: bigint[]) => values.reduce((a, b) => (a < b ? a : b));
    const maxBig = (...values: bigint[]) => values.reduce((a, b) => (a > b ? a : b));

    const stats = {
      cases: 0,
      invalidRange: 0,
      underfunded: 0,
      funded: 0,
      bothPresent: 0,
      missingClerk: 0,
      missingDriver: 0,
      missingBoth: 0,
      settled: 0,
      resolvedSupplierAccept: 0,
      resolvedAuditorAward: 0,
      resolvedTimeout: 0,
      zeroHeld: 0,
    };
    let totalSupplierDelta = 0n;

    for (let i = 0; i < TOTAL_CASES; i += 1) {
      const invalidCases: [bigint, bigint][] = [
        [0n, 10_000_000n],
        [100n, 0n],
        [MAX_QTY + 1n, 10_000_000n],
        [100n, MAX_UNIT_PRICE + 1n],
      ];

      if (i < invalidCases.length) {
        const [orderedQty, unitPrice] = invalidCases[i];
        const buyerBefore = await dock.decryptBalance(wallets.buyer);
        const supplierBefore = await dock.decryptBalance(wallets.supplier);
        const created = await dock.createOrder({ orderedQty, unitPrice });
        assert.equal(await dock.finalizeFunding(created.orderId), false, `case ${i} invalid range flag`);
        assert.equal((await dock.readTerms(created.orderId)).status, 2, `case ${i} failed funding status`);
        assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer), 0n);
        assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer), 0n);
        assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer), 0n);
        assert.equal(await dock.decryptBalance(wallets.buyer), buyerBefore, `case ${i} buyer unchanged`);
        assert.equal(await dock.decryptBalance(wallets.supplier), supplierBefore, `case ${i} supplier unchanged`);
        stats.cases += 1;
        stats.invalidRange += 1;
        continue;
      }

      if (i < invalidCases.length + 6) {
        const orderedQty = BigInt(10 + (i - invalidCases.length) * 10);
        const unitPrice = 10_000_000n;
        const poorBefore = await dock.decryptBalance(wallets.poorBuyer);
        const supplierBefore = await dock.decryptBalance(wallets.supplier);
        const created = await dock.createOrder({ caller: wallets.poorBuyer, orderedQty, unitPrice });
        assert.equal(
          await dock.finalizeFunding(created.orderId, wallets.poorBuyer),
          false,
          `case ${i} underfunded flag`,
        );
        assert.equal((await dock.readTerms(created.orderId)).status, 2, `case ${i} failed funding status`);
        assert.equal(await dock.decryptAs(created.orderId, K.paidOut, wallets.poorBuyer), 0n);
        assert.equal(await dock.decryptAs(created.orderId, K.refundedOut, wallets.poorBuyer), 0n);
        assert.equal(await dock.decryptAs(created.orderId, K.heldAmount, wallets.poorBuyer), 0n);
        assert.equal(await dock.decryptBalance(wallets.poorBuyer), poorBefore, `case ${i} poor buyer unchanged`);
        assert.equal(await dock.decryptBalance(wallets.supplier), supplierBefore, `case ${i} supplier unchanged`);
        stats.cases += 1;
        stats.underfunded += 1;
        continue;
      }

      const fundedIndex = i - 10;
      let pattern: 'both' | 'missingClerk' | 'missingDriver' | 'missingBoth';
      if (fundedIndex < 15) pattern = 'both';
      else if (fundedIndex < 25) pattern = 'missingClerk';
      else if (fundedIndex < 35) pattern = 'missingDriver';
      else if (fundedIndex < 45) pattern = 'missingBoth';
      else pattern = 'both';

      const orderedQty = BigInt(randInt(1, 500));
      const priceRoll = rng();
      let unitPrice: bigint;
      if (priceRoll < 0.1) {
        const oddPrices = [1n, 3n, 7n, 999_999n];
        unitPrice = oddPrices[randInt(0, oddPrices.length - 1)];
      } else if (priceRoll < 0.25) {
        unitPrice = MAX_UNIT_PRICE;
      } else {
        unitPrice = BigInt(randInt(1, 1_000_000_000));
      }

      const billedRoll = rng();
      let billedQty: bigint;
      if (billedRoll < 0.1) billedQty = 0n;
      else if (billedRoll < 0.3) billedQty = orderedQty + BigInt(randInt(1, 50));
      else billedQty = BigInt(randInt(0, Number(orderedQty)));

      const randomCount = () => {
        const roll = rng();
        if (roll < 0.1) return 0n;
        if (roll < 0.3) return orderedQty + BigInt(randInt(1, 20));
        return BigInt(randInt(0, Number(orderedQty)));
      };

      const hasClerk = pattern !== 'missingClerk' && pattern !== 'missingBoth';
      const hasDriver = pattern !== 'missingDriver' && pattern !== 'missingBoth';
      const clerkCount = hasClerk ? randomCount() : 0n;
      const driverCount = hasDriver ? randomCount() : 0n;

      const amount = orderedQty * unitPrice;
      const billable = minBig(orderedQty, billedQty);
      let expectedAccepted: bigint;
      let expectedHeldQty: bigint;
      let expectedPaidOut: bigint;
      let expectedHeldAmount: bigint;
      let expectedRefundedOut: bigint;
      if (hasClerk && hasDriver) {
        const accepted = minBig(billable, clerkCount, driverCount);
        const upper = minBig(billable, maxBig(clerkCount, driverCount));
        expectedAccepted = accepted;
        expectedHeldQty = upper - accepted;
        expectedPaidOut = accepted * unitPrice;
        expectedHeldAmount = expectedHeldQty * unitPrice;
        expectedRefundedOut = amount - expectedPaidOut - expectedHeldAmount;
      } else {
        expectedAccepted = 0n;
        expectedHeldQty = billable;
        expectedPaidOut = 0n;
        expectedHeldAmount = billable * unitPrice;
        expectedRefundedOut = amount - expectedHeldAmount;
      }
      const expectedHeldFlag = expectedHeldAmount > 0n;
      assert.equal(
        expectedPaidOut + expectedRefundedOut + expectedHeldAmount,
        amount,
        `case ${i} reference accounting invariant`,
      );

      const resolutionType = i % 3;
      const awardQty = BigInt(randInt(0, Number(expectedHeldQty) + 10));
      let expectedAwardedQty = 0n;
      let expectedResSupplier = 0n;
      let expectedResBuyer = 0n;
      if (expectedHeldFlag) {
        if (resolutionType === 0) {
          expectedResBuyer = expectedHeldAmount;
        } else if (resolutionType === 1) {
          expectedAwardedQty = minBig(awardQty, expectedHeldQty);
          expectedResSupplier = expectedAwardedQty * unitPrice;
          expectedResBuyer = expectedHeldAmount - expectedResSupplier;
        } else {
          expectedResSupplier = expectedHeldAmount / 2n;
          expectedResBuyer = expectedHeldAmount - expectedResSupplier;
        }
      }
      const expectedSupplierFinal = expectedPaidOut + expectedResSupplier;
      const expectedBuyerFinal = expectedRefundedOut + expectedResBuyer;
      assert.equal(expectedSupplierFinal + expectedBuyerFinal, amount, `case ${i} final invariant`);

      if (expectedHeldFlag) {
        if (resolutionType === 0) stats.resolvedSupplierAccept += 1;
        else if (resolutionType === 1) stats.resolvedAuditorAward += 1;
        else stats.resolvedTimeout += 1;
      } else {
        stats.settled += 1;
        stats.zeroHeld += 1;
      }

      const buyerBefore = await dock.decryptBalance(wallets.buyer);
      const supplierBefore = await dock.decryptBalance(wallets.supplier);
      const created = await dock.createAndFinalize({ orderedQty, unitPrice });
      assert.equal(created.funded, true, `case ${i} funded`);
      assert.equal((await dock.readTerms(created.orderId)).status, 3, `case ${i} awaiting acceptance`);

      await dock.acceptOrder(created.orderId);
      await dock.dispatchOrder(created.orderId, billedQty);
      if (hasClerk) await dock.submitClerkCount(created.orderId, clerkCount);
      if (hasDriver) await dock.submitDriverCount(created.orderId, driverCount);
      if (!(hasClerk && hasDriver)) {
        await dock.advanceTo(created.deadlines.countDeadline);
      }

      const held = await dock.finishSettlement(created.orderId, { expire: !(hasClerk && hasDriver) });
      assert.equal(held, expectedHeldFlag, `case ${i} held flag`);
      if (expectedHeldFlag) {
        assert.equal((await dock.readTerms(created.orderId)).status, 8, `case ${i} disputed status`);
        if (resolutionType === 0) {
          await dock.resolveSupplierAccept(created.orderId);
        } else if (resolutionType === 1) {
          await dock.resolveAuditorAward(created.orderId, awardQty);
        } else {
          await dock.advanceTo(created.deadlines.disputeDeadline);
          await dock.resolveAuditorTimeout(created.orderId);
        }
        assert.equal((await dock.readTerms(created.orderId)).status, 9, `case ${i} resolved status`);
      } else {
        assert.equal((await dock.readTerms(created.orderId)).status, 7, `case ${i} settled status`);
      }

      const onchainEscrow = await dock.decryptAs(created.orderId, K.escrow, wallets.buyer);
      const onchainBillable = await dock.decryptAs(created.orderId, K.billable, wallets.buyer);
      const onchainAccepted = await dock.decryptAs(created.orderId, K.accepted, wallets.buyer);
      const onchainHeldQty = await dock.decryptAs(created.orderId, K.heldQty, wallets.buyer);
      const onchainHeldAmount = await dock.decryptAs(created.orderId, K.heldAmount, wallets.buyer);
      const onchainPaidOut = await dock.decryptAs(created.orderId, K.paidOut, wallets.buyer);
      const onchainRefundedOut = await dock.decryptAs(created.orderId, K.refundedOut, wallets.buyer);
      assert.equal(onchainEscrow, amount, `case ${i} escrow`);
      assert.equal(onchainBillable, billable, `case ${i} billable`);
      assert.equal(onchainAccepted, expectedAccepted, `case ${i} accepted`);
      assert.equal(onchainHeldQty, expectedHeldQty, `case ${i} heldQty`);
      assert.equal(onchainHeldAmount, expectedHeldAmount, `case ${i} heldAmount`);
      assert.equal(onchainPaidOut, expectedPaidOut, `case ${i} paidOut`);
      assert.equal(onchainRefundedOut, expectedRefundedOut, `case ${i} refundedOut`);
      assert.equal(
        onchainPaidOut + onchainRefundedOut + onchainHeldAmount,
        onchainEscrow,
        `case ${i} onchain accounting invariant`,
      );

      if (expectedHeldFlag) {
        assert.equal(
          await dock.decryptAs(created.orderId, K.awardedQty, wallets.buyer),
          expectedAwardedQty,
          `case ${i} awardedQty`,
        );
        assert.equal(
          await dock.decryptAs(created.orderId, K.resSupplier, wallets.buyer),
          expectedResSupplier,
          `case ${i} resSupplier`,
        );
        assert.equal(
          await dock.decryptAs(created.orderId, K.resBuyer, wallets.buyer),
          expectedResBuyer,
          `case ${i} resBuyer`,
        );
        assert.equal(
          expectedResSupplier + expectedResBuyer,
          onchainHeldAmount,
          `case ${i} resolution accounting invariant`,
        );
      }

      const supplierDelta = (await dock.decryptBalance(wallets.supplier)) - supplierBefore;
      const buyerDelta = (await dock.decryptBalance(wallets.buyer)) - buyerBefore;
      assert.equal(supplierDelta, expectedSupplierFinal, `case ${i} supplier token balance delta`);
      assert.equal(buyerDelta, -expectedSupplierFinal, `case ${i} buyer token balance delta`);
      totalSupplierDelta += supplierDelta;

      stats.cases += 1;
      stats.funded += 1;
      if (pattern === 'both') stats.bothPresent += 1;
      else if (pattern === 'missingClerk') stats.missingClerk += 1;
      else if (pattern === 'missingDriver') stats.missingDriver += 1;
      else stats.missingBoth += 1;

      if ((i + 1) % 10 === 0 || i === TOTAL_CASES - 1) {
        console.log(
          `[mock reference] case ${i + 1}/${TOTAL_CASES}: pattern=${pattern} resolution=${expectedHeldFlag ? resolutionType : 'none'} totalSupplierDelta=${totalSupplierDelta.toString()}`,
        );
      }
    }

    assert.equal(stats.cases, TOTAL_CASES);
    assert.equal(stats.invalidRange + stats.underfunded + stats.funded, TOTAL_CASES);
    assert.equal(
      stats.settled + stats.resolvedSupplierAccept + stats.resolvedAuditorAward + stats.resolvedTimeout,
      stats.funded,
    );
    if (TOTAL_CASES === DEFAULT_CASES) {
      assert.equal(stats.invalidRange, 4);
      assert.equal(stats.underfunded, 6);
      assert.equal(stats.funded, 90);
      assert.equal(stats.bothPresent, 60);
      assert.equal(stats.missingClerk, 10);
      assert.equal(stats.missingDriver, 10);
      assert.equal(stats.missingBoth, 10);
      assert.ok(
        stats.settled > 0 &&
          stats.resolvedSupplierAccept > 0 &&
          stats.resolvedAuditorAward > 0 &&
          stats.resolvedTimeout > 0,
      );
    }
    console.log(`[mock reference] PASS seed=0x${SEED.toString(16)} stats=${JSON.stringify(stats)}`);
  });
});
