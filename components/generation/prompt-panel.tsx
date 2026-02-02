"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useCanvasStore } from "@/stores/canvas-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RESOLUTIONS, DEFAULT_RESOLUTION, type Resolution } from "@/lib/constants";
import { calculateNewNodePosition } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";

interface PromptPanelProps {
  canvasId: Id<"canvases">;
}

type GenerationMode = "create" | "edit" | "evolve";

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

  // Generation mode: create new, edit selected, or evolve from selected
  const [mode, setMode] = useState<GenerationMode>("create");
  
  // Reference strength for variations (0-100)
  const [referenceStrength, setReferenceStrength] = useState(50);

  // Get data for selected node
  const selectedNode = useQuery(
    api.nodes.get,
    selectedNodeId ? { id: selectedNodeId } : "skip"
  );

  // Get all nodes for position calculation
  const nodes = useQuery(api.nodes.listByCanvas, { canvasId });

  const createNode = useMutation(api.nodes.create);
  const regenerateNode = useMutation(api.nodes.regenerate);
  const generateImage = useAction(api.generation.generateImage);

  // Update mode based on selection
  useEffect(() => {
    if (selectedNodeId && selectedNode) {
      setMode("edit");
      // Pre-fill prompt with selected node's prompt when switching to edit mode
      setCurrentPrompt(selectedNode.prompt);
      if (selectedNode.resolution) {
        setCurrentResolution(selectedNode.resolution as Resolution);
      }
    } else {
      setMode("create");
    }
  }, [selectedNodeId, selectedNode, setCurrentPrompt, setCurrentResolution]);

  // Calculate position for new node (only used in evolve mode)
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

  // Handle generation based on mode
  const handleGenerate = useCallback(async () => {
    const prompt = currentPrompt.trim();
    if (!prompt) {
      toast.error("Please enter a prompt");
      return;
    }

    setIsGenerating(true);

    try {
      if (mode === "edit" && selectedNodeId) {
        // Edit mode: regenerate the selected node
        await regenerateNode({
          id: selectedNodeId,
          prompt,
          resolution: currentResolution,
        });

        // Trigger image generation for the same node (no reference)
        await generateImage({
          nodeId: selectedNodeId,
          prompt,
        });

        toast.success("Regenerating image...");
      } else if (mode === "evolve" && selectedNodeId && selectedNode) {
        // Evolve mode: create a child node using parent image as reference
        const position = getNewNodePosition();

        const nodeId = await createNode({
          canvasId,
          parentNodeId: selectedNodeId,
          prompt,
          resolution: currentResolution,
          position,
        });

        // Pass the parent's image URL as reference for the AI
        await generateImage({
          nodeId,
          prompt,
          referenceImageUrl: selectedNode.imageUrl,
          referenceStrength,
        });

        setCurrentPrompt("");
        toast.success("Creating variation with image reference...");
      } else {
        // Create mode: new standalone image
        const position = getNewNodePosition();

        const nodeId = await createNode({
          canvasId,
          prompt,
          resolution: currentResolution,
          position,
        });

        await generateImage({
          nodeId,
          prompt,
        });

        setCurrentPrompt("");
        toast.success("Generation started");
      }
    } catch (error) {
      console.error("Generation failed:", error);
      toast.error("Failed to start generation");
    } finally {
      setIsGenerating(false);
    }
  }, [
    currentPrompt,
    currentResolution,
    mode,
    canvasId,
    selectedNodeId,
    selectedNode,
    referenceStrength,
    createNode,
    regenerateNode,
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

  const getModeLabel = () => {
    switch (mode) {
      case "edit":
        return "Edit Image";
      case "evolve":
        return "Create Variation";
      default:
        return "Generate Image";
    }
  };

  const getPlaceholder = () => {
    switch (mode) {
      case "edit":
        return "Edit the prompt to regenerate this image...";
      case "evolve":
        return "Describe how to modify this image (e.g., 'make it nighttime', 'add rain', 'change to watercolor style')...";
      default:
        return "Describe the image you want to generate...";
    }
  };

  const getButtonLabel = () => {
    if (isGenerating) return "Generating...";
    switch (mode) {
      case "edit":
        return "Regenerate";
      case "evolve":
        return "Create Variation";
      default:
        return "Generate";
    }
  };

  // Check if selected node has an image (required for evolve mode)
  const canEvolve = selectedNode?.status === "completed" && selectedNode?.imageUrl;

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
              {selectedNodeId ? "Edit Image" : "Generate Image"}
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
                  <span className="text-sm font-medium">{getModeLabel()}</span>
                  {selectedNode && mode === "edit" && (
                    <span className="text-xs text-muted-foreground">
                      (editing selected node)
                    </span>
                  )}
                  {selectedNode && mode === "evolve" && (
                    <span className="text-xs text-muted-foreground">
                      (using selected image as reference)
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

              {/* Mode switcher when node is selected */}
              {selectedNodeId && (
                <div className="px-4 pt-3 flex gap-2">
                  <Button
                    variant={mode === "edit" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setMode("edit");
                      if (selectedNode) {
                        setCurrentPrompt(selectedNode.prompt);
                      }
                    }}
                  >
                    <svg className="w-3 h-3 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Edit
                  </Button>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <Button
                            variant={mode === "evolve" ? "default" : "outline"}
                            size="sm"
                            onClick={() => {
                              setMode("evolve");
                              setCurrentPrompt("");
                            }}
                            disabled={!canEvolve}
                          >
                            <svg className="w-3 h-3 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            Create Variation
                          </Button>
                        </span>
                      </TooltipTrigger>
                      {!canEvolve && (
                        <TooltipContent>
                          <p>Requires a completed image to create variations</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </TooltipProvider>
                </div>
              )}

              {/* Reference image preview for evolve mode */}
              {mode === "evolve" && selectedNode?.imageUrl && (
                <div className="px-4 pt-3">
                  <div className="flex items-center gap-3 p-2 bg-muted/50 rounded-lg">
                    <img
                      src={selectedNode.imageUrl}
                      alt="Reference"
                      className="w-16 h-16 rounded-md object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Reference Image</p>
                      <p className="text-xs text-muted-foreground/70 truncate">{selectedNode.prompt}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Content */}
              <div className="p-4 space-y-4">
                {/* Prompt input */}
                <Textarea
                  ref={textareaRef}
                  value={currentPrompt}
                  onChange={(e) => setCurrentPrompt(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={getPlaceholder()}
                  className="min-h-[100px] resize-none bg-background/50"
                  disabled={isGenerating}
                />

                {/* Reference strength slider for evolve mode */}
                {mode === "evolve" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-muted-foreground">
                        Reference Strength
                      </label>
                      <span className="text-xs text-muted-foreground">{referenceStrength}%</span>
                    </div>
                    <Slider
                      value={[referenceStrength]}
                      onValueChange={([value]) => setReferenceStrength(value)}
                      min={0}
                      max={100}
                      step={5}
                      className="w-full"
                      disabled={isGenerating}
                    />
                    <p className="text-[10px] text-muted-foreground/70">
                      Lower = more creative freedom · Higher = closer to original structure
                    </p>
                  </div>
                )}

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
                      className="min-w-[140px]"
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
                          {getButtonLabel()}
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
