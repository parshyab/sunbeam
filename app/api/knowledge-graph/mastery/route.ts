import { z } from "zod";
import { overviewMetrics } from "@/lib/knowledge/gaps";
import type { LearningEvidence, StudentConceptMastery } from "@/lib/knowledge/types";
import { buildMasteryRecord } from "@/lib/knowledge/mastery";
import { approvedConcepts } from "@/lib/knowledge/curriculum";

const Body = z.object({
  studentId: z.string(),
  evidence: z.array(z.any()).default([]),
});

export async function POST(req: Request) {
  try {
    const { studentId, evidence } = Body.parse(await req.json());
    const ev = evidence as LearningEvidence[];
    const masteries = approvedConcepts().map((c) =>
      buildMasteryRecord(studentId, c.id, ev.filter((e) => e.studentId === studentId && e.conceptId === c.id), null)
    );
    return Response.json({ masteries, overview: overviewMetrics(masteries) });
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}
