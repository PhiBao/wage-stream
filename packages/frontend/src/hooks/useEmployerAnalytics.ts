"use client";

import { useState, useEffect, useCallback } from "react";
import { createPublicClient, http, type Address } from "viem";
import { arcTestnet, PAYROLL_STREAM_ADDRESS, PAYROLL_STREAM_ABI } from "@/lib/config";
import { calcSavings, CORRIDORS } from "@/lib/corridors";

const publicClient = createPublicClient({ chain: arcTestnet, transport: http() });

export interface EmployerAnalytics {
  totalDeployed: bigint;
  totalPaidOut: bigint;
  activeStreams: number;
  totalStreams: number;
  lowBalanceStreams: Array<{ streamId: bigint; remaining: bigint; daysLeft: number }>;
  monthlyObligation: bigint;
  totalSavings: number;
}

export function useEmployerAnalytics(employer: Address | undefined) {
  const [analytics, setAnalytics] = useState<EmployerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    if (!employer) { setAnalytics(null); setLoading(false); return; }

    try {
      const streamIds = await publicClient.readContract({
        address: PAYROLL_STREAM_ADDRESS,
        abi: PAYROLL_STREAM_ABI,
        functionName: "getStreamsForEmployer",
        args: [employer],
      }) as bigint[];

      let totalDeployed = 0n;
      let totalPaidOut = 0n;
      let activeStreams = 0;
      const lowBalanceStreams: EmployerAnalytics["lowBalanceStreams"] = [];
      let monthlyObligation = 0n;

      for (const id of streamIds) {
        const stream = await publicClient.readContract({
          address: PAYROLL_STREAM_ADDRESS,
          abi: PAYROLL_STREAM_ABI,
          functionName: "streams",
          args: [id],
        }) as [bigint, Address, Address, bigint, bigint, bigint, bigint, bigint, boolean];

        const [, , worker, totalDeposit, startTime, endTime, amountPerSecond, withdrawn, active] = stream;

        totalDeployed += totalDeposit;
        totalPaidOut += withdrawn;

        if (active) {
          activeStreams++;
          const now = BigInt(Math.floor(Date.now() / 1000));
          const remaining = totalDeposit - withdrawn;
          const timeLeft = endTime > now ? Number(endTime - now) : 0;
          const daysLeft = Math.floor(timeLeft / 86400);

          monthlyObligation += amountPerSecond * 86400n * 30n;

          if (daysLeft < 7) {
            lowBalanceStreams.push({ streamId: id, remaining, daysLeft });
          }
        }
      }

      const totalUsdc = Number(totalDeployed) / 1e6;
      const avgCorridor = CORRIDORS[0];
      const totalSavings = calcSavings(totalUsdc * 3.6725, avgCorridor);

      setAnalytics({
        totalDeployed,
        totalPaidOut,
        activeStreams,
        totalStreams: streamIds.length,
        lowBalanceStreams,
        monthlyObligation,
        totalSavings,
      });
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
    }

    setLoading(false);
  }, [employer]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  const refetch = useCallback(() => { fetchAnalytics(); }, [fetchAnalytics]);

  return { analytics, loading, refetch };
}
