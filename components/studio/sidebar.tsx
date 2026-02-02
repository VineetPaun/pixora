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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCanvasStore } from "@/stores/canvas-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoaded: isUserLoaded } = useUser();
  const { sidebarCollapsed, toggleSidebar } = useCanvasStore();
  const [activeTab, setActiveTab] = useState<"history" | "settings">("history");

  const canvases = useQuery(api.canvases.list);
  const createCanvas = useMutation(api.canvases.create);
  const ensureUser = useMutation(api.users.ensureUser);

  const currentCanvasId = pathname.split("/").pop();

  // Ensure user exists in database when component loads
  useEffect(() => {
    if (isUserLoaded && user) {
      ensureUser().catch(console.error);
    }
  }, [isUserLoaded, user, ensureUser]);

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
  const router = useRouter();
  const pathname = usePathname();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteCanvas = useMutation(api.canvases.remove);

  const formattedDate = new Date(canvas.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  const handleDelete = useCallback(async () => {
    setIsDeleting(true);
    try {
      await deleteCanvas({ id: canvas._id });
      toast.success("Canvas deleted");
      
      // If we're on the deleted canvas, redirect to studio
      if (pathname.includes(canvas._id)) {
        router.push("/studio");
      }
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Failed to delete canvas");
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  }, [canvas._id, deleteCanvas, pathname, router]);

  if (collapsed) {
    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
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
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="right" className="w-48">
            <DropdownMenuItem onClick={() => router.push(`/studio/${canvas._id}`)}>
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Open
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              variant="destructive"
              onClick={() => setShowDeleteDialog(true)}
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete canvas?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete &quot;{canvas.title}&quot; and all {canvas.nodeCount} {canvas.nodeCount === 1 ? "image" : "images"} in it. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  return (
    <>
      <div
        className={cn(
          "group flex items-center gap-3 p-2 rounded-lg transition-colors",
          isActive
            ? "bg-primary/10 border border-primary/20"
            : "hover:bg-muted border border-transparent"
        )}
      >
        {/* Clickable area for navigation */}
        <Link href={`/studio/${canvas._id}`} className="flex items-center gap-3 flex-1 min-w-0">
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
        </Link>

        {/* Delete button (visible on hover) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => e.stopPropagation()}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
              </svg>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem 
              variant="destructive"
              onClick={() => setShowDeleteDialog(true)}
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete canvas?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &quot;{canvas.title}&quot; and all {canvas.nodeCount} {canvas.nodeCount === 1 ? "image" : "images"} in it. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
