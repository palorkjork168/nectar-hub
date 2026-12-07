import { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
  /** Target integer number to count up to */
  target: number;
  /** Suffix appended after number (e.g. '+', '%') */
  suffix?: string;
  /** Optional prefix prepended before number (e.g. '$') */
  prefix?: string;
  /** Animation duration in milliseconds */
  duration?: number;
  /** Delay before animation starts after entering viewport */
  delay?: number;
  /** Number of decimal places (default: 0) */
  decimals?: number;
  /** Custom formatter function */
  formatNumber?: (val: number) => string;
  /** Additional CSS class names */
  className?: string;
}

/**
 * Creative AnimatedCounter — counts up smoothly from 0 to target number
 * when scrolled into view. Reversible & bidirectional: triggers cleanly
 * on both scroll down and scroll up.
 */
export default function AnimatedCounter({
  target,
  suffix = "",
  prefix = "",
  duration = 1800,
  delay = 0,
  decimals = 0,
  formatNumber,
  className = "",
}: AnimatedCounterProps) {
  const [currentValue, setCurrentValue] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    // Respect reduced motion accessibility
    const isReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (isReduced) {
      setCurrentValue(target);
      return;
    }

    let animationFrameId: number;
    let timeoutId: ReturnType<typeof setTimeout>;

    const startCountAnimation = () => {
      let startTime: number | null = null;
      setIsAnimating(true);

      const step = (timestamp: number) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);

        // Exponential ease-out for energetic launch & velvety smooth deceleration
        const easeOut = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const value = easeOut * target;

        setCurrentValue(value);

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(step);
        } else {
          setCurrentValue(target);
          setIsAnimating(false);
        }
      };

      animationFrameId = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Reset to 0 and trigger fresh count up
            setCurrentValue(0);
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
              startCountAnimation();
            }, delay);
          } else {
            // Scrolled out of view (scroll up or scroll down): reset to 0 so it replays upon re-entry
            cancelAnimationFrame(animationFrameId);
            clearTimeout(timeoutId);
            setCurrentValue(0);
            setIsAnimating(false);
          }
        });
      },
      {
        threshold: 0.2,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animationFrameId);
      clearTimeout(timeoutId);
    };
  }, [target, duration, delay]);

  const defaultFormat = (val: number) => {
    if (decimals > 0) {
      return val.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    }
    return Math.floor(val).toLocaleString("en-US");
  };

  const formatted = formatNumber ? formatNumber(currentValue) : defaultFormat(currentValue);

  return (
    <span
      ref={containerRef}
      className={`animated-counter-display ${className} ${isAnimating ? "animating" : ""}`}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {prefix && <span className="counter-prefix">{prefix}</span>}
      <span className="counter-digits">{formatted}</span>
      {suffix && <span className="counter-suffix">{suffix}</span>}
    </span>
  );
}

