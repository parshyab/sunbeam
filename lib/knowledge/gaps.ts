import { approvedConcepts, approvedRelationships, conceptById } from "./curriculum";
import { makeId } from "../seed";
import type { LearningRecommendation, StudentConceptMastery } from "./types";

const WEAK_THRESHOLD = 40;

export function prerequisiteIds(conceptId: string): string[] {
  return approvedRelationships()
    .filter((r) => r.relationshipType === "prerequisite_of" && r.targetConceptId === conceptId)
    .map((r) => r.sourceConceptId);
}

export function relatedConceptIds(conceptId: string): string[] {
  return approvedRelationships()
    .filter(
      (r) =>
        r.relationshipType === "related_to" &&
        (r.sourceConceptId === conceptId || r.targetConceptId === conceptId)
    )
    .map((r) => (r.sourceConceptId === conceptId ? r.targetConceptId : r.sourceConceptId));
}

export function detectLearningGaps(
  studentId: string,
  focusConceptId: string,
  masteries: StudentConceptMastery[]
): { gaps: string[]; reason: string } {
  const focus = masteries.find((m) => m.conceptId === focusConceptId);
  const focusScore = focus?.masteryScore;
  if (focusScore === null || focusScore === undefined || focusScore >= WEAK_THRESHOLD) {
    return { gaps: [], reason: "" };
  }

  const prereqs = prerequisiteIds(focusConceptId);
  const weakPrereqs = prereqs.filter((pid) => {
    const m = masteries.find((x) => x.conceptId === pid);
    return m && m.masteryScore !== null && m.masteryScore < WEAK_THRESHOLD;
  });

  const unassessed = prereqs.filter((pid) => {
    const m = masteries.find((x) => x.conceptId === pid);
    return !m || m.status === "not_assessed";
  });

  if (weakPrereqs.length) {
    const names = weakPrereqs.map((id) => conceptById(id)?.name ?? id).join(", ");
    const focusName = conceptById(focusConceptId)?.name ?? focusConceptId;
    return {
      gaps: weakPrereqs,
      reason: `Practising ${names} may help you understand ${focusName} more easily.`,
    };
  }

  if (unassessed.length) {
    return {
      gaps: unassessed,
      reason: `We need a short diagnostic on prerequisite topics before improving ${conceptById(focusConceptId)?.name ?? "this concept"}.`,
    };
  }

  return { gaps: [], reason: "" };
}

export function buildRecommendations(
  studentId: string,
  masteries: StudentConceptMastery[]
): LearningRecommendation[] {
  const recs: LearningRecommendation[] = [];
  const now = Date.now();

  for (const m of masteries) {
    if (m.nextRevisionAt !== null && m.nextRevisionAt <= now && m.masteryScore !== null) {
      recs.push({
        id: makeId("rec"),
        studentId,
        conceptId: m.conceptId,
        recommendationType: "revise",
        reason: "Scheduled revision based on your last practice.",
        priority: 50,
        status: "active",
        createdAt: now,
      });
    }
    if (m.status === "needs_support" && m.masteryScore !== null) {
      recs.push({
        id: makeId("rec"),
        studentId,
        conceptId: m.conceptId,
        recommendationType: "practise",
        reason: "Recent assessments suggest this concept needs more practice.",
        priority: 80,
        status: "active",
        createdAt: now,
      });
    }
  }

  for (const c of approvedConcepts()) {
    const { gaps, reason } = detectLearningGaps(studentId, c.id, masteries);
    for (const gapId of gaps.slice(0, 2)) {
      recs.push({
        id: makeId("rec"),
        studentId,
        conceptId: gapId,
        recommendationType: masteries.find((m) => m.conceptId === gapId)?.status === "not_assessed" ? "diagnostic" : "prerequisite",
        reason: reason || "Strengthen prerequisites to improve downstream topics.",
        priority: 90,
        status: "active",
        createdAt: now,
      });
    }
  }

  recs.sort((a, b) => b.priority - a.priority);
  const seen = new Set<string>();
  return recs.filter((r) => {
    const key = `${r.conceptId}:${r.recommendationType}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function overviewMetrics(masteries: StudentConceptMastery[]) {
  const assessed = masteries.filter((m) => m.masteryScore !== null);
  const overall =
    assessed.length > 0
      ? Math.round(assessed.reduce((s, m) => s + (m.masteryScore ?? 0), 0) / assessed.length)
      : null;
  return {
    overallMastery: overall,
    mastered: masteries.filter((m) => m.status === "mastered").length,
    inProgress: masteries.filter((m) => m.status === "developing" || m.status === "proficient").length,
    needsAttention: masteries.filter((m) => m.status === "needs_support").length,
    revision: masteries.filter((m) => m.uiStatus === "revision").length,
    notStarted: masteries.filter((m) => m.status === "not_assessed").length,
  };
}