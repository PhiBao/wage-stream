"use client";

import { useEffect, useState, useRef } from "react";
import { useStream, useStreamStatus } from "@/hooks/usePayrollStream";
import { formatUSDC } from "@/lib/utils";
import { usdcToAed, formatAed } from "@/lib/fx";
import { Badge } from "@/components/ui/badge";

interface StreamVisualizerProps {
  streamId: bigint;
}

export function StreamVisualizer({ streamId }: StreamVisualizerProps) {
  const { data: status, refetch } = useStreamStatus(streamId);
  const { data: stream } = useStream(streamId);
  const [displayAmount, setDisplayAmount] = useState("0.00");
  const [displayAed, setDisplayAed] = useState("0.00");
  const [percentComplete, setPercentComplete] = useState(0);
  const [timeLeft, setTimeLeft] = useState("");
  const animRef = useRef<number>(0);

  useEffect(() => {
    if (!status || !stream) return;

    const totalVested = status[0] as bigint;
    const available = status[1] as bigint;
    const withdrawn = status[2] as bigint;
    const isActive = status[3] as boolean;
    const totalDeposit = stream[3] as bigint;
    const amountPerSecond = stream[6] as bigint;
    const startTime = stream[4] as bigint;
    const endTime = stream[5] as bigint;

    const update = () => {
      const now = BigInt(Math.floor(Date.now() / 1000));
      const elapsed = now - startTime;
      let currentVested = elapsed * amountPerSecond;
      if (currentVested > totalDeposit) currentVested = totalDeposit;

      const effectiveVested = currentVested > withdrawn ? currentVested : withdrawn;
      setDisplayAmount(formatUSDC(effectiveVested));

      const aedVal = usdcToAed(Number(effectiveVested) / 1e6);
      setDisplayAed(aedVal.toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

      const pct = totalDeposit > 0n ? Number((effectiveVested * 10000n) / totalDeposit) / 100 : 0;
      setPercentComplete(Math.min(pct, 100));

      if (isActive && endTime > now) {
        const remaining = Number(endTime - now);
        const hours = Math.floor(remaining / 3600);
        const mins = Math.floor((remaining % 3600) / 60);
        const secs = remaining % 60;
        setTimeLeft(`${hours}h ${mins}m ${secs}s`);
      } else if (!isActive) {
        setTimeLeft("Cancelled");
      } else {
        setTimeLeft("Completed");
      }

      animRef.current = requestAnimationFrame(update);
    };

    animRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animRef.current);
  }, [status, stream]);

  if (!stream) return null;

  const totalDeposit = stream[3] as bigint;
  const withdrawn = stream[7] as bigint;
  const active = stream[8] as boolean;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">Vested</span>
        <div className="flex items-center gap-2">
          <Badge variant={active ? "active" : "default"}>
            {active ? "Streaming" : "Ended"}
          </Badge>
          {timeLeft && (
            <span className="text-xs text-muted">{timeLeft}</span>
          )}
        </div>
      </div>

      <div className="relative">
        <div className="text-3xl font-mono font-bold tabular-nums animate-count-up">
          ${displayAmount}
          <span className="text-sm text-muted font-normal ml-1">
            / {formatUSDC(totalDeposit)} USDC
          </span>
        </div>
        <div className="text-lg font-mono text-muted mt-0.5">
          {displayAed} AED
        </div>
        {active && (
          <div className="flex items-center gap-2 mt-1">
            <div className="w-1.5 h-1.5 rounded-full bg-accent animate-stream-pulse" />
            <span className="text-xs text-accent">Receiving per second</span>
          </div>
        )}
      </div>

      <div className="relative h-2 rounded-full bg-card overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
          style={{ width: `${percentComplete}%` }}
        />
      </div>

      <div className="flex justify-between text-xs text-muted">
        <span>{(withdrawn > 0n) ? `${formatUSDC(withdrawn)} withdrawn` : "0.00 withdrawn"}</span>
        <span>{percentComplete.toFixed(1)}%</span>
      </div>
    </div>
  );
}
