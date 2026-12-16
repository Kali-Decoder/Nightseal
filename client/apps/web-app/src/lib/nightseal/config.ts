import type { MidnightNetwork } from "./types";

/**
 * Public, non-secret client configuration.
 *
 * Everything here has a safe default so the app runs with no `.env.local`.
 * Every `process.env.NEXT_PUBLIC_*` access is a static literal so Next.js can
 * inline it at build time.
 */

const NETWORKS: readonly MidnightNetwork[] = ["preview", "preprod", "mainnet"];

function parseNetwork(value: string | undefined): MidnightNetwork {
  return NETWORKS.includes(value as MidnightNetwork)
    ? (value as MidnightNetwork)
    : "preview";
}

export const nightsealConfig = {
  network: parseNetwork(process.env.NEXT_PUBLIC_MIDNIGHT_NETWORK),
  inferenceUrl:
    process.env.NEXT_PUBLIC_NIGHTSEAL_INFERENCE_URL ?? "Not configured",
  registryAddress:
    process.env.NEXT_PUBLIC_NIGHTSEAL_REGISTRY_ADDRESS ?? "Not deployed",
  verifierAddress:
    process.env.NEXT_PUBLIC_NIGHTSEAL_VERIFIER_ADDRESS ?? "Not deployed",
  /** While true, the UI runs on mock data and a mock signer. */
  demoMode: process.env.NEXT_PUBLIC_NIGHTSEAL_DEMO_MODE !== "false",
} as const;

export const NETWORK_BADGE: Record<
  MidnightNetwork,
  { label: string; dot: string; text: string; border: string }
> = {
  preview: {
    label: "Preview",
    dot: "bg-yellow-400",
    text: "text-yellow-300",
    border: "border-yellow-400/30",
  },
  preprod: {
    label: "Preprod",
    dot: "bg-blue-400",
    text: "text-blue-300",
    border: "border-blue-400/30",
  },
  mainnet: {
    label: "Mainnet",
    dot: "bg-green-400",
    text: "text-green-300",
    border: "border-green-400/30",
  },
};

/** Midnight component versions Nightseal is pinned to (Ledger 9.1). */
export const VERSION_PINS: { label: string; value: string }[] = [
  { label: "Compact", value: "0.36.1 (language 0.28.0, runtime 0.21.0)" },
  { label: "Midnight.js", value: "5.0.2" },
  { label: "Wallet SDK", value: "2.0.1" },
  { label: "ledger-v9", value: "1.0.2" },
  { label: "Indexer", value: "4.4.101" },
  { label: "Proof server", value: "9.0.2" },
  { label: "DApp Connector API", value: "4.1.0" },
];
