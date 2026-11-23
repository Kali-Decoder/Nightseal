# Nightseal

**Proof-of-Inference for Midnight. Private AI decisions that Compact contracts can verify.**

> Private AI, provable on Midnight.

Nightseal runs an AI model inside sealed hardware (a TEE), so nobody can see the
prompts or tamper with the model, not even the operator. Every answer comes with a
signed receipt. A Midnight smart contract written in Compact checks that receipt
inside its own zero-knowledge proof before it acts: before a poker pot settles, a
vault moves, or a credit score is accepted.

> **Status: early prototype.** A small model runs on a Google Cloud TDX VM, and a
> receipt has been verified on the Midnight Preview network. Nothing here is
> production-ready yet. See [Roadmap](#roadmap).

---

## Why

Agents on Midnight will bid, play hands, score loans and vote on hidden data. Today
a contract that depends on an AI decision has two bad options:

1. **Take the output on faith.** The agent can lie about what it did.
2. **Make the operator reveal the inputs.** That breaks the privacy Midnight exists
   to provide.

Nightseal makes three promises together:

| Promise | What it means |
|---|---|
| **Private** | Prompts, hidden state and strategy stay hidden from the operator |
| **Checkable in Compact** | The contract verifies, inside its own proof, which model decided |
| **Fast** | A decision comes back in seconds, fast enough for game turns |

**Core idea:** TEEs run the model, ZK checks the receipt.

---

## How it works

```
                ③ dApp submits receipt (operator pays DUST)
   ┌──────────────────────────────────────────────────────────────┐
   │                                                              ▼
┌──────────┐ ① request+challenge ┌─────────────────────────┐   ┌──────────────────────┐
│ Player / │ ──────────────────► │ Sealed machine (GCP)    │   │ Midnight network     │
│ dApp /   │                     │ dstack VM, TDX + H100   │   │ Registry contract    │
│ AI agent │ ◄────────────────── │ proxy + vLLM            │   │ ④ Verifier contract  │
│ + SDK    │ ② reply + receipt   │ KMS keys, 3x signer     │   │ Your dApp contract   │
└──────────┘                     │ GPU evidence in TDX rpt │   └──────────────────────┘
                                 └────────────┬────────────┘              ▲
┌─────────────────────┐                       ▼ attestation               │ registers keys
│ Verification Center │          ┌─────────────────────────┐              │
│ (public web)        │          │ Registration committee  │ ─────────────┘
└─────────────────────┘          └─────────────────────────┘
```

### Request flow

1. **Request.** A player, dApp or AI agent sends a request plus a per-turn
   **challenge** to the sealed machine. Prompts are end-to-end encrypted to the
   enclave.
2. **Inference.** Inside the sealed machine (a dstack VM on Intel TDX with an
   NVIDIA H100 confidential GPU, on Google Cloud), an inference proxy serves an
   open model with vLLM. Signing keys come from dstack KMS and are released only to
   the attested image.
3. **Receipt.** The machine signs every receipt three ways: **secp256k1**,
   **Ed25519** and **Jubjub Schnorr over Poseidon**. The Jubjub signature is the new
   part: it uses Midnight's native curve and hash, so Compact can check it cheaply.
4. **Submit.** The client gets the reply and the receipt, and the dApp submits the
   receipt to Midnight. The operator sponsors DUST, so players need no NIGHT.
5. **Verify.** The verifier contract checks that:
   1. the app is registered and active,
   2. the challenge has never been used,
   3. the Jubjub Schnorr signature is valid,

   then records the challenge, and the dApp acts.

### The receipt

| Field | Purpose |
|---|---|
| `requestHash` | Hash of the prompt (the prompt never leaves the enclave) |
| `responseHash` | Hash of the reply |
| `challenge` | Per-turn value; stops replay |
| `modelId` | Which model decided |
| `signature (R, s)` | Jubjub Schnorr signature |

### Registration

Once per deployment, a **registration committee** checks the TDX quote and GPU
evidence, then registers the image hash, setup hash and Jubjub public key on the
registry contract. The host allowlist and minimum firmware level also live
on-chain. Key rotation and revocation are part of the design.

### Verification Center

A public web app where anyone can check a receipt: hardware attestation,
signature, and registry status.

---

## Why TEEs

Only TEEs are both private from the operator and fast at LLM scale.

| Technique | Private from operator | Speed at LLM scale | Verdict |
|---|---|---|---|
| TEE (Intel TDX + NVIDIA H100/H200) | Yes | 0–9% overhead; 70B models | Runs the model |
| ZK proof of inference | No, prover sees everything | GPT-2: 67–174 tokens/min | Too slow |
| FHE | Yes | ~11 s per GPT-2 token on GPU | Too slow |
| MPC | Only if servers don't collude | 44 s to ~5 min per token | Too slow |
| Optimistic re-execution | No, re-run in the clear | Native + challenge window | Breaks privacy |

TEEs make AI private and fast. ZK makes it accountable to Midnight contracts
without making it public.

### Why a Jubjub signature

Existing confidential-inference services sign receipts with secp256k1 or Ed25519.
Compact can now verify secp256k1 natively (Ledger 9), but at a higher circuit cost,
and Ed25519 has no native Compact verifier yet. Jubjub Schnorr over Poseidon uses
Midnight's native curve and hash, so verification needs no foreign-field maths.

The claim is **cheaper to check, not "only possible"**. Measured numbers will come
from the Month 1 benchmark (secp256k1 vs Jubjub on Preprod). Until then, no ratio
is claimed.

---

## Security model

TEEs are not magic. This is what we defend against and what we don't.

| Threat | Mitigation |
|---|---|
| Physical attacks that forge Intel attestation (e.g. TEE.fail, Oct 2025) | Google Cloud TDX only, provenance check, host allowlist on-chain |
| GPU attestation not bound to the CPU (can be relayed) | GPU evidence hash bound into the TDX report; single-GPU mode |
| Intel firmware CVEs | Minimum firmware level on-chain; key rotation and revocation |

**What a receipt proves:** a specific model, in a specific attested image, produced
a specific response to a specific request.

**What a receipt does NOT prove:** model quality, honest sampling, or that the
prompt itself was not manipulated before it was sent. dApps should commit inputs
on-chain and derive challenges from chain state.

**Trust root:** the contract trusts keys that the registration committee
registered. TDX and GPU attestation are checked off-chain by the committee. The
path to reduce this trust is to verify TDX quotes (ECDSA P-256) on-chain once
Compact supports P-256.

---

## Use cases

| Use case | What Nightseal gives you |
|---|---|
| AI games | Hidden cards and strategy; pots settle on the AI's move |
| DeFi agents | Private strategy; vaults check the agent kept its mandate |
| Credit and KYC | Prove "score above X by model M" without revealing data |
| DAO delegates | Private deliberation; holders verify model and rules |
| Private auctions | Sealed bids; provable AI scoring |
| Regulated AI | Per-decision logs for the EU AI Act and DORA |

The first live integration will be **Dark Table**, an AI poker game.

---

## Components

| Component | Description | Status |
|---|---|---|
| Sealed inference node | dstack VM (TDX + H100), inference proxy, vLLM | Prototype (TDX, small model) |
| Jubjub signer | Receipt signer bound into the hardware attestation | Prototype |
| Registry contract | Compact contract: registered apps, keys, host allowlist, firmware floor | Planned (M2) |
| Verifier contract | Compact contract: checks receipts, records challenges | Prototype on Preview |
| TypeScript SDK | Request inference, get receipts, submit to Midnight | Planned (M2) |
| DUST sponsor | Operator-paid fees so users need no NIGHT | Planned (M2) |
| Verification Center | Public web app to check any receipt | Planned (M3) |
| MidSkills skill | "Call private AI from your Compact dApp" | Planned (M3) |
| Dark Table integration | Reference app | Planned (M4) |

### Stack

- **Reuse:** dstack sealed VMs, KMS and Google Cloud TDX; NEAR AI inference proxy
  and verifier; vLLM; Compact's built-in Jubjub Schnorr verification; Midnight
  DUST sponsorship.
- **Midnight versions (Ledger 9.1):** Compact 0.36.1 (language 0.28.0, runtime
  0.21.0), Midnight.js 5.0.2, Wallet SDK 2.0.1, ledger-v9 1.0.2, indexer 4.4.101,
  proof server 9.0.2, DApp Connector API 4.1.0.
- **Networks:** Preview for the prototype, Preprod for the benchmark and
  verification, mainnet only after measured costs exist.

### Performance (estimates, to be replaced with Preprod measurements)

| Metric | Estimate |
|---|---|
| Inference | Seconds |
| Proving time (server CPU) | 5–25 s |
| Transaction size | 11–13 KB |
| Fee per receipt | 0.7–1.5 DUST |

Good for game turns. Not for high-frequency trading.

---

## Roadmap

| Phase | Dates | Focus | Done when |
|---|---|---|---|
| Week 0 | 24 Nov – 6 Dec 2026 | Setup: cloud, GPU quota, model choice, version pins | Ready to build |
| M1 | 7 Dec 2026 – 3 Jan 2027 | Confidential GPU + signature benchmark | Benchmark published |
| M2 | 4 – 31 Jan 2027 | Registry + verifier contracts, SDK v1, DUST sponsor | Live on mainnet (or Preprod if no committee) |
| M3 | 1 – 28 Feb 2027 | Verification Center, MidSkills skill, docs, two tutorials | Verification Center public |
| M4 | 1 – 28 Mar 2027 | Dark Table public beta, security review | Beta + close-out report |

We will track: receipts verified on-chain, external SDK users, p50 latency, and
uptime.

---

## How Nightseal compares

| Product | How outputs are proven | Checkable on-chain | On Midnight |
|---|---|---|---|
| NEAR AI Cloud | TEE; secp256k1 + Ed25519 | No | No |
| Phala Confidential AI | TEE; Ed25519 | No | No |
| 0G Sealed Inference | TEE; secp256k1, EVM registry | No | No |
| Solana Confidential Compute | TEE attestation checked by a Solana program (devnet beta) | Yes | No |
| OODA AI | ZK-verified inference; desktop app on a decentralized GPU network | Yes | Yes |
| **Nightseal** | **TEE + Jubjub Schnorr / Poseidon receipt, verified in Compact** | **Yes** | **Yes** |

OODA AI does ZK-verified inference as a desktop platform. Nightseal is developer
infrastructure: TEE receipts that any Compact dApp can check.

---

## Team

Built by the team behind [MidSkills](https://midskills.sevryn.xyz), 36 skills that
teach AI coding agents to build Midnight apps in Compact, and Dark Table, an AI
poker game with TEE-signed agent moves.

| Person | Role |
|---|---|
| Nikku Choubisa (Nikku.Dev) | Founder; infra, Compact, backend |
| Sneha Gupta | Co-Founder; frontend, design, SDK and docs |

Nightseal is a MidSkills project. The SDK and the Nightseal skill will ship
through MidSkills, so builders get verifiable AI the same way they learn Compact.

---

## License

Open source from day one, under MIT or Apache-2.0 (final choice to be added as a
`LICENSE` file).
