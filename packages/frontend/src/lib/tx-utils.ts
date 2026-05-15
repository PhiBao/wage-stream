import { type Address, createPublicClient, http, type TransactionReceipt } from "viem";
import { arcTestnet } from "@/lib/config";

const publicClient = createPublicClient({ chain: arcTestnet, transport: http() });

export async function waitForReceipt(hash: Address, timeoutMs = 60000): Promise<TransactionReceipt> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const receipt = await publicClient.getTransactionReceipt({ hash });
      if (receipt) {
        if (receipt.status === "reverted") {
          throw new Error("Transaction reverted onchain — check gas and allowances");
        }
        return receipt;
      }
    } catch {
      // tx not yet mined, keep polling
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`Transaction not confirmed after ${timeoutMs / 1000}s. Check ArcScan for status.`);
}

export function getExplorerUrl(hash: string): string {
  return `https://testnet.arcscan.app/tx/${hash}`;
}
