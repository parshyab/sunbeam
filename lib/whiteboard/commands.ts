import { z } from "zod";

const Point = z.tuple([z.number(), z.number()]);

const DrawShape = z.object({
  type: z.literal("draw_shape"),
  id: z.string().max(64),
  shape: z.enum(["rectangle", "circle", "triangle", "ellipse"]),
  x: z.number().min(-5000).max(5000),
  y: z.number().min(-5000).max(5000),
  width: z.number().min(1).max(4000),
  height: z.number().min(1).max(4000),
  color: z.string().max(24).optional(),
  label: z.string().max(200).optional(),
});

const DrawLine = z.object({
  type: z.literal("draw_line"),
  id: z.string().max(64),
  points: z.array(Point).min(2).max(100),
  color: z.string().max(24).optional(),
});

const DrawArrow = z.object({
  type: z.literal("draw_arrow"),
  id: z.string().max(64),
  points: z.array(Point).min(2).max(2),
  color: z.string().max(24).optional(),
});

const DrawText = z.object({
  type: z.literal("draw_text"),
  id: z.string().max(64),
  text: z.string().max(500),
  x: z.number(),
  y: z.number(),
  fontSize: z.number().min(8).max(72).optional(),
  color: z.string().max(24).optional(),
});

const DrawEquation = z.object({
  type: z.literal("draw_equation"),
  id: z.string().max(64),
  latex: z.string().max(400),
  x: z.number(),
  y: z.number(),
});

const DrawGraph = z.object({
  type: z.literal("draw_graph"),
  id: z.string().max(64),
  expressions: z.array(z.string().max(120)).min(1).max(3),
  x: z.number(),
  y: z.number(),
  width: z.number().min(100).max(800),
  height: z.number().min(100).max(600),
});

const HighlightRegion = z.object({
  type: z.literal("highlight_region"),
  targetId: z.string().max(64).optional(),
  region: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }),
});

const FocusViewport = z.object({
  type: z.literal("focus_viewport"),
  region: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }),
});

const AskQuestion = z.object({
  type: z.literal("ask_question"),
  id: z.string().max(64),
  prompt: z.string().max(500),
});

const RemoveElement = z.object({
  type: z.literal("remove_element"),
  id: z.string().max(64),
});

const ClearAiElements = z.object({ type: z.literal("clear_ai_elements") });

export const WhiteboardCommand = z.discriminatedUnion("type", [
  DrawShape,
  DrawLine,
  DrawArrow,
  DrawText,
  DrawEquation,
  DrawGraph,
  HighlightRegion,
  FocusViewport,
  AskQuestion,
  RemoveElement,
  ClearAiElements,
]);

export const WhiteboardStep = z.object({
  id: z.string().max(64),
  narration: z.string().max(2000),
  commands: z.array(WhiteboardCommand).max(40),
});

export const WhiteboardPlan = z.object({
  version: z.literal(1),
  sessionId: z.string().max(64),
  steps: z.array(WhiteboardStep).max(30),
});

export type WhiteboardCommandT = z.infer<typeof WhiteboardCommand>;
export type WhiteboardPlanT = z.infer<typeof WhiteboardPlan>;