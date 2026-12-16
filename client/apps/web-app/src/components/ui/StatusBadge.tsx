import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "info" | "muted";

const TONE_CLASSES: Record<Tone, string> = {
  success: "text-green-300 border-green-400/30",
  warning: "text-yellow-300 border-yellow-400/30",
  danger: "text-red-300 border-red-400/30",
  info: "text-[#229EDF] border-[#229EDF]/40",
  muted: "text-white/50 border-white/15",
};

const DOT_CLASSES: Record<Tone, string> = {
  success: "bg-green-400",
  warning: "bg-yellow-400",
  danger: "bg-red-400",
  info: "bg-[#229EDF]",
  muted: "bg-white/40",
};

export function StatusBadge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-white/5 px-2.5 py-1 text-xs font-semibold capitalize",
        TONE_CLASSES[tone]
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT_CLASSES[tone])} />
      {label}
    </span>
  );
}

export const RECEIPT_TONE = {
  verified: "success",
  pending: "warning",
  failed: "danger",
} as const;

export const DEPLOYMENT_TONE = {
  active: "success",
  pending: "warning",
  revoked: "danger",
} as const;

export const MODEL_TONE = {
  live: "success",
  testing: "info",
  planned: "muted",
} as const;
