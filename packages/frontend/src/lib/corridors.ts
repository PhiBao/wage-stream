export interface Corridor {
  id: string;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  rateFromAed: number;
  typicalAmount: number;
  typicalLocal: number;
  traditionalFeePct: number;
}

export const CORRIDORS: Corridor[] = [
  {
    id: "IN",
    name: "India",
    flag: "🇮🇳",
    currency: "INR",
    symbol: "₹",
    rateFromAed: 22.65,
    typicalAmount: 1000,
    typicalLocal: 22650,
    traditionalFeePct: 5.5,
  },
  {
    id: "PH",
    name: "Philippines",
    flag: "🇵🇭",
    currency: "PHP",
    symbol: "₱",
    rateFromAed: 15.85,
    typicalAmount: 1000,
    typicalLocal: 15850,
    traditionalFeePct: 6.0,
  },
  {
    id: "PK",
    name: "Pakistan",
    flag: "🇵🇰",
    currency: "PKR",
    symbol: "₨",
    rateFromAed: 76.50,
    typicalAmount: 1000,
    typicalLocal: 76500,
    traditionalFeePct: 7.0,
  },
  {
    id: "BD",
    name: "Bangladesh",
    flag: "🇧🇩",
    currency: "BDT",
    symbol: "৳",
    rateFromAed: 32.80,
    typicalAmount: 1000,
    typicalLocal: 32800,
    traditionalFeePct: 6.5,
  },
  {
    id: "EG",
    name: "Egypt",
    flag: "🇪🇬",
    currency: "EGP",
    symbol: "E£",
    rateFromAed: 13.50,
    typicalAmount: 1000,
    typicalLocal: 13500,
    traditionalFeePct: 5.0,
  },
  {
    id: "LK",
    name: "Sri Lanka",
    flag: "🇱🇰",
    currency: "LKR",
    symbol: "Rs",
    rateFromAed: 82.40,
    typicalAmount: 1000,
    typicalLocal: 82400,
    traditionalFeePct: 6.0,
  },
];

export function getCorridor(id: string): Corridor {
  return CORRIDORS.find((c) => c.id === id) ?? CORRIDORS[0];
}

export function aedToLocal(aed: number, corridor: Corridor): number {
  return aed * corridor.rateFromAed;
}

export function localToAed(local: number, corridor: Corridor): number {
  return local / corridor.rateFromAed;
}

export function formatLocal(value: number, corridor: Corridor): string {
  return `${corridor.symbol}${value.toLocaleString("en-US", { maximumFractionDigits: 0 })} ${corridor.currency}`;
}

export function calcTraditionalFee(aed: number, corridor: Corridor): number {
  return aed * (corridor.traditionalFeePct / 100);
}

export function calcSavings(aed: number, corridor: Corridor): number {
  return calcTraditionalFee(aed, corridor) - 0.006;
}
