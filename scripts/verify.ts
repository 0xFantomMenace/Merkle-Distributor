/**
 * Contract Verification Script
 *
 * Verifies a deployed MerkleDistributor contract on block explorers.
 *
 * Usage:
 *   npx hardhat run scripts/verify.ts --network <network>
 *
 * Before running:
 *   1. Deploy the contract using deploy.ts
 *   2. Configure the verification parameters below
 *   3. Ensure your hardhat.config.ts has the correct etherscan API key
 */

import hre from "hardhat";

// ============================================================================
// VERIFICATION CONFIGURATION - Update these values before verifying
// ============================================================================

const CONFIG = {
  // The deployed contract address
  CONTRACT_ADDRESS: "0x0000000000000000000000000000000000000000",

  // Constructor arguments (must match deployment)
  TOKEN_ADDRESS: "0x0000000000000000000000000000000000000000",
  MERKLE_ROOT: "0x0000000000000000000000000000000000000000000000000000000000000000",

  // Set END_TIME if using MerkleDistributorWithDeadline, otherwise set to null
  END_TIME: null as number | null,
};

// ============================================================================

/**
 * Validates the verification configuration
 */
function validateConfig(): void {
  if (CONFIG.CONTRACT_ADDRESS === "0x0000000000000000000000000000000000000000") {
    throw new Error("CONTRACT_ADDRESS not configured");
  }

  if (CONFIG.TOKEN_ADDRESS === "0x0000000000000000000000000000000000000000") {
    throw new Error("TOKEN_ADDRESS not configured");
  }

  if (CONFIG.MERKLE_ROOT === "0x0000000000000000000000000000000000000000000000000000000000000000") {
    throw new Error("MERKLE_ROOT not configured");
  }
}

/**
 * Main verification function
 */
async function main(): Promise<void> {
  console.log("=".repeat(60));
  console.log("  Merkle Distributor - Contract Verification");
  console.log("=".repeat(60));

  // Validate configuration
  validateConfig();

  const network = await hre.ethers.provider.getNetwork();
  console.log(`\n  Network:  ${network.name} (Chain ID: ${network.chainId})`);
  console.log(`  Contract: ${CONFIG.CONTRACT_ADDRESS}`);

  // Build constructor arguments
  const constructorArgs = CONFIG.END_TIME !== null
    ? [CONFIG.TOKEN_ADDRESS, CONFIG.MERKLE_ROOT, CONFIG.END_TIME]
    : [CONFIG.TOKEN_ADDRESS, CONFIG.MERKLE_ROOT];

  console.log("\n  Constructor arguments:");
  console.log(`  - Token:       ${CONFIG.TOKEN_ADDRESS}`);
  console.log(`  - Merkle Root: ${CONFIG.MERKLE_ROOT}`);
  if (CONFIG.END_TIME !== null) {
    console.log(`  - End Time:    ${CONFIG.END_TIME}`);
  }

  console.log("\n  Verifying...");

  try {
    await hre.run("verify:verify", {
      address: CONFIG.CONTRACT_ADDRESS,
      constructorArguments: constructorArgs,
    });

    console.log("-".repeat(60));
    console.log("  Verification successful!");
    console.log("-".repeat(60));
  } catch (error: any) {
    if (error.message.includes("Already Verified")) {
      console.log("-".repeat(60));
      console.log("  Contract is already verified!");
      console.log("-".repeat(60));
    } else {
      throw error;
    }
  }
}

main().catch((error) => {
  console.error("Verification failed:", error.message);
  process.exitCode = 1;
});
