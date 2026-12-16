import type { Metadata } from "next";
import Settings from "@/features/settings/components/Settings";

export const metadata: Metadata = {
  title: "Settings | Nightseal",
  description: "Network, endpoint and version configuration.",
};

export default function Page() {
  return <Settings />;
}
