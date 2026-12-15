"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  Attempt,
  ParentConsent,
  Quiz,
  Role,
  Settings,
  TutorAlert,
  User,
} from "./types";
import type { LearningEvidence, LearningRecommendation, MasteryHistoryEntry, StudentConceptMastery } from "./knowledge/types";
import { ingestEvidenceBatch, type KnowledgeStateSlice } from "./knowledge/sync";
import type { WhiteboardMessage, WhiteboardSession, WhiteboardSnapshot } from "./whiteboard/types";
import { questionsBy, makeId } from "./seed";

export const STUDENT_ID = "aarav";

export const DEMO_USERS: User[] = [
  { id: "aarav", role: "student", name: "Aarav Sharma", detail: "Class 8A", studentId: "aarav" },
  { id: "rao", role: "teacher", name: "Ms. Rao", detail: "Maths & Science" },
  { id: "parent", role: "parent", name: "Aarav's Parent", detail: "Guardian of Aarav (8A)", studentId: "aarav" },
];

// Classmates (plus Aarav) used in the teacher class table.
export interface Classmate {
  id: string;
  name: string;
}
export const CLASSMATES: Classmate[] = [
  { id: "aarav", name: "Aarav Sharma" },
  { id: "diya", name: "Diya Patel" },
  { id: "kabir", name: "Kabir Singh" },
  { id: "meera", name: "Meera Nair" },
  { id: "rohan", name: "Rohan Gupta" },
  { id: "sara", name: "Sara Khan" },
];

// ───────────────────────────── seed quizzes & attempts ─────────────────────────────

function seedQuizzes(): Quiz[] {
  const q1: Quiz = {
    id: "seed-quiz-1",
    title: "Rational Numbers — Warm-up",
    subject: "Maths",
    chapter: "Rational Numbers",
    difficulty: "easy",
    questions: questionsBy("Maths", "Rational Numbers", "easy"),
    timeLimitMin: 5,
    assignedTo: "8A",
    status: "assigned",
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
  };
  const q2: Quiz = {
    id: "seed-quiz-2",
    title: "Microorganisms — Class Test",
    subject: "Science",
    chapter: "Microorganisms",
    difficulty: "medium",
    questions: questionsBy("Science", "Microorganisms", "medium"),
    timeLimitMin: 8,
    assignedTo: "8A",
    status: "assigned",
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 1,
  };
  return [q1, q2];
}

/** Build a synthetic attempt where `numCorrect` of the quiz's questions are right. */
function synthAttempt(quiz: Quiz, studentId: string, numCorrect: number, daysAgo: number): Attempt {
  const total = quiz.questions.length;
  const correctCount = Math.max(0, Math.min(numCorrect, total));
  const answers: number[] = [];
  const perQuestion = quiz.questions.map((q, i) => {
    const correct = i < correctCount;
    // Record a plausible chosen answer: the correct one if correct, else a wrong index.
    answers.push(correct ? q.correctIndex : (q.correctIndex + 1) % 4);
    return { questionId: q.id, correct, chapter: q.chapter };
  });
  const submittedAt = Date.now() - 1000 * 60 * 60 * 24 * daysAgo;
  return {
    id: makeId("att"),
    quizId: quiz.id,
    studentId,
    answers,
    score: correctCount,
    total,
    perQuestion,
    startedAt: submittedAt - 1000 * 60 * 6,
    submittedAt,
  };
}

function seedAttempts(quizzes: Quiz[]): Attempt[] {
  const [q1, q2] = quizzes;
  // scores per classmate (excluding Aarav, who starts fresh) — out of 5 each.
  // Rohan is deliberately struggling (averages under 50%).
  const plan: { id: string; c1: number; c2: number }[] = [
    { id: "diya", c1: 5, c2: 4 },
    { id: "kabir", c1: 3, c2: 4 },
    { id: "meera", c1: 4, c2: 5 },
    { id: "rohan", c1: 1, c2: 2 },
    { id: "sara", c1: 4, c2: 3 },
  ];
  const attempts: Attempt[] = [];
  for (const p of plan) {
    attempts.push(synthAttempt(q1, p.id, p.c1, 2));
    attempts.push(synthAttempt(q2, p.id, p.c2, 1));
  }
  return attempts;
}

const INITIAL_QUIZZES = seedQuizzes();
const INITIAL_ATTEMPTS = seedAttempts(INITIAL_QUIZZES);

// ───────────────────────────── store ─────────────────────────────

export interface QuizDraft {
  answers: number[]; // -1 = unanswered
  startedAt: number;
}

interface SunbeamState {
  hydrated: boolean;
  currentUser: User | null;
  quizzes: Quiz[];
  attempts: Attempt[];
  consent: ParentConsent;
  settings: Settings;
  alerts: TutorAlert[];
  drafts: Record<string, QuizDraft>;

  learningEvidence: LearningEvidence[];
  conceptMasteries: StudentConceptMastery[];
  masteryHistory: MasteryHistoryEntry[];
  recommendations: LearningRecommendation[];

  whiteboardSessions: WhiteboardSession[];
  whiteboardSnapshots: WhiteboardSnapshot[];
  whiteboardMessages: WhiteboardMessage[];

  setHydrated: (v: boolean) => void;
  login: (role: Role) => void;
  logout: () => void;

  addQuiz: (quiz: Quiz) => void;
  updateQuiz: (id: string, patch: Partial<Quiz>) => void;
  deleteQuiz: (id: string) => void;

