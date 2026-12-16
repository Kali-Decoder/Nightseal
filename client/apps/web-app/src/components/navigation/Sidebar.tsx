"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./sidebarConfig";
import { SidebarLogo } from "./SidebarLogo";
import { NavItem } from "./NavItem";
import { SetupCard } from "./SetupCard";
import { useActivityFeed } from "@/features/activity/hooks/useActivityFeed";

export const SIDEBAR_WIDTH = "270px";

export function Sidebar() {
  const pathname = usePathname();
  const { unreadCount } = useActivityFeed();

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname?.startsWith(`${href}/`);

  return (
    <aside className="hidden lg:flex fixed left-0 top-0 z-40 h-screen w-[270px] flex-col border-r border-white/5 bg-[#121212]">
      <SidebarLogo />

      <nav className="flex flex-1 flex-col gap-1 px-3 min-h-0 overflow-y-auto">
        {NAV_ITEMS.map(({ label, href, icon }) => (
          <NavItem
            key={href}
            label={label}
            href={href}
            icon={icon}
            isActive={isActive(href)}
            badge={label === "Activity" ? unreadCount : undefined}
          />
        ))}
      </nav>

      <div className="p-4 pt-6 overflow-y-auto">
        <SetupCard />
      </div>
    </aside>
  );
}
