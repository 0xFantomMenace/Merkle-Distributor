/**
 * Merkle Distributor Deployment Script
 *
 * Deploys a MerkleDistributor or MerkleDistributorWithDeadline contract.
 *
 * Usage:
 *   npx hardhat run scripts/deploy.ts --network <network>
 *
 * Before running:
 *   1. Generate merkle root using: npx ts-node scripts/generateMerkleRoot.ts -i <input.json>
 *   2. Configure the deployment parameters below
 *   3. Ensure your .env file has DEPLOYER_PRIVATE_KEY set
 */

import { ethers } from "hardhat";

// ============================================================================
// DEPLOYMENT CONFIGURATION - Update these values before deploying
// ============================================================================

const CONFIG = {
  // The ERC20 token address to be distributed
  TOKEN_ADDRESS: "0x0000000000000000000000000000000000000000",

  // The merkle root from generateMerkleRoot.ts output
  MERKLE_ROOT: "0x0000000000000000000000000000000000000000000000000000000000000000",

  // Unix timestamp when claiming ends (set to 0 for no deadline)
  // Use https://www.epochconverter.com/ to convert dates
  END_TIME: 0,

  // Set to true to use MerkleDistributorWithDeadline (allows owner withdrawal after deadline)
  // Set to false to use basic MerkleDistributor (no deadline, no withdrawal)
  USE_DEADLINE: true,
};

// ============================================================================

/**
 * Validates the deployment configuration
 */
function validateConfig(): void {
  if (CONFIG.TOKEN_ADDRESS === "0x0000000000000000000000000000000000000000") {
    throw new Error("TOKEN_ADDRESS not configured - update CONFIG.TOKEN_ADDRESS");
  }

  if (CONFIG.MERKLE_ROOT === "0x0000000000000000000000000000000000000000000000000000000000000000") {
    throw new Error("MERKLE_ROOT not configured - run generateMerkleRoot.ts first");
  }

  if (CONFIG.USE_DEADLINE && CONFIG.END_TIME === 0) {
    throw new Error("END_TIME must be set when USE_DEADLINE is true");
  }

  if (CONFIG.USE_DEADLINE && CONFIG.END_TIME < Math.floor(Date.now() / 1000)) {
    console.warn("WARNING: END_TIME is in the past!");
  }
}

/**
 * Main deployment function
 */
async function main(): Promise<void> {
  console.log("=".repeat(60));
  console.log("  Merkle Distributor - Deployment");
  console.log("=".repeat(60));

  // Validate configuration
  validateConfig();

  // Get deployer info
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log(`\n  Network:  ${network.name} (Chain ID: ${network.chainId})`);
  console.log(`  Deployer: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`  Balance:  ${ethers.formatEther(balance)} ETH`);

  // Display configuration
  console.log("\n  Configuration:");
  console.log(`  - Token:       ${CONFIG.TOKEN_ADDRESS}`);
  console.log(`  - Merkle Root: ${CONFIG.MERKLE_ROOT}`);
  console.log(`  - Contract:    ${CONFIG.USE_DEADLINE ? "MerkleDistributorWithDeadline" : "MerkleDistributor"}`);

  if (CONFIG.USE_DEADLINE) {
    const endDate = new Date(CONFIG.END_TIME * 1000);
    console.log(`  - End Time:    ${CONFIG.END_TIME} (${endDate.toUTCString()})`);
  }

  console.log("\n  Deploying...");

  let contractAddress: string;

  if (CONFIG.USE_DEADLINE) {
    // Deploy MerkleDistributorWithDeadline
    const MerkleDistributor = await ethers.getContractFactory("MerkleDistributorWithDeadline");
    const distributor = await MerkleDistributor.deploy(
      CONFIG.TOKEN_ADDRESS,
      CONFIG.MERKLE_ROOT,
      CONFIG.END_TIME
    );
    await distributor.waitForDeployment();
    contractAddress = await distributor.getAddress();
  } else {
    // Deploy basic MerkleDistributor
    const MerkleDistributor = await ethers.getContractFactory("MerkleDistributor");
    const distributor = await MerkleDistributor.deploy(
      CONFIG.TOKEN_ADDRESS,
      CONFIG.MERKLE_ROOT
    );
    await distributor.waitForDeployment();
    contractAddress = await distributor.getAddress();
  }

  console.log("-".repeat(60));
  console.log(`  Contract deployed at: ${contractAddress}`);
  console.log("-".repeat(60));

  console.log("\n  Next steps:");
  console.log(`  1. Transfer tokens to the contract: ${contractAddress}`);
  console.log("  2. Verify the contract:");
  console.log(`     npx hardhat verify --network ${network.name} ${contractAddress} \\`);

  if (CONFIG.USE_DEADLINE) {
    console.log(`       "${CONFIG.TOKEN_ADDRESS}" "${CONFIG.MERKLE_ROOT}" "${CONFIG.END_TIME}"`);
  } else {
    console.log(`       "${CONFIG.TOKEN_ADDRESS}" "${CONFIG.MERKLE_ROOT}"`);
  }

  console.log("  3. Share the merkle output JSON with your frontend/users");
  console.log("");
}

main().catch((error) => {
  console.error("Deployment failed:", error.message);
  process.exitCode = 1;
});
