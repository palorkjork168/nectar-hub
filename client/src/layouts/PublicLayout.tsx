import { Outlet } from "react-router-dom";
import PublicNavbar from "../components/public/PublicNavbar";
import PublicFooter from "../components/public/PublicFooter";
import PageTransition from "../components/common/PageTransition";
import { useWebsiteMotion } from "../hooks/useScrollReveal";
import { useLenisSmoothScroll } from "../hooks/useLenisSmoothScroll";

export default function PublicLayout() {
  useLenisSmoothScroll();
  useWebsiteMotion();
  return (
    <div className="public-layout">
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
