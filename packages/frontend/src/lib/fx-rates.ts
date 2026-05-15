const BASE = "https://open.er-api.com/v6/latest/USD";

export interface FxRates {
  AED: number;
  INR: number;
  PHP: number;
  PKR: number;
  BDT: number;
  EGP: number;
  LKR: number;
}

const FALLBACK: FxRates = {
  AED: 3.6725,
  INR: 83.12,
  PHP: 55.80,
  PKR: 278.50,
  BDT: 119.80,
  EGP: 50.40,
  LKR: 298.50,
};

export const FALLBACK_RATES = FALLBACK;

const CACHE_KEY = "wagestream_fx_rates";
const CACHE_TS_KEY = "wagestream_fx_ts";
const TTL_MS = 60 * 60 * 1000; // 1 hour

async function fetchRates(): Promise<FxRates> {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error(`FX fetch failed: ${res.status}`);
  const data = await res.json();
  const r = data.rates;
  return {
    AED: r.AED ?? FALLBACK.AED,
    INR: r.INR ?? FALLBACK.INR,
    PHP: r.PHP ?? FALLBACK.PHP,
    PKR: r.PKR ?? FALLBACK.PKR,
    BDT: r.BDT ?? FALLBACK.BDT,
    EGP: r.EGP ?? FALLBACK.EGP,
    LKR: r.LKR ?? FALLBACK.LKR,
  };
}

export async function getFxRates(): Promise<FxRates> {
  if (typeof window === "undefined") return FALLBACK;
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    const ts = localStorage.getItem(CACHE_TS_KEY);
    if (cached && ts && Date.now() - Number(ts) < TTL_MS) {
      return JSON.parse(cached);
    }
    const rates = await fetchRates();
    localStorage.setItem(CACHE_KEY, JSON.stringify(rates));
    localStorage.setItem(CACHE_TS_KEY, String(Date.now()));
    return rates;
  } catch {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) return JSON.parse(cached);
    return FALLBACK;
  }
}

export function getRateFromAed(currency: string, rates: FxRates): number {
  const usdPerAed = 1 / rates.AED;
  switch (currency) {
    case "INR": return rates.INR * usdPerAed;
    case "PHP": return rates.PHP * usdPerAed;
    case "PKR": return rates.PKR * usdPerAed;
    case "BDT": return rates.BDT * usdPerAed;
    case "EGP": return rates.EGP * usdPerAed;
    case "LKR": return rates.LKR * usdPerAed;
    default: return 1;
  }
}

export function formatLocalCurrency(value: number, currency: string, symbol: string): string {
  return `${symbol}${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency}`;
}
