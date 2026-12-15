"use client";

import { ReactNode } from "react";
import { useStore } from "@/lib/store";

/** Renders children only after the persisted store has hydrated on the client,
 *  avoiding SSR/CSR mismatches and flashes of default state. */
export function Hydrated({ children }: { children: ReactNode }) {
  const hydrated = useStore((s) => s.hydrated);
  if (!hydrated) {
    return (
      <div className="flex flex-1 items-center justify-center py-20 text-sm text-[var(--muted)]">
        Loading…
      </div>
    );
  }
  return <>{children}</>;
}
