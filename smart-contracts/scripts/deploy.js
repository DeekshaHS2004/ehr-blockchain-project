const { ethers } = require("hardhat");
const fs = require("fs");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // Deploy EHRRegistry contract
  const EHRRegistry = await ethers.getContractFactory("EHRRegistry");
  const ehrRegistry = await EHRRegistry.deploy();

  await ehrRegistry.deployed();

  console.log("EHRRegistry deployed to:", ehrRegistry.address);

  // Save the contract addresses and ABI to a file for frontend use
  const contractData = {
    EHRRegistry: {
      address: ehrRegistry.address,
      abi: JSON.parse(ehrRegistry.interface.format('json'))
    }
  };

  // Create the artifacts directory if it doesn't exist
  const artifactsDir = "./artifacts/deployed";
  if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
  }

  // Write contract data to file
  fs.writeFileSync(
    `${artifactsDir}/contracts.json`,
    JSON.stringify(contractData, null, 2)
  );

  console.log("Contract addresses and ABIs saved to artifacts/deployed/contracts.json");

  // Verify deployment
  console.log("\nVerifying deployment...");
  const totalPatients = await ehrRegistry.getTotalPatients();
  console.log("Total patients:", totalPatients.toString());
  
  console.log("\nDeployment completed successfully!");
  console.log("Contract Address:", ehrRegistry.address);
  console.log("Transaction Hash:", ehrRegistry.deployTransaction.hash);
  console.log("Gas Used:", ehrRegistry.deployTransaction.gasLimit.toString());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });