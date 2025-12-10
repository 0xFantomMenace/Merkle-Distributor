/**
 * BalanceTree - Merkle Tree for Token Distributions
 *
 * A specialized Merkle tree implementation for token airdrops.
 * Each leaf node is the hash of: keccak256(abi.encode(index, account, amount))
 *
 * The index is included to prevent proof reuse across different positions,
 * and allows the smart contract to track claims efficiently using bitmaps.
 */

import MerkleTree from "./merkle-tree";
import { BigNumber, utils } from "ethers";

export default class BalanceTree {
  private readonly tree: MerkleTree;

  /**
   * Constructs a new BalanceTree from account/amount pairs
   * @param balances - Array of objects with account addresses and amounts
   */
  constructor(balances: { account: string; amount: BigNumber }[]) {
    this.tree = new MerkleTree(
      balances.map(({ account, amount }, index) => {
        return BalanceTree.toNode(index, account, amount);
      })
    );
  }

  /**
   * Verifies a merkle proof for a claim
   * @param index - The claim index
   * @param account - The account address
   * @param amount - The claim amount
   * @param proof - Array of proof elements
   * @param root - The merkle root to verify against
   * @returns True if the proof is valid
   */
  public static verifyProof(
    index: number | BigNumber,
    account: string,
    amount: BigNumber,
    proof: Buffer[],
    root: Buffer
  ): boolean {
    let pair = BalanceTree.toNode(index, account, amount);

    for (const item of proof) {
      pair = MerkleTree.combinedHash(pair, item);
    }

    return pair.equals(root);
  }

  /**
   * Creates a leaf node hash from claim data
   * Matches the Solidity: keccak256(abi.encodePacked(index, account, amount))
   *
   * @param index - The claim index (position in sorted list)
   * @param account - The account address
   * @param amount - The claim amount in wei
   * @returns Buffer containing the leaf hash
   */
  public static toNode(index: number | BigNumber, account: string, amount: BigNumber): Buffer {
    return Buffer.from(
      utils.solidityKeccak256(["uint256", "address", "uint256"], [index, account, amount]).substr(2),
      "hex"
    );
  }

  /**
   * Gets the merkle root as a hex string
   * @returns 0x-prefixed hex string of the root
   */
  public getHexRoot(): string {
    return this.tree.getHexRoot();
  }

  /**
   * Generates a merkle proof for a specific claim
   * @param index - The claim index
   * @param account - The account address
   * @param amount - The claim amount
   * @returns Array of hex strings forming the proof
   */
  public getProof(index: number | BigNumber, account: string, amount: BigNumber): string[] {
    return this.tree.getHexProof(BalanceTree.toNode(index, account, amount));
  }
}
