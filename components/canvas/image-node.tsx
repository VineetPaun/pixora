"use client";

import { memo, useState, useCallback } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { motion } from "framer-motion";
import { useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ImageNodeData } from "@/types/canvas";
import type { Id } from "@/convex/_generated/dataModel";

// Custom node component for image generation nodes
export const ImageNode = memo(function ImageNode({
  data,
  selected,
}: NodeProps & { data: ImageNodeData }) {
  const { prompt, imageUrl, status, errorMessage, nodeId } = data;
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const deleteNode = useMutation(api.nodes.remove);
  const regenerateNode = useMutation(api.nodes.regenerate);
  const generateImage = useAction(api.generation.generateImage);

  const showImage = status === "completed" && imageUrl && !imageError;

  // Handle download image
  const handleDownload = useCallback(async () => {
    if (!imageUrl) {
      toast.error("No image to download");
      return;
    }

    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pixora-${nodeId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success("Image downloaded");
    } catch (error) {
      console.error("Download failed:", error);
      toast.error("Failed to download image");
    }
  }, [imageUrl, nodeId]);

  // Handle copy prompt to clipboard
  const handleCopyPrompt = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success("Prompt copied to clipboard");
    } catch (error) {
      console.error("Copy failed:", error);
      toast.error("Failed to copy prompt");
    }
  }, [prompt]);

  // Handle delete node
  const handleDelete = useCallback(async () => {
    try {
      await deleteNode({ id: nodeId as Id<"nodes"> });
      toast.success("Node deleted");
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Failed to delete node");
    }
  }, [deleteNode, nodeId]);

  // Handle retry generation
  const handleRetry = useCallback(async () => {
    try {
      // Reset the node to pending state
      await regenerateNode({
        id: nodeId as Id<"nodes">,
        prompt,
        resolution: data.resolution as "512x512" | "1024x1024" | "1536x1536" | undefined,
      });

      // Trigger new generation
      await generateImage({
        nodeId: nodeId as Id<"nodes">,
        prompt,
      });

      toast.success("Retrying generation...");
    } catch (error) {
      console.error("Retry failed:", error);
      toast.error("Failed to retry generation");
    }
  }, [nodeId, prompt, data.resolution, regenerateNode, generateImage]);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
          className={cn(
            "w-[280px] bg-card rounded-xl border-2 overflow-hidden shadow-lg transition-all duration-200",
            selected
              ? "border-primary ring-4 ring-primary/20"
              : "border-border hover:border-border/80"
          )}
        >
          {/* Target handle (input) */}
          <Handle
            type="target"
            position={Position.Left}
            className="!w-3 !h-3 !bg-primary !border-2 !border-background"
          />

          {/* Image area */}
          <div className="aspect-square relative bg-muted overflow-hidden">
            {showImage ? (
              <>
                {!imageLoaded && <Skeleton className="absolute inset-0" />}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={prompt}
                  className={cn(
                    "w-full h-full object-cover transition-opacity duration-300",
                    imageLoaded ? "opacity-100" : "opacity-0"
                  )}
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageError(true)}
                />
              </>
            ) : status === "generating" ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary/5 to-purple-500/5">
                <div className="relative">
                  <div className="w-12 h-12 border-3 border-primary/30 rounded-full" />
                  <div className="absolute inset-0 w-12 h-12 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
                <span className="text-sm text-muted-foreground">Generating...</span>
              </div>
            ) : status === "failed" || imageError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-destructive/5 p-4">
                <svg
                  className="w-10 h-10 text-destructive"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <span className="text-xs text-destructive text-center line-clamp-2">
                  {errorMessage || (imageError ? "Failed to load image" : "Generation failed")}
                </span>
              </div>
            ) : status === "pending" ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-muted-foreground/10 flex items-center justify-center">
                  <svg className="w-6 h-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <span className="text-sm text-muted-foreground">Pending...</span>
              </div>
            ) : (
              <Skeleton className="w-full h-full" />
            )}

            {/* Status badge */}
            {status === "generating" && (
              <div className="absolute top-2 right-2">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-primary/90 text-primary-foreground text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                  Generating
                </span>
              </div>
            )}
          </div>

          {/* Prompt text */}
          <div className="p-3 border-t border-border bg-card">
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {prompt}
            </p>
            {data.resolution && (
              <p className="text-[10px] text-muted-foreground/60 mt-1">
                {data.resolution}
              </p>
            )}
          </div>

          {/* Source handle (output) */}
          <Handle
            type="source"
            position={Position.Right}
            className="!w-3 !h-3 !bg-primary !border-2 !border-background"
          />
        </motion.div>
      </ContextMenuTrigger>

      <ContextMenuContent className="w-48">
        {/* Download - only when image is available */}
        {showImage && (
          <ContextMenuItem onClick={handleDownload}>
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Image
          </ContextMenuItem>
        )}

        {/* Copy Prompt */}
        <ContextMenuItem onClick={handleCopyPrompt}>
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy Prompt
        </ContextMenuItem>

        <ContextMenuSeparator />

        {/* Retry - only when failed or completed */}
        {(status === "failed" || status === "completed") && (
          <ContextMenuItem onClick={handleRetry}>
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {status === "failed" ? "Retry Generation" : "Regenerate"}
          </ContextMenuItem>
        )}

        {/* Delete */}
        <ContextMenuItem variant="destructive" onClick={handleDelete}>
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Delete
          <ContextMenuShortcut>Del</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
});
