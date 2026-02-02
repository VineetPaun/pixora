import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Pixora — AI Image Generation Studio",
  description:
    "Generate, evolve, and create stunning images with AI-powered visual iteration. Canvas-based workflow for infinite creative possibilities.",
  keywords: [
    "AI image generation",
    "image evolution",
    "creative studio",
    "AI art",
    "visual workflow",
  ],
  authors: [{ name: "Pixora" }],
  openGraph: {
    title: "Pixora — Generate. Evolve. Create.",
    description:
      "AI-powered image generation with visual iteration. Create stunning images with a canvas-based workflow.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
