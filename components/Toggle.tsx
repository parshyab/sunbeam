"use client";

import { useId } from "react";

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  const id = useId();

  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm font-medium text-[var(--foreground)]">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs leading-relaxed text-[var(--muted)]">{description}</span>
        )}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] ${
          checked ? "justify-end bg-[var(--primary)]" : "justify-start bg-[var(--border-strong)]"
        }`}
      >
        <span
          aria-hidden
          className="block h-5 w-5 shrink-0 rounded-full bg-white shadow-[0_1px_2px_rgb(15_23_42/0.12)] ring-1 ring-[rgb(15_23_42/0.06)]"
        />
      </button>
    </div>
  );
}