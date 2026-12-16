export type ActivitySource = "inference" | "verification" | "registry";

export interface ActivityEvent {
  id: string; // UUID
  source: ActivitySource;
  type: string; // e.g. "receipt-issued", "receipt-verified", "receipt-rejected"
  timestamp: number; // UTC ms
  summary: string; // Human-readable description
  link: string; // Route to navigate to (e.g. "/receipts", "/verify")
  metadata?: Record<string, string | number | boolean | null>;
  read: boolean;
}
