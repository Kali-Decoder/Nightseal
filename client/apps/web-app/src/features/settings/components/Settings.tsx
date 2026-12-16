"use client";

import React from "react";
import { BannerPage } from "@/components/ui/BannerPage";
import { PageContainer } from "@/components/ui/PageContainer";
import { SectionCard } from "@/components/ui/SectionCard";
import { ReadonlyRow } from "@/components/ui/ReadonlyRow";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { useReceiptStore } from "@/stores/receiptStore";
import { useActivityStore } from "@/stores/activityStore";
import { useToast } from "@/hooks/useToast";
import {
  NETWORK_BADGE,
  VERSION_PINS,
  nightsealConfig,
} from "@/lib/nightseal/config";

export default function Settings() {
  const { copy, copiedKey } = useCopyToClipboard({ showNotification: true });
  const { addNotification } = useToast();
  const clearReceipts = useReceiptStore((s) => s.clear);
  const clearEvents = useActivityStore((s) => s.clearEvents);
  const badge = NETWORK_BADGE[nightsealConfig.network];

  return (
    <PageContainer maxWidth="6xl">
      <BannerPage
        title="Settings"
        subtitle="Inspect the Midnight network, the sealed inference endpoint, and the component versions Nightseal is pinned to."
        badge="Configuration"
        imageSrc="/banners/settings.svg"
        imageAlt="Settings illustration"
        className="mb-8"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SectionCard title="Network">
          <div className="flex items-center justify-between rounded-xl bg-[#2A2A2A] px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-white/40">Active Network</span>
              <span className="text-sm font-medium text-white/80">
                Midnight
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.text} ${badge.border} bg-white/5`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
              {badge.label}
            </span>
          </div>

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
          <ReadonlyRow
            label="DUST fees"
            value="Sponsored by the operator"
            mono={false}
          />
        </SectionCard>

        <SectionCard title="Sealed inference">
          <ReadonlyRow
            label="Inference endpoint"
            value={nightsealConfig.inferenceUrl}
            copyKey="endpoint"
            onCopy={copy}
            copiedKey={copiedKey}
          />
          <ReadonlyRow
            label="Mode"
            value={
              nightsealConfig.demoMode
                ? "Demo (mock data, mock signer)"
                : "Live"
            }
            mono={false}
          />
          <ReadonlyRow
            label="Receipt signatures"
            value="Jubjub Schnorr / Poseidon, secp256k1, Ed25519"
            mono={false}
          />

          <button
            type="button"
            onClick={() => {
              clearReceipts();
              clearEvents();
              addNotification("Local history cleared", "success");
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-white/60 transition-colors duration-150 hover:bg-white/10 hover:text-white/90"
          >
            Clear local receipts and activity
          </button>
        </SectionCard>

        <div className="sm:col-span-2">
          <SectionCard title="Midnight version pins (Ledger 9.1)">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {VERSION_PINS.map((pin) => (
                <ReadonlyRow
                  key={pin.label}
                  label={pin.label}
                  value={pin.value}
                />
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </PageContainer>
  );
}
