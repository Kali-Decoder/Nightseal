# Nightseal build workplan: Week 0 → M4 (24 Nov 2026 – 28 Mar 2027)

## Context

`Nightseal/README.md` is the architecture spec: a sealed TEE inference node that signs every reply with a receipt (Jubjub Schnorr over Poseidon, plus secp256k1 and Ed25519), and Midnight Compact contracts (registry + verifier) that check those receipts inside their own ZK proof. Around them sit an SDK, a DUST sponsor, a committee, a Verification Center, a MidSkills skill and the Dark Table game.

What exists today:
- **`client/`**: a complete Next 16 UI (8 routes) running entirely on mock data. Its `signMock` is a fake SHA-256 "signature", and it has no `@midnight-ntwrk` dependencies.
- **Nothing else.** No node, signer or contract exists on this machine, even though the README says "Prototype".

Your decisions:
- Build everything from scratch.
- Use **separate top-level folders**.
- Plan every milestone in detail.
- Go **local-first**, because there's no H100 quota yet.

What I checked:
- `@midnight-ntwrk/compact-runtime@0.21.0` already exports `jubjubSchnorrSign` and `jubjubSchnorrVerify`, with challenge = `transientHash(R, pk, msg)` reduced mod ℓ. Its nonce is **random**, so we wrap it with our own nonce policy.
- There's no root `.github/`. `client/.github/workflows/ci.yml` never runs.

Every Compact or SDK claim marked **[UNVERIFIED]** must be compiled **and** executed (`/midnight-verify:verify`, `compact-core:compact-dev`) before it goes into the spec.

---

## 1. Repo layout and shared types

```
Nightseal/
  .github/workflows/   client.yml contracts.yml sdk.yml signer.yml node.yml committee.yml e2e-nightly.yml
  spec/                receipt-v1.md, registry-v1.md, versions.json, models.md, vectors/receipt-v1.json
  contracts/           @nightseal/contracts: src/{registry,verifier}.compact, src/modules, src/bench, ts/, test/, infra/, scripts/
  sdk/packages/receipt @nightseal/receipt: types, canonical encoding, parse, off-chain verify (dep: compact-runtime)
  sdk/packages/sdk     @nightseal/sdk: NightsealClient (dep: receipt, contracts, midnight-js 5.0.2)
  signer/              @nightseal/signer: hedged-nonce Jubjub + secp256k1 + Ed25519; library + UDS service
  node/                proxy + vLLM + signer; compose.local.yml; dstack/app-compose.yml; bench/
  relayer/             DUST-sponsoring submitter (POST /v1/submit)
  committee/           ns-committee CLI: verify quote and GPU evidence, propose/approve/execute
  docs/                docs site, benchmarks, tutorials
  client/              existing web app (Turborepo)
```

- **Shared types:** `@nightseal/receipt` is the only definition of the receipt types. Each package builds to `dist/` (ESM + `.d.ts`). Packages consume each other through `file:` dependencies, for example `client/apps/web-app` → `file:../../../sdk/packages/receipt`. In CI, upstream packages are built before downstream ones. At the end of M2 the packages are published to npm and the `file:` links become version ranges.
- **Dependency order:** receipt → signer → node. Receipt + contracts → sdk → client and committee. `contracts/ts` never imports the sdk.
- **Versions:** `spec/versions.json` is the single source. `client/.../config.ts` `VERSION_PINS` is generated from it or checked against it in a test.
  - Compact 0.36.1 / lang 0.28.0, compiled with `compact compile +0.36.1` (0.31.0 is also installed, so the version must be pinned).
  - compact-runtime 0.21.0, compact-js 3.0.2.
  - `@midnightntwrk/midnight-js-*` 5.0.2, ledger-v9 1.0.2, dapp-connector-api 4.1.0.
  - wallet-sdk-facade 5.0.1. Fix the README's "Wallet SDK 2.0.1".
  - Note the two npm scopes: `@midnight-ntwrk` vs `@midnightntwrk`.

## 2. Receipt spec v1 (draft, frozen at the end of Week 0)

**Wire JSON:**
- `v: 1`
- `requestHash`, `responseHash`, `challenge`: 32-byte hex
- `modelId`, `deploymentId`: small integers issued by the registry
- `signature.jubjub {R:{x,y}, s}`, plus `signature.secp256k1` and `signature.ed25519`
- `createdAt` and `latencyMs` are unsigned metadata

**Signed message** is the Compact struct `ReceiptMsgV1`, 11 Fields. The TS `rtType` is taken from the compiled contract, so both sides encode it the same way.

