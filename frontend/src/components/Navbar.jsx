/**
 * Navbar Component - Crisp editorial top navigation with scroll-progress hairline
 * Palette: Deep Black (#0B0B0F) | Violet Blue (#6870FF) | Soft White (#F4F6FF) | Cool Gray (#8A8F98)
 */

import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import useAuthStore from '../hooks/useAuthStore';
import { SNAPPY_SPRING, EDITORIAL_EASE } from './LandingMotion';

function Navbar() {
  const { user, token } = useAuthStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isLoggedIn = Boolean(token && user);
  const isHome = location.pathname === '/';

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { label: 'Top Jobs', to: '/dashboard', isHash: false },
    { label: 'Resume', to: '/resume-builder', isHash: false },
    { label: 'AI Match', to: '/ai-match', isHash: false },
    { label: 'Pricing', to: isHome ? '#pricing' : '/#pricing', isHash: isHome },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0B0B0F]/90 backdrop-blur-md border-b border-white/[0.06] py-3.5'
          : 'bg-transparent py-5 sm:py-6'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Left: Minimalist Mark / Domain Handle */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            transition={SNAPPY_SPRING}
            className="w-8 h-8 rounded-lg border border-white/15 overflow-hidden group-hover:border-[#6870FF]/70 transition-colors"
          >
            <img
              src="/logo.png"
              alt="GoAxonAI"
              className="w-full h-full object-cover"
            />
          </motion.div>
          <div className="flex items-center gap-2 text-sm tracking-tight">
            <span className="text-[#8A8F98] font-light">/</span>
            <span className="text-[#F4F6FF] font-medium group-hover:text-[#6870FF] transition-colors">
              goaxonai.in
            </span>
          </div>
        </Link>

        {/* Center: Dot-separated editorial links */}
        <nav className="hidden md:flex items-center gap-3 text-[13px] font-medium text-[#8A8F98]">
          {navItems.map((item, idx) => (
            <div key={item.label} className="flex items-center gap-3">
              {item.isHash ? (
                <a
                  href={item.to}
                  className="hover:text-[#F4F6FF] transition-colors duration-200"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  to={item.to}
                  className="hover:text-[#F4F6FF] transition-colors duration-200"
                >
                  {item.label}
                </Link>
              )}
              {idx < navItems.length - 1 && (
                <span className="w-1 h-1 rounded-full bg-[#8A8F98]/40" aria-hidden="true" />
              )}
            </div>
          ))}
        </nav>

        {/* Right: Login + Circular Action + Solid CTA */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          {isLoggedIn ? (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={SNAPPY_SPRING}>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6870FF] text-[#F4F6FF] text-xs font-semibold tracking-tight hover:bg-[#5258E8] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Open Dashboard
              </Link>
            </motion.div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-[13px] font-medium text-[#F4F6FF]/85 hover:text-[#F4F6FF] transition-colors"
              >
                Login
              </Link>
              <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }} transition={SNAPPY_SPRING}>
                <Link
                  to="/axon-apply"
                  title="Explore AxonApply™"
                  aria-label="Explore AxonApply"
                  className="w-9 h-9 rounded-full bg-[#16171F] border border-white/10 flex items-center justify-center text-[#F4F6FF] hover:border-[#6870FF]/60 hover:text-[#6870FF] transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={SNAPPY_SPRING}>
                <Link
                  to="/register"
                  className="inline-block px-5 py-2.5 rounded-xl bg-[#F4F6FF] text-[#0B0B0F] text-xs font-semibold tracking-tight hover:bg-[#6870FF] hover:text-[#F4F6FF] transition-colors duration-200"
                >
                  Get Started — It&apos;s Free
                </Link>
              </motion.div>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={SNAPPY_SPRING}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="sm:hidden p-2 rounded-xl border border-white/10 bg-[#16171F] text-[#F4F6FF]"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </motion.button>
      </div>

      {/* Subtle 2px scroll-progress hairline on landing page */}
      {isHome && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#6870FF] pointer-events-none"
        />
      )}

      {/* Animated Mobile Dropdown */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="sm:hidden mt-3 mx-5 rounded-2xl bg-[#12131A] border border-white/10 p-4 shadow-2xl shadow-black/60"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) =>
                item.isHash ? (
                  <a
                    key={item.label}
                    href={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.04] transition-colors"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.04] transition-colors"
                  >
                    {item.label}
                  </Link>
                )
              )}
              <Link
                to="/axon-apply"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-medium text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.04] transition-colors flex items-center justify-between"
              >
                <span>AxonApply™</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#6870FF]/15 text-[#868DFF]">
                  Soon
                </span>
              </Link>

              <div className="h-px bg-white/[0.08] my-2" />

              {isLoggedIn ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-3 rounded-xl bg-[#6870FF] text-[#F4F6FF] text-center text-sm font-semibold"
                >
                  Open Dashboard
                </Link>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 rounded-xl border border-white/10 text-[#F4F6FF] text-center text-sm font-medium"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 rounded-xl bg-[#F4F6FF] text-[#0B0B0F] text-center text-sm font-semibold"
                  >
                    Get Started — It&apos;s Free
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
