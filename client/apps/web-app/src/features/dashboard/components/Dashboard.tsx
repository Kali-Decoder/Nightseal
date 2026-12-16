"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ReceiptText,
  Timer,
  Server,
  Cpu,
  Sparkles,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { BannerPage } from "@/components/ui/BannerPage";
import { PageContainer } from "@/components/ui/PageContainer";
import { StatCard } from "@/components/ui/StatCard";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { ReceiptsTable } from "@/features/receipts/components/ReceiptsTable";
import { useReceiptStore } from "@/stores/receiptStore";
import { useHydrated } from "@/hooks/useHydrated";
import { DEPLOYMENTS, MODELS } from "@/lib/nightseal/mockData";

const QUICK_ACTIONS = [
  {
    label: "Run Sealed Inference",
    description: "Send a prompt, get a reply and a receipt",
    href: "/playground",
    icon: Sparkles,
  },
  {
    label: "Verify a Receipt",
    description: "Check attestation, signature and registry",
    href: "/verify",
    icon: ShieldCheck,
  },
  {
    label: "Browse Models",
    description: "Open models running in sealed hardware",
    href: "/models",
    icon: Cpu,
  },
  {
    label: "Registry",
    description: "Registered sealed machines and keys",
    href: "/registry",
    icon: Server,
  },
] as const;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export default function Dashboard() {
  const hydrated = useHydrated();
  const receipts = useReceiptStore((s) => s.receipts);

  const stats = useMemo(() => {
    const verified = receipts.filter((r) => r.status === "verified").length;
    const p50 = median(receipts.map((r) => r.latencyMs));
    return {
      verified,
      p50: p50 === null ? "—" : `${(p50 / 1000).toFixed(2)} s`,
      activeDeployments: DEPLOYMENTS.filter((d) => d.status === "active")
        .length,
      models: MODELS.length,
    };
  }, [receipts]);

  return (
    <div className="w-full min-w-0 max-w-full min-h-screen overflow-x-hidden">
      <PageContainer maxWidth="7xl" className="space-y-8 sm:space-y-10">
        <BannerPage
          title="Dashboard"
          subtitle="Private AI decisions that Compact contracts can verify. Overview of receipts, models and sealed machines."
          badge="Proof-of-Inference for Midnight"
          imageSrc="/banners/oracle.svg"
          imageAlt="Dashboard illustration"
        />

        <DemoModeBanner className="mb-4" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <StatCard
            icon={<ReceiptText className="h-5 w-5" />}
            label="Receipts Verified"
            value={stats.verified}
            isLoading={!hydrated}
          />
          <StatCard
            icon={<Timer className="h-5 w-5" />}
            label="p50 Latency"
            value={stats.p50}
            isLoading={!hydrated}
          />
          <StatCard
            icon={<Server className="h-5 w-5" />}
            label="Active Sealed Machines"
            value={stats.activeDeployments}
          />
          <StatCard
            icon={<Cpu className="h-5 w-5" />}
            label="Models"
            value={stats.models}
          />
        </div>

        <div className="w-full">
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">
            Quick Actions
          </h2>
          <p className="text-white/40 text-sm mb-5">
            Private, checkable in Compact, and fast
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {QUICK_ACTIONS.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group rounded-2xl bg-[#1C1C1C] border border-white/5 p-5 transition-all duration-200 hover:border-white/10 hover:bg-[#222222]"
              >
                <div className="p-2 bg-[#2A2A2A] rounded-lg w-fit mb-3 text-white/40 group-hover:text-white transition-colors">
                  <action.icon className="h-5 w-5" />
                </div>
                <h3 className="text-white font-semibold text-sm mb-1">
                  {action.label}
                </h3>
                <p className="text-white/40 text-xs">{action.description}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="w-full">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">
                Recent Receipts
              </h2>
              <p className="text-white/40 text-sm">
                Latest signed receipts from the sealed machine
              </p>
            </div>
            <Link
              href="/receipts"
              className="flex items-center gap-1 text-sm text-white/40 hover:text-white transition-colors"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ReceiptsTable
            receipts={receipts.slice(0, 5)}
            isLoading={!hydrated}
          />
        </div>
      </PageContainer>
    </div>
  );
}