| Field(s) | Encoding |
|---|---|
| `domain` | `"nightseal.receipt"` |
| `version` | `1` |
| `networkTag` | 0 undeployed / 1 preview / 2 preprod / 3 mainnet. Stops a receipt being replayed on another network |
| `reqHi`, `reqLo`, `respHi`, `respLo`, `chalHi`, `chalLo` | Each 32-byte hash split into two 128-bit halves, because SHA-256 can be larger than the field (lossless) |
| `modelId`, `deploymentId` | Small integers. The pk is looked up by deploymentId, so the receipt doesn't carry it |

**Rules:**
- **Privacy:** `requestHash = SHA-256("ns.req" ‖ salt32 ‖ prompt)`, same for the response. The salt stays with the client, so a short prompt can't be guessed from its hash.
- **secp256k1 and Ed25519** sign `SHA-256(11 Fields × 32 bytes, big-endian)`.
- **Nonce policy:** don't use the runtime's random-nonce signer in production. `signer/` builds the same scheme with a hedged deterministic nonce:
  - `r = HMAC-SHA512(nonceKey, canonicalBytes ‖ rand32) mod ℓ`
  - `R = ecMulGenerator(r)`, `c = transientHash(R, pk, msg) mod ℓ`, `s = r + c·sk`
  - Its signatures must verify with the runtime's `jubjubSchnorrVerify` and in-circuit.
- **Golden vectors:** `spec/vectors/receipt-v1.json`, 20+ cases (valid, tampered, wrong key, high-bit hash, zero challenge). Every folder's tests use them.
- **Hash stability:** `transientHash` may change between language versions (see the note in passport `account.compact:22-25`). Any compiler upgrade bumps `receipt.v`, and the registry stores a `sigScheme`.

## 3. Contract designs (pragma ≥ 0.28.0)

**Spike S7 decides the shape:** can a Compact 0.28 contract call or read another contract in-circuit? **[UNVERIFIED]**
- **Plan A:** separate `registry` and `verifier` contracts; dApps call `verifyReceipt`.
- **Plan B:** a single `nightseal` contract, plus an importable `NightsealVerify` module. Each dApp mirrors its trusted keys via `syncKey(cert)`, where the cert is signed by the committee's Schnorr key.

**Registry:**
- **Committee:** members stored as `Map<Bytes<32>,Boolean>` commitments; authorisation by witness preimage, following passport `require_device()` (`account.compact:154`). Never `ownPublicKey()`.
- **Governance:** `threshold`, proposals, approvals, `nonce: Counter`.
- **State:** `apps` (imageHash, setupHash, modelId, status), `deployments` (appId, pk: JubjubPoint, hostId, tcbSvn, attestationHash, status), `hostAllowlist: Set`, `firmwareFloor`, `paused`.
- **Circuits:** `propose` / `approve` / `execute*`: registerApp, setAppStatus, registerDeployment, rotateKey, revokeDeployment, add/removeHost, setFirmwareFloor, membership/threshold, pause.
- **M2 fallback:** threshold = 1.

**Verifier `verifyReceipt(m, sig)` checks, in order:**
1. Not paused.
2. domain, version and networkTag are correct.
3. The deployment is active.
4. The app is active and `app.modelId == m.modelId`.
5. The host is allowed and `tcbSvn ≥ floor`.
6. The challenge is not in `usedChallenges`.
7. The Schnorr signature verifies (built-in if S1 finds one, otherwise the ported `schnorr.compact` with mod-ℓ reduction).
8. Insert the challenge into `usedChallenges`.

Point equality compares `jubjubPointX` and `jubjubPointY`.

## 4. SDK v1 API

```ts
// @nightseal/receipt
encodeReceiptMsg(r); canonicalBytes(r); parseReceipt(json); verifyReceiptOffchain(r, pk); deriveChallenge(parts)
// @nightseal/sdk
new NightsealClient({network, inferenceUrl, relayerUrl?, indexerUrl, indexerWsUrl, proofServerUrl, registryAddress, verifierAddress})
client.infer({model, messages, challenge?, salt?}) -> {reply, receipt, latencyMs}
client.getAttestation(deploymentId?, nonce)
client.registry.{getDeployment, listDeployments, listApps, getFloor, isHostAllowed}
client.verifier.{isChallengeUsed, verify(receipt) -> VerificationResult}  // same shape as the client UI uses today
client.submit(receipt, {mode: "sponsored" | "wallet"}) -> {txId}; client.watch(txId)
```

