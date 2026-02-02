"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

// Mock nodes for the demo canvas
const mockNodes = [
  {
    id: "1",
    x: 50,
    y: 100,
    prompt: "A mystical forest",
    color: "from-emerald-500/20 to-teal-500/20",
  },
  {
    id: "2",
    x: 350,
    y: 50,
    prompt: "With glowing mushrooms",
    color: "from-purple-500/20 to-pink-500/20",
  },
  {
    id: "3",
    x: 350,
    y: 200,
    prompt: "Ancient trees",
    color: "from-amber-500/20 to-orange-500/20",
  },
  {
    id: "4",
    x: 650,
    y: 125,
    prompt: "Magical creatures",
    color: "from-blue-500/20 to-cyan-500/20",
  },
];

const connections = [
  { from: "1", to: "2" },
  { from: "1", to: "3" },
  { from: "2", to: "4" },
  { from: "3", to: "4" },
];

function getNodePosition(id: string) {
  const node = mockNodes.find((n) => n.id === id);
  return node ? { x: node.x + 100, y: node.y + 60 } : { x: 0, y: 0 };
}

export function CanvasPreview() {
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const [visibleNodes, setVisibleNodes] = useState<string[]>([]);

  // Animate nodes appearing one by one
  useEffect(() => {
    const timer1 = setTimeout(() => setVisibleNodes(["1"]), 500);
    const timer2 = setTimeout(() => setVisibleNodes(["1", "2"]), 1200);
    const timer3 = setTimeout(() => setVisibleNodes(["1", "2", "3"]), 1900);
    const timer4 = setTimeout(() => setVisibleNodes(["1", "2", "3", "4"]), 2600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, []);

  // Cycle through active nodes
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveNode((prev) => {
        const currentIndex = mockNodes.findIndex((n) => n.id === prev);
        const nextIndex = (currentIndex + 1) % mockNodes.length;
        return mockNodes[nextIndex].id;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section id="demo" className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            See it in action
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Watch how images evolve and connect on the canvas.
            Each node builds on previous generations.
          </p>
        </motion.div>

        {/* Canvas preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative"
        >
          {/* Glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/20 to-primary/20 blur-3xl -z-10" />

          {/* Canvas container */}
          <div className="relative bg-card/30 backdrop-blur-xl border border-border/50 rounded-2xl overflow-hidden">
            {/* Canvas header */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-card/50">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/50" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                <div className="w-3 h-3 rounded-full bg-green-500/50" />
              </div>
              <span className="text-sm text-muted-foreground ml-2">
                Pixora Canvas — Mystical Forest
              </span>
            </div>

            {/* Canvas area */}
            <div className="relative h-[400px] bg-gradient-to-br from-background via-card/50 to-background">
              {/* Grid pattern */}
              <div
                className="absolute inset-0 opacity-[0.02]"
                style={{
                  backgroundImage: `
                    linear-gradient(to right, currentColor 1px, transparent 1px),
                    linear-gradient(to bottom, currentColor 1px, transparent 1px)
                  `,
                  backgroundSize: "40px 40px",
                }}
              />

              {/* SVG for connections */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {connections.map((conn, index) => {
                  const from = getNodePosition(conn.from);
                  const to = getNodePosition(conn.to);
                  const isVisible =
                    visibleNodes.includes(conn.from) &&
                    visibleNodes.includes(conn.to);

                  return (
                    <motion.path
                      key={index}
                      d={`M ${from.x} ${from.y} C ${from.x + 80} ${from.y}, ${to.x - 80} ${to.y}, ${to.x} ${to.y}`}
                      fill="none"
                      stroke="url(#gradient)"
                      strokeWidth="2"
                      strokeDasharray="8 4"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{
                        pathLength: isVisible ? 1 : 0,
                        opacity: isVisible ? 0.5 : 0,
                      }}
                      transition={{ duration: 0.8, delay: 0.3 }}
                    />
                  );
                })}
                <defs>
                  <linearGradient
                    id="gradient"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(280, 100%, 70%)" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Nodes */}
              {mockNodes.map((node) => (
                <motion.div
                  key={node.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{
                    opacity: visibleNodes.includes(node.id) ? 1 : 0,
                    scale: visibleNodes.includes(node.id) ? 1 : 0.8,
                  }}
                  transition={{ duration: 0.5, type: "spring" }}
                  className="absolute"
                  style={{ left: node.x, top: node.y }}
                >
                  <div
                    className={`
                      relative w-[200px] rounded-xl border-2 overflow-hidden
                      transition-all duration-300
                      ${activeNode === node.id ? "border-primary shadow-lg shadow-primary/20" : "border-border/50"}
                    `}
                  >
                    {/* Image placeholder */}
                    <div
                      className={`
                        aspect-square bg-gradient-to-br ${node.color}
                        flex items-center justify-center
                      `}
                    >
                      <motion.div
                        animate={{
                          scale: activeNode === node.id ? [1, 1.1, 1] : 1,
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center"
                      >
                        <svg
                          className="w-8 h-8 text-white/50"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                          />
                        </svg>
                      </motion.div>
                    </div>

                    {/* Prompt text */}
                    <div className="px-3 py-2 bg-card/80 backdrop-blur-sm">
                      <p className="text-xs text-muted-foreground truncate">
                        {node.prompt}
                      </p>
                    </div>

                    {/* Active indicator */}
                    {activeNode === node.id && (
                      <motion.div
                        layoutId="activeIndicator"
                        className="absolute inset-0 border-2 border-primary rounded-xl pointer-events-none"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
