"use client";

import { useEffect, useCallback, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useUser, UserButton } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useCanvasStore } from "@/stores/canvas-store";
import { cn } from "@/lib/utils";
import type { Id } from "@/convex/_generated/dataModel";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const { sidebarCollapsed, toggleSidebar } = useCanvasStore();
  const [activeTab, setActiveTab] = useState<"history" | "settings">("history");

  const canvases = useQuery(api.canvases.list);
  const createCanvas = useMutation(api.canvases.create);

  const currentCanvasId = pathname.split("/").pop();

  const handleNewCanvas = useCallback(async () => {
    const canvasId = await createCanvas({});
    router.push(`/studio/${canvasId}`);
  }, [createCanvas, router]);

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 64 : 280 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col h-full bg-card border-r border-border"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <AnimatePresence mode="wait">
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center">
                  <span className="text-white font-bold text-sm">P</span>
                </div>
                <span className="font-semibold">Pixora</span>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleSidebar}
          className={cn(sidebarCollapsed && "mx-auto")}
        >
          <svg
            className={cn(
              "w-4 h-4 transition-transform",
              sidebarCollapsed && "rotate-180"
            )}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
            />
          </svg>
        </Button>
      </div>

      {/* New Canvas Button */}
      <div className="p-3">
        <Button
          onClick={handleNewCanvas}
          className={cn("w-full", sidebarCollapsed && "px-0")}
          size={sidebarCollapsed ? "icon" : "default"}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {!sidebarCollapsed && <span className="ml-2">New Canvas</span>}
        </Button>
      </div>

      {/* Tab navigation (only when expanded) */}
      {!sidebarCollapsed && (
        <div className="px-3 flex gap-1">
          <button
            onClick={() => setActiveTab("history")}
            className={cn(
              "flex-1 text-sm py-1.5 rounded-md transition-colors",
              activeTab === "history"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            History
          </button>
        </div>
      )}

      {/* Canvas list */}
      <ScrollArea className="flex-1 px-3 py-2">
        {canvases === undefined ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : canvases.length === 0 ? (
          !sidebarCollapsed && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <p>No canvases yet.</p>
              <p>Create one to get started!</p>
            </div>
          )
        ) : (
          <div className="space-y-1">
            {canvases.map((canvas) => (
              <CanvasItem
                key={canvas._id}
                canvas={canvas}
                isActive={currentCanvasId === canvas._id}
                collapsed={sidebarCollapsed}
              />
            ))}
          </div>
        )}
      </ScrollArea>

      {/* User profile */}
      <div className="p-3 border-t border-border">
        <div
          className={cn(
            "flex items-center gap-3",
            sidebarCollapsed && "justify-center"
          )}
        >
          <UserButton
            appearance={{
              elements: {
                avatarBox: "w-8 h-8",
              },
            }}
          />
          {!sidebarCollapsed && user && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {user.firstName || user.username || "User"}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user.primaryEmailAddress?.emailAddress}
              </p>
            </div>
          )}
        </div>
      </div>
    </motion.aside>
  );
}

interface CanvasItemProps {
  canvas: {
    _id: Id<"canvases">;
    title: string;
    thumbnailUrl: string | null;
    nodeCount: number;
    updatedAt: number;
  };
  isActive: boolean;
  collapsed: boolean;
}

function CanvasItem({ canvas, isActive, collapsed }: CanvasItemProps) {
  const formattedDate = new Date(canvas.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  if (collapsed) {
    return (
      <Link href={`/studio/${canvas._id}`}>
        <div
          className={cn(
            "w-10 h-10 mx-auto rounded-lg overflow-hidden border-2 transition-colors",
            isActive ? "border-primary" : "border-transparent hover:border-border"
          )}
        >
          {canvas.thumbnailUrl ? (
            <img
              src={canvas.thumbnailUrl}
              alt={canvas.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-muted flex items-center justify-center">
              <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/studio/${canvas._id}`}>
      <div
        className={cn(
          "flex items-center gap-3 p-2 rounded-lg transition-colors",
          isActive
            ? "bg-primary/10 border border-primary/20"
            : "hover:bg-muted border border-transparent"
        )}
      >
        {/* Thumbnail */}
        <div className="w-12 h-12 rounded-md overflow-hidden bg-muted flex-shrink-0">
          {canvas.thumbnailUrl ? (
            <img
              src={canvas.thumbnailUrl}
              alt={canvas.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{canvas.title}</p>
          <p className="text-xs text-muted-foreground">
            {canvas.nodeCount} {canvas.nodeCount === 1 ? "image" : "images"} · {formattedDate}
          </p>
        </div>
      </div>
    </Link>
  );
}
