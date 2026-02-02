"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useCanvasStore } from "@/stores/canvas-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RESOLUTIONS, DEFAULT_RESOLUTION, type Resolution } from "@/lib/constants";
import { calculateNewNodePosition } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";

interface PromptPanelProps {
  canvasId: Id<"canvases">;
}

export function PromptPanel({ canvasId }: PromptPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const {
    selectedNodeId,
    promptPanelOpen,
    togglePromptPanel,
    currentPrompt,
    setCurrentPrompt,
    currentResolution,
    setCurrentResolution,
    isGenerating,
    setIsGenerating,
  } = useCanvasStore();

  // Get data for selected node (for evolution context)
  const selectedNode = useQuery(
    api.nodes.get,
    selectedNodeId ? { id: selectedNodeId } : "skip"
  );
  
  // Get all nodes for position calculation
  const nodes = useQuery(api.nodes.listByCanvas, { canvasId });

  const createNode = useMutation(api.nodes.create);
  const generateImage = useAction(api.generation.generateImage);

  // Calculate position for new node
  const getNewNodePosition = useCallback(() => {
    if (!nodes) return { x: 100, y: 100 };

    const parentNode = selectedNode || null;
    const parentPosition = parentNode?.position;

    // Count siblings (nodes with same parent)
    const siblingCount = nodes.filter(
      (n) => n.parentNodeId === (selectedNodeId || undefined)
    ).length;

    return calculateNewNodePosition(parentPosition, siblingCount);
  }, [nodes, selectedNode, selectedNodeId]);

  // Handle generation
  const handleGenerate = useCallback(async () => {
    const prompt = currentPrompt.trim();
    if (!prompt) {
      toast.error("Please enter a prompt");
      return;
    }

    setIsGenerating(true);

    try {
      const position = getNewNodePosition();

      // Create node in database
      const nodeId = await createNode({
        canvasId,
        parentNodeId: selectedNodeId || undefined,
        prompt,
        resolution: currentResolution,
        position,
      });

      // Trigger image generation
      await generateImage({
        nodeId,
        prompt,
        parentPrompt: selectedNode?.prompt,
      });

      // Clear prompt
      setCurrentPrompt("");
      toast.success("Generation started");
    } catch (error) {
      console.error("Generation failed:", error);
      toast.error("Failed to start generation");
    } finally {
      setIsGenerating(false);
    }
  }, [
    currentPrompt,
    currentResolution,
    canvasId,
    selectedNodeId,
    selectedNode,
    createNode,
    generateImage,
    getNewNodePosition,
    setCurrentPrompt,
    setIsGenerating,
  ]);

  // Handle keyboard shortcut
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleGenerate();
      }
    },
    [handleGenerate]
  );

  // Focus textarea when panel opens
  useEffect(() => {
    if (promptPanelOpen && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [promptPanelOpen]);

  return (
    <>
      {/* Toggle button when collapsed */}
      <AnimatePresence>
        {!promptPanelOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50"
          >
            <Button
              onClick={togglePromptPanel}
              size="lg"
              className="shadow-lg"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Generate Image
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {promptPanelOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-2xl px-4"
          >
            <div className="bg-card/95 backdrop-blur-xl border border-border rounded-2xl shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                    />
                  </svg>
                  <span className="text-sm font-medium">
                    {selectedNodeId ? "Evolve Image" : "Generate Image"}
                  </span>
                  {selectedNode && (
                    <span className="text-xs text-muted-foreground">
                      from &quot;{selectedNode.prompt.slice(0, 30)}...&quot;
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={togglePromptPanel}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </Button>
              </div>

              {/* Content */}
              <div className="p-4 space-y-4">
                {/* Prompt input */}
                <Textarea
                  ref={textareaRef}
                  value={currentPrompt}
                  onChange={(e) => setCurrentPrompt(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    selectedNodeId
                      ? "Describe how to evolve this image..."
                      : "Describe the image you want to generate..."
                  }
                  className="min-h-[100px] resize-none bg-background/50"
                  disabled={isGenerating}
                />

                {/* Controls */}
                <div className="flex items-center justify-between gap-4">
                  {/* Resolution selector */}
                  <Select
                    value={currentResolution}
                    onValueChange={(v) => setCurrentResolution(v as Resolution)}
                    disabled={isGenerating}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Resolution" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Resolution</SelectLabel>
                        {RESOLUTIONS.map((res) => (
                          <SelectItem key={res.value} value={res.value}>
                            <span className="flex items-center gap-2">
                              {res.label}
                              {res.value === DEFAULT_RESOLUTION && (
                                <span className="text-xs text-muted-foreground">
                                  (Default)
                                </span>
                              )}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>

                  {/* Generate button */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground hidden sm:block">
                      <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono text-[10px]">
                        Ctrl
                      </kbd>{" "}
                      +{" "}
                      <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono text-[10px]">
                        Enter
                      </kbd>
                    </span>
                    <Button
                      onClick={handleGenerate}
                      disabled={isGenerating || !currentPrompt.trim()}
                      className="min-w-[120px]"
                    >
                      {isGenerating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <svg
                            className="w-4 h-4 mr-2"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 10V3L4 14h7v7l9-11h-7z"
                            />
                          </svg>
                          Generate
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
