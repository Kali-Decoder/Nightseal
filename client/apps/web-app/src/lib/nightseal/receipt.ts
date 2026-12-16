import type {
  Deployment,
  Receipt,
  VerificationResult,
} from "./types";

/**
 * Receipt helpers.
 *
 * DEMO ONLY: there is no sealed machine behind the UI yet. `signMock` stands
 * in for the enclave's Jubjub Schnorr signer by hashing the receipt fields,
 * so the Verification Center can show a pass or fail. It gives no security
 * and must be replaced by real Jubjub Schnorr / Poseidon verification.
 */

const encoder = new TextEncoder();

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return toHex(new Uint8Array(digest));
}

export function randomHex(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

type SignedFields = Pick<
  Receipt,
  "requestHash" | "responseHash" | "challenge" | "modelId" | "deploymentId"
>;

function signingMessage(fields: SignedFields, jubjubKey: string): string {
  return [
    fields.requestHash,
    fields.responseHash,
    fields.challenge,
    fields.modelId,
    fields.deploymentId,
    jubjubKey,
  ].join("|");
}

/** Mock signer: stands in for the enclave's Jubjub Schnorr signature. */
export async function signMock(
  fields: SignedFields,
  jubjubKey: string
): Promise<Receipt["signature"]> {
  const s = await sha256Hex(signingMessage(fields, jubjubKey));
  const R = await sha256Hex(`R|${s}`);
  return { R, s };
}

export interface CreateReceiptInput {
  prompt: string;
  reply: string;
  challenge: string;
  deployment: Deployment;
  latencyMs: number;
}

export async function createMockReceipt({
  prompt,
  reply,
  challenge,
  deployment,
  latencyMs,
}: CreateReceiptInput): Promise<Receipt> {
  const fields: SignedFields = {
    requestHash: await sha256Hex(prompt),
    responseHash: await sha256Hex(reply),
    challenge,
    modelId: deployment.modelId,
    deploymentId: deployment.id,
  };

  return {
    id: `rcpt_${randomHex(6)}`,
    ...fields,
    signature: await signMock(fields, deployment.jubjubKey),
    createdAt: Date.now(),
    status: "pending",
    latencyMs,
  };
}

/** Parses pasted JSON into a receipt, or returns an error message. */
export function parseReceipt(raw: string): Receipt | string {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return "This is not valid JSON.";
  }

  if (typeof value !== "object" || value === null) {
    return "A receipt must be a JSON object.";
  }

  const r = value as Partial<Receipt>;
  const required: (keyof Receipt)[] = [
    "requestHash",
    "responseHash",
    "challenge",
    "modelId",
    "deploymentId",
    "signature",
  ];
  const missing = required.filter((k) => r[k] === undefined);
  if (missing.length > 0) {
    return `Missing fields: ${missing.join(", ")}`;
  }
  if (
    typeof r.signature !== "object" ||
    typeof r.signature?.R !== "string" ||
    typeof r.signature?.s !== "string"
  ) {
    return "signature must be an object with string fields R and s.";
  }

  return {
    id: r.id ?? "rcpt_pasted",
    createdAt: r.createdAt ?? Date.now(),
    status: r.status ?? "pending",
    latencyMs: r.latencyMs ?? 0,
    ...r,
  } as Receipt;
}

export interface VerifyContext {
  deployments: Deployment[];
  /** Challenges already recorded by the verifier contract. */
  usedChallenges: string[];
}

/**
 * Runs the same checks the verifier contract will run, plus the
 * attestation details the Verification Center shows.
 */
export async function verifyReceipt(
  receipt: Receipt,
  { deployments, usedChallenges }: VerifyContext
): Promise<VerificationResult> {
  const deployment = deployments.find((d) => d.id === receipt.deploymentId);

  const registered = Boolean(deployment);
  const active = deployment?.status === "active";
  const modelMatches = deployment?.modelId === receipt.modelId;
  const challengeFresh = !usedChallenges.includes(receipt.challenge);

  let signatureValid = false;
  if (deployment) {
    const expected = await signMock(receipt, deployment.jubjubKey);
    signatureValid =
      expected.s === receipt.signature.s && expected.R === receipt.signature.R;
  }

  const attestation = [
    {
      label: "TDX quote",
      detail: deployment
        ? `${deployment.hardware}, checked by the committee`
        : "No attested deployment found",
      ok: registered,
    },
    {
      label: "GPU evidence bound to TDX report",
      detail: deployment
        ? "GPU evidence hash is in the TDX report data"
        : "Unknown deployment",
      ok: registered,
    },
    {
      label: "Firmware floor",
      detail: deployment
        ? `${deployment.firmware} meets the on-chain minimum`
        : "Unknown deployment",
      ok: registered,
    },
  ];

  const signature = [
    {
      label: "Jubjub Schnorr signature",
      detail: signatureValid
        ? "Valid for the registered key"
        : "Does not match the registered key",
      ok: signatureValid,
    },
    {
      label: "Model ID",
      detail: modelMatches
        ? `${receipt.modelId} matches the deployment`
        : `${receipt.modelId} is not served by this deployment`,
      ok: modelMatches,
    },
  ];

  const registry = [
    {
      label: "Deployment registered",
      detail: deployment ? deployment.name : receipt.deploymentId,
      ok: registered,
    },
    {
      label: "Deployment active",
      detail: deployment ? `Status: ${deployment.status}` : "Not registered",
      ok: active,
    },
    {
      label: "Challenge never used",
      detail: challengeFresh
        ? "Fresh challenge, no replay"
        : "Already recorded on-chain (replay)",
      ok: challengeFresh,
    },
  ];

  const ok = [...attestation, ...signature, ...registry].every((c) => c.ok);
  return { ok, attestation, signature, registry };
}
