"use client";

import React from "react";
import Link from "next/link";
import { Cpu } from "lucide-react";
import type { Model } from "@/lib/nightseal/types";

const STATUS_LABEL: Record<Model["status"], string> = {
  live: "Live",
  testing: "Testing",
  planned: "Planned",
};

/** Model card (same structure and style as the original vault card). */
export function ModelCard({
  model,
  onDetailsClick,
}: {
  model: Model;
  onDetailsClick?: (model: Model) => void;
}) {
  const isLight = (model.variant ?? "light") === "light";
  const canRun = model.status !== "planned";

  return (
    <div
      className="group isolate flex flex-col rounded-2xl overflow-hidden border transition-all duration-300 hover:scale-[1.01] hover:shadow-2xl cursor-pointer"
      style={{
        borderColor: "rgba(255,255,255,0.05)",
        boxShadow: isLight
          ? "0 2px 16px 0 rgba(0,0,0,0.08)"
          : "0 2px 16px 0 rgba(0,0,0,0.4)",
      }}
    >
      {/* ── TOP SECTION ─────────────────────────────────── */}
      <div
        className="relative overflow-hidden"
        style={{ background: isLight ? "#FFFFFF" : "#242424", minHeight: 124 }}
      >
        {!isLight && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 85% 50%, rgba(34,158,223,0.08) 0%, transparent 70%)",
            }}
          />
        )}

        <div className="relative z-10 flex items-center gap-3 px-5 py-4 pr-[38%]">
          <div className="w-12 h-12 rounded-full bg-[#111] flex items-center justify-center shrink-0 overflow-hidden shadow-md text-[#229EDF]">
            <Cpu className="h-6 w-6" />
          </div>

          <div className="min-w-0">
            <h3
              className="font-bold text-base leading-tight"
              style={{ color: isLight ? "#111111" : "#FFFFFF" }}
            >
              {model.name}
            </h3>
            <span
              className="inline-block mt-1.5 px-3 py-0.5 rounded-full text-xs font-semibold"
              style={
                isLight
                  ? {
                      border: "1px solid rgba(0,0,0,0.18)",
                      color: "#333",
                      background: "transparent",
                    }
                  : {
                      border: "1px solid rgba(34,158,223,0.45)",
                      color: "#229EDF",
                      background: "rgba(34,158,223,0.1)",
                    }
              }
            >
              {STATUS_LABEL[model.status]}
            </span>
          </div>
        </div>

        <div className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-right select-none">
          <p
            className="text-4xl font-bold leading-none tracking-tight"
            style={{
              color: isLight ? "rgba(0,0,0,0.85)" : "rgba(255,255,255,0.9)",
            }}
          >
            {model.parameters}
          </p>
          <p
            className="mt-1 text-[10px] font-semibold uppercase tracking-wide"
            style={{
              color: isLight ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.4)",
            }}
          >
            parameters
          </p>
        </div>
      </div>

      {/* ── BOTTOM SECTION ──────────────────────────────── */}
      <div
        className="flex items-stretch px-5 py-3"
        style={{ background: isLight ? "#141414" : "#181818" }}
        onClick={() => onDetailsClick?.(model)}
      >
        <div className="flex flex-col justify-center gap-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-white/40 text-xs">Family</span>
            <span className="text-white/80 text-xs font-medium">
              {model.family}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-white/40 text-xs">Weights from</span>
            <span className="text-white/80 text-xs font-medium">
              {model.weightSource}
            </span>
          </div>
        </div>

        <div className="w-px bg-white/8 mx-4 shrink-0" />

        <div className="flex flex-col justify-center gap-0.5 shrink-0">
          <span className="text-white/40 text-[10px] font-medium uppercase tracking-wide">
            Context
          </span>
          <span className="text-white text-base font-bold">
            {model.contextWindow}
          </span>
        </div>

        <div className="w-px bg-white/8 mx-4 shrink-0" />

        <div className="flex flex-col justify-center gap-0.5 shrink-0">
          <span className="text-white/40 text-[10px] font-medium uppercase tracking-wide">
            p50
          </span>
          <span className="text-[#4ADE80] text-base font-bold">
            {model.p50LatencyMs === null
              ? "—"
              : `${(model.p50LatencyMs / 1000).toFixed(2)} s`}
          </span>
        </div>
      </div>

      {/* ── ACTIONS ─────────────────────────────────────── */}
      <div
        className="flex gap-2 px-4 py-3"
        style={{ background: isLight ? "#141414" : "#181818" }}
      >
        <button
          aria-label={`View details for ${model.name}`}
          onClick={() => onDetailsClick?.(model)}
          className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all duration-200 border border-white/15 hover:border-white/35 text-white/60 hover:text-white bg-transparent"
        >
          Details
        </button>
        {canRun ? (
          <Link
            href="/playground"
            aria-label={`Try ${model.name} in the Playground`}
            className="flex-1 py-2 rounded-xl text-center text-xs font-semibold transition-all duration-200 border border-[#229EDF]/50 hover:border-[#229EDF] text-[#229EDF] hover:text-white hover:bg-[#229EDF]/10 bg-transparent"
          >
            Try It
          </Link>
        ) : (
          <span className="flex-1 py-2 rounded-xl text-center text-xs font-semibold border border-white/10 text-white/30">
            Coming Soon
          </span>
        )}
      </div>
    </div>
  );
}
