import { z } from "zod";
import { conceptById, approvedConcepts } from "@/lib/knowledge/curriculum";
import { questionsBy } from "@/lib/seed";

const Body = z.object({
  studentId: z.string(),
  conceptId: z.string(),
});

export async function POST(req: Request) {
  try {
    const { conceptId } = Body.parse(await req.json());
    const concept = conceptById(conceptId);
    if (!concept) return Response.json({ error: "Unknown concept" }, { status: 404 });
    const chapterConcepts = approvedConcepts().filter((c) => c.chapter === concept.chapter && c.subject === concept.subject);
    const questions = questionsBy(concept.subject, concept.chapter, "easy").slice(0, 3);
    return Response.json({
      concept,
      relatedConcepts: chapterConcepts.map((c) => c.id),
      diagnosticQuestions: questions,
    });
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}