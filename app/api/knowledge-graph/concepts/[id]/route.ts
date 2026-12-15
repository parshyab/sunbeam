import { getConceptDetail } from "@/lib/knowledge/api";
import type { LearningEvidence, MasteryHistoryEntry, StudentConceptMastery } from "@/lib/knowledge/types";
import { z } from "zod";

const Query = z.object({
  masteries: z.array(z.any()).default([]),
  evidence: z.array(z.any()).default([]),
  history: z.array(z.any()).default([]),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const body = Query.parse(await req.json());
    const detail = getConceptDetail(
      id,
      body.masteries as StudentConceptMastery[],
      body.evidence as LearningEvidence[],
      body.history as MasteryHistoryEntry[]
    );
    if (!detail) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json(detail);
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}