"use client";

import { useMemo, useState } from "react";
import { BannerPage } from "@/components/ui/BannerPage";
import { PageContainer } from "@/components/ui/PageContainer";
import { PillTabs } from "@/components/ui/PillTabs";
import { useReceiptStore } from "@/stores/receiptStore";
import { useHydrated } from "@/hooks/useHydrated";
import type { ReceiptStatus } from "@/lib/nightseal/types";
import { ReceiptsTable } from "./ReceiptsTable";

type Filter = "all" | ReceiptStatus;

const TABS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "verified", label: "Verified" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
];

export default function Receipts() {
  const hydrated = useHydrated();
  const receipts = useReceiptStore((s) => s.receipts);
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(
    () =>
      filter === "all" ? receipts : receipts.filter((r) => r.status === filter),
    [receipts, filter]
  );

  return (
    <PageContainer maxWidth="6xl">
      <BannerPage
        title="Receipts"
        subtitle="Every sealed inference comes with a signed receipt. Track which ones the verifier contract has accepted."
        badge="Proof-of-Inference"
        imageSrc="/banners/lend.svg"
        imageAlt="Receipts illustration"
        className="mb-8"
      />

      <PillTabs
        tabs={TABS}
        active={filter}
        onChange={setFilter}
        className="mb-6"
      />

      <ReceiptsTable
        receipts={visible}
        isLoading={!hydrated}
        emptyMessage={
          filter === "all"
            ? undefined
            : `No ${filter} receipts.`
        }
      />
    </PageContainer>
  );
}
