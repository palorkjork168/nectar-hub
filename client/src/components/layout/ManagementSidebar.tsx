import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useEmployerCompany } from "../../contexts/EmployerCompanyContext";
import {
  Briefcase,
  Building2,
  Users,
  LogOut,
  X,
  LayoutDashboard,
  Calendar,
  BarChart3,
  MessageSquare,
  Settings,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { NectarIcon } from "../brand/NectarLogo";

interface ManagementSidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  portalRole?: "admin" | "employer";
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>;
  badge?: string;
  badgeType?: "warning" | "neutral" | "success";
  requireApproved?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export default function ManagementSidebar({
  sidebarOpen,
  setSidebarOpen,
}: ManagementSidebarProps) {
  const { user, logout } = useAuth();
  const { company, isApproved } = useEmployerCompany();
  const location = useLocation();

  const navGroups: NavGroup[] = [
    {
      title: "OVERVIEW",
      items: [
        { label: "Dashboard", path: "/employer/dashboard", icon: LayoutDashboard },
        { label: "Analytics", path: "/employer/analytics", icon: BarChart3, requireApproved: true },
      ],
    },
    {
      title: "RECRUITMENT",
      items: [
        { label: "Jobs", path: "/employer/jobs", icon: Briefcase, requireApproved: true },
        { label: "Applicants", path: "/employer/applicants", icon: Users, requireApproved: true },
        { label: "Interviews", path: "/employer/interviews", icon: Calendar, requireApproved: true },
        { label: "Messages", path: "/employer/messages", icon: MessageSquare, requireApproved: true },
      ],
    },
    {
      title: "ORGANIZATION",
      items: [
        { label: "Company Profile", path: "/employer/company", icon: Building2 },
        { label: "Account Settings", path: "/employer/settings", icon: Settings },
      ],
    },
  ];

  const isItemActive = (path: string) => {
    const cur = location.pathname;
    if (cur === path) return true;
    if (path !== "/employer/dashboard" && cur.startsWith(path)) return true;
    return false;
  };

  const displayName = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "Company Admin";
  const initials = (user?.first_name?.charAt(0) || "C") + (user?.last_name?.charAt(0) || "A");

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className={`sidebar-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`}>
        {/* Brand Header */}
        <div className="sidebar-brand-block" style={{ padding: "1.25rem 1.25rem 1rem", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Link
              to="/employer/dashboard"
              style={{ display: "flex", alignItems: "center", gap: "0.625rem", textDecoration: "none", color: "inherit" }}
              onClick={() => setSidebarOpen(false)}
            >
              <NectarIcon size={30} />
              <div>
                <div style={{ fontFamily: "var(--font-brand)", fontWeight: 800, fontSize: "1.0625rem", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
                  Nectar Hub
                </div>
                <div style={{ fontSize: "0.6875rem", fontWeight: 600, color: "var(--color-text-muted)", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  Company Admin
                </div>
              </div>
            </Link>

            <button
              type="button"
              className="btn-icon mobile-only"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close Sidebar"
              style={{ padding: "0.35rem" }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Current Company Pill */}
          <div
            style={{
              marginTop: "0.875rem",
              padding: "0.5rem 0.625rem",
              borderRadius: "8px",
              background: "var(--color-bg-secondary, rgba(0,0,0,0.03))",
              border: "1px solid var(--color-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  color: "var(--color-text-primary)",
                }}
              >
                {company?.name || "No Company"}
              </div>
              <div style={{ fontSize: "0.6875rem", color: "var(--color-text-muted)" }}>
                {isApproved ? "Approved Employer" : company?.status || "Unverified"}
              </div>
            </div>

            {isApproved ? (
              <span
                title="Verified Company"
                style={{
                  color: "#16a34a",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <ShieldCheck size={16} />
              </span>
            ) : (
              <span
                title={company?.status || "Pending Review"}
                style={{
                  color: "#d97706",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <AlertCircle size={16} />
              </span>
            )}
          </div>
        </div>

        {/* Navigation List */}
        <nav className="sidebar-nav" style={{ padding: "1rem 0.75rem", flex: 1, overflowY: "auto" }}>
          {navGroups.map((group) => (
            <div key={group.title} style={{ marginBottom: "1.25rem" }}>
              <div
                style={{
                  fontSize: "0.6875rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "var(--color-text-muted)",
                  padding: "0 0.5rem 0.375rem",
                  textTransform: "uppercase",
                }}
              >
                {group.title}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                {group.items.map((item) => {
                  const active = isItemActive(item.path);
                  const Icon = item.icon;
                  const isLocked = item.requireApproved && !isApproved;

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.5rem 0.75rem",
                        borderRadius: "8px",
                        fontSize: "0.875rem",
                        fontWeight: active ? 700 : 500,
                        textDecoration: "none",
                        color: active
                          ? "var(--color-primary-text)"
                          : isLocked
                          ? "var(--color-text-muted)"
                          : "var(--color-text-secondary)",
                        background: active
                          ? "var(--color-primary, #ffe17c)"
                          : "transparent",
                        transition: "all 0.15s ease",
                        opacity: isLocked && !active ? 0.7 : 1,
                      }}
                    >
                      <Icon size={18} />
                      <span style={{ flex: 1 }}>{item.label}</span>
                      {isLocked && (
                        <span
                          style={{
                            fontSize: "0.625rem",
                            padding: "0.125rem 0.375rem",
                            borderRadius: "4px",
                            background: "rgba(0,0,0,0.06)",
                            color: "var(--color-text-muted)",
                            fontWeight: 600,
                          }}
                        >
                          LOCKED
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Footer Profile & Logout */}
        <div
          style={{
            padding: "1rem 1.25rem",
            borderTop: "1px solid var(--color-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background: "var(--color-primary, #ffe17c)",
                color: "#111827",
                fontWeight: 700,
                fontSize: "0.8125rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  color: "var(--color-text-primary)",
                }}
              >
                {displayName}
              </div>
              <div style={{ fontSize: "0.6875rem", color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                Primary Admin
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title="Sign Out"
            style={{
              background: "none",
              border: "none",
              color: "var(--color-text-muted)",
              cursor: "pointer",
              padding: "0.375rem",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
    </>
  );
}
