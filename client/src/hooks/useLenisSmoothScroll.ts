import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";

declare global {
  interface Window {
    __nectar_lenis?: Lenis;
  }
}

/**
 * Custom hook to initialize and orchestrate Lenis smooth scrolling.
 * Provides momentum-based silky smooth scrolling, synchronizes with
 * kinetic animations, and cleanly handles route changes and modal scroll locking.
 */
export function useLenisSmoothScroll() {
  const { pathname } = useLocation();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      return;
    }

    // Initialize Lenis with refined momentum and exponential curve
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      touchMultiplier: 1.5,
      wheelMultiplier: 1,
      autoRaf: false, // Managed manually via RAF loop for seamless synchronization
    });

    lenisRef.current = lenis;
    window.__nectar_lenis = lenis;

    // Synchronize CSS custom property with Lenis scroll
    const unsubscribe = lenis.on("scroll", ({ scroll }: { scroll: number }) => {
      document.documentElement.style.setProperty("--site-scroll-y", `${scroll}px`);
      document.documentElement.style.setProperty(
        "--hero-drift",
        `${Math.min(100, scroll * 0.25)}px`
      );
    });

    // Dedicated high-performance RAF loop
    let rafId: number;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
      lenis.destroy();
      lenisRef.current = null;
      if (window.__nectar_lenis === lenis) {
        delete window.__nectar_lenis;
      }
    };
  }, []);

  // On route change, immediately reset Lenis scroll position to top
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }
  }, [pathname]);

  return lenisRef;
}

