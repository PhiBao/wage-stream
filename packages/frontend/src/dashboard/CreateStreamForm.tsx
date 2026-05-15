"use client";

import { useState, useCallback, useEffect } from "react";
import { type Address, encodeFunctionData } from "viem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useWallet } from "@/hooks/useWallet";
import { useUSDCAllowance, useEmployerStreams, useUSDCBalance } from "@/hooks/usePayrollStream";
import { USDC_ADDRESS, USDC_ABI, PAYROLL_STREAM_ADDRESS, PAYROLL_STREAM_ABI } from "@/lib/config";
import { parseUSDC, shortenAddress } from "@/lib/utils";
import { waitForReceipt, getExplorerUrl } from "@/lib/tx-utils";
import { aedToUsdc, usdcToAed, formatAed } from "@/lib/fx";
import { CORRIDORS, getCorridor, aedToLocal, formatLocal, calcTraditionalFee, calcSavings } from "@/lib/corridors";
import { useFxRates } from "@/hooks/useFxRates";
import { FALLBACK_RATES } from "@/lib/fx-rates";
import { RemittanceComparison as RemittanceComparisonComponent } from "@/components/RemittanceComparison";

const PERIOD_PRESETS = [
  { label: "Weekly", days: 7 },
  { label: "Bi-weekly", days: 14 },
  { label: "Monthly", days: 30 },
  { label: "Quarterly", days: 90 },
];

const RECENT_WORKERS_KEY = "wagestream_recent_workers";

