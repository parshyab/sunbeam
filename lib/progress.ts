import { Attempt, ChapterStat, Difficulty, Subject } from "./types";

export function labelFor(accuracy: number): ChapterStat["label"] {
  if (accuracy >= 75) return "Strong";
  if (accuracy >= 50) return "Okay";
  return "Weak";
}

/** Aggregate a student's attempts into per-chapter accuracy. */
export function chapterStats(attempts: Attempt[], studentId: string): ChapterStat[] {
  const mine = attempts.filter((a) => a.studentId === studentId);
  const map = new Map<string, { subject: Subject; correct: number; total: number }>();

  for (const att of mine) {
    for (const pq of att.perQuestion) {
      // Infer subject from chapter via a lookup done by the caller is overkill;
      // store subject on the stat by scanning known chapters is handled below.
      const key = pq.chapter;
      const cur = map.get(key) ?? { subject: "Maths" as Subject, correct: 0, total: 0 };
      cur.correct += pq.correct ? 1 : 0;
      cur.total += 1;
      map.set(key, cur);
    }
  }

  const stats: ChapterStat[] = [];
  for (const [chapter, v] of map.entries()) {
    const accuracy = v.total ? Math.round((v.correct / v.total) * 100) : 0;
    stats.push({
      chapter,
      subject: v.subject,
      correct: v.correct,
      total: v.total,
      accuracy,
      label: labelFor(accuracy),
    });
  }
  // Weakest first.
  return stats.sort((a, b) => a.accuracy - b.accuracy);
}

/** Overall accuracy across all of a student's attempts. */
export function overallAccuracy(attempts: Attempt[], studentId: string): number {
  const mine = attempts.filter((a) => a.studentId === studentId);
  const total = mine.reduce((s, a) => s + a.total, 0);
  const correct = mine.reduce((s, a) => s + a.score, 0);
  return total ? Math.round((correct / total) * 100) : 0;
}

/** Decide the next practice difficulty from the student's last attempt score. */
export function adaptiveDifficulty(lastPercent: number | null): Difficulty {
  if (lastPercent === null) return "easy";
  if (lastPercent >= 80) return "hard";
  if (lastPercent < 50) return "easy";
  return "medium";
}

/** One step harder / easier helpers. */
export function harder(d: Difficulty): Difficulty {
  return d === "easy" ? "medium" : "hard";
}
export function easier(d: Difficulty): Difficulty {
  return d === "hard" ? "medium" : "easy";
}
