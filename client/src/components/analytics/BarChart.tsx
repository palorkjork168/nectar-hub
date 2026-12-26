interface BarItem {
  label: string;
  count: number;
  color?: string;
}

interface BarChartProps {
  title: string;
  items: BarItem[];
  emptyMessage?: string;
  maxDisplay?: number;
}

export function BarChart({
  title,
  items,
  emptyMessage = "No distribution data available.",
  maxDisplay = 6,
}: BarChartProps) {
  if (!items || items.length === 0) {
    return (
      <div
        style={{
          background: "var(--color-surface, #ffffff)",
          borderRadius: "12px",
          border: "1px solid var(--color-border, #e9e4df)",
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <h3 style={{ margin: 0, fontSize: "0.875rem", fontWeight: 700, color: "var(--color-text)" }}>
          {title}
        </h3>
        <div
          style={{
            padding: "1.5rem 0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--color-text-muted)",
            fontSize: "0.8125rem",
          }}
        >
          {emptyMessage}
        </div>
      </div>
    );
  }

  const displayedItems = items.slice(0, maxDisplay);
  const maxCount = Math.max(...displayedItems.map((i) => i.count), 1);
  const total = displayedItems.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div
      style={{
        background: "var(--color-surface, #ffffff)",
        borderRadius: "12px",
        border: "1px solid var(--color-border, #e9e4df)",
        padding: "1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.85rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h3 style={{ margin: 0, fontSize: "0.875rem", fontWeight: 700, color: "var(--color-text)" }}>
          {title}
        </h3>
        <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
          {total.toLocaleString()} total
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
        {displayedItems.map((item, index) => {
          const pct = Math.round((item.count / maxCount) * 100);
          const percentOfTotal = total > 0 ? Math.round((item.count / total) * 100) : 0;

          return (
            <div key={index} style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem" }}>
                <span style={{ fontWeight: 600, color: "var(--color-text)" }}>{item.label}</span>
                <span style={{ color: "var(--color-text-muted)" }}>
                  <strong style={{ color: "var(--color-text)" }}>{item.count.toLocaleString()}</strong> ({percentOfTotal}%)
                </span>
              </div>
              <div
                style={{
                  height: "7px",
                  borderRadius: "4px",
                  background: "var(--color-surface-muted, #f5f2ef)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: item.color || "var(--color-primary-text, #b45309)",
                    borderRadius: "4px",
                    transition: "width 0.3s ease",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
