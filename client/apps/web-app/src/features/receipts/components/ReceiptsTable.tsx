"use client";

import React from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Hash,
  Cpu,
  Timer,
  CheckCircle2,
  Clock,
  Zap,
} from "lucide-react";
import { ColHeader } from "@/components/ui/ColHeader";
import { StatusBadge, RECEIPT_TONE } from "@/components/ui/StatusBadge";
import { findModel } from "@/lib/nightseal/mockData";
import { truncateHash } from "@/lib/utils";
import type { Receipt } from "@/lib/nightseal/types";

interface ReceiptsTableProps {
  receipts: Receipt[];
  isLoading?: boolean;
  emptyMessage?: string;
}

export function ReceiptsTable({
  receipts,
  isLoading = false,
  emptyMessage = "No receipts yet. Run a request in the Playground.",
}: ReceiptsTableProps) {
  const isEmpty = !isLoading && receipts.length === 0;

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-white/5 bg-[#1C1C1C]">
      <div className="hidden md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <ColHeader icon={Hash} label="Receipt" />
              <ColHeader
                icon={Cpu}
                tooltip="The model that produced the reply"
                label="Model"
                centered
              />
              <ColHeader
                icon={Timer}
                tooltip="Time from request to signed receipt"
                label="Latency"
                centered
              />
              <ColHeader
                icon={CheckCircle2}
                tooltip="Whether the verifier contract accepted the receipt"
                label="Status"
                centered
              />
              <ColHeader icon={Clock} label="Issued" centered />
              <ColHeader icon={Zap} label="Actions" centered />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={6} message="Loading receipts…" />
            ) : isEmpty ? (
              <EmptyRow colSpan={6} message={emptyMessage} />
            ) : (
              receipts.map((receipt) => (
                <tr
                  key={receipt.id}
                  className="border-b border-white/5 hover:bg-white/2 transition-colors"
                >
                  <td className="px-4 py-4 align-middle">
                    <ReceiptCell receipt={receipt} />
                  </td>
                  <td className="px-4 py-4 align-middle text-center text-white text-sm">
                    {findModel(receipt.modelId)?.name ?? receipt.modelId}
                  </td>
                  <td className="px-4 py-4 align-middle text-center text-white text-sm">
                    {(receipt.latencyMs / 1000).toFixed(2)} s
                  </td>
                  <td className="px-4 py-4 align-middle text-center">
                    <StatusBadge
                      label={receipt.status}
                      tone={RECEIPT_TONE[receipt.status]}
                    />
                  </td>
                  <td className="px-4 py-4 align-middle text-center text-white/60 text-sm">
                    {formatDistanceToNow(receipt.createdAt, {
                      addSuffix: true,
                    })}
                  </td>
                  <td className="px-4 py-4 align-middle text-center">
                    <Link
                      href={`/verify?receipt=${receipt.id}`}
                      className="rounded-lg bg-[#229EDF] hover:bg-[#1a8bc7] px-4 py-1.5 text-white text-xs font-semibold transition-colors"
                    >
                      Verify
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="md:hidden">
        {isLoading ? (
          <MobileEmptyState message="Loading receipts…" />
        ) : isEmpty ? (
          <MobileEmptyState message={emptyMessage} />
        ) : (
          <ul className="divide-y divide-white/5">
            {receipts.map((receipt) => (
              <li key={receipt.id} className="px-4 py-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <ReceiptCell receipt={receipt} />
                  <StatusBadge
                    label={receipt.status}
                    tone={RECEIPT_TONE[receipt.status]}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <StatCell
                    label="Model"
                    value={findModel(receipt.modelId)?.name ?? receipt.modelId}
                    icon={Cpu}
                  />
                  <StatCell
                    label="Latency"
                    value={`${(receipt.latencyMs / 1000).toFixed(2)} s`}
                    icon={Timer}
                  />
                </div>
                <Link
                  href={`/verify?receipt=${receipt.id}`}
                  className="block w-full rounded-lg bg-[#229EDF] hover:bg-[#1a8bc7] px-4 py-2 text-center text-white text-sm font-semibold transition-colors"
                >
                  Verify
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ReceiptCell({ receipt }: { receipt: Receipt }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2A2A2A] text-[#229EDF]">
        <Hash className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-white text-sm font-semibold font-mono truncate">
          {receipt.id}
        </p>
        <p className="text-white/40 text-xs font-mono truncate">
          challenge {truncateHash(receipt.challenge)}
        </p>
      </div>
    </div>
  );
}

function EmptyRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-4 py-12 text-center text-sm text-white/40"
      >
        {message}
      </td>
    </tr>
  );
}

function MobileEmptyState({ message }: { message: string }) {
  return (
    <p className="px-4 py-12 text-center text-sm text-white/40">{message}</p>
  );
}

function StatCell({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-[#242424] px-2 py-2.5">
      <div className="flex items-center gap-1 text-white/40">
        <Icon className="h-3 w-3" />
        <span className="text-[10px] font-semibold uppercase tracking-wide">
          {label}
        </span>
      </div>
      <span className="text-white text-sm font-medium text-center">
        {value}
      </span>
    </div>
  );
}
