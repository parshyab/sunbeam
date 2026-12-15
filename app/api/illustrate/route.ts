import { z } from "zod";
import { getClient, MODEL } from "@/lib/anthropic";

/**
 * Generates a single educational illustration for a Class-8 topic.
 *
 * Provider order:
 *   1. A real raster image model, if an image API key is configured
 *      (OPENAI_API_KEY or IMAGE_API_KEY → OpenAI Images API, model gpt-image-1).
 *   2. Fallback: an SVG illustration drawn by Claude (uses ANTHROPIC_API_KEY),
 *      so figures work even without a dedicated image provider.
 *
 * Always returns { image: <data URL>, source } so the client renders it the same way.
 */

const BodySchema = z.object({
  prompt: z.string().min(1).max(500),
});

const SVG_SYSTEM = `You draw clean, labelled educational illustrations as SVG for an Indian Class 8 student (Maths & Science).

Rules:
- Output ONLY a single valid <svg>...</svg> element. No Markdown, no code fences, no commentary.
- Use viewBox="0 0 640 420", width and height omitted so it scales.
- NO <script>, NO external links, NO <image href>, NO foreignObject. Only shapes, paths, text, gradients.
- Light background, clear outlines, readable labels (font-family="sans-serif"). Use a small, friendly colour palette.
- Make it genuinely informative and age-appropriate — a clear diagram, not abstract art.`;

async function openAIImage(prompt: string, key: string): Promise<string | null> {
  try {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.IMAGE_MODEL || "gpt-image-1",
        prompt: `A clear, labelled, age-appropriate educational illustration for a Class 8 (age ~13) student. ${prompt}`,
        size: "1024x1024",
        n: 1,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
    const item = data.data?.[0];
    if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
    if (item?.url) return item.url;
    return null;
  } catch {
    return null;
  }
}

async function svgIllustration(prompt: string): Promise<string | null> {
  const client = getClient();
  if (!client) return null;
  try {
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 6000,
      system: SVG_SYSTEM,
      messages: [{ role: "user", content: `Draw: ${prompt}` }],
    });
    const text = msg.content
      .filter((b): b is { type: "text"; text: string; citations: null } => b.type === "text")
      .map((b) => b.text)
      .join("");
    const start = text.search(/<svg[\s>]/i);
    if (start < 0) return null;
    const closeIdx = text.lastIndexOf("</svg>");
    // Handle truncation: if the closing tag is missing, close it ourselves.
    let svg = closeIdx > start ? text.slice(start, closeIdx + 6) : text.slice(start) + "</svg>";
    // Safety: strip anything script-like even though we also sandbox via <img>.
    if (/<script|href\s*=|foreignObject|onload|onerror/i.test(svg)) {
      svg = svg.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\s(on\w+|href)\s*=\s*"[^"]*"/gi, "");
    }
    return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const imageKey = process.env.OPENAI_API_KEY || process.env.IMAGE_API_KEY;
  if (imageKey) {
    const image = await openAIImage(body.prompt, imageKey);
    if (image) return Response.json({ image, source: "openai" });
  }

  const svg = await svgIllustration(body.prompt);
  if (svg) return Response.json({ image: svg, source: "svg" });

  return Response.json({ error: "Could not generate an illustration." }, { status: 502 });
}
