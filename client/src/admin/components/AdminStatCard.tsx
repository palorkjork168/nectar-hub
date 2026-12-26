import type { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown } from "lucide-react";

interface AdminStatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  trend?: string;
  trendPositive?: boolean;
  icon: LucideIcon;
  accent?: "primary" | "info" | "success" | "warning" | "danger" | "indigo";
  onClick?: () => void;
}

export default function AdminStatCard({
  label,
  value,
  subtext,
  trend,
  trendPositive = true,
  icon: Icon,
  accent = "primary",
  onClick,
}: AdminStatCardProps) {
  const getAccentColor = () => {
    switch (accent) {
      case "info":
        return "var(--nectar-sky, #b4481c)";
      case "success":
        return "var(--nectar-success, #10b981)";
      case "warning":
        return "var(--nectar-amber, #f59e0b)";
      case "danger":
        return "var(--nectar-danger, #ef4444)";
      case "indigo":
        return "var(--nectar-indigo, #8f3714)";
      case "primary":
      default:
        return "var(--nectar-brand, #f58651)";
    }
  };

  return (
    <div
      className="admin-stat-card"
      onClick={onClick}
      style={{
        cursor: onClick ? "pointer" : "default",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--admin-text-muted)" }}>
          {label}
        </span>
        <div
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "10px",
            backgroundColor: "var(--admin-surface-hover)",
            color: getAccentColor(),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon size={18} />
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.75rem",
            fontWeight: 800,
            color: "var(--admin-text-heading)",
            lineHeight: 1,
            letterSpacing: "-0.02em",
          }}
        >
          {value}
        </div>

        {trend && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.2rem",
              fontSize: "0.75rem",
              fontWeight: 700,
              color: trendPositive ? "var(--nectar-success, #10b981)" : "var(--nectar-danger, #ef4444)",
            }}
          >
            {trendPositive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            <span>{trend}</span>
          </div>
        )}
      </div>

      {subtext && (
        <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", marginTop: "0.5rem" }}>
          {subtext}
        </div>
      )}
    </div>
  );
}

