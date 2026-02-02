"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  type NodeTypes,
  type OnNodesChange,
  type OnEdgesChange,
  type OnSelectionChangeFunc,
  applyNodeChanges,
  applyEdgeChanges,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useCanvasStore } from "@/stores/canvas-store";
import { ImageNode } from "./image-node";
import { EmptyCanvas } from "./empty-canvas";
import { PromptPanel } from "@/components/generation/prompt-panel";
import { StudioHeader } from "@/components/studio/studio-header";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { getLayoutedElements } from "@/lib/layout";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";
import type { ImageNodeData } from "@/types/canvas";

// Define node types outside component to prevent re-renders
const nodeTypes: NodeTypes = {
  imageNode: ImageNode,
};

interface CanvasWorkspaceProps {
  canvasId: Id<"canvases">;
}

export function CanvasWorkspace({ canvasId }: CanvasWorkspaceProps) {
  const { fitView } = useReactFlow();
  const initialLayoutDone = useRef(false);
  
  const {
    selectedNodeId,
    setSelectedNodeId,
    setPromptPanelOpen,
  } = useCanvasStore();

  // Fetch canvas and nodes data
  const canvas = useQuery(api.canvases.get, { id: canvasId });
  const dbNodes = useQuery(api.nodes.listByCanvas, { canvasId });
  const updateNodePosition = useMutation(api.nodes.updatePosition);
  const updateViewport = useMutation(api.canvases.updateViewport);
  const deleteNode = useMutation(api.nodes.remove);

  // React Flow state with proper types
  const [nodes, setNodes] = useState<Node<ImageNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  // Handle node deletion
  const handleDeleteNode = useCallback(async () => {
    if (!selectedNodeId) return;
    
    try {
      await deleteNode({ id: selectedNodeId });
      setSelectedNodeId(null);
      toast.success("Node deleted");
    } catch (error) {
      toast.error("Failed to delete node");
    }
  }, [selectedNodeId, deleteNode, setSelectedNodeId]);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onDelete: handleDeleteNode,
  });

  // Handle nodes change
  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds) as Node<ImageNodeData>[]),
    []
  );

  // Handle edges change
  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  // Convert DB nodes to React Flow nodes
  useEffect(() => {
    if (!dbNodes) return;

    const flowNodes: Node<ImageNodeData>[] = dbNodes.map((node) => ({
      id: node._id,
      type: "imageNode",
      position: node.position,
      data: {
        nodeId: node._id,
        prompt: node.prompt,
        imageUrl: node.imageUrl,
        status: node.status,
        errorMessage: node.errorMessage,
        resolution: node.resolution,
        createdAt: node.createdAt,
      },
      selected: node._id === selectedNodeId,
    }));

    // Create edges from parent-child relationships
    const flowEdges: Edge[] = dbNodes
      .filter((node) => node.parentNodeId)
      .map((node) => ({
        id: `${node.parentNodeId}-${node._id}`,
        source: node.parentNodeId!,
        target: node._id,
        type: "smoothstep",
        animated: node.status === "generating",
        style: {
          stroke: "hsl(var(--primary))",
          strokeWidth: 2,
        },
      }));

    // Apply layout only on initial load
    if (!initialLayoutDone.current && flowNodes.length > 0) {
      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
        flowNodes as Node[],
        flowEdges,
        "LR"
      );
      setNodes(layoutedNodes as Node<ImageNodeData>[]);
      setEdges(layoutedEdges);

      // Fit view after layout
      setTimeout(() => {
        fitView({ padding: 0.2, duration: 500 });
      }, 100);

      initialLayoutDone.current = true;
    } else {
      setNodes(flowNodes);
      setEdges(flowEdges);
    }
  }, [dbNodes, selectedNodeId, fitView]);

  // Handle selection change
  const onSelectionChange: OnSelectionChangeFunc = useCallback(
    ({ nodes: selectedNodes }) => {
      if (selectedNodes.length > 0) {
        setSelectedNodeId(selectedNodes[0].id as Id<"nodes">);
      } else {
        setSelectedNodeId(null);
      }
    },
    [setSelectedNodeId]
  );

  // Handle node drag end - persist position
  const onNodeDragStop = useCallback(
    async (_: unknown, node: Node) => {
      await updateNodePosition({
        id: node.id as Id<"nodes">,
        position: node.position,
      });
    },
    [updateNodePosition]
  );

  // Handle viewport change - persist to canvas
  const onMoveEnd = useCallback(
    async (_: unknown, viewport: { x: number; y: number; zoom: number }) => {
      await updateViewport({
        id: canvasId,
        viewport,
      });
    },
    [updateViewport, canvasId]
  );

  // Show empty state if no nodes
  const isEmpty = dbNodes !== undefined && dbNodes.length === 0;

  return (
    <div className="relative w-full h-full">
      {/* Header */}
      <StudioHeader canvasId={canvasId} />
      
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onSelectionChange={onSelectionChange}
        onNodeDragStop={onNodeDragStop}
        onMoveEnd={onMoveEnd}
        defaultViewport={canvas?.viewport || { x: 0, y: 0, zoom: 1 }}
        fitView={!canvas?.viewport}
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        selectNodesOnDrag={false}
        selectionOnDrag
        panOnDrag
        zoomOnScroll
        className="bg-background"
      >
        <Background
          color="hsl(var(--muted-foreground))"
          gap={40}
          size={1}
          style={{ opacity: 0.1 }}
        />
        <Controls
          className="!bg-card !border-border !shadow-lg [&>button]:!bg-card [&>button]:!border-border [&>button]:!text-foreground [&>button:hover]:!bg-muted"
          showInteractive={false}
        />
        <MiniMap
          className="!bg-card !border-border"
          nodeColor="hsl(var(--primary))"
          maskColor="hsl(var(--background) / 0.8)"
        />
      </ReactFlow>

      {/* Empty state overlay */}
      {isEmpty && (
        <EmptyCanvas onStartCreating={() => setPromptPanelOpen(true)} />
      )}

      {/* Prompt panel */}
      <PromptPanel canvasId={canvasId} />
    </div>
  );
}
