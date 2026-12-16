import type { Metadata } from "next";
import Receipts from "@/features/receipts/components/Receipts";

export const metadata: Metadata = {
  title: "Receipts | Nightseal",
  description: "Signed receipts from the sealed machine.",
};

export default function Page() {
  return <Receipts />;
}
