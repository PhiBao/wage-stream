import { NextResponse } from "next/server";
import { getPlatformWallet, getWalletBalance } from "@/lib/circle-api";

export async function GET() {
  try {
    const wallet = await getPlatformWallet();
    if (!wallet) {
      return NextResponse.json({ error: "No platform wallet found" }, { status: 404 });
    }

    const balances = await getWalletBalance(wallet.id);
    const usdc = balances.tokenBalances?.find((t) => t.token.symbol === "USDC");

    return NextResponse.json({
      wallet,
      balances: { usdc: usdc?.amount ?? "0" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
