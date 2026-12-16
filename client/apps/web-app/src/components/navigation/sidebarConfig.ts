import {
  LayoutDashboard,
  Sparkles,
  ShieldCheck,
  ReceiptText,
  Cpu,
  Server,
  Settings,
  Bell,
} from "lucide-react";

export const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Playground", href: "/playground", icon: Sparkles },
  { label: "Verify", href: "/verify", icon: ShieldCheck },
  { label: "Receipts", href: "/receipts", icon: ReceiptText },
  { label: "Models", href: "/models", icon: Cpu },
  { label: "Registry", href: "/registry", icon: Server },
  { label: "Activity", href: "/activity", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;

export const CARD_STYLES = "rounded-[20px] bg-[#D3D3D3] p-5" as const;

export const CARD_BUTTON_STYLES =
  "flex w-full items-center justify-between rounded-full bg-[#0F0F0F] px-5 py-3 text-sm font-semibold text-white cursor-pointer" as const;