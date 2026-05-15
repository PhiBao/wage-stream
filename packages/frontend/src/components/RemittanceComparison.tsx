"use client";

import { CORRIDORS, type Corridor, calcTraditionalFee, calcSavings, formatLocal, aedToLocal } from "@/lib/corridors";
import { type FxRates, FALLBACK_RATES, getRateFromAed } from "@/lib/fx-rates";
import { Card, CardContent } from "@/components/ui/card";

interface RemittanceComparisonProps {
  aedAmount: number;
  corridor: Corridor;
  rates?: FxRates;
}

export function RemittanceComparison({ aedAmount, corridor, rates }: RemittanceComparisonProps) {
  if (!aedAmount || aedAmount <= 0) return null;
  const liveRates = rates ?? FALLBACK_RATES;

  const traditionalFee = calcTraditionalFee(aedAmount, corridor);
  const wageStreamFee = 0.006;
  const savings = calcSavings(aedAmount, corridor);
  const traditionalReceive = aedAmount - traditionalFee;
  const wageStreamReceive = aedAmount - wageStreamFee;
  const localTraditional = aedToLocal(traditionalReceive, corridor, liveRates);
  const localWageStream = aedToLocal(wageStreamReceive, corridor, liveRates);

  return (
    <Card>
      <CardContent className="pt-4">
        <h3 className="text-sm font-semibold mb-3">
          {corridor.flag} UAE → {corridor.name} Comparison
        </h3>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3 rounded-lg bg-card border border-border">
            <p className="text-xs text-muted mb-1">Traditional Remittance</p>
            <p className="text-lg font-bold text-danger">${traditionalFee.toFixed(2)} fee</p>
            <p className="text-xs text-muted mt-1">
              Worker receives: {formatLocal(localTraditional, corridor)}
            </p>
            <p className="text-xs text-muted">
              ({corridor.traditionalFeePct}% fee · 2-3 days)
            </p>
          </div>

          <div className="p-3 rounded-lg bg-success/5 border border-success/20">
            <p className="text-xs text-success mb-1">WageStream on Arc</p>
            <p className="text-lg font-bold text-success">${wageStreamFee.toFixed(3)} fee</p>
            <p className="text-xs text-muted mt-1">
              Worker receives: {formatLocal(localWageStream, corridor)}
            </p>
            <p className="text-xs text-success">
              (&lt;1 second settlement)
            </p>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-primary">You save</span>
            <span className="text-xl font-bold text-primary">
              ${savings.toFixed(2)}
            </span>
          </div>
          <p className="text-xs text-muted mt-1">
            per transaction vs traditional remittance
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
