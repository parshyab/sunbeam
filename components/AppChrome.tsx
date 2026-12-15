"use client";

import { ReactNode, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Role } from "@/lib/types";
import { Hydrated } from "./Hydrated";
import { ToastHost } from "./Toast";
import { SchoolLogo } from "./Logo";
import {
  IconGraduation,
  IconChalkboard,
  IconShieldUser,
  IconChart,
  IconChat,
  IconBook,
  IconPlus,
  IconTarget,
} from "./icons";

type NavItem = { href: string; label: string; icon: (p: { size?: number }) => ReactNode };

const NAV: Record<Role, NavItem[]> = {
  student: [
    { href: "/student", label: "Dashboard", icon: IconGraduation },
    { href: "/student/progress", label: "Progress", icon: IconChart },
    { href: "/student/knowledge-graph", label: "Knowledge Graph", icon: IconTarget },
    { href: "/student/whiteboard", label: "AI Whiteboard", icon: IconBook },
    { href: "/student/ask", label: "Ask AI", icon: IconChat },
  ],
  teacher: [
    { href: "/teacher", label: "Dashboard", icon: IconChalkboard },
    { href: "/teacher/quizzes/new", label: "New Quiz", icon: IconPlus },
    { href: "/teacher/class", label: "Class", icon: IconChart },
  ],
  parent: [{ href: "/parent", label: "Overview", icon: IconBook }],
};

const ROLE_LABEL: Record<Role, string> = { student: "Student", teacher: "Teacher", parent: "Parent" };
const ROLE_HOME: Record<Role, string> = { student: "/student", teacher: "/teacher", parent: "/parent" };
const ROLE_ICON: Record<Role, (p: { size?: number }) => ReactNode> = {
  student: IconGraduation,
  teacher: IconChalkboard,
  parent: IconShieldUser,
};

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Nav({ role }: { role: Role }) {
  const router = useRouter();
  const pathname = usePathname();
  const currentUser = useStore((s) => s.currentUser);
  const logout = useStore((s) => s.logout);

  if (!currentUser) return null;
  const RoleIcon = ROLE_ICON[role];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)]/70 bg-[var(--surface)]/70 backdrop-blur-xl backdrop-saturate-150 supports-[backdrop-filter]:bg-[var(--surface)]/60">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <Link href={ROLE_HOME[role]} className="flex shrink-0 items-center" aria-label="Sunbeam World School Live home">
            <SchoolLogo variant="header" />
          </Link>
          <nav className="hidden items-center gap-0.5 md:flex">
            {NAV[role].map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 py-1 pl-1 pr-3 lg:flex">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[11px] font-semibold text-[var(--primary)]">
              {initials(currentUser.name)}
            </span>
            <span className="leading-tight">
              <span className="block whitespace-nowrap text-[13px] font-semibold">{currentUser.name}</span>
              <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-[var(--muted)]">
                <RoleIcon size={11} /> {ROLE_LABEL[role]}
              </span>
            </span>
          </div>
          {/* Compact avatar for medium screens */}
          <span
            className="hidden h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[11px] font-semibold text-[var(--primary)] sm:grid lg:hidden"
            title={`${currentUser.name} · ${ROLE_LABEL[role]}`}
          >
            {initials(currentUser.name)}
          </span>
          <button
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="whitespace-nowrap rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-2)]"
          >
            Switch<span className="hidden sm:inline"> user</span>
          </button>
        </div>
      </div>

      {/* Mobile / tablet nav */}
      <nav className="scroll-slim flex items-center gap-1 overflow-x-auto border-t border-[var(--border)]/70 px-3 py-2 md:hidden">
        {NAV[role].map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-2)]"
              }`}
            >
              <Icon size={15} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

export function AppChrome({ role, children }: { role: Role; children: ReactNode }) {
  return (
    <Hydrated>
      <Guard role={role}>
        <Nav role={role} />
        <div className="animate-in flex flex-1 flex-col">{children}</div>
        <ToastHost />
      </Guard>
    </Hydrated>
  );
}

function Guard({ role, children }: { role: Role; children: ReactNode }) {
  const router = useRouter();
  const currentUser = useStore((s) => s.currentUser);

  useEffect(() => {
    if (!currentUser) {
      router.replace("/");
    } else if (currentUser.role !== role) {
      router.replace(ROLE_HOME[currentUser.role]);
    }
  }, [currentUser, role, router]);

  if (!currentUser || currentUser.role !== role) {
    return (
      <div className="flex flex-1 items-center justify-center py-20 text-sm text-[var(--muted)]">
        Redirecting…
      </div>
    );
  }
  return <>{children}</>;
}
