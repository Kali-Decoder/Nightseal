"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, ShieldCheck, ShieldAlert } from "lucide-react";
import { BannerPage } from "@/components/ui/BannerPage";
import { PageContainer } from "@/components/ui/PageContainer";
import { PillTabs } from "@/components/ui/PillTabs";
import { SectionCard } from "@/components/ui/SectionCard";
import { ReadonlyRow } from "@/components/ui/ReadonlyRow";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { useHydrated } from "@/hooks/useHydrated";
import { useReceiptStore } from "@/stores/receiptStore";
import { useActivityStore } from "@/stores/activityStore";
import { DEPLOYMENTS } from "@/lib/nightseal/mockData";
import { parseReceipt, verifyReceipt } from "@/lib/nightseal/receipt";
import { cn } from "@/lib/utils";
import type {
  CheckResult,
  Receipt,
  VerificationResult,
} from "@/lib/nightseal/types";

type InputMode = "id" | "json";

const TABS: { value: InputMode; label: string }[] = [
  { value: "id", label: "Receipt ID" },
  { value: "json", label: "Paste JSON" },
];

export default function VerificationCenter() {
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const receipts = useReceiptStore((s) => s.receipts);
  const usedChallenges = useReceiptStore((s) => s.usedChallenges);
  const pushEvent = useActivityStore((s) => s.pushEvent);
  const { copy, copiedKey } = useCopyToClipboard({ showNotification: true });

  const [mode, setMode] = useState<InputMode>("id");
  const [input, setInput] = useState(searchParams.get("receipt") ?? "");
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<{
    receipt: Receipt;
    result: VerificationResult;
  } | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const runCheck = useCallback(
    async (value: string, inputMode: InputMode) => {
      setError(null);
      setChecked(null);

      let receipt: Receipt | undefined;
      if (inputMode === "id") {
        receipt = receipts.find((r) => r.id === value.trim());
        if (!receipt) {
          setError("No receipt with this ID in your local history.");
          return;
        }
      } else {
        const parsed = parseReceipt(value);
        if (typeof parsed === "string") {
          setError(parsed);
          return;
        }
        receipt = parsed;
      }

      setIsChecking(true);
      // A settled receipt's own challenge is expected to be recorded; only
      // flag replay when someone tries to reuse it for a different receipt.
      const otherChallenges = usedChallenges.filter(
        (c) => !(receipt.status === "verified" && c === receipt.challenge)
      );
      const result = await verifyReceipt(receipt, {
        deployments: DEPLOYMENTS,
        usedChallenges: otherChallenges,
      });
      setChecked({ receipt, result });
      setIsChecking(false);
      pushEvent({
        source: "verification",
        type: result.ok ? "receipt-checked" : "receipt-rejected",
        timestamp: Date.now(),
        summary: result.ok
          ? `Receipt ${receipt.id} passed all checks`
          : `Receipt ${receipt.id} failed verification`,
        link: `/verify?receipt=${receipt.id}`,
      });
    },
    [receipts, usedChallenges, pushEvent]
  );

  // Auto-check when arriving from a "Verify" link.
  const autoChecked = useRef(false);
  useEffect(() => {
    const id = searchParams.get("receipt");
    if (!hydrated || !id || autoChecked.current) return;
    autoChecked.current = true;
    void runCheck(id, "id");
  }, [hydrated, searchParams, runCheck]);

  return (
    <PageContainer maxWidth="6xl">
      <BannerPage
        title="Verification Center"
        subtitle="Check any Nightseal receipt: hardware attestation, Jubjub signature, and registry status."
        badge="Public verifier"
        imageSrc="/banners/vault.svg"
        imageAlt="Verification illustration"
        className="mb-8"
      />

      <div className="rounded-[20px] bg-[#1C1C1C] p-5 mb-6">
        <PillTabs
          tabs={TABS}
          active={mode}
          onChange={(m) => {
            setMode(m);
            setInput("");
            setError(null);
          }}
          className="mb-4 bg-[#2A2A2A]"
        />

        {mode === "id" ? (
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="rcpt_…"
            className="bg-[#2A2A2A] rounded-xl px-4 h-14 w-full text-white font-mono text-sm outline-none placeholder:text-white/30"
          />
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={8}
            placeholder={`{\n  "requestHash": "…",\n  "responseHash": "…",\n  "challenge": "…",\n  "modelId": "…",\n  "deploymentId": "…",\n  "signature": { "R": "…", "s": "…" }\n}`}
            className="bg-[#2A2A2A] rounded-xl px-4 py-3 w-full text-white font-mono text-xs outline-none resize-none placeholder:text-white/30"
          />
        )}

        {error && <p className="text-red-400 text-xs mt-2">{error}</p>}

        <button
          type="button"
          onClick={() => void runCheck(input, mode)}
          disabled={!input.trim() || isChecking}
          className="mt-4 w-full font-bold py-4 text-base rounded-2xl transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed bg-[#229EDF] hover:bg-[#1a8bc7] text-white shadow-lg shadow-[#229EDF]/20"
        >
          {isChecking ? "Checking…" : "Verify Receipt"}
        </button>
      </div>

      {checked && (
        <>
          <OverallResult ok={checked.result.ok} receiptId={checked.receipt.id} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 mb-4">
            <SectionCard title="Hardware attestation">
              {checked.result.attestation.map((c) => (
                <CheckRow key={c.label} check={c} />
              ))}
            </SectionCard>
            <SectionCard title="Signature">
              {checked.result.signature.map((c) => (
                <CheckRow key={c.label} check={c} />
              ))}
            </SectionCard>
            <SectionCard title="Registry">
              {checked.result.registry.map((c) => (
                <CheckRow key={c.label} check={c} />
              ))}
            </SectionCard>
          </div>

          <SectionCard title="Receipt fields">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <ReadonlyRow
                label="requestHash"
                value={checked.receipt.requestHash}
                copyKey="requestHash"
                onCopy={copy}
                copiedKey={copiedKey}
              />
              <ReadonlyRow
                label="responseHash"
                value={checked.receipt.responseHash}
                copyKey="responseHash"
                onCopy={copy}
                copiedKey={copiedKey}
              />
              <ReadonlyRow
                label="challenge"
                value={checked.receipt.challenge}
                copyKey="challenge"
                onCopy={copy}
                copiedKey={copiedKey}
              />
              <ReadonlyRow
                label="modelId"
                value={checked.receipt.modelId}
                copyKey="modelId"
                onCopy={copy}
                copiedKey={copiedKey}
              />
              <ReadonlyRow
                label="signature.R"
                value={checked.receipt.signature.R}
                copyKey="sigR"
                onCopy={copy}
                copiedKey={copiedKey}
              />
              <ReadonlyRow
                label="signature.s"
                value={checked.receipt.signature.s}
                copyKey="sigS"
                onCopy={copy}
                copiedKey={copiedKey}
              />
            </div>
          </SectionCard>
        </>
      )}
    </PageContainer>
  );
}

function OverallResult({ ok, receiptId }: { ok: boolean; receiptId: string }) {
  const Icon = ok ? ShieldCheck : ShieldAlert;
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-2xl border bg-[#1C1C1C] px-4 sm:px-6 py-4 mb-4",
        ok ? "border-green-400/30" : "border-red-400/30"
      )}
    >
      <Icon
        className={cn(
          "h-8 w-8 shrink-0",
          ok ? "text-green-400" : "text-red-400"
        )}
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white sm:text-base">
          {ok ? "Receipt is valid" : "Receipt failed verification"}
        </p>
        <p className="text-xs text-white/60 sm:text-sm font-mono truncate">
          {receiptId}
        </p>
      </div>
    </div>
  );
}

function CheckRow({ check }: { check: CheckResult }) {
  const Icon = check.ok ? CheckCircle2 : XCircle;
  return (
    <div className="flex items-start gap-3 rounded-xl bg-[#2A2A2A] px-4 py-3">
      <Icon
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          check.ok ? "text-green-400" : "text-red-400"
        )}
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium text-white/80">{check.label}</span>
        <span className="text-xs text-white/40">{check.detail}</span>
      </div>
    </div>
  );
}
