import { zeroAddress, type Hex } from 'viem';

export const K = {
  ordered: 0,
  price: 1,
  escrow: 2,
  billed: 3,
  billable: 4,
  clerk: 5,
  driver: 6,
  accepted: 7,
  heldQty: 8,
  heldAmount: 9,
  paidOut: 10,
  refundedOut: 11,
  awardedQty: 12,
  resSupplier: 13,
  resBuyer: 14,
  fundingFlag: 15,
  settlementFlag: 16,
} as const;

export const MAX_QTY = 1_000_000n;
export const MAX_UNIT_PRICE = 1_000_000_000_000n;
export const MAX_UINT48 = 281_474_976_710_655;

export function addressOf(value: any): `0x${string}` {
  return typeof value === 'string' ? (value as `0x${string}`) : (value.account?.address ?? value.address);
}

export async function deployDock(connection: any) {
  const { fhevm, viem } = connection;
  const walletsList = await viem.getWalletClients();
  const [buyer, supplier, clerk, driver, auditor, outsider, poorBuyer] = walletsList;
  if (poorBuyer === undefined) throw new Error('need at least 7 wallets');
  const publicClient = await viem.getPublicClient();

  const token = await viem.deployContract('MockConfidentialToken');
  const blindDock = await viem.deployContract('BlindDock', [token.address]);

  const dockCache = new Map<string, any>();
  const tokenCache = new Map<string, any>();
  const dockFor = async (wallet: any) => {
    const key = addressOf(wallet).toLowerCase();
    if (!dockCache.has(key)) {
      dockCache.set(key, await viem.getContractAt('BlindDock', blindDock.address, { client: { wallet } }));
    }
    return dockCache.get(key);
  };
  const tokenFor = async (wallet: any) => {
    const key = addressOf(wallet).toLowerCase();
    if (!tokenCache.has(key)) {
      tokenCache.set(key, await viem.getContractAt('MockConfidentialToken', token.address, { client: { wallet } }));
    }
    return tokenCache.get(key);
  };

  await token.write.mint([buyer.account.address, 1_000_000_000_000_000_000n]);
  const tokenAsBuyer = await tokenFor(buyer);
  await tokenAsBuyer.write.setOperator([blindDock.address, MAX_UINT48]);
  const tokenAsPoorBuyer = await tokenFor(poorBuyer);
  await tokenAsPoorBuyer.write.setOperator([blindDock.address, MAX_UINT48]);

  const latestTimestamp = async () => Number((await publicClient.getBlock()).timestamp);

  const advance = async (seconds: number) => {
    await publicClient.request({ method: 'evm_increaseTime', params: [seconds] });
    await publicClient.request({ method: 'evm_mine', params: [] });
    return latestTimestamp();
  };

  const advanceTo = async (targetTimestamp: number | bigint) => {
    const now = await latestTimestamp();
    const target = Number(targetTimestamp);
    const delta = target - now + 1;
    if (delta > 0) {
      await publicClient.request({ method: 'evm_increaseTime', params: [delta] });
      await publicClient.request({ method: 'evm_mine', params: [] });
    } else {
      await publicClient.request({ method: 'evm_mine', params: [] });
    }
    return latestTimestamp();
  };

  const encryptValues = async (wallet: any, values: bigint[], contractAddress: string = blindDock.address) => {
    const encrypted = await fhevm.client.encryptValues({
      values: values.map((value) => ({ type: 'euint64', value: BigInt(value) })),
      contractAddress,
      userAddress: wallet.account.address,
    });
    return {
      handles: encrypted.encryptedValues as Hex[],
      proof: encrypted.inputProof as Hex,
    };
  };

  const getHandle = async (orderId: bigint | number, kind: number): Promise<Hex> => {
    return (await blindDock.read.getOrderHandle([BigInt(orderId), kind])) as Hex;
  };

  const readTerms = async (orderId: bigint | number) => {
    const t = await blindDock.read.getOrderTerms([BigInt(orderId)]);
    return {
      itemName: t[0] as string,
      status: Number(t[1]),
      acceptDeadline: BigInt(t[2]),
      dispatchDeadline: BigInt(t[3]),
      countDeadline: BigInt(t[4]),
      disputeDeadline: BigInt(t[5]),
    };
  };

  const readParties = async (orderId: bigint | number) => {
    const p = await blindDock.read.getOrderParties([BigInt(orderId)]);
    return {
      buyer: p[0] as `0x${string}`,
      supplier: p[1] as `0x${string}`,
      clerk: p[2] as `0x${string}`,
      auditor: p[3] as `0x${string}`,
      driver: p[4] as `0x${string}`,
    };
  };

  const decryptPublicBool = async (handle: Hex) => {
    const result = await fhevm.helpers.decryptPublicBoolWithSignatures({ ebool: handle });
    return { value: result.clearValue as boolean, proof: result.checkSignaturesArgs.decryptionProof as Hex };
  };

  const decryptHandle = async (handle: Hex, contractAddress: string, wallet: any) => {
    return fhevm.helpers.decryptUint64({
      euint64: handle,
      contractAddress,
      userAddress: addressOf(wallet),
    });
  };

  const decryptAs = async (orderId: bigint | number, kind: number, wallet: any) => {
    const handle = await getHandle(orderId, kind);
    return decryptHandle(handle, blindDock.address, wallet);
  };

  const tryDecryptAs = async (orderId: bigint | number, kind: number, wallet: any) => {
    try {
      const value = await decryptAs(orderId, kind, wallet);
      return { ok: true as const, value };
    } catch (error) {
      return { ok: false as const, error };
    }
  };

  const decryptBalance = async (wallet: any) => {
    const handle = (await token.read.confidentialBalanceOf([addressOf(wallet)])) as Hex;
    if (/^0x0+$/.test(handle)) return 0n;
    return decryptHandle(handle, token.address, wallet);
  };

  const createOrder = async (opts: {
    orderedQty: bigint;
    unitPrice: bigint;
    caller?: any;
    supplier?: any;
    clerk?: any;
    auditor?: any;
    itemName?: string;
    acceptIn?: number;
    dispatchIn?: number;
    countIn?: number;
    disputeIn?: number;
  }) => {
    const caller = opts.caller ?? buyer;
    const supplierWallet = opts.supplier ?? supplier;
    const clerkWallet = opts.clerk ?? clerk;
    const auditorWallet = opts.auditor ?? auditor;
    const now = await latestTimestamp();
    const deadlines = {
      acceptDeadline: BigInt(now + (opts.acceptIn ?? 1000)),
      dispatchDeadline: BigInt(now + (opts.dispatchIn ?? 2000)),
      countDeadline: BigInt(now + (opts.countIn ?? 3000)),
      disputeDeadline: BigInt(now + (opts.disputeIn ?? 4000)),
    };
    const enc = await encryptValues(caller, [opts.orderedQty, opts.unitPrice]);
    const asCaller = await dockFor(caller);
    await asCaller.write.createOrder([
      {
        supplier: addressOf(supplierWallet),
        clerk: addressOf(clerkWallet),
        auditor: addressOf(auditorWallet),
        itemName: opts.itemName ?? 'Test goods',
        acceptDeadline: deadlines.acceptDeadline,
        dispatchDeadline: deadlines.dispatchDeadline,
        countDeadline: deadlines.countDeadline,
        disputeDeadline: deadlines.disputeDeadline,
        orderedQty: enc.handles[0],
        unitPrice: enc.handles[1],
        inputProof: enc.proof,
      },
    ]);
    const orderId = (await blindDock.read.orderCount()) as bigint;
    return { orderId, deadlines, buyerWallet: caller };
  };

  const finalizeFunding = async (orderId: bigint | number, caller: any = buyer) => {
    const handle = await getHandle(orderId, K.fundingFlag);
    const { value, proof } = await decryptPublicBool(handle);
    const asCaller = await dockFor(caller);
    await asCaller.write.finalizeFunding([BigInt(orderId), value, proof]);
    return value;
  };

  const createAndFinalize = async (opts: Parameters<typeof createOrder>[0]) => {
    const created = await createOrder(opts);
    const funded = await finalizeFunding(created.orderId, created.buyerWallet);
    return { ...created, funded };
  };

  const acceptOrder = async (orderId: bigint | number, opts: { driver?: any } = {}) => {
    const terms = await readTerms(orderId);
    const parties = await readParties(orderId);
    const driverWallet = opts.driver ?? driver;
    const asSupplier = await dockFor(supplier);
    await asSupplier.write.supplierAccept([
      BigInt(orderId),
      addressOf(driverWallet),
      parties.auditor,
      terms.dispatchDeadline,
      terms.countDeadline,
      terms.disputeDeadline,
    ]);
  };

  const dispatchOrder = async (orderId: bigint | number, billedQty: bigint) => {
    const enc = await encryptValues(supplier, [billedQty]);
    const asSupplier = await dockFor(supplier);
    await asSupplier.write.dispatch([BigInt(orderId), enc.handles[0], enc.proof]);
  };

  const submitClerkCount = async (orderId: bigint | number, count: bigint, wallet: any = clerk) => {
    const enc = await encryptValues(wallet, [count]);
    const asClerk = await dockFor(wallet);
    await asClerk.write.submitClerkCount([BigInt(orderId), enc.handles[0], enc.proof]);
  };

  const submitDriverCount = async (orderId: bigint | number, count: bigint, wallet: any = driver) => {
    const enc = await encryptValues(wallet, [count]);
    const asDriver = await dockFor(wallet);
    await asDriver.write.submitDriverCount([BigInt(orderId), enc.handles[0], enc.proof]);
  };

  const completeSettlement = async (orderId: bigint | number, caller: any = buyer) => {
    const asCaller = await dockFor(caller);
    const completion = await decryptPublicBool(await getHandle(orderId, K.settlementFlag));
    await asCaller.write.finalizeSettlementTransfers([BigInt(orderId), completion.value, completion.proof]);
    const held = await decryptPublicBool(await getHandle(orderId, K.settlementFlag));
    await asCaller.write.finalizeSettlement([BigInt(orderId), held.value, held.proof]);
    return held.value;
  };

  const finishSettlement = async (orderId: bigint | number, opts: { caller?: any; expire?: boolean } = {}) => {
    const caller = opts.caller ?? buyer;
    const asCaller = await dockFor(caller);
    if (opts.expire === true) {
      await asCaller.write.expireCounts([BigInt(orderId)]);
    } else {
      await asCaller.write.settle([BigInt(orderId)]);
    }
    return completeSettlement(orderId, caller);
  };

  const finishResolution = async (orderId: bigint | number, caller: any = buyer) => {
    const asCaller = await dockFor(caller);
    const completion = await decryptPublicBool(await getHandle(orderId, K.settlementFlag));
    await asCaller.write.finalizeResolution([BigInt(orderId), completion.value, completion.proof]);
  };

  const resolveSupplierAccept = async (orderId: bigint | number) => {
    const asSupplier = await dockFor(supplier);
    await asSupplier.write.supplierAcceptHeld([BigInt(orderId)]);
    await finishResolution(orderId, supplier);
  };

  const resolveAuditorAward = async (orderId: bigint | number, awardQty: bigint) => {
    const enc = await encryptValues(auditor, [awardQty]);
    const asAuditor = await dockFor(auditor);
    await asAuditor.write.auditorAward([BigInt(orderId), enc.handles[0], enc.proof]);
    await finishResolution(orderId, auditor);
  };

  const resolveAuditorTimeout = async (orderId: bigint | number, caller: any = outsider) => {
    const asCaller = await dockFor(caller);
    await asCaller.write.resolveAuditorTimeout([BigInt(orderId)]);
    await finishResolution(orderId, caller);
  };

  const setTransferFailure = async (mode: 1 | 2, count: number, recipient?: `0x${string}`) => {
    await token.write.setTransferFailure([mode, BigInt(count), recipient ?? zeroAddress]);
  };

  const clearTransferFailure = async () => {
    await token.write.clearTransferFailure();
  };

  const expectRevert = async (action: () => Promise<unknown>, label = 'expected revert') => {
    let rejected = false;
    try {
      await action();
    } catch (error) {
      rejected = true;
      const text = String(error);
      if (!/revert|error|invalid|insufficient|denied|not allowed|failed/i.test(text)) {
        throw new Error(`${label}: unexpected rejection text: ${text}`);
      }
    }
    if (!rejected) throw new Error(`${label}: action did not revert`);
  };

  return {
    fhevm,
    viem,
    publicClient,
    token,
    blindDock,
    wallets: { buyer, supplier, clerk, driver, auditor, outsider, poorBuyer },
    dockFor,
    tokenFor,
    latestTimestamp,
    advance,
    advanceTo,
    encryptValues,
    getHandle,
    readTerms,
    readParties,
    decryptPublicBool,
    decryptHandle,
    decryptAs,
    tryDecryptAs,
    decryptBalance,
    createOrder,
    finalizeFunding,
    createAndFinalize,
    acceptOrder,
    dispatchOrder,
    submitClerkCount,
    submitDriverCount,
    finishSettlement,
    completeSettlement,
    finishResolution,
    resolveSupplierAccept,
    resolveAuditorAward,
    resolveAuditorTimeout,
    setTransferFailure,
    clearTransferFailure,
    expectRevert,
  };
}
