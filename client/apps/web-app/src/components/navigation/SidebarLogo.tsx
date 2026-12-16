import React from "react";
import Link from "next/link";
import Image from "next/image";

export function SidebarLogo() {
  return (
    <Link href="/" className="flex items-center gap-3 px-6 pt-12 pb-6">
      <Image
        src="/nightseal-logo.png"
        alt="Nightseal Logo"
        width={44}
        height={44}
        className="h-11 w-11 rounded-full"
        priority
      />
      <span className="font-klein text-2xl tracking-wide text-white">
        NIGHTSEAL
      </span>
    </Link>
  );
}
