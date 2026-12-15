import type { CurriculumConcept, ConceptRelationship } from "./types";

export function layoutConcepts(concepts: CurriculumConcept[], relationships: ConceptRelationship[]) {
  const prereq = relationships.filter((r) => r.relationshipType === "prerequisite_of");
  const depth = new Map<string, number>();

  function d(id: string, seen = new Set<string>()): number {
    if (depth.has(id)) return depth.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const parents = prereq.filter((r) => r.targetConceptId === id).map((r) => r.sourceConceptId);
    const val = parents.length ? Math.max(...parents.map((p) => d(p, seen))) + 1 : 0;
    depth.set(id, val);
    return val;
  }

  for (const c of concepts) d(c.id);

  const lanes = new Map<number, CurriculumConcept[]>();
  for (const c of concepts) {
    const row = depth.get(c.id) ?? 0;
    const list = lanes.get(row) ?? [];
    list.push(c);
    lanes.set(row, list);
  }

  const nodes: { id: string; x: number; y: number }[] = [];
  for (const [row, list] of [...lanes.entries()].sort((a, b) => a[0] - b[0])) {
    list.forEach((c, i) => {
      nodes.push({ id: c.id, x: i * 220, y: row * 140 });
    });
  }
  return nodes;
}