"use client";

import { useCallback, useEffect, useState } from "react";
import { INITIAL_LOW_STOCK_THRESHOLD, LOW_STOCK_THRESHOLD_PRESETS } from "./stockConstants";

export { INITIAL_LOW_STOCK_THRESHOLD, LOW_STOCK_THRESHOLD_PRESETS };
const STORAGE_KEY = "fastkart_low_stock_threshold";

export const clampLowStockThreshold = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return INITIAL_LOW_STOCK_THRESHOLD;
  return Math.min(999, Math.max(1, parsed));
};

const readStoredThreshold = () => {
  if (typeof window === "undefined") return INITIAL_LOW_STOCK_THRESHOLD;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored ? clampLowStockThreshold(stored) : INITIAL_LOW_STOCK_THRESHOLD;
};

export const useLowStockThreshold = () => {
  const [threshold, setThresholdState] = useState(INITIAL_LOW_STOCK_THRESHOLD);

  useEffect(() => {
    setThresholdState(readStoredThreshold());

    const handleStorageChange = () => setThresholdState(readStoredThreshold());
    window.addEventListener("lowStockThresholdChanged", handleStorageChange);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("lowStockThresholdChanged", handleStorageChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const setThreshold = useCallback((value) => {
    const next = clampLowStockThreshold(value);
    setThresholdState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, String(next));
      window.dispatchEvent(new Event("lowStockThresholdChanged"));
    }
  }, []);

  return {
    threshold,
    setThreshold,
    presets: LOW_STOCK_THRESHOLD_PRESETS,
  };
};
