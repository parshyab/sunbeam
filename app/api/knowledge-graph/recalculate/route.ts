import { recalculateMasteryBody } from "@/lib/knowledge/api";

export async function POST(req: Request) {
  try {
    const result = recalculateMasteryBody(await req.json());
    return Response.json(result);
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}