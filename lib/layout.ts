import dagre from "@dagrejs/dagre";
import type { Node, Edge } from "@xyflow/react";
import { NODE_WIDTH, NODE_HEIGHT, NODE_SPACING_X, NODE_SPACING_Y } from "./constants";

/**
 * Apply automatic tree layout to nodes using dagre
 */
export function getLayoutedElements(
  nodes: Node[],
  edges: Edge[],
  direction: "TB" | "LR" = "LR"
): { nodes: Node[]; edges: Edge[] } {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: direction,
    nodesep: NODE_SPACING_Y,
    ranksep: NODE_SPACING_X,
    marginx: 50,
    marginy: 50,
  });

  // Add nodes to dagre graph
  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, {
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    });
  });

  // Add edges to dagre graph
  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  // Run layout algorithm
  dagre.layout(dagreGraph);

  // Apply calculated positions to nodes
  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        // Dagre uses center position, React Flow uses top-left
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - NODE_HEIGHT / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}

/**
 * Calculate position for a new node based on its parent
 */
export function calculateNewNodePosition(
  parentPosition: { x: number; y: number } | undefined,
  siblingCount: number = 0
): { x: number; y: number } {
  if (!parentPosition) {
    // First node - center of canvas
    return { x: 100, y: 100 };
  }

  // Position to the right of parent with vertical offset for siblings
  return {
    x: parentPosition.x + NODE_WIDTH + NODE_SPACING_X,
    y: parentPosition.y + siblingCount * (NODE_HEIGHT + NODE_SPACING_Y),
  };
}
