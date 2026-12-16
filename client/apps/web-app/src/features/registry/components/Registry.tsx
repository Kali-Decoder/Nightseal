"use client";

import React from "react";
import { format } from "date-fns";
import {
  Server,
  Cpu,
  KeyRound,
  Globe,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { BannerPage } from "@/components/ui/BannerPage";
import { PageContainer } from "@/components/ui/PageContainer";
import { ColHeader } from "@/components/ui/ColHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { ReadonlyRow } from "@/components/ui/ReadonlyRow";
import { StatusBadge, DEPLOYMENT_TONE } from "@/components/ui/StatusBadge";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { DEPLOYMENTS, findModel } from "@/lib/nightseal/mockData";
import { NETWORK_BADGE, nightsealConfig } from "@/lib/nightseal/config";
import { truncateHash } from "@/lib/utils";

export default function Registry() {
  const { copy, copiedKey } = useCopyToClipboard({ showNotification: true });

  return (
    <PageContainer maxWidth="6xl">
      <BannerPage
        title="Registry"
        subtitle="Sealed machines registered on Midnight. The committee checks each TDX quote and GPU evidence, then registers the image hash, setup hash and Jubjub key."
        badge="On-chain registry"
        imageSrc="/banners/borrow.svg"
        imageAlt="Registry illustration"
        className="mb-8"
      />

      <div className="w-full rounded-2xl overflow-hidden border border-white/5 bg-[#1C1C1C] mb-6">
        <div className="hidden md:block">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <ColHeader icon={Server} label="Sealed machine" />
                <ColHeader icon={Cpu} label="Model" centered />
                <ColHeader
                  icon={KeyRound}
                  tooltip="Jubjub public key registered for this image"
                  label="Jubjub key"
                  centered
                />
                <ColHeader icon={Globe} label="Network" centered />
                <ColHeader icon={Calendar} label="Registered" centered />
                <ColHeader icon={CheckCircle2} label="Status" centered />
              </tr>
            </thead>
            <tbody>
              {DEPLOYMENTS.map((d) => (
                <tr
                  key={d.id}
                  className="border-b border-white/5 hover:bg-white/2 transition-colors"
                >
                  <td className="px-4 py-4 align-middle">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2A2A2A] text-[#229EDF]">
                        <Server className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-white text-sm font-semibold truncate">
                          {d.name}
                        </p>
                        <p className="text-white/40 text-xs truncate">
                          {d.hardware}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 align-middle text-center text-white text-sm">
                    {findModel(d.modelId)?.name ?? d.modelId}
                  </td>
                  <td className="px-4 py-4 align-middle text-center text-white/80 text-sm font-mono">
                    {truncateHash(d.jubjubKey)}
                  </td>
                  <td className="px-4 py-4 align-middle text-center text-white text-sm">
                    {NETWORK_BADGE[d.network].label}
                  </td>
                  <td className="px-4 py-4 align-middle text-center text-white/60 text-sm">
                    {format(d.registeredAt, "d MMM yyyy")}
                  </td>
                  <td className="px-4 py-4 align-middle text-center">
                    <StatusBadge
                      label={d.status}
                      tone={DEPLOYMENT_TONE[d.status]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="md:hidden divide-y divide-white/5">
          {DEPLOYMENTS.map((d) => (
            <li key={d.id} className="px-4 py-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="text-white text-sm font-semibold truncate">
                  {d.name}
                </p>
                <StatusBadge label={d.status} tone={DEPLOYMENT_TONE[d.status]} />
              </div>
              <p className="text-white/40 text-xs">{d.hardware}</p>
              <p className="text-white/40 text-xs font-mono mt-1">
                key {truncateHash(d.jubjubKey)}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SectionCard title="Contracts">
          <ReadonlyRow
            label="Registry contract"
            value={nightsealConfig.registryAddress}
            copyKey="registry"
            onCopy={copy}
            copiedKey={copiedKey}
          />
          <ReadonlyRow
            label="Verifier contract"
            value={nightsealConfig.verifierAddress}
            copyKey="verifier"
            onCopy={copy}
            copiedKey={copiedKey}
          />
        </SectionCard>

        <SectionCard title="Trust root">
          <ReadonlyRow
            label="Registration committee"
            value="Not named yet"
            mono={false}
          />
          <p className="rounded-xl bg-[#2A2A2A] px-4 py-3 text-xs leading-relaxed text-white/50">
            The verifier contract trusts keys the committee registered. TDX
            and GPU attestation are checked off-chain by the committee. The
            plan is to verify TDX quotes on-chain once Compact supports
            ECDSA P-256.
          </p>
        </SectionCard>
      </div>
    </PageContainer>
  );
}
