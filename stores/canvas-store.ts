import { create } from "zustand";
import type { Viewport } from "@xyflow/react";
import type { Id } from "@/convex/_generated/dataModel";
import type { Resolution } from "@/lib/constants";
import { DEFAULT_RESOLUTION } from "@/lib/constants";

interface CanvasState {
  // Selected node
  selectedNodeId: Id<"nodes"> | null;
  setSelectedNodeId: (id: Id<"nodes"> | null) => void;

  // Viewport state
  viewport: Viewport;
  setViewport: (viewport: Viewport) => void;

  // UI state
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  promptPanelOpen: boolean;
  togglePromptPanel: () => void;
  setPromptPanelOpen: (open: boolean) => void;

  shortcutsDialogOpen: boolean;
  setShortcutsDialogOpen: (open: boolean) => void;

  // Generation state
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;

  // Current prompt
  currentPrompt: string;
  setCurrentPrompt: (prompt: string) => void;

  // Resolution
  currentResolution: Resolution;
  setCurrentResolution: (resolution: Resolution) => void;

  // Reset state
  reset: () => void;
}

const initialState = {
  selectedNodeId: null,
  viewport: { x: 0, y: 0, zoom: 1 },
  sidebarCollapsed: false,
  promptPanelOpen: true,
  shortcutsDialogOpen: false,
  isGenerating: false,
  currentPrompt: "",
  currentResolution: DEFAULT_RESOLUTION as Resolution,
};

export const useCanvasStore = create<CanvasState>((set) => ({
  ...initialState,

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  setViewport: (viewport) => set({ viewport }),

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  togglePromptPanel: () => set((s) => ({ promptPanelOpen: !s.promptPanelOpen })),
  setPromptPanelOpen: (open) => set({ promptPanelOpen: open }),

  setShortcutsDialogOpen: (open) => set({ shortcutsDialogOpen: open }),

  setIsGenerating: (isGenerating) => set({ isGenerating }),

  setCurrentPrompt: (prompt) => set({ currentPrompt: prompt }),

  setCurrentResolution: (resolution) => set({ currentResolution: resolution }),

  reset: () => set(initialState),
}));
