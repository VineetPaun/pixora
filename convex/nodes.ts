import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { getCurrentUserOrThrow } from "./users";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

// Resolution type for validation
const resolutionValidator = v.optional(
  v.union(
    v.literal("512x512"),
    v.literal("1024x1024"),
    v.literal("1536x1536")
  )
);

// Get all nodes for a canvas
export const listByCanvas = query({
  args: { canvasId: v.id("canvases") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    // Verify canvas ownership
    const canvas = await ctx.db.get(args.canvasId);
    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Canvas not found");
    }

    const nodes = await ctx.db
      .query("nodes")
      .withIndex("by_canvasId", (q) => q.eq("canvasId", args.canvasId))
      .collect();

    return nodes;
  },
});

// Get a single node
export const get = query({
  args: { id: v.id("nodes") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const node = await ctx.db.get(args.id);

    if (!node) {
      return null;
    }

    // Verify canvas ownership
    const canvas = await ctx.db.get(node.canvasId);
    if (!canvas || canvas.userId !== user._id) {
      return null;
    }

    return node;
  },
});

// Create a new node (starts generation)
export const create = mutation({
  args: {
    canvasId: v.id("canvases"),
    parentNodeId: v.optional(v.id("nodes")),
    prompt: v.string(),
    resolution: resolutionValidator,
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    // Verify canvas ownership
    const canvas = await ctx.db.get(args.canvasId);
    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Canvas not found");
    }

    // If this is the first node, update canvas title from prompt
    const existingNodes = await ctx.db
      .query("nodes")
      .withIndex("by_canvasId", (q) => q.eq("canvasId", args.canvasId))
      .first();

    if (!existingNodes && args.prompt) {
      const title = args.prompt.slice(0, 50) + (args.prompt.length > 50 ? "..." : "");
      await ctx.db.patch(args.canvasId, { title });
    }

    // Create the node in pending state
    const nodeId = await ctx.db.insert("nodes", {
      canvasId: args.canvasId,
      parentNodeId: args.parentNodeId,
      prompt: args.prompt,
      resolution: args.resolution ?? "1024x1024",
      position: args.position,
      status: "pending",
      createdAt: Date.now(),
    });

    // Update canvas timestamp
    await ctx.db.patch(args.canvasId, { updatedAt: Date.now() });

    return nodeId;
  },
});

// Update node position
export const updatePosition = mutation({
  args: {
    id: v.id("nodes"),
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const node = await ctx.db.get(args.id);

    if (!node) {
      throw new Error("Node not found");
    }

    // Verify canvas ownership
    const canvas = await ctx.db.get(node.canvasId);
    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(args.id, { position: args.position });
  },
});

// Regenerate an existing node with a new prompt
export const regenerate = mutation({
  args: {
    id: v.id("nodes"),
    prompt: v.string(),
    resolution: resolutionValidator,
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const node = await ctx.db.get(args.id);

    if (!node) {
      throw new Error("Node not found");
    }

    // Verify canvas ownership
    const canvas = await ctx.db.get(node.canvasId);
    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    // Delete old image from storage if exists
    if (node.imageStorageId) {
      await ctx.storage.delete(node.imageStorageId);
    }

    // Update node with new prompt and reset to pending
    await ctx.db.patch(args.id, {
      prompt: args.prompt,
      resolution: args.resolution ?? node.resolution ?? "1024x1024",
      status: "pending",
      imageStorageId: undefined,
      imageUrl: undefined,
      errorMessage: undefined,
    });

    // Update canvas timestamp and title if this is the first node
    const firstNode = await ctx.db
      .query("nodes")
      .withIndex("by_canvasId_createdAt", (q) => q.eq("canvasId", node.canvasId))
      .order("asc")
      .first();

    if (firstNode?._id === args.id) {
      const title = args.prompt.slice(0, 50) + (args.prompt.length > 50 ? "..." : "");
      await ctx.db.patch(node.canvasId, { title, updatedAt: Date.now() });
    } else {
      await ctx.db.patch(node.canvasId, { updatedAt: Date.now() });
    }

    return args.id;
  },
});

// Delete a node and its children
export const remove = mutation({
  args: { id: v.id("nodes") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const node = await ctx.db.get(args.id);

    if (!node) {
      throw new Error("Node not found");
    }

    // Verify canvas ownership
    const canvas = await ctx.db.get(node.canvasId);
    if (!canvas || canvas.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    // Get all descendants recursively
    const nodesToDelete: Id<"nodes">[] = [args.id];
    const queue: Id<"nodes">[] = [args.id];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const children = await ctx.db
        .query("nodes")
        .withIndex("by_parentNodeId", (q) => q.eq("parentNodeId", currentId))
        .collect();

      for (const child of children) {
        nodesToDelete.push(child._id);
        queue.push(child._id);
      }
    }

    // Delete all nodes and their images
    for (const nodeId of nodesToDelete) {
      const nodeToDelete = await ctx.db.get(nodeId);
      if (nodeToDelete?.imageStorageId) {
        await ctx.storage.delete(nodeToDelete.imageStorageId);
      }
      await ctx.db.delete(nodeId);
    }

    // Update canvas timestamp
    await ctx.db.patch(node.canvasId, { updatedAt: Date.now() });
  },
});

// Internal mutations for generation status updates
export const updateStatus = internalMutation({
  args: {
    nodeId: v.id("nodes"),
    status: v.union(
      v.literal("pending"),
      v.literal("generating"),
      v.literal("completed"),
      v.literal("failed")
    ),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.nodeId, {
      status: args.status,
      errorMessage: args.errorMessage,
    });
  },
});

export const completeGeneration = internalMutation({
  args: {
    nodeId: v.id("nodes"),
    imageStorageId: v.id("_storage"),
    imageUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const node = await ctx.db.get(args.nodeId);
    if (!node) return;

    await ctx.db.patch(args.nodeId, {
      status: "completed",
      imageStorageId: args.imageStorageId,
      imageUrl: args.imageUrl,
    });

    // Update canvas timestamp
    await ctx.db.patch(node.canvasId, { updatedAt: Date.now() });
  },
});

export const failGeneration = internalMutation({
  args: {
    nodeId: v.id("nodes"),
    errorMessage: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.nodeId, {
      status: "failed",
      errorMessage: args.errorMessage,
    });
  },
});
