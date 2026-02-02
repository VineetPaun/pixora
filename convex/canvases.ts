import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { getCurrentUserOrThrow, getCurrentUser } from "./users";
import type { Id } from "./_generated/dataModel";

// Get all canvases for the current user
export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    
    // Return empty array if user is not authenticated or not synced yet
    if (!user) {
      return [];
    }

    const canvases = await ctx.db
      .query("canvases")
      .withIndex("by_userId_updatedAt", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();

    // Get the first node image for each canvas as thumbnail
    const canvasesWithThumbnails = await Promise.all(
      canvases.map(async (canvas) => {
        const firstNode = await ctx.db
          .query("nodes")
          .withIndex("by_canvasId_createdAt", (q) =>
            q.eq("canvasId", canvas._id)
          )
          .order("asc")
          .first();

        return {
          ...canvas,
          thumbnailUrl: firstNode?.imageUrl ?? null,
          nodeCount: (
            await ctx.db
              .query("nodes")
              .withIndex("by_canvasId", (q) => q.eq("canvasId", canvas._id))
              .collect()
          ).length,
        };
      })
    );

    return canvasesWithThumbnails;
  },
});

// Get a single canvas by ID
export const get = query({
  args: { id: v.id("canvases") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const canvas = await ctx.db.get(args.id);

    if (!canvas || canvas.userId !== user._id) {
      return null;
    }

    return canvas;
  },
});

// Create a new canvas
export const create = mutation({
  args: {
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const now = Date.now();
    const canvasId = await ctx.db.insert("canvases", {
      userId: user._id,
      title: args.title ?? "Untitled Canvas",
      viewport: { x: 0, y: 0, zoom: 1 },
      createdAt: now,
      updatedAt: now,
    });

    return canvasId;
  },
});

// Update canvas title
export const updateTitle = mutation({
  args: {
    id: v.id("canvases"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const canvas = await ctx.db.get(args.id);

    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Canvas not found");
    }

    await ctx.db.patch(args.id, {
      title: args.title,
      updatedAt: Date.now(),
    });
  },
});

// Update canvas viewport
export const updateViewport = mutation({
  args: {
    id: v.id("canvases"),
    viewport: v.object({
      x: v.number(),
      y: v.number(),
      zoom: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const canvas = await ctx.db.get(args.id);

    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Canvas not found");
    }

    await ctx.db.patch(args.id, {
      viewport: args.viewport,
      updatedAt: Date.now(),
    });
  },
});

// Delete a canvas and all its nodes
export const remove = mutation({
  args: { id: v.id("canvases") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const canvas = await ctx.db.get(args.id);

    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Canvas not found");
    }

    // Delete all nodes in this canvas
    const nodes = await ctx.db
      .query("nodes")
      .withIndex("by_canvasId", (q) => q.eq("canvasId", args.id))
      .collect();

    for (const node of nodes) {
      // Delete stored images
      if (node.imageStorageId) {
        await ctx.storage.delete(node.imageStorageId);
      }
      await ctx.db.delete(node._id);
    }

    // Delete the canvas
    await ctx.db.delete(args.id);
  },
});

// Internal mutation to update canvas timestamp
export const touch = internalMutation({
  args: { id: v.id("canvases") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      updatedAt: Date.now(),
    });
  },
});
