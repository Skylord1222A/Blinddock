import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';
import type { Hex } from 'viem';

// The cleartext mock KMSVerifier rejects a permit whose startTimestamp leads the local chain timestamp.
const realDateNow = Date.now.bind(Date);
Date.now = () => realDateNow() - 60_000;

void describe('BlindDockGate local mock preflight (NOT live gate evidence)', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [buyer, supplier, auditor, outsider] = await viem.getWalletClients();

  void it('computes min(100, 92, 92) x 10 cUSDC and transfers 920 cUSDC', async function () {
    const token = await viem.deployContract('MockConfidentialToken');
    const gate = await viem.deployContract('BlindDockGate', [
      token.address,
      buyer.account.address,
      supplier.account.address,
      auditor.account.address,
    ]);
    assert.equal(await gate.read.tokenDecimals(), 6);

    await token.write.mint([gate.address, 5_000_000_000n]);

    const encrypted = await fhevm.client.encryptValues({
      values: [
        { type: 'euint64', value: 100n },
        { type: 'euint64', value: 92n },
        { type: 'euint64', value: 92n },
        { type: 'euint64', value: 10_000_000n },
      ],
      contractAddress: gate.address,
      userAddress: buyer.account.address,
    });
    const [ordered, clerk, driver, price] = encrypted.encryptedValues as unknown as [Hex, Hex, Hex, Hex];

    await gate.write.run([ordered, clerk, driver, price, encrypted.inputProof]);

    const lowestHandle = (await gate.read.lowestQty()) as Hex;
    const paymentHandle = (await gate.read.payment()) as Hex;
    const transferredHandle = (await gate.read.transferred()) as Hex;
    assert.equal(await gate.read.executed(), true);

    for (const user of [buyer, supplier, auditor]) {
      const lowest = await fhevm.helpers.decryptUint64({
        euint64: lowestHandle,
        contractAddress: gate.address,
        userAddress: user.account.address,
      });
      assert.equal(lowest, 92n);
      const pay = await fhevm.helpers.decryptUint64({
        euint64: paymentHandle,
        contractAddress: gate.address,
        userAddress: user.account.address,
      });
      assert.equal(pay, 920_000_000n);
      const moved = await fhevm.helpers.decryptUint64({
        euint64: transferredHandle,
        contractAddress: gate.address,
        userAddress: user.account.address,
      });
      assert.equal(moved, 920_000_000n);
    }

    const supplierBalanceHandle = (await token.read.confidentialBalanceOf([supplier.account.address])) as Hex;
    const supplierBalance = await fhevm.helpers.decryptUint64({
      euint64: supplierBalanceHandle,
      contractAddress: token.address,
      userAddress: supplier.account.address,
    });
    assert.equal(supplierBalance, 920_000_000n);

    let outsiderFailed = false;
    try {
      await fhevm.helpers.decryptUint64({
        euint64: paymentHandle,
        contractAddress: gate.address,
        userAddress: outsider.account.address,
      });
    } catch {
      outsiderFailed = true;
    }
    console.log('local mock preflight: outsider decrypt failed =', outsiderFailed);
    assert.equal(outsiderFailed, true);
  });
});
