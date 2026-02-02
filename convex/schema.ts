import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users synced from Clerk via webhooks
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
    imageUrl: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_email", ["email"]),

  // Canvas/Project containers - each represents a visual workflow
  canvases: defineTable({
    userId: v.id("users"),
    title: v.string(),
    // React Flow viewport state for restoration
    viewport: v.optional(
      v.object({
        x: v.number(),
        y: v.number(),
        zoom: v.number(),
      })
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_updatedAt", ["userId", "updatedAt"]),

  // Image nodes on canvas - each represents a generated image
  nodes: defineTable({
    canvasId: v.id("canvases"),
    // Parent node for evolution chains (null for root nodes)
    parentNodeId: v.optional(v.id("nodes")),
    // The prompt used to generate this image
    prompt: v.string(),
    // Image storage
    imageStorageId: v.optional(v.id("_storage")),
    imageUrl: v.optional(v.string()),
    // Resolution used for generation
    resolution: v.optional(
      v.union(
        v.literal("512x512"),
        v.literal("1024x1024"),
        v.literal("1536x1536")
      )
    ),
    // Position on canvas (set by auto-layout, can be adjusted)
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),
    // Generation status
    status: v.union(
      v.literal("pending"),
      v.literal("generating"),
      v.literal("completed"),
      v.literal("failed")
    ),
    // Error message if generation failed
    errorMessage: v.optional(v.string()),
    createdAt: v.number(),
    // Legacy fields from previous schema (for backwards compatibility)
    aspectRatio: v.optional(v.string()),
    fullPromptChain: v.optional(v.string()),
    generationTimeMs: v.optional(v.number()),
    modelUsed: v.optional(v.string()),
  })
    .index("by_canvasId", ["canvasId"])
    .index("by_parentNodeId", ["parentNodeId"])
    .index("by_canvasId_createdAt", ["canvasId", "createdAt"]),
});
