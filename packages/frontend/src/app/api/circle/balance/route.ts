import { NextRequest, NextResponse } from "next/server";
import { getWalletBalance, getWalletByAddress } from "@/lib/circle-api";

export async function GET(req: NextRequest) {
  try {
    const address = req.nextUrl.searchParams.get("address");
    if (!address) {
      return NextResponse.json({ error: "address required" }, { status: 400 });
    }

    const wallet = await getWalletByAddress(address);
    if (!wallet) {
      return NextResponse.json({ balance: "0" });
    }

    const balances = await getWalletBalance(wallet.id);
    const usdc = balances.tokenBalances?.find((t) => t.token.symbol === "USDC");
    return NextResponse.json({ balance: usdc?.amount ?? "0", wallet });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get balance";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
