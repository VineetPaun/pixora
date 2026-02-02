"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { ReactFlowProvider } from "@xyflow/react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CanvasWorkspace } from "@/components/canvas/canvas-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import type { Id } from "@/convex/_generated/dataModel";

interface CanvasPageProps {
  params: Promise<{ canvasId: string }>;
}

export default function CanvasPage({ params }: CanvasPageProps) {
  const { canvasId } = use(params);
  const canvas = useQuery(api.canvases.get, { 
    id: canvasId as Id<"canvases"> 
  });

  // Loading state
  if (canvas === undefined) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground">Loading canvas...</p>
        </div>
      </div>
    );
  }

  // Canvas not found
  if (canvas === null) {
    notFound();
  }

  return (
    <ReactFlowProvider>
      <CanvasWorkspace canvasId={canvasId as Id<"canvases">} />
    </ReactFlowProvider>
  );
}
