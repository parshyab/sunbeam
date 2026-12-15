import { describe, expect, it } from "vitest";
import { WhiteboardCommand, WhiteboardPlan } from "./commands";

describe("whiteboard commands", () => {
  it("accepts valid draw commands", () => {
    const cmd = WhiteboardCommand.parse({
      type: "draw_equation",
      id: "e1",
      latex: "\\frac{1}{2}",
      x: 10,
      y: 10,
    });
    expect(cmd.type).toBe("draw_equation");
  });

  it("rejects oversized text", () => {
    expect(() =>
      WhiteboardCommand.parse({
        type: "draw_text",
        id: "t1",
        text: "x".repeat(600),
        x: 0,
        y: 0,
      })
    ).toThrow();
  });

  it("validates plan", () => {
    const plan = WhiteboardPlan.parse({
      version: 1,
      sessionId: "s1",
      steps: [{ id: "1", narration: "Hello", commands: [] }],
    });
    expect(plan.steps).toHaveLength(1);
  });
});