"use client";

import { useEffect } from "react";
import { useReceiptStore } from "@/stores/receiptStore";
import { nightsealConfig } from "@/lib/nightseal/config";

/** In demo mode, fills the receipt history with a few sample receipts once. */
export function ReceiptSeeder() {
  const seed = useReceiptStore((s) => s.seed);

  useEffect(() => {
    if (!nightsealConfig.demoMode) return;
    // Wait for the persisted store to load before deciding whether to seed.
    if (useReceiptStore.persist.hasHydrated()) {
      void seed();
      return;
    }
    return useReceiptStore.persist.onFinishHydration(() => void seed());
  }, [seed]);

  return null;
}
