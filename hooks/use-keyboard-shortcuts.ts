"use client";

import { useEffect, useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import { useCanvasStore } from "@/stores/canvas-store";

interface UseKeyboardShortcutsOptions {
  onGenerate?: () => void;
  onDelete?: () => void;
}

export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions = {}) {
  const { onGenerate, onDelete } = options;
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const { 
    selectedNodeId, 
    setSelectedNodeId,
    togglePromptPanel,
    promptPanelOpen,
    setShortcutsDialogOpen,
  } = useCanvasStore();

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Skip if user is typing in an input
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        // Allow Ctrl+Enter in textarea for generation
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && onGenerate) {
          event.preventDefault();
          onGenerate();
        }
        return;
      }

      // ? or Shift+/: Show keyboard shortcuts
      if (event.key === "?" || (event.shiftKey && event.key === "/")) {
        event.preventDefault();
        setShortcutsDialogOpen(true);
        return;
      }

      // Ctrl/Cmd + Enter: Generate
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        if (onGenerate) onGenerate();
        return;
      }

      // Ctrl/Cmd + 0: Fit view
      if ((event.metaKey || event.ctrlKey) && event.key === "0") {
        event.preventDefault();
        fitView({ padding: 0.2, duration: 300 });
        return;
      }

      // Ctrl/Cmd + +: Zoom in
      if ((event.metaKey || event.ctrlKey) && (event.key === "=" || event.key === "+")) {
        event.preventDefault();
        zoomIn({ duration: 200 });
        return;
      }

      // Ctrl/Cmd + -: Zoom out
      if ((event.metaKey || event.ctrlKey) && event.key === "-") {
        event.preventDefault();
        zoomOut({ duration: 200 });
        return;
      }

      // Escape: Deselect / Close panel
      if (event.key === "Escape") {
        if (promptPanelOpen) {
          togglePromptPanel();
        } else if (selectedNodeId) {
          setSelectedNodeId(null);
        }
        return;
      }

      // Delete/Backspace: Delete selected node
      if ((event.key === "Delete" || event.key === "Backspace") && selectedNodeId) {
        event.preventDefault();
        if (onDelete) onDelete();
        return;
      }

      // N: New generation (toggle prompt panel)
      if (event.key === "n" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        togglePromptPanel();
        return;
      }
    },
    [
      fitView,
      zoomIn,
      zoomOut,
      selectedNodeId,
      setSelectedNodeId,
      togglePromptPanel,
      promptPanelOpen,
      setShortcutsDialogOpen,
      onGenerate,
      onDelete,
    ]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}
