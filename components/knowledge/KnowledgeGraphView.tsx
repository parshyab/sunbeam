"use client";

import { useCallback, useEffect, useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  useNodesState,
  useEdgesState,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { CurriculumConcept, StudentConceptMastery } from "@/lib/knowledge/types";
import type { ConceptRelationship } from "@/lib/knowledge/types";
import { layoutConcepts } from "@/lib/knowledge/layout";

const STATUS_STYLE: Record<string, string> = {
  mastered: "border-green-400 bg-green-50",
  learning: "border-blue-400 bg-blue-50",
  needs_practice: "border-amber-400 bg-amber-50",
  learning_gap: "border-red-400 bg-red-50",
  revision: "border-violet-400 bg-violet-50",
  not_started: "border-[var(--border)] bg-[var(--surface)]",
};

function ConceptNode({ data }: { data: { concept: CurriculumConcept; mastery: StudentConceptMastery | null } }) {
  const m = data.mastery;
  const status = m?.uiStatus ?? "not_started";
  const cls = STATUS_STYLE[status] ?? STATUS_STYLE.not_started;
  const score = m?.masteryScore;
  return (
    <div className={`min-w-[160px] rounded-lg border-2 px-3 py-2 shadow-sm ${cls}`}>
      <div className="text-sm font-semibold leading-tight">{data.concept.name}</div>
      <div className="mt-1 text-xs text-[var(--muted)]">
        {score !== null && score !== undefined ? `${score}%` : "No score yet"}
      </div>
      <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span className="block h-full bg-[var(--primary)]" style={{ width: `${score ?? 0}%` }} />
      </div>
    </div>
  );
}

const nodeTypes = { concept: ConceptNode };

export function KnowledgeGraphView({
  concepts,
  relationships,
  masteries,
  selectedId,
  onSelect,
  search,
}: {
  concepts: CurriculumConcept[];
  relationships: ConceptRelationship[];
  masteries: StudentConceptMastery[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  search: string;
}) {
  const positions = useMemo(() => layoutConcepts(concepts, relationships), [concepts, relationships]);

  const initialNodes: Node[] = useMemo(
    () =>
      concepts.map((c) => {
        const pos = positions.find((p) => p.id === c.id) ?? { x: 0, y: 0 };
        const mastery = masteries.find((m) => m.conceptId === c.id) ?? null;
        return {
          id: c.id,
          type: "concept",
          position: { x: pos.x, y: pos.y },
          data: { concept: c, mastery },
          selected: selectedId === c.id,
          className: search && !c.name.toLowerCase().includes(search.toLowerCase()) ? "opacity-30" : "",
        };
      }),
    [concepts, positions, masteries, selectedId, search]
  );

  const initialEdges: Edge[] = useMemo(
    () =>
      relationships
        .filter((r) => r.relationshipType === "prerequisite_of")
        .map((r) => ({
          id: r.id,
          source: r.sourceConceptId,
          target: r.targetConceptId,
          animated: true,
          label: "prerequisite",
          style: { stroke: "var(--primary)" },
        })),
    [relationships]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onNodeClick = useCallback((_: unknown, node: Node) => onSelect(node.id), [onSelect]);

  return (
    <div className="h-[min(58vh,520px)] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.3}
        maxZoom={1.8}
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <MiniMap pannable zoomable />
        <Controls />
        <Panel position="top-left" className="rounded bg-[var(--surface)]/90 px-2 py-1 text-xs text-[var(--muted)]">
          Drag to pan · Scroll to zoom
        </Panel>
      </ReactFlow>
    </div>
  );
}