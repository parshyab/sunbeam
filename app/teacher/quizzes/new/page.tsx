"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";
import { Badge, Button, Card, PageShell, SectionTitle, inputCls, selectCls } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useStore } from "@/lib/store";
import { CHAPTERS, DIFFICULTIES, DIFFICULTY_LABEL, makeId } from "@/lib/seed";
import { Difficulty, Question, Quiz, Subject } from "@/lib/types";
import { IconSparkles, IconRetry, IconTrash } from "@/components/icons";

function Builder() {
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get("edit");

  const quizzes = useStore((s) => s.quizzes);
  const addQuiz = useStore((s) => s.addQuiz);
  const updateQuiz = useStore((s) => s.updateQuiz);
  const push = useToast((s) => s.push);

  // Resolve the quiz being edited once (store is already hydrated here).
  const editing = useMemo(() => quizzes.find((q) => q.id === editId) ?? null, [quizzes, editId]);

  // Initialise straight from the quiz being edited (lazy initialisers run once).
  const [subject, setSubject] = useState<Subject>(() => editing?.subject ?? "Maths");
  const [chapter, setChapter] = useState<string>(() => editing?.chapter ?? CHAPTERS.Maths[0]);
  const [difficulty, setDifficulty] = useState<Difficulty>(() => editing?.difficulty ?? "easy");
  const [count, setCount] = useState<5 | 10>(() => ((editing?.questions.length ?? 0) >= 10 ? 10 : 5));
  const [notes, setNotes] = useState("");
  const [timeLimit, setTimeLimit] = useState<number>(() => editing?.timeLimitMin ?? 5);

  const [questions, setQuestions] = useState<Question[]>(() => editing?.questions ?? []);
  const [title, setTitle] = useState(() => editing?.title ?? "");
  const [loading, setLoading] = useState(false);
  const [regenIdx, setRegenIdx] = useState<number | null>(null);

  function changeSubject(next: Subject) {
    setSubject(next);
    // Keep the chapter valid for the newly chosen subject.
    if (!CHAPTERS[next].includes(chapter)) setChapter(CHAPTERS[next][0]);
  }

  const defaultTitle = () => `${chapter} — ${DIFFICULTY_LABEL[difficulty]} Quiz`;

  async function generate() {
    setLoading(true);
    try {
      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, chapter, difficulty, count, notes }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.questions)) {
        throw new Error(data.error || "Generation failed");
      }
      setQuestions(data.questions as Question[]);
      if (!title) setTitle(defaultTitle());
      push(data.source === "ai" ? "AI-generated questions" : "Loaded from question bank", data.source === "ai" ? "success" : "info");
    } catch {
      push("Couldn't generate. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function regenerateOne(idx: number) {
    setRegenIdx(idx);
    try {
      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, chapter, difficulty, count: 1, notes }),
      });
      const data = await res.json();
      const fresh = (data.questions as Question[])?.[0];
      if (fresh) {
        setQuestions((qs) => qs.map((q, i) => (i === idx ? { ...fresh, id: q.id } : q)));
        push(data.source === "ai" ? "Question regenerated (AI)" : "Question regenerated (bank)", "info");
      } else {
        push("Couldn't regenerate that question.", "error");
      }
    } catch {
      push("Couldn't regenerate that question.", "error");
    } finally {
      setRegenIdx(null);
    }
  }

  function patchQuestion(idx: number, patch: Partial<Question>) {
    setQuestions((qs) => qs.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  }
  function patchOption(idx: number, optIdx: number, value: string) {
    setQuestions((qs) =>
      qs.map((q, i) => {
        if (i !== idx) return q;
        const options = [...q.options] as [string, string, string, string];
        options[optIdx] = value;
        return { ...q, options };
      })
    );
  }
  function removeQuestion(idx: number) {
    setQuestions((qs) => qs.filter((_, i) => i !== idx));
  }

  function save(status: "draft" | "assigned") {
    if (questions.length === 0) {
      push("Generate some questions first.", "warning");
      return;
    }
    const finalTitle = title.trim() || defaultTitle();
    if (editing) {
      updateQuiz(editing.id, {
        title: finalTitle,
        subject,
        chapter,
        difficulty,
        questions,
        timeLimitMin: timeLimit || undefined,
        status,
      });
      push(status === "assigned" ? "Quiz assigned to 8A" : "Draft saved", "success");
    } else {
      const quiz: Quiz = {
        id: makeId("quiz"),
        title: finalTitle,
        subject,
        chapter,
        difficulty,
        questions,
        timeLimitMin: timeLimit || undefined,
        assignedTo: "8A",
        status,
        createdAt: Date.now(),
      };
      addQuiz(quiz);
      push(status === "assigned" ? "Quiz created & assigned to 8A" : "Draft saved", "success");
    }
    router.push("/teacher");
  }

  const textareaCls = `${inputCls} h-auto min-h-[5.5rem] resize-y py-2`;

  return (
    <PageShell>
      <SectionTitle
        title={editing ? "Edit quiz" : "Create a quiz"}
        subtitle="Pick a topic, generate questions with AI (falls back to the bank), then review & assign."
      />

      <Card className="mb-6 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Subject</span>
            <select className={selectCls} value={subject} onChange={(e) => changeSubject(e.target.value as Subject)}>
              <option value="Maths">Maths</option>
              <option value="Science">Science</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Chapter</span>
            <select className={selectCls} value={chapter} onChange={(e) => setChapter(e.target.value)}>
              {CHAPTERS[subject].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Difficulty</span>
            <select
              className={selectCls}
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABEL[d]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Number of questions</span>
            <div className="flex gap-2">
              {[5, 10].map((n) => (
                <button
                  key={n}
                  onClick={() => setCount(n as 5 | 10)}
                  className={`flex h-10 flex-1 items-center justify-center rounded-lg border px-3 text-sm font-medium transition-colors ${
                    count === n
                      ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]"
                      : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-2)]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </label>
        </div>

        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium">
            Paste notes to base questions on <span className="font-normal text-[var(--muted)]">(optional)</span>
          </span>
          <textarea
            className={textareaCls}
            placeholder="e.g. Focus on additive inverse and reciprocals; include one word problem…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <span className="font-medium">Time limit</span>
            <input
              type="number"
              min={0}
              max={60}
              value={timeLimit}
              onChange={(e) => setTimeLimit(Number(e.target.value))}
              className={`${inputCls} w-20`}
            />
            <span className="text-[var(--muted)]">min (0 = none)</span>
          </label>
          <div className="flex-1" />
          <Button onClick={generate} disabled={loading}>
            <IconSparkles size={16} />
            {loading ? "Generating…" : questions.length ? "Regenerate all" : "Generate"}
          </Button>
        </div>
      </Card>

      {questions.length > 0 && (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <label className="block flex-1">
              <span className="mb-1 block text-sm font-medium">Quiz title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={defaultTitle()}
                className={inputCls}
              />
            </label>
            <Badge tone="indigo">{questions.length} questions</Badge>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => (
              <Card key={q.id} className="p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--primary)]">Question {idx + 1}</span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => regenerateOne(idx)}
                      disabled={regenIdx === idx}
                    >
                      <IconRetry size={15} /> {regenIdx === idx ? "…" : "Regenerate"}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => removeQuestion(idx)}>
                      <IconTrash size={15} /> Delete
                    </Button>
                  </div>
                </div>

                <textarea
                  value={q.question}
                  onChange={(e) => patchQuestion(idx, { question: e.target.value })}
                  className={`${textareaCls} mb-3`}
                  rows={2}
                />

                <div className="space-y-2">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${q.id}`}
                        checked={q.correctIndex === oi}
                        onChange={() => patchQuestion(idx, { correctIndex: oi })}
                        title="Mark as correct answer"
                        className="h-4 w-4 accent-indigo-600"
                      />
                      <input
                        value={opt}
                        onChange={(e) => patchOption(idx, oi, e.target.value)}
                        className={`h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/40 ${
                          q.correctIndex === oi
                            ? "border-green-300 bg-[var(--success-soft)]"
                            : "border-[var(--border-strong)] bg-[var(--surface)]"
                        }`}
                      />
                      {q.correctIndex === oi && <Badge tone="green">Correct</Badge>}
                    </div>
                  ))}
                </div>

                <label className="mt-3 block">
                  <span className="mb-1 block text-xs font-medium text-[var(--muted)]">Explanation</span>
                  <textarea
                    value={q.explanation}
                    onChange={(e) => patchQuestion(idx, { explanation: e.target.value })}
                    rows={2}
                    className={textareaCls}
                  />
                </label>
                <label className="mt-2 block">
                  <span className="mb-1 block text-xs font-medium text-[var(--muted)]">Hint</span>
                  <input
                    value={q.hint}
                    onChange={(e) => patchQuestion(idx, { hint: e.target.value })}
                    className={inputCls}
                  />
                </label>
              </Card>
            ))}
          </div>

          <div className="sticky bottom-4 mt-6 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-[var(--shadow-md)] backdrop-blur">
            <Button variant="secondary" onClick={() => save("draft")}>
              Save draft
            </Button>
            <Button onClick={() => save("assigned")}>Assign to Class 8A</Button>
          </div>
        </>
      )}
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="teacher">
      <Suspense fallback={<PageShell>Loading…</PageShell>}>
        <Builder />
      </Suspense>
    </AppChrome>
  );
}
