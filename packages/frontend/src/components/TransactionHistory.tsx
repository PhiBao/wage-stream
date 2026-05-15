"use client";

import { useState } from "react";
import { type TxEvent } from "@/hooks/useTransactionHistory";
import { formatUSDC, shortenAddress } from "@/lib/utils";
import { getExplorerUrl } from "@/lib/tx-utils";
import { usdcToAed, formatAed } from "@/lib/fx";
import { CORRIDORS, getCorridor, formatLocal } from "@/lib/corridors";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface TransactionHistoryProps {
  events: TxEvent[];
  loading: boolean;
  role: "employer" | "worker";
}

export function TransactionHistory({ events, loading, role }: TransactionHistoryProps) {
  const [selectedEvent, setSelectedEvent] = useState<TxEvent | null>(null);

  if (loading) {
    return (
      <Card>
        <CardHeader><CardTitle>Transaction History</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-card animate-pulse">
                <div className="w-8 h-8 rounded-full bg-card" />
                <div className="flex-1 space-y-1">
                  <div className="h-4 w-32 bg-card rounded" />
                  <div className="h-3 w-48 bg-card rounded" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (events.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle>Transaction History</CardTitle></CardHeader>
        <CardContent>
          <p className="text-muted text-sm">No transactions yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Transaction History</CardTitle>
            {events.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => exportCSV(events, role)}>
                Export CSV
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {events.slice(0, 20).map((event) => (
              <button
                key={`${event.txHash}-${event.type}`}
                onClick={() => setSelectedEvent(event)}
                className="w-full flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors text-left"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  event.type === "StreamCreated" ? "bg-primary/10" :
                  event.type === "Withdrawn" ? "bg-success/10" : "bg-warning/10"
                }`}>
                  {event.type === "StreamCreated" && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M12 5v14M5 12h14" /></svg>
                  )}
                  {event.type === "Withdrawn" && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-success"><path d="M12 2v20M17 7l-5-5-5 5" /></svg>
                  )}
                  {event.type === "StreamCancelled" && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-warning"><path d="M18 6L6 18M6 6l12 12" /></svg>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={
                      event.type === "StreamCreated" ? "active" :
                      event.type === "Withdrawn" ? "success" : "default"
                    }>
                      {event.type === "StreamCreated" ? "Stream Created" :
                       event.type === "Withdrawn" ? "Withdrawn" : "Cancelled"}
                    </Badge>
                    <span className="text-sm font-mono">
                      {formatUSDC(event.amount)} USDC
                    </span>
                    <span className="text-xs text-muted">
                      ({formatAed(usdcToAed(Number(event.amount) / 1e6))})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted">
                      Stream #{event.streamId.toString()}
                    </span>
                    {role === "employer" && event.type === "StreamCreated" && (
                      <span className="text-xs text-muted">
                        → {shortenAddress(event.worker)}
                      </span>
                    )}
                    {role === "worker" && event.type === "Withdrawn" && (
                      <span className="text-xs text-muted">
                        to your wallet
                      </span>
                    )}
                  </div>
                </div>

                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted shrink-0">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedEvent && (
        <TransactionReceipt event={selectedEvent} role={role} onClose={() => setSelectedEvent(null)} />
      )}
    </>
  );
}

function TransactionReceipt({ event, role, onClose }: { event: TxEvent; role: "employer" | "worker"; onClose: () => void }) {
  const usdcVal = Number(event.amount) / 1e6;
  const aedVal = usdcToAed(usdcVal);
  const date = new Date(event.timestamp).toLocaleString();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Transaction Receipt</h3>
          <button onClick={onClose} className="text-muted hover:text-foreground">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
            <span className="text-sm text-muted">Type</span>
            <Badge variant={event.type === "StreamCreated" ? "active" : event.type === "Withdrawn" ? "success" : "default"}>
              {event.type === "StreamCreated" ? "Stream Created" : event.type === "Withdrawn" ? "Withdrawn" : "Cancelled"}
            </Badge>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
            <span className="text-sm text-muted">Amount</span>
            <span className="font-mono font-medium">
              ${usdcVal.toFixed(2)} USDC ({formatAed(aedVal)})
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
            <span className="text-sm text-muted">Stream ID</span>
            <span className="font-mono">#{event.streamId.toString()}</span>
          </div>

          {role === "employer" && event.type === "StreamCreated" && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
              <span className="text-sm text-muted">Recipient</span>
              <span className="font-mono text-xs">{event.worker}</span>
            </div>
          )}

          <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
            <span className="text-sm text-muted">Date</span>
            <span className="text-sm">{date}</span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
            <span className="text-sm text-muted">Network Fee</span>
            <span className="text-sm text-success">~$0.006 USDC</span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
            <span className="text-sm text-muted">Settlement</span>
            <span className="text-sm text-success">&lt;1 second (Arc)</span>
          </div>

          <a
            href={getExplorerUrl(event.txHash)}
            target="_blank"
            rel="noopener noreferrer"
            className="block p-3 rounded-lg bg-card border border-border text-center text-sm text-primary hover:underline"
          >
            View on ArcScan →
          </a>
        </div>
      </div>
    </div>
  );
}

function exportCSV(events: TxEvent[], role: "employer" | "worker") {
  const headers = ["Date", "Type", "Stream ID", "Amount USDC", "Amount AED", "Network Fee", "Tx Hash", "Recipient"];
  const rows = events.map((e) => [
    new Date(e.timestamp).toISOString(),
    e.type,
    e.streamId.toString(),
    (Number(e.amount) / 1e6).toFixed(6),
    usdcToAed(Number(e.amount) / 1e6).toFixed(2),
    "0.006",
    e.txHash,
    role === "employer" ? e.worker : e.employer,
  ]);

  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wagestream-${role}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