  addAttempt: (attempt: Attempt) => void;
  ingestLearningEvidence: (rows: LearningEvidence[]) => void;
  setRecommendations: (rows: LearningRecommendation[]) => void;
  upsertWhiteboardSession: (session: WhiteboardSession) => void;
  deleteWhiteboardSession: (id: string) => void;
  saveWhiteboardSnapshot: (snapshot: WhiteboardSnapshot) => void;
  addWhiteboardMessage: (msg: WhiteboardMessage) => void;

  setConsent: (aiAllowed: boolean) => void;
  setSettings: (patch: Partial<Settings>) => void;

  addAlert: (studentId: string, studentName: string, message: string) => void;
  clearAlert: (id: string) => void;

  setDraft: (quizId: string, draft: QuizDraft) => void;
  clearDraft: (quizId: string) => void;

  resetDemo: () => void;
}

export const useStore = create<SunbeamState>()(
  persist(
    (set) => ({
      hydrated: false,
      currentUser: null,
      quizzes: INITIAL_QUIZZES,
      attempts: INITIAL_ATTEMPTS,
      consent: { studentId: STUDENT_ID, aiAllowed: false },
      settings: { aiEnabled: true, testMode: false, whiteboardEnabled: true },
      alerts: [],
      drafts: {},
      learningEvidence: [],
      conceptMasteries: [],
      masteryHistory: [],
      recommendations: [],
      whiteboardSessions: [],
      whiteboardSnapshots: [],
      whiteboardMessages: [],

      setHydrated: (v) => set({ hydrated: v }),

      login: (role) => {
        const user = DEMO_USERS.find((u) => u.role === role) ?? null;
        set({ currentUser: user });
      },
      logout: () => set({ currentUser: null }),

      addQuiz: (quiz) => set((s) => ({ quizzes: [quiz, ...s.quizzes] })),
      updateQuiz: (id, patch) =>
        set((s) => ({
          quizzes: s.quizzes.map((q) => (q.id === id ? { ...q, ...patch } : q)),
        })),
      deleteQuiz: (id) => set((s) => ({ quizzes: s.quizzes.filter((q) => q.id !== id) })),

      addAttempt: (attempt) => set((s) => ({ attempts: [attempt, ...s.attempts] })),

      ingestLearningEvidence: (rows) =>
        set((s) => {
          const studentId = rows[0]?.studentId ?? STUDENT_ID;
          const slice: KnowledgeStateSlice = {
            learningEvidence: s.learningEvidence,
            conceptMasteries: s.conceptMasteries,
            masteryHistory: s.masteryHistory,
            recommendations: s.recommendations,
          };
          return ingestEvidenceBatch(studentId, slice, rows);
        }),

      setRecommendations: (rows) => set({ recommendations: rows }),

      upsertWhiteboardSession: (session) =>
        set((s) => {
          const rest = s.whiteboardSessions.filter((x) => x.id !== session.id);
          return { whiteboardSessions: [session, ...rest] };
        }),

      deleteWhiteboardSession: (id) =>
        set((s) => ({
          whiteboardSessions: s.whiteboardSessions.filter((x) => x.id !== id),
          whiteboardSnapshots: s.whiteboardSnapshots.filter((x) => x.sessionId !== id),
          whiteboardMessages: s.whiteboardMessages.filter((x) => x.sessionId !== id),
        })),

      saveWhiteboardSnapshot: (snapshot) =>
        set((s) => {
          const rest = s.whiteboardSnapshots.filter(
            (x) => !(x.sessionId === snapshot.sessionId && x.sequenceNumber === snapshot.sequenceNumber)
          );
          return { whiteboardSnapshots: [snapshot, ...rest].slice(0, 200) };
        }),

      addWhiteboardMessage: (msg) =>
        set((s) => ({ whiteboardMessages: [...s.whiteboardMessages, msg] })),

      setConsent: (aiAllowed) => set({ consent: { studentId: STUDENT_ID, aiAllowed } }),
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      addAlert: (studentId, studentName, message) =>
        set((s) => ({
          alerts: [
            { id: makeId("alert"), studentId, studentName, message, createdAt: Date.now() },
            ...s.alerts,
          ],
        })),
      clearAlert: (id) => set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) })),

      setDraft: (quizId, draft) => set((s) => ({ drafts: { ...s.drafts, [quizId]: draft } })),
      clearDraft: (quizId) =>
        set((s) => {
          const next = { ...s.drafts };
          delete next[quizId];
          return { drafts: next };
        }),

      resetDemo: () =>
        set({
          currentUser: null,
          quizzes: seedQuizzes(),
          attempts: seedAttempts(seedQuizzes()),
          consent: { studentId: STUDENT_ID, aiAllowed: false },
          settings: { aiEnabled: true, testMode: false, whiteboardEnabled: true },
          alerts: [],
          drafts: {},
          learningEvidence: [],
          conceptMasteries: [],
          masteryHistory: [],
          recommendations: [],
          whiteboardSessions: [],
          whiteboardSnapshots: [],
          whiteboardMessages: [],
        }),
    }),
    {
      name: "sunbeam-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        currentUser: s.currentUser,
        quizzes: s.quizzes,
        attempts: s.attempts,
        consent: s.consent,
        settings: s.settings,
        alerts: s.alerts,
        drafts: s.drafts,
        learningEvidence: s.learningEvidence,
        conceptMasteries: s.conceptMasteries,
        masteryHistory: s.masteryHistory,
        recommendations: s.recommendations,
        whiteboardSessions: s.whiteboardSessions,
        whiteboardSnapshots: s.whiteboardSnapshots,
        whiteboardMessages: s.whiteboardMessages,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
