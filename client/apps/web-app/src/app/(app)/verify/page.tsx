import type { Metadata } from "next";
import { Suspense } from "react";
import VerificationCenter from "@/features/verify/components/VerificationCenter";

export const metadata: Metadata = {
  title: "Verification Center | Nightseal",
  description: "Check a Nightseal receipt: attestation, signature and registry status.",
};

export default function Page() {
  return (
    <Suspense>
      <VerificationCenter />
    </Suspense>
  );
}
