import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { NectarIcon } from "../brand/NectarLogo";

export default function AuthCard({ title, subtitle, error, children }: {
  title: string;
  subtitle: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: "calc(100vh - 80px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
        backgroundColor: "var(--color-bg)",
      }}
    >
      <div
        className="card fade-in"
        style={{ maxWidth: "440px", width: "100%", padding: "2.5rem 2rem", boxShadow: "var(--shadow-md)", borderRadius: "var(--radius-xl)" }}
      >
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <Link to="/" aria-label="Nectar Hub home" style={{ display: "inline-flex", marginBottom: "1.25rem" }}>
            <NectarIcon size={32} />
          </Link>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0 0 0.375rem", color: "var(--color-text)" }}>{title}</h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.875rem", margin: 0 }}>{subtitle}</p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              padding: "0.75rem 1rem",
              marginBottom: "1.5rem",
              backgroundColor: "var(--color-danger-soft)",
              color: "var(--color-danger-text)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-danger-border)",
              fontSize: "0.875rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {children}

        <div style={{ textAlign: "center", marginTop: "1.75rem", fontSize: "0.875rem" }}>
          <Link to="/login" style={{ color: "var(--color-primary-text)", fontWeight: 600 }}>Back to sign in</Link>
        </div>
      </div>
    </div>
  );
}
