import type { Metadata } from "next";
import Playground from "@/features/playground/components/Playground";

export const metadata: Metadata = {
  title: "Playground | Nightseal",
  description: "Send a prompt to a sealed model and get a signed receipt.",
};

export default function Page() {
  return <Playground />;
}
