"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { BannerPage } from "@/components/ui/BannerPage";
import { PageContainer } from "@/components/ui/PageContainer";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { ReadonlyRow } from "@/components/ui/ReadonlyRow";
import { StatusBadge, DEPLOYMENT_TONE } from "@/components/ui/StatusBadge";
import { DEPLOYMENTS, MODELS } from "@/lib/nightseal/mockData";
import type { Model } from "@/lib/nightseal/types";
import { ModelCard } from "./ModelCard";

export default function Models() {
  const [selected, setSelected] = useState<Model | null>(null);

  return (
    <PageContainer maxWidth="6xl">
      <BannerPage
        title="Models"
        subtitle="Open models served with vLLM inside sealed hardware (Intel TDX + NVIDIA H100). Nobody, not even the operator, can see the prompts."
        badge="Model catalogue"
        imageSrc="/banners/pools.svg"
        imageAlt="Models illustration"
        className="mb-8"
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {MODELS.map((model) => (
          <ModelCard key={model.id} model={model} onDetailsClick={setSelected} />
        ))}
      </div>

      {selected && (
        <ModelDetailModal model={selected} onClose={() => setSelected(null)} />
      )}
    </PageContainer>
  );
}

function ModelDetailModal({
  model,
  onClose,
}: {
  model: Model;
  onClose: () => void;
}) {
  const deployments = DEPLOYMENTS.filter((d) => d.modelId === model.id);

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <div
          className="vault-scroll w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-[20px] bg-[#1C1C1C] border border-white/5 p-5"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={model.name}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-bold text-lg">{model.name}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-white/40 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col gap-3">
            <ReadonlyRow label="Model ID" value={model.id} />
            <ReadonlyRow label="Parameters" value={model.parameters} mono={false} />
            <ReadonlyRow
              label="Context window"
              value={model.contextWindow}
              mono={false}
            />
            <ReadonlyRow
              label="Weight source"
              value={model.weightSource}
              mono={false}
            />

            <h4 className="mt-2 text-xs font-semibold uppercase tracking-widest text-white/40">
              Sealed machines
            </h4>
            {deployments.length === 0 ? (
              <p className="text-sm text-white/40">Not deployed yet.</p>
            ) : (
              deployments.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#2A2A2A] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-white/80 font-medium truncate">
                      {d.name}
                    </p>
                    <p className="text-xs text-white/40 truncate">
                      {d.hardware}
                    </p>
                  </div>
                  <StatusBadge label={d.status} tone={DEPLOYMENT_TONE[d.status]} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
