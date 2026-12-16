"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, Lock, RefreshCw, Copy, Check } from "lucide-react";
import { BannerPage } from "@/components/ui/BannerPage";
import { PageContainer } from "@/components/ui/PageContainer";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { useToast } from "@/hooks/useToast";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { useHydrated } from "@/hooks/useHydrated";
import { TOAST_CONFIG } from "@/lib/constants/toast.config";
import { useReceiptStore } from "@/stores/receiptStore";
import { useActivityStore } from "@/stores/activityStore";
import { DEPLOYMENTS, MODELS } from "@/lib/nightseal/mockData";
import { createMockReceipt, randomHex } from "@/lib/nightseal/receipt";
import { truncateHash } from "@/lib/utils";
import type { Receipt } from "@/lib/nightseal/types";

const baseButton =
  "w-full font-bold py-4 text-base rounded-2xl transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2";

/** Models that have an active, registered sealed machine. */
const RUNNABLE_MODELS = MODELS.filter((m) =>
  DEPLOYMENTS.some((d) => d.modelId === m.id && d.status === "active")
);

function simulatedReply(prompt: string, modelName: string): string {
  const trimmed = prompt.trim().replace(/\s+/g, " ");
  const preview = trimmed.length > 80 ? `${trimmed.slice(0, 80)}…` : trimmed;
  return `[${modelName}] Simulated reply to: "${preview}". The sealed machine is not connected yet, so this text is generated in your browser.`;
}

