import type { Deployment, Model } from "./types";

/**
 * Mock catalogue and registry used while the sealed machine and the Compact
 * registry contract are being built. Replace with live data from the
 * inference proxy and the registry contract.
 *
 * Model choices are placeholders until the M1 model decision (D1) is made.
 */

export const MODELS: Model[] = [
  {
    id: "qwen2.5-1.5b-instruct",
    name: "Qwen2.5 1.5B Instruct",
    family: "Qwen",
    parameters: "1.5B",
    contextWindow: "32K",
    weightSource: "Hugging Face",
    status: "testing",
    p50LatencyMs: 820,
    receipts: 0,
    variant: "light",
  },
  {
    id: "llama-3.1-8b-instruct",
    name: "Llama 3.1 8B Instruct",
    family: "Llama",
    parameters: "8B",
    contextWindow: "128K",
    weightSource: "Hugging Face",
    status: "planned",
    p50LatencyMs: null,
    receipts: 0,
    variant: "dark",
  },
  {
    id: "llama-3.3-70b-instruct",
    name: "Llama 3.3 70B Instruct",
    family: "Llama",
    parameters: "70B",
    contextWindow: "128K",
    weightSource: "Hugging Face",
    status: "planned",
    p50LatencyMs: null,
    receipts: 0,
    variant: "dark",
  },
];

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 23);

export const DEPLOYMENTS: Deployment[] = [
  {
    id: "ns-preview-01",
    name: "Preview TDX VM",
    host: "gcp-us-central1-c3-tdx",
    imageHash:
      "9f2c4be17a0d3e5f86b1c2d4e7a9b0c3d5e6f708192a3b4c5d6e7f8091a2b3c4",
    setupHash:
      "4a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f9",
    jubjubKey:
      "0x2b7e151628aed2a6abf7158809cf4f3c762e7160f38b4da56a784d9045190cfe",
    modelId: "qwen2.5-1.5b-instruct",
    hardware: "Intel TDX (Google Cloud C3)",
    firmware: "TDX module 1.5.08",
    network: "preview",
    status: "active",
    registeredAt: NOW - 4 * DAY,
  },
  {
    id: "ns-h100-01",
    name: "Confidential H100",
    host: "gcp-us-central1-a3-cgpu",
    imageHash:
      "c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2",
    setupHash:
      "e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7",
    jubjubKey:
      "0x3c4fcf098815f7aba6d2ae2816157e2b0e4ae5d1c7f6a9b8e2d3c4b5a6978877",
    modelId: "llama-3.1-8b-instruct",
    hardware: "Intel TDX + NVIDIA H100 (confidential)",
    firmware: "TDX module 1.5.08, H100 VBIOS 96.00.9F",
    network: "preprod",
    status: "pending",
    registeredAt: NOW,
  },
  {
    id: "ns-preview-00",
    name: "Preview TDX VM (old key)",
    host: "gcp-us-central1-c3-tdx",
    imageHash:
      "1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809",
    setupHash:
      "5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e",
    jubjubKey:
      "0x1f0e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c4b5a69788796a5b4c3d2e1f0",
    modelId: "qwen2.5-1.5b-instruct",
    hardware: "Intel TDX (Google Cloud C3)",
    firmware: "TDX module 1.5.06",
    network: "preview",
    status: "revoked",
    registeredAt: NOW - 9 * DAY,
  },
];

/** Prompts used to seed the demo receipt history. */
export const SEED_PROMPTS: { prompt: string; reply: string }[] = [
  {
    prompt: "Dark Table hand #1042: hole cards hidden. Choose an action.",
    reply: "RAISE 120",
  },
  {
    prompt: "Score applicant #88 against policy v3. Return PASS or FAIL.",
    reply: "PASS",
  },
  {
    prompt: "Vault mandate check: does rebalance plan #12 stay within limits?",
    reply: "WITHIN_MANDATE",
  },
  {
    prompt: "Dark Table hand #1043: hole cards hidden. Choose an action.",
    reply: "FOLD",
  },
];

export const ACTIVE_DEPLOYMENT = DEPLOYMENTS[0];

export function findModel(id: string): Model | undefined {
  return MODELS.find((m) => m.id === id);
}

export function findDeployment(id: string): Deployment | undefined {
  return DEPLOYMENTS.find((d) => d.id === id);
}
