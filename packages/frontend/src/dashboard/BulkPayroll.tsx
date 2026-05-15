"use client";

import { useState, useCallback, useRef } from "react";
import { type Address, encodeFunctionData, isAddress } from "viem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useWallet } from "@/hooks/useWallet";
import { useUSDCAllowance, useEmployerStreams, useUSDCBalance } from "@/hooks/usePayrollStream";
import { USDC_ADDRESS, USDC_ABI, PAYROLL_STREAM_ADDRESS, PAYROLL_STREAM_ABI } from "@/lib/config";
import { parseUSDC } from "@/lib/utils";
import { waitForReceipt, getExplorerUrl } from "@/lib/tx-utils";
import { usdcToAed, formatAed } from "@/lib/fx";
import { CORRIDORS, getCorridor, aedToLocal, formatLocal } from "@/lib/corridors";
import { useFxRates } from "@/hooks/useFxRates";
import { FALLBACK_RATES } from "@/lib/fx-rates";
import { RemittanceComparison as RemittanceComparisonComponent } from "@/components/RemittanceComparison";

const PERIOD_PRESETS = [
  { label: "Weekly", days: 7 },
  { label: "Bi-weekly", days: 14 },
  { label: "Monthly", days: 30 },
  { label: "Quarterly", days: 90 },
];

const SAMPLE_CSV = `address,amount,duration
0x86E95581E41946ED84956433a8a9c836bCbA636c,100,30
0x4Ba1e9e275EF61B56C99532D0066506436201D73,50,7`;

interface PayrollEntry {
  workerAddress: string;
  amount: string;
  durationDays: string;
}

