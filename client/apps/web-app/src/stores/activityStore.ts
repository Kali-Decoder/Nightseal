import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ActivityEvent } from "../features/activity/types/activityEvent";

export interface ActivityState {
  events: ActivityEvent[];
  pushEvent: (event: Omit<ActivityEvent, "id" | "read">) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  clearEvents: () => void;
}

const MAX_EVENTS = 500;
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

export const useActivityStore = create<ActivityState>()(
  persist(
    (set) => ({
      events: [],

      pushEvent: (eventData) =>
        set((state) => {
          const now = Date.now();
          const newEvent: ActivityEvent = {
            ...eventData,
            id: crypto.randomUUID(),
            read: false,
          };
          const events = [newEvent, ...state.events]
            .filter((e) => now - e.timestamp < MAX_AGE_MS)
            .slice(0, MAX_EVENTS);
          return { events };
        }),

      markAllRead: () =>
        set((state) => ({
          events: state.events.map((e) => ({ ...e, read: true })),
        })),

      markRead: (id) =>
        set((state) => ({
          events: state.events.map((e) =>
            e.id === id ? { ...e, read: true } : e
          ),
        })),

      clearEvents: () => set({ events: [] }),
    }),
    { name: "nightseal-activity-feed" }
  )
);
