/**
 * Home Page - Editorial Swiss-Geometric Landing Page with High-Craft Kinetic Motion
 * Strictly adheres to GoAxonAI palette:
 * Deep Black (#0B0B0F) | Violet Blue (#6870FF) | Soft White (#F4F6FF) | Cool Gray (#8A8F98)
 */

import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useScroll,
  useTransform,
  useSpring,
} from 'framer-motion';
import {
  MapPin,
  Briefcase,
  ArrowRight,
  ArrowUpRight,
  Check,
  Shield,
  Plus,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import SEO from '../components/SEO';
import SourceConvergenceHub from '../components/SourceConvergenceHub';
import useAuthStore from '../hooks/useAuthStore';
import {
  EDITORIAL_EASE,
  SNAPPY_SPRING,
  TACTILE_SPRING,
  ELASTIC_SPRING,
  VIEWPORT_ONCE,
  CursorSpotlight,
  KineticWords,
  MaskedRevealInView,
  DrawingHairline,
  MagneticButton,
  MagneticTiltCard,
  SpotlightCard,
} from '../components/LandingMotion';

// Smooth animated counter hook
const useCounter = (end, duration = 1400) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const stepTime = 16;
    const totalSteps = Math.max(1, Math.floor(duration / stepTime));
    const increment = end / totalSteps;
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [end, duration]);
  return count;
};

const LIVE_TICKER_ROLES = [
  'SDE-1 @ Accenture · 94% match',
  'Product Analyst @ TCS · New',
  'Frontend Dev @ Wellfound · Remote',
  'Data Engineer @ Infosys · Live',
];

const PLACEHOLDER_EXAMPLES = [
  'Software Engineer at Accenture',
  'Remote Frontend Developer',
  'Product Analyst in Bengaluru',
  'SDE-1 at TCS or Infosys',
];

const POPULAR_SEARCHES = [
  'Software Engineer',
  'Product Analyst',
  'Frontend Developer',
  'Data Science',
];

const JOB_SOURCES = [
  'Accenture',
  'TCS',
  'Infosys',
  'Wipro',
  'LinkedIn',
  'Naukri',
  'Indeed',
  'Wellfound',
];

const ROLE_CATEGORIES = [
  'Full-Stack Engineering',
  'AI & Machine Learning',
  'Product Analytics',
  'Remote Internships',
  'Frontend Craft',
  'Cloud & DevOps',
  'Fresher Graduate Roles',
  'Backend Systems',
];

const PRODUCT_SUITE = [
  {
    index: '01',
    name: 'AxonApply™',
    badge: 'Flagship · Soon',
    summary:
      'AI-assisted application agent that fills forms, attaches your tailored resume, and drafts answers — while keeping final submission strictly in your hands.',
    meta: ['Legal & Safe', 'You Submit'],
    to: '/axon-apply',
    cta: 'Explore AxonApply',
    featured: true,
  },
  {
    index: '02',
    name: 'AxonSearch™',
    badge: 'Live',
    summary:
      'Unified job aggregation across 50+ MNC career portals and boards, deduplicated and refreshed daily.',
    meta: ['50+ Sources'],
    to: '/dashboard',
    cta: 'Browse Jobs',
    featured: false,
  },
  {
    index: '03',
    name: 'AxonMatch™',
    badge: 'AI Powered',
    summary:
      'Instant JD-to-resume fit scoring that surfaces matching strengths and missing skills before you spend time applying.',
    meta: ['Skill Gap Analysis'],
    to: '/ai-match',
    cta: 'Try AI Match',
    featured: false,
  },
  {
    index: '04',
    name: 'AxonResume™',
    badge: 'ATS-Ready',
    summary:
      'AI-assisted LaTeX resume builder engineered for clean typography and effortless recruiter & ATS parsing.',
    meta: ['LaTeX Export'],
    to: '/resume-builder',
    cta: 'Build Resume',
    featured: false,
  },
  {
    index: '05',
    name: 'AxonTrack',
    badge: 'Free',
    summary:
      'Keep every saved role, submitted resume version, and interview follow-up organized in one calm workspace.',
    meta: ['Pipeline View'],
    to: '/my-applications',
    cta: 'Open Tracker',
    featured: false,
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Create your profile',
    desc: 'Sign up free in under 30 seconds. No credit card, no clutter.',
  },
  {
    num: '02',
    title: 'Upload your resume',
    desc: 'We parse your skills, projects, and role preferences automatically.',
  },
  {
    num: '03',
    title: 'Match & apply smarter',
    desc: 'See fit scores across 50+ sources and apply only to roles worth your time.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Aarav S.',
    role: 'Software Engineer',
    quote:
      'The match scores helped me stop random applying. I focused on better-fit roles and got interviews faster.',
  },
  {
    name: 'Priya M.',
    role: 'Product Analyst',
    quote:
      'AxonResume and the tracker together made my process organized. I could finally see what was working.',
  },
  {
    name: 'Rohan K.',
    role: 'Frontend Developer',
    quote:
      'The workflow removed repetitive form filling, while I still stayed completely in control before submitting anything.',
  },
];

const HOME_FAQ = [
  {
    q: 'Will GoAxonAI auto-submit applications without my permission?',
    a: 'No. Every submission requires your explicit final action. We assist with discovery, matching, and form preparation — never blind auto-spam.',
  },
  {
    q: 'Do I still need to check 50+ company career pages manually?',
    a: 'No. AxonSearch aggregates listings from 50+ sources including MNC career portals and job boards so you track everything from one dashboard.',
  },
  {
    q: 'Is there a free tier to get started?',
    a: 'Yes. You can browse all aggregated jobs, save listings, and test AI matching free, then upgrade only if you want higher limits.',
  },
];

