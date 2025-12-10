/**
 * Parse Balance Map
 *
 * Parses an input JSON file of address-to-amount mappings and generates
 * the complete merkle tree data needed for deployment and claiming.
 *
 * Supports two input formats:
 * - Simple: { "0xAddress": "amount_in_wei" }
 * - Detailed: [{ address, earnings, reasons }]
 *
 * Output includes:
 * - merkleRoot: The root hash for the smart contract
 * - tokenTotal: Sum of all allocations (for funding the contract)
 * - claims: Per-address proof data for the frontend
 */

import { BigNumber, utils } from "ethers";
import BalanceTree from "./balance-tree";

const { isAddress, getAddress } = utils;

/**
 * Output format for the merkle distribution data
 * This is the blob that gets distributed and pinned to IPFS.
 * It is completely sufficient for recreating the entire merkle tree.
 * Anyone can verify that all distributions are included in the tree.
 */
export interface MerkleDistributorInfo {
  merkleRoot: string;
  tokenTotal: string;
  claims: {
    [account: string]: {
      index: number;
      amount: string;
      proof: string[];
      flags?: {
        [flag: string]: boolean;
      };
    };
  };
}

/** Simple input format: address -> amount mapping */
type OldFormat = { [account: string]: number | string };

/** Detailed input format with optional flags */
type NewFormat = { address: string; earnings: string; reasons: string };

/**
 * Parses a balance map and generates the complete merkle tree data
 *
 * @param balances - Input balances in either simple or detailed format
 * @returns MerkleDistributorInfo with root, total, and per-address claims
 * @throws Error if any address is invalid or has zero/negative amount
 */
export function parseBalanceMap(balances: OldFormat | NewFormat[]): MerkleDistributorInfo {
  // Convert old format to new format if necessary
  const balancesInNewFormat: NewFormat[] = Array.isArray(balances)
    ? balances
    : Object.keys(balances).map(
        (account): NewFormat => ({
          address: account,
          // Handle both string and number inputs, converting large numbers safely
          earnings: typeof balances[account] === "string"
            ? balances[account] as string
            : `0x${BigNumber.from(balances[account].toString()).toHexString().slice(2)}`,
          reasons: "",
        })
      );

  // Parse and validate all addresses, building the data map
  const dataByAddress = balancesInNewFormat.reduce<{
    [address: string]: { amount: BigNumber; flags?: { [flag: string]: boolean } };
  }>((memo, { address: account, earnings, reasons }) => {
    // Validate address format
    if (!isAddress(account)) {
      throw new Error(`Found invalid address: ${account}`);
    }

    // Normalize address to checksummed format
    const parsed = getAddress(account);

    // Check for duplicates
    if (memo[parsed]) {
      throw new Error(`Duplicate address: ${parsed}`);
    }

    // Parse and validate amount
    const parsedNum = BigNumber.from(earnings);
    if (parsedNum.lte(0)) {
      throw new Error(`Invalid amount for account: ${account}`);
    }

    // Parse optional flags from reasons string
    const flags = {
      isSOCKS: reasons.includes("socks"),
      isLP: reasons.includes("lp"),
      isUser: reasons.includes("user"),
    };

    memo[parsed] = {
      amount: parsedNum,
      ...(reasons === "" ? {} : { flags }),
    };

    return memo;
  }, {});

  // Sort addresses for deterministic tree construction
  const sortedAddresses = Object.keys(dataByAddress).sort();

  // Build the merkle tree
  const tree = new BalanceTree(
    sortedAddresses.map((address) => ({
      account: address,
      amount: dataByAddress[address].amount,
    }))
  );

  // Generate claims with proofs for each address
  const claims = sortedAddresses.reduce<{
    [address: string]: {
      amount: string;
      index: number;
      proof: string[];
      flags?: { [flag: string]: boolean };
    };
  }>((memo, address, index) => {
    const { amount, flags } = dataByAddress[address];

    memo[address] = {
      index,
      amount: amount.toHexString(),
      proof: tree.getProof(index, address, amount),
      ...(flags ? { flags } : {}),
    };

    return memo;
  }, {});

  // Calculate total token amount
  const tokenTotal: BigNumber = sortedAddresses.reduce<BigNumber>(
    (memo, key) => memo.add(dataByAddress[key].amount),
    BigNumber.from(0)
  );

  return {
    merkleRoot: tree.getHexRoot(),
    tokenTotal: tokenTotal.toHexString(),
    claims,
  };
}
