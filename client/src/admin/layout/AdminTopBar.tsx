import { Menu } from "lucide-react";
import NotificationBell from "../../components/notifications/NotificationBell";

interface AdminTopBarProps {
  onToggleSidebar: () => void;
}

export default function AdminTopBar({ onToggleSidebar }: AdminTopBarProps) {
  return (
    <header className="admin-topbar">
      {/* Left side: Mobile Hamburger and System Telemetry */}
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation"
          style={{
            background: "transparent",
            border: "none",
            color: "var(--admin-text-heading)",
            cursor: "pointer",
            padding: "0.4rem",
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          className="admin-hamburger"
        >
          <Menu size={20} />
        </button>

        {/* Platform Status Indicator */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.4rem",
            padding: "0.25rem 0.65rem",
            borderRadius: "999px",
            backgroundColor: "rgba(16, 185, 129, 0.12)",
            border: "1px solid rgba(16, 185, 129, 0.25)",
            fontSize: "0.75rem",
            fontWeight: 700,
            color: "var(--nectar-success, #10b981)",
          }}
        >
          <span
            style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              backgroundColor: "var(--nectar-success, #10b981)",
            }}
          />
          <span>System Operational</span>
        </div>
      </div>

      {/* Right side: Global Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <NotificationBell />
      </div>
    </header>
  );
}

