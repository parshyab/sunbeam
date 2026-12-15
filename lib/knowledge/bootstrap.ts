import type { Attempt, Quiz } from "../types";
import { evidenceFromAttempt } from "./evidence";
import { ingestEvidenceBatch, type KnowledgeStateSlice } from "./sync";

/** Build evidence rows from all quiz attempts (idempotent per attempt id). */
export function bootstrapKnowledgeFromAttempts(
  studentId: string,
  attempts: Attempt[],
  quizzes: Quiz[],
  state: KnowledgeStateSlice
): KnowledgeStateSlice {
  let next = state;
  const seen = new Set(next.learningEvidence.map((e) => `${e.activityType}:${e.activityId}:${e.conceptId}`));

  for (const att of attempts.filter((a) => a.studentId === studentId)) {
    const quiz = quizzes.find((q) => q.id === att.quizId);
    if (!quiz) continue;
    const rows = evidenceFromAttempt(att, quiz, studentId);
    const fresh = rows.filter((r) => !seen.has(`${r.activityType}:${r.activityId}:${r.conceptId}`));
    if (!fresh.length) continue;
    for (const r of fresh) seen.add(`${r.activityType}:${r.activityId}:${r.conceptId}`);
    next = ingestEvidenceBatch(studentId, next, fresh);
  }
  return next;
}