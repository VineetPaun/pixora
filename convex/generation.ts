"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";

// Freepik Mystic API endpoint
const FREEPIK_API_URL = "https://api.freepik.com/v1/ai/mystic";

// Poll interval and max attempts for checking task status
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 60; // 2 minutes max wait time

// Helper function to convert image URL to base64
async function imageUrlToBase64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch image for reference");
  }
  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return base64;
}

export const generateImage = action({
  args: {
    nodeId: v.id("nodes"),
    prompt: v.string(),
    // For variations: pass the parent image URL to use as reference
    referenceImageUrl: v.optional(v.string()),
    // Control how much the reference image influences the result (0-100)
    referenceStrength: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const apiKey = process.env.FREEPIK_API_KEY;
    if (!apiKey) {
      await ctx.runMutation(internal.nodes.failGeneration, {
        nodeId: args.nodeId,
        errorMessage: "Freepik API key not configured",
      });
      return;
    }

    // Update status to generating
    await ctx.runMutation(internal.nodes.updateStatus, {
      nodeId: args.nodeId,
      status: "generating",
    });

    try {
      // Build the request body
      const requestBody: Record<string, unknown> = {
        prompt: args.prompt,
        resolution: "2k",
        aspect_ratio: "square_1_1",
        model: "realism",
        creative_detailing: 33,
        engine: "automatic",
        fixed_generation: false,
      };

      // If we have a reference image, convert it to base64 and add as structure reference
      if (args.referenceImageUrl) {
        try {
          const base64Image = await imageUrlToBase64(args.referenceImageUrl);
          
          // Use structure_reference to maintain the composition/structure of the parent image
          // while applying the new prompt's style/content modifications
          requestBody.structure_reference = {
            image: base64Image,
            // Strength controls how much the structure is preserved (0-100)
            // Higher = more similar to original structure
            strength: args.referenceStrength ?? 50,
          };
        } catch (refError) {
          console.error("Failed to process reference image, continuing without it:", refError);
          // Continue without reference if it fails
        }
      }

      // Start the Mystic generation task
      const response = await fetch(FREEPIK_API_URL, {
        method: "POST",
        headers: {
          "x-freepik-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `API error: ${response.status}`
        );
      }

      const data = await response.json();
      const taskId = data.data?.task_id;

      if (!taskId) {
        throw new Error("No task ID returned from API");
      }

      // Poll for task completion
      let imageUrl: string | null = null;
      let attempts = 0;

      while (attempts < MAX_POLL_ATTEMPTS) {
        await sleep(POLL_INTERVAL_MS);
        attempts++;

        const statusResponse = await fetch(
          `https://api.freepik.com/v1/ai/mystic/${taskId}`,
          {
            method: "GET",
            headers: {
              "x-freepik-api-key": apiKey,
            },
          }
        );

        if (!statusResponse.ok) {
          const errorData = await statusResponse.json().catch(() => ({}));
          throw new Error(
            errorData.message || `Status check failed: ${statusResponse.status}`
          );
        }

        const statusData = await statusResponse.json();
        const status = statusData.data?.status;

        if (status === "COMPLETED") {
          imageUrl = statusData.data?.generated?.[0];
          break;
        } else if (status === "FAILED") {
          throw new Error("Image generation failed on Freepik's side");
        }
        // Continue polling for CREATED or IN_PROGRESS statuses
      }

      if (!imageUrl) {
        throw new Error("Image generation timed out");
      }

      // Fetch image from URL and store in Convex
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        throw new Error("Failed to fetch generated image");
      }
      const imageBlob = await imageResponse.blob();
      const storageId = await ctx.storage.store(imageBlob);
      const finalUrl = await ctx.storage.getUrl(storageId);

      if (!finalUrl) {
        throw new Error("Failed to get image URL from storage");
      }

      // Update node with completed status and image
      await ctx.runMutation(internal.nodes.completeGeneration, {
        nodeId: args.nodeId,
        imageStorageId: storageId,
        imageUrl: finalUrl,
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

// Helper function to sleep
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
