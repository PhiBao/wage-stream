"use client";

import { useCircleWallet } from "./useCircleWallet";
import { type Address } from "viem";

export function detectWallet(): string {
  return "Circle Wallet";
}

export function useWallet() {
  const circle = useCircleWallet();

  return {
    address: circle.active?.address as Address | null,
    chainId: circle.active ? 5042002 : null,
    balance: circle.balance,
    connecting: circle.creating,
    walletName: "Circle Wallet",
    isOnRightChain: true,
    connect: circle.createWallet,
    disconnect: circle.disconnect,
    switchChain: async () => {},
    sendTransaction: circle.sendTransaction,
    circle,
  };
}
