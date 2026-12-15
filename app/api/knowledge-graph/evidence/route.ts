import { processEvidencePayload } from "@/lib/knowledge/api";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = processEvidencePayload(body);
    return Response.json(result);
  } catch {
    return Response.json({ error: "Invalid evidence payload" }, { status: 400 });
  }
}