import { describe, expect, it } from "vitest";
import { detectLearningGaps } from "./gaps";
import type { StudentConceptMastery } from "./types";
import { detectPrerequisiteCycles } from "./curriculum";

describe("gaps", () => {
  it("detects no prerequisite cycles", () => {
    expect(detectPrerequisiteCycles()).toHaveLength(0);
  });

  it("recommends weak prerequisites for linear equations", () => {
    const masteries: StudentConceptMastery[] = [
      {
        studentId: "aarav",
        conceptId: "maths-linear-equations",
        masteryScore: 30,
        evidenceConfidence: 0.8,
        observationCount: 2,
        status: "needs_support",
        uiStatus: "learning_gap",
        lastPractisedAt: Date.now(),
        lastAssessedAt: Date.now(),
        nextRevisionAt: null,
        updatedAt: Date.now(),
      },
      {
        studentId: "aarav",
        conceptId: "maths-algebraic-expressions",
        masteryScore: 35,
        evidenceConfidence: 0.8,
        observationCount: 2,
        status: "needs_support",
        uiStatus: "learning_gap",
        lastPractisedAt: Date.now(),
        lastAssessedAt: Date.now(),
        nextRevisionAt: null,
        updatedAt: Date.now(),
      },
    ];
    const { gaps, reason } = detectLearningGaps("aarav", "maths-linear-equations", masteries);
    expect(gaps).toContain("maths-algebraic-expressions");
    expect(reason).toMatch(/Algebraic expressions/i);
  });
});