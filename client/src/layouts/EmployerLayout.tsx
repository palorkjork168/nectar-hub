import { useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { Menu, PlusCircle, AlertCircle } from "lucide-react";
import NotificationBell from "../components/notifications/NotificationBell";
import PageTransition from "../components/common/PageTransition";
import ManagementSidebar from "../components/layout/ManagementSidebar";
import CompanyVerificationScreen from "../components/employer/CompanyVerificationScreen";
import { EmployerCompanyProvider, useEmployerCompany } from "../contexts/EmployerCompanyContext";
import { useWebsiteMotion } from "../hooks/useScrollReveal";

function EmployerLayoutContent() {
  useWebsiteMotion();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { company, isApproved, isLoading } = useEmployerCompany();
  const location = useLocation();

  // Guard recruitment pages if company is not approved
  const isRecruitmentRoute = [
    "/employer/jobs",
    "/employer/applicants",
    "/employer/interviews",
    "/employer/messages",
    "/employer/analytics",
  ].some((r) => location.pathname.startsWith(r));

  const shouldBlockRecruitment = !isLoading && !isApproved && isRecruitmentRoute;

  return (
    <div className="dashboard-layout">
      {/* 100% Static & Persistent Sidebar */}
      <ManagementSidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        portalRole="employer"
      />

      {/* Main Content Viewport */}
      <div className="dashboard-main">
        {/* Sticky Topbar Header */}
        <header className="dashboard-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle Sidebar Navigation"
              style={{ padding: "0.4rem" }}
            >
              <Menu size={22} />
            </button>
            <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text-secondary)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span className="topbar-crumb-parent">Company Portal</span>
              <span className="topbar-crumb-parent" style={{ color: "var(--color-text-muted)" }}>/</span>
              <span style={{ color: "var(--color-primary-text)", fontWeight: 700 }}>
                {location.pathname.includes("/jobs")
                  ? "Jobs"
                  : location.pathname.includes("/applicants")
                  ? "Applicants"
                  : location.pathname.includes("/interviews")
                  ? "Interviews"
                  : location.pathname.includes("/messages")
                  ? "Messages"
                  : location.pathname.includes("/analytics")
                  ? "Analytics"
                  : location.pathname.includes("/company")
                  ? "Company Profile"
                  : location.pathname.includes("/settings")
                  ? "Account Settings"
                  : "Dashboard"}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {isApproved ? (
              <Link
                to="/employer/jobs/new"
                className="btn btn-primary"
                style={{
                  padding: "0.5rem 1rem",
                  fontSize: "0.8125rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.375rem",
                  fontWeight: 700,
                  backgroundColor: "var(--color-primary, #ffe17c)",
                  color: "#111827",
                }}
              >
                <PlusCircle size={15} />
                <span>Post a Job</span>
              </Link>
            ) : (
              <Link
                to="/employer/company"
                className="btn btn-secondary"
                style={{
                  padding: "0.45rem 0.875rem",
                  fontSize: "0.75rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.375rem",
                  fontWeight: 600,
                  borderColor: "rgba(245, 158, 11, 0.4)",
                  color: "#d97706",
                }}
              >
                <AlertCircle size={14} />
                <span>Verification {company?.status || "Needed"}</span>
              </Link>
            )}
            <NotificationBell />
          </div>
        </header>

        {/* Content Area */}
        <main style={{ flex: 1, padding: "0" }}>
          <PageTransition>
            {shouldBlockRecruitment ? (
              <CompanyVerificationScreen company={company} />
            ) : (
              <Outlet />
            )}
          </PageTransition>
        </main>
      </div>
    </div>
  );
}

export default function EmployerLayout() {
  return (
    <EmployerCompanyProvider>
      <EmployerLayoutContent />
    </EmployerCompanyProvider>
  );
}
