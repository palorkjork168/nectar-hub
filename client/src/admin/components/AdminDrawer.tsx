import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock";

interface AdminDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeVariant?: "primary" | "success" | "warning" | "danger" | "neutral";
  width?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export default function AdminDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  badgeVariant = "neutral",
  width = "540px",
  children,
  footer,
}: AdminDrawerProps) {
  useBodyScrollLock(isOpen);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(15, 23, 42, 0.55)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          animation: "adminFadeIn 0.2s ease-out",
        }}
      />

      {/* Drawer Panel */}
      <div
        style={{
          position: "relative",
          zIndex: 51,
          width: "100%",
          maxWidth: width,
          height: "100%",
          backgroundColor: "var(--admin-surface)",
          borderLeft: "1px solid var(--admin-border-subtle)",
          boxShadow: "-8px 0 25px rgba(0, 0, 0, 0.2)",
          display: "flex",
          flexDirection: "column",
          animation: "adminSlideLeft 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid var(--admin-border-subtle)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            backgroundColor: "var(--admin-surface-subtle)",
          }}
        >
          <div style={{ flex: 1, minWidth: 0, paddingRight: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <h2
                style={{
                  fontSize: "1.125rem",
                  fontWeight: 800,
                  margin: 0,
                  color: "var(--admin-text-heading)",
                  fontFamily: "var(--font-display)",
                }}
              >
                {title}
              </h2>
              {badge && (
                <span className={`admin-badge admin-badge-${badgeVariant}`}>
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p
                style={{
                  fontSize: "0.8125rem",
                  color: "var(--admin-text-muted)",
                  margin: "0.25rem 0 0 0",
                  lineHeight: 1.4,
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--admin-text-muted)",
              cursor: "pointer",
              padding: "0.35rem",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "1.5rem",
          }}
        >
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div
            style={{
              padding: "1rem 1.5rem",
              borderTop: "1px solid var(--admin-border-subtle)",
              backgroundColor: "var(--admin-surface-subtle)",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "0.75rem",
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

