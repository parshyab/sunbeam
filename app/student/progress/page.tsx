"use client";

import { AppChrome } from "@/components/AppChrome";
import { Badge, Card, Eyebrow, PageShell, ProgressBar, SectionTitle } from "@/components/ui";
import { useStore, STUDENT_ID } from "@/lib/store";
import { chapterStats, overallAccuracy } from "@/lib/progress";
import { ChapterStat } from "@/lib/types";

function labelTone(label: ChapterStat["label"]) {
  return label === "Strong" ? "green" : label === "Okay" ? "amber" : "red";
}

function StudentProgress() {
  const attempts = useStore((s) => s.attempts);
  const quizzes = useStore((s) => s.quizzes);

  const stats = chapterStats(attempts, STUDENT_ID);
  const overall = overallAccuracy(attempts, STUDENT_ID);
  const recent = attempts
    .filter((a) => a.studentId === STUDENT_ID)
    .sort((a, b) => b.submittedAt - a.submittedAt)
    .slice(0, 8);

  const quizTitle = (id: string) => quizzes.find((q) => q.id === id)?.title ?? "Quiz";

  return (
    <PageShell>
      <SectionTitle title="My progress" subtitle="See where you're strong and what to practise next." />

      {stats.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--muted)]">
          No attempts yet. Take a quiz from your dashboard to start tracking progress!
        </Card>
      ) : (
        <>
          <Card className="mb-6 flex items-center justify-between p-5">
            <div>
              <div className="text-sm text-[var(--muted)]">Overall accuracy</div>
              <div className="text-3xl font-extrabold">{overall}%</div>
            </div>
            <div className="w-40">
              <ProgressBar percent={overall} />
            </div>
          </Card>

          <Eyebrow>By chapter</Eyebrow>
          <div className="mb-8 grid gap-3">
            {stats.map((s) => (
              <Card key={s.chapter} className="p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-medium">{s.chapter}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-[var(--muted)]">
                      {s.correct}/{s.total} · {s.accuracy}%
                    </span>
                    <Badge tone={labelTone(s.label)}>{s.label}</Badge>
                  </div>
                </div>
                <ProgressBar percent={s.accuracy} />
              </Card>
            ))}
          </div>

          <Eyebrow>Recent attempts</Eyebrow>
          <Card className="divide-y divide-[var(--border)]">
            {recent.map((a) => {
              const pct = Math.round((a.score / a.total) * 100);
              return (
                <div key={a.id} className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <div className="font-medium">{quizTitle(a.quizId)}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {new Date(a.submittedAt).toLocaleString()}
                    </div>
                  </div>
                  <Badge tone={pct >= 75 ? "green" : pct >= 50 ? "amber" : "red"}>
                    {a.score}/{a.total} · {pct}%
                  </Badge>
                </div>
              );
            })}
          </Card>
        </>
      )}
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="student">
      <StudentProgress />
    </AppChrome>
  );
}