function parseCSV(text: string): PayrollEntry[] {
  const lines = text.trim().split("\n").filter((l) => l.trim());
  if (lines.length < 2) return [];

  const entries: PayrollEntry[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;

    const cols = line.split(/[,\t;]/).map((c) => c.trim().replace(/^["']|["']$/g, ""));
    if (cols.length < 2) continue;

    const address = cols[0];
    const amount = cols[1];
    const duration = cols[2] || "";

    if (!address || !amount) continue;
    if (isNaN(Number(amount)) || Number(amount) <= 0) continue;

    entries.push({ workerAddress: address, amount, durationDays: duration });
  }

  return entries;
}

export function BulkPayroll() {
  const { address, sendTransaction } = useWallet();
  const { rates } = useFxRates();
  const liveRates = rates ?? FALLBACK_RATES;
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [entries, setEntries] = useState<PayrollEntry[]>([]);
  const [defaultDuration, setDefaultDuration] = useState("30");
  const [corridorId, setCorridorId] = useState("IN");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [txHashes, setTxHashes] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: allowance, refetch: refetchAllowance } = useUSDCAllowance(address ?? undefined);
  const { refetch: refetchStreams } = useEmployerStreams(address ?? undefined);
  const { refetch: refetchBalance } = useUSDCBalance(address ?? undefined);

  const isApproved = allowance !== undefined && allowance > 0n;
  const corridor = getCorridor(corridorId);

  const totalUsdc = entries.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalAed = usdcToAed(totalUsdc);

  const handleParse = useCallback(() => {
    const parsed = parseCSV(csvText);
    setEntries(parsed);
    setError(null);
    if (parsed.length === 0) setError("No valid entries. Format: address,amount,duration");
  }, [csvText]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      setCsvText(text);
      const parsed = parseCSV(text);
      setEntries(parsed);
      setError(null);
      if (parsed.length === 0) setError("No valid entries found.");
    };
    reader.readAsText(file);
    if (fileRef.current) fileRef.current.value = "";
  }, []);

  const handleProcess = useCallback(async () => {
    if (!address || entries.length === 0) return;
    setError(null);
    setTxHashes([]);

    const validEntries = entries.filter((e) => isAddress(e.workerAddress));
    const invalidEntries = entries.filter((e) => !isAddress(e.workerAddress));

    if (invalidEntries.length > 0) {
      setError(`${invalidEntries.length} invalid address(es): ${invalidEntries.map((e) => e.workerAddress.slice(0, 10) + "...").join(", ")}`);
      return;
    }

    setProcessing(true);
    setProgress({ current: 0, total: validEntries.length });

    try {
      const totalAmount = validEntries.reduce((sum, e) => {
        return sum + parseUSDC(Number(e.amount).toFixed(6));
      }, 0n);

      if (!isApproved || allowance! < totalAmount) {
        setProgress({ current: 0, total: validEntries.length + 1 });
        const approveData = encodeFunctionData({ abi: USDC_ABI, functionName: "approve", args: [PAYROLL_STREAM_ADDRESS, totalAmount] });
        const hash = await sendTransaction({ to: USDC_ADDRESS, data: approveData });
        setTxHashes((prev) => [...prev, hash]);
        await waitForReceipt(hash);
        refetchAllowance();
      }

      for (let i = 0; i < validEntries.length; i++) {
        const entry = validEntries[i];
        setProgress({ current: i + 1, total: validEntries.length });

        const usdcBig = parseUSDC(Number(entry.amount).toFixed(6));
        const duration = Number(entry.durationDays) > 0 ? Number(entry.durationDays) : Number(defaultDuration);

        if (duration <= 0) throw new Error(`Invalid duration for ${entry.workerAddress}`);

        const streamData = encodeFunctionData({
          abi: PAYROLL_STREAM_ABI,
          functionName: "createStream",
          args: [entry.workerAddress as Address, usdcBig, BigInt(duration * 86400)],
        });

        const hash = await sendTransaction({ to: PAYROLL_STREAM_ADDRESS, data: streamData });
        setTxHashes((prev) => [...prev, hash]);
        await waitForReceipt(hash);
      }

      refetchStreams();
      refetchBalance();
      setEntries([]);
    } catch (err: any) {
      console.error("Bulk payroll error:", err);
      const msg = err?.message || String(err);
      if (msg.includes("User rejected") || msg.includes("user rejected")) setError("Transaction rejected.");
      else if (msg.includes("insufficient funds")) setError("Insufficient USDC balance.");
      else if (msg.includes("reverted")) setError("Transaction reverted. Check amounts.");
      else setError(msg);
    }

    setProcessing(false);
  }, [address, entries, defaultDuration, isApproved, allowance, sendTransaction, refetchAllowance, refetchStreams, refetchBalance]);

  return (
    <Card>
      <CardHeader><CardTitle>Bulk Payroll Upload</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {!address && (
          <div className="p-4 rounded-lg bg-warning/10 border border-warning/20 text-sm text-warning">
            Create a wallet to upload payroll.
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-sm text-danger break-all">
            {error}
          </div>
        )}

        {/* Corridor Selector — display only */}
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

        <div className="space-y-2">
          <label className="text-sm text-muted">CSV Data (amounts in USDC)</label>
          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={6}
            className="w-full px-3 py-2 rounded-lg bg-card border border-border text-foreground placeholder:text-muted text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary resize-y"
            placeholder={`address,amount,duration\n0x...,1000,30\n0x...,500,7`}
          />
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleParse}>Parse CSV</Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileUpload}
              disabled={processing}
              className="text-sm text-muted file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-primary/10 file:text-primary hover:file:bg-primary/20 file:cursor-pointer"
            />
          </div>
          <p className="text-xs text-muted">
            Format: <code className="bg-card px-1 rounded">address,amount,duration</code> — amounts in USDC, duration optional, defaults to {defaultDuration} days
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted">Default duration:</label>
            <Input
              type="number"
              value={defaultDuration}
              onChange={(e) => setDefaultDuration(e.target.value)}
              className="w-16 h-7 text-xs rounded bg-card border border-border text-foreground"
              min="1"
              max="3650"
            />
            <span className="text-xs text-muted">days</span>
          </div>
        </div>

        {entries.length > 0 && (
          <div className="p-4 rounded-lg bg-card border border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{entries.length} workers</span>
              <span className="text-sm font-mono">
                Total: ${totalUsdc.toLocaleString()} USDC
                <span className="text-muted ml-1">(≈ {formatAed(totalAed)})</span>
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1">
              {entries.map((entry, i) => {
                const valid = isAddress(entry.workerAddress);
                const dur = Number(entry.durationDays) > 0 ? entry.durationDays : defaultDuration;
                const localVal = formatLocal(aedToLocal(usdcToAed(Number(entry.amount)), corridor, liveRates), corridor);
                return (
                  <div key={i} className={`flex items-center justify-between text-xs py-1 border-b border-border last:border-0 ${!valid ? "text-danger" : ""}`}>
                    <span className="font-mono">{entry.workerAddress.slice(0, 10)}...{entry.workerAddress.slice(-6)}{!valid && " (invalid)"}</span>
                    <span className="font-mono">
                      ${entry.amount} USDC
                      <span className="text-muted ml-1">→ {localVal} · {dur}d</span>
                    </span>
                  </div>
                );
              })}
            </div>

            {processing && (
              <div className="space-y-2">
                <div className="w-full h-2 rounded-full bg-card overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-300" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
                </div>
                <p className="text-xs text-muted">Processing {progress.current} of {progress.total}...</p>
              </div>
            )}

            {txHashes.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted">Transactions:</p>
                {txHashes.map((hash, i) => (
                  <a key={i} href={getExplorerUrl(hash)} target="_blank" rel="noopener noreferrer" className="block text-xs text-primary hover:underline font-mono break-all">
                    Tx #{i + 1}: {hash.slice(0, 20)}...
                  </a>
                ))}
              </div>
            )}

            <Button className="w-full" size="lg" onClick={handleProcess} disabled={!address || processing || entries.length === 0} loading={processing}>
              {processing ? `Processing ${progress.current}/${progress.total}...` : `Create ${entries.length} Streams`}
            </Button>
          </div>
        )}

        <details className="text-xs text-muted">
          <summary className="cursor-pointer hover:text-foreground">Sample CSV</summary>
          <div className="mt-2 p-3 rounded-lg bg-card border border-border font-mono text-xs whitespace-pre">{SAMPLE_CSV}</div>
          <button type="button" onClick={() => {
            const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "payroll-sample.csv";
            a.click();
          }} className="mt-2 text-primary hover:underline">Download sample</button>
        </details>
      </CardContent>
    </Card>
  );
}
