import { Outlet } from "react-router-dom";
import { useEffect, useRef } from "react";
import PublicNavbar from "../components/public/PublicNavbar";
import PublicFooter from "../components/public/PublicFooter";
import PageTransition from "../components/common/PageTransition";
import { useWebsiteMotion } from "../hooks/useScrollReveal";
import { useLenisSmoothScroll } from "../hooks/useLenisSmoothScroll";

export default function PublicLayout() {
  const layoutRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layout = layoutRef.current;
    const navbar = layout?.querySelector(".public-navbar");
    if (!layout || !navbar) return;
    const updateHeight = () => {
      layout.style.setProperty("--public-navbar-height", `${navbar.getBoundingClientRect().height}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(navbar);
    return () => observer.disconnect();
  }, []);
  useLenisSmoothScroll();
  useWebsiteMotion();
  return (
    <div ref={layoutRef} className="public-layout">
      <PublicNavbar />
      <main className="public-main">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <PublicFooter />
    </div>
  );
}
