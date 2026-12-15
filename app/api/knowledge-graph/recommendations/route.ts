import { z } from "zod";
import { buildRecommendations } from "@/lib/knowledge/gaps";
import type { StudentConceptMastery } from "@/lib/knowledge/types";

const Body = z.object({
  studentId: z.string(),
  masteries: z.array(z.any()),
});

export async function POST(req: Request) {
  try {
    const { studentId, masteries } = Body.parse(await req.json());
    const recs = buildRecommendations(studentId, masteries as StudentConceptMastery[]);
    return Response.json({ recommendations: recs });
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}