/**
 * SourceConvergenceHub - Animated curved-beam convergence diagram
 * Shows 6 real Job Portals & MNC Career Portals streaming into GoAxonAI.
 * Strictly adheres to GoAxonAI palette:
 * Deep Black (#0B0B0F) | Violet Blue (#6870FF) | Soft White (#F4F6FF) | Cool Gray (#8A8F98)
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { EDITORIAL_EASE, SNAPPY_SPRING, VIEWPORT_ONCE, MaskedRevealInView } from './LandingMotion';

function LinkedInMark({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
    </svg>
  );
}

function NaukriMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="7.5" r="2.6" fill="currentColor" />
      <path
        d="M9.5 24.5V15.2C9.5 11.9 12.1 10 15.2 10C18.5 10 21 12.2 21 15.6V24.5"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 17.5C22.4 15.2 24.6 13.8 27 13.2"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IndeedMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.5 11.8C11.2 6.8 18.6 5.2 23.8 8.2"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="17.2" cy="11.4" r="2.5" fill="currentColor" />
      <path
        d="M17.2 15.8V25.5"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function WiproMark({ className }) {
  return (
    <svg viewBox="0 0 36 36" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="2.2" />
      {/* Inner ring */}
      <circle cx="18" cy="11.5" r="1.7" />
      <circle cx="23.6" cy="14.7" r="1.7" />
      <circle cx="23.6" cy="21.3" r="1.7" />
      <circle cx="18" cy="24.5" r="1.7" />
      <circle cx="12.4" cy="21.3" r="1.7" />
      <circle cx="12.4" cy="14.7" r="1.7" />
      {/* Outer ring */}
      <circle cx="18" cy="5.5" r="2" />
      <circle cx="24.2" cy="7.2" r="1.8" />
      <circle cx="28.8" cy="11.8" r="2" />
      <circle cx="30.5" cy="18" r="1.8" />
      <circle cx="28.8" cy="24.2" r="2" />
      <circle cx="24.2" cy="28.8" r="1.8" />
      <circle cx="18" cy="30.5" r="2" />
      <circle cx="11.8" cy="28.8" r="1.8" />
      <circle cx="7.2" cy="24.2" r="2" />
      <circle cx="5.5" cy="18" r="1.8" />
      <circle cx="7.2" cy="11.8" r="2" />
      <circle cx="11.8" cy="7.2" r="1.8" />
    </svg>
  );
}

function TcsMark({ className }) {
  return (
    <svg viewBox="0 0 48 24" fill="currentColor" className={className} aria-hidden="true">
      <text
        x="24"
        y="17.5"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="16"
        letterSpacing="-0.5"
      >
        tcs
      </text>
    </svg>
  );
}

function AccentureMark({ className }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 6.5L21 14L8 21.5"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const NODES = [
  {
    id: 'linkedin',
    label: 'LINKEDIN',
    sublabel: 'Job Portal',
    status: 'Streaming live roles, Easy Apply listings & recruiter posts from LinkedIn',
    icon: LinkedInMark,
    iconClass: 'w-7 h-7 sm:w-9 sm:h-9',
    path: 'M 100 4 C 100 118, 540 86, 560 186',
    delay: 0,
  },
  {
    id: 'naukri',
    label: 'NAUKRI',
    sublabel: 'Job Portal',
    status: 'Aggregating high-response tech & fresher openings directly from Naukri',
    icon: NaukriMark,
    iconClass: 'w-8 h-8 sm:w-10 sm:h-10',
    path: 'M 300 4 C 300 112, 560 92, 576 186',
    delay: 0.45,
  },
  {
    id: 'indeed',
    label: 'INDEED',
    sublabel: 'Job Portal',
    status: 'Pulling verified full-time, hybrid & remote openings from Indeed',
    icon: IndeedMark,
    iconClass: 'w-8 h-8 sm:w-10 sm:h-10',
    path: 'M 500 4 C 500 105, 586 98, 592 186',
    delay: 0.9,
  },
  {
    id: 'wipro',
    label: 'WIPRO',
    sublabel: 'Career Portal',
    status: 'Tracking live engineering roles & off-campus drives on Wipro Careers',
    icon: WiproMark,
    iconClass: 'w-9 h-9 sm:w-11 sm:h-11',
    path: 'M 700 4 C 700 105, 614 98, 608 186',
    delay: 1.35,
  },
  {
    id: 'tcs',
    label: 'TCS',
    sublabel: 'Career Portal',
    status: 'Syncing Ninja, Digital, Prime & lateral openings from TCS NextStep',
    icon: TcsMark,
    iconClass: 'w-11 h-7 sm:w-14 sm:h-9',
    path: 'M 900 4 C 900 112, 640 92, 624 186',
    delay: 1.8,
  },
  {
    id: 'accenture',
    label: 'ACCENTURE',
    sublabel: 'Career Portal',
    status: 'Monitoring direct ASE, cloud & analyst roles on Accenture Careers',
    icon: AccentureMark,
    iconClass: 'w-7 h-7 sm:w-9 sm:h-9',
    path: 'M 1100 4 C 1100 118, 660 86, 640 186',
    delay: 2.25,
  },
];

