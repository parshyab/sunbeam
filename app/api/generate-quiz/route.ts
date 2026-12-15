import { z } from "zod";
import { getClient, MODEL, textOf, extractJson } from "@/lib/anthropic";
import { pickFromBank, CHAPTERS } from "@/lib/seed";
import { Difficulty, Question, Subject } from "@/lib/types";

const BodySchema = z.object({
  subject: z.enum(["Maths", "Science"]),
  chapter: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  count: z.number().int().min(1).max(20),
  notes: z.string().optional().default(""),
});

// Shape we expect from the model for each question.
const AiQuestionSchema = z.object({
  question: z.string().min(3),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  hint: z.string().min(1),
});
const AiArraySchema = z.array(AiQuestionSchema).min(1);

let idCounter = 0;
function newId() {
  idCounter += 1;
  return `ai-${Date.now().toString(36)}-${idCounter}`;
}

function buildPrompt(subject: Subject, chapter: string, difficulty: Difficulty, count: number, notes: string) {
  const notesBlock = notes.trim()
    ? `\n\nBase the questions on these teacher notes where relevant:\n"""${notes.trim().slice(0, 4000)}"""`
    : "";
  return `You are an expert Indian NCERT Class 8 teacher. Create ${count} multiple-choice questions (MCQs) for:
Subject: ${subject}
Chapter: ${chapter}
Difficulty: ${difficulty}

Rules:
- Questions must be accurate and strictly at NCERT Class 8 level.
- Each question has exactly 4 options and exactly one correct answer.
- "correctIndex" is the 0-based index of the correct option.
- Keep explanations short (1-2 sentences). The "hint" must guide WITHOUT giving the answer.${notesBlock}

Return ONLY a JSON array, no prose, in exactly this shape:
[
  {
    "question": "string",
    "options": ["a","b","c","d"],
    "correctIndex": 0,
    "explanation": "string",
    "hint": "string"
  }
]`;
}

function toQuestions(
  arr: z.infer<typeof AiArraySchema>,
  subject: Subject,
  chapter: string,
  difficulty: Difficulty
): Question[] {
  return arr.map((q) => ({
    id: newId(),
    subject,
    chapter,
    difficulty,
    question: q.question,
    options: [q.options[0], q.options[1], q.options[2], q.options[3]] as [string, string, string, string],
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    hint: q.hint,
  }));
}

export async function POST(req: Request) {
  let parsed: z.infer<typeof BodySchema>;
  try {
    parsed = BodySchema.parse(await req.json());
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  const { subject, chapter, difficulty, count, notes } = parsed;

  // Validate chapter belongs to subject; otherwise fall back.
  if (!CHAPTERS[subject].includes(chapter)) {
    const questions = pickFromBank(subject, CHAPTERS[subject][0], difficulty, count);
    return Response.json({ questions, source: "bank" });
  }

  const client = getClient();

  if (client) {
    const prompt = buildPrompt(subject, chapter, difficulty, count, notes);
    // Try up to 2 times (initial + one retry on bad JSON).
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const msg = await client.messages.create({
          model: MODEL,
          max_tokens: 3000,
          messages: [
            {
              role: "user",
              content:
                attempt === 0
                  ? prompt
                  : prompt + "\n\nYour previous reply was not valid JSON. Reply with ONLY the JSON array.",
            },
          ],
        });
        const raw = textOf(msg);
        const jsonStr = extractJson(raw) ?? raw;
        const arr = AiArraySchema.parse(JSON.parse(jsonStr));
        const questions = toQuestions(arr, subject, chapter, difficulty).slice(0, count);
        if (questions.length > 0) {
          return Response.json({ questions, source: "ai" });
        }
      } catch {
        // fall through to retry / fallback
      }
    }
  }

  // Fallback: seeded question bank. The app ALWAYS works offline.
  const questions = pickFromBank(subject, chapter, difficulty, count);
  return Response.json({ questions, source: "bank" });
}
