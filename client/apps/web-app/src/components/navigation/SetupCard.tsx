"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CARD_STYLES, CARD_BUTTON_STYLES } from "./sidebarConfig";

export function SetupCard() {
  return (
    <div className={CARD_STYLES}>
      <p className="mb-6 text-base font-bold leading-snug text-black">
        Private AI,
        <br />
        provable on Midnight.
      </p>
      <Link href="/playground" className={CARD_BUTTON_STYLES}>
        Try the Playground
        <ArrowRight className="h-4 w-4 shrink-0" />
      </Link>
    </div>
  );
}
