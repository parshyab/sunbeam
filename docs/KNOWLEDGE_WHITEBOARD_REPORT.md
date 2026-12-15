# Sunbeam AI — Knowledge Graph & Live AI Whiteboard

## Architecture discovered

| Area | Finding |
|------|---------|
| Frontend | Next.js 16 App Router, React 19, Tailwind v4 |
| Backend | Route handlers under `app/api/*` (serverless) |
| Database | **None** — Zustand `persist` → `localStorage` (`sunbeam-store`) |
| Auth | Demo role picker (student / teacher / parent) — no separate auth system added |
| AI | Anthropic SDK in API routes (`ANTHROPIC_API_KEY`), offline fallbacks |
| Voice | Browser Web Speech API (TTS); no cloud STT wired |
| Tests | Vitest (`npm test`) — added for mastery, gaps, whiteboard commands |

Persistence for mastery, evidence, recommendations, and whiteboard sessions extends the existing store (same pattern as quizzes/attempts). API routes **compute** mastery and validate payloads; clients apply results — students cannot POST arbitrary mastery scores (server returns recalculated state from evidence).

## Features implemented

### AI Knowledge Graph (`/student/knowledge-graph`)

- Teacher-approved curriculum graph (Class 8 Maths & Science concepts + prerequisite edges)
- Interactive React Flow canvas (zoom, pan, minimap, node select, search dimming, list view)
- Overview metrics from real evidence-weighted mastery
- Concept detail panel with prerequisites, evidence, gap messaging
- Actions: AI Teacher, AI Whiteboard, practice quiz
- Quiz submission ingests learning evidence → mastery updates

### Live AI Whiteboard (`/student/whiteboard`)

- Konva canvas with student pen + AI declarative commands
- SSE orchestration from `/api/whiteboard/sessions/:id/message`
- Zod-validated command allowlist (no arbitrary JS/SVG)
- Step narration + Web Speech TTS (EN/HI), pause/stop
- Debounced session snapshots in store; concept-check assessment → evidence API
- Gated by parent consent, teacher AI switch, test mode, whiteboard switch

### Integration

- Student nav: Knowledge Graph, AI Whiteboard
- Teacher: whiteboard toggle + curriculum summary card
- Parent: mastered concepts summary (no chat content)
- Learning loop: quiz → evidence → mastery → graph → whiteboard → concept check → graph

## Key files

**New:** `lib/knowledge/*`, `lib/whiteboard/*`, `app/student/knowledge-graph/page.tsx`, `app/student/whiteboard/page.tsx`, `components/knowledge/*`, `components/whiteboard/*`, `app/api/knowledge-graph/**`, `app/api/whiteboard/**`, `lib/studentAccess.ts`, `vitest.config.ts`, tests under `lib/**/*.test.ts`

**Modified:** `lib/store.ts`, `lib/types.ts`, `components/AppChrome.tsx`, quiz submit flow, teacher/parent dashboards, `package.json`

## API endpoints

- `GET /api/knowledge-graph`
- `POST /api/knowledge-graph/evidence|mastery|recommendations|recalculate`
- `POST /api/knowledge-graph/concepts/:id`
- `POST /api/knowledge-graph/history/:conceptId`
- `POST /api/knowledge-graph/diagnostic`
- `POST /api/whiteboard/sessions/:id/message` (SSE)
- `POST /api/whiteboard/sessions/:id/assessment|cancel`

## Dependencies added

- `@xyflow/react` — knowledge graph UI
- `konva`, `react-konva` — whiteboard canvas
- `vitest` — unit tests

## Environment variables

Unchanged: `ANTHROPIC_API_KEY` (whiteboard + tutor). Optional `OPENAI_API_KEY` for illustrations only.

## Tests & build

```bash
npm test      # 8 passed
npm run build # success
npm run lint  # success
```

## Known limitations

- **No server DB** — mastery/sessions are per-browser until a database is added; APIs are validation/compute services.
- **Demo auth** — not production multi-tenant isolation.
- Whiteboard toolbar/export/PDF, full STT, graph replay, and teacher relationship approval UI are minimal but extensible.
- Hindi TTS quality depends on the browser/OS voices installed.

## Manual verification

1. Log in as student → complete a quiz → open Knowledge Graph → see mastery % on nodes.
2. Select a weak concept → Open AI Whiteboard → ask a question → see drawing + narration.
3. Record concept check → refresh → mastery persists in graph.
4. Teacher: disable whiteboard or enable test mode → student blocked.
5. Parent: enable AI consent → whiteboard/tutor available.

## Deployment

Standard Vercel deploy; new routes are serverless-compatible. No new secrets required beyond existing Anthropic key for live AI whiteboard plans.