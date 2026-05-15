import { viem } from "hardhat";

const USDC_ON_ARC_TESTNET = "0x3600000000000000000000000000000000000000";

async function main() {
  const publicClient = await viem.getPublicClient();
  const [deployer] = await viem.getWalletClients();

  console.log("Deploying PayrollStream...");
  console.log("Deployer:", deployer.account.address);
  console.log("USDC:", USDC_ON_ARC_TESTNET);

  const payrollStream = await viem.deployContract("PayrollStream", [USDC_ON_ARC_TESTNET]);
  console.log("PayrollStream deployed to:", payrollStream.address);

  console.log("\nVerify on explorer:");
  console.log(`https://testnet.arcscan.app/address/${payrollStream.address}`);
}

main().catch(console.error);
