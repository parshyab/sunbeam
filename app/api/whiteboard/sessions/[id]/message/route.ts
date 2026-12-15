import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL } from "@/lib/anthropic";
import { WhiteboardPlan } from "@/lib/whiteboard/commands";
import { conceptById } from "@/lib/knowledge/curriculum";

const BodySchema = z.object({
  sessionId: z.string(),
  studentId: z.string(),
  subject: z.enum(["Maths", "Science"]).optional(),
  chapter: z.string().optional(),
  conceptId: z.string().optional(),
  language: z.enum(["en", "hi"]).default("en"),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).min(1),
});

const SYSTEM = `You are Sunbeam AI Teacher on an interactive whiteboard for Class 8 Maths & Science.

Teach through visual explanations, guided discovery and short questions.
Return ONLY a single JSON object matching this schema (no markdown fences):
{"version":1,"sessionId":"...","steps":[{"id":"step-1","narration":"...","commands":[...]}]}

Command allowlist types: draw_shape, draw_line, draw_arrow, draw_text, draw_equation, draw_graph, highlight_region, focus_viewport, ask_question, remove_element, clear_ai_elements.

Rules:
- Never generate executable code.
- One concept at a time; 1-4 steps max per reply.
- For homework-style questions, give hints not final answers.
- Keep coordinates within 0..700 canvas space.
- Use draw_equation with valid LaTeX for maths.
- Narration should match the language field (English or Hindi).
- Do not invent textbook references.`;

function offlinePlan(sessionId: string, prompt: string) {
  return {
    version: 1 as const,
    sessionId,
    steps: [
      {
        id: "offline-1",
        narration: "Let us look at the problem step by step. What do you already know about it?",
        commands: [
          {
            type: "draw_text" as const,
            id: "t1",
            text: prompt.slice(0, 120) || "Your question",
            x: 40,
            y: 60,
            fontSize: 18,
          },
          {
            type: "ask_question" as const,
            id: "q1",
            prompt: "What is the first small step you could try?",
          },
        ],
      },
    ],
  };
}

function sse(obj: unknown) {
  return `data: ${JSON.stringify(obj)}\n\n`;
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let parsed: z.infer<typeof BodySchema>;
  try {
    parsed = BodySchema.parse(await req.json());
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }

  if (parsed.sessionId !== id) {
    return Response.json({ error: "Session mismatch" }, { status: 400 });
  }

  const client = getClient();
  const encoder = new TextEncoder();
  const lastUser = [...parsed.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const concept = parsed.conceptId ? conceptById(parsed.conceptId) : undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(sse(obj)));
      try {
        send({ type: "explanation.started", sessionId: id, sequence: 1 });

        if (!client) {
          const plan = offlinePlan(id, lastUser);
          send({ type: "explanation.step", step: plan.steps[0], sequence: 2 });
          send({ type: "explanation.completed", plan, sequence: 3, source: "offline" });
          controller.close();
          return;
        }

        const userContext = [
          concept ? `Concept: ${concept.name} — ${concept.description}` : "",
          parsed.chapter ? `Chapter: ${parsed.chapter}` : "",
          parsed.subject ? `Subject: ${parsed.subject}` : "",
          `Language: ${parsed.language === "hi" ? "Hindi" : "English"}`,
        ]
          .filter(Boolean)
          .join("\n");

        const msg = await client.messages.create({
          model: MODEL,
          max_tokens: 1800,
          system: SYSTEM,
          messages: [
            {
              role: "user",
              content: `${userContext}\n\nStudent message:\n${lastUser}\n\nReturn JSON plan with sessionId "${id}".`,
            },
          ],
        });

        const text = msg.content
          .filter((b) => b.type === "text")
          .map((b) => (b.type === "text" ? b.text : ""))
          .join("");

        const jsonStart = text.indexOf("{");
        const jsonEnd = text.lastIndexOf("}");
        const rawJson = jsonStart >= 0 ? text.slice(jsonStart, jsonEnd + 1) : text;
        let plan = WhiteboardPlan.safeParse(JSON.parse(rawJson));
        if (!plan.success) {
          plan = WhiteboardPlan.safeParse(offlinePlan(id, lastUser));
        }

        if (!plan.success) {
          send({ type: "session.error", message: "Could not validate AI whiteboard response." });
          controller.close();
          return;
        }

        let seq = 2;
        for (const step of plan.data.steps) {
          send({ type: "explanation.step", step, sequence: seq++ });
          send({ type: "canvas.command", commands: step.commands, sequence: seq++ });
          send({ type: "narration.segment", text: step.narration, sequence: seq++ });
        }
        send({ type: "explanation.completed", plan: plan.data, sequence: seq, source: "ai" });
      } catch {
        send({ type: "session.error", message: "Whiteboard AI unavailable." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}