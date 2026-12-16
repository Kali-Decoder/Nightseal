"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { X, Menu, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./sidebarConfig";
import { nightsealConfig, NETWORK_BADGE } from "@/lib/nightseal/config";
import { useActivityFeed } from "@/features/activity/hooks/useActivityFeed";

const NETWORK = NETWORK_BADGE[nightsealConfig.network];

export function MobileHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { unreadCount } = useActivityFeed();
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the menu on navigation. Adjusting state during render is React's
  // documented pattern for resetting state when a value changes; doing it in
  // an effect renders the menu open first and then immediately re-renders it
  // closed, which is the cascading render the lint rule flags.
  const [menuPathname, setMenuPathname] = useState(pathname);
  if (pathname !== menuPathname) {
    setMenuPathname(pathname);
    setIsOpen(false);
  }

  const navItems = NAV_ITEMS;

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname?.startsWith(`${href}/`);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 flex flex-col border-b border-white/5 bg-[#121212] pt-6">
        <div className="flex h-14 min-h-14 justify-between items-center pr-1.5 sm:px-4">
          <div className="min-w-0 items-center justify-start">
            <Link
              href="/"
              className="flex shrink-0 items-center justify-start gap-2 pl-4"
              aria-label="Nightseal home"
            >
              <Image
                src="/nightseal-logo.png"
                alt=""
                width={36}
                height={36}
                className="h-8 w-8 rounded-full"
              />
              <span className="hidden sm:inline font-klein text-lg tracking-wide text-white">
                NIGHTSEAL
              </span>
            </Link>
          </div>

          <div className="relative min-w-0 mr-6">
            <Link
              href="/settings"
              className="flex max-w-full items-center justify-center gap-1.5 rounded-full bg-[#229EDF] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a8bc7] transition-colors sm:min-w-[100px] sm:gap-2 sm:px-3"
            >
              <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", NETWORK.dot)}
                aria-hidden
              />
              <span className="truncate">Midnight {NETWORK.label}</span>
            </Link>
          </div>

          <div className="min-w-0 justify-end flex items-center gap-1 sm:gap-2">
            <Link
              href="/activity"
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10 sm:h-12 sm:w-12"
            >
              <Bell className="h-5 w-5 sm:h-6 sm:w-6" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-blue-500 text-[9px] font-bold text-white border-2 border-[#121212]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen((v) => !v)}
              aria-label="Toggle menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10 sm:h-12 sm:w-12"
            >
              {isOpen ? (
                <X className="h-6 w-6 sm:h-7 sm:w-7" />
              ) : (
                <Menu className="h-6 w-6 sm:h-7 sm:w-7" />
              )}
            </button>
          </div>
        </div>
      </header>

      <div
        className={cn(
          "lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ease-out",
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
        aria-hidden="true"
      />

      <div
        ref={menuRef}
        className={cn(
          "lg:hidden fixed left-0 right-0 top-20 z-50 bg-[#121212] border-b border-white/5 overflow-hidden",
          "transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
          isOpen
            ? "translate-y-0 opacity-100"
            : "-translate-y-2 opacity-0 pointer-events-none"
        )}
      >
        <div className="flex flex-col gap-2 px-4 py-6 sm:px-6">
          {navItems.map(({ label, href, icon }) => {
            const Icon = icon;
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex w-full items-center justify-start gap-4 rounded-2xl px-4 py-4 text-lg font-medium transition-colors duration-150 sm:px-6",
                  active ? "text-white" : "text-white/35 hover:text-white/65"
                )}
                style={
                  active
                    ? { background: "#222222", borderRadius: "24px" }
                    : { borderRadius: "24px" }
                }
              >
                <Icon
                  className={cn(
                    "h-6 w-6 shrink-0",
                    active ? "text-white" : "text-white/35"
                  )}
                />
                <div className="flex items-center justify-between w-full">
                  <span>{label}</span>
                  {label === "Activity" && unreadCount > 0 && (
                    <span className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-blue-500 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
