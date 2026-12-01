/**
 * SourceConvergenceHub - Animated curved-beam convergence diagram
 * Shows Job Boards, MNC Portals, and Your Resume streaming into GoAxonAI.
 * Strictly adheres to GoAxonAI palette:
 * Deep Black (#0B0B0F) | Violet Blue (#6870FF) | Soft White (#F4F6FF) | Cool Gray (#8A8F98)
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Building2, FileText, Sparkles } from 'lucide-react';
import { EDITORIAL_EASE, SNAPPY_SPRING, VIEWPORT_ONCE, MaskedRevealInView } from './LandingMotion';

const NODES = [
  {
    id: 'boards',
    label: 'JOB BOARDS',
    sublabel: 'LinkedIn · Naukri · Indeed',
    status: 'Streaming live openings from 50+ boards & startups',
    icon: Globe,
    path: 'M 140 4 C 140 105, 360 85, 376 176',
    delay: 0,
  },
  {
    id: 'portals',
    label: 'MNC PORTALS',
    sublabel: 'Accenture · TCS · Infosys',
    status: 'Syncing direct company career pages before deadlines close',
    icon: Building2,
    path: 'M 400 4 L 400 176',
    delay: 0.7,
  },
  {
    id: 'resume',
    label: 'YOUR RESUME',
    sublabel: 'Skills · Projects · Goals',
    status: 'Scoring every role against your exact resume & skill stack',
    icon: FileText,
    path: 'M 660 4 C 660 105, 440 85, 424 176',
    delay: 1.4,
  },
];

function SourceConvergenceHub() {
  const [activeId, setActiveId] = useState(null);
  const activeNode = NODES.find((n) => n.id === activeId);

  return (
    <section className="relative z-20 py-20 sm:py-28 px-5 sm:px-8 border-b border-white/[0.07]">
      <div className="max-w-5xl mx-auto">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6870FF]">
            Unified Pipeline
          </span>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl md:text-6xl text-[#F4F6FF] leading-[1.06]">
            <MaskedRevealInView>Everything flows into</MaskedRevealInView>
            <MaskedRevealInView delay={0.09}>
              <span className="italic text-[#6870FF]">one workspace.</span>
            </MaskedRevealInView>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#8A8F98]">
            Hover any source to trace how GoAxonAI aggregates, matches, and prepares your next role.
          </p>
        </div>

        {/* Diagram Canvas */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
          className="relative max-w-3xl mx-auto"
        >
          {/* Top Row: 3 Soft-White Squircle Icon Tiles */}
          <div className="grid grid-cols-3 gap-4 sm:gap-10 relative z-10">
            {NODES.map((node, idx) => {
              const Icon = node.icon;
              const isActive = activeId === node.id;

              return (
                <motion.button
                  key={node.id}
                  type="button"
                  onMouseEnter={() => setActiveId(node.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onFocus={() => setActiveId(node.id)}
                  onBlur={() => setActiveId(null)}
                  onClick={() => setActiveId(isActive ? null : node.id)}
                  initial={{ opacity: 0, y: -16, scale: 0.92 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={VIEWPORT_ONCE}
                  whileHover={{ y: -6, scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ ...SNAPPY_SPRING, delay: idx * 0.08 }}
                  className="group flex flex-col items-center focus:outline-none"
                >
                  <div
                    className={`relative w-20 h-20 sm:w-28 sm:h-28 rounded-[22px] sm:rounded-[28px] bg-[#F4F6FF] flex items-center justify-center transition-shadow duration-300 ${
                      isActive
                        ? 'shadow-[0_0_38px_rgba(104,112,255,0.45)] ring-2 ring-[#6870FF]'
                        : 'shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    <Icon
                      className={`w-9 h-9 sm:w-12 sm:h-12 transition-colors duration-300 ${
                        isActive ? 'text-[#6870FF]' : 'text-[#0B0B0F]'
                      }`}
                      strokeWidth={1.8}
                    />
                  </div>
                  <span
                    className={`mt-3.5 text-[10px] sm:text-xs font-semibold tracking-[0.18em] uppercase transition-colors ${
                      isActive ? 'text-[#F4F6FF]' : 'text-[#8A8F98]'
                    }`}
                  >
                    {node.label}
                  </span>
                  <span className="hidden sm:block mt-0.5 text-[11px] text-[#8A8F98]/70">
                    {node.sublabel}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Animated Curved SVG Bezier Connectors */}
          <div className="relative w-full h-32 sm:h-44 -my-1 pointer-events-none">
            <svg
              viewBox="0 0 800 180"
              fill="none"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="axonBeamGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6870FF" stopOpacity="0.15" />
                  <stop offset="55%" stopColor="#6870FF" stopOpacity="1" />
                  <stop offset="100%" stopColor="#F4F6FF" stopOpacity="1" />
                </linearGradient>
                <filter id="axonBeamGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {NODES.map((node) => {
                const isHighlighted = activeId === node.id;
                const isDimmed = activeId !== null && !isHighlighted;

                return (
                  <g key={node.id}>
                    {/* Base subtle track */}
                    <path
                      d={node.path}
                      stroke={isHighlighted ? '#6870FF' : '#8A8F98'}
                      strokeOpacity={isHighlighted ? 0.55 : isDimmed ? 0.14 : 0.28}
                      strokeWidth={isHighlighted ? 2.8 : 2}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />

                    {/* Continuously flowing glowing beam pulse */}
                    <motion.path
                      d={node.path}
                      stroke="url(#axonBeamGrad)"
                      strokeWidth={isHighlighted ? 3.5 : 2.6}
                      strokeLinecap="round"
                      filter="url(#axonBeamGlow)"
                      initial={{ pathLength: 0.28, pathOffset: 0, opacity: 0 }}
                      animate={{
                        pathOffset: [0, 1],
                        opacity: isDimmed ? [0, 0.25, 0] : [0, 1, 1, 0],
                      }}
                      transition={{
                        duration: isHighlighted ? 1.35 : 2.3,
                        delay: isHighlighted ? 0 : node.delay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Bottom Central Hub Card — GoAxonAI */}
          <div className="flex justify-center relative z-10">
            <motion.div
              whileHover={{ y: -3, scale: 1.015 }}
              transition={SNAPPY_SPRING}
              className="relative w-full max-w-sm rounded-[26px] bg-[#12131A] border border-white/[0.12] px-7 py-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
            >
              {/* Top convergence glow hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-36 h-[2px] bg-gradient-to-r from-transparent via-[#6870FF] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-24 rounded-full bg-[#6870FF]/20 blur-2xl"
              />

              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6870FF]">
                    APP
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8A8F98]">
                    <Sparkles className="w-3 h-3 text-[#6870FF]" />
                    AI Synced
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3.5">
                  <img
                    src="/logo.png"
                    alt="GoAxonAI"
                    className="w-10 h-10 rounded-xl object-cover border border-white/15"
                  />
                  <span className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F6FF]">
                    GoAxon<span className="text-[#6870FF]">AI</span>
                  </span>
                </div>

                {/* Live status readout reacting to hovered source */}
                <div className="mt-4 pt-3.5 border-t border-white/[0.08] min-h-[36px] flex items-center">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={activeNode ? activeNode.id : 'default'}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      className="text-xs text-[#8A8F98] leading-relaxed"
                    >
                      {activeNode
                        ? activeNode.status
                        : 'One unified career hub — aggregated, scored, and ready to apply.'}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default SourceConvergenceHub;
