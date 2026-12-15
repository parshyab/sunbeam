# ☀️ Sunbeam — AI Learning Platform (Class 8 · Maths & Science)

A working MVP: mock multi-role login, AI-assisted quiz creation, a solid student
quiz-taking flow, progress tracking, and a Socratic AI doubt tutor — all with
offline fallbacks so it **always works**, even without an API key.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and pick a demo profile (Student / Teacher / Parent).

### Enable live AI (optional)

```bash
cp .env.local.example .env.local
# then set ANTHROPIC_API_KEY=sk-ant-...
```

Model used: `claude-sonnet-5-5` (via the Anthropic SDK, in API routes only).
**No key?** Quiz generation falls back to a seeded 90-question NCERT bank and the
tutor returns a canned hint. A toast tells you the source ("AI-generated" vs
"From question bank").

## What's inside

- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · Zustand (`persist` → localStorage). No DB, no real auth.
- **Roles:** Student (Aarav, 8A), Teacher (Ms. Rao), Parent. Top nav shows role + "Switch user".
- **Teacher:** create quiz (subject → chapter → difficulty → 5/10 Qs, optional notes), AI generation with zod validation + one retry + bank fallback, review/edit/delete/regenerate questions, save draft or assign to 8A, dashboard with status + attempt counts, class performance table (× quizzes, averages, "Struggling" badge + alert banner), AI & test-mode controls.
- **Student:** Today's plan (assigned quizzes), adaptive "Practice weak topic" (≥80% → harder, <50% → easier) and revision cards; one-question-at-a-time quiz with progress bar, question palette, countdown timer, autosave across refresh, confirm-on-submit listing unanswered, no double submit, auto-submit on timeout; result page with %, per-question green/red review + explanations; retry.
- **Progress:** per-chapter accuracy bars (Strong ≥75% / Okay 50–74% / Weak <50%) + recent attempts.
- **AI tutor (`/student/ask`):** Socratic hints only (never final answers), school subjects only, refuses unsafe topics, flags distress → wellbeing alert on the teacher dashboard. Gated by parent consent, teacher switch, and test mode.
- **Parent:** consent toggle (default OFF to show the flow) + child's scores and strong/weak chapters.

## Data model

See [`lib/types.ts`](lib/types.ts). Seed data & question bank: [`lib/seed.ts`](lib/seed.ts). Store: [`lib/store.ts`](lib/store.ts).

> Tip: on the Teacher dashboard, deleting all quizzes and refreshing keeps your
> state (it's persisted). Clear the `sunbeam-store` key in localStorage to reset.
