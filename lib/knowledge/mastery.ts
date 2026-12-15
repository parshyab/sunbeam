import { makeId } from "../seed";
import { MASTERY_WEIGHTS, type EvidenceActivityType, type LearningEvidence, type MasteryBand, type MasteryHistoryEntry, type StudentConceptMastery, type ConceptUIStatus } from "./types";

const MIN_OBSERVATIONS_FOR_SCORE = 1;

export function masteryBand(score: number | null, observationCount: number): MasteryBand {
  if (observationCount < MIN_OBSERVATIONS_FOR_SCORE || score === null) return "not_assessed";
  if (score < 40) return "needs_support";
  if (score < 70) return "developing";
  if (score < 85) return "proficient";
  return "mastered";
}

export function uiStatusFromMastery(
  band: MasteryBand,
  nextRevisionAt: number | null,
  now = Date.now()
): ConceptUIStatus {
  if (band === "not_assessed") return "not_started";
  if (nextRevisionAt !== null && nextRevisionAt <= now) return "revision";
  if (band === "mastered") return "mastered";
  if (band === "needs_support") return "learning_gap";
  if (band === "developing") return "needs_practice";
  return "learning";
}

function bucketAccuracy(evidence: LearningEvidence[], types: EvidenceActivityType[]): number | null {
  const rows = evidence.filter((e) => types.includes(e.activityType));
  if (!rows.length) return null;
  const score = rows.reduce((s, e) => s + e.score, 0);
  const max = rows.reduce((s, e) => s + e.maximumScore, 0);
  return max > 0 ? (score / max) * 100 : null;
}

/** Deterministic mastery from weighted evidence buckets. */
export function computeMasteryScore(evidence: LearningEvidence[]): {
  score: number | null;
  confidence: number;
  observationCount: number;
} {
  if (!evidence.length) return { score: null, confidence: 0, observationCount: 0 };

  const assessment = bucketAccuracy(evidence, ["quiz", "diagnostic", "homework"]);
  const practice = bucketAccuracy(evidence, ["practice"]);
  const revision = bucketAccuracy(evidence, ["revision"]);
  const independent = bucketAccuracy(evidence, ["whiteboard_check"]);

  const parts: { w: number; v: number }[] = [];
  if (assessment !== null) parts.push({ w: MASTERY_WEIGHTS.assessmentAccuracy, v: assessment });
  if (practice !== null) parts.push({ w: MASTERY_WEIGHTS.conceptPracticeAccuracy, v: practice });
  if (revision !== null) parts.push({ w: MASTERY_WEIGHTS.revisionAccuracy, v: revision });
  if (independent !== null) parts.push({ w: MASTERY_WEIGHTS.independentProblemSolving, v: independent });

  if (!parts.length) return { score: null, confidence: 0, observationCount: evidence.length };

  const totalW = parts.reduce((s, p) => s + p.w, 0);
  const score = parts.reduce((s, p) => s + (p.v * p.w) / totalW, 0);
  const confidence = Math.min(1, evidence.length / 5);
  return {
    score: Math.round(Math.max(0, Math.min(100, score))),
    confidence,
    observationCount: evidence.length,
  };
}

export function buildMasteryRecord(
  studentId: string,
  conceptId: string,
  evidence: LearningEvidence[],
  previous: StudentConceptMastery | null,
  now = Date.now()
): StudentConceptMastery {
  const { score, confidence, observationCount } = computeMasteryScore(evidence);
  const last = evidence.reduce((t, e) => (e.createdAt > t ? e.createdAt : t), 0) || null;
  const band = masteryBand(score, observationCount);
  const needsRevision =
    band === "proficient" || band === "mastered"
      ? now + 1000 * 60 * 60 * 24 * 14
      : band === "developing"
      ? now + 1000 * 60 * 60 * 24 * 3
      : null;

  return {
    studentId,
    conceptId,
    masteryScore: score,
    evidenceConfidence: confidence,
    observationCount,
    status: band,
    uiStatus: uiStatusFromMastery(band, needsRevision, now),
    lastPractisedAt: last,
    lastAssessedAt: last,
    nextRevisionAt: needsRevision,
    updatedAt: now,
  };
}

export function applyEvidence(
  studentId: string,
  conceptId: string,
  existingEvidence: LearningEvidence[],
  newEvidence: LearningEvidence,
  existingMastery: StudentConceptMastery | null
): {
  evidence: LearningEvidence[];
  mastery: StudentConceptMastery;
  history: MasteryHistoryEntry | null;
} {
  const dup = existingEvidence.some(
    (e) =>
      e.studentId === newEvidence.studentId &&
      e.conceptId === newEvidence.conceptId &&
      e.activityId === newEvidence.activityId &&
      e.activityType === newEvidence.activityType
  );
  const evidence = dup ? existingEvidence : [...existingEvidence, newEvidence];
  const prevScore = existingMastery?.masteryScore ?? null;
  const mastery = buildMasteryRecord(studentId, conceptId, evidence.filter((e) => e.conceptId === conceptId), existingMastery);
  const history: MasteryHistoryEntry | null =
    !dup && mastery.masteryScore !== prevScore
      ? {
          id: makeId("mhist"),
          studentId,
          conceptId,
          previousScore: prevScore,
          updatedScore: mastery.masteryScore,
          evidenceId: newEvidence.id,
          createdAt: Date.now(),
        }
      : null;
  return { evidence, mastery, history };
}