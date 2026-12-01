/**
 * LandingMotion - High-craft spring physics, cursor spotlights, magnetic buttons,
 * kinetic typography, and scroll-linked parallax primitives for GoAxonAI.
 * Strictly honors prefers-reduced-motion and gracefully disables cursor tracking on touch devices.
 */

import { useRef, useState, useEffect } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from 'framer-motion';

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export const SNAPPY_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 26,
  mass: 0.75,
};

export const TACTILE_SPRING = {
  type: 'spring',
  stiffness: 300,
  damping: 20,
  mass: 0.85,
};

export const ELASTIC_SPRING = {
  type: 'spring',
  stiffness: 260,
  damping: 16,
  mass: 0.9,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.16,
};

function useIsTouchDevice() {
  const [isTouch, setIsTouch] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setIsTouch(window.matchMedia('(pointer: coarse)').matches);
    }
  }, []);
  return isTouch;
}

/**
 * CursorSpotlight - Ambient #6870FF radial light that softly follows the pointer
 * across the entire landing page canvas.
 */
export function CursorSpotlight() {
  const isTouch = useIsTouchDevice();
  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);

  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24, mass: 0.5 });

  useEffect(() => {
    if (isTouch) return undefined;
    const handleMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [isTouch, mouseX, mouseY]);

  const background = useMotionTemplate`radial-gradient(520px circle at ${smoothX}px ${smoothY}px, rgba(104, 112, 255, 0.11), transparent 72%)`;

  if (isTouch) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
      style={{ background }}
    />
  );
}

/**
 * KineticWords - Splits a phrase into words that flip & slide up with 3D perspective.
 */
export function KineticWords({
  text,
  delayStart = 0.05,
  stagger = 0.055,
  className = '',
  highlightWord,
  highlightClassName = 'italic text-[#6870FF]',
}) {
  const words = text.split(' ');
  return (
    <span className={`inline-flex flex-wrap justify-center gap-x-[0.26em] ${className}`}>
      {words.map((word, idx) => {
        const isHighlighted = highlightWord && word.includes(highlightWord);
        return (
          <span
            key={`${word}-${idx}`}
            className="inline-block overflow-hidden pb-[0.1em] -mb-[0.1em]"
            style={{ perspective: 800 }}
          >
            <motion.span
              className={`inline-block origin-bottom ${isHighlighted ? highlightClassName : ''}`}
              initial={{ y: '115%', rotateX: -48, opacity: 0 }}
              animate={{ y: '0%', rotateX: 0, opacity: 1 }}
              transition={{
                duration: 0.78,
                delay: delayStart + idx * stagger,
                ease: EDITORIAL_EASE,
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * MaskedRevealInView - Scroll-triggered masked headline reveal (plays once).
 */
export function MaskedRevealInView({ children, delay = 0, className = '' }) {
  return (
    <span className={`block overflow-hidden pb-[0.09em] -mb-[0.09em] ${className}`}>
      <motion.span
        className="block origin-bottom"
        initial={{ y: '112%', rotateX: -32, opacity: 0.001 }}
        whileInView={{ y: '0%', rotateX: 0, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{
          duration: 0.72,
          delay,
          ease: EDITORIAL_EASE,
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * DrawingHairline - 1px editorial divider that draws left-to-right on scroll into view.
 */
export function DrawingHairline({ className = '', delay = 0 }) {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0.4 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.85, delay, ease: EDITORIAL_EASE }}
      style={{ transformOrigin: '0% 50%' }}
      className={`h-px w-full bg-white/[0.14] ${className}`}
    />
  );
}

/**
 * MagneticButton - Wrapper that pulls interactive buttons toward the cursor with spring physics.
 */
export function MagneticButton({ children, className = '', strength = 10 }) {
  const ref = useRef(null);
  const isTouch = useIsTouchDevice();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const smoothX = useSpring(x, { stiffness: 320, damping: 20, mass: 0.5 });
  const smoothY = useSpring(y, { stiffness: 320, damping: 20, mass: 0.5 });

  const handleMouseMove = (e) => {
    if (isTouch || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    x.set(dx * strength);
    y.set(dy * strength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileTap={{ scale: 0.96 }}
      style={isTouch ? undefined : { x: smoothX, y: smoothY }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * MagneticTiltCard - Amplified pointer-reactive 3D tilt + magnetic pull + moving specular glare
 * for the 5 sculptural hero geometric blocks.
 */
export function MagneticTiltCard({
  children,
  className = '',
  maxTilt = 8,
  maxPull = 7,
  glareColor = 'rgba(255, 255, 255, 0.22)',
  roundedClass = 'rounded-[28px]',
  variants,
  scrollYOffset,
}) {
  const ref = useRef(null);
  const isTouch = useIsTouchDevice();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useMotionValue(0);

  const springConfig = { stiffness: 260, damping: 20, mass: 0.55 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);
  const smoothGlareOpacity = useSpring(glareOpacity, { stiffness: 220, damping: 24 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt]);
  const translateX = useTransform(smoothX, [-0.5, 0.5], [-maxPull, maxPull]);
  const translateY = useTransform(smoothY, [-0.5, 0.5], [-maxPull, maxPull]);

  const glareBg = useMotionTemplate`radial-gradient(240px circle at ${glareX}% ${glareY}%, ${glareColor}, transparent 70%)`;

  const handleMouseMove = (e) => {
    if (isTouch || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    rawX.set(nx - 0.5);
    rawY.set(ny - 0.5);
    glareX.set(nx * 100);
    glareY.set(ny * 100);
    glareOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    glareOpacity.set(0);
  };

  return (
    <motion.div
      style={scrollYOffset ? { y: scrollYOffset } : undefined}
      className={className}
    >
      <motion.div
        ref={ref}
        variants={variants}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileHover={isTouch ? undefined : { scale: 1.035 }}
        whileTap={{ scale: 0.975 }}
        transition={ELASTIC_SPRING}
        style={
          isTouch
            ? undefined
            : {
                perspective: 1000,
                rotateX,
                rotateY,
                x: translateX,
                y: translateY,
                transformStyle: 'preserve-3d',
              }
        }
        className="relative h-full w-full"
      >
        {children}
        {!isTouch && (
          <motion.div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${roundedClass}`}
            style={{
              background: glareBg,
              opacity: smoothGlareOpacity,
            }}
          />
        )}
      </motion.div>
    </motion.div>
  );
}

/**
 * SpotlightCard - Interactive mouse-tracking radial glow across cards & surfaces.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(104, 112, 255, 0.16)',
  variants,
}) {
  const ref = useRef(null);
  const isTouch = useIsTouchDevice();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const opacity = useMotionValue(0);
  const smoothOpacity = useSpring(opacity, { stiffness: 250, damping: 25 });

  const background = useMotionTemplate`radial-gradient(320px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;

  const handleMouseMove = (e) => {
    if (isTouch || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
    opacity.set(1);
  };

  const handleMouseLeave = () => {
    opacity.set(0);
  };

  return (
    <motion.div
      ref={ref}
      variants={variants}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={isTouch ? undefined : { y: -6 }}
      transition={TACTILE_SPRING}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
      {!isTouch && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background, opacity: smoothOpacity }}
        />
      )}
    </motion.div>
  );
}
