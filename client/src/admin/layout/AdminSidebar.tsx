import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  LayoutDashboard,
  BarChart3,
  Building2,
  Briefcase,
  Users,
  ShieldCheck,
  Flag,
  MessageSquareQuote,
  ScrollText,
  Settings,
  User,
  X,
  LogOut,
  Layers,
} from "lucide-react";
import NectarLogo from "../../components/brand/NectarLogo";

interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export default function AdminSidebar({ open, onClose }: AdminSidebarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navGroups: NavGroup[] = [
    {
      title: "COMMAND",
      items: [
        { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
        { label: "Analytics", path: "/admin/analytics", icon: BarChart3 },
      ],
    },
    {
      title: "MARKETPLACE",
      items: [
        { label: "Companies", path: "/admin/companies", icon: Building2 },
        { label: "Jobs", path: "/admin/jobs", icon: Briefcase },
        { label: "Categories", path: "/admin/categories", icon: Layers },
        { label: "Feedback", path: "/admin/feedback", icon: MessageSquareQuote },
      ],
    },
    {
      title: "USERS",
      items: [
        { label: "Job Seekers", path: "/admin/users/job-seekers", icon: Users },
        { label: "Company Admins", path: "/admin/users/company-admins", icon: ShieldCheck },
      ],
    },
    {
      title: "SECURITY",
      items: [
        { label: "Reports", path: "/admin/reports", icon: Flag },
        { label: "Audit Logs", path: "/admin/audit-logs", icon: ScrollText },
        { label: "Settings", path: "/admin/settings", icon: Settings },
      ],
    },
  ];

  const isCurrentActive = (path: string) => {
    if (path === "/admin/dashboard") {
      return location.pathname === "/admin/dashboard" || location.pathname === "/admin";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {open && (
        <div
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.55)",
            backdropFilter: "blur(2px)",
            zIndex: 35,
          }}
        />
      )}

      <aside className={`admin-sidebar ${open ? "open" : ""}`}>
        {/* Brand Header */}
        <div className="admin-sidebar-header">
          <Link to="/admin/dashboard" style={{ textDecoration: "none" }} onClick={onClose}>
            <NectarLogo size={24} variant="horizontal" subtitle="Super Admin" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--admin-text-muted)",
              cursor: "pointer",
              padding: "0.25rem",
              display: "none",
            }}
            className="admin-mobile-close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="admin-sidebar-scroll">
          {navGroups.map((group) => (
            <div key={group.title} className="admin-sidebar-group">
              <div className="admin-sidebar-group-title">{group.title}</div>
              <div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isCurrentActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={`admin-nav-item ${active ? "active" : ""}`}
                    >
                      <Icon size={16} />
                      <span style={{ flex: 1 }}>{item.label}</span>
                      {item.badge && (
                        <span className="admin-badge admin-badge-warning">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Super Admin Session Footer */}
        <div
          style={{
            padding: "1rem 1.25rem",
            borderTop: "1px solid var(--admin-border-subtle)",
            backgroundColor: "var(--admin-surface-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", minWidth: 0 }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                backgroundColor: "var(--nectar-brand-soft)",
                color: "var(--admin-text-heading)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.8125rem",
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {user?.first_name?.[0] || "A"}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  color: "var(--admin-text-heading)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {user?.first_name ? `${user.first_name} ${user.last_name || ""}` : "Super Admin"}
              </div>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "var(--admin-text-muted)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {user?.email || "admin@nectar.local"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title="Sign out of Super Admin"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--admin-text-muted)",
              cursor: "pointer",
              padding: "0.4rem",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
    </>
  );
}