## 5. Node, relayer and committee

**Node** (`node/`):
- `proxy` serves an OpenAI-compatible `/v1/chat/completions` that takes `nightseal:{challenge, salt}` and returns the reply plus `nightseal_receipt`. It also serves `/v1/attestation?nonce=` and `/v1/keys`. Reuse the NEAR AI vllm-proxy if its licence and fit allow **[UNVERIFIED]**; otherwise write a thin Fastify proxy.
- `vllm` serves the model; `signer` runs on a Unix socket.
- **Keys:** dstack KMS `getKey` → HKDF → mod ℓ on TDX **[UNVERIFIED API]**; `keys/dev.json` (mode 0600) locally.
- **Quote binding:** `report_data = SHA-512(jubjubPk ‖ secpPk ‖ edPk ‖ gpuEvidenceHash ‖ composeHash ‖ nonce)`.
- **Local stack:** `compose.local.yml` runs a small CPU model (llama.cpp or Ollama, Qwen2.5-0.5B) with a dev key.
- **Fallbacks if H100 is late:**
  - F1: GCP TDX CPU VM with a small model.
  - F2: Phala Cloud or Azure H100 CC **[UNVERIFIED]**.
  - F3: dstack simulator for local development.

**Relayer** (`relayer/`):
- `POST /v1/submit` builds the tx, proves it through the proof server, and pays from the operator wallet.
- Rate limits per app and DUST balance alerts.
- True third-party fee sponsorship replaces this only if spike S4 shows Midnight.js supports it.

**Committee** (`committee/`):
- `verify` checks the quote signature and TCB (dcap-qvl or Intel QVL **[UNVERIFIED]**), MRTD/RTMR and compose hash against a reproducible build, the `report_data` binding, GPU evidence via NRAS, the host allowlist and the firmware floor.
- `propose` pins the evidence bundle (its hash becomes `attestationHash`); `approve`, `execute` and `status` round it out.
- Dev keys are refused on any network other than `undeployed`.

---

## 6. Milestones

### Week 0 (24 Nov – 6 Dec): answer the spikes, freeze the spec, scaffold and get CI green

| # | Task | Where / reuse | Done when |
|---|---|---|---|
| W0.1 | Root scaffolding: LICENSE (MIT or Apache-2.0), fix the README status claims, `.editorconfig`, `spec/versions.json`, empty folders | root | README status matches reality |
| W0.2 | Move CI to the root `.github/workflows/client.yml` (`working-directory: client`, `paths: client/**`); delete `client/.github`; remove Stellar text from the issue templates | `client/.github/workflows/ci.yml` | A PR shows a green "client" check |
| W0.3 | Client cleanup: `public/banners/{lend,swap,vault,pools,borrow,oracle,settings}.svg`, `.vault-scroll`, Rust ignores, real SECURITY.md, unused `ErrorBoundary.tsx` | `client/apps/web-app` | lint, typecheck, build and test pass |
| W0.4 | **S1:** does lang 0.28 have a built-in `jubjubSchnorrVerify` / `JubjubSchnorrSignature`? Fallback: port `schnorr.compact` (midnight-expert compact-examples) with mod-ℓ reduction | `contracts/spikes/s1` | Compiled with `+0.36.1` and executed in the simulator |
| W0.5 | **S2:** parity. Sign `ReceiptMsgV1` in TS (runtime signer, then the hedged-nonce signer) and verify in-circuit | passport `test/simulator.ts` | 1,000 random messages verify; tampered ones fail |
| W0.6 | **S5:** secp256k1 ECDSA verify in a circuit | `contracts/spikes/s5` | Works, or documented as unavailable |
| W0.7 | **S7:** cross-contract call or read in 0.28 | `contracts/spikes/s7` | Plan A or B written in `spec/registry-v1.md` |
| W0.8 | **S4:** Preview and Preprod endpoints and network IDs, tDUST faucet, whether Midnight.js 5.0.2 / wallet-sdk-facade supports fee sponsorship | `docs/spikes/s4.md` | Endpoints in `versions.json`; sponsorship mode chosen |
| W0.9 | Local devnet (node, indexer 4.4.101, proof server 9.0.2) plus a funded-wallet script | passport-dapp `infra/docker-compose.yml`, `src/node/wallet.ts` | `npm run devnet:up`; a hello contract deploys |
| W0.10 | Cloud: file GCP H100 confidential quota requests in several regions; boot a GCP TDX CPU VM; try dstack | `node/docs` | Quota ticket open; the TDX VM returns a quote |
| W0.11 | Model choice: a small CPU model for F1 and a 7–8B instruct model for H100; `modelId` table | `spec/models.md` | IDs assigned |
| W0.12 | **Freeze receipt spec v1** and the golden vectors | `spec/` | Both founders sign off (target 5 Dec) |
| W0.13 | **S8:** compact-runtime WASM under Next 16 / Turbopack in the browser | `client/` branch; leaderboard-dapp `lib/midnight.ts` | `jubjubSchnorrVerify` runs in the browser |