const PRICING_PLANS = [
  {
    name: 'Free',
    price: '₹0',
    period: 'forever',
    desc: 'Essential search & tracking',
    features: ['Browse all 50+ sources', 'Save & bookmark jobs', 'Basic filters', '1 AI operation / 30 days'],
    cta: 'Start Free',
    variant: 'dark',
  },
  {
    name: 'Basic Plus',
    price: '₹10',
    period: '/mo',
    desc: 'For active weekly searchers',
    features: ['Everything in Free', 'Verified profile badge', '3 AI operations / 30 days', 'Ad-free workspace'],
    cta: 'Choose Basic Plus',
    variant: 'dark',
  },
  {
    name: 'AI Match',
    price: '₹20',
    period: '/mo',
    badge: 'Popular',
    desc: 'Targeted applications with fit scores',
    features: ['Everything in Basic Plus', '5 AI operations / 30 days', 'Detailed JD fit scores', 'Skill gap insights'],
    cta: 'Get AI Match',
    variant: 'violet',
  },
  {
    name: 'Ultimate',
    price: '₹50',
    period: '/mo',
    badge: 'Full Suite',
    desc: 'Everything unlocked for placement season',
    features: ['AxonApply™ Agent access', 'Unlimited AI operations', 'AxonResume™ LaTeX Builder', 'Priority support'],
    cta: 'Go Ultimate',
    variant: 'light',
  },
];

// Framer Motion stagger variants
const heroBlocksContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.075,
      delayChildren: 0.3,
    },
  },
};

const heroBlockItem = {
  hidden: { opacity: 0, y: 40, scale: 0.9, rotate: -2 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotate: 0,
    transition: ELASTIC_SPRING,
  },
};

const staggerGridContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.075,
      delayChildren: 0.05,
    },
  },
};

const staggerCardItem = {
  hidden: { opacity: 0, y: 28, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.6,
      ease: EDITORIAL_EASE,
    },
  },
};

