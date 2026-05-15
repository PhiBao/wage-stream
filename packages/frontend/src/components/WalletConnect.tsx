"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/lib/utils";
import { useWallet } from "@/hooks/useWallet";

export function WalletConnect() {
  const { address, balance, connect, disconnect, circle } = useWallet();
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleCopy = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!mounted) {
    return <div className="w-32 h-9 rounded-xl bg-subtle animate-pulse" />;
  }

  if (!address) {
    return (
      <Button size="sm" onClick={() => connect()}>
        Create Wallet
      </Button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-border text-sm hover:bg-subtle hover:shadow-sm transition-all"
      >
        <div className="w-2 h-2 rounded-full bg-success" />
        <span className="text-muted hidden sm:inline">{shortenAddress(address)}</span>
        <span className="text-xs text-muted hidden md:inline">· ${balance}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {showMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
          <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-border bg-white shadow-xl overflow-hidden animate-fade-in">
            <div className="p-3 border-b border-border">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted">Your Wallets</p>
                <button
                  onClick={(e) => { e.stopPropagation(); handleCopy(); }}
                  className="flex items-center gap-1 text-xs text-primary hover:text-primary-hover transition-colors"
                >
                  {copied ? (
                    <>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Copied!
                    </>
                  ) : (
                    <>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      Copy Address
                    </>
                  )}
                </button>
              </div>
              {circle.wallets.map((w) => (
                <div
                  key={w.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-colors ${
                    w.id === circle.active?.id ? "bg-primary/5" : "hover:bg-subtle"
                  }`}
                  onClick={() => {
                    circle.selectWallet(w);
                    setShowMenu(false);
                  }}
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{w.label}</p>
                    <p className="text-xs text-muted font-mono">{shortenAddress(w.address)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {w.id === circle.active?.id && (
                      <div className="w-2 h-2 rounded-full bg-success" />
                    )}
                    {circle.wallets.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          circle.deleteWallet(w.id);
                        }}
                        className="text-muted hover:text-danger transition-colors"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-2 space-y-1">
              <button
                onClick={() => {
                  connect();
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-subtle transition-colors text-foreground"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Create New Wallet
              </button>

              <button
                onClick={() => {
                  disconnect();
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-danger hover:bg-danger/5 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Disconnect
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
