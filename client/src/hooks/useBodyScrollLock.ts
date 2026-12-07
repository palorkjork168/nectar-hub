import { useEffect } from "react";

let lockCount = 0;
let originalOverflow = "";
let originalPaddingRight = "";

/**
 * useBodyScrollLock — locks body scroll while a modal/dialog is open.
 * Uses reference counting so nested modals/drawers don't prematurely unlock scroll.
 */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;

    if (lockCount === 0) {
      originalOverflow = document.body.style.overflow;
      originalPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
      if (typeof window !== "undefined" && window.__nectar_lenis) {
        window.__nectar_lenis.stop();
      }
    }
    lockCount++;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = originalOverflow;
        document.body.style.paddingRight = originalPaddingRight;
        if (typeof window !== "undefined" && window.__nectar_lenis) {
          window.__nectar_lenis.start();
        }
      }
    };
  }, [locked]);
}
