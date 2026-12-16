import type { Metadata } from "next";
import Models from "@/features/models/components/Models";

export const metadata: Metadata = {
  title: "Models | Nightseal",
  description: "Open models running in sealed hardware.",
};

export default function Page() {
  return <Models />;
}
