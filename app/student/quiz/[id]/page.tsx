"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";
import { Button, Card, PageShell } from "@/components/ui";
import { useStore, STUDENT_ID } from "@/lib/store";
import { makeId, DIFFICULTY_LABEL } from "@/lib/seed";
import { Attempt } from "@/lib/types";
import { evidenceFromAttempt } from "@/lib/knowledge/evidence";
import { IconClock, IconChevronLeft, IconChevronRight } from "@/components/icons";

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function QuizRunner() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const quizId = params.id;

  const quiz = useStore((s) => s.quizzes.find((q) => q.id === quizId));
  const draft = useStore((s) => s.drafts[quizId]);
  const setDraft = useStore((s) => s.setDraft);
  const clearDraft = useStore((s) => s.clearDraft);
  const addAttempt = useStore((s) => s.addAttempt);
  const ingestLearningEvidence = useStore((s) => s.ingestLearningEvidence);

  const total = quiz?.questions.length ?? 0;
  // Stable fallback start time for a brand-new attempt (before a draft is stored).
  const [mountTime] = useState(() => Date.now());

  const [current, setCurrent] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const submittedRef = useRef(false);

  // The persisted draft is the single source of truth for in-progress answers.
  const startedAt = draft?.startedAt ?? mountTime;
  const answers: number[] =
    draft && draft.answers.length === total ? draft.answers : Array(total).fill(-1);

  // Ensure a draft exists so progress survives a refresh (store write only).
  useEffect(() => {
    if (!quiz) return;
    if (!draft || draft.answers.length !== total) {
      setDraft(quizId, { answers: Array(total).fill(-1), startedAt: mountTime });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz?.id]);

  // Timer tick.
  useEffect(() => {
    if (!quiz?.timeLimitMin) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [quiz?.timeLimitMin]);

  const endsAt = quiz?.timeLimitMin ? startedAt + quiz.timeLimitMin * 60_000 : null;
  const remaining = endsAt ? endsAt - now : null;

  function choose(optIdx: number) {
    if (submittedRef.current) return;
    const next = [...answers];
    next[current] = optIdx;
    setDraft(quizId, { answers: next, startedAt });
  }

  function doSubmit() {
    if (!quiz || submittedRef.current) return;
    submittedRef.current = true;
    const perQuestion = quiz.questions.map((q, i) => ({
      questionId: q.id,
      correct: answers[i] === q.correctIndex,
      chapter: q.chapter,
    }));
    const score = perQuestion.filter((p) => p.correct).length;
    const attempt: Attempt = {
      id: makeId("att"),
      quizId: quiz.id,
      studentId: STUDENT_ID,
      answers,
      score,
      total,
      perQuestion,
      startedAt,
      submittedAt: Date.now(),
    };
    addAttempt(attempt);
    const evidenceRows = evidenceFromAttempt(attempt, quiz, STUDENT_ID);
    if (evidenceRows.length) ingestLearningEvidence(evidenceRows);
    clearDraft(quizId);
    router.replace(`/student/quiz/${quiz.id}/result?attempt=${attempt.id}`);
  }

  // Auto-submit when the timer runs out.
  useEffect(() => {
    if (remaining !== null && remaining <= 0 && !submittedRef.current && answers.length === total && total > 0) {
      doSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  const unanswered = useMemo(
    () => answers.map((a, i) => (a === -1 ? i : -1)).filter((i) => i >= 0),
    [answers]
  );

  if (!quiz) {
    return (
      <PageShell>
        <Card className="p-8 text-center">
          <p className="text-[var(--muted)]">This quiz could not be found.</p>
          <div className="mt-4">
            <Button onClick={() => router.push("/student")}>Back to dashboard</Button>
          </div>
        </Card>
      </PageShell>
    );
  }

  const q = quiz.questions[current];
  const progress = Math.round(((current + 1) / total) * 100);
  const lowTime = remaining !== null && remaining <= 30_000;

  return (
    <PageShell>
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{quiz.title}</h1>
          <p className="mt-0.5 text-[13px] text-[var(--muted)]">
            {quiz.subject} · {quiz.chapter} · {DIFFICULTY_LABEL[quiz.difficulty]}
          </p>
        </div>
        {remaining !== null && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold tabular-nums ring-1 ring-inset ${
              lowTime
                ? "bg-[var(--danger-soft)] text-[var(--danger)] ring-red-200"
                : "bg-[var(--primary-soft)] text-[var(--primary)] ring-[var(--primary-soft-border)]"
            }`}
          >
            <IconClock size={15} /> {fmt(remaining)}
          </span>
        )}
      </div>

      {/* Progress */}
      <div className="mb-4 flex items-center gap-3">
        <span className="whitespace-nowrap text-[13px] font-medium text-[var(--muted)]">
          Question {current + 1} of {total}
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Palette */}
      <div className="mb-5 flex flex-wrap gap-2">
        {quiz.questions.map((_, i) => {
          const answered = answers[i] !== -1;
          const isCurrent = i === current;
          return (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`h-9 w-9 rounded-lg text-sm font-semibold ring-1 ring-inset transition-colors ${
                isCurrent
                  ? "bg-[var(--primary)] text-white ring-[var(--primary)]"
                  : answered
                  ? "bg-[var(--primary-soft)] text-[var(--primary)] ring-[var(--primary-soft-border)]"
                  : "bg-[var(--surface)] text-[var(--muted)] ring-[var(--border)] hover:bg-[var(--surface-2)]"
              }`}
              title={answered ? "Answered" : "Not answered"}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      {/* Question */}
      <Card className="p-6">
        <p className="mb-5 text-[17px] font-medium leading-relaxed">{q.question}</p>
        <div className="space-y-2.5">
          {q.options.map((opt, oi) => {
            const selected = answers[current] === oi;
            return (
              <button
                key={oi}
                onClick={() => choose(oi)}
                className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-all ${
                  selected
                    ? "border-[var(--primary)] bg-[var(--primary-soft)] ring-1 ring-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                }`}
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-md text-xs font-bold transition-colors ${
                    selected
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--surface-2)] text-[var(--muted)]"
                  }`}
                >
                  {String.fromCharCode(65 + oi)}
                </span>
                <span className="text-[var(--foreground)]">{opt}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Nav */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>
          <IconChevronLeft size={16} /> Previous
        </Button>
        <div className="text-[13px] text-[var(--muted)]">
          {total - unanswered.length}/{total} answered
        </div>
        {current < total - 1 ? (
          <Button onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}>
            Next <IconChevronRight size={16} />
          </Button>
        ) : (
          <Button onClick={() => setConfirmOpen(true)}>Submit quiz</Button>
        )}
      </div>

      {current < total - 1 && (
        <div className="mt-4 text-center">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
            Submit quiz early
          </Button>
        </div>
      )}

      {/* Confirm modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[var(--foreground)]/30 p-4 backdrop-blur-sm">
          <Card className="animate-in w-full max-w-md p-6 shadow-[var(--shadow-md)]">
            <h2 className="text-lg font-semibold">Submit this quiz?</h2>
            {unanswered.length > 0 ? (
              <div className="mt-3 rounded-lg bg-[var(--warning-soft)] p-3 text-sm text-[var(--warning)] ring-1 ring-inset ring-amber-200">
                You have <strong>{unanswered.length}</strong> unanswered question
                {unanswered.length === 1 ? "" : "s"}:{" "}
                {unanswered.map((i) => `Q${i + 1}`).join(", ")}. They will be marked wrong.
              </div>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">All questions answered — nicely done.</p>
            )}
            <p className="mt-3 text-xs text-[var(--muted)]">You can&apos;t change answers after submitting.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                Keep working
              </Button>
              <Button onClick={doSubmit}>Submit now</Button>
            </div>
          </Card>
        </div>
      )}
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="student">
      <QuizRunner />
    </AppChrome>
  );
}