### M1 (7 Dec – 3 Jan): real signer, verifier on devnet, confidential node, published benchmark

| # | Task | Depends | Done when |
|---|---|---|---|
| M1.1 | `@nightseal/receipt` v0.1: types, encoding, parse (port `client/.../receipt.ts:93-133`), off-chain verify | W0.12 | Golden vectors pass; `sdk.yml` green |
| M1.2 | `@nightseal/signer`: hedged-nonce Jubjub, secp256k1 and Ed25519 via noble; key-file loader; KMS interface stub; UDS service | M1.1 | Matches the runtime on 10k messages; no repeated nonce in 1M signs |
| M1.3 | Verifier v0 (one hard-coded pk) plus simulator tests: valid, replay, tamper, wrong key; deploy to devnet | S1, S2 | A devnet receipt is accepted, then rejected on replay |
| M1.4 | Benchmark circuits: baseline set-insert, Jubjub verify only, full verifier v0, secp256k1 verify, polyfill variant | S5, M1.3 | All compile with keys |
| M1.5 | Benchmark harness (§8) on devnet and Preprod | M1.4, W0.8 | CSV results |
| M1.6 | Local node: proxy + small model + signer compose | M1.2 | `curl` returns a reply and a receipt that verifies |
| M1.7 | Node on GCP TDX via dstack (CPU F1 first): KMS keys and `report_data` binding | M1.6, W0.10 | An outside machine checks the quote against the published keys |
| M1.8 | H100 GPU evidence (nvtrust) bound into the quote. **Decision gate 15 Dec**: if there's no quota, run F1 and look at F2; the GPU work moves to M2 | M1.7 | The committee prototype verifies the CPU and GPU evidence |
| M1.9 | Inference benchmark: TTFT, tokens/s, p50/p95, confidential computing on vs off | M1.7 | Numbers in the report |
| M1.10 | Client step 1: real signatures and verification (see §7) | M1.1, W0.13 | A pasted node receipt verifies; a tampered one fails |
| M1.11 | Publish `docs/benchmarks/m1.md` and the raw CSV; replace the README performance estimates | M1.5, M1.9 | Public; no ratio claimed beyond what the data shows |

### M2 (4 – 31 Jan): registry + verifier on Preprod, SDK v1, DUST sponsor

| # | Task | Depends | Done when |
|---|---|---|---|
| M2.1 | Registry contract (§3) plus simulator tests for every admin path, threshold, rotation, revocation, floor/host invalidation, pause and non-member rejection | S7 | ≥95% circuit coverage; `/compact-core:review-compact` and `/compact-core:audit-compact` clean |
| M2.2 | Verifier v1 wired to the registry (Plan A or B) | M2.1 | All 8 checks tested |
| M2.3 | Devnet lifecycle scripts: deploy → register → verify → rotate → revoke → raise floor | M2.2 | `npm run test:lifecycle` green; nightly CI |
| M2.4 | `@nightseal/contracts` TS wrappers plus browser zk assets | leaderboard `scripts/sync-zk-assets.mjs` | The SDK imports it |
| M2.5 | `@nightseal/sdk` v1 (§4) | M2.4 | Devnet: infer → submit → `isChallengeUsed` returns true |
| M2.6 | Relayer / DUST sponsor | S4, M2.5 | A user with no wallet gets a verified receipt on devnet and Preprod |
| M2.7 | Committee CLI v1 | M2.1, M1.7 | The TDX deployment is registered on Preprod via propose, approve, execute |
| M2.8 | Client step 2: live data (see §7) | M2.5, M2.6 | `DEMO_MODE=false` works end to end on Preprod |
| M2.9 | Deploy to Preprod; mainnet only with ≥2 independent committee members and measured fees | all | README lists the live addresses |
| M2.10 | Publish `@nightseal/receipt` and `@nightseal/sdk` 1.0 to npm | M2.5 | `npm i @nightseal/sdk` works in a clean project |

