import type { Subject } from "../types";

export type ConceptApprovalStatus = "approved" | "pending" | "rejected";
export type RelationshipType = "prerequisite_of" | "depends_on" | "related_to" | "part_of" | "applied_in";

export type MasteryBand = "needs_support" | "developing" | "proficient" | "mastered" | "not_assessed";

export type ConceptUIStatus =
  | "mastered"
  | "learning"
  | "needs_practice"
  | "learning_gap"
  | "revision"
  | "not_started";

export type EvidenceActivityType =
  | "quiz"
  | "diagnostic"
  | "practice"
  | "revision"
  | "whiteboard_check"
  | "homework";

export interface CurriculumConcept {
  id: string;
  curriculumId: string;
  grade: 8;
  subject: Subject;
  chapter: string;
  topic: string;
  name: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  learningObjectives: string[];
  approvalStatus: ConceptApprovalStatus;
  parentConceptId?: string;
}

export interface ConceptRelationship {
  id: string;
  sourceConceptId: string;
  targetConceptId: string;
  relationshipType: RelationshipType;
  approvalStatus: ConceptApprovalStatus;
}

export interface LearningEvidence {
  id: string;
  studentId: string;
  conceptId: string;
  activityType: EvidenceActivityType;
  activityId: string;
  score: number;
  maximumScore: number;
  hintCount: number;
  assessmentStatus: "completed" | "partial";
  createdAt: number;
}

export interface StudentConceptMastery {
  studentId: string;
  conceptId: string;
  masteryScore: number | null;
  evidenceConfidence: number;
  observationCount: number;
  status: MasteryBand;
  uiStatus: ConceptUIStatus;
  lastPractisedAt: number | null;
  lastAssessedAt: number | null;
  nextRevisionAt: number | null;
  updatedAt: number;
}

export interface MasteryHistoryEntry {
  id: string;
  studentId: string;
  conceptId: string;
  previousScore: number | null;
  updatedScore: number | null;
  evidenceId: string;
  createdAt: number;
}

export interface LearningRecommendation {
  id: string;
  studentId: string;
  conceptId: string;
  recommendationType: "practise" | "revise" | "diagnostic" | "whiteboard" | "prerequisite";
  reason: string;
  priority: number;
  status: "active" | "dismissed" | "completed";
  createdAt: number;
}

export const MASTERY_WEIGHTS = {
  assessmentAccuracy: 0.4,
  conceptPracticeAccuracy: 0.3,
  revisionAccuracy: 0.2,
  independentProblemSolving: 0.1,
} as const;