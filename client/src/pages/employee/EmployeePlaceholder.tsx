import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import NectarLogo from "../../components/brand/NectarLogo";
import { Hammer, LogOut, ArrowLeft, UserCheck } from "lucide-react";

export default function EmployeePlaceholder() {
  const { user, logout } = useAuth();

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.5rem",
        backgroundColor: "var(--color-bg-primary, #ffffff)",
        color: "var(--color-text-primary, #0f172a)",
        fontFamily: "var(--font-body, system-ui, sans-serif)",
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "520px",
          backgroundColor: "var(--color-bg-secondary, #f8fafc)",
          border: "1px solid var(--color-border-subtle, #e2e8f0)",
          borderRadius: "16px",
          padding: "2.5rem 2rem",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.05)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {/* Brand Lockup */}
        <div style={{ marginBottom: "1.75rem" }}>
          <NectarLogo size={32} variant="horizontal" />
        </div>

        {/* Rebuild Icon Badge */}
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            backgroundColor: "rgba(255, 225, 124, 0.18)",
            border: "1px solid rgba(245, 158, 11, 0.3)",
            color: "var(--color-primary-text, #111827)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "1.25rem",
          }}
        >
          <Hammer size={32} />
        </div>

        {/* Header Notice */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.35rem",
            padding: "0.25rem 0.75rem",
            borderRadius: "999px",
            backgroundColor: "rgba(245, 158, 11, 0.12)",
            color: "#b45309",
            fontSize: "0.75rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            marginBottom: "0.75rem",
          }}
        >
          <UserCheck size={13} />
          <span>Workforce Portal</span>
        </div>

        <h1
          style={{
            fontSize: "1.5rem",
            fontWeight: 800,
            margin: "0 0 0.75rem 0",
            lineHeight: 1.3,
            color: "var(--color-text-primary, #0f172a)",
          }}
        >
          Employee Portal is currently being rebuilt.
        </h1>

        <p
          style={{
            fontSize: "0.875rem",
            color: "var(--color-text-muted, #64748b)",
            lineHeight: 1.6,
            margin: "0 0 1.5rem 0",
            maxWidth: "420px",
          }}
        >
          The legacy employee dashboard, attendance punch interface, and leave submission pages have been cleared. A modern, streamlined Employee Portal will be launched here in the upcoming phase.
        </p>

        {/* User Context */}
        {user && (
          <div
            style={{
              width: "100%",
              padding: "0.75rem 1rem",
              borderRadius: "10px",
              backgroundColor: "var(--color-bg-primary, #ffffff)",
              border: "1px solid var(--color-border-subtle, #e2e8f0)",
              fontSize: "0.8125rem",
              marginBottom: "1.75rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ textAlign: "left" }}>
              <div style={{ fontWeight: 700, color: "var(--color-text-primary, #0f172a)" }}>
                {user.first_name || user.last_name
                  ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
                  : "Workforce Member"}
              </div>
              <div style={{ color: "var(--color-text-muted, #64748b)", fontSize: "0.75rem" }}>
                {user.email}
              </div>
            </div>
            <span
              style={{
                fontSize: "0.6875rem",
                fontWeight: 700,
                padding: "0.2rem 0.5rem",
                borderRadius: "6px",
                backgroundColor: "#e0e7ff",
                color: "#4338ca",
              }}
            >
              EMPLOYEE
            </span>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.6rem 1.1rem",
              borderRadius: "10px",
              backgroundColor: "var(--color-bg-primary, #ffffff)",
              border: "1px solid var(--color-border-subtle, #e2e8f0)",
              color: "var(--color-text-primary, #0f172a)",
              fontSize: "0.875rem",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={16} />
            <span>Return to Public Home</span>
          </Link>

          <button
            type="button"
            onClick={logout}
            className="btn btn-danger"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

