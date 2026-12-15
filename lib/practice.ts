import { Quiz, Subject, Difficulty, Attempt } from "./types";
import { pickFromBank, CHAPTERS, DIFFICULTY_LABEL, makeId } from "./seed";
import { chapterStats, adaptiveDifficulty } from "./progress";

function subjectOfChapter(chapter: string): Subject {
  return CHAPTERS.Maths.includes(chapter) ? "Maths" : "Science";
}

/** Build an adaptive 5-question practice quiz for the student's weakest chapter. */
export function buildPracticeQuiz(attempts: Attempt[], studentId: string): Quiz {
  const stats = chapterStats(attempts, studentId);
  const mine = attempts.filter((a) => a.studentId === studentId);
  const last = mine.sort((a, b) => b.submittedAt - a.submittedAt)[0];
  const lastPercent = last ? Math.round((last.score / last.total) * 100) : null;

  // Weakest chapter, or a sensible default when the student has no history yet.
  const weakest = stats[0]?.chapter ?? "Rational Numbers";
  const subject = subjectOfChapter(weakest);
  const difficulty: Difficulty = adaptiveDifficulty(lastPercent);

  const questions = pickFromBank(subject, weakest, difficulty, 5);
  return {
    id: makeId("practice"),
    title: `Practice · ${weakest} (${DIFFICULTY_LABEL[difficulty]})`,
    subject,
    chapter: weakest,
    difficulty,
    questions,
    timeLimitMin: undefined,
    assignedTo: "8A",
    status: "assigned",
    createdAt: Date.now(),
    practice: true,
    kind: "practice",
  };
}

/** Build a quick revision quiz mixing easy questions across chapters the student has seen. */
export function buildRevisionQuiz(attempts: Attempt[], studentId: string): Quiz {
  const stats = chapterStats(attempts, studentId);
  const chapters = stats.length ? stats.map((s) => s.chapter) : ["Rational Numbers", "Microorganisms"];
  const picked = chapters.slice(0, 3);
  const questions = picked.flatMap((ch) => pickFromBank(subjectOfChapter(ch), ch, "easy", 2)).slice(0, 6);
  // If the student has no history, fall back to a single-chapter revision.
  const finalQs = questions.length ? questions : pickFromBank("Maths", "Rational Numbers", "easy", 5);
  return {
    id: makeId("revision"),
    title: "Quick revision · mixed",
    subject: "Maths",
    chapter: picked[0] ?? "Rational Numbers",
    difficulty: "easy",
    questions: finalQs,
    timeLimitMin: undefined,
    assignedTo: "8A",
    status: "assigned",
    createdAt: Date.now(),
    practice: true,
    kind: "revision",
  };
}
