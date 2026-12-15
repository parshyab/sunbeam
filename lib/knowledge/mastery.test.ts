import { describe, expect, it } from "vitest";
import { applyEvidence, computeMasteryScore, masteryBand } from "./mastery";
import type { LearningEvidence } from "./types";

const base: LearningEvidence = {
  id: "ev1",
  studentId: "aarav",
  conceptId: "maths-rational-basics",
  activityType: "quiz",
  activityId: "att1",
  score: 4,
  maximumScore: 5,
  hintCount: 0,
  assessmentStatus: "completed",
  createdAt: Date.now(),
};

describe("mastery", () => {
  it("does not score without evidence", () => {
    expect(computeMasteryScore([]).score).toBeNull();
    expect(masteryBand(null, 0)).toBe("not_assessed");
  });

  it("prevents duplicate evidence inflation", () => {
    const first = applyEvidence("aarav", "maths-rational-basics", [], base, null);
    const second = applyEvidence("aarav", "maths-rational-basics", first.evidence, base, first.mastery);
    expect(second.evidence).toHaveLength(1);
  });

  it("classifies bands", () => {
    expect(masteryBand(30, 2)).toBe("needs_support");
    expect(masteryBand(55, 2)).toBe("developing");
    expect(masteryBand(80, 2)).toBe("proficient");
    expect(masteryBand(90, 2)).toBe("mastered");
  });
});