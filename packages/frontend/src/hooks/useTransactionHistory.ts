"use client";

import { useState, useEffect, useCallback } from "react";
import { createPublicClient, http, type Address } from "viem";
import { arcTestnet, PAYROLL_STREAM_ADDRESS, PAYROLL_STREAM_ABI } from "@/lib/config";
import { formatUSDC } from "@/lib/utils";

const publicClient = createPublicClient({ chain: arcTestnet, transport: http() });

const LOGS_BATCH_SIZE = 10000n;
const DEPLOYMENT_BLOCK = 42326000n;

export interface TxEvent {
  type: "StreamCreated" | "Withdrawn" | "StreamCancelled";
  txHash: string;
  blockNumber: bigint;
  timestamp: number;
  streamId: bigint;
  employer: Address;
  worker: Address;
  amount: bigint;
  duration?: bigint;
}

const STORAGE_KEY = "wagestream_tx_cache";
const STORAGE_TS_KEY = "wagestream_tx_cache_ts";

function loadCache(): Map<string, TxEvent[]> {
  if (typeof window === "undefined") return new Map();
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return new Map();
    const parsed = JSON.parse(data) as Record<string, TxEvent[]>;
    const map = new Map<string, TxEvent[]>();
    for (const [k, v] of Object.entries(parsed)) {
      map.set(k, v.map((e) => ({
        ...e,
        streamId: BigInt(e.streamId),
        amount: BigInt(e.amount),
        blockNumber: BigInt(e.blockNumber),
        duration: e.duration ? BigInt(e.duration) : undefined,
      })));
    }
    return map;
  } catch {
    return new Map();
  }
}

function saveCache(cache: Map<string, TxEvent[]>) {
  if (typeof window === "undefined") return;
  const obj: Record<string, any> = {};
  for (const [k, v] of cache.entries()) {
    obj[k] = v.map((e) => ({
      ...e,
      streamId: e.streamId.toString(),
      amount: e.amount.toString(),
      blockNumber: e.blockNumber.toString(),
      duration: e.duration?.toString(),
    }));
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  localStorage.setItem(STORAGE_TS_KEY, String(Date.now()));
}

async function getBlockTimestamp(blockNumber: bigint): Promise<number> {
  try {
    const block = await publicClient.getBlock({ blockNumber });
    return Number(block.timestamp) * 1000;
  } catch {
    return Date.now();
  }
}

async function getLogsPaginated(eventName: string, indexedArgs: Record<string, Address> | undefined, fromBlock: bigint, toBlock: bigint) {
  const allLogs: any[] = [];
  let from = fromBlock;
  while (from <= toBlock) {
    const to = from + LOGS_BATCH_SIZE - 1n < toBlock ? from + LOGS_BATCH_SIZE - 1n : toBlock;
    try {
      const logs = await publicClient.getContractEvents({
        address: PAYROLL_STREAM_ADDRESS,
        abi: PAYROLL_STREAM_ABI,
        eventName: eventName as any,
        args: indexedArgs as any,
        fromBlock: from,
        toBlock: to,
      });
      allLogs.push(...logs);
    } catch (err) {
      console.warn(`getLogs ${eventName} [${from}-${to}] failed:`, err);
    }
    from = to + 1n;
  }
  return allLogs;
}

export function useTransactionHistory(address: Address | undefined) {
  const [events, setEvents] = useState<TxEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async () => {
    if (!address) { setEvents([]); setLoading(false); return; }

    const cache = loadCache();
    const cached = cache.get(address.toLowerCase());

    try {
      const latest = await publicClient.getBlockNumber();

      const [createdLogs, withdrawnLogs, cancelledLogs] = await Promise.all([
        getLogsPaginated("StreamCreated", { employer: address }, DEPLOYMENT_BLOCK, latest),
        getLogsPaginated("Withdrawn", { worker: address }, DEPLOYMENT_BLOCK, latest),
        getLogsPaginated("StreamCancelled", undefined, DEPLOYMENT_BLOCK, latest),
      ]);

      const newEvents: TxEvent[] = [];

      for (const log of createdLogs) {
        const a = log.args as { id: bigint; employer: Address; worker: Address; totalDeposit: bigint; duration: bigint };
        const ts = await getBlockTimestamp(log.blockNumber ?? 0n);
        newEvents.push({
          type: "StreamCreated",
          txHash: log.transactionHash,
          blockNumber: log.blockNumber ?? 0n,
          timestamp: ts,
          streamId: a.id!,
          employer: a.employer!,
          worker: a.worker!,
          amount: a.totalDeposit!,
          duration: a.duration,
        });
      }

      for (const log of withdrawnLogs) {
        const a = log.args as { id: bigint; worker: Address; amount: bigint };
        const ts = await getBlockTimestamp(log.blockNumber ?? 0n);
        newEvents.push({
          type: "Withdrawn",
          txHash: log.transactionHash,
          blockNumber: log.blockNumber ?? 0n,
          timestamp: ts,
          streamId: a.id!,
          employer: "0x0000000000000000000000000000000000000000" as Address,
          worker: a.worker!,
          amount: a.amount!,
        });
      }

      for (const log of cancelledLogs) {
        const a = log.args as { id: bigint; refundAmount: bigint };
        const ts = await getBlockTimestamp(log.blockNumber ?? 0n);
        newEvents.push({
          type: "StreamCancelled",
          txHash: log.transactionHash,
          blockNumber: log.blockNumber ?? 0n,
          timestamp: ts,
          streamId: a.id!,
          employer: address,
          worker: "0x0000000000000000000000000000000000000000" as Address,
          amount: a.refundAmount!,
        });
      }

      const all = [...(cached || []), ...newEvents].sort((a, b) => Number(b.blockNumber - a.blockNumber));
      const deduped = all.filter((e, i, arr) => arr.findIndex((x) => x.txHash === e.txHash && x.type === e.type) === i);
      setEvents(deduped);

      const updatedCache = loadCache();
      updatedCache.set(address.toLowerCase(), deduped);
      saveCache(updatedCache);
    } catch (err) {
      console.error("Failed to fetch events:", err);
      if (cached) setEvents(cached);
    }

    setLoading(false);
  }, [address]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const refetch = useCallback(() => { fetchEvents(); }, [fetchEvents]);

  return { events, loading, refetch };
}
