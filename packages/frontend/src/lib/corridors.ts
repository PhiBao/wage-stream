import { type FxRates, getRateFromAed } from "@/lib/fx-rates";

export interface Corridor {
  id: string;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  typicalAmount: number;
  traditionalFeePct: number;
}

export const CORRIDORS: Corridor[] = [
  { id: "IN", name: "India", flag: "🇮🇳", currency: "INR", symbol: "₹", typicalAmount: 83000, traditionalFeePct: 3.2 },
  { id: "PH", name: "Philippines", flag: "🇵🇭", currency: "PHP", symbol: "₱", typicalAmount: 56000, traditionalFeePct: 4.1 },
  { id: "PK", name: "Pakistan", flag: "🇵🇰", currency: "PKR", symbol: "₨", typicalAmount: 278000, traditionalFeePct: 5.8 },
  { id: "BD", name: "Bangladesh", flag: "🇧🇩", currency: "BDT", symbol: "৳", typicalAmount: 120000, traditionalFeePct: 6.2 },
  { id: "EG", name: "Egypt", flag: "🇪🇬", currency: "EGP", symbol: "E£", typicalAmount: 50000, traditionalFeePct: 7.1 },
  { id: "LK", name: "Sri Lanka", flag: "🇱🇰", currency: "LKR", symbol: "Rs", typicalAmount: 300000, traditionalFeePct: 5.5 },
];

export function getCorridor(id: string): Corridor {
  return CORRIDORS.find((c) => c.id === id) ?? CORRIDORS[0];
}

export function aedToLocal(aed: number, corridor: Corridor, rates: FxRates): number {
  return aed * getRateFromAed(corridor.currency, rates);
}

export function localToAed(local: number, corridor: Corridor, rates: FxRates): number {
  return local / getRateFromAed(corridor.currency, rates);
}

export function formatLocal(value: number, corridor: Corridor): string {
  return `${corridor.symbol}${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${corridor.currency}`;
}

export function calcTraditionalFee(aed: number, corridor: Corridor): number {
  return aed * (corridor.traditionalFeePct / 100);
}

export function calcSavings(aed: number, corridor: Corridor): number {
  return calcTraditionalFee(aed, corridor) - 0.006;
}
