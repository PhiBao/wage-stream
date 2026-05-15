import { config } from "dotenv";
import { createPublicClient, createWalletClient, http, getContract } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { readFileSync } from "fs";

config();

const arcTestnet = {
  id: 5042002,
  name: "Arc Testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 6 },
  rpcUrls: { default: { http: ["https://rpc.testnet.arc.network"] } },
  blockExplorers: { default: { name: "ArcScan", url: "https://testnet.arcscan.app" } },
};

const USDC_ON_ARC_TESTNET = "0x3600000000000000000000000000000000000000";

const account = privateKeyToAccount(process.env.DEPLOYER_PRIVATE_KEY);

const publicClient = createPublicClient({ chain: arcTestnet, transport: http() });
const walletClient = createWalletClient({ account, chain: arcTestnet, transport: http() });

const artifact = JSON.parse(
  readFileSync(new URL("../artifacts/contracts/PayrollStream.sol/PayrollStream.json", import.meta.url))
);

async function main() {
  console.log("Deployer:", account.address);
  console.log("USDC:", USDC_ON_ARC_TESTNET);
  console.log("Chain:", arcTestnet.id, "\n");

  const hash = await walletClient.deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode,
    args: [USDC_ON_ARC_TESTNET],
  });

  console.log("Deploy tx:", hash);

  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  const contractAddress = receipt.contractAddress;

  console.log("\n✅ PayrollStream deployed to:", contractAddress);
  console.log("Explorer:", `https://testnet.arcscan.app/address/${contractAddress}`);
}

main().catch(console.error);
