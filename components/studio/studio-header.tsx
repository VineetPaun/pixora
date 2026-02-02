"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCanvasStore } from "@/stores/canvas-store";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Id } from "@/convex/_generated/dataModel";

interface StudioHeaderProps {
  canvasId: Id<"canvases">;
}

// Keyboard shortcuts configuration
const KEYBOARD_SHORTCUTS = [
  {
    category: "Generation",
    shortcuts: [
      { keys: ["Ctrl", "Enter"], description: "Generate image" },
      { keys: ["N"], description: "Open prompt panel" },
    ],
  },
  {
    category: "Navigation",
    shortcuts: [
      { keys: ["Ctrl", "0"], description: "Fit view to canvas" },
      { keys: ["Ctrl", "+"], description: "Zoom in" },
      { keys: ["Ctrl", "-"], description: "Zoom out" },
      { keys: ["Scroll"], description: "Zoom in/out" },
      { keys: ["Drag"], description: "Pan canvas" },
    ],
  },
  {
    category: "Selection",
    shortcuts: [
      { keys: ["Click"], description: "Select node" },
      { keys: ["Esc"], description: "Deselect / Close panel" },
      { keys: ["Del"], description: "Delete selected node" },
    ],
  },
  {
    category: "Help",
    shortcuts: [
      { keys: ["?"], description: "Show this help dialog" },
      { keys: ["Right Click"], description: "Open node context menu" },
    ],
  },
];

export function StudioHeader({ canvasId }: StudioHeaderProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  const { shortcutsDialogOpen, setShortcutsDialogOpen } = useCanvasStore();

  const canvas = useQuery(api.canvases.get, { id: canvasId });
  const updateTitle = useMutation(api.canvases.updateTitle);
  const deleteCanvas = useMutation(api.canvases.remove);

  const handleStartEdit = useCallback(() => {
    if (canvas) {
      setEditTitle(canvas.title);
      setIsEditing(true);
    }
  }, [canvas]);

  const handleSaveTitle = useCallback(async () => {
    if (!editTitle.trim()) {
      toast.error("Title cannot be empty");
      return;
    }

    try {
      await updateTitle({ id: canvasId, title: editTitle.trim() });
      setIsEditing(false);
      toast.success("Title updated");
    } catch (error) {
      toast.error("Failed to update title");
    }
  }, [canvasId, editTitle, updateTitle]);

  const handleDelete = useCallback(async () => {
    try {
      await deleteCanvas({ id: canvasId });
      toast.success("Canvas deleted");
      router.push("/studio");
    } catch (error) {
      toast.error("Failed to delete canvas");
    }
  }, [canvasId, deleteCanvas, router]);

  if (!canvas) return null;

  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute top-4 left-4 right-4 z-40 pointer-events-none"
    >
      <div className="flex items-center justify-between">
        {/* Title */}
        <div className="pointer-events-auto">
          <TooltipProvider>
            {isEditing ? (
              <div className="flex items-center gap-2 bg-card/95 backdrop-blur-xl border border-border rounded-lg px-3 py-2 shadow-lg">
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveTitle();
                    if (e.key === "Escape") setIsEditing(false);
                  }}
                  className="h-8 w-[200px]"
                  autoFocus
                />
                <Button size="icon-sm" onClick={handleSaveTitle}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </Button>
                <Button size="icon-sm" variant="ghost" onClick={() => setIsEditing(false)}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleStartEdit}
                    className="flex items-center gap-2 bg-card/80 backdrop-blur-xl border border-border rounded-lg px-4 py-2 shadow-lg hover:bg-card transition-colors group"
                  >
                    <span className="font-medium truncate max-w-[200px]">
                      {canvas.title}
                    </span>
                    <svg
                      className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent>Click to rename</TooltipContent>
              </Tooltip>
            )}
          </TooltipProvider>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <TooltipProvider>
            {/* Keyboard shortcuts dialog */}
            <Dialog open={shortcutsDialogOpen} onOpenChange={setShortcutsDialogOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="bg-card/80 backdrop-blur-xl"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707"
                        />
                      </svg>
                    </Button>
                  </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent>Keyboard shortcuts</TooltipContent>
              </Tooltip>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707" />
                    </svg>
                    Keyboard Shortcuts
                  </DialogTitle>
                  <DialogDescription>
                    Quick reference for all available keyboard shortcuts
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-6 py-4 max-h-[60vh] overflow-y-auto">
                  {KEYBOARD_SHORTCUTS.map((section) => (
                    <div key={section.category}>
                      <h4 className="text-sm font-medium text-muted-foreground mb-3">
                        {section.category}
                      </h4>
                      <div className="space-y-2">
                        {section.shortcuts.map((shortcut, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50"
                          >
                            <span className="text-sm">{shortcut.description}</span>
                            <div className="flex items-center gap-1">
                              {shortcut.keys.map((key, keyIdx) => (
                                <span key={keyIdx}>
                                  {keyIdx > 0 && (
                                    <span className="text-muted-foreground text-xs mx-1">+</span>
                                  )}
                                  <kbd className="px-2 py-1 text-xs font-mono bg-muted border border-border rounded shadow-sm">
                                    {key}
                                  </kbd>
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground text-center">
                    Pro tip: Right-click on any image node for more options
                  </p>
                </div>
              </DialogContent>
            </Dialog>

            {/* Delete canvas */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="bg-card/80 backdrop-blur-xl text-destructive hover:text-destructive"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </Button>
                  </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent>Delete canvas</TooltipContent>
              </Tooltip>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete Canvas</DialogTitle>
                  <DialogDescription>
                    Are you sure you want to delete &quot;{canvas.title}&quot;? This action cannot be undone.
                    All images in this canvas will be permanently deleted.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="destructive" onClick={handleDelete}>
                    Delete
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </TooltipProvider>
        </div>
      </div>
    </motion.header>
  );
}
