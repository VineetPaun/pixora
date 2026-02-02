import type { Node, Edge } from "@xyflow/react";
import { NODE_WIDTH, NODE_HEIGHT, NODE_SPACING_X, NODE_SPACING_Y } from "./constants";

/**
 * Simple tree layout algorithm (no external dependencies)
 * Positions nodes in a left-to-right tree structure
 */
export function getLayoutedElements(
  nodes: Node[],
  edges: Edge[],
  direction: "TB" | "LR" = "LR"
): { nodes: Node[]; edges: Edge[] } {
  if (nodes.length === 0) {
    return { nodes, edges };
  }

  // Build adjacency map for quick lookups
  const childrenMap = new Map<string, string[]>();
  const parentMap = new Map<string, string>();
  
  edges.forEach((edge) => {
    const children = childrenMap.get(edge.source) || [];
    children.push(edge.target);
    childrenMap.set(edge.source, children);
    parentMap.set(edge.target, edge.source);
  });

  // Find root nodes (nodes without parents)
  const rootNodes = nodes.filter((node) => !parentMap.has(node.id));

  // Calculate positions using a simple tree traversal
  const positions = new Map<string, { x: number; y: number }>();
  let currentY = 50;

  function layoutSubtree(nodeId: string, depth: number, startY: number): number {
    const children = childrenMap.get(nodeId) || [];
    
    if (children.length === 0) {
      // Leaf node
      const x = direction === "LR" 
        ? 50 + depth * (NODE_WIDTH + NODE_SPACING_X)
        : startY;
      const y = direction === "LR" 
        ? startY
        : 50 + depth * (NODE_HEIGHT + NODE_SPACING_Y);
      
      positions.set(nodeId, { x, y });
      return startY + (direction === "LR" ? NODE_HEIGHT + NODE_SPACING_Y : NODE_WIDTH + NODE_SPACING_X);
    }

    // Layout children first
    let childY = startY;
    children.forEach((childId) => {
      childY = layoutSubtree(childId, depth + 1, childY);
    });

    // Position parent at center of children
    const firstChild = positions.get(children[0])!;
    const lastChild = positions.get(children[children.length - 1])!;
    
    const x = direction === "LR"
      ? 50 + depth * (NODE_WIDTH + NODE_SPACING_X)
      : (firstChild.x + lastChild.x) / 2;
    const y = direction === "LR"
      ? (firstChild.y + lastChild.y) / 2
      : 50 + depth * (NODE_HEIGHT + NODE_SPACING_Y);
    
    positions.set(nodeId, { x, y });
    return childY;
  }

  // Layout each root and its subtree
  rootNodes.forEach((root) => {
    currentY = layoutSubtree(root.id, 0, currentY);
  });

  // Apply positions to nodes
  const layoutedNodes = nodes.map((node) => {
    const position = positions.get(node.id) || { x: 100, y: 100 };
    return {
      ...node,
      position,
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
