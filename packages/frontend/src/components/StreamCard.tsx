"use client";

import { useStream } from "@/hooks/usePayrollStream";
import { StreamVisualizer } from "./StreamVisualizer";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { shortenAddress } from "@/lib/utils";
import { Card } from "./ui/card";
import { getExplorerUrl } from "@/lib/tx-utils";
import { usdcToAed, formatAed } from "@/lib/fx";

interface StreamCardProps {
  streamId: bigint;
  role: "employer" | "worker";
  onCancel?: (id: bigint) => void;
  onWithdraw?: (id: bigint) => void;
  withdrawAvailable?: bigint;
  withdrawing?: boolean;
  error?: string | null;
  txHash?: string | null;
}

function formatPeriod(seconds: bigint): string {
  const s = Number(seconds);
  if (s >= 2592000) return `${Math.round(s / 2592000)} month${Math.round(s / 2592000) > 1 ? "s" : ""}`;
  if (s >= 604800) return `${Math.round(s / 604800)} week${Math.round(s / 604800) > 1 ? "s" : ""}`;
  if (s >= 86400) return `${Math.round(s / 86400)} day${Math.round(s / 86400) > 1 ? "s" : ""}`;
  return `${s}s`;
}

function formatTotal(usdc: bigint): string {
  return (Number(usdc) / 1e6).toFixed(2);
}

export function StreamCard({ streamId, role, onCancel, onWithdraw, withdrawAvailable, withdrawing, error, txHash }: StreamCardProps) {
  const { data: stream } = useStream(streamId);

  if (!stream) return null;

  const worker = stream[2] as `0x${string}`;
  const employer = stream[1] as `0x${string}`;
  const active = stream[8] as boolean;
  const totalDeposit = stream[3] as bigint;
  const amountPerSecond = stream[6] as bigint;
  const startTime = stream[4] as bigint;
  const endTime = stream[5] as bigint;
  const duration = endTime - startTime;
  const usdcPerSec = Number(amountPerSecond) / 1_000_000;
  const totalUsdc = Number(totalDeposit) / 1_000_000;

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium">Stream #{streamId.toString()}</span>
            <Badge variant={active ? "active" : "default"}>
              {active ? "Active" : "Ended"}
            </Badge>
          </div>
          <p className="text-xs text-muted">
            {role === "employer"
              ? `Worker: ${shortenAddress(worker)}`
              : `Employer: ${shortenAddress(employer)}`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-mono font-medium text-foreground">
            ${formatTotal(totalDeposit)} USDC
          </p>
          <p className="text-xs text-muted">
            over {formatPeriod(duration)}
          </p>
          <p className="text-xs text-muted font-mono mt-0.5">
            ${usdcPerSec.toFixed(6)} USDC/s
          </p>
        </div>
      </div>

      <StreamVisualizer streamId={streamId} />

      {error && (
        <div className="mt-3 p-2 rounded-lg bg-danger/10 border border-danger/20 text-xs text-danger">
          {error}
        </div>
      )}

      {txHash && (
        <div className="mt-3 p-2 rounded-lg bg-card border border-border text-xs">
          <span className="text-muted">Tx: </span>
          <a href={getExplorerUrl(txHash)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-mono break-all">
            {txHash}
          </a>
        </div>
      )}

      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
        {role === "worker" && active && withdrawAvailable && withdrawAvailable > 0n && onWithdraw && (
          <Button size="sm" onClick={() => onWithdraw(streamId)} disabled={withdrawing}>
            {withdrawing ? "Withdrawing..." : `Withdraw $${Number(withdrawAvailable) / 1_000_000 > 1
              ? `${(Number(withdrawAvailable) / 1_000_000).toFixed(2)}`
              : `${(Number(withdrawAvailable) / 1_000_000).toFixed(6)}`} USDC (${formatAed(usdcToAed(Number(withdrawAvailable) / 1_000_000))})`}
          </Button>
        )}
        {role === "employer" && active && onCancel && (
          <Button variant="danger" size="sm" onClick={() => onCancel(streamId)}>
            Cancel Stream
          </Button>
        )}
      </div>
    </Card>
  );
}
