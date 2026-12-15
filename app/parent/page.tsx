"use client";

import { AppChrome } from "@/components/AppChrome";
import { Badge, Card, Eyebrow, PageShell, ProgressBar, SectionTitle } from "@/components/ui";
import { Toggle } from "@/components/Toggle";
import { useToast } from "@/components/Toast";
import { useStore, STUDENT_ID } from "@/lib/store";
import { chapterStats, overallAccuracy } from "@/lib/progress";
import { conceptById } from "@/lib/knowledge/curriculum";
import { IconShieldUser } from "@/components/icons";

function ParentView() {
  const consent = useStore((s) => s.consent);
  const setConsent = useStore((s) => s.setConsent);
  const attempts = useStore((s) => s.attempts);
  const conceptMasteries = useStore((s) => s.conceptMasteries);
  const quizzes = useStore((s) => s.quizzes);
  const push = useToast((s) => s.push);

  const stats = chapterStats(attempts, STUDENT_ID);
  const overall = overallAccuracy(attempts, STUDENT_ID);
  const strong = stats.filter((s) => s.label === "Strong");
  const weak = stats.filter((s) => s.label === "Weak");
  const recent = attempts
    .filter((a) => a.studentId === STUDENT_ID)
    .sort((a, b) => b.submittedAt - a.submittedAt)
    .slice(0, 5);
  const quizTitle = (id: string) => quizzes.find((q) => q.id === id)?.title ?? "Quiz";

  return (
    <PageShell>
      <SectionTitle title="Parent dashboard" subtitle="Aarav Sharma · Class 8A" />

      <Card className="mb-6 p-5">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
            <IconShieldUser size={18} />
          </span>
          <div className="text-sm font-semibold">AI access control</div>
        </div>
        <Toggle
          checked={consent.aiAllowed}
          onChange={(v) => {
            setConsent(v);
            push(v ? "AI teacher enabled for Aarav" : "AI teacher disabled", v ? "success" : "warning");
          }}
          label="Allow Aarav to use the AI teacher"
          description="When on, Aarav can ask the Socratic AI tutor for hints. It never gives direct homework answers."
        />
        <div className="mt-4">
          {consent.aiAllowed ? (
            <Badge tone="green">AI access: Allowed</Badge>
          ) : (
            <Badge tone="gray">AI access: Not allowed (default)</Badge>
          )}
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <div className="mb-2 text-sm font-semibold">Concept progress</div>
        <div className="flex flex-wrap gap-2">
          {conceptMasteries.filter((m) => m.masteryScore !== null && m.status === "mastered").length === 0 ? (
            <span className="text-sm text-[var(--muted)]">No mastery data yet — quizzes update the Knowledge Graph.</span>
          ) : (
            conceptMasteries
              .filter((m) => m.status === "mastered")
              .slice(0, 6)
              .map((m) => (
                <Badge key={m.conceptId} tone="green">
                  {conceptById(m.conceptId)?.name ?? m.conceptId} · {m.masteryScore}%
                </Badge>
              ))
          )}
        </div>
      </Card>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs text-[var(--muted)]">Overall accuracy</div>
          <div className="text-2xl font-extrabold">{overall}%</div>
          <div className="mt-2">
            <ProgressBar percent={overall} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--muted)]">Strong chapters</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {strong.length ? strong.map((s) => <Badge key={s.chapter} tone="green">{s.chapter}</Badge>) : <span className="text-sm text-[var(--muted)]">—</span>}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--muted)]">Needs practice</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {weak.length ? weak.map((s) => <Badge key={s.chapter} tone="red">{s.chapter}</Badge>) : <span className="text-sm text-[var(--muted)]">—</span>}
          </div>
        </Card>
      </div>

      <Eyebrow>Recent scores</Eyebrow>
      <Card className="divide-y divide-[var(--border)]">
        {recent.length === 0 && (
          <div className="p-6 text-center text-sm text-[var(--muted)]">No quizzes taken yet.</div>
        )}
        {recent.map((a) => {
          const pct = Math.round((a.score / a.total) * 100);
          return (
            <div key={a.id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="font-medium">{quizTitle(a.quizId)}</div>
                <div className="text-xs text-[var(--muted)]">{new Date(a.submittedAt).toLocaleDateString()}</div>
              </div>
              <Badge tone={pct >= 75 ? "green" : pct >= 50 ? "amber" : "red"}>
                {a.score}/{a.total} · {pct}%
              </Badge>
            </div>
          );
        })}
      </Card>
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="parent">
      <ParentView />
    </AppChrome>
  );
}
