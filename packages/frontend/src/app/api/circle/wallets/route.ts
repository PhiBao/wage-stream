import { listWallets } from "@/lib/circle-api";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const wallets = await listWallets();
    return NextResponse.json({ wallets });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list wallets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
