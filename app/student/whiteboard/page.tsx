"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppChrome } from "@/components/AppChrome";
import { Button, Card, PageShell, inputCls } from "@/components/ui";
import { useStore, STUDENT_ID } from "@/lib/store";
import { whiteboardBlocked } from "@/lib/studentAccess";
import { makeId } from "@/lib/seed";
import type { WhiteboardCommandT } from "@/lib/whiteboard/commands";
import type { WhiteboardSession } from "@/lib/whiteboard/types";
import { cancelSpeech, pauseSpeech, resumeSpeech, speak, speechAvailable } from "@/lib/whiteboard/voice";
import type { Subject } from "@/lib/types";

const WhiteboardCanvas = dynamic(
  () => import("@/components/whiteboard/WhiteboardCanvas").then((m) => m.WhiteboardCanvas),
  { ssr: false, loading: () => <div className="h-[480px] animate-pulse rounded-xl bg-[var(--surface-2)]" /> }
);

function WhiteboardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const consent = useStore((s) => s.consent);
  const settings = useStore((s) => s.settings);
  const sessions = useStore((s) => s.whiteboardSessions);
  const messages = useStore((s) => s.whiteboardMessages);
  const upsertSession = useStore((s) => s.upsertWhiteboardSession);
  const addMessage = useStore((s) => s.addWhiteboardMessage);
  const saveSnapshot = useStore((s) => s.saveWhiteboardSnapshot);
  const ingestLearningEvidence = useStore((s) => s.ingestLearningEvidence);
  const learningEvidence = useStore((s) => s.learningEvidence);
  const conceptMasteries = useStore((s) => s.conceptMasteries);

  const conceptId = params.get("conceptId") ?? undefined;
  const chapter = params.get("chapter") ?? undefined;
  const subject = (params.get("subject") as Subject | null) ?? undefined;
  const titleParam = params.get("title") ?? "AI Whiteboard lesson";

  const blocked = whiteboardBlocked(
    { ...settings, whiteboardEnabled: settings.whiteboardEnabled ?? true },
    consent
  );

  const [sessionId, setSessionId] = useState<string>(() => makeId("wbs"));
  const [input, setInput] = useState("");
  const [aiElements, setAiElements] = useState<WhiteboardCommandT[]>([]);
  const [studentLines, setStudentLines] = useState<number[][]>([]);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [chat, setChat] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [panelOpen, setPanelOpen] = useState(true);
  const abortRef = useRef<AbortController | null>(null);

  const session = useMemo<WhiteboardSession>(
    () => ({
      id: sessionId,
      studentId: STUDENT_ID,
      subject,
      chapter,
      conceptId,
      title: titleParam,
      language: lang,
      status: loading ? "active" : "active",
      canvasVersion: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
    [sessionId, subject, chapter, conceptId, titleParam, lang, loading]
  );

  useEffect(() => {
    upsertSession(session);
  }, [session, upsertSession]);

  useEffect(() => {
    const t = setTimeout(() => {
      saveSnapshot({
        id: makeId("snap"),
        sessionId,
        sequenceNumber: Date.now(),
        elements: aiElements.map((command, i) => ({ id: `ai-${i}`, owner: "ai" as const, command })),
        studentStrokes: JSON.stringify(studentLines),
        createdAt: Date.now(),
      });
    }, 800);
    return () => clearTimeout(t);
  }, [aiElements, studentLines, sessionId, saveSnapshot]);

  const runSteps = useCallback(
    async (steps: { narration: string; commands: WhiteboardCommandT[] }[]) => {
      for (const step of steps) {
        if (abortRef.current?.signal.aborted) break;
        setAiElements((prev) => [...prev, ...step.commands]);
        setSpeaking(true);
        await speak(step.narration, lang);
        setSpeaking(false);
        setChat((c) => [...c, { role: "assistant", content: step.narration }]);
        addMessage({
          id: makeId("wbm"),
          sessionId,
          role: "assistant",
          content: step.narration,
          createdAt: Date.now(),
        });
      }
    },
    [lang, sessionId, addMessage]
  );

  async function send() {
    const text = input.trim();
    if (!text || loading || blocked) return;
    setInput("");
    setChat((c) => [...c, { role: "user", content: text }]);
    addMessage({ id: makeId("wbm"), sessionId, role: "user", content: text, createdAt: Date.now() });
    setLoading(true);
    cancelSpeech();
    abortRef.current = new AbortController();

    try {
      const res = await fetch(`/api/whiteboard/sessions/${sessionId}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          studentId: STUDENT_ID,
          subject,
          chapter,
          conceptId,
          language: lang,
          messages: [...chat, { role: "user", content: text }],
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok || !res.body) throw new Error("stream failed");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      const steps: { narration: string; commands: WhiteboardCommandT[] }[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const chunk of parts) {
          const line = chunk.replace(/^data: /, "");
          if (!line) continue;
          const evt = JSON.parse(line) as { type: string; step?: { narration: string; commands: WhiteboardCommandT[] } };
          if (evt.type === "explanation.step" && evt.step) steps.push(evt.step);
        }
      }
      if (steps.length) await runSteps(steps);
    } catch {
      setChat((c) => [...c, { role: "assistant", content: "Could not load the whiteboard lesson. Try again." }]);
    } finally {
      setLoading(false);
    }
  }

  async function submitConceptCheck(correct: number, total: number) {
    if (!conceptId) return;
    const res = await fetch(`/api/whiteboard/sessions/${sessionId}/assessment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: STUDENT_ID,
        conceptId,
        sessionId,
        correct,
        total,
        existingEvidence: learningEvidence,
        existingMasteries: conceptMasteries,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.evidence?.length) ingestLearningEvidence(data.evidence.slice(-1));
    }
  }

  function newSession() {
    cancelSpeech();
    setSessionId(makeId("wbs"));
    setAiElements([]);
    setStudentLines([]);
    setChat([]);
  }

  if (blocked) {
    return (
      <PageShell>
        <Card className="p-8 text-center">
          <p className="font-semibold">AI Whiteboard unavailable</p>
          <p className="mt-2 text-sm text-[var(--muted)]">{blocked}</p>
          <Button className="mt-4" onClick={() => router.push("/student")}>
            Back to dashboard
          </Button>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">{titleParam}</h1>
          <p className="text-sm text-[var(--muted)]">
            {subject ?? "Subject"} {chapter ? `· ${chapter}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={newSession}>
            New session
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setPanelOpen((p) => !p)}>
            {panelOpen ? "Hide AI panel" : "Show AI panel"}
          </Button>
          <select
            className="rounded-lg border border-[var(--border)] px-2 py-1 text-sm"
            value={lang}
            onChange={(e) => setLang(e.target.value as "en" | "hi")}
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="mb-2 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
            <span>Pen draws on canvas</span>
            {loading && <span>AI generating…</span>}
            {speaking && !paused && <span>AI speaking…</span>}
            {!speechAvailable() && <span>Voice unavailable — captions only</span>}
          </div>
          <WhiteboardCanvas
            width={Math.min(900, typeof window !== "undefined" ? window.innerWidth - 48 : 900)}
            height={480}
            aiElements={aiElements}
            studentLines={studentLines}
            onStudentStroke={(pts) => setStudentLines((lines) => [...lines.slice(0, -1), pts])}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                cancelSpeech();
                setSpeaking(false);
              }}
            >
              Stop
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                if (paused) {
                  resumeSpeech();
                  setPaused(false);
                } else {
                  pauseSpeech();
                  setPaused(true);
                }
              }}
            >
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => submitConceptCheck(1, 1)}>
              Record concept check ✓
            </Button>
          </div>
        </div>

        {panelOpen && (
          <Card className="flex max-h-[560px] flex-col overflow-hidden">
            <div className="scroll-slim flex-1 space-y-2 overflow-y-auto p-3">
              {chat.length === 0 && (
                <p className="text-sm text-[var(--muted)]">Ask a question to start a visual lesson.</p>
              )}
              {chat.map((m, i) => (
                <div key={i} className={`rounded-lg p-2 text-sm ${m.role === "user" ? "bg-[var(--primary-soft)]" : "bg-[var(--surface-2)]"}`}>
                  {m.content}
                </div>
              ))}
            </div>
            <form
              className="flex gap-2 border-t border-[var(--border)] p-3"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <input
                className={`${inputCls} min-w-0 flex-1`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask the AI teacher…"
                disabled={loading}
              />
              <Button type="submit" disabled={loading}>
                Send
              </Button>
            </form>
          </Card>
        )}
      </div>

      {sessions.length > 0 && (
        <Card className="mt-4 p-4">
          <h2 className="mb-2 text-sm font-semibold">Saved sessions</h2>
          <ul className="space-y-1 text-sm">
            {sessions.slice(0, 5).map((s) => (
              <li key={s.id}>
                <button type="button" className="text-[var(--primary)]" onClick={() => setSessionId(s.id)}>
                  {s.title} — {new Date(s.updatedAt).toLocaleString()}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </PageShell>
  );
}

export default function WhiteboardPage() {
  return (
    <AppChrome role="student">
      <Suspense fallback={<PageShell>Loading whiteboard…</PageShell>}>
        <WhiteboardInner />
      </Suspense>
    </AppChrome>
  );
}