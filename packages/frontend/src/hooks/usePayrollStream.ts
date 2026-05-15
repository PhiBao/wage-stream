"use client";

import { useReadContract } from "wagmi";
import { PAYROLL_STREAM_ADDRESS, PAYROLL_STREAM_ABI, USDC_ADDRESS, USDC_ABI } from "@/lib/config";
import { type Address, encodeFunctionData } from "viem";
import { useWallet } from "@/hooks/useWallet";
import { waitForReceipt } from "@/lib/tx-utils";

export function useEmployerStreams(employer: Address | undefined) {
  return useReadContract({
    address: PAYROLL_STREAM_ADDRESS,
    abi: PAYROLL_STREAM_ABI,
    functionName: "getStreamsForEmployer",
    args: employer ? [employer] : undefined,
    query: { enabled: !!employer, refetchInterval: 5000 },
  });
}

export function useWorkerStreams(worker: Address | undefined) {
  return useReadContract({
    address: PAYROLL_STREAM_ADDRESS,
    abi: PAYROLL_STREAM_ABI,
    functionName: "getStreamsForWorker",
    args: worker ? [worker] : undefined,
    query: { enabled: !!worker, refetchInterval: 5000 },
  });
}

export function useStream(streamId: bigint | undefined) {
  return useReadContract({
    address: PAYROLL_STREAM_ADDRESS,
    abi: PAYROLL_STREAM_ABI,
    functionName: "streams",
    args: streamId !== undefined ? [streamId] : undefined,
    query: { enabled: streamId !== undefined },
  });
}

export function useStreamStatus(streamId: bigint | undefined) {
  return useReadContract({
    address: PAYROLL_STREAM_ADDRESS,
    abi: PAYROLL_STREAM_ABI,
    functionName: "getStreamStatus",
    args: streamId !== undefined ? [streamId] : undefined,
    query: { enabled: streamId !== undefined, refetchInterval: 2000 },
  });
}

export function useAvailable(streamId: bigint | undefined) {
  return useReadContract({
    address: PAYROLL_STREAM_ADDRESS,
    abi: PAYROLL_STREAM_ABI,
    functionName: "getAvailable",
    args: streamId !== undefined ? [streamId] : undefined,
    query: { enabled: streamId !== undefined, refetchInterval: 2000 },
  });
}

export function useUSDCBalance(address: Address | undefined) {
  return useReadContract({
    address: USDC_ADDRESS,
    abi: USDC_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 5000 },
  });
}

export function useUSDCAllowance(owner: Address | undefined) {
  return useReadContract({
    address: USDC_ADDRESS,
    abi: USDC_ABI,
    functionName: "allowance",
    args: owner ? [owner, PAYROLL_STREAM_ADDRESS] : undefined,
    query: { enabled: !!owner },
  });
}

export function useCancelStream() {
  const { sendTransaction } = useWallet();

  const cancel = async (streamId: bigint): Promise<string> => {
    const data = encodeFunctionData({
      abi: PAYROLL_STREAM_ABI,
      functionName: "cancelStream",
      args: [streamId],
    });
    const hash = await sendTransaction({ to: PAYROLL_STREAM_ADDRESS, data });
    await waitForReceipt(hash);
    return hash;
  };

  return { cancel };
}

export function useWithdrawStream() {
  const { sendTransaction } = useWallet();

  const withdraw = async (streamId: bigint, amount: bigint): Promise<string> => {
    const data = encodeFunctionData({
      abi: PAYROLL_STREAM_ABI,
      functionName: "withdraw",
      args: [streamId, amount],
    });
    const hash = await sendTransaction({ to: PAYROLL_STREAM_ADDRESS, data });
    await waitForReceipt(hash);
    return hash;
  };

  return { withdraw };
}