function getRecentWorkers(): Array<{ address: string; label: string }> {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(RECENT_WORKERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function saveRecentWorker(address: string, label: string) {
  if (typeof window === "undefined") return;
  const workers = getRecentWorkers().filter((w) => w.address !== address);
  workers.unshift({ address, label });
  localStorage.setItem(RECENT_WORKERS_KEY, JSON.stringify(workers.slice(0, 5)));
}

export default function CreateStreamForm() {
  const { address, isOnRightChain, sendTransaction } = useWallet();
  const { rates } = useFxRates();
  const liveRates = rates ?? FALLBACK_RATES;
  const [workerAddress, setWorkerAddress] = useState("");
  const [workerLabel, setWorkerLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [durationDays, setDurationDays] = useState("30");
  const [currencyMode, setCurrencyMode] = useState<"usdc" | "aed">("aed");
  const [corridorId, setCorridorId] = useState("IN");
  const [phase, setPhase] = useState<"idle" | "approve" | "create" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [showRecent, setShowRecent] = useState(false);

  const { data: allowance, refetch: refetchAllowance } = useUSDCAllowance(address ?? undefined);
  const { data: balanceData } = useUSDCBalance(address ?? undefined);
  const { refetch: refetchStreams } = useEmployerStreams(address ?? undefined);
  const { refetch: refetchBalance } = useUSDCBalance(address ?? undefined);

  const recentWorkers = getRecentWorkers();

  const usdcBalance = balanceData !== undefined ? Number(balanceData) / 1e6 : null;
  const isApproved = allowance !== undefined && allowance > 0n;
  const amountBig = amount ? parseUSDC(amount) : 0n;
  const daysNum = Number(durationDays);
  const ratePerSec = amount && durationDays && daysNum > 0 ? Number(amount) / (daysNum * 86400) : 0;

  const corridor = getCorridor(corridorId);
  const aedAmount = currencyMode === "aed" ? Number(amount) : usdcToAed(Number(amount));
  const requiredUsdc = currencyMode === "aed" ? Number(aedToUsdc(Number(amount)).toFixed(6)) : Number(amount);
  const localAmount = aedToLocal(aedAmount, corridor, liveRates);

  const quickAmounts = [500, 1000, 2000, 5000];

  const validationError =
    !address ? "Create a wallet first" :
    !isOnRightChain ? "Switch to Arc Testnet (chain 5042002)" :
    !workerAddress.startsWith("0x") || workerAddress.length !== 42 ? "Invalid worker address" :
    !amount || Number(amount) <= 0 ? "Amount must be > 0" :
    !durationDays || daysNum <= 0 ? "Duration must be > 0 days" :
    daysNum > 3650 ? "Max 3650 days" :
    ratePerSec < 0.000001 ? `Rate too low (${ratePerSec.toFixed(8)} USDC/s)` :
    usdcBalance !== null && requiredUsdc > usdcBalance ? `Insufficient balance: need ${requiredUsdc.toFixed(2)} USDC, have ${usdcBalance.toFixed(2)} USDC` :
    null;

  async function handleCreate() {
    if (!address || validationError || !isOnRightChain) return;
    setError(null);
    setTxHash(null);

    const usdcAmount = currencyMode === "aed" ? aedToUsdc(Number(amount)).toFixed(6) : amount;
    const usdcBig = parseUSDC(usdcAmount);

    try {
      if (!isApproved || allowance! < usdcBig) {
        setPhase("approve");
        const approveData = encodeFunctionData({ abi: USDC_ABI, functionName: "approve", args: [PAYROLL_STREAM_ADDRESS, usdcBig] });
        const hash = await sendTransaction({ to: USDC_ADDRESS, data: approveData });
        setTxHash(hash);
        await waitForReceipt(hash);
        refetchAllowance();
      }

      setPhase("create");
      const streamData = encodeFunctionData({
        abi: PAYROLL_STREAM_ABI,
        functionName: "createStream",
        args: [workerAddress as Address, usdcBig, BigInt(daysNum * 86400)],
      });
      const hash = await sendTransaction({ to: PAYROLL_STREAM_ADDRESS, data: streamData });
      setTxHash(hash);
      await waitForReceipt(hash);

      saveRecentWorker(workerAddress, workerLabel || shortenAddress(workerAddress));
      refetchStreams();
      refetchBalance();
      setPhase("done");
    } catch (err: any) {
      console.error("CreateStream error:", err);
      const msg = err?.message || String(err);
      if (msg.includes("User rejected") || msg.includes("user rejected") || err?.code === 4001) setError("Transaction rejected.");
      else if (msg.includes("timeout") || msg.includes("not confirmed")) setError("Transaction timed out. Check ArcScan.");
      else if (msg.includes("reverted")) setError("Transaction reverted. Check USDC balance and allowance.");
      else if (msg.includes("insufficient funds")) setError("Insufficient USDC balance. Fund from faucet.circle.com");
      else setError(msg);
      setPhase("idle");
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle>Create Pay Stream</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {!address && (
          <div className="p-4 rounded-lg bg-warning/10 border border-warning/20 text-sm text-warning">
            Create a wallet to start streaming wages.
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-sm text-danger break-all">
            {error}
          </div>
        )}

        {txHash && phase !== "idle" && (
          <div className="p-3 rounded-lg bg-card border border-border text-sm">
            <span className="text-muted">Tx: </span>
            <a href={getExplorerUrl(txHash)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-mono text-xs break-all">
              {txHash}
            </a>
          </div>
        )}

        {/* Corridor Selector */}
        <div className="space-y-2">
          <label className="text-sm text-muted">Remittance Corridor</label>
          <div className="flex flex-wrap gap-2">
            {CORRIDORS.map((c) => (
              <button key={c.id} type="button" onClick={() => setCorridorId(c.id)}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  corridorId === c.id ? "bg-primary/10 border-primary text-primary" : "bg-card border-border text-muted hover:text-foreground"
                }`}
              >
                {c.flag} {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Worker Address */}
        <div className="space-y-1.5 relative">
          <label className="text-sm text-muted">Worker Wallet Address</label>
          <div className="flex gap-2">
            <Input
              placeholder="0x..."
              value={workerAddress}
              onChange={(e) => setWorkerAddress(e.target.value)}
              disabled={phase !== "idle"}
              className="flex-1"
            />
            {recentWorkers.length > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setShowRecent(!showRecent)}>
                Recent
              </Button>
            )}
          </div>

          {showRecent && recentWorkers.length > 0 && (
            <div className="absolute z-10 w-full mt-1 p-2 rounded-lg bg-card border border-border shadow-lg">
              {recentWorkers.map((w) => (
                <button
                  key={w.address}
                  type="button"
                  onClick={() => { setWorkerAddress(w.address); setWorkerLabel(w.label); setShowRecent(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-card-hover transition-colors text-left"
                >
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs text-primary">
                    {w.label.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{w.label}</p>
                    <p className="text-xs text-muted font-mono">{shortenAddress(w.address)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Amount */}
        <div className="space-y-1.5">
          <label className="text-sm text-muted">
            Monthly Salary ({currencyMode === "aed" ? "AED" : "USDC"})
          </label>
          <div className="relative">
            <Input
              type="number"
              placeholder={currencyMode === "aed" ? "5000" : "1361"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={phase !== "idle"}
              min="0.01"
              step="0.01"
            />
            <button type="button" onClick={() => setCurrencyMode(currencyMode === "usdc" ? "aed" : "usdc")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-foreground transition-colors px-1.5 py-0.5 rounded bg-card border border-border"
            >
              {currencyMode === "usdc" ? "AED" : "USDC"}
            </button>
          </div>

          {amount && Number(amount) > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {quickAmounts.map((qa) => (
                <button key={qa} type="button" onClick={() => setAmount(currencyMode === "aed" ? qa.toString() : aedToUsdc(qa).toFixed(2))}
                  className="px-2 py-1 text-xs rounded bg-card border border-border text-muted hover:text-foreground transition-colors"
                >
                  {currencyMode === "aed" ? `${qa} AED` : `$${qa}`}
                  <span className="text-muted ml-1">→ {formatLocal(aedToLocal(qa, corridor, liveRates), corridor)}</span>
                </button>
              ))}
            </div>
          )}

          {amount && Number(amount) > 0 && (
            <div className="p-2 rounded-lg bg-card border border-border text-sm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted">Required:</span>
                <span className="font-mono font-medium">
                  {requiredUsdc.toFixed(2)} USDC
                  <span className="text-muted ml-1">({formatAed(aedAmount)})</span>
                </span>
              </div>
              {usdcBalance !== null && (
                <div className="flex items-center justify-between">
                  <span className="text-muted">Your balance:</span>
                  <span className={`font-mono font-medium ${requiredUsdc > usdcBalance ? "text-danger" : "text-success"}`}>
                    {usdcBalance.toFixed(2)} USDC
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-muted">Worker receives:</span>
                <span className="font-mono font-medium">
                  {currencyMode === "aed" ? formatLocal(aedToLocal(aedAmount, corridor, liveRates), corridor) : formatLocal(aedToLocal(usdcToAed(Number(amount)), corridor, liveRates), corridor)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Duration */}
        <div className="space-y-2">
          <label className="text-sm text-muted">Pay Period</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {PERIOD_PRESETS.map((p) => (
              <button key={p.days} type="button" onClick={() => setDurationDays(p.days.toString())}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  durationDays === p.days.toString() ? "bg-primary/10 border-primary text-primary" : "bg-card border-border text-muted hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-muted">Custom Duration (days)</label>
              <Input
                type="number" placeholder="30" value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                disabled={phase !== "idle"} min="1" max="3650"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted">Per Day</label>
              <div className="px-3 py-2 rounded-lg bg-card border border-border text-sm font-mono">
                {amount && daysNum > 0 ? `${(Number(amount) / daysNum).toFixed(2)} ${currencyMode === "aed" ? "AED" : "USDC"}` : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* Rate */}
        {amount && durationDays && Number(amount) > 0 && daysNum > 0 && (
          <div className="p-3 rounded-lg bg-card border border-border text-sm space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-muted">Streaming rate</span>
              <span className="font-mono text-accent font-medium">
                {ratePerSec >= 0.01 ? `${ratePerSec.toFixed(4)}` : `${ratePerSec.toFixed(8)}`} USDC/s
              </span>
            </div>
          </div>
        )}

        {/* Fee Comparison */}
        {aedAmount > 0 && (
          <RemittanceComparisonComponent aedAmount={aedAmount} corridor={corridor} rates={liveRates} />
        )}

        {validationError && phase === "idle" && (<p className="text-xs text-danger">{validationError}</p>)}

        <Button className="w-full" size="lg" onClick={handleCreate} disabled={!address || !!validationError || phase !== "idle"} loading={phase !== "idle" && phase !== "done"}>
          {phase === "idle" && (isApproved ? "Create Stream" : "Approve USDC & Create")}
          {phase === "approve" && "Approving USDC..."}
          {phase === "create" && "Creating Stream..."}
          {phase === "done" && "Stream Created!"}
        </Button>

        {phase === "idle" && address && isOnRightChain && (
          <div className="flex items-center gap-1 text-xs text-muted">
            <div className="w-2 h-2 rounded-full bg-success" />
            Wallet connected on Arc Testnet
          </div>
        )}

        {phase === "done" && (
          <div className="space-y-2">
            <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-sm text-success">
              Stream created successfully!
            </div>
            <Button variant="secondary" size="sm" className="w-full" onClick={() => {
              setPhase("idle"); setError(null); setTxHash(null);
              setWorkerAddress(""); setWorkerLabel(""); setAmount(""); setDurationDays("30");
            }}>
              Create Another
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
