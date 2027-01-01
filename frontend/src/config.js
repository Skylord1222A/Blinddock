export const CHAIN_ID = 97;
export const NETWORK_NAME = 'BSC testnet';
export const RPC_URL = 'https://data-seed-prebsc-1-s1.bnbchain.org:8545';
export const SEPOLIA_RPC_URL = 'https://sepolia.drpc.org';
export const EXPLORER = 'https://testnet.bscscan.com';
export const DOCK_ADDRESS = '0xfed80e9d5a04531bd6299f35a9f13b73160a7237';
export const CUSDC_ADDRESS = '0xbD875FBC6048461f703691793049Da082CeF9e78';
export const USDC_ADDRESS = '0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC';
export const GAS_PRICE_WEI = 100000000n;
export const SEND_MAX_ATTEMPTS = 25;
export const MAX_QTY = 1000000n;
export const MAX_UNIT_PRICE_BASE = 1000000000000n;
export const DECIMALS = 6;
export const TOKEN_SYMBOL = 'cUSDCMock';

export const STATUS = {
  0: 'None',
  1: 'FundingPending',
  2: 'FailedFunding',
  3: 'AwaitingAcceptance',
  4: 'AwaitingDispatch',
  5: 'CountsPending',
  6: 'SettlementPending',
  7: 'Settled',
  8: 'Disputed',
  9: 'Resolved',
  10: 'Cancelled',
  11: 'ResolutionPending',
};

export const STATUS_LABEL = {
  0: 'No order',
  1: 'Funding pending (public proof)',
  2: 'Failed funding',
  3: 'Awaiting supplier acceptance',
  4: 'Awaiting dispatch',
  5: 'Awaiting blind counts',
  6: 'Settlement pending',
  7: 'Settled',
  8: 'Disputed (held > 0)',
  9: 'Resolved',
  10: 'Cancelled',
  11: 'Resolution pending',
};

export const KIND = {
  orderedQty: 0,
  unitPrice: 1,
  escrowAmount: 2,
  billedQty: 3,
  billable: 4,
  clerkCount: 5,
  driverCount: 6,
  accepted: 7,
  heldQty: 8,
  heldAmount: 9,
  paidOut: 10,
  refundedOut: 11,
  awardedQty: 12,
  resolutionToSupplier: 13,
  resolutionToBuyer: 14,
  fundingFlag: 15,
  settlementFlag: 16,
};

export const ZERO_HANDLE = `0x${'0'.repeat(64)}`;

export const ROUTES = [
  { id: 'demo', label: 'Judge demo' },
  { id: 'buyer', label: 'Buyer' },
  { id: 'supplier', label: 'Supplier' },
  { id: 'clerk', label: 'Clerk' },
  { id: 'driver', label: 'Driver' },
  { id: 'auditor', label: 'Auditor' },
  { id: 'public', label: 'Public status' },
];
