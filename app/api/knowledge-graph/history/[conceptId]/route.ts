import type { MasteryHistoryEntry } from "@/lib/knowledge/types";
import { z } from "zod";

const Body = z.object({
  history: z.array(z.any()),
});

export async function POST(req: Request, ctx: { params: Promise<{ conceptId: string }> }) {
  const { conceptId } = await ctx.params;
  try {
    const { history } = Body.parse(await req.json());
    const rows = (history as MasteryHistoryEntry[]).filter((h) => h.conceptId === conceptId);
    return Response.json({ conceptId, history: rows });
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}