function Home() {
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const jobCount = useCounter(1247);
  const userCount = useCounter(500);

  const [locationQuery, setLocationQuery] = useState('');
  const [roleQuery, setRoleQuery] = useState('');
  const [roleFocused, setRoleFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [tickerIndex, setTickerIndex] = useState(0);
  const [hoveredPlan, setHoveredPlan] = useState('AI Match');
  const [openFaq, setOpenFaq] = useState(0);

  // Scroll-linked parallax for Hero 5 geometric blocks
  const heroSectionRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const smoothHeroScroll = useSpring(heroScroll, { stiffness: 140, damping: 24 });
  const parallax1 = useTransform(smoothHeroScroll, [0, 1], [0, -28]);
  const parallax2 = useTransform(smoothHeroScroll, [0, 1], [0, -52]);
  const parallax3 = useTransform(smoothHeroScroll, [0, 1], [0, -20]);
  const parallax4 = useTransform(smoothHeroScroll, [0, 1], [0, -46]);
  const parallax5 = useTransform(smoothHeroScroll, [0, 1], [0, -32]);

  // Scroll-linked crescendo for Closing CTA
  const ctaRef = useRef(null);
  const { scrollYProgress: ctaScroll } = useScroll({
    target: ctaRef,
    offset: ['start end', 'center center'],
  });
  const ctaScale = useTransform(ctaScroll, [0, 1], [0.92, 1]);
  const ctaOpacity = useTransform(ctaScroll, [0, 0.7], [0.35, 1]);

  // Rotate live ticker pill every 2.8s
  useEffect(() => {
    const interval = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % LIVE_TICKER_ROLES.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  // Rotate idle search placeholder examples every 3.2s
  useEffect(() => {
    if (roleFocused || roleQuery.length > 0) return undefined;
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_EXAMPLES.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [roleFocused, roleQuery]);

  const handleSearch = (e, overrideRole) => {
    if (e) e.preventDefault();
    const q = (overrideRole ?? roleQuery).trim();
    const loc = locationQuery.trim();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (loc) params.set('location', loc);
    const queryStr = params.toString();

    if (token) {
      navigate(queryStr ? `/dashboard?${queryStr}` : '/dashboard');
    } else {
      navigate(queryStr ? `/register?${queryStr}` : '/register');
    }
  };

  // Structured data for Google rich results
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://www.goaxonai.in/#website',
        name: 'GoAxonAI',
        url: 'https://www.goaxonai.in',
        description: 'AI-powered job search platform aggregating 50+ sources',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://www.goaxonai.in/dashboard?q={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'SoftwareApplication',
        name: 'GoAxonAI',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.9',
          ratingCount: '500',
        },
      },
    ],
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#0B0B0F] text-[#F4F6FF] font-sans selection:bg-[#6870FF] selection:text-[#F4F6FF] overflow-x-hidden">
        <SEO
          title="GoAxonAI | AI Job Search Platform - Find Jobs from 50+ Sources Free"
          description="Find your dream job with AI. GoAxonAI aggregates 50+ job sources, uses AI to match jobs to your skills, and builds ATS-optimized resumes. Start free!"
          keywords="AI job search, job aggregator India, tech jobs India, remote jobs, freshers jobs 2026, software engineer jobs, AI resume builder, job matching AI, GoAxonAI, AxonMatch, AxonResume"
          url="https://www.goaxonai.in"
          structuredData={structuredData}
        />

        {/* Ambient Spring-Tracked Cursor Spotlight */}
        <CursorSpotlight />

        <Navbar />

        {/* =====================================================================
            HERO SECTION — Live Ticker + 3D Kinetic Headline + Parallax Tilt Blocks
           ===================================================================== */}
        <section
          ref={heroSectionRef}
          className="relative z-20 pt-24 sm:pt-32 pb-16 sm:pb-24 px-5 sm:px-8"
        >
          <div className="max-w-7xl mx-auto">
            {/* Live Kinetic Sync Ticker Pill */}
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
              className="flex justify-center mb-6 sm:mb-8"
            >
              <Link
                to="/dashboard"
                className="group inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#12131A] border border-white/[0.1] hover:border-[#6870FF]/60 transition-colors"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6870FF] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#6870FF]" />
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6870FF]">
                  Live
                </span>
                <span className="w-px h-3 bg-white/15" aria-hidden="true" />
                <div className="relative h-4 w-48 sm:w-56 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={tickerIndex}
                      initial={{ y: 14, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -14, opacity: 0 }}
                      transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                      className="absolute inset-0 flex items-center text-xs text-[#F4F6FF]/85 truncate"
                    >
                      {LIVE_TICKER_ROLES[tickerIndex]}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8A8F98] group-hover:text-[#F4F6FF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </Link>
            </motion.div>

            {/* 3D Kinetic Word-by-Word Editorial Serif Headline */}
            <div className="text-center max-w-4xl mx-auto">
              <h1 className="font-serif text-[2.85rem] sm:text-6xl md:text-7xl lg:text-[5.25rem] font-normal text-[#F4F6FF] leading-[1.04] tracking-[-0.02em]">
                <KineticWords text="Discover the ideal match for" delayStart={0.04} stagger={0.055} />
                <br />
                <span className="relative inline-block">
                  <KineticWords
                    text="your career ambitions."
                    delayStart={0.28}
                    stagger={0.065}
                    highlightWord="ambitions."
                  />
                  {/* Sweeping Kinetic SVG Underline */}
                  <svg
                    viewBox="0 0 260 14"
                    fill="none"
                    aria-hidden="true"
                    className="hidden sm:block absolute -bottom-2 right-0 w-[44%] h-3.5 pointer-events-none"
                  >
                    <motion.path
                      d="M3 10.5C68 3.5 182 2.5 257 9.5"
                      stroke="#6870FF"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.9, delay: 0.62, ease: EDITORIAL_EASE }}
                    />
                  </svg>
                </span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.48, ease: EDITORIAL_EASE }}
                className="mt-6 text-base sm:text-lg text-[#8A8F98] font-normal max-w-xl mx-auto"
              >
                Aggregated from 50+ sources. Matched to your skills in mere minutes.
              </motion.p>
            </div>

            {/* Segmented Search Bar with Rotating Idle Placeholder & Magnetic Button */}
            <motion.form
              onSubmit={handleSearch}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.54, ease: EDITORIAL_EASE }}
              className="mt-9 sm:mt-11 max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center rounded-2xl border border-white/[0.14] bg-[#12131A] focus-within:border-[#6870FF] focus-within:shadow-[0_0_0_4px_rgba(104,112,255,0.16)] transition-all duration-200">
                {/* Location Input */}
                <div className="flex items-center gap-2.5 px-4 py-3.5 sm:w-44 border-b sm:border-b-0 sm:border-r border-white/[0.1]">
                  <MapPin className="w-4 h-4 text-[#8A8F98] shrink-0" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="Location"
                    aria-label="Location"
                    className="w-full bg-transparent text-sm text-[#F4F6FF] placeholder:text-[#8A8F98] focus:outline-none"
                  />
                </div>

                {/* Role / Skill Input with animated idle placeholder */}
                <div className="relative flex-1 flex items-center gap-2.5 px-4 py-3.5">
                  <Briefcase className="w-4 h-4 text-[#8A8F98] shrink-0" />
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={roleQuery}
                      onFocus={() => setRoleFocused(true)}
                      onBlur={() => setRoleFocused(false)}
                      onChange={(e) => setRoleQuery(e.target.value)}
                      placeholder={roleFocused ? 'What role or company are you looking for?' : ''}
                      aria-label="Role or company"
                      className="w-full bg-transparent text-sm text-[#F4F6FF] placeholder:text-[#8A8F98] focus:outline-none"
                    />
                    {!roleFocused && roleQuery.length === 0 && (
                      <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden">
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={placeholderIndex}
                            initial={{ y: 12, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -12, opacity: 0 }}
                            transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                            className="text-sm text-[#8A8F98] truncate"
                          >
                            {PLACEHOLDER_EXAMPLES[placeholderIndex]}
                          </motion.span>
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <MagneticButton strength={8} className="shrink-0">
                <button
                  type="submit"
                  className="btn-sheen w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#6870FF] hover:bg-[#5258E8] text-[#F4F6FF] text-sm font-semibold tracking-tight transition-colors"
                >
                  Search
                </button>
              </MagneticButton>
            </motion.form>

            {/* Popular Quick Links */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.64 }}
              className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-xs sm:text-[13px] text-[#8A8F98]"
            >
              <span className="font-medium text-[#F4F6FF]/80">Popular:</span>
              {POPULAR_SEARCHES.map((term, idx) => (
                <span key={term} className="inline-flex items-center">
                  <motion.button
                    type="button"
                    whileHover={{ y: -2, color: '#F4F6FF' }}
                    whileTap={{ scale: 0.94 }}
                    transition={SNAPPY_SPRING}
                    onClick={() => {
                      setRoleQuery(term);
                      handleSearch(null, term);
                    }}
                    className="underline underline-offset-4 decoration-[#8A8F98]/50 hover:decoration-[#6870FF] transition-colors"
                  >
                    {term}
                  </motion.button>
                  {idx < POPULAR_SEARCHES.length - 1 && <span className="ml-0.5">,</span>}
                </span>
              ))}
            </motion.div>

            {/* =================================================================
                SIGNATURE 5-SHAPE GEOMETRIC SHOWCASE STRIP
                Scroll-linked parallax + 3D magnetic tilt + living micro-scenes
               ================================================================= */}
            <motion.div
              variants={heroBlocksContainer}
              initial="hidden"
              animate="show"
              className="mt-14 sm:mt-16 grid grid-cols-2 md:grid-cols-6 lg:grid-cols-12 gap-4 items-stretch"
            >
              {/* 1. Wide Rounded Rectangle — Soft White (#F4F6FF) */}
              <MagneticTiltCard
                variants={heroBlockItem}
                scrollYOffset={parallax1}
                glareColor="rgba(104, 112, 255, 0.22)"
                roundedClass="rounded-[28px]"
                className="col-span-2 md:col-span-3 lg:col-span-3"
              >
                <Link
                  to="/ai-match"
                  className="group rounded-[28px] bg-[#F4F6FF] text-[#0B0B0F] p-6 min-h-[215px] h-full flex flex-col justify-between relative overflow-hidden shadow-xl shadow-black/25"
                >
                  <div className="flex items-start justify-between">
                    {/* Floating Star Ticket Illustration */}
                    <motion.svg
                      width="36"
                      height="36"
                      viewBox="0 0 36 36"
                      fill="none"
                      className="text-[#0B0B0F]"
                      animate={{ y: [0, -4, 0], rotate: [-2, 3, -2] }}
                      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                      aria-hidden="true"
                    >
                      <rect
                        x="4"
                        y="9"
                        width="24"
                        height="18"
                        rx="4"
                        transform="rotate(-8 4 9)"
                        stroke="currentColor"
                        strokeWidth="1.75"
                      />
                      <path
                        d="M14 15.5L15.4 18.2L18.4 18.6L16.2 20.6L16.7 23.5L14 22.1L11.3 23.5L11.8 20.6L9.6 18.6L12.6 18.2L14 15.5Z"
                        fill="currentColor"
                      />
                    </motion.svg>

                    {/* Living Animated Rating Bars */}
                    <div className="flex flex-col items-end gap-1.5">
                      <motion.span
                        animate={{ width: ['38px', '48px', '38px'] }}
                        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                        className="h-1.5 rounded-full bg-[#0B0B0F]"
                      />
                      <motion.span
                        animate={{ width: ['24px', '38px', '24px'] }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                        className="h-1.5 rounded-full bg-[#6870FF]"
                      />
                      <motion.span
                        animate={{ width: ['44px', '30px', '44px'] }}
                        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
                        className="h-1.5 rounded-full bg-[#0B0B0F]/25"
                      />
                    </div>
                  </div>

                  <div className="mt-8">
                    <div className="font-serif text-5xl leading-none tracking-tight text-[#0B0B0F]">
                      4.9
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#0B0B0F]/75">
                      Match Satisfaction — GoAxonAI
                    </p>
                  </div>
                </Link>
              </MagneticTiltCard>

              {/* 2. Perfect Circle — Violet Blue (#6870FF) with Rotating Orbital Ring */}
              <MagneticTiltCard
                variants={heroBlockItem}
                scrollYOffset={parallax2}
                glareColor="rgba(244, 246, 255, 0.28)"
                roundedClass="rounded-full"
                className="col-span-1 md:col-span-3 lg:col-span-2 flex items-center justify-center"
              >
                <Link
                  to="/ai-match"
                  className="group relative rounded-full aspect-square bg-[#6870FF] text-[#F4F6FF] p-5 flex flex-col items-center justify-center text-center mx-auto w-full max-w-[225px] shadow-xl shadow-[#6870FF]/25 overflow-hidden"
                >
                  {/* Continuously Rotating Inner Dashed Orbit */}
                  <svg
                    viewBox="0 0 200 200"
                    className="pointer-events-none absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] animate-spin-slow opacity-35"
                    aria-hidden="true"
                  >
                    <circle
                      cx="100"
                      cy="100"
                      r="92"
                      fill="none"
                      stroke="#F4F6FF"
                      strokeWidth="1.25"
                      strokeDasharray="6 10"
                    />
                  </svg>

                  <motion.span
                    animate={{ scale: [1, 1.03, 1] }}
                    transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="relative font-sans text-xl sm:text-2xl font-bold tracking-tight"
                  >
                    AxonMatch
                  </motion.span>
                  <span className="relative mt-1.5 text-[11px] font-medium uppercase tracking-widest text-[#F4F6FF]/85">
                    50+ Sources
                  </span>
                </Link>
              </MagneticTiltCard>

              {/* 3. Squircle — Elevated Deep Black (#16171F) with Ticking Clock & Sonar Live Dot */}
              <MagneticTiltCard
                variants={heroBlockItem}
                scrollYOffset={parallax3}
                glareColor="rgba(104, 112, 255, 0.25)"
                roundedClass="rounded-[30px]"
                className="col-span-1 md:col-span-3 lg:col-span-3"
              >
                <Link
                  to="/dashboard"
                  className="group rounded-[30px] bg-[#16171F] border border-white/[0.1] hover:border-[#6870FF]/70 text-[#F4F6FF] p-6 min-h-[215px] h-full flex flex-col justify-between transition-colors shadow-xl shadow-black/30"
                >
                  <div className="flex items-center justify-between">
                    <svg
                      width="34"
                      height="34"
                      viewBox="0 0 34 34"
                      fill="none"
                      className="text-[#6870FF]"
                      aria-hidden="true"
                    >
                      <circle cx="17" cy="17" r="12" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
                      <motion.line
                        x1="17"
                        y1="17"
                        x2="17"
                        y2="9"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        style={{ originX: '17px', originY: '17px' }}
                        animate={{ rotate: 360 }}
                        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                      />
                      <line
                        x1="17"
                        y1="17"
                        x2="22"
                        y2="19.5"
                        stroke="#F4F6FF"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>

                    <span className="inline-flex items-center gap-2 text-[11px] font-medium text-[#8A8F98]">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6870FF] opacity-80" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#6870FF]" />
                      </span>
                      Live
                    </span>
                  </div>

                  <div className="mt-6">
                    <div className="font-serif text-4xl sm:text-5xl leading-none tracking-tight text-[#F4F6FF]">
                      {jobCount.toLocaleString()}+
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#8A8F98]">Active Jobs</p>
                  </div>
                </Link>
              </MagneticTiltCard>

              {/* 4. Asymmetric Teardrop Shape — Soft Periwinkle (#C9CEFF) with Gentle Float */}
              <MagneticTiltCard
                variants={heroBlockItem}
                scrollYOffset={parallax4}
                glareColor="rgba(255, 255, 255, 0.35)"
                roundedClass="rounded-tl-[110px] rounded-tr-[24px] rounded-br-[110px] rounded-bl-[110px]"
                className="col-span-1 md:col-span-3 lg:col-span-2"
              >
                <Link
                  to="/resume-builder"
                  className="group relative rounded-tl-[110px] rounded-tr-[24px] rounded-br-[110px] rounded-bl-[110px] bg-[#C9CEFF] text-[#0B0B0F] p-6 min-h-[215px] h-full flex flex-col items-center justify-center text-center shadow-xl shadow-black/25 overflow-hidden"
                >
                  {/* Animated Corner Diamond Glint */}
                  <motion.span
                    aria-hidden="true"
                    animate={{ rotate: [0, 90, 180], scale: [0.9, 1.15, 0.9] }}
                    transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute top-5 right-5 w-2.5 h-2.5 bg-[#0B0B0F] rotate-45 rounded-[2px] opacity-70"
                  />
                  <motion.span
                    animate={{ y: [0, -3, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="font-serif italic text-3xl sm:text-[2rem] leading-none text-[#0B0B0F]"
                  >
                    AxonResume
                  </motion.span>
                  <span className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-[#0B0B0F]/65">
                    ATS · LaTeX
                  </span>
                </Link>
              </MagneticTiltCard>

              {/* 5. Tall Vertical Stadium / Pill — Muted Violet (#868DFF) */}
              <MagneticTiltCard
                variants={heroBlockItem}
                scrollYOffset={parallax5}
                glareColor="rgba(244, 246, 255, 0.3)"
                roundedClass="rounded-full"
                className="col-span-1 md:col-span-6 lg:col-span-2"
              >
                <Link
                  to="/register"
                  className="group rounded-full bg-[#868DFF] text-[#0B0B0F] px-6 py-7 min-h-[215px] h-full flex flex-col items-center justify-center text-center shadow-xl shadow-black/25"
                >
                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                    className="font-serif text-4xl sm:text-[2.75rem] leading-none text-[#0B0B0F]"
                  >
                    {userCount}+
                  </motion.div>
                  <p className="mt-2.5 text-xs font-medium leading-snug text-[#0B0B0F]/80 max-w-[110px]">
                    Registered Verified Users.
                  </p>
                  <motion.span
                    animate={{ width: ['24px', '42px', '24px'] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                    className="mt-3 h-[1.5px] bg-[#0B0B0F]/65 rounded-full"
                  />
                </Link>
              </MagneticTiltCard>
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            DUAL-ROW OPPOSING INFINITE MARQUEE — 50+ Sources & Role Tracks
           ===================================================================== */}
        <section className="relative z-20 border-y border-white/[0.07] py-7 space-y-4 overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A8F98]">
              Aggregated daily from 50+ sources
            </p>
            <span className="text-xs font-medium text-[#6870FF]">+42 portals synced</span>
          </div>

          {/* Row 1: Companies gliding left */}
          <div className="relative w-full overflow-hidden">
            <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-[#0B0B0F] to-transparent" />
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-[#0B0B0F] to-transparent" />
            <div className="logo-marquee-track items-center">
              {[...JOB_SOURCES, ...JOB_SOURCES, ...JOB_SOURCES].map((source, idx) => (
                <div
                  key={`${source}-${idx}`}
                  className="flex items-center gap-8 px-3 shrink-0"
                >
                  <span className="font-serif text-xl sm:text-2xl text-[#F4F6FF]/75 hover:text-[#6870FF] transition-colors cursor-default">
                    {source}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6870FF]/50" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>

          {/* Row 2: Role tracks gliding right (opposing velocity) */}
          <div className="relative w-full overflow-hidden">
            <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-[#0B0B0F] to-transparent" />
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-[#0B0B0F] to-transparent" />
            <div className="logo-marquee-track-reverse items-center">
              {[...ROLE_CATEGORIES, ...ROLE_CATEGORIES].map((cat, idx) => (
                <div
                  key={`${cat}-${idx}`}
                  className="px-4 py-1.5 rounded-full border border-white/[0.08] bg-[#12131A]/80 text-xs font-medium text-[#8A8F98] hover:border-[#6870FF]/50 hover:text-[#F4F6FF] transition-colors shrink-0 cursor-default"
                >
                  {cat}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            CONVERGENCE HUB — Curved Animated Beam Diagram (Sources -> GoAxonAI)
           ===================================================================== */}
        <SourceConvergenceHub />

        {/* =====================================================================
            THE SYSTEM — Editorial Product Suite with Cursor Spotlight Cards
           ===================================================================== */}
        <section className="relative z-20 py-20 sm:py-28 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6870FF]">
                  The Suite
                </span>
                <h2 className="mt-3 font-serif text-4xl sm:text-5xl md:text-6xl text-[#F4F6FF] leading-[1.06]">
                  <MaskedRevealInView>More than listings.</MaskedRevealInView>
                  <MaskedRevealInView delay={0.09}>A complete hiring system.</MaskedRevealInView>
                </h2>
              </div>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.55, delay: 0.14, ease: EDITORIAL_EASE }}
                className="text-sm sm:text-base text-[#8A8F98] max-w-md leading-relaxed"
              >
                Stop juggling 50 career portals, scattered spreadsheets, and generic resumes. Every step lives in one calm workspace.
              </motion.p>
            </div>

            <motion.div
              variants={staggerGridContainer}
              initial="hidden"
              whileInView="show"
              viewport={VIEWPORT_ONCE}
              className="grid grid-cols-1 md:grid-cols-6 gap-4"
            >
              {PRODUCT_SUITE.map((item) => (
                <SpotlightCard
                  key={item.name}
                  variants={staggerCardItem}
                  spotlightColor={
                    item.featured
                      ? 'rgba(104, 112, 255, 0.18)'
                      : item.index === '02'
                      ? 'rgba(244, 246, 255, 0.22)'
                      : 'rgba(104, 112, 255, 0.22)'
                  }
                  className={`rounded-[26px] ${
                    item.featured ? 'md:col-span-4' : 'md:col-span-2'
                  }`}
                >
                  <Link
                    to={item.to}
                    className={`group rounded-[26px] p-6 sm:p-8 h-full flex flex-col justify-between transition-colors duration-300 ${
                      item.featured
                        ? 'bg-[#F4F6FF] text-[#0B0B0F]'
                        : item.index === '02'
                        ? 'bg-[#6870FF] text-[#F4F6FF]'
                        : 'bg-[#12131A] border border-white/[0.08] hover:border-[#6870FF]/60 text-[#F4F6FF]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-6">
                        <span
                          className={`font-mono text-xs ${
                            item.featured
                              ? 'text-[#0B0B0F]/55'
                              : item.index === '02'
                              ? 'text-[#F4F6FF]/75'
                              : 'text-[#8A8F98]'
                          }`}
                        >
                          {item.index}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-3 py-1 rounded-full ${
                            item.featured
                              ? 'bg-[#0B0B0F] text-[#F4F6FF]'
                              : item.index === '02'
                              ? 'bg-[#0B0B0F]/20 text-[#F4F6FF]'
                              : 'bg-white/[0.06] text-[#F4F6FF]/85'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>

                      <h3 className="font-serif text-3xl sm:text-4xl leading-tight">
                        {item.name}
                      </h3>
                      <p
                        className={`mt-3 text-sm sm:text-[15px] leading-relaxed ${
                          item.featured
                            ? 'text-[#0B0B0F]/75 max-w-xl'
                            : item.index === '02'
                            ? 'text-[#F4F6FF]/85'
                            : 'text-[#8A8F98]'
                        }`}
                      >
                        {item.summary}
                      </p>
                    </div>

                    <div className="mt-8 pt-5 border-t border-current/10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {item.meta.map((tag) => (
                          <span
                            key={tag}
                            className={`text-xs font-medium ${
                              item.featured
                                ? 'text-[#0B0B0F]/70'
                                : item.index === '02'
                                ? 'text-[#F4F6FF]/80'
                                : 'text-[#8A8F98]'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        {item.cta}
                        <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                      </span>
                    </div>
                  </Link>
                </SpotlightCard>
              ))}
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            HOW IT WORKS — 3-Column Editorial Index with Drawing Hairlines
           ===================================================================== */}
        <section
          id="how-it-works"
          className="relative z-20 py-20 sm:py-24 px-5 sm:px-8 border-t border-white/[0.07]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="mb-12 sm:mb-16">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6870FF]">
                Simple Process
              </span>
              <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#F4F6FF]">
                <MaskedRevealInView>Three steps to better interviews.</MaskedRevealInView>
              </h2>
            </div>

            <motion.div
              variants={staggerGridContainer}
              initial="hidden"
              whileInView="show"
              viewport={VIEWPORT_ONCE}
              className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10"
            >
              {STEPS.map((step, idx) => (
                <motion.div
                  key={step.num}
                  variants={staggerCardItem}
                  whileHover={{ y: -4 }}
                  transition={TACTILE_SPRING}
                  className="group flex flex-col justify-between"
                >
                  <DrawingHairline delay={idx * 0.12} className="mb-6" />
                  <motion.span
                    initial={{ scale: 0.75, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ ...ELASTIC_SPRING, delay: 0.1 + idx * 0.12 }}
                    className="inline-block origin-left font-serif text-6xl text-[#6870FF] leading-none group-hover:translate-x-1.5 transition-transform duration-300"
                  >
                    {step.num}
                  </motion.span>
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-[#F4F6FF] tracking-tight">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#8A8F98] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            PRICING — 4-Tier Architectural Grid with Gliding layoutId Hover Ring
           ===================================================================== */}
        <section
          id="pricing"
          className="relative z-20 py-20 sm:py-28 px-5 sm:px-8 border-t border-white/[0.07]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6870FF]">
                  Pricing
                </span>
                <h2 className="mt-3 font-serif text-4xl sm:text-5xl md:text-6xl text-[#F4F6FF]">
                  <MaskedRevealInView>Invest in your career.</MaskedRevealInView>
                </h2>
              </div>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.55, delay: 0.12, ease: EDITORIAL_EASE }}
                className="text-sm sm:text-base text-[#8A8F98] max-w-sm"
              >
                Less than a cup of coffee. Start free and upgrade only when you want deeper AI leverage.
              </motion.p>
            </div>

            <motion.div
              variants={staggerGridContainer}
              initial="hidden"
              whileInView="show"
              viewport={VIEWPORT_ONCE}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              {PRICING_PLANS.map((plan) => {
                const isViolet = plan.variant === 'violet';
                const isLight = plan.variant === 'light';
                const isHovered = hoveredPlan === plan.name;

                return (
                  <motion.div
                    key={plan.name}
                    variants={staggerCardItem}
                    onMouseEnter={() => setHoveredPlan(plan.name)}
                    whileHover={{ y: -7 }}
                    transition={ELASTIC_SPRING}
                    className="relative rounded-[28px] p-[2px]"
                  >
                    {/* Smoothly Gliding Shared-Element Highlight Ring */}
                    {isHovered && (
                      <motion.div
                        layoutId="pricingActiveRing"
                        transition={TACTILE_SPRING}
                        className="pointer-events-none absolute inset-0 rounded-[28px] ring-2 ring-[#6870FF] shadow-[0_0_28px_rgba(104,112,255,0.28)]"
                      />
                    )}

                    <div
                      className={`relative rounded-[26px] p-6 sm:p-7 h-full flex flex-col justify-between ${
                        isViolet
                          ? 'bg-[#6870FF] text-[#F4F6FF]'
                          : isLight
                          ? 'bg-[#F4F6FF] text-[#0B0B0F]'
                          : 'bg-[#12131A] border border-white/[0.08] text-[#F4F6FF]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{plan.name}</span>
                          {plan.badge && (
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                isViolet
                                  ? 'bg-[#0B0B0F]/25 text-[#F4F6FF]'
                                  : 'bg-[#0B0B0F] text-[#F4F6FF]'
                              }`}
                            >
                              {plan.badge}
                            </span>
                          )}
                        </div>

                        <div className="mt-5 flex items-baseline gap-1">
                          <span className="font-serif text-5xl leading-none">
                            {plan.price}
                          </span>
                          <span
                            className={`text-xs ${
                              isLight
                                ? 'text-[#0B0B0F]/65'
                                : isViolet
                                ? 'text-[#F4F6FF]/80'
                                : 'text-[#8A8F98]'
                            }`}
                          >
                            {plan.period}
                          </span>
                        </div>
                        <p
                          className={`mt-2 text-xs ${
                            isLight
                              ? 'text-[#0B0B0F]/70'
                              : isViolet
                              ? 'text-[#F4F6FF]/80'
                              : 'text-[#8A8F98]'
                          }`}
                        >
                          {plan.desc}
                        </p>

                        <ul className="mt-6 space-y-2.5">
                          {plan.features.map((feat) => (
                            <li
                              key={feat}
                              className="flex items-start gap-2.5 text-xs sm:text-[13px]"
                            >
                              <Check
                                className={`w-4 h-4 shrink-0 mt-0.5 ${
                                  isLight
                                    ? 'text-[#6870FF]'
                                    : isViolet
                                    ? 'text-[#F4F6FF]'
                                    : 'text-[#6870FF]'
                                }`}
                              />
                              <span
                                className={
                                  isLight
                                    ? 'text-[#0B0B0F]/85'
                                    : isViolet
                                    ? 'text-[#F4F6FF]/95'
                                    : 'text-[#F4F6FF]/80'
                                }
                              >
                                {feat}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <motion.div
                        whileTap={{ scale: 0.96 }}
                        transition={SNAPPY_SPRING}
                        className="mt-8"
                      >
                        <Link
                          to="/register"
                          className={`btn-sheen block w-full py-3 rounded-xl text-center text-xs font-semibold transition-colors ${
                            isViolet
                              ? 'bg-[#0B0B0F] text-[#F4F6FF] hover:bg-[#16171F]'
                              : isLight
                              ? 'bg-[#0B0B0F] text-[#F4F6FF] hover:bg-[#6870FF]'
                              : 'bg-white/[0.06] text-[#F4F6FF] hover:bg-[#6870FF]'
                          }`}
                        >
                          {plan.cta}
                        </Link>
                      </motion.div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            TESTIMONIALS & SMOOTH ANIMATEPRESENCE FAQ ACCORDION
           ===================================================================== */}
        <section className="relative z-20 py-20 sm:py-24 px-5 sm:px-8 border-t border-white/[0.07]">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
              {/* Left: User Stories */}
              <div className="lg:col-span-7">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6870FF]">
                  User Stories
                </span>
                <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#F4F6FF] mb-10">
                  <MaskedRevealInView>Built as a system, not noise.</MaskedRevealInView>
                </h2>

                <motion.div
                  variants={staggerGridContainer}
                  initial="hidden"
                  whileInView="show"
                  viewport={VIEWPORT_ONCE}
                  className="space-y-4"
                >
                  {TESTIMONIALS.map((item) => (
                    <SpotlightCard
                      key={item.name}
                      variants={staggerCardItem}
                      spotlightColor="rgba(104, 112, 255, 0.14)"
                      className="rounded-2xl bg-[#12131A] border border-white/[0.08] hover:border-[#6870FF]/45 p-6 transition-colors"
                    >
                      <p className="text-sm sm:text-base text-[#F4F6FF]/90 leading-relaxed">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                      <div className="mt-4 flex items-center justify-between text-xs text-[#8A8F98]">
                        <span className="font-semibold text-[#F4F6FF]">{item.name}</span>
                        <span>{item.role}</span>
                      </div>
                    </SpotlightCard>
                  ))}
                </motion.div>
              </div>

              {/* Right: Smooth FAQ Accordion */}
              <div className="lg:col-span-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6870FF]">
                    Questions
                  </span>
                  <h3 className="mt-3 font-serif text-3xl sm:text-4xl text-[#F4F6FF] mb-8">
                    Quick FAQs
                  </h3>

                  <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                    {HOME_FAQ.map((item, idx) => {
                      const isOpen = openFaq === idx;
                      return (
                        <div key={item.q} className="py-5">
                          <button
                            type="button"
                            onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                            aria-expanded={isOpen}
                            className="w-full text-left flex items-center justify-between gap-4 group"
                          >
                            <span className="text-sm sm:text-[15px] font-medium text-[#F4F6FF] group-hover:text-[#6870FF] transition-colors">
                              {item.q}
                            </span>
                            <motion.span
                              animate={{ rotate: isOpen ? 45 : 0 }}
                              transition={SNAPPY_SPRING}
                              className={`shrink-0 ${isOpen ? 'text-[#6870FF]' : 'text-[#8A8F98]'}`}
                            >
                              <Plus className="w-4 h-4" />
                            </motion.span>
                          </button>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                                className="overflow-hidden"
                              >
                                <p className="pt-3 text-sm text-[#8A8F98] leading-relaxed pr-6">
                                  {item.a}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Human-in-the-loop Trust Note */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
                  className="mt-8 rounded-2xl bg-[#12131A] border border-white/[0.08] p-5 flex items-start gap-3"
                >
                  <Shield className="w-4 h-4 text-[#6870FF] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#8A8F98] leading-relaxed">
                    GoAxonAI provides AI-assisted discovery and application tools. Applications are submitted{' '}
                    <span className="text-[#F4F6FF] font-medium">only with your explicit action</span>.
                  </p>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            CLOSING CTA — Scroll-Linked Crescendo + Orbital Geometric Rings
           ===================================================================== */}
        <section
          ref={ctaRef}
          className="relative z-20 py-24 sm:py-32 px-5 sm:px-8 border-t border-white/[0.07] overflow-hidden"
        >
          {/* Minimalist Rotating Orbital Rings (Pure Palette Hairlines) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25"
          >
            <svg
              viewBox="0 0 600 600"
              className="w-[460px] sm:w-[620px] h-[460px] sm:h-[620px] animate-spin-slow"
            >
              <circle
                cx="300"
                cy="300"
                r="260"
                fill="none"
                stroke="#6870FF"
                strokeWidth="1"
                strokeDasharray="6 14"
              />
              <circle
                cx="300"
                cy="300"
                r="195"
                fill="none"
                stroke="#F4F6FF"
                strokeWidth="0.75"
                strokeDasharray="2 12"
                opacity="0.5"
              />
            </svg>
          </div>

          <motion.div
            style={{ scale: ctaScale, opacity: ctaOpacity }}
            className="relative max-w-4xl mx-auto text-center"
          >
            <h2 className="font-serif text-5xl sm:text-6xl md:text-7xl text-[#F4F6FF] leading-[1.04]">
              <MaskedRevealInView>Find. Match. Apply.</MaskedRevealInView>
              <MaskedRevealInView delay={0.1}>
                <span className="italic text-[#6870FF]">Without the guesswork.</span>
              </MaskedRevealInView>
            </h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.55, delay: 0.16, ease: EDITORIAL_EASE }}
              className="mt-5 text-sm sm:text-base text-[#8A8F98] max-w-lg mx-auto"
            >
              Start exploring jobs aggregated from 50+ sources with AI fit scoring — free to begin, no credit card required.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.55, delay: 0.24, ease: EDITORIAL_EASE }}
              className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <MagneticButton strength={10} className="w-full sm:w-auto">
                <Link
                  to="/register"
                  className="btn-sheen w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-[#F4F6FF] text-[#0B0B0F] text-sm font-semibold hover:bg-[#6870FF] hover:text-[#F4F6FF] transition-colors"
                >
                  Get Started — It&apos;s Free
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </MagneticButton>
              <MagneticButton strength={8} className="w-full sm:w-auto">
                <Link
                  to="/axon-apply"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl border border-white/[0.14] bg-[#0B0B0F]/60 text-[#F4F6FF] text-sm font-medium hover:border-[#6870FF] transition-colors"
                >
                  Explore AxonApply™
                </Link>
              </MagneticButton>
            </motion.div>
          </motion.div>
        </section>

        {/* =====================================================================
            MINIMAL EDITORIAL FOOTER
           ===================================================================== */}
        <footer className="relative z-20 border-t border-white/[0.07] py-14 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-12">
              <div className="col-span-2 md:col-span-1">
                <Link to="/" className="inline-flex items-center gap-2.5">
                  <img src="/logo.png" alt="GoAxonAI" className="w-7 h-7 rounded-md object-cover border border-white/10" />
                  <span className="text-base font-semibold text-[#F4F6FF]">
                    GoAxon<span className="text-[#6870FF]">AI</span>
                  </span>
                </Link>
                <p className="mt-3 text-xs text-[#8A8F98] leading-relaxed max-w-xs">
                  AI-powered job search platform aggregating 50+ sources with match scoring and ATS-ready resumes.
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FF] mb-4">
                  Products
                </h4>
                <ul className="space-y-2.5 text-xs text-[#8A8F98]">
                  <li>
                    <Link to="/ai-match" className="hover:text-[#F4F6FF] transition-colors">
                      AxonMatch™
                    </Link>
                  </li>
                  <li>
                    <Link to="/resume-builder" className="hover:text-[#F4F6FF] transition-colors">
                      AxonResume™
                    </Link>
                  </li>
                  <li>
                    <Link to="/axon-apply" className="hover:text-[#F4F6FF] transition-colors">
                      AxonApply™
                    </Link>
                  </li>
                  <li>
                    <Link to="/dashboard" className="hover:text-[#F4F6FF] transition-colors">
                      Job Dashboard
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FF] mb-4">
                  Resources
                </h4>
                <ul className="space-y-2.5 text-xs text-[#8A8F98]">
                  <li>
                    <a href="#how-it-works" className="hover:text-[#F4F6FF] transition-colors">
                      How It Works
                    </a>
                  </li>
                  <li>
                    <a href="#pricing" className="hover:text-[#F4F6FF] transition-colors">
                      Pricing
                    </a>
                  </li>
                  <li>
                    <Link to="/axonapply/install" className="hover:text-[#F4F6FF] transition-colors">
                      Extension Setup
                    </Link>
                  </li>
                  <li>
                    <Link to="/developers" className="hover:text-[#F4F6FF] transition-colors">
                      Developer Docs
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FF] mb-4">
                  Company
                </h4>
                <ul className="space-y-2.5 text-xs text-[#8A8F98]">
                  <li>
                    <Link to="/disclaimer" className="hover:text-[#F4F6FF] transition-colors">
                      Disclaimer & Contact
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy-policy" className="hover:text-[#F4F6FF] transition-colors">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/terms" className="hover:text-[#F4F6FF] transition-colors">
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-[#F4F6FF] transition-colors">
                      Login
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8A8F98]">
              <div>
                © {new Date().getFullYear()} GoAxonAI. All rights reserved.
                <span className="ml-2 text-[#8A8F98]/60">
                  Developed by Bollapally Manish Kumar
                </span>
              </div>
              <div className="flex items-center gap-6">
                <Link to="/privacy-policy" className="hover:text-[#F4F6FF] transition-colors">
                  Privacy
                </Link>
                <Link to="/terms" className="hover:text-[#F4F6FF] transition-colors">
                  Terms
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default Home;
