import { parseAbi } from 'viem';

export const dockAbi = parseAbi([
  'function orderCount() view returns (uint256)',
  'function token() view returns (address)',
  'function tokenDecimals() view returns (uint8)',
  'function getOrderParties(uint256 orderId) view returns (address buyer, address supplier, address clerk, address auditor, address driver)',
  'function getOrderTerms(uint256 orderId) view returns (string itemName, uint8 status, uint64 acceptDeadline, uint64 dispatchDeadline, uint64 countDeadline, uint64 disputeDeadline)',
  'function getOrderHandle(uint256 orderId, uint8 kind) view returns (bytes32)',
  'function createOrder((address supplier, address clerk, address auditor, string itemName, uint64 acceptDeadline, uint64 dispatchDeadline, uint64 countDeadline, uint64 disputeDeadline, bytes32 orderedQty, bytes32 unitPrice, bytes inputProof) p) returns (uint256 orderId)',
  'function finalizeFunding(uint256 orderId, bool funded, bytes decryptionProof)',
  'function supplierAccept(uint256 orderId, address driver_, address auditor_, uint64 dispatchDeadline_, uint64 countDeadline_, uint64 disputeDeadline_)',
  'function dispatch(uint256 orderId, bytes32 billedQty_, bytes inputProof)',
  'function submitClerkCount(uint256 orderId, bytes32 count_, bytes inputProof)',
  'function submitDriverCount(uint256 orderId, bytes32 count_, bytes inputProof)',
  'function settle(uint256 orderId)',
  'function expireCounts(uint256 orderId)',
  'function retrySettlementTransfers(uint256 orderId)',
  'function finalizeSettlementTransfers(uint256 orderId, bool complete, bytes decryptionProof)',
  'function finalizeSettlement(uint256 orderId, bool held, bytes decryptionProof)',
  'function supplierAcceptHeld(uint256 orderId)',
  'function auditorAward(uint256 orderId, bytes32 awardQty_, bytes inputProof)',
  'function resolveAuditorTimeout(uint256 orderId)',
  'function retryResolution(uint256 orderId)',
  'function finalizeResolution(uint256 orderId, bool complete, bytes decryptionProof)',
  'function cancelUnaccepted(uint256 orderId)',
  'function refundUndispatched(uint256 orderId)',
  'function retryRefund(uint256 orderId)',
]);

export const wrapperAbi = parseAbi([
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function name() view returns (string)',
  'function rate() view returns (uint256)',
  'function underlying() view returns (address)',
  'function wrap(address to, uint256 amount) returns (bytes32)',
  'function confidentialBalanceOf(address account) view returns (bytes32)',
  'function setOperator(address operator, uint48 until)',
  'function isOperator(address owner, address operator) view returns (bool)',
]);

export const erc20Abi = parseAbi([
  'function mint(address to, uint256 amount)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
]);
