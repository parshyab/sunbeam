import { applyEvidence, buildMasteryRecord } from "./mastery";
import { buildRecommendations } from "./gaps";
import { approvedConcepts } from "./curriculum";
import type { LearningEvidence, LearningRecommendation, MasteryHistoryEntry, StudentConceptMastery } from "./types";

export type KnowledgeStateSlice = {
  learningEvidence: LearningEvidence[];
  conceptMasteries: StudentConceptMastery[];
  masteryHistory: MasteryHistoryEntry[];
  recommendations: LearningRecommendation[];
};

export function recalculateAllMasteries(
  studentId: string,
  evidence: LearningEvidence[]
): Pick<KnowledgeStateSlice, "conceptMasteries" | "recommendations"> {
  const masteries = approvedConcepts().map((c) => {
    const ev = evidence.filter((e) => e.studentId === studentId && e.conceptId === c.id);
    const existing = null;
    return buildMasteryRecord(studentId, c.id, ev, existing);
  });
  return {
    conceptMasteries: masteries,
    recommendations: buildRecommendations(studentId, masteries),
  };
}

export function ingestEvidenceBatch(
  studentId: string,
  state: KnowledgeStateSlice,
  incoming: LearningEvidence[]
): KnowledgeStateSlice {
  let evidence = [...state.learningEvidence];
  let masteries = [...state.conceptMasteries];
  let history = [...state.masteryHistory];

  for (const row of incoming) {
    if (row.studentId !== studentId) continue;
    const existingMastery = masteries.find((m) => m.conceptId === row.conceptId) ?? null;
    const result = applyEvidence(studentId, row.conceptId, evidence, row, existingMastery);
    evidence = result.evidence;
    const idx = masteries.findIndex((m) => m.conceptId === row.conceptId);
    if (idx >= 0) masteries[idx] = result.mastery;
    else masteries.push(result.mastery);
    if (result.history) history.unshift(result.history);
  }

  const recommendations = buildRecommendations(studentId, masteries);
  return { learningEvidence: evidence, conceptMasteries: masteries, masteryHistory: history, recommendations };
}