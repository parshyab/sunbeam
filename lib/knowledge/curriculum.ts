import type { Subject } from "../types";
import type { ConceptRelationship, CurriculumConcept } from "./types";

export const CURRICULUM_ID = "sunbeam-class8-ncert";

const approved = "approved" as const;

function c(
  id: string,
  subject: Subject,
  chapter: string,
  topic: string,
  name: string,
  description: string,
  difficulty: "easy" | "medium" | "hard",
  objectives: string[],
  parentConceptId?: string
): CurriculumConcept {
  return {
    id,
    curriculumId: CURRICULUM_ID,
    grade: 8,
    subject,
    chapter,
    topic,
    name,
    description,
    difficulty,
    learningObjectives: objectives,
    approvalStatus: approved,
    parentConceptId,
  };
}

/** Teacher-approved Class 8 Maths & Science concept graph (NCERT-aligned). */
export const CURRICULUM_CONCEPTS: CurriculumConcept[] = [
  // ── Maths foundations chain ──
  c(
    "maths-number-system",
    "Maths",
    "Rational Numbers",
    "Foundations",
    "Number system",
    "Understand natural numbers, integers and how they extend to rational numbers on the number line.",
    "easy",
    ["Place integers and fractions on a number line", "Compare rational numbers"]
  ),
  c(
    "maths-fractions",
    "Maths",
    "Rational Numbers",
    "Foundations",
    "Fractions",
    "Represent parts of a whole, compare fractions and find equivalents.",
    "easy",
    ["Simplify fractions", "Add and subtract like fractions"],
    "maths-number-system"
  ),
  c(
    "maths-rational-basics",
    "Maths",
    "Rational Numbers",
    "Rational numbers",
    "Rational number basics",
    "Identify rational numbers and write them in standard p/q form.",
    "easy",
    ["Recognise rational vs irrational examples", "Write numbers as fractions"],
    "maths-fractions"
  ),
  c(
    "maths-rational-operations",
    "Maths",
    "Rational Numbers",
    "Rational numbers",
    "Operations on rationals",
    "Add, subtract, multiply and divide rational numbers using properties.",
    "medium",
    ["Use commutative and associative properties", "Find reciprocals"],
    "maths-rational-basics"
  ),
  c(
    "maths-algebraic-expressions",
    "Maths",
    "Linear Equations in One Variable",
    "Algebra",
    "Algebraic expressions",
    "Form and simplify expressions using variables.",
    "medium",
    ["Translate words to expressions", "Combine like terms"],
    "maths-rational-operations"
  ),
  c(
    "maths-linear-equations",
    "Maths",
    "Linear Equations in One Variable",
    "Equations",
    "Linear equations",
    "Solve equations of the form ax + b = c by balancing operations.",
    "medium",
    ["Isolate the variable", "Check solutions by substitution"],
    "maths-algebraic-expressions"
  ),
  c(
    "maths-squares-roots",
    "Maths",
    "Squares and Square Roots",
    "Powers",
    "Squares and square roots",
    "Relate squaring and square roots; estimate and compute roots of perfect squares.",
    "medium",
    ["Find square roots by prime factorisation", "Identify perfect squares"],
    "maths-rational-basics"
  ),
  // ── Science ──
  c(
    "sci-crop-basics",
    "Science",
    "Crop Production",
    "Agriculture",
    "Crop production basics",
    "Know major crops, agricultural practices and factors affecting yield.",
    "easy",
    ["Name kharif and rabi crops", "Explain irrigation methods"]
  ),
  c(
    "sci-microorganisms",
    "Science",
    "Microorganisms",
    "Biology",
    "Microorganisms",
    "Classify microbes and describe useful and harmful roles.",
    "medium",
    ["Distinguish bacteria, fungi, protozoa", "Explain fermentation"]
  ),
  c(
    "sci-force-basics",
    "Science",
    "Force and Pressure",
    "Physics",
    "Force and motion",
    "Define force, contact and non-contact forces with everyday examples.",
    "easy",
    ["Identify push and pull", "Relate force to change in motion"]
  ),
  c(
    "sci-pressure",
    "Science",
    "Force and Pressure",
    "Physics",
    "Pressure",
    "Calculate pressure as force per unit area and apply to daily life.",
    "medium",
    ["Use P = F/A", "Explain high heels vs flat shoes"],
    "sci-force-basics"
  ),
];

function rel(
  id: string,
  source: string,
  target: string,
  type: ConceptRelationship["relationshipType"]
): ConceptRelationship {
  return {
    id,
    sourceConceptId: source,
    targetConceptId: target,
    relationshipType: type,
    approvalStatus: approved,
  };
}

export const CURRICULUM_RELATIONSHIPS: ConceptRelationship[] = [
  rel("r1", "maths-fractions", "maths-rational-basics", "prerequisite_of"),
  rel("r2", "maths-rational-basics", "maths-rational-operations", "prerequisite_of"),
  rel("r3", "maths-rational-operations", "maths-algebraic-expressions", "prerequisite_of"),
  rel("r4", "maths-algebraic-expressions", "maths-linear-equations", "prerequisite_of"),
  rel("r5", "maths-rational-basics", "maths-squares-roots", "related_to"),
  rel("r6", "maths-fractions", "maths-linear-equations", "applied_in"),
  rel("r7", "sci-force-basics", "sci-pressure", "prerequisite_of"),
];

/** Map quiz question id prefixes to concept ids for evidence tagging. */
export const QUESTION_CONCEPT_MAP: Record<string, string> = {
  rn: "maths-rational-basics",
  le: "maths-linear-equations",
  sq: "maths-squares-roots",
  cp: "sci-crop-basics",
  mi: "sci-microorganisms",
  fp: "sci-force-basics",
};

export function conceptById(id: string): CurriculumConcept | undefined {
  return CURRICULUM_CONCEPTS.find((x) => x.id === id);
}

export function conceptsForChapter(subject: Subject, chapter: string): CurriculumConcept[] {
  return CURRICULUM_CONCEPTS.filter((c) => c.subject === subject && c.chapter === chapter);
}

export function approvedConcepts(): CurriculumConcept[] {
  return CURRICULUM_CONCEPTS.filter((c) => c.approvalStatus === "approved");
}

export function approvedRelationships(): ConceptRelationship[] {
  return CURRICULUM_RELATIONSHIPS.filter((r) => r.approvalStatus === "approved");
}

export function detectPrerequisiteCycles(): string[][] {
  const prereq = approvedRelationships().filter((r) => r.relationshipType === "prerequisite_of");
  const graph = new Map<string, string[]>();
  for (const r of prereq) {
    const list = graph.get(r.targetConceptId) ?? [];
    list.push(r.sourceConceptId);
    graph.set(r.targetConceptId, list);
  }
  const cycles: string[][] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  function dfs(node: string) {
    if (visited.has(node)) return;
    if (visiting.has(node)) {
      const idx = stack.indexOf(node);
      if (idx >= 0) cycles.push(stack.slice(idx).concat(node));
      return;
    }
    visiting.add(node);
    stack.push(node);
    for (const p of graph.get(node) ?? []) dfs(p);
    stack.pop();
    visiting.delete(node);
    visited.add(node);
  }

  for (const c of approvedConcepts()) dfs(c.id);
  return cycles;
}