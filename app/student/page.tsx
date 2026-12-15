"use client";

import { useRouter } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";
import { Badge, Card, Eyebrow, PageShell, SectionTitle } from "@/components/ui";
import { useStore, STUDENT_ID } from "@/lib/store";
import { DIFFICULTY_LABEL } from "@/lib/seed";
import { buildPracticeQuiz, buildRevisionQuiz } from "@/lib/practice";
import { chapterStats } from "@/lib/progress";
import { IconTarget, IconBook, IconPlay, IconRetry, IconArrowRight } from "@/components/icons";

function StudentDashboard() {
  const router = useRouter();
  const quizzes = useStore((s) => s.quizzes);
  const attempts = useStore((s) => s.attempts);
  const addQuiz = useStore((s) => s.addQuiz);

  const assigned = quizzes.filter((q) => q.status === "assigned" && !q.practice);
  const myAttempts = attempts.filter((a) => a.studentId === STUDENT_ID);
  const bestFor = (quizId: string) => {
    const a = myAttempts.filter((x) => x.quizId === quizId);
    if (!a.length) return null;
    return a.reduce((m, x) => (x.score / x.total > m.score / m.total ? x : m));
  };

  const stats = chapterStats(attempts, STUDENT_ID);
  const weakest = stats[0];

  const startPractice = () => {
    const quiz = buildPracticeQuiz(attempts, STUDENT_ID);
    addQuiz(quiz);
    router.push(`/student/quiz/${quiz.id}`);
  };
  const startRevision = () => {
    const quiz = buildRevisionQuiz(attempts, STUDENT_ID);
    addQuiz(quiz);
    router.push(`/student/quiz/${quiz.id}`);
  };

  return (
    <PageShell>
      <SectionTitle title="Welcome back, Aarav" subtitle="Here is your plan for today." />

      <Eyebrow>Today&apos;s plan</Eyebrow>
      <div className="mb-8 grid gap-3">
        {assigned.length === 0 && (
          <Card className="p-6 text-center text-sm text-[var(--muted)]">
            No quizzes assigned right now. Try a practice set below.
          </Card>
        )}
        {assigned.map((q) => {
          const best = bestFor(q.id);
          return (
            <button key={q.id} onClick={() => router.push(`/student/quiz/${q.id}`)} className="text-left">
              <Card interactive className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3.5">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
                    {best ? <IconRetry size={18} /> : <IconPlay size={18} />}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{q.title}</span>
                      {best && (
                        <Badge tone={best.score / best.total >= 0.5 ? "green" : "red"}>
                          Best {best.score}/{best.total}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-0.5 text-[13px] text-[var(--muted)]">
                      {q.subject} · {q.chapter} · {DIFFICULTY_LABEL[q.difficulty]} · {q.questions.length} questions
                      {q.timeLimitMin ? ` · ${q.timeLimitMin} min` : ""}
                    </div>
                  </div>
                </div>
                <span className="text-[var(--muted-2)]">
                  <IconArrowRight size={18} />
                </span>
              </Card>
            </button>
          );
        })}
      </div>

      <Eyebrow>Keep improving</Eyebrow>
      <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={startPractice} className="text-left">
          <Card interactive className="flex h-full flex-col p-5">
            <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
              <IconTarget size={20} />
            </span>
            <div className="text-[15px] font-semibold">Practice your weak topic</div>
            <p className="mt-1 flex-1 text-[13px] leading-relaxed text-[var(--muted)]">
              {weakest
                ? `Your weakest chapter is ${weakest.chapter} (${weakest.accuracy}%). We'll pick 5 adaptive questions.`
                : "A 5-question adaptive set. Difficulty adapts to your last score."}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)]">
              Start practice <IconArrowRight size={15} />
            </div>
          </Card>
        </button>

        <button onClick={startRevision} className="text-left">
          <Card interactive className="flex h-full flex-col p-5">
            <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
              <IconBook size={20} />
            </span>
            <div className="text-[15px] font-semibold">Quick revision</div>
            <p className="mt-1 flex-1 text-[13px] leading-relaxed text-[var(--muted)]">
              A short mixed set across the chapters you&apos;ve studied. Great before a test.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)]">
              Start revision <IconArrowRight size={15} />
            </div>
          </Card>
        </button>
      </div>
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="student">
      <StudentDashboard />
    </AppChrome>
  );
}
