import type { Metadata } from "next";
import Registry from "@/features/registry/components/Registry";

export const metadata: Metadata = {
  title: "Registry | Nightseal",
  description: "Sealed machines registered on Midnight.",
};

export default function Page() {
  return <Registry />;
}
