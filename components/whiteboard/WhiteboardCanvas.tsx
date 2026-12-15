"use client";

import { useEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle, Line, Text, Group } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Stage as KonvaStage } from "konva/lib/Stage";
import type { WhiteboardCommandT } from "@/lib/whiteboard/commands";
import katex from "katex";

export function WhiteboardCanvas({
  width,
  height,
  aiElements,
  studentLines,
  onStudentStroke,
}: {
  width: number;
  height: number;
  aiElements: WhiteboardCommandT[];
  studentLines: number[][];
  onStudentStroke: (points: number[]) => void;
}) {
  const [drawing, setDrawing] = useState(false);
  const strokeRef = useRef<number[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = "katex-whiteboard";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css";
      document.head.appendChild(link);
    }
  }, []);

  return (
    <Stage
      width={width}
      height={height}
      className="rounded-xl border border-[var(--border)] bg-white shadow-inner"
      onMouseDown={(e: KonvaEventObject<MouseEvent>) => {
        if (e.target !== e.target.getStage()) return;
        setDrawing(true);
        const pos = (e.target.getStage() as KonvaStage | null)?.getPointerPosition();
        if (!pos) return;
        strokeRef.current = [pos.x, pos.y];
      }}
      onMousemove={(e: KonvaEventObject<MouseEvent>) => {
        if (!drawing) return;
        const pos = (e.target.getStage() as KonvaStage | null)?.getPointerPosition();
        if (!pos) return;
        strokeRef.current = strokeRef.current.concat([pos.x, pos.y]);
        onStudentStroke([...strokeRef.current]);
      }}
      onMouseup={() => {
        setDrawing(false);
        strokeRef.current = [];
      }}
    >
      <Layer>
        {aiElements.map((cmd, i) => (
          <CommandShape key={"id" in cmd && cmd.id ? cmd.id : `cmd-${i}`} cmd={cmd} />
        ))}
        {studentLines.map((pts, i) => (
          <Line key={`s-${i}`} points={pts} stroke="#4338ca" strokeWidth={2} tension={0.4} lineCap="round" />
        ))}
      </Layer>
    </Stage>
  );
}

function CommandShape({ cmd }: { cmd: WhiteboardCommandT }) {
  const color = "color" in cmd && cmd.color ? cmd.color : "#1e293b";

  if (cmd.type === "draw_shape" && cmd.shape === "rectangle") {
    return <Rect x={cmd.x} y={cmd.y} width={cmd.width} height={cmd.height} stroke={color} strokeWidth={2} />;
  }
  if (cmd.type === "draw_shape" && cmd.shape === "circle") {
    return <Circle x={cmd.x + cmd.width / 2} y={cmd.y + cmd.height / 2} radius={Math.min(cmd.width, cmd.height) / 2} stroke={color} strokeWidth={2} />;
  }
  if (cmd.type === "draw_line" || cmd.type === "draw_arrow") {
    const flat = cmd.points.flat();
    return <Line points={flat} stroke={color} strokeWidth={2} lineCap="round" />;
  }
  if (cmd.type === "draw_text") {
    return (
      <Text
        x={cmd.x}
        y={cmd.y}
        text={cmd.text}
        fontSize={cmd.fontSize ?? 16}
        fill={cmd.color ?? color}
        width={360}
        wrap="word"
      />
    );
  }
  if (cmd.type === "draw_equation") {
    let html = cmd.latex;
    try {
      html = katex.renderToString(cmd.latex, { throwOnError: false, displayMode: false });
    } catch {
      html = cmd.latex;
    }
    return (
      <Group x={cmd.x} y={cmd.y}>
        <Text text={cmd.latex} fontSize={18} fill={color} />
        <Text text={html.replace(/<[^>]+>/g, "")} fontSize={12} y={22} fill="var(--muted)" />
      </Group>
    );
  }
  if (cmd.type === "highlight_region") {
    return (
      <Rect
        x={cmd.region.x}
        y={cmd.region.y}
        width={cmd.region.width}
        height={cmd.region.height}
        fill="rgba(250,204,21,0.25)"
        stroke="#eab308"
      />
    );
  }
  return null;
}