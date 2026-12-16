"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface PillTabsProps<T extends string> {
  tabs: { value: T; label: string }[];
  active: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Segmented tab control (same style as the original Lend / Vault tabs). */
export function PillTabs<T extends string>({
  tabs,
  active,
  onChange,
  className,
}: PillTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        "flex items-center gap-1 rounded-xl bg-[#1C1C1C] p-1 w-fit",
        className
      )}
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={active === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "rounded-lg px-5 py-2 text-sm font-semibold transition-colors",
            active === tab.value
              ? "bg-[#229EDF] text-white"
              : "text-white/40 hover:text-white/70"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
