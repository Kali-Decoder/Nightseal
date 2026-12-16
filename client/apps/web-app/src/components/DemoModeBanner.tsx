"use client";

import React from "react";
import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { nightsealConfig } from "@/lib/nightseal/config";
import { cn } from "@/lib/utils";

/** Shown while the UI runs on mock data and a mock signer. */
export function DemoModeBanner({ className }: { className?: string }) {
  if (!nightsealConfig.demoMode) return null;

  return (
    <div
      className={cn(
        "relative w-full max-w-full min-w-0 overflow-hidden rounded-2xl bg-[#1C1C1C] border border-[#229EDF]/40",
        "flex min-h-[72px] sm:min-h-[88px] items-center justify-between gap-4 px-4 sm:px-6 py-4",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <FlaskConical className="h-8 w-8 shrink-0 text-[#229EDF] sm:h-9 sm:w-9" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white sm:text-base">
            Demo mode
          </p>
          <p className="text-xs text-white/80 sm:text-sm">
            Replies and receipts are simulated in your browser. The sealed
            machine and the Compact verifier are not connected yet.
          </p>
        </div>
      </div>
      <Link
        href="/settings"
        className="cursor-pointer shrink-0 rounded-xl border border-[#229EDF]/40 bg-[#229EDF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a8bc7]"
      >
        View Config
      </Link>
    </div>
  );
}
