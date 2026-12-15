import { getCurriculumGraph } from "@/lib/knowledge/api";

export async function GET() {
  try {
    const graph = getCurriculumGraph();
    return Response.json(graph);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Failed to load graph" }, { status: 500 });
  }
}