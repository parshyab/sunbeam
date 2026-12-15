import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL } from "@/lib/anthropic";

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .min(1),
  mode: z.enum(["doubt", "learn"]).default("doubt"),
  image: z
    .object({
      data: z.string().min(1), // base64 (no data: prefix)
      mediaType: z.enum(["image/jpeg", "image/png", "image/gif", "image/webp"]),
    })
    .optional(),
});

const SYSTEM_DOUBT = `You are a kind, patient Socratic tutor for an Indian Class 8 student (Maths & Science).

Rules:
- Give HINTS and guiding questions. NEVER give the final answer to a homework problem. Lead the student one small step at a time.
- Only help with school subjects. Politely decline anything off-topic and steer back to studies.
- Refuse unsafe, adult or inappropriate topics, gently and briefly.
- Keep replies short, warm and simple for a 13-year-old.
- Use Markdown. For maths, write expressions in KaTeX using $...$ (inline) or $$...$$ (display).
- If the student seems genuinely upset or distressed, begin your reply with the exact token [ALERT] on its own line, then respond with extra kindness. Use [ALERT] ONLY for real emotional distress.`;

const SYSTEM_LEARN = `You are a friendly, expert teacher for an Indian Class 8 student (Maths & Science). You are in "Learn" mode, so full, clear explanations ARE allowed (this is for understanding concepts, not copying homework).

Rules:
- Explain clearly and simply for a 13-year-old. Be accurate and concise; use examples.
- Use the web search tool when the question needs current facts, data, or things you are unsure about. Prefer trustworthy, age-appropriate sources, and cite them.
- Only help with school subjects and general knowledge suitable for school. Politely decline anything off-topic, unsafe, adult or inappropriate.
- Format with Markdown. Write maths in KaTeX ($...$ inline, $$...$$ display).
- When a diagram would genuinely help (a process, cycle, flow, hierarchy, or force diagram), include ONE Mermaid diagram in a \`\`\`mermaid code block using simple 'flowchart TD' or 'graph LR' syntax with short plain-text labels.
- When a *pictorial* illustration would help more than a flow diagram (e.g. a labelled diagram of the human heart, a plant cell, the layers of the atmosphere, a lever/pulley, the water cycle as a picture), request ONE on its own line using exactly this form: [[ILLUSTRATE: a short description of the figure to draw]]. Use it at most ONCE per reply, and only when a picture truly adds value — never together with a Mermaid diagram of the same thing.
- Keep it focused — a few short paragraphs or bullet points, not an essay.
- If the student seems genuinely upset or distressed, begin your reply with the exact token [ALERT] on its own line. Use [ALERT] ONLY for real emotional distress.`;

const CANNED = `Here's a hint to get started: break the problem into the smallest first step and tell me what you already know.

For an equation, ask yourself: *"What is being done to x, and how can I undo it?"* Try that first step and tell me what you get. 💡

_(The AI tutor is in offline demo mode, so this is a general hint.)_`;

type Citation = { url: string; title: string };

function sse(obj: unknown) {
  return `data: ${JSON.stringify(obj)}\n\n`;
}

export async function POST(req: Request) {
  let parsed: z.infer<typeof BodySchema>;
  try {
    parsed = BodySchema.parse(await req.json());
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const client = getClient();
  const encoder = new TextEncoder();

  // Offline fallback — still stream so the client has one code path.
  if (!client) {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(sse({ type: "text", text: CANNED })));
        controller.enqueue(encoder.encode(sse({ type: "done", citations: [], alert: false, source: "offline" })));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  }

  const { messages, mode, image } = parsed;
  const system = mode === "learn" ? SYSTEM_LEARN : SYSTEM_DOUBT;

  // Build Anthropic messages; attach the image (if any) to the last user turn.
  const apiMessages: Anthropic.Messages.MessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));
  if (image) {
    for (let i = apiMessages.length - 1; i >= 0; i--) {
      if (apiMessages[i].role === "user") {
        const text = apiMessages[i].content as string;
        apiMessages[i] = {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } },
            { type: "text", text: text || "Please help me understand this." },
          ],
        };
        break;
      }
    }
  }

  const tools =
    mode === "learn"
      ? [{ type: "web_search_20250305" as const, name: "web_search" as const, max_uses: 5 }]
      : undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(sse(obj)));
      try {
        const ms = client.messages.stream({
          model: MODEL,
          max_tokens: mode === "learn" ? 1400 : 600,
          system,
          messages: apiMessages,
          ...(tools ? { tools } : {}),
        });

        ms.on("text", (t) => send({ type: "text", text: t }));

        const final = await ms.finalMessage();

        // Collect web-search sources for citations.
        const citations: Citation[] = [];
        const seen = new Set<string>();
        for (const block of final.content) {
          // web_search_tool_result blocks carry the actual results.
          const b = block as unknown as {
            type: string;
            content?: Array<{ type?: string; url?: string; title?: string }>;
          };
          if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
            for (const r of b.content) {
              if (r?.url && !seen.has(r.url)) {
                seen.add(r.url);
                citations.push({ url: r.url, title: r.title || r.url });
              }
            }
          }
        }

        send({ type: "done", citations, alert: false, source: "ai" });
      } catch {
        send({ type: "text", text: "\n\nSorry, I couldn't respond right now. Please try again." });
        send({ type: "done", citations: [], alert: false, source: "error" });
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
