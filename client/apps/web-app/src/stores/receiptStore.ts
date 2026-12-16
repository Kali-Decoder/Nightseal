import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Receipt } from "@/lib/nightseal/types";
import { createMockReceipt, randomHex } from "@/lib/nightseal/receipt";
import { ACTIVE_DEPLOYMENT, SEED_PROMPTS } from "@/lib/nightseal/mockData";

/**
 * Local receipt history (demo mode).
 *
 * `usedChallenges` mirrors what the verifier contract records on-chain, so
 * the Verification Center can flag replays.
 */
export interface ReceiptState {
  receipts: Receipt[];
  usedChallenges: string[];
  seeded: boolean;
  addReceipt: (receipt: Receipt) => void;
  /** Marks a receipt as verified on-chain and records its challenge. */
  settleReceipt: (id: string, txId: string) => void;
  seed: () => Promise<void>;
  clear: () => void;
}

const MAX_RECEIPTS = 200;

export const useReceiptStore = create<ReceiptState>()(
  persist(
    (set, get) => ({
      receipts: [],
      usedChallenges: [],
      seeded: false,

      addReceipt: (receipt) =>
        set((state) => ({
          receipts: [receipt, ...state.receipts].slice(0, MAX_RECEIPTS),
        })),

      settleReceipt: (id, txId) =>
        set((state) => {
          const receipt = state.receipts.find((r) => r.id === id);
          if (!receipt) return state;
          return {
            receipts: state.receipts.map((r) =>
              r.id === id ? { ...r, status: "verified", txId } : r
            ),
            usedChallenges: [...state.usedChallenges, receipt.challenge],
          };
        }),

      seed: async () => {
        if (get().seeded) return;
        set({ seeded: true });
        const hour = 60 * 60 * 1000;
        const seeded = await Promise.all(
          SEED_PROMPTS.map(async ({ prompt, reply }, i) => {
            const receipt = await createMockReceipt({
              prompt,
              reply,
              challenge: randomHex(),
              deployment: ACTIVE_DEPLOYMENT,
              latencyMs: 700 + i * 90,
            });
            return {
              ...receipt,
              createdAt: Date.now() - (i + 1) * 3 * hour,
              status: "verified" as const,
              txId: `0x${randomHex(16)}`,
            };
          })
        );
        set((state) => ({
          receipts: [...state.receipts, ...seeded],
          usedChallenges: [
            ...state.usedChallenges,
            ...seeded.map((r) => r.challenge),
          ],
        }));
      },

      clear: () => set({ receipts: [], usedChallenges: [], seeded: true }),
    }),
    { name: "nightseal-receipts" }
  )
);
