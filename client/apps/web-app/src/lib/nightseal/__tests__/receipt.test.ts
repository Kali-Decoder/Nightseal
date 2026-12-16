import { describe, expect, it } from "vitest";
import {
  createMockReceipt,
  parseReceipt,
  randomHex,
  sha256Hex,
  verifyReceipt,
} from "../receipt";
import { DEPLOYMENTS } from "../mockData";

const active = DEPLOYMENTS.find((d) => d.status === "active")!;
const revoked = DEPLOYMENTS.find((d) => d.status === "revoked")!;

async function makeReceipt(deployment = active) {
  return createMockReceipt({
    prompt: "Choose an action.",
    reply: "RAISE 120",
    challenge: randomHex(),
    deployment,
    latencyMs: 800,
  });
}

describe("receipt", () => {
  it("hashes the prompt and reply instead of storing them", async () => {
    const r = await makeReceipt();
    expect(r.requestHash).toBe(await sha256Hex("Choose an action."));
    expect(r.responseHash).toBe(await sha256Hex("RAISE 120"));
    expect(JSON.stringify(r)).not.toContain("RAISE 120");
  });

  it("passes every check for a fresh receipt from an active deployment", async () => {
    const r = await makeReceipt();
    const result = await verifyReceipt(r, {
      deployments: DEPLOYMENTS,
      usedChallenges: [],
    });
    expect(result.ok).toBe(true);
  });

  it("fails when the response hash is tampered with", async () => {
    const r = await makeReceipt();
    const result = await verifyReceipt(
      { ...r, responseHash: await sha256Hex("FOLD") },
      { deployments: DEPLOYMENTS, usedChallenges: [] }
    );
    expect(result.ok).toBe(false);
    expect(result.signature[0].ok).toBe(false);
  });

  it("fails on a replayed challenge", async () => {
    const r = await makeReceipt();
    const result = await verifyReceipt(r, {
      deployments: DEPLOYMENTS,
      usedChallenges: [r.challenge],
    });
    expect(result.ok).toBe(false);
    expect(result.registry.find((c) => c.label.includes("Challenge"))?.ok).toBe(
      false
    );
  });

  it("fails for a revoked deployment", async () => {
    const r = await makeReceipt(revoked);
    const result = await verifyReceipt(r, {
      deployments: DEPLOYMENTS,
      usedChallenges: [],
    });
    expect(result.ok).toBe(false);
  });

  it("parses pasted JSON and reports missing fields", async () => {
    const r = await makeReceipt();
    const parsed = parseReceipt(JSON.stringify(r));
    expect(typeof parsed).toBe("object");
    expect(parseReceipt("{}")).toMatch(/Missing fields/);
    expect(parseReceipt("not json")).toBe("This is not valid JSON.");
  });
});
