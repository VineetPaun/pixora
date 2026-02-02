"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Skeleton } from "@/components/ui/skeleton";

export default function StudioPage() {
  const router = useRouter();
  const canvases = useQuery(api.canvases.list);
  const createCanvas = useMutation(api.canvases.create);

  useEffect(() => {
    async function redirect() {
      if (canvases === undefined) return; // Still loading

      if (canvases.length > 0) {
        // Redirect to most recent canvas
        router.replace(`/studio/${canvases[0]._id}`);
      } else {
        // Create a new canvas and redirect
        const canvasId = await createCanvas({});
        router.replace(`/studio/${canvasId}`);
      }
    }

    redirect();
  }, [canvases, createCanvas, router]);

  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-full border-4 border-primary border-t-transparent animate-spin" />
        <p className="text-muted-foreground">Loading your studio...</p>
      </div>
    </div>
  );
}
