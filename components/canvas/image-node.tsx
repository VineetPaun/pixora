"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ImageNodeData } from "@/types/canvas";

// Custom node component for image generation nodes
export const ImageNode = memo(function ImageNode({
  data,
  selected,
}: NodeProps & { data: ImageNodeData }) {
  const { prompt, imageUrl, status, errorMessage } = data;

  return (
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
        {status === "completed" && imageUrl ? (
          <Image
            src={imageUrl}
            alt={prompt}
            fill
            className="object-cover"
            sizes="280px"
          />
        ) : status === "generating" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary/5 to-purple-500/5">
            <div className="relative">
              <div className="w-12 h-12 border-3 border-primary/30 rounded-full" />
              <div className="absolute inset-0 w-12 h-12 border-3 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
            <span className="text-sm text-muted-foreground">Generating...</span>
          </div>
        ) : status === "failed" ? (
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
              {errorMessage || "Generation failed"}
            </span>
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
  );
});
