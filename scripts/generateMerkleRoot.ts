/**
 * Merkle Root Generator
 *
 * Generates a Merkle tree from an input JSON file containing address-to-amount mappings.
 * Outputs a JSON file with the merkle root, proofs for each address, and total token amount.
 *
 * Usage:
 *   npx ts-node scripts/generateMerkleRoot.ts -i <input.json> -o <output.json>
 *
 * Input format (simple):
 *   { "0xAddress1": "1000000000000000000", "0xAddress2": "2000000000000000000" }
 *
 * Input format (detailed):
 *   [{ "address": "0x...", "earnings": "1000000000000000000", "reasons": "lp,user" }]
 */

import { program } from "commander";
import fs from "fs";
import path from "path";
import { parseBalanceMap } from "../src/parse-balance-map";

// Configure CLI options
program
  .name("generateMerkleRoot")
  .description("Generate Merkle root and proofs from an airdrop allocation file")
  .version("1.0.0")
  .requiredOption("-i, --input <path>", "Input JSON file with address-to-amount mappings")
  .option("-o, --output <path>", "Output JSON file path (default: merkle-output.json)")
  .option("--pretty", "Pretty print the output JSON", false);

program.parse(process.argv);

const options = program.opts();

/**
 * Main execution function
 */
async function main(): Promise<void> {
  const inputPath = options.input;
  const outputPath = options.output || "merkle-output.json";
  const prettyPrint = options.pretty;

  // Validate input file exists
  if (!fs.existsSync(inputPath)) {
    console.error(`Error: Input file not found: ${inputPath}`);
    process.exit(1);
  }

  console.log("=".repeat(60));
  console.log("  Merkle Distributor - Root Generator");
  console.log("=".repeat(60));
  console.log(`\n  Input:  ${path.resolve(inputPath)}`);
  console.log(`  Output: ${path.resolve(outputPath)}\n`);

  // Read and parse input file
  const inputJson = JSON.parse(fs.readFileSync(inputPath, { encoding: "utf8" }));

  if (typeof inputJson !== "object" || inputJson === null) {
    console.error("Error: Input file must contain a valid JSON object or array");
    process.exit(1);
  }

  // Count addresses
  const addressCount = Array.isArray(inputJson) ? inputJson.length : Object.keys(inputJson).length;
  console.log(`  Processing ${addressCount.toLocaleString()} addresses...`);

  // Generate merkle tree and proofs
  const startTime = Date.now();
  const result = parseBalanceMap(inputJson);
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

  // Write output file
  const outputContent = prettyPrint
    ? JSON.stringify(result, null, 2)
    : JSON.stringify(result);

  fs.writeFileSync(outputPath, outputContent, { encoding: "utf8" });

  // Display summary
  console.log(`\n  Generation completed in ${elapsed}s`);
  console.log("-".repeat(60));
  console.log(`  Merkle Root:  ${result.merkleRoot}`);
  console.log(`  Token Total:  ${result.tokenTotal}`);
  console.log(`  Claims Count: ${Object.keys(result.claims).length.toLocaleString()}`);
  console.log("-".repeat(60));
  console.log(`\n  Output saved to: ${outputPath}`);
  console.log("\n  Next steps:");
  console.log("  1. Copy the Merkle Root above");
  console.log("  2. Update your deployment configuration");
  console.log("  3. Run: npx hardhat run scripts/deploy.ts --network <network>");
  console.log("");
}

main().catch((error) => {
  console.error("Error:", error.message);
  process.exit(1);
});
