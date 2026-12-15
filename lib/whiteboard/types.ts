import type { Subject } from "../types";
import type { WhiteboardCommandT } from "./commands";

export type WhiteboardSessionStatus = "active" | "paused" | "completed" | "archived";

export interface WhiteboardSession {
  id: string;
  studentId: string;
  subject?: Subject;
  chapter?: string;
  conceptId?: string;
  title: string;
  language: "en" | "hi";
  status: WhiteboardSessionStatus;
  canvasVersion: number;
  createdAt: number;
  updatedAt: number;
}

export interface WhiteboardCanvasElement {
  id: string;
  owner: "student" | "ai";
  command: WhiteboardCommandT;
}

export interface WhiteboardSnapshot {
  id: string;
  sessionId: string;
  sequenceNumber: number;
  elements: WhiteboardCanvasElement[];
  studentStrokes: string;
  createdAt: number;
}

export interface WhiteboardMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: number;
}

export interface WhiteboardEvent {
  id: string;
  sessionId: string;
  sequenceNumber: number;
  eventType: string;
  payload: unknown;
  createdAt: number;
}