"use client";

import { useWallet } from "@/hooks/useWallet";
import { useMounted } from "@/hooks/useMounted";
import CreateStreamForm from "@/dashboard/CreateStreamForm";
import { EmployerStreamList } from "@/dashboard/EmployerStreamList";
import { BulkPayroll } from "@/dashboard/BulkPayroll";
import { AnalyticsCards } from "@/components/AnalyticsCards";
import { TransactionHistory } from "@/components/TransactionHistory";
import { useEmployerAnalytics } from "@/hooks/useEmployerAnalytics";
import { useTransactionHistory } from "@/hooks/useTransactionHistory";
import { shortenAddress } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

export default function EmployerDashboard() {
  const mounted = useMounted();
  const { address, balance, connect, circle } = useWallet();
  const { analytics, loading: analyticsLoading } = useEmployerAnalytics(address ?? undefined);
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
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold mb-3 text-foreground">Employer Dashboard</h1>
          <p className="text-muted text-lg leading-relaxed max-w-md mx-auto">
            Stream real-time USDC wages to your global workforce. Pay per second, settle instantly on Arc.
          </p>
        </div>

        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted mb-4">Create a wallet to get started. It persists across sessions — no browser extension needed.</p>
              <Button size="lg" onClick={() => connect()}>
                Create Wallet
              </Button>
            </div>
          </CardContent>
        </Card>

        {circle.wallets.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Existing Wallets</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {circle.wallets.map((w) => (
                  <div key={w.id} className="flex items-center justify-between p-3 rounded-xl bg-subtle border border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">{w.label}</p>
                      <p className="text-xs text-muted font-mono">{shortenAddress(w.address)}</p>
                    </div>
                    <Button size="sm" onClick={() => circle.selectWallet(w)}>
                      Connect
                    </Button>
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
        <h1 className="text-3xl font-bold mb-2 text-foreground">Employer Dashboard</h1>
        <p className="text-muted">Create and manage real-time USDC wage streams for your global workforce.</p>
      </div>

      <Card className="mb-8">
        <CardContent className="flex items-center justify-between pt-4">
          <div>
            <span className="text-sm text-muted">Your Wallet</span>
            <div className="text-sm font-mono text-muted">{shortenAddress(address)}</div>
            <div className="text-2xl font-bold font-mono mt-1 text-foreground">${balance} USDC</div>
          </div>
          <a href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer"
             className="text-sm text-primary hover:text-primary-hover hover:underline">Get testnet USDC →</a>
        </CardContent>
      </Card>

      <AnalyticsCards analytics={analytics} loading={analyticsLoading} />

      <div className="mt-8">
        <Tabs defaultValue="create">
          <TabsList>
            <TabsTrigger value="create">Create Stream</TabsTrigger>
            <TabsTrigger value="bulk">Bulk Payroll</TabsTrigger>
          </TabsList>
          <TabsContent value="create" className="mt-6">
            <CreateStreamForm />
          </TabsContent>
          <TabsContent value="bulk" className="mt-6">
            <BulkPayroll />
          </TabsContent>
        </Tabs>
      </div>

      <div className="mt-8">
        <EmployerStreamList />
      </div>

      <div className="mt-8">
        <TransactionHistory events={txEvents} loading={txLoading} role="employer" />
      </div>
    </main>
  );
}
