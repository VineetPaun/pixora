// App constants
export const APP_NAME = "Pixora";

export const RESOLUTIONS = [
  { value: "512x512", label: "512 x 512", description: "Fast iterations" },
  { value: "1024x1024", label: "1024 x 1024", description: "Balanced (Default)" },
  { value: "1536x1536", label: "1536 x 1536", description: "High quality" },
] as const;

export type Resolution = (typeof RESOLUTIONS)[number]["value"];

export const DEFAULT_RESOLUTION: Resolution = "1024x1024";

// Canvas constants
export const NODE_WIDTH = 280;
export const NODE_HEIGHT = 320;
export const NODE_SPACING_X = 100;
export const NODE_SPACING_Y = 80;

// Generation status colors
export const STATUS_COLORS = {
  pending: "text-muted-foreground",
  generating: "text-primary",
  completed: "text-green-500",
  failed: "text-destructive",
} as const;
