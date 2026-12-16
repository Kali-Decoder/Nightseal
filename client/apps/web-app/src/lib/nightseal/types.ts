/**
 * Core Nightseal domain types.
 *
 * A receipt is what the sealed machine (TEE) returns alongside every model
 * reply. A Midnight verifier contract checks it before a dApp acts.
 */

export type MidnightNetwork = "preview" | "preprod" | "mainnet";

export type DeploymentStatus = "active" | "pending" | "revoked";

export type ReceiptStatus = "verified" | "pending" | "failed";

export interface JubjubSignature {
  /** Commitment point R (hex). */
  R: string;
  /** Scalar s (hex). */
  s: string;
}

export interface Receipt {
  id: string;
  /** Hash of the prompt. The prompt itself never leaves the enclave. */
  requestHash: string;
  /** Hash of the model reply. */
  responseHash: string;
  /** Per-turn value that stops replay. */
  challenge: string;
  /** Which model decided. */
  modelId: string;
  /** Registered deployment (sealed machine) that signed this receipt. */
  deploymentId: string;
  signature: JubjubSignature;
  createdAt: number;
  status: ReceiptStatus;
  /** Inference latency in milliseconds. */
  latencyMs: number;
  /** Midnight transaction id once the receipt is submitted on-chain. */
  txId?: string;
}

export interface Model {
  id: string;
  name: string;
  family: string;
  parameters: string;
  contextWindow: string;
  /** Where the weights come from. */
  weightSource: string;
  status: "live" | "testing" | "planned";
  p50LatencyMs: number | null;
  receipts: number;
  variant?: "light" | "dark";
}

export interface Deployment {
  id: string;
  name: string;
  host: string;
  /** Hash of the attested VM image. */
  imageHash: string;
  /** Hash of the setup (model + config). */
  setupHash: string;
  /** Registered Jubjub public key. */
  jubjubKey: string;
  modelId: string;
  hardware: string;
  firmware: string;
  network: MidnightNetwork;
  status: DeploymentStatus;
  registeredAt: number;
}

export interface CheckResult {
  label: string;
  detail: string;
  ok: boolean;
}

export interface VerificationResult {
  ok: boolean;
  attestation: CheckResult[];
  signature: CheckResult[];
  registry: CheckResult[];
}
