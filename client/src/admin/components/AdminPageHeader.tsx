import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface AdminPageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
}

export default function AdminPageHeader({
  title,
  subtitle,
  badge,
  breadcrumbs,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div style={{ marginBottom: "1.75rem" }}>
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.35rem",
            fontSize: "0.75rem",
            color: "var(--admin-text-muted)",
            marginBottom: "0.5rem",
          }}
        >
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={idx} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                {crumb.to && !isLast ? (
                  <Link
                    to={crumb.to}
                    style={{
                      color: "var(--admin-text-muted)",
                      textDecoration: "none",
                    }}
                    className="hover-underline"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span style={{ color: isLast ? "var(--admin-text-heading)" : "inherit", fontWeight: isLast ? 600 : 400 }}>
                    {crumb.label}
                  </span>
                )}
                {!isLast && <ChevronRight size={12} style={{ opacity: 0.6 }} />}
              </span>
            );
          })}
        </nav>
      )}

      {/* Title & Actions Row */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <h1
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.625rem",
                fontWeight: 800,
                color: "var(--admin-text-heading)",
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              {title}
            </h1>
            {badge && (
              <span className="admin-badge admin-badge-primary">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--admin-text-muted)",
                margin: "0.35rem 0 0 0",
                lineHeight: 1.4,
              }}
            >
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

