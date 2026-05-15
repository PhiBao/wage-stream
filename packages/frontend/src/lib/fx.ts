export const AED_USD_PEG = 3.6725;

export function usdcToAed(usdc: number): number {
  return usdc * AED_USD_PEG;
}

export function aedToUsdc(aed: number): number {
  return aed / AED_USD_PEG;
}

export function formatAed(value: number): string {
  return `${value.toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} AED`;
}

export function formatUsdc(value: number): string {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
