"use client";

import { useRouter } from "next/navigation";
import { Badge, Button, Card } from "@/components/ui";
import type { CurriculumConcept, LearningEvidence, StudentConceptMastery } from "@/lib/knowledge/types";
import { conceptById } from "@/lib/knowledge/curriculum";
import { buildPracticeQuiz } from "@/lib/practice";
import { useStore, STUDENT_ID } from "@/lib/store";

const STATUS_LABEL: Record<string, { label: string; tone: "green" | "blue" | "amber" | "red" | "indigo" | "gray" }> = {
  mastered: { label: "Mastered", tone: "green" },
  learning: { label: "Learning", tone: "blue" },
  needs_practice: { label: "Needs practice", tone: "amber" },
  learning_gap: { label: "Learning gap", tone: "red" },
  revision: { label: "Revision", tone: "indigo" },
  not_started: { label: "Not assessed", tone: "gray" },
};

export function ConceptDetailPanel({
  concept,
  mastery,
  evidence,
  prerequisiteIds,
  relatedIds,
  gapReason,
  onClose,
}: {
  concept: CurriculumConcept;
  mastery: StudentConceptMastery | null;
  evidence: LearningEvidence[];
  prerequisiteIds: string[];
  relatedIds: string[];
  gapReason?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const addQuiz = useStore((s) => s.addQuiz);
  const attempts = useStore((s) => s.attempts);
  const ui = mastery ? STATUS_LABEL[mastery.uiStatus] : STATUS_LABEL.not_started;

  const wbQuery = new URLSearchParams({
    conceptId: concept.id,
    subject: concept.subject,
    chapter: concept.chapter,
    title: concept.name,
  });

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] p-4">
        <div>
          <h2 className="text-lg font-semibold">{concept.name}</h2>
          <p className="text-xs text-[var(--muted)]">
            {concept.subject} · {concept.chapter}
          </p>
        </div>
        <button type="button" onClick={onClose} className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
          Close
        </button>
      </div>
      <div className="scroll-slim flex-1 space-y-4 overflow-y-auto p-4">
        <StatusBadge ui={ui} mastery={mastery} />
        <p className="text-sm leading-relaxed text-[var(--muted)]">{concept.description}</p>
        {gapReason && (
          <div className="rounded-lg border border-amber-200 bg-[var(--warning-soft)] p-3 text-sm text-[var(--warning)]">
            {gapReason}
          </div>
        )}
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-2)]">Evidence</h3>
          {evidence.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Not enough assessments yet.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {evidence.slice(0, 6).map((e) => (
                <li key={e.id}>
                  {e.activityType}: {e.score}/{e.maximumScore} · {new Date(e.createdAt).toLocaleDateString()}
                </li>
              ))}
            </ul>
          )}
        </div>
        {prerequisiteIds.length > 0 && (
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-2)]">Prerequisites</h3>
            <div className="flex flex-wrap gap-1">
              {prerequisiteIds.map((id) => (
                <Badge key={id} tone="gray">
                  {conceptById(id)?.name ?? id}
                </Badge>
              ))}
            </div>
          </div>
        )}
        {relatedIds.length > 0 && (
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-2)]">Related</h3>
            <div className="flex flex-wrap gap-1">
              {relatedIds.map((id) => (
                <Badge key={id} tone="indigo">
                  {conceptById(id)?.name ?? id}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="grid gap-2 border-t border-[var(--border)] p-4">
        <Button variant="secondary" onClick={() => router.push(`/student/ask?chapter=${encodeURIComponent(concept.chapter)}`)}>
          Learn with AI Teacher
        </Button>
        <Button onClick={() => router.push(`/student/whiteboard?${wbQuery.toString()}`)}>Open AI Whiteboard</Button>
        <Button
          variant="secondary"
          onClick={() => {
            const quiz = buildPracticeQuiz(attempts, STUDENT_ID);
            addQuiz({ ...quiz, title: `Practice — ${concept.name}`, chapter: concept.chapter, subject: concept.subject });
            router.push(`/student/quiz/${quiz.id}`);
          }}
        >
          Practise this concept
        </Button>
      </div>
    </Card>
  );
}

function StatusBadge({
  ui,
  mastery,
}: {
  ui: { label: string; tone: "green" | "blue" | "amber" | "red" | "indigo" | "gray" };
  mastery: StudentConceptMastery | null;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={ui.tone}>{ui.label}</Badge>
      {mastery?.masteryScore !== null && mastery?.masteryScore !== undefined && (
        <span className="text-sm font-semibold">{mastery.masteryScore}% mastery</span>
      )}
      <span className="sr-only">Status: {ui.label}</span>
    </div>
  );
}