"use client";

import { useState, useCallback } from "react";
import { type Address } from "viem";
import { useWallet } from "@/hooks/useWallet";
import { useMounted } from "@/hooks/useMounted";
import { useWorkerStreams, useAvailable, useWithdrawStream } from "@/hooks/usePayrollStream";
import { useTransactionHistory } from "@/hooks/useTransactionHistory";
import { StreamCard } from "@/components/StreamCard";
import { TransactionHistory } from "@/components/TransactionHistory";
import { shortenAddress } from "@/lib/utils";
import { getExplorerUrl } from "@/lib/tx-utils";
import { formatUSDC } from "@/lib/utils";
import { usdcToAed, formatAed } from "@/lib/fx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function WorkerStream({ streamId }: { streamId: bigint }) {
  const { data: available } = useAvailable(streamId);
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const { withdraw } = useWithdrawStream();

  const handleWithdraw = useCallback(async () => {
    if (!available || available === 0n) return;
    setWithdrawing(true);
    setError(null);
    setTxHash(null);
    try {
      const hash = await withdraw(streamId, available as bigint);
      setTxHash(hash);
    } catch (err: any) {
      console.error("Withdraw error:", err);
      const msg = err?.message || String(err);
      if (msg.includes("User rejected") || msg.includes("user rejected") || err?.code === 4001) setError("Transaction rejected.");
      else if (msg.includes("reverted")) setError("Transaction reverted. Nothing to withdraw or stream inactive.");
      else setError(msg);
    }
    setWithdrawing(false);
  }, [streamId, available, withdraw]);

  return (
    <StreamCard
      streamId={streamId}
      role="worker"
      onWithdraw={handleWithdraw}
      withdrawAvailable={available as bigint}
      withdrawing={withdrawing}
      error={error}
      txHash={txHash}
    />
  );
}

export default function WorkerDashboard() {
  const mounted = useMounted();
  const { address, balance, connect, circle } = useWallet();
  const { data: streamIds } = useWorkerStreams(address ?? undefined);
  const { events: txEvents, loading: txLoading } = useTransactionHistory(address ?? undefined);

  if (!mounted) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-10"><div className="h-9 w-64 bg-subtle rounded-xl animate-pulse mb-2" /><div className="h-5 w-96 bg-subtle rounded-xl animate-pulse" /></div>
      </main>
    );
  }

  if (!address) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-20 animate-fade-in">
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary">
              <circle cx="12" cy="12" r="10" />
              <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
              <path d="M12 18V6" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold mb-3 text-foreground">Welcome to WageStream</h1>
          <p className="text-muted text-lg leading-relaxed max-w-md mx-auto">
            Get paid in real-time. Your employer streams USDC wages to your wallet every second — withdraw anytime.
          </p>
        </div>

        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted mb-4">Create a wallet to receive wages. Share your address with your employer.</p>
              <Button size="lg" onClick={() => connect()}>Create Wallet</Button>
            </div>
          </CardContent>
        </Card>

        {circle.wallets.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Your Wallets</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {circle.wallets.map((w) => (
                  <div key={w.id} className="flex items-center justify-between p-3 rounded-xl bg-subtle border border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">{w.label}</p>
                      <p className="text-xs text-muted font-mono">{shortenAddress(w.address)}</p>
                    </div>
                    <Button size="sm" onClick={() => circle.selectWallet(w)}>Connect</Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-6 py-12 animate-fade-in">
      <div className="mb-10">
        <h1 className="text-3xl font-bold mb-2 text-foreground">Worker Dashboard</h1>
        <p className="text-muted">View your active wage streams and withdraw earned USDC anytime.</p>
      </div>

      <Card className="mb-8">
        <CardContent className="flex items-center justify-between pt-4">
          <div>
            <span className="text-sm text-muted">Your Wallet</span>
            <div className="text-sm font-mono text-muted">{shortenAddress(address)}</div>
            <div className="text-2xl font-bold font-mono mt-1 text-foreground">${balance} USDC</div>
            <div className="text-sm text-muted">{formatAed(usdcToAed(Number(balance.replace(/,/g, ""))))}</div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => { navigator.clipboard.writeText(address); }}>
              Copy Address
            </Button>
            <a href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer"
               className="text-sm text-primary hover:text-primary-hover hover:underline inline-flex items-center">Get testnet USDC →</a>
          </div>
        </CardContent>
      </Card>

      {(!streamIds || (streamIds as bigint[]).length === 0) && (
        <Card className="mb-8">
          <CardHeader><CardTitle>Active Streams</CardTitle></CardHeader>
          <CardContent>
            <div className="p-4 rounded-xl bg-subtle border border-border">
              <p className="text-muted text-sm">No active streams yet.</p>
              <p className="text-xs text-muted mt-2">Share your wallet address with your employer to get started:</p>
              <div className="flex items-center gap-2 mt-2">
                <code className="text-xs font-mono bg-white px-2 py-1 rounded-lg border border-border">{address}</code>
                <Button variant="ghost" size="sm" onClick={() => navigator.clipboard.writeText(address)}>Copy</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {streamIds && (streamIds as bigint[]).length > 0 && (
        <div className="space-y-6 mb-8">
          <h2 className="text-lg font-semibold text-foreground">Active Streams ({streamIds.length})</h2>
          <div className="space-y-3">
            {(streamIds as bigint[]).map((id) => (
              <WorkerStream key={id.toString()} streamId={id} />
            ))}
          </div>
        </div>
      )}

      <TransactionHistory events={txEvents} loading={txLoading} role="worker" />
    </main>
  );
}
