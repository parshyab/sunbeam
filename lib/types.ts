export type Subject = "Maths" | "Science";

export type Difficulty = "easy" | "medium" | "hard";

export type Role = "student" | "teacher" | "parent";

export interface User {
  id: string;
  role: Role;
  name: string;
  /** For students: their class section. For teachers: subjects taught. For parents: the child's name. */
  detail: string;
  /** Student id this user is associated with (student -> self, parent -> child). */
  studentId?: string;
}

export interface Question {
  id: string;
  subject: Subject;
  chapter: string;
  difficulty: Difficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: number; // 0..3
  explanation: string;
  hint: string;
}

export type QuizStatus = "draft" | "assigned";

export interface Quiz {
  id: string;
  title: string;
  subject: Subject;
  chapter: string;
  difficulty: Difficulty;
  /** Questions are embedded so edits/regeneration are self-contained. */
  questions: Question[];
  timeLimitMin?: number;
  assignedTo: "8A";
  status: QuizStatus;
  createdAt: number;
  /** True for self-generated practice/revision quizzes (hidden from the teacher list). */
  practice?: boolean;
  /** Optional label e.g. "Practice" or "Revision" shown to the student. */
  kind?: "assigned" | "practice" | "revision";
}

export interface PerQuestionResult {
  questionId: string;
  correct: boolean;
  chapter: string;
}

export interface Attempt {
  id: string;
  quizId: string;
  studentId: string;
  answers: number[]; // index chosen per question, -1 if unanswered
  score: number;
  total: number;
  perQuestion: PerQuestionResult[];
  startedAt: number;
  submittedAt: number;
}

export interface ParentConsent {
  studentId: string;
  aiAllowed: boolean;
}

export interface Settings {
  aiEnabled: boolean; // teacher master switch
  testMode: boolean; // exam mode: disables AI tutor
  whiteboardEnabled: boolean; // teacher master switch for AI whiteboard
}

export interface TutorAlert {
  id: string;
  studentId: string;
  studentName: string;
  message: string;
  createdAt: number;
}

export interface ChapterStat {
  chapter: string;
  subject: Subject;
  correct: number;
  total: number;
  accuracy: number; // 0..100
  label: "Strong" | "Okay" | "Weak";
}
