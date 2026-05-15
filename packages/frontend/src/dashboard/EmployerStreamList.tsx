"use client";

import { useState, useCallback } from "react";
import { useWallet } from "@/hooks/useWallet";
import { useEmployerStreams, useCancelStream } from "@/hooks/usePayrollStream";
import { StreamCard } from "@/components/StreamCard";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { getExplorerUrl } from "@/lib/tx-utils";

export function EmployerStreamList() {
  const { address } = useWallet();
  const { data: streamIds, refetch } = useEmployerStreams(address ?? undefined);
  const { cancel } = useCancelStream();
  const [cancellingId, setCancellingId] = useState<bigint | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [txHashes, setTxHashes] = useState<Record<string, string>>({});

  const handleCancel = useCallback(async (id: bigint) => {
    setCancellingId(id);
    setErrors((prev) => ({ ...prev, [id.toString()]: "" }));
    setTxHashes((prev) => ({ ...prev, [id.toString()]: "" }));
    try {
      const hash = await cancel(id);
      setTxHashes((prev) => ({ ...prev, [id.toString()]: hash }));
      setTimeout(() => refetch(), 2000);
    } catch (err: any) {
      console.error("Cancel error:", err);
      const msg = err?.message || String(err);
      if (msg.includes("User rejected") || msg.includes("user rejected") || err?.code === 4001) {
        setErrors((prev) => ({ ...prev, [id.toString()]: "Transaction rejected in wallet." }));
      } else if (msg.includes("reverted")) {
        setErrors((prev) => ({ ...prev, [id.toString()]: "Transaction reverted. Stream may already be cancelled." }));
      } else {
        setErrors((prev) => ({ ...prev, [id.toString()]: msg }));
      }
    }
    setCancellingId(null);
  }, [cancel, refetch]);

  if (!address) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Streams</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted text-sm">Connect your wallet to see your streams.</p>
        </CardContent>
      </Card>
    );
  }

  if (!streamIds || (streamIds as bigint[]).length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Streams</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted text-sm">
            No streams created yet. Fill in the form and create your first stream.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your Streams</h2>
        <span className="text-sm text-muted">{(streamIds as bigint[]).length} active</span>
      </div>
      <div className="space-y-3">
        {(streamIds as bigint[]).map((id) => (
          <StreamCard
            key={id.toString()}
            streamId={id}
            role="employer"
            onCancel={handleCancel}
            withdrawing={cancellingId === id}
            error={errors[id.toString()]}
            txHash={txHashes[id.toString()]}
          />
        ))}
      </div>
    </div>
  );
}
