import { z } from "zod";
import { evidenceFromWhiteboardCheck } from "@/lib/knowledge/evidence";
import { processEvidencePayload } from "@/lib/knowledge/api";

const Body = z.object({
  studentId: z.string(),
  conceptId: z.string(),
  sessionId: z.string(),
  correct: z.number().min(0),
  total: z.number().min(1),
  existingEvidence: z.array(z.any()).optional(),
  existingMasteries: z.array(z.any()).optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const body = Body.parse(await req.json());
    if (body.sessionId !== id) return Response.json({ error: "Session mismatch" }, { status: 400 });
    const row = evidenceFromWhiteboardCheck(body.studentId, body.conceptId, id, body.correct, body.total);
    const result = processEvidencePayload({
      studentId: body.studentId,
      evidence: [row],
      existingEvidence: body.existingEvidence,
      existingMasteries: body.existingMasteries,
    });
    return Response.json(result);
  } catch {
    return Response.json({ error: "Invalid assessment" }, { status: 400 });
  }
}