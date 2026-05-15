import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";

export interface LocalWallet {
  id: string;
  address: string;
  privateKey: string;
  label: string;
  createdAt: number;
}

const STORAGE_WALLETS = "wagestream_wallets";
const STORAGE_ACTIVE = "wagestream_active_id";

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function getLocalWallets(): LocalWallet[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(STORAGE_WALLETS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveWallets(wallets: LocalWallet[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_WALLETS, JSON.stringify(wallets));
}

export function generateLocalWallet(label?: string): LocalWallet {
  const pk = generatePrivateKey();
  const account = privateKeyToAccount(pk);
  const existing = getLocalWallets();

  const wallet: LocalWallet = {
    id: uid(),
    address: account.address,
    privateKey: pk,
    label: label || `Wallet ${existing.length + 1}`,
    createdAt: Date.now(),
  };

  existing.push(wallet);
  saveWallets(existing);
  return wallet;
}

export function removeLocalWallet(id: string): void {
  const wallets = getLocalWallets().filter((w) => w.id !== id);
  saveWallets(wallets);
  if (getActiveWalletId() === id) {
    setActiveWalletId(null);
  }
}

export function getActiveWalletId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(STORAGE_ACTIVE);
  } catch {
    return null;
  }
}

export function getActiveWallet(): LocalWallet | null {
  const id = getActiveWalletId();
  if (!id) return null;
  return getLocalWallets().find((w) => w.id === id) ?? null;
}

export function setActiveWalletId(id: string | null): void {
  if (typeof window === "undefined") return;
  if (id) {
    localStorage.setItem(STORAGE_ACTIVE, id);
  } else {
    localStorage.removeItem(STORAGE_ACTIVE);
  }
}
