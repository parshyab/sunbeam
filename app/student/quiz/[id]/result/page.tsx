"use client";

import { Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";
import { Badge, Button, Card, Eyebrow, PageShell } from "@/components/ui";
import { useStore, STUDENT_ID } from "@/lib/store";
import { buildPracticeQuiz } from "@/lib/practice";
import { IconRetry, IconTarget, IconChart, IconCheck, IconX } from "@/components/icons";

function Result() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const quizId = params.id;
  const attemptId = search.get("attempt");

  const quiz = useStore((s) => s.quizzes.find((q) => q.id === quizId));
  const attempts = useStore((s) => s.attempts);
  const clearDraft = useStore((s) => s.clearDraft);
  const addQuiz = useStore((s) => s.addQuiz);

  const attempt =
    attempts.find((a) => a.id === attemptId) ??
    attempts
      .filter((a) => a.quizId === quizId && a.studentId === STUDENT_ID)
      .sort((a, b) => b.submittedAt - a.submittedAt)[0];

  if (!quiz || !attempt) {
    return (
      <PageShell>
        <Card className="p-8 text-center">
          <p className="text-[var(--muted)]">No result to show.</p>
          <div className="mt-4">
            <Button onClick={() => router.push("/student")}>Back to dashboard</Button>
          </div>
        </Card>
      </PageShell>
    );
  }

  const percent = Math.round((attempt.score / attempt.total) * 100);
  const ring = percent >= 75 ? "text-[var(--success)]" : percent >= 50 ? "text-[var(--warning)]" : "text-[var(--danger)]";
  const track = percent >= 75 ? "#15803d" : percent >= 50 ? "#b45309" : "#b91c1c";
  const msg =
    percent >= 80 ? "Excellent work." : percent >= 50 ? "Good effort — keep going." : "Let's practise this topic.";
  const circ = 2 * Math.PI * 42;

  function retry() {
    clearDraft(quiz!.id);
    router.push(`/student/quiz/${quiz!.id}`);
  }
  function practice() {
    const p = buildPracticeQuiz(attempts, STUDENT_ID);
    addQuiz(p);
    router.push(`/student/quiz/${p.id}`);
  }

  return (
    <PageShell>
      <Card className="mb-6 p-6">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
          {/* Score ring */}
          <div className="relative grid h-28 w-28 shrink-0 place-items-center">
            <svg width="112" height="112" viewBox="0 0 100 100" className="-rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="var(--surface-2)" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke={track}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ - (circ * percent) / 100}
              />
            </svg>
            <div className={`absolute text-center ${ring}`}>
              <div className="text-2xl font-bold leading-none">{percent}%</div>
            </div>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <div className="text-[13px] text-[var(--muted)]">{quiz.title}</div>
            <div className="mt-0.5 text-xl font-semibold">
              {attempt.score} / {attempt.total} correct
            </div>
            <p className="mt-0.5 text-sm text-[var(--muted)]">{msg}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Button onClick={retry}>
                <IconRetry size={16} /> Retry
              </Button>
              <Button variant="secondary" onClick={practice}>
                <IconTarget size={16} /> Practice weak topic
              </Button>
              <Button variant="ghost" onClick={() => router.push("/student/progress")}>
                <IconChart size={16} /> View progress
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Eyebrow>Question review</Eyebrow>
      <div className="space-y-3">
        {quiz.questions.map((q, i) => {
          const chosen = attempt.answers[i];
          const correct = chosen === q.correctIndex;
          return (
            <Card key={q.id} className="overflow-hidden p-0">
              <div className="flex items-start gap-3 p-4">
                <span
                  className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                    correct ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--danger-soft)] text-[var(--danger)]"
                  }`}
                >
                  {correct ? <IconCheck size={14} /> : <IconX size={14} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <p className="font-medium">
                      <span className="text-[var(--muted)]">Q{i + 1}. </span>
                      {q.question}
                    </p>
                    <Badge tone={correct ? "green" : "red"}>{correct ? "Correct" : "Wrong"}</Badge>
                  </div>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oi) => {
                      const isCorrect = oi === q.correctIndex;
                      const isChosen = oi === chosen;
                      let cls = "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]";
                      if (isCorrect) cls = "border-green-200 bg-[var(--success-soft)] text-[var(--success)]";
                      else if (isChosen) cls = "border-red-200 bg-[var(--danger-soft)] text-[var(--danger)]";
                      return (
                        <div
                          key={oi}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${cls}`}
                        >
                          <span className="font-semibold">{String.fromCharCode(65 + oi)}</span>
                          <span className="flex-1 text-[var(--foreground)]">{opt}</span>
                          {isCorrect && <span className="text-xs font-semibold">Correct answer</span>}
                          {isChosen && !isCorrect && <span className="text-xs font-semibold">Your answer</span>}
                        </div>
                      );
                    })}
                  </div>
                  {chosen === -1 && (
                    <p className="mt-2 text-xs font-medium text-[var(--warning)]">You didn&apos;t answer this one.</p>
                  )}
                  <p className="mt-3 rounded-lg bg-[var(--primary-soft)] px-3 py-2 text-sm text-[var(--primary)]">
                    <strong className="font-semibold">Why:</strong> {q.explanation}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="student">
      <Suspense fallback={<PageShell>Loading…</PageShell>}>
        <Result />
      </Suspense>
    </AppChrome>
  );
}
