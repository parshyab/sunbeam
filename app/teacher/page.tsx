"use client";

import { useStore } from "@/lib/store";
import { AppChrome } from "@/components/AppChrome";
import { Badge, Button, Card, Eyebrow, LinkButton, PageShell, SectionTitle } from "@/components/ui";
import { Toggle } from "@/components/Toggle";
import { DIFFICULTY_LABEL } from "@/lib/seed";
import { useToast } from "@/components/Toast";
import { useRouter } from "next/navigation";
import { IconPlus, IconAlert, IconEdit, IconTrash } from "@/components/icons";
import { approvedConcepts, approvedRelationships } from "@/lib/knowledge/curriculum";

function TeacherDashboard() {
  const router = useRouter();
  const allQuizzes = useStore((s) => s.quizzes);
  const quizzes = allQuizzes.filter((q) => !q.practice);
  const attempts = useStore((s) => s.attempts);
  const alerts = useStore((s) => s.alerts);
  const clearAlert = useStore((s) => s.clearAlert);
  const updateQuiz = useStore((s) => s.updateQuiz);
  const deleteQuiz = useStore((s) => s.deleteQuiz);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const push = useToast((s) => s.push);

  const attemptsFor = (quizId: string) => attempts.filter((a) => a.quizId === quizId).length;

  return (
    <PageShell>
      <div className="flex items-start justify-between gap-4">
        <SectionTitle title="Teacher dashboard" subtitle="Create, assign and track quizzes for Class 8A." />
        <LinkButton href="/teacher/quizzes/new">
          <IconPlus size={16} /> New quiz
        </LinkButton>
      </div>

      {alerts.length > 0 && (
        <Card className="mb-5 border-red-200 bg-[var(--danger-soft)] p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--danger)]">
            <IconAlert size={17} /> Wellbeing alerts from the AI tutor
          </div>
          <ul className="space-y-2">
            {alerts.map((a) => (
              <li
                key={a.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-red-100 bg-[var(--surface)] p-3 text-sm"
              >
                <div>
                  <span className="font-semibold">{a.studentName}</span> may be upset — please check in.
                  <div className="mt-0.5 text-xs text-[var(--muted)]">“{a.message}”</div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => clearAlert(a.id)}>
                  Dismiss
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mb-6 p-5">
        <Eyebrow>AI &amp; exam controls</Eyebrow>
        <div className="grid gap-4 sm:grid-cols-2">
          <Toggle
            checked={settings.aiEnabled}
            onChange={(v) => {
              setSettings({ aiEnabled: v });
              push(v ? "AI tutor enabled for the class" : "AI tutor turned off", v ? "success" : "warning");
            }}
            label="AI tutor available to students"
            description="Master switch for the whole class. Students also need parent consent."
          />
          <Toggle
            checked={settings.whiteboardEnabled ?? true}
            onChange={(v) => {
              setSettings({ whiteboardEnabled: v });
              push(v ? "AI Whiteboard enabled" : "AI Whiteboard disabled", v ? "success" : "warning");
            }}
            label="AI Whiteboard available to students"
            description="Interactive visual lessons with voice. Still respects test mode and parent consent."
          />
          <Toggle
            checked={settings.testMode}
            onChange={(v) => {
              setSettings({ testMode: v });
              push(v ? "Test mode ON — AI tutor locked" : "Test mode OFF", v ? "warning" : "info");
            }}
            label="Test mode"
            description="During tests, the AI tutor is disabled for everyone."
          />
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <Eyebrow>Curriculum knowledge graph</Eyebrow>
        <p className="mb-2 text-sm text-[var(--muted)]">
          {approvedConcepts().length} approved concepts · {approvedRelationships().length} relationships · Class 8
          NCERT-aligned.
        </p>
        <p className="text-xs text-[var(--muted-2)]">
          Student mastery updates from quiz and whiteboard concept checks. AI-generated relationships require teacher
          approval before inclusion (all seed data is pre-approved).
        </p>
      </Card>

      <Eyebrow>Quizzes</Eyebrow>
      <div className="grid gap-3">
        {quizzes.length === 0 && (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">
            No quizzes yet. Create your first one.
          </Card>
        )}
        {quizzes.map((q) => (
          <Card key={q.id} interactive className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{q.title}</span>
                {q.status === "assigned" ? (
                  <Badge tone="green">Assigned</Badge>
                ) : (
                  <Badge tone="amber">Draft</Badge>
                )}
              </div>
              <div className="mt-1 text-sm text-[var(--muted)]">
                {q.subject} · {q.chapter} · {DIFFICULTY_LABEL[q.difficulty]} · {q.questions.length} questions
                {q.timeLimitMin ? ` · ${q.timeLimitMin} min` : ""}
              </div>
              <div className="mt-1 text-xs text-[var(--muted)]">
                {attemptsFor(q.id)} attempt{attemptsFor(q.id) === 1 ? "" : "s"}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {q.status === "draft" && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    updateQuiz(q.id, { status: "assigned" });
                    push(`"${q.title}" assigned to Class 8A`, "success");
                  }}
                >
                  Assign to 8A
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => router.push(`/teacher/quizzes/new?edit=${q.id}`)}
              >
                <IconEdit size={15} /> Edit
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  if (confirm(`Delete "${q.title}"? This cannot be undone.`)) {
                    deleteQuiz(q.id);
                    push("Quiz deleted", "warning");
                  }
                }}
              >
                <IconTrash size={15} /> Delete
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="teacher">
      <TeacherDashboard />
    </AppChrome>
  );
}
