"use client";

import { useState, useEffect, useCallback } from "react";
import { getFxRates, type FxRates } from "@/lib/fx-rates";

export function useFxRates() {
  const [rates, setRates] = useState<FxRates | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await getFxRates();
      setRates(r);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch FX rates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { rates, loading, error, refresh };
}
