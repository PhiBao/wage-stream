"use client";

import { useState, useCallback, useEffect } from "react";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { createPublicClient, createWalletClient, http, type Address, parseGwei } from "viem";
import { arcTestnet } from "@/lib/config";
import { USDC_ABI, USDC_ADDRESS } from "@/lib/config";
import {
  type LocalWallet,
  getLocalWallets,
  generateLocalWallet,
  removeLocalWallet,
  getActiveWallet,
  getActiveWalletId,
  setActiveWalletId,
} from "@/lib/circle-types";

const publicClient = createPublicClient({ chain: arcTestnet, transport: http() });

function getSigner(wallet: LocalWallet) {
  const account = privateKeyToAccount(wallet.privateKey as `0x${string}`);
  return createWalletClient({ account, chain: arcTestnet, transport: http() });
}

export function useCircleWallet() {
  const [wallets, setWallets] = useState<LocalWallet[]>([]);
  const [active, setActive] = useState<LocalWallet | null>(null);
  const [balance, setBalance] = useState<string>("0.00");
  const [creating, setCreating] = useState(false);

  const refresh = useCallback(() => {
    const w = getLocalWallets();
    const a = getActiveWallet();
    setWallets(w);
    setActive(a);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!active) { setBalance("0.00"); return; }
    let cancelled = false;
    const fetchBalance = async () => {
      try {
        const bal = await publicClient.readContract({
          address: USDC_ADDRESS,
          abi: USDC_ABI,
          functionName: "balanceOf",
          args: [active.address as Address],
        });
        if (!cancelled) {
          const divisor = 10n ** 6n;
          const whole = bal / divisor;
          const fraction = bal % divisor;
          setBalance(`${whole.toLocaleString()}.${fraction.toString().padStart(6, "0").slice(0, 2)}`);
        }
      } catch { if (!cancelled) setBalance("0.00"); }
    };
    fetchBalance();
    const interval = setInterval(fetchBalance, 10000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [active]);

  const createWallet = useCallback(() => {
    setCreating(true);
    try {
      const wallet = generateLocalWallet();
      setActiveWalletId(wallet.id);
      refresh();
      return wallet;
    } finally {
      setCreating(false);
    }
  }, [refresh]);

  const selectWallet = useCallback((wallet: LocalWallet) => {
    setActiveWalletId(wallet.id);
    setActive(wallet);
  }, []);

  const deleteWallet = useCallback((id: string) => {
    removeLocalWallet(id);
    refresh();
  }, [refresh]);

  const disconnect = useCallback(() => {
    setActive(null);
    setActiveWalletId(null);
  }, []);

  const sendTransaction = useCallback(async (tx: { to: Address; data: `0x${string}`; value?: string }): Promise<Address> => {
    if (!active) throw new Error("No wallet connected");
    const signer = getSigner(active);

    const gas = await publicClient.estimateGas({
      account: active.address as Address,
      to: tx.to,
      data: tx.data,
      value: tx.value ? BigInt(tx.value) : 0n,
    });

    const hash = await signer.sendTransaction({
      to: tx.to,
      data: tx.data,
      value: tx.value ? BigInt(tx.value) : 0n,
      gas: gas * 12n / 10n,
      maxFeePerGas: parseGwei("25"),
      maxPriorityFeePerGas: parseGwei("1"),
    });

    return hash;
  }, [active]);

  return {
    wallets,
    active,
    balance,
    creating,
    createWallet,
    selectWallet,
    deleteWallet,
    disconnect,
    sendTransaction,
  };
}
