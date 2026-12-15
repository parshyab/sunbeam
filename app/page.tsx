"use client";

import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useStore, DEMO_USERS } from "@/lib/store";
import { Role } from "@/lib/types";
import { Hydrated } from "@/components/Hydrated";
import { Card } from "@/components/ui";
import {
  LogoMark,
  IconGraduation,
  IconChalkboard,
  IconShieldUser,
  IconArrowRight,
} from "@/components/icons";

const ROLE_HOME: Record<Role, string> = {
  student: "/student",
  teacher: "/teacher",
  parent: "/parent",
};

const ROLE_META: Record<Role, { icon: (p: { size?: number }) => ReactNode; blurb: string }> = {
  student: {
    icon: IconGraduation,
    blurb: "Take assigned quizzes, practise weak topics and ask the AI tutor for hints.",
  },
  teacher: {
    icon: IconChalkboard,
    blurb: "Generate quizzes with AI, review and assign them, and track the whole class.",
  },
  parent: {
    icon: IconShieldUser,
    blurb: "Control AI access and follow your child's scores and strong or weak chapters.",
  },
};

function Login() {
  const router = useRouter();
  const login = useStore((s) => s.login);

  const pick = (role: Role) => {
    login(role);
    router.push(ROLE_HOME[role]);
  };

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-3xl">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 inline-flex items-center gap-2.5 text-[var(--primary)]">
            <LogoMark size={40} />
            <span className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">Sunbeam</span>
          </div>
          <h1 className="text-xl font-medium text-[var(--foreground)]">AI Learning Platform</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Class 8 · Maths &amp; Science</p>
        </div>

        <div className="mb-4 text-center text-[13px] font-medium uppercase tracking-[0.08em] text-[var(--muted-2)]">
          Choose a profile to continue
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {DEMO_USERS.map((u) => {
            const meta = ROLE_META[u.role];
            const Icon = meta.icon;
            return (
              <button key={u.id} onClick={() => pick(u.role)} className="group text-left">
                <Card interactive className="flex h-full flex-col p-5">
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
                    <Icon size={22} />
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-2)]">
                    {u.role}
                  </div>
                  <div className="mt-0.5 text-[15px] font-semibold">{u.name}</div>
                  <div className="text-[13px] text-[var(--muted)]">{u.detail}</div>
                  <p className="mt-3 flex-1 text-[13px] leading-relaxed text-[var(--muted)]">{meta.blurb}</p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)]">
                    Continue
                    <span className="transition-transform group-hover:translate-x-0.5">
                      <IconArrowRight size={15} />
                    </span>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>

        <p className="mt-10 text-center text-xs text-[var(--muted-2)]">
          Demo mode · no password required · data is stored locally in your browser
        </p>
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <Hydrated>
      <Login />
    </Hydrated>
  );
}
