"use client";

import Link from "next/link";
import { ReactNode } from "react";

export function Card({
  children,
  className = "",
  as = "div",
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section";
  interactive?: boolean;
}) {
  const Tag = as;
  return (
    <Tag
      className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)] ${
        interactive
          ? "transition-all duration-150 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]"
          : ""
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--background)]";
const BTN_SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
};
const BTN_VARIANTS: Record<Variant, string> = {
  primary: "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-[var(--shadow-sm)]",
  secondary:
    "bg-[var(--surface)] text-[var(--foreground)] border border-[var(--border-strong)] hover:bg-[var(--surface-2)]",
  ghost: "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]",
  danger: "bg-[var(--surface)] text-[var(--danger)] border border-red-200 hover:bg-[var(--danger-soft)]",
};

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  size = "md",
  disabled,
  className = "",
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${BTN_BASE} ${BTN_SIZES[size]} ${BTN_VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
}) {
  return (
    <Link href={href} className={`${BTN_BASE} ${BTN_SIZES[size]} ${BTN_VARIANTS[variant]} ${className}`}>
      {children}
    </Link>
  );
}

type Tone = "gray" | "green" | "amber" | "red" | "indigo" | "blue";
const BADGE_TONES: Record<Tone, string> = {
  gray: "bg-[var(--surface-2)] text-[var(--muted)] ring-[var(--border)]",
  green: "bg-[var(--success-soft)] text-[var(--success)] ring-green-200",
  amber: "bg-[var(--warning-soft)] text-[var(--warning)] ring-amber-200",
  red: "bg-[var(--danger-soft)] text-[var(--danger)] ring-red-200",
  indigo: "bg-[var(--primary-soft)] text-[var(--primary)] ring-[var(--primary-soft-border)]",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
};

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function ProgressBar({ percent, tone }: { percent: number; tone?: string }) {
  const color =
    tone ??
    (percent >= 75 ? "bg-[var(--success)]" : percent >= 50 ? "bg-[var(--warning)]" : "bg-[var(--danger)]");
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
      <div
        className={`h-full rounded-full ${color} transition-all duration-500`}
        style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
      />
    </div>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>;
}

export function SectionTitle({
  title,
  subtitle,
  className = "",
}: {
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={`mb-6 ${className}`}>
      <h1 className="text-[1.65rem] font-semibold leading-tight tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{subtitle}</p>}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted-2)]">
      {children}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
        {label}
        {hint && <span className="ml-1 font-normal text-[var(--muted-2)]">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

const FIELD_BASE =
  "w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--foreground)] transition-colors focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/40";

/** Single-line text inputs — matches `Button` md height (h-10). */
export const inputCls = `${FIELD_BASE} h-10 px-3 placeholder:text-[var(--muted-2)]`;

/** Native `<select>` — same footprint as `inputCls`, with a consistent chevron (`select-chevron` in globals.css). */
export const selectCls = `${inputCls} select-chevron`;