### M3 (1 – 28 Feb): Verification Center public, MidSkills skill, docs, 2 tutorials

| # | Task | Done when |
|---|---|---|
| M3.1 | Verification Center with real attestation: fetch the evidence bundle by `attestationHash`, re-verify the quote and GPU evidence server-side, show registry state from the indexer and the on-chain tx, deep links `?receipt=` and `?tx=` | An outside user verifies any Preprod receipt without an account |
| M3.2 | Public deploy of `client/` (Vercel): CSP, uptime monitor, metrics (receipts verified, p50 latency, uptime, SDK users) | Public URL with live metrics |
| M3.3 | Docs site (`docs/`, Nextra or Docusaurus): concepts, receipt spec, typedoc SDK reference, contract reference, security model, self-hosting a node | Published |
| M3.4 | Tutorial 1: "Gate a Compact contract on a Nightseal receipt" | Follows end to end on devnet |
| M3.5 | Tutorial 2: "AI-judged sealed-bid auction" with the challenge derived from chain state | Same |
| M3.6 | MidSkills `nightseal` skill: SKILL.md, references, a `templates/nightseal-dapp` based on `leaderboard-dapp` | An agent following the skill builds a working verify flow on devnet |
| M3.7 | (stretch) Can P-256 be checked in-circuit, so TDX quotes are verified on-chain? (the runtime has secp256r1 ops) **[UNVERIFIED]** | Feasibility note |

### M4 (1 – 28 Mar): Dark Table beta and security review

| # | Task | Done when |
|---|---|---|
| M4.1 | Port `~/Downloads/poker/packages/poker-pool/src/nli-treasury.compact` from pragma 0.23 / runtime 0.16 to 0.28 / 0.21, and add a settlement circuit that requires a Nightseal receipt; challenge = `hash(tableId, handNo, street, on-chain seed)` | Simulator and devnet tests green |
| M4.2 | The poker server's agent calls `sdk.infer`; moves go through the relayer | An AI hand settles on Preprod |
| M4.3 | Dark Table public beta with metrics | Beta live |
| M4.4 | Security review: internal `/compact-core:audit-compact`, signer review (nonce, key derivation), node threat model; **external auditor booked by 1 Feb**; fix window for the last 10 days of March | Audit report and fixes merged |
| M4.5 | Close-out report: metrics, benchmark, audit findings, next roadmap | Published |

---

## 7. Replacing the client mocks (`client/apps/web-app/src/...`)

| When | File | Change |
|---|---|---|
| M1.10 | `lib/nightseal/types.ts` | Re-export `Receipt` and `JubjubSignature` (`R:{x,y}`) from `@nightseal/receipt`; add the `"undeployed"` network |
| M1.10 | `lib/nightseal/receipt.ts` | Delete `signMock` (:50-57); `createMockReceipt` uses the real signer with a browser demo key; `parseReceipt` delegates to the package; `verifyReceipt` (:145-226) keeps its output shape, with real signature checks and attestation shown as "not checked (demo)" until M3 |
| M1.10 | `lib/nightseal/__tests__/receipt.test.ts` | Run the golden vectors |
| M2.8 | `lib/nightseal/config.ts`, `.env.example`, `next.config.ts` CSP connect-src | Add the indexer (https + wss), proof server and relayer; generate `VERSION_PINS` from `spec/versions.json` |
| M2.8 | `app/providers.tsx` | `NightsealClientProvider` plus React Query hooks (`useDeployments`, `useRegistry`, `useChallengeUsed`, `useTxStatus`); React Query is already wired up but unused |
| M2.8 | `lib/nightseal/mockData.ts` | Demo mode only; the registry and models pages read the hooks |
| M2.8 | `features/playground/components/Playground.tsx` :68-70 / :101-103 | `client.infer()` / `client.submit({mode:"sponsored"})` + `watch` |
| M2.8 | `stores/receiptStore.ts` | The indexer becomes the source of truth for `usedChallenges`; `settleReceipt` runs only on a finalised tx |
| M3.1 | `features/verify/components/VerificationCenter.tsx` | Real attestation checks |

## 8. Testing and benchmark method

**Tests:**
- **Unit:** receipt and signer, with vitest plus fast-check property tests.
- **Golden vectors:** shared across every folder.
- **Contract simulator:** vitest using passport-dapp's `test/simulator.ts` pattern, including negative and assert-message cases.
- **Devnet integration:** the lifecycle scripts, run nightly as `e2e-nightly.yml`.
- **e2e:** Playwright over local node + devnet + relayer + client: playground → submit → verify → replay rejected.
- **Preprod smoke test** before each release.
- **CI:** installs Compact 0.36.1. PRs compile with `--skip-zk` **[UNVERIFIED flag]**; nightly runs a full key build with `managed/` cached.

