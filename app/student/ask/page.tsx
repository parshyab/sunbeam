"use client";

import { useEffect, useRef, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { Button, Card, PageShell, SectionTitle, inputCls } from "@/components/ui";
import { RichMessage } from "@/components/RichMessage";
import { useStore } from "@/lib/store";
import { IconLock, IconChat, IconArrowRight, IconTarget, IconBook, IconImage, IconX } from "@/components/icons";

type Mode = "doubt" | "learn";
type ImagePayload = { data: string; mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp" };
interface Citation {
  url: string;
  title: string;
}
interface Msg {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  image?: string; // preview data URL (user messages)
  illustrations?: string[]; // generated illustration data URLs (assistant messages)
}

const ILLUSTRATE_RE = /\[\[ILLUSTRATE:\s*([^\]]+)\]\]/gi;

const STARTERS: Record<Mode, string[]> = {
  doubt: [
    "How do I solve 2x + 3 = 11?",
    "I'm stuck on square roots, give me a hint",
    "How do I start a force diagram question?",
  ],
  learn: [
    "Explain the nitrogen cycle with a diagram",
    "Why does pressure increase with depth?",
    "What are the latest facts about crop production in India?",
  ],
};

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function Chat() {
  const consent = useStore((s) => s.consent);
  const settings = useStore((s) => s.settings);
  const currentUser = useStore((s) => s.currentUser);
  const addAlert = useStore((s) => s.addAlert);

  const [mode, setMode] = useState<Mode>("doubt");
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Hi Aarav! I'm your study buddy. In **Doubt** mode I give hints so you solve it yourself. Switch to **Learn** mode for full explanations, diagrams and web sources.",
    },
  ]);
  const [input, setInput] = useState("");
  const [image, setImage] = useState<(ImagePayload & { preview: string }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const blocked = settings.testMode
    ? "Test mode is on. The AI tutor is disabled during tests. Ask your teacher if you need help."
    : !settings.aiEnabled
    ? "Your teacher has turned the AI tutor off for now."
    : !consent.aiAllowed
    ? "Your parent hasn't allowed the AI tutor yet. Ask them to enable it from the Parent screen."
    : null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  function pickImage(file: File) {
    if (file.size > 5 * 1024 * 1024) return;
    const okTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
    const mediaType = okTypes.find((t) => t === file.type);
    if (!mediaType) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const data = dataUrl.split(",")[1] ?? "";
      setImage({ data, mediaType, preview: dataUrl });
    };
    reader.readAsDataURL(file);
  }

  function updateLastAssistant(updater: (m: Msg) => Msg) {
    setMessages((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i >= 0; i--) {
        if (copy[i].role === "assistant") {
          copy[i] = updater(copy[i]);
          break;
        }
      }
      return copy;
    });
  }

  async function send(text: string) {
    const trimmed = text.trim();
    if ((!trimmed && !image) || loading || blocked) return;

    const outgoingImage = image;
    const history: Msg[] = [
      ...messages,
      { role: "user", content: trimmed || "(image)", image: outgoingImage?.preview },
    ];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setImage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          image: outgoingImage ? { data: outgoingImage.data, mediaType: outgoingImage.mediaType } : undefined,
          messages: history
            .filter((m, i) => !(i === 0 && m.role === "assistant"))
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.body) throw new Error("no stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let raw = "";
      let illustratePrompt: string | null = null;

      const render = () => {
        const stripped = raw
          .replace(/^\s*\[ALERT\][ \t]*\n?/, "")
          .replace(/\[ALERT\]/g, "")
          .replace(ILLUSTRATE_RE, "")
          .trim();
        updateLastAssistant((m) => ({ ...m, content: stripped }));
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;
          const obj = JSON.parse(line.slice(5).trim());
          if (obj.type === "text") {
            raw += obj.text;
            render();
          } else if (obj.type === "done") {
            const alert = /\[ALERT\]/.test(raw);
            const citations: Citation[] = obj.citations ?? [];
            updateLastAssistant((m) => ({ ...m, citations }));
            const match = ILLUSTRATE_RE.exec(raw);
            ILLUSTRATE_RE.lastIndex = 0;
            if (match) illustratePrompt = match[1].trim();
            if (alert && currentUser?.studentId) {
              addAlert(currentUser.studentId, currentUser.name, trimmed || "(sent an image)");
            }
          }
        }
      }
      if (!raw.trim()) updateLastAssistant((m) => ({ ...m, content: "Sorry, I couldn't respond. Please try again." }));

      // Generate an illustration if the tutor asked for one.
      if (illustratePrompt) {
        setDrawing(true);
        try {
          const r = await fetch("/api/illustrate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: illustratePrompt }),
          });
          if (r.ok) {
            const { image: img } = (await r.json()) as { image?: string };
            if (img) updateLastAssistant((m) => ({ ...m, illustrations: [...(m.illustrations ?? []), img] }));
          }
        } catch {
          /* illustration is best-effort */
        } finally {
          setDrawing(false);
        }
      }
    } catch {
      updateLastAssistant((m) => ({ ...m, content: "Something went wrong. Please try again." }));
    } finally {
      setLoading(false);
    }
  }

  const lastAssistantEmpty = messages[messages.length - 1]?.role === "assistant" && !messages[messages.length - 1].content;

  return (
    <PageShell>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle
          className="mb-0 min-w-0 flex-1"
          title="Ask the AI tutor"
          subtitle={
            mode === "doubt"
              ? "Doubt mode — hints and guiding questions, never the final answer."
              : "Learn mode — full explanations with diagrams and web sources."
          }
        />
        {/* Mode toggle */}
        <div className="flex h-10 w-full shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-0.5 sm:w-auto">
          {(["doubt", "learn"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex h-full flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors sm:flex-initial ${
                mode === m ? "bg-[var(--surface)] text-[var(--foreground)] shadow-sm" : "text-[var(--muted)]"
              }`}
            >
              {m === "doubt" ? <IconTarget size={15} /> : <IconBook size={15} />}
              {m === "doubt" ? "Doubt" : "Learn"}
            </button>
          ))}
        </div>
      </div>

      {blocked ? (
        <Card className="flex flex-col items-center p-10 text-center">
          <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--muted)]">
            <IconLock size={22} />
          </span>
          <p className="font-semibold">AI tutor is unavailable</p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--muted)]">{blocked}</p>
        </Card>
      ) : (
        <Card className="flex h-[66vh] flex-col overflow-hidden">
          <div ref={scrollRef} className="scroll-slim flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <span className="mr-2 mt-0.5 hidden h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)] sm:grid">
                    <IconChat size={15} />
                  </span>
                )}
                <div
                  className={`max-w-[85%] min-w-0 rounded-2xl px-4 py-2.5 ${
                    m.role === "user"
                      ? "rounded-br-md bg-[var(--primary)] text-white"
                      : "rounded-bl-md bg-[var(--surface-2)] text-[var(--foreground)]"
                  }`}
                >
                  {m.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image} alt="attachment" className="mb-2 max-h-48 rounded-lg" />
                  )}
                  {m.role === "assistant" ? (
                    m.content ? (
                      <RichMessage content={m.content} />
                    ) : null
                  ) : (
                    <span className="whitespace-pre-wrap text-sm leading-relaxed">{m.content}</span>
                  )}
                  {m.illustrations?.map((src, ii) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={ii}
                      src={src}
                      alt="illustration"
                      className="mt-3 max-h-64 w-full max-w-full rounded-lg border border-[var(--border)] bg-white object-contain"
                    />
                  ))}
                  {drawing && i === messages.length - 1 && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--primary)]" />
                      Drawing an illustration…
                    </div>
                  )}
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-2)]">
                        Sources
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {m.citations.map((c, ci) => (
                          <a
                            key={ci}
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={c.title}
                            className="inline-flex max-w-[220px] items-center gap-1 truncate rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--muted)] hover:border-[var(--primary-soft-border)] hover:text-[var(--primary)]"
                          >
                            <span className="truncate">{hostOf(c.url)}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && lastAssistantEmpty && (
              <div className="flex justify-start">
                <span className="mr-2 mt-0.5 hidden h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)] sm:grid">
                  <IconChat size={15} />
                </span>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-[var(--surface-2)] px-4 py-3">
                  {mode === "learn" && <span className="text-xs text-[var(--muted)]">searching…</span>}
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--muted-2)] [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--muted-2)] [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--muted-2)]" />
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="pt-2">
                <div className="mb-2 text-xs font-medium text-[var(--muted-2)]">Try asking</div>
                <div className="flex flex-wrap gap-2">
                  {STARTERS[mode].map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--muted)] transition-colors hover:border-[var(--primary-soft-border)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="border-t border-[var(--border)] bg-[var(--surface)] p-3">
            {image && (
              <div className="mb-2 flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.preview} alt="to send" className="h-14 w-14 rounded-lg object-cover" />
                <button
                  onClick={() => setImage(null)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--muted)] hover:bg-[var(--surface-2)]"
                >
                  <IconX size={13} /> Remove
                </button>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) pickImage(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Attach a photo of your problem"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[var(--border-strong)] text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)]"
              >
                <IconImage size={18} />
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={mode === "doubt" ? "Describe what you're stuck on…" : "Ask anything about your subjects…"}
                className={`${inputCls} min-w-0 flex-1`}
              />
              <Button type="submit" className="shrink-0" disabled={loading || (!input.trim() && !image)}>
                Send <IconArrowRight size={15} />
              </Button>
            </form>
          </div>
        </Card>
      )}
    </PageShell>
  );
}

export default function Page() {
  return (
    <AppChrome role="student">
      <Chat />
    </AppChrome>
  );
}
