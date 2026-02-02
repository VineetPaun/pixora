import type { Node, BuiltInNode } from "@xyflow/react";
import type { Id, Doc } from "@/convex/_generated/dataModel";

// Node data type for our custom ImageNode
export type ImageNodeData = {
  nodeId: Id<"nodes">;
  prompt: string;
  imageUrl?: string;
  status: "pending" | "generating" | "completed" | "failed";
  errorMessage?: string;
  resolution?: string;
  createdAt: number;
};

// Custom node type
export type ImageNode = Node<ImageNodeData, "imageNode">;

// Union type for all nodes in our app
export type AppNode = BuiltInNode | ImageNode;

// Canvas state type
export type CanvasData = Doc<"canvases"> & {
  thumbnailUrl: string | null;
  nodeCount: number;
};

// Viewport type
export type Viewport = {
  x: number;
  y: number;
  zoom: number;
};
