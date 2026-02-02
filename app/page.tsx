import { Hero } from "@/components/landing/hero";
import { Features } from "@/components/landing/features";
import { CanvasPreview } from "@/components/landing/canvas-preview";
import { CTASection } from "@/components/landing/cta-section";
import { Footer } from "@/components/landing/footer";

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <Hero />
      <Features />
      <CanvasPreview />
      <CTASection />
      <Footer />
    </main>
  );
}
