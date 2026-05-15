import Link from "next/link";
import { CORRIDORS } from "@/lib/corridors";
import { FALLBACK_RATES, getRateFromAed } from "@/lib/fx-rates";

function formatCorridorRate(currency: string, symbol: string): string {
  const rate = getRateFromAed(currency, FALLBACK_RATES);
  return `${symbol}${(1000 * rate).toLocaleString("en-US", { maximumFractionDigits: 0 })} · 1,000 AED`;
}

export default function Home() {
  return (
    <main className="max-w-7xl mx-auto px-6">
      <section className="pt-32 pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-border text-sm text-muted mb-8 shadow-sm">
          <div className="w-2 h-2 rounded-full bg-success" />
          Built on Arc · Powered by Circle
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 text-foreground">
          Send wages home
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
            in real time
          </span>
        </h1>

        <p className="text-lg text-muted max-w-2xl mx-auto mb-12 leading-relaxed">
          WageStream lets employers stream USDC wages per-second to workers across the UAE&apos;s
          remittance corridors. Instant settlement. Transparent fees. Workers access earned wages anytime.
        </p>

        {/* Corridor pills */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
          {CORRIDORS.map((c) => (
            <div key={c.id} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-border shadow-sm hover:shadow-md transition-shadow">
              <span className="text-xl">{c.flag}</span>
              <div className="text-left">
                <p className="text-sm font-medium text-foreground">{c.name}</p>
                <p className="text-xs text-muted">
                  {formatCorridorRate(c.currency, c.symbol)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-4">
          <Link
            href="/dashboard/employer"
            className="inline-flex h-12 px-8 items-center justify-center rounded-xl bg-primary text-white font-medium shadow-lg shadow-primary/25 hover:bg-primary-hover hover:shadow-xl hover:shadow-primary/30 transition-all"
          >
            Start Streaming
          </Link>
          <Link
            href="/dashboard/worker"
            className="inline-flex h-12 px-8 items-center justify-center rounded-xl border border-border bg-white text-foreground font-medium hover:bg-subtle hover:shadow-md transition-all"
          >
            View My Streams
          </Link>
        </div>
      </section>

      {/* Fee comparison */}
      <section className="py-20 border-t border-border/60">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-3xl font-bold mb-4 text-foreground">Built for the GCC&apos;s Global Workforce</h2>
          <p className="text-muted leading-relaxed">
            The UAE has 8.8 million expat workers sending $39B+ home annually. WageStream
            eliminates remittance fees, bank delays, and monthly pay cycles — replacing them
            with instant, continuous USDC streaming on Arc.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <div className="p-6 rounded-2xl border border-border bg-white shadow-sm">
            <h3 className="font-semibold mb-4 text-lg text-foreground">Traditional Remittance</h3>
            <div className="space-y-3">
              {[
                { icon: "✗", text: "5-9% fees via exchange houses" },
                { icon: "✗", text: "2-3 day bank transfer delays" },
                { icon: "✗", text: "Monthly lump sum — locked until payday" },
                { icon: "✗", text: "Hidden FX spreads, opaque rates" },
                { icon: "✗", text: "Workers need bank accounts" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="text-danger font-bold w-5">{item.icon}</span>
                  <span className="text-muted">{item.text}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 rounded-xl bg-danger/5 border border-danger/10">
              <p className="text-sm text-danger font-medium">
                $1,000 AED → Worker loses $55-90 in fees
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5 shadow-sm">
            <h3 className="font-semibold mb-4 text-lg text-primary">WageStream on Arc</h3>
            <div className="space-y-3">
              {[
                { icon: "✓", text: "~$0.006 per transaction in USDC gas" },
                { icon: "✓", text: "Sub-second settlement on Arc blockchain" },
                { icon: "✓", text: "Per-second streaming — withdraw anytime" },
                { icon: "✓", text: "Transparent AED ↔ USDC at official peg" },
                { icon: "✓", text: "No bank account needed — just a wallet" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="text-success font-bold w-5">{item.icon}</span>
                  <span className="text-foreground">{item.text}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 rounded-xl bg-success/5 border border-success/10">
              <p className="text-sm text-success font-medium">
                $1,000 AED → Worker saves $54.99+ in fees
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 border-t border-border/60">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl border border-border bg-white shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
              <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            </div>
            <h3 className="font-semibold mb-2 text-foreground">Per-Second Streaming</h3>
            <p className="text-sm text-muted leading-relaxed">
              Wages vest every second. Workers see their balance grow in real-time and can withdraw earned wages instantly.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-border bg-white shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
              <svg className="w-5 h-5 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <h3 className="font-semibold mb-2 text-foreground">Sub-Second Settlement</h3>
            <p className="text-sm text-muted leading-relaxed">
              Arc&apos;s deterministic finality confirms every transaction in under a second. No more 3-day bank delays.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-border bg-white shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center mb-4">
              <svg className="w-5 h-5 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <h3 className="font-semibold mb-2 text-foreground">USDC Stability</h3>
            <p className="text-sm text-muted leading-relaxed">
              Wages are paid in USDC — a regulated dollar stablecoin. No volatility. Gas fees are also paid in USDC.
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 border-t border-border/60 text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="text-2xl font-bold mb-4 text-foreground">Ready to stream?</h2>
          <p className="text-muted mb-8">
            Connect your wallet on Arc Testnet to get started. Fund with testnet USDC from the Circle Faucet.
          </p>
          <Link
            href="/dashboard/employer"
            className="inline-flex h-12 px-8 items-center justify-center rounded-xl bg-primary text-white font-medium shadow-lg shadow-primary/25 hover:bg-primary-hover hover:shadow-xl hover:shadow-primary/30 transition-all"
          >
            Launch Dashboard
          </Link>
        </div>
      </section>

      <footer className="py-8 border-t border-border/60 text-center text-sm text-muted">
        WageStream · Built for the Ignyte Stablecoin Commerce Stack Challenge
      </footer>
    </main>
  );
}
