"use client";

import { type EmployerAnalytics } from "@/hooks/useEmployerAnalytics";
import { formatUSDC } from "@/lib/utils";
import { usdcToAed, formatAed } from "@/lib/fx";
import { Card, CardContent } from "@/components/ui/card";

interface AnalyticsCardsProps {
  analytics: EmployerAnalytics | null;
  loading: boolean;
}

export function AnalyticsCards({ analytics, loading }: AnalyticsCardsProps) {
  if (loading || !analytics) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <Card key={i}>
            <CardContent className="pt-4">
              <div className="h-4 w-20 bg-card rounded animate-pulse mb-2" />
              <div className="h-7 w-24 bg-card rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: "Total Deployed",
      value: formatUSDC(analytics.totalDeployed),
      sub: formatAed(usdcToAed(Number(analytics.totalDeployed) / 1e6)),
      color: "text-primary",
    },
    {
      label: "Total Paid Out",
      value: formatUSDC(analytics.totalPaidOut),
      sub: formatAed(usdcToAed(Number(analytics.totalPaidOut) / 1e6)),
      color: "text-success",
    },
    {
      label: "Active Streams",
      value: analytics.activeStreams.toString(),
      sub: `of ${analytics.totalStreams} total`,
      color: "text-accent",
    },
    {
      label: "Monthly Run Rate",
      value: formatUSDC(analytics.monthlyObligation),
      sub: formatAed(usdcToAed(Number(analytics.monthlyObligation) / 1e6)),
      color: "text-warning",
    },
    {
      label: "Saved vs Traditional",
      value: `$${analytics.totalSavings.toFixed(2)}`,
      sub: "vs remittance houses",
      color: "text-success",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardContent className="pt-4">
            <p className="text-xs text-muted mb-1">{card.label}</p>
            <p className={`text-xl font-bold font-mono ${card.color}`}>{card.value}</p>
            <p className="text-xs text-muted mt-0.5">{card.sub}</p>
          </CardContent>
        </Card>
      ))}

      {analytics.lowBalanceStreams.length > 0 && (
        <Card className="col-span-2 md:col-span-5 border-warning/30">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-warning animate-pulse" />
              <p className="text-sm font-medium text-warning">Low Balance Warning</p>
            </div>
            <div className="space-y-1">
              {analytics.lowBalanceStreams.map((s) => (
                <p key={s.streamId.toString()} className="text-xs text-muted">
                  Stream #{s.streamId.toString()} — {formatUSDC(s.remaining)} remaining · {s.daysLeft} days left
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
