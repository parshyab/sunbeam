"use client";

import { useEffect, useRef, useState } from "react";

let initialized = false;
let seq = 0;

/** Renders a Mermaid diagram from source, with a graceful fallback to the raw code. */
export function Mermaid({ chart }: { chart: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const [idSuffix] = useState(() => ++seq);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        if (!initialized) {
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "neutral",
            fontFamily: "ui-sans-serif, system-ui, sans-serif",
          });
          initialized = true;
        }
        const { svg } = await mermaid.render(`mmd-${idSuffix}`, chart.trim());
        if (!cancelled && ref.current) {
          ref.current.innerHTML = svg;
          setError(false);
        }
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chart, idSuffix]);

  if (error) {
    return (
      <pre className="my-2 overflow-x-auto rounded-lg bg-[var(--surface-2)] p-3 text-xs text-[var(--muted)]">
        {chart}
      </pre>
    );
  }

  return (
    <div
      ref={ref}
      className="my-3 flex max-w-full justify-center overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 [&_svg]:h-auto [&_svg]:max-w-full"
    />
  );
}
