import type { Attempt, Quiz } from "../types";
import { QUESTION_CONCEPT_MAP } from "./curriculum";
import { makeId } from "../seed";
import type { EvidenceActivityType, LearningEvidence } from "./types";

function conceptForQuestionId(questionId: string): string | null {
  const prefix = questionId.split("-")[0];
  return QUESTION_CONCEPT_MAP[prefix] ?? null;
}

export function evidenceFromAttempt(
  attempt: Attempt,
  quiz: Quiz,
  studentId: string
): LearningEvidence[] {
  const type: EvidenceActivityType = quiz.practice
    ? quiz.kind === "revision"
      ? "revision"
      : "practice"
    : "quiz";

  const byConcept = new Map<string, { score: number; max: number }>();

  for (let i = 0; i < quiz.questions.length; i++) {
    const q = quiz.questions[i];
    const conceptId = conceptForQuestionId(q.id) ?? chapterFallbackConcept(quiz.subject, quiz.chapter);
    if (!conceptId) continue;
    const cur = byConcept.get(conceptId) ?? { score: 0, max: 0 };
    const pq = attempt.perQuestion[i];
    if (pq) {
      cur.score += pq.correct ? 1 : 0;
      cur.max += 1;
    }
    byConcept.set(conceptId, cur);
  }

  const now = Date.now();
  const rows: LearningEvidence[] = [];
  for (const [conceptId, v] of byConcept) {
    if (v.max === 0) continue;
    rows.push({
      id: makeId("ev"),
      studentId,
      conceptId,
      activityType: type,
      activityId: attempt.id,
      score: v.score,
      maximumScore: v.max,
      hintCount: 0,
      assessmentStatus: "completed",
      createdAt: now,
    });
  }
  return rows;
}

function chapterFallbackConcept(subject: string, chapter: string): string | null {
  const map: Record<string, string> = {
    "Rational Numbers": "maths-rational-basics",
    "Linear Equations in One Variable": "maths-linear-equations",
    "Squares and Square Roots": "maths-squares-roots",
    "Crop Production": "sci-crop-basics",
    Microorganisms: "sci-microorganisms",
    "Force and Pressure": "sci-force-basics",
  };
  return map[chapter] ?? null;
}

export function evidenceFromWhiteboardCheck(
  studentId: string,
  conceptId: string,
  sessionId: string,
  correct: number,
  total: number
): LearningEvidence {
  return {
    id: makeId("ev"),
    studentId,
    conceptId,
    activityType: "whiteboard_check",
    activityId: sessionId,
    score: correct,
    maximumScore: total,
    hintCount: 0,
    assessmentStatus: total > 0 ? "completed" : "partial",
    createdAt: Date.now(),
  };
}