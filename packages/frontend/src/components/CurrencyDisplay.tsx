"use client";

import { useState, useCallback } from "react";
import { usdcToAed, formatAed, formatUsdc } from "@/lib/fx";

interface CurrencyDisplayProps {
  usdcAmount: number;
  className?: string;
}

export function CurrencyDisplay({ usdcAmount, className = "" }: CurrencyDisplayProps) {
  const [showAed, setShowAed] = useState(false);

  const display = showAed ? formatAed(usdcToAed(usdcAmount)) : formatUsdc(usdcAmount);

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span>{display}</span>
      <button
        type="button"
        onClick={(e) => { e.preventDefault(); setShowAed(!showAed); }}
        className="text-xs text-muted hover:text-foreground transition-colors px-1 py-0.5 rounded hover:bg-card"
        title={showAed ? "Show in USDC" : "Show in AED"}
      >
        {showAed ? "USDC" : "AED"}
      </button>
    </span>
  );
}

interface CurrencyInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  min?: string;
  step?: string;
}

export function CurrencyInput({ value, onChange, placeholder = "100", disabled, min, step }: CurrencyInputProps) {
  const [mode, setMode] = useState<"usdc" | "aed">("usdc");

  const displayValue = mode === "aed" && value ? (Number(value) * 3.6725).toFixed(2) : value;

  const handleChange = useCallback((raw: string) => {
    if (mode === "aed") {
      const usdc = (Number(raw) / 3.6725).toFixed(2);
      onChange(usdc);
    } else {
      onChange(raw);
    }
  }, [mode, onChange]);

  return (
    <div className="relative">
      <input
        type="number"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        min={min}
        step={step}
        className="w-full px-3 py-2 rounded-lg bg-card border border-border text-foreground placeholder:text-muted text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary disabled:opacity-50"
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        <span className="text-xs text-muted">{mode === "aed" ? "≈ AED" : "USDC"}</span>
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); setMode(mode === "usdc" ? "aed" : "usdc"); }}
          className="text-xs text-muted hover:text-foreground transition-colors px-1 py-0.5 rounded hover:bg-card"
        >
          {mode === "usdc" ? "AED" : "USDC"}
        </button>
      </div>
    </div>
  );
}
