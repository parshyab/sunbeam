"use client";

import { AppChrome } from "@/components/AppChrome";
import { Badge, Card, PageShell, SectionTitle } from "@/components/ui";
import { useStore, CLASSMATES } from "@/lib/store";
import { IconAlert } from "@/components/icons";

function pctColor(pct: number | null) {
  if (pct === null) return "text-gray-300";
  if (pct >= 75) return "text-green-600";
  if (pct >= 50) return "text-amber-600";
  return "text-red-600";
}

function TeacherClass() {
  const quizzes = useStore((s) => s.quizzes).filter((q) => q.status === "assigned" && !q.practice);
  const attempts = useStore((s) => s.attempts);

  // best attempt % for a student on a quiz
  const best = (studentId: string, quizId: string): number | null => {
    const a = attempts.filter((x) => x.studentId === studentId && x.quizId === quizId);
    if (!a.length) return null;
    const b = a.reduce((m, x) => (x.score / x.total > m.score / m.total ? x : m));
    return Math.round((b.score / b.total) * 100);
  };

  const studentAvg = (studentId: string): number | null => {
    const vals = quizzes.map((q) => best(studentId, q.id)).filter((v): v is number => v !== null);
    if (!vals.length) return null;
    return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
  };

  const quizAvg = (quizId: string): number | null => {
    const vals = CLASSMATES.map((c) => best(c.id, quizId)).filter((v): v is number => v !== null);
    if (!vals.length) return null;
    return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
  };

  const struggling = CLASSMATES.filter((c) => {
    const avg = studentAvg(c.id);
    return avg !== null && avg < 50;
  });

  return (
    <PageShell>
      <SectionTitle title="Class 8A performance" subtitle="Best score per student across assigned quizzes." />

      {struggling.length > 0 && (
        <Card className="mb-5 flex items-start gap-2.5 border-red-200 bg-[var(--danger-soft)] p-4 text-sm text-[var(--danger)]">
          <span className="mt-0.5 shrink-0">
            <IconAlert size={17} />
          </span>
          <span>
            <strong>{struggling.map((s) => s.name).join(", ")}</strong>{" "}
            {struggling.length === 1 ? "is" : "are"} averaging under 50%. Consider extra support or easier
            practice sets.
          </span>
        </Card>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left">
              <th className="p-3 font-semibold">Student</th>
              {quizzes.map((q) => (
                <th key={q.id} className="p-3 text-center font-semibold">
                  <div className="max-w-[120px] truncate" title={q.title}>
                    {q.title}
                  </div>
                </th>
              ))}
              <th className="p-3 text-center font-semibold">Average</th>
              <th className="p-3 text-center font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {CLASSMATES.map((c) => {
              const avg = studentAvg(c.id);
              const isStruggling = avg !== null && avg < 50;
              return (
                <tr key={c.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="p-3 font-medium">{c.name}</td>
                  {quizzes.map((q) => {
                    const p = best(c.id, q.id);
                    return (
                      <td key={q.id} className={`p-3 text-center font-semibold tabular-nums ${pctColor(p)}`}>
                        {p === null ? "—" : `${p}%`}
                      </td>
                    );
                  })}
                  <td className={`p-3 text-center font-bold tabular-nums ${pctColor(avg)}`}>
                    {avg === null ? "—" : `${avg}%`}
                  </td>
                  <td className="p-3 text-center">
                    {avg === null ? (
                      <Badge tone="gray">No attempts</Badge>
                    ) : isStruggling ? (
                      <Badge tone="red">Struggling</Badge>
                    ) : (
                      <Badge tone="green">On track</Badge>
                    )}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-[var(--surface-2)]">
              <td className="p-3 font-semibold">Quiz average</td>
              {quizzes.map((q) => {
                const a = quizAvg(q.id);
                return (
                  <td key={q.id} className={`p-3 text-center font-semibold tabular-nums ${pctColor(a)}`}>
                    {a === null ? "—" : `${a}%`}
                  </td>
                );
              })}
              <td className="p-3" />
              <td className="p-3" />
            </tr>
          </tbody>
        </table>
      </Card>

      {quizzes.length === 0 && (
        <p className="mt-4 text-center text-sm text-[var(--muted)]">
          No assigned quizzes yet — assign one from the dashboard to populate this table.
        </p>
      )}
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="teacher">
      <TeacherClass />
    </AppChrome>
  );
}
