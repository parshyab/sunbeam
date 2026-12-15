import { z } from "zod";
import { approvedConcepts, approvedRelationships, conceptById, detectPrerequisiteCycles } from "./curriculum";
import { applyEvidence, buildMasteryRecord } from "./mastery";
import { buildRecommendations, detectLearningGaps, overviewMetrics, prerequisiteIds, relatedConceptIds } from "./gaps";
import type { LearningEvidence, MasteryHistoryEntry, StudentConceptMastery } from "./types";
import { recalculateAllMasteries } from "./sync";

const EvidenceSchema = z.object({
  studentId: z.string(),
  actorRole: z.enum(["student", "teacher", "parent"]).optional(),
  evidence: z.array(
    z.object({
      id: z.string(),
      studentId: z.string(),
      conceptId: z.string(),
      activityType: z.enum(["quiz", "diagnostic", "practice", "revision", "whiteboard_check", "homework"]),
      activityId: z.string(),
      score: z.number().min(0),
      maximumScore: z.number().min(1),
      hintCount: z.number().min(0).default(0),
      assessmentStatus: z.enum(["completed", "partial"]),
      createdAt: z.number(),
    })
  ),
  existingEvidence: z.array(z.any()).optional(),
  existingMasteries: z.array(z.any()).optional(),
});

export function getCurriculumGraph() {
  if (detectPrerequisiteCycles().length) {
    throw new Error("Curriculum cycle detected");
  }
  return {
    curriculumId: "sunbeam-class8-ncert",
    concepts: approvedConcepts(),
    relationships: approvedRelationships(),
  };
}

export function getConceptDetail(conceptId: string, masteries: StudentConceptMastery[], evidence: LearningEvidence[], history: MasteryHistoryEntry[]) {
  const concept = conceptById(conceptId);
  if (!concept) return null;
  const mastery = masteries.find((m) => m.conceptId === conceptId) ?? buildMasteryRecord("", conceptId, [], null);
  const conceptEvidence = evidence.filter((e) => e.conceptId === conceptId);
  const gaps = detectLearningGaps(mastery.studentId || "aarav", conceptId, masteries);
  return {
    concept,
    mastery,
    evidence: conceptEvidence,
    history: history.filter((h) => h.conceptId === conceptId).slice(0, 20),
    prerequisites: prerequisiteIds(conceptId).map((id) => conceptById(id)).filter(Boolean),
    related: relatedConceptIds(conceptId).map((id) => conceptById(id)).filter(Boolean),
    gaps,
  };
}

export function processEvidencePayload(body: unknown) {
  const parsed = EvidenceSchema.parse(body);
  let evidence = [...(parsed.existingEvidence as LearningEvidence[] | undefined ?? [])];
  let masteries = [...(parsed.existingMasteries as StudentConceptMastery[] | undefined ?? [])];
  const history: MasteryHistoryEntry[] = [];

  for (const row of parsed.evidence) {
    if (!approvedConcepts().some((c) => c.id === row.conceptId)) continue;
    const existing = masteries.find((m) => m.conceptId === row.conceptId) ?? null;
    const result = applyEvidence(parsed.studentId, row.conceptId, evidence, row as LearningEvidence, existing);
    evidence = result.evidence;
    const idx = masteries.findIndex((m) => m.conceptId === row.conceptId);
    if (idx >= 0) masteries[idx] = result.mastery;
    else masteries.push(result.mastery);
    if (result.history) history.push(result.history);
  }

  const recommendations = buildRecommendations(parsed.studentId, masteries);
  return { evidence, masteries, history, recommendations };
}

export function recalculateMasteryBody(body: unknown) {
  const parsed = z
    .object({
      studentId: z.string(),
      evidence: z.array(z.any()),
    })
    .parse(body);
  const ev = parsed.evidence as LearningEvidence[];
  const { conceptMasteries, recommendations } = recalculateAllMasteries(parsed.studentId, ev);
  return { masteries: conceptMasteries, recommendations, overview: overviewMetrics(conceptMasteries) };
}