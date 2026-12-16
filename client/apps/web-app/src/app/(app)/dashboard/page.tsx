import type { Metadata } from "next";
import Dashboard from "@/features/dashboard/components/Dashboard";

export const metadata: Metadata = {
  title: "Dashboard | Nightseal",
  description: "Overview of receipts, models and sealed machines.",
};

export default function Page() {
  return <Dashboard />;
}
