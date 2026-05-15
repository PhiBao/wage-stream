const CIRCLE_API = "https://api.circle.com/v1/w3s";
const API_KEY = process.env.CIRCLE_API_KEY!;
const WALLET_SET_ID = process.env.CIRCLE_WALLET_SET_ID!;

async function circleFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${CIRCLE_API}${path}`, {
    ...options,
    headers: {
      "Authorization": `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Circle API error ${res.status}: ${err}`);
  }
  return res.json();
}

export interface CircleWallet {
  id: string;
  address: string;
  blockchain: string;
  state: string;
  walletSetId: string;
  custodyType: string;
  accountType: string;
}

export async function listWallets(): Promise<CircleWallet[]> {
  const data = await circleFetch("/wallets");
  return data.data?.wallets ?? [];
}

export async function getWalletBalance(walletId: string): Promise<{
  tokenBalances: Array<{ token: { symbol: string }; amount: string }>;
}> {
  const data = await circleFetch(`/wallets/${walletId}/balances`);
  return data.data;
}

export async function getWalletByAddress(address: string): Promise<CircleWallet | null> {
  const wallets = await listWallets();
  return wallets.find((w) => w.address.toLowerCase() === address.toLowerCase()) ?? null;
}

export async function getPlatformWallet(): Promise<CircleWallet | null> {
  const wallets = await listWallets();
  return wallets[0] ?? null;
}
