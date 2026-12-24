import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  Menu,
  X,
  LogIn,
  ShieldAlert,
  Briefcase,
  LayoutDashboard,
  UserPlus,
} from "lucide-react";
import NotificationBell from "../notifications/NotificationBell";
import logoVertical from "../../assets/logo/combinationVertical.png";
import UserNavMenu from "./UserNavMenu";

export default function PublicNavbar() {
  const { user, isAdmin, isEmployer, isJobSeeker } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  // Primary portal link for quick one-click desktop badge
  const primaryPortal = (() => {
    if (isAdmin) return { label: "Admin Portal", path: "/admin/dashboard", icon: ShieldAlert, className: "portal-pill-admin" };
    if (isEmployer) return { label: "Employer Portal", path: "/employer/dashboard", icon: Briefcase, className: "portal-pill-employer" };
    if (isJobSeeker) return { label: "Job Seeker Portal", path: "/job-seeker/dashboard", icon: LayoutDashboard, className: "portal-pill-jobseeker" };
    return null;
  })();

  return (
    <nav className="public-navbar">
      <div className="navbar-container">
        {/* Brand with Combination Vertical Logo */}
        <Link to="/" className="brand-logo flux-brand-logo" onClick={() => setMobileMenuOpen(false)}>
          <img src={logoVertical} alt="Nectar Hub" className="navbar-logo-img" />
        </Link>

        {/* /events, /blogs and /tools still exist but stay out of the menu until they have real content */}
        <ul className={`nav-links ${mobileMenuOpen ? "open" : ""}`}>
          <li>
            <Link
              to="/"
              className={`nav-link ${isActive("/") && location.pathname === "/" ? "active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Home
            </Link>
          </li>
          <li>
            <Link
              to="/about"
              className={`nav-link ${isActive("/about") ? "active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              About Us
            </Link>
          </li>
          <li>
            <Link
              to="/jobs"
              className={`nav-link ${isActive("/jobs") ? "active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Jobs
            </Link>
          </li>
          <li>
            <Link
              to="/contact"
              className={`nav-link ${isActive("/contact") ? "active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Contact
            </Link>
          </li>
        </ul>

        {/* Actions & User Nav */}
        <div className="nav-actions">
          {user ? (
            <div className="nav-user-actions-cluster">
              {/* Quick desktop portal shortcut button */}
              {primaryPortal && (
                <Link
                  to={primaryPortal.path}
                  className={`quick-portal-btn ${primaryPortal.className}`}
                  title={`Open ${primaryPortal.label}`}
                >
                  <primaryPortal.icon size={14} />
                  <span>{primaryPortal.label}</span>
                </Link>
              )}

              {/* Notification Bell */}
              <NotificationBell />

              {/* User Avatar Menu Dropdown with Profile, Portals, Applications, Saved Jobs, Logout */}
              <UserNavMenu />
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
              <Link to="/login" className="flux-nav-login">
                <LogIn size={15} />
                <span>Log In</span>
              </Link>
              <Link to="/register" className="flux-nav-waitlist-btn">
                <UserPlus size={15} />
                <span>Sign Up</span>
              </Link>
            </div>
          )}

          <button
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </nav>
  );
}