**M1 benchmark:**
- **Circuits:** one variable per circuit (M1.4).
- **Static measures:** circuit size (k/rows), key sizes.
- **Proof time:**
  - Machines: an M-series Mac, a GCP `c3-standard-8`, and the docker proof server.
  - Method: 5 warm-up runs, then N = 30; report p50, p95 and σ.
- **Cost measures:** tx bytes; DUST fee from the ledger-v9 cost model and from real Preprod txs; readTime / computeTime / bytesWritten; `usedChallenges` cost at 1k and 10k entries.
- **Reproducibility:** pinned versions, commit hash, one command `npm run bench`, raw CSV published.
- **Inference:** a fixed prompt set, 3 output lengths, CC on vs off, CPU-only results reported separately.

## 9. Critical path and owners

```
S1+S2 → spec freeze → receipt → signer → verifier v0 → bench → M1 report
S7 → registry → verifier v1 → contracts TS → SDK v1 → client live (M2) → Verification Center (M3) → Dark Table (M4)
S4 → relayer ─────────────────────────────────┘
Quota → node local → node TDX → H100 + GPU evidence → committee → Preprod registration  (parallel track; F1 keeps M2 unblocked)
```

**Owners:**
- Nikku: contracts, signer, node, relayer, committee.
- Sneha: receipt package, SDK, client, docs (from M1.1).

**Holiday risk:** M1 spans 24 Dec – 1 Jan, so the benchmark harness should be done by 20 Dec.

## 10. Risk register

| Risk | Mitigation / trigger |
|---|---|
| No built-in Schnorr verify (S1) | Port the polyfill with matching mod-ℓ reduction (~1 day); benchmark both |
| TS and circuit hashes don't match | S2 parity tests, golden vectors, `rtType` from the compiled output |
| Nonce reuse or key leak | Hedged nonce, KMS-derived keys, rotation circuits, audit |
| Midnight.js can't sponsor fees | The relayer pays from the operator wallet |
| No secp256k1 in circuits | Report the benchmark row as "not available" |
| H100 quota late | Decision gate 15 Dec → F1, then F2 |
| No cross-contract calls (S7) | Plan B: module plus committee-signed key certificates |
| Turbopack and Midnight WASM don't work together (S8) | Fall back to a webpack build or server-side verification |
| `transientHash` changes between versions | Version `receipt.v` and `sigScheme`; pin the compiler |
| No independent committee members | Preprod with threshold 1 and public evidence; recruit in February |
| No audit slot in March | Book by 1 Feb; the internal audit is the minimum |
| Network resets or endpoint changes | Keep endpoints in `versions.json`; redeploy scripts |

## 11. First 10 actions (this week)

1. File GCP H100 confidential quota requests in several regions; confirm access to a TDX CPU VM.
2. Create `spec/ contracts/ sdk/ signer/ node/ relayer/ committee/ docs/`; add a LICENSE; fix the README status.
3. Move CI to the root `.github/` with path filters; remove the Stellar template text; get a green PR.
4. S1: a minimal `jubjubSchnorrVerify` contract compiled with `+0.36.1` and run through `/midnight-verify:verify`.
5. S2: sign with the runtime, verify in the simulator, then do the same with the hedged-nonce signer.
6. S7: a two-contract call/read test; choose Plan A or B.
7. Devnet from passport-dapp `infra/`; deploy a hello contract with a funded wallet.
8. S4: Preview and Preprod endpoints, tDUST, and the fee-sponsorship question.
9. S5 (secp256k1 in a circuit) and S8 (runtime WASM in Next 16).
10. Draft `spec/receipt-v1.md` and the golden vectors (freeze 5 Dec); `modelId` table and F1 model.

## Verification of this plan's execution

- **Each milestone has a "done when"** that can be run: simulator suites, `npm run test:lifecycle` on devnet, Playwright e2e, Preprod smoke tests.
- **End-to-end check at M2:** with `DEMO_MODE=false`, a playground prompt → node reply and receipt → relayer submit → tx finalised on Preprod → Verification Center shows all checks green → resubmitting the same receipt is rejected as a replay.
- **Every Compact or SDK claim** is compiled **and** executed through `/midnight-verify:verify` before it goes into `spec/`.
