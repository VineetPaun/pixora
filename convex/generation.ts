"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

export const generateImage = action({
  args: {
    nodeId: v.id("nodes"),
    prompt: v.string(),
    parentPrompt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      await ctx.runMutation(internal.nodes.failGeneration, {
        nodeId: args.nodeId,
        errorMessage: "OpenRouter API key not configured",
      });
      return;
    }

    // Update status to generating
    await ctx.runMutation(internal.nodes.updateStatus, {
      nodeId: args.nodeId,
      status: "generating",
    });

    try {
      // Build the full prompt - if there's a parent, include context
      let fullPrompt = args.prompt;
      if (args.parentPrompt) {
        fullPrompt = `${args.parentPrompt}. Evolving with: ${args.prompt}`;
      }

      const response = await fetch(OPENROUTER_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://pixora.app",
          "X-Title": "Pixora - AI Image Generation Studio",
        },
        body: JSON.stringify({
          model: "bytedance-seed/seedream-4.5",
          messages: [
            {
              role: "user",
              content: fullPrompt,
            },
          ],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error?.message || `API error: ${response.status}`
        );
      }

      const data = await response.json();

      // Check for API-level errors
      if (data.error) {
        throw new Error(data.error.message || "API returned an error");
      }

      // Extract image from response
      const imageDataUrl =
        data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

      if (!imageDataUrl) {
        throw new Error("No image returned from API");
      }

      // Extract base64 data from data URL
      const base64Match = imageDataUrl.match(/^data:image\/(\w+);base64,(.+)$/);
      if (!base64Match) {
        throw new Error("Invalid image data format");
      }

      const [, imageType, base64Data] = base64Match;
      const imageBuffer = Buffer.from(base64Data, "base64");

      // Store image in Convex storage
      const blob = new Blob([imageBuffer], { type: `image/${imageType}` });
      const storageId = await ctx.storage.store(blob);
      const imageUrl = await ctx.storage.getUrl(storageId);

      if (!imageUrl) {
        throw new Error("Failed to get image URL from storage");
      }

      // Update node with completed status and image
      await ctx.runMutation(internal.nodes.completeGeneration, {
        nodeId: args.nodeId,
        imageStorageId: storageId,
        imageUrl: imageUrl,
      });
    } catch (error) {
      console.error("Image generation failed:", error);

      await ctx.runMutation(internal.nodes.failGeneration, {
        nodeId: args.nodeId,
        errorMessage:
          error instanceof Error ? error.message : "Unknown error occurred",
      });
    }
  },
});