export default function Playground() {
  const hydrated = useHydrated();
  const { addNotification } = useToast();
  const { copy, copiedKey } = useCopyToClipboard({ showNotification: true });
  const addReceipt = useReceiptStore((s) => s.addReceipt);
  const settleReceipt = useReceiptStore((s) => s.settleReceipt);
  const pushEvent = useActivityStore((s) => s.pushEvent);

  const [modelId, setModelId] = useState(RUNNABLE_MODELS[0]?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [challenge, setChallenge] = useState(() => randomHex());
  const [reply, setReply] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const deployment = DEPLOYMENTS.find(
    (d) => d.modelId === modelId && d.status === "active"
  );
  const model = MODELS.find((m) => m.id === modelId);
  const canRun = Boolean(prompt.trim() && deployment && !isRunning);

  const resetResult = () => {
    setReply("");
    setReceipt(null);
  };

  const handleRun = async () => {
    if (!deployment || !model || !prompt.trim()) return;
    setIsRunning(true);
    resetResult();
    const started = performance.now();
    try {
      // Simulated enclave round trip.
      await new Promise((r) => setTimeout(r, 600 + Math.random() * 500));
      const text = simulatedReply(prompt, model.name);
      const next = await createMockReceipt({
        prompt,
        reply: text,
        challenge,
        deployment,
        latencyMs: Math.round(performance.now() - started),
      });
      setReply(text);
      setReceipt(next);
      addReceipt(next);
      pushEvent({
        source: "inference",
        type: "receipt-issued",
        timestamp: Date.now(),
        summary: `Receipt ${next.id} issued by ${deployment.name}`,
        link: `/verify?receipt=${next.id}`,
      });
    } catch (err) {
      addNotification("Inference failed", "error", {
        ...TOAST_CONFIG.defaultOpts,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!receipt) return;
    setIsSubmitting(true);
    // Simulated proving + block time.
    await new Promise((r) => setTimeout(r, 1200));
    const txId = `0x${randomHex(16)}`;
    settleReceipt(receipt.id, txId);
    setReceipt({ ...receipt, status: "verified", txId });
    pushEvent({
      source: "verification",
      type: "receipt-verified",
      timestamp: Date.now(),
      summary: `Verifier contract accepted ${receipt.id}`,
      link: `/verify?receipt=${receipt.id}`,
    });
    addNotification("Receipt verified", "success", {
      ...TOAST_CONFIG.defaultOpts,
      description: "The verifier contract recorded the challenge (simulated).",
    });
    // A challenge can only be used once.
    setChallenge(randomHex());
    setIsSubmitting(false);
  };

  const receiptJson = receipt
    ? JSON.stringify(
        {
          id: receipt.id,
          requestHash: receipt.requestHash,
          responseHash: receipt.responseHash,
          challenge: receipt.challenge,
          modelId: receipt.modelId,
          deploymentId: receipt.deploymentId,
          signature: receipt.signature,
        },
        null,
        2
      )
    : "";

  return (
    <PageContainer maxWidth="4xl">
      <BannerPage
        title="Playground"
        subtitle="Send a prompt to a model running in sealed hardware. Get the reply plus a signed receipt a Compact contract can check."
        badge="Sealed inference"
        imageSrc="/banners/swap.svg"
        imageAlt="Playground illustration"
        className="mb-6"
      />

      <DemoModeBanner className="mb-5" />

      <div className="relative">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Request */}
          <div className="bg-[#1C1C1C] rounded-[20px] p-5 flex flex-col gap-4">
            <span className="text-white/50 text-sm font-medium">Request</span>

            <div className="relative">
              <select
                value={modelId}
                onChange={(e) => {
                  setModelId(e.target.value);
                  resetResult();
                }}
                disabled={isRunning}
                aria-label="Model"
                className="appearance-none bg-[#2A2A2A] hover:bg-[#333] rounded-xl px-3.5 py-2.5 pr-10 w-full text-white font-medium text-sm transition-colors outline-none disabled:opacity-50 cursor-pointer"
              >
                {MODELS.map((m) => {
                  const runnable = RUNNABLE_MODELS.some((r) => r.id === m.id);
                  return (
                    <option key={m.id} value={m.id} disabled={!runnable}>
                      {m.name}
                      {runnable ? "" : " (not deployed yet)"}
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
            </div>

            <div>
              <span className="text-white/50 text-sm font-semibold block mb-2">
                Prompt
              </span>
              <textarea
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  resetResult();
                }}
                disabled={isRunning}
                rows={5}
                placeholder="Dark Table hand #1044: hole cards hidden. Choose an action."
                className="bg-[#2A2A2A] rounded-xl px-4 py-3 w-full text-white text-sm outline-none resize-none placeholder:text-white/30 disabled:opacity-50"
              />
              <p className="text-white/30 text-xs mt-1.5">
                Encrypted to the enclave. Only its hash leaves the sealed
                machine.
              </p>
            </div>

            <div className="bg-[#252525] rounded-xl p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-white/40 text-xs">Challenge</span>
                <button
                  type="button"
                  onClick={() => {
                    setChallenge(randomHex());
                    resetResult();
                  }}
                  disabled={isRunning}
                  className="flex items-center gap-1 text-xs text-white/40 hover:text-white/70 transition-colors disabled:cursor-not-allowed"
                >
                  <RefreshCw className="h-3 w-3" /> New
                </button>
              </div>
              <p className="text-white font-mono text-sm mt-1 truncate">
                {hydrated ? truncateHash(challenge, 12, 12) : "…"}
              </p>
              <p className="text-white/30 text-xs mt-1">
                Per-turn value. Stops replay.
              </p>
            </div>
          </div>

          {/* Reply */}
          <div className="bg-[#1C1C1C] rounded-[20px] p-5 flex flex-col gap-4">
            <span className="text-white/50 text-sm font-medium">Reply</span>

            <div className="bg-[#2A2A2A] rounded-xl px-3.5 py-2.5 text-white font-medium text-sm truncate">
              {deployment ? deployment.name : "No sealed machine"}
            </div>

            <div>
              <span className="text-white/50 text-sm font-semibold block mb-2">
                Output
              </span>
              <div className="bg-[#2A2A2A] rounded-xl px-4 py-3 min-h-[124px] text-sm">
                {isRunning ? (
                  <span className="text-white/40 animate-pulse">
                    Running in the enclave…
                  </span>
                ) : reply ? (
                  <span className="text-white">{reply}</span>
                ) : (
                  <span className="text-white/30">
                    The reply appears here.
                  </span>
                )}
              </div>
            </div>

            <div className="bg-[#252525] rounded-xl p-3.5">
              <div className="text-white font-bold text-xl">
                {receipt ? (receipt.latencyMs / 1000).toFixed(2) : "0.00"}{" "}
                <span className="text-white/40 text-xs font-normal">
                  seconds
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-white/40 text-xs">Latency</span>
                <span className="text-white/40 text-xs">
                  {receipt ? `Receipt ${receipt.id}` : "No receipt yet"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden md:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <div className="bg-[#229EDF] text-white p-3 rounded-full shadow-xl">
            <Lock className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="mt-5">
        {receipt?.status === "verified" ? (
          <button
            disabled
            className={`${baseButton} bg-[#229EDF] text-white shadow-lg shadow-[#229EDF]/20`}
          >
            Verified on Midnight!
          </button>
        ) : receipt ? (
          <button
            onClick={() => void handleSubmit()}
            disabled={isSubmitting}
            className={`${baseButton} bg-[#229EDF] hover:bg-[#1a8bc7] text-white shadow-lg shadow-[#229EDF]/20`}
          >
            {isSubmitting ? "Proving…" : "Submit Receipt to Midnight"}
          </button>
        ) : !prompt.trim() ? (
          <button
            disabled
            className={`${baseButton} bg-[#229EDF]/40 text-white/60`}
          >
            Enter a Prompt
          </button>
        ) : (
          <button
            onClick={() => void handleRun()}
            disabled={!canRun}
            className={`${baseButton} bg-[#229EDF] hover:bg-[#1a8bc7] text-white shadow-lg shadow-[#229EDF]/20`}
          >
            {isRunning ? "Running…" : "Run Sealed Inference"}
          </button>
        )}
      </div>

      {receipt && (
        <div className="mt-5 rounded-[20px] bg-[#1C1C1C] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white/40">
              Receipt
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copy("receipt", receiptJson)}
                className="flex items-center gap-1.5 rounded-lg bg-[#2A2A2A] hover:bg-[#333] px-3 py-1.5 text-white/70 hover:text-white text-xs font-semibold transition-colors"
              >
                {copiedKey === "receipt" ? (
                  <Check className="h-3.5 w-3.5 text-[#39bfb7]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copy JSON
              </button>
              <Link
                href={`/verify?receipt=${receipt.id}`}
                className="rounded-lg bg-[#229EDF] hover:bg-[#1a8bc7] px-3 py-1.5 text-white text-xs font-semibold transition-colors"
              >
                Verify
              </Link>
            </div>
          </div>
          <pre className="vault-scroll max-h-72 overflow-auto rounded-xl bg-[#2A2A2A] p-4 text-xs text-white/80 font-mono">
            {receiptJson}
          </pre>
          {receipt.txId && (
            <p className="mt-3 text-xs text-white/40 font-mono truncate">
              Midnight tx {receipt.txId}
            </p>
          )}
        </div>
      )}
    </PageContainer>
  );
}
