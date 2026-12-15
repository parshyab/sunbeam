"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { ConceptDetailPanel } from "@/components/knowledge/ConceptDetailPanel";
import { Badge, Card, PageShell, SectionTitle, inputCls, selectCls } from "@/components/ui";
import { CHAPTERS, SUBJECTS } from "@/lib/seed";
import { useStore, STUDENT_ID } from "@/lib/store";
import type { Subject } from "@/lib/types";
import { approvedConcepts, approvedRelationships } from "@/lib/knowledge/curriculum";
import { overviewMetrics, detectLearningGaps, prerequisiteIds, relatedConceptIds } from "@/lib/knowledge/gaps";
import { bootstrapKnowledgeFromAttempts } from "@/lib/knowledge/bootstrap";
import { conceptById } from "@/lib/knowledge/curriculum";

const KnowledgeGraphView = dynamic(
  () => import("@/components/knowledge/KnowledgeGraphView").then((m) => m.KnowledgeGraphView),
  { ssr: false, loading: () => <div className="h-[520px] animate-pulse rounded-xl bg-[var(--surface-2)]" /> }
);

export default function KnowledgeGraphPage() {
  const attempts = useStore((s) => s.attempts);
  const quizzes = useStore((s) => s.quizzes);
  const learningEvidence = useStore((s) => s.learningEvidence);
  const conceptMasteries = useStore((s) => s.conceptMasteries);
  const recommendations = useStore((s) => s.recommendations);
  const ingestLearningEvidence = useStore((s) => s.ingestLearningEvidence);
  const setRecommendations = useStore((s) => s.setRecommendations);

  const [subject, setSubject] = useState<Subject>("Maths");
  const [chapter, setChapter] = useState<string>(CHAPTERS.Maths[0]);
  const [search, setSearch] = useState("");
  const [listView, setListView] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const slice = bootstrapKnowledgeFromAttempts(STUDENT_ID, attempts, quizzes, {
      learningEvidence,
      conceptMasteries,
      masteryHistory: [],
      recommendations,
    });
    const newEv = slice.learningEvidence.filter((e) => !learningEvidence.some((x) => x.id === e.id));
    if (newEv.length) ingestLearningEvidence(newEv);
    if (slice.recommendations.length) setRecommendations(slice.recommendations);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, quizzes]);

  const concepts = useMemo(
    () => approvedConcepts().filter((c) => c.subject === subject && c.chapter === chapter),
    [subject, chapter]
  );
  const relationships = useMemo(
    () =>
      approvedRelationships().filter(
        (r) => concepts.some((c) => c.id === r.sourceConceptId || c.id === r.targetConceptId)
      ),
    [concepts]
  );

  const masteries = conceptMasteries.filter((m) => m.studentId === STUDENT_ID);
  const overview = overviewMetrics(masteries);
  const topRec = recommendations.find((r) => r.status === "active");
  const selectedConcept = selectedId ? conceptById(selectedId) : null;
  const selectedMastery = selectedId ? masteries.find((m) => m.conceptId === selectedId) ?? null : null;
  const gap = selectedId ? detectLearningGaps(STUDENT_ID, selectedId, masteries) : null;

  const shellCls = fullscreen ? "fixed inset-0 z-50 flex flex-col bg-[var(--background)] p-4" : "";

  return (
    <AppChrome role="student">
      <PageShell>
        <div className={shellCls}>
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <SectionTitle
              className="mb-0"
              title="Your Knowledge Graph"
              subtitle="See what you know, discover your learning gaps and find your next step."
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm"
                onClick={() => setListView((v) => !v)}
              >
                {listView ? "Graph view" : "List view"}
              </button>
              <button
                type="button"
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm"
                onClick={() => setFullscreen((f) => !f)}
              >
                {fullscreen ? "Exit fullscreen" : "Fullscreen"}
              </button>
            </div>
          </div>

          <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium">Subject</span>
              <select className={selectCls} value={subject} onChange={(e) => setSubject(e.target.value as Subject)}>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium">Chapter</span>
              <select
                className={selectCls}
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
              >
                {CHAPTERS[subject].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-medium">Search concepts</span>
              <input className={inputCls} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" />
            </label>
          </Card>

          <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Metric label="Overall mastery" value={overview.overallMastery !== null ? `${overview.overallMastery}%` : "—"} />
            <Metric label="Mastered" value={String(overview.mastered)} />
            <Metric label="In progress" value={String(overview.inProgress)} />
            <Metric label="Needs attention" value={String(overview.needsAttention)} />
            <Metric label="Revision" value={String(overview.revision)} />
            <Metric
              label="Recommended next"
              value={topRec ? conceptById(topRec.conceptId)?.name ?? "—" : "Complete a quiz"}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <div>
              {listView ? (
                <Card className="divide-y divide-[var(--border)]">
                  {concepts.map((c) => {
                    const m = masteries.find((x) => x.conceptId === c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className="flex w-full items-center justify-between p-3 text-left hover:bg-[var(--surface-2)]"
                        onClick={() => setSelectedId(c.id)}
                      >
                        <span className="font-medium">{c.name}</span>
                        <Badge tone="gray">{m?.masteryScore ?? "N/A"}%</Badge>
                      </button>
                    );
                  })}
                </Card>
              ) : (
                <KnowledgeGraphView
                  concepts={concepts}
                  relationships={relationships}
                  masteries={masteries}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  search={search}
                />
              )}
            </div>
            {selectedConcept && (
              <ConceptDetailPanel
                concept={selectedConcept}
                mastery={selectedMastery}
                evidence={learningEvidence.filter((e) => e.conceptId === selectedConcept.id)}
                prerequisiteIds={prerequisiteIds(selectedConcept.id)}
                relatedIds={relatedConceptIds(selectedConcept.id)}
                gapReason={gap?.reason}
                onClose={() => setSelectedId(null)}
              />
            )}
          </div>
        </div>
      </PageShell>
    </AppChrome>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-3">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </Card>
  );
}