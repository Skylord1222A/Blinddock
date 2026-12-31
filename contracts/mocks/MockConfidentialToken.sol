// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

// Local preflight mock only. Not a real ERC-7984 token and not gate evidence.
contract MockConfidentialToken is ZamaMultiChainConfig {
    mapping(address => euint64) private _balances;

    function decimals() external pure returns (uint8) {
        return 6;
    }

    function mint(address to, uint64 amount) external {
        euint64 minted = FHE.asEuint64(amount);
        euint64 updated = FHE.add(_balances[to], minted);
        _balances[to] = updated;
        FHE.allowThis(updated);
        FHE.allow(updated, to);
    }

    function confidentialBalanceOf(address account) external view returns (euint64) {
        return _balances[account];
    }

    function confidentialTransfer(address to, euint64 amount) external returns (euint64) {
        require(FHE.isAllowed(amount, msg.sender), "amount not allowed");
        return _update(msg.sender, to, amount);
    }

    function _update(address from, address to, euint64 amount) internal returns (euint64 transferred) {
        ebool sufficient = FHE.ge(_balances[from], amount);
        euint64 moved = FHE.select(sufficient, amount, FHE.asEuint64(0));

        euint64 fromBalance = FHE.sub(_balances[from], moved);
        _balances[from] = fromBalance;
        FHE.allowThis(fromBalance);
        FHE.allow(fromBalance, from);

        euint64 toBalance = FHE.add(_balances[to], moved);
        _balances[to] = toBalance;
        FHE.allowThis(toBalance);
        FHE.allow(toBalance, to);

        FHE.allowThis(moved);
        FHE.allow(moved, from);
        FHE.allow(moved, to);
        transferred = moved;
    }
}
