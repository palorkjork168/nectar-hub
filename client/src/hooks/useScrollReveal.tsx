import { useEffect, useRef } from "react";

interface ScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
}

/**
 * Custom hook to trigger entrance animations when elements enter the viewport.
 * Supports bidirectional triggers (scroll down and scroll top) with
 * automatic prefers-reduced-motion fallback.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  options: ScrollRevealOptions = {}
) {
  const { threshold = 0.12, rootMargin = "0px 0px -40px 0px", triggerOnce = false } = options;
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // Respect user's accessibility preference
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.classList.add("reveal-visible");
      return;
    }

    if (!("IntersectionObserver" in window)) {
      element.classList.add("reveal-visible");
      return;
    }

    // Check if initially in viewport
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      element.classList.add("reveal-visible");
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-visible");
            if (triggerOnce) {
              observer.unobserve(entry.target);
            }
          } else if (!triggerOnce) {
            entry.target.classList.remove("reveal-visible");
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, triggerOnce]);

  return ref;
}

/**
 * Automatically observe all elements with .reveal-on-scroll inside a container.
 * Supports bidirectional entrance animations (scroll down & scroll top).
 */
export function useScrollRevealGroup<T extends HTMLElement = HTMLDivElement>(
  options: ScrollRevealOptions = {}
) {
  const containerRef = useRef<T | null>(null);
  const { threshold = 0.1, rootMargin = "0px 0px -30px 0px", triggerOnce = false } = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isReduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const elements = container.querySelectorAll<HTMLElement>(".reveal-on-scroll");

    if (isReduced || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("reveal-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-visible");
            if (triggerOnce) {
              observer.unobserve(entry.target);
            }
          } else if (!triggerOnce) {
            entry.target.classList.remove("reveal-visible");
          }
        });
      },
      { threshold, rootMargin }
    );

    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        el.classList.add("reveal-visible");
      }
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, triggerOnce]);

  return containerRef;
}

/**
 * Split text into individual rising word spans with 38ms staggered delays.
 */
export function splitWords(text: string, baseDelay = 0): React.ReactNode[] {
  const words = text.split(" ");
  return words.map((word, i) => (
    <span
      key={i}
      className="rev-word"
      style={{ transitionDelay: `${baseDelay + i * 38}ms` }}
    >
      {word}
      {i < words.length - 1 ? "\u00A0" : ""}
    </span>
  ));
}

/**
 * Global website motion scrolling orchestrator:
 * Observes all [data-rev] and .rev-word elements with an IntersectionObserver,
 * enabling bidirectional smooth animations (both scroll down and scroll top).
 */
export function useWebsiteMotion() {
  useEffect(() => {
    const revealSelector = "[data-rev], .rev-word-container, .rev-word";
    const isReduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const elements = new Set<HTMLElement>();
    let observer: IntersectionObserver | undefined;

    const observeElement = (element: HTMLElement) => {
      if (elements.has(element)) return;
      elements.add(element);

      if (isReduced || !("IntersectionObserver" in window)) {
        element.classList.add("is-revealed");
      } else {
        // Immediate check: if already in initial viewport, reveal smoothly
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) {
          element.classList.add("is-revealed");
        }
        observer?.observe(element);
      }
    };

    const observeTree = (node: ParentNode) => {
      if (node instanceof HTMLElement && node.matches(revealSelector)) {
        observeElement(node);
      }
      node.querySelectorAll<HTMLElement>(revealSelector).forEach(observeElement);
    };

    if (!isReduced && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const target = entry.target as HTMLElement;
            if (entry.isIntersecting) {
              target.classList.add("is-revealed");
            } else {
              // Reset when exiting viewport so it re-triggers smoothly on scroll back (scroll down or scroll top)
              target.classList.remove("is-revealed");
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
      );
    }

    observeTree(document);

    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) =>
        record.addedNodes.forEach((node) => {
          if (node instanceof Element || node instanceof DocumentFragment) {
            observeTree(node);
          }
        })
      );
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          const root = document.documentElement;
          root.style.setProperty("--site-scroll-y", `${scrollY}px`);
          root.style.setProperty("--hero-drift", `${Math.min(100, scrollY * 0.25)}px`);
          ticking = false;
        });
        ticking = true;
      }
    };

    if (!isReduced) {
      window.addEventListener("scroll", handleScroll, { passive: true });
      handleScroll();
    }

    return () => {
      observer?.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);
}