const MOBILE_PATHS = [
  { id: 'mob-left', d: 'M 133 4 C 133 95, 360 75, 376 156', delay: 0 },
  { id: 'mob-center', d: 'M 400 4 L 400 156', delay: 0.65 },
  { id: 'mob-right', d: 'M 667 4 C 667 95, 440 75, 424 156', delay: 1.3 },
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
            Hover any portal to trace how GoAxonAI aggregates, matches, and prepares your next role.
          </p>
        </div>

        {/* Diagram Canvas */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
          className="relative max-w-5xl mx-auto"
        >
          {/* Top Row: 6 Real Portal Squircle Tiles */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-x-4 gap-y-6 sm:gap-4 md:gap-6 relative z-10">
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
                  whileHover={{ y: -6, scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ ...SNAPPY_SPRING, delay: idx * 0.06 }}
                  className="group flex flex-col items-center focus:outline-none"
                >
                  <div
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-[18px] sm:rounded-[22px] md:rounded-[26px] bg-[#F4F6FF] flex items-center justify-center transition-shadow duration-300 ${
                      isActive
                        ? 'shadow-[0_0_38px_rgba(104,112,255,0.45)] ring-2 ring-[#6870FF]'
                        : 'shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    <Icon
                      className={`${node.iconClass} transition-colors duration-300 ${
                        isActive ? 'text-[#6870FF]' : 'text-[#0B0B0F]'
                      }`}
                    />
                  </div>
                  <span
                    className={`mt-3 text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors ${
                      isActive ? 'text-[#F4F6FF]' : 'text-[#8A8F98]'
                    }`}
                  >
                    {node.label}
                  </span>
                  <span className="mt-0.5 text-[10px] sm:text-[11px] text-[#8A8F98]/70">
                    {node.sublabel}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Animated Curved SVG Bezier Connectors (Desktop: 6 beams) */}
          <div className="hidden sm:block relative w-full h-40 md:h-48 -my-1 pointer-events-none">
            <svg
              viewBox="0 0 1200 190"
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
                      initial={{ pathLength: 0.24, pathOffset: 0, opacity: 0 }}
                      animate={{
                        pathOffset: [0, 1],
                        opacity: isDimmed ? [0, 0.25, 0] : [0, 1, 1, 0],
                      }}
                      transition={{
                        duration: isHighlighted ? 1.35 : 2.4,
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

          {/* Animated Curved SVG Bezier Connectors (Mobile: 3 aligned beams) */}
          <div className="sm:hidden relative w-full h-28 -my-1 pointer-events-none">
            <svg
              viewBox="0 0 800 160"
              fill="none"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="axonBeamGradMobile" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6870FF" stopOpacity="0.15" />
                  <stop offset="55%" stopColor="#6870FF" stopOpacity="1" />
                  <stop offset="100%" stopColor="#F4F6FF" stopOpacity="1" />
                </linearGradient>
              </defs>

              {MOBILE_PATHS.map((beam) => (
                <g key={beam.id}>
                  <path
                    d={beam.d}
                    stroke="#8A8F98"
                    strokeOpacity={0.28}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                  <motion.path
                    d={beam.d}
                    stroke="url(#axonBeamGradMobile)"
                    strokeWidth={2.6}
                    strokeLinecap="round"
                    initial={{ pathLength: 0.28, pathOffset: 0, opacity: 0 }}
                    animate={{
                      pathOffset: [0, 1],
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                      duration: 2.2,
                      delay: beam.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                </g>
              ))}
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
