import { useState } from "react";

interface DataPoint {
  date: string;
  count: number;
}

interface TrendChartProps {
  title: string;
  data: DataPoint[];
  color?: string;
  height?: number;
  emptyMessage?: string;
}

export function TrendChart({
  title,
  data,
  color = "#b45309",
  height = 160,
  emptyMessage = "No data for this date range.",
}: TrendChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; point: DataPoint } | null>(null);

  if (!data || data.length === 0) {
    return (
      <div
        style={{
          background: "var(--color-surface, #ffffff)",
          borderRadius: "12px",
          border: "1px solid var(--color-border, #e2e8f0)",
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
            height,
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

  const counts = data.map((d) => d.count);
  const maxCount = Math.max(...counts, 5);
  const minCount = 0;

  const svgWidth = 600;
  const svgHeight = height;
  const paddingX = 30;
  const paddingY = 20;

  const chartWidth = svgWidth - paddingX * 2;
  const chartHeight = svgHeight - paddingY * 2;

  const points = data.map((d, index) => {
    const x = paddingX + (index / (data.length - 1 || 1)) * chartWidth;
    const y = paddingY + chartHeight - ((d.count - minCount) / (maxCount - minCount || 1)) * chartHeight;
    return { x, y, data: d };
  });

  const pathD = points.reduce((acc, curr, i) => {
    return i === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`;
  }, "");

  const areaD = `${pathD} L ${points[points.length - 1].x} ${paddingY + chartHeight} L ${points[0].x} ${
    paddingY + chartHeight
  } Z`;

  const totalSum = counts.reduce((a, b) => a + b, 0);

  return (
    <div
      style={{
        background: "var(--color-surface, #ffffff)",
        borderRadius: "12px",
        border: "1px solid var(--color-border, #e2e8f0)",
        padding: "1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        position: "relative",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h3 style={{ margin: 0, fontSize: "0.875rem", fontWeight: 700, color: "var(--color-text)" }}>
          {title}
        </h3>
        <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "var(--color-primary-text, #b45309)" }}>
          {totalSum.toLocaleString()} total
        </span>
      </div>

      <div style={{ position: "relative", width: "100%", height }}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          style={{ width: "100%", height: "100%", overflow: "visible" }}
        >
          <defs>
            <linearGradient id={`grad-${title.replace(/\s+/g, "")}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Clean Grid Lines */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={svgWidth - paddingX}
            y2={paddingY}
            stroke="var(--color-border-subtle, #f1f5f9)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <line
            x1={paddingX}
            y1={paddingY + chartHeight / 2}
            x2={svgWidth - paddingX}
            y2={paddingY + chartHeight / 2}
            stroke="var(--color-border-subtle, #f1f5f9)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <line
            x1={paddingX}
            y1={paddingY + chartHeight}
            x2={svgWidth - paddingX}
            y2={paddingY + chartHeight}
            stroke="var(--color-border-subtle, #f1f5f9)"
            strokeWidth="1"
          />

          {/* Area Fill */}
          <path d={areaD} fill={`url(#grad-${title.replace(/\s+/g, "")})`} />

          {/* Curve Line */}
          <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Interactive Points */}
          {points.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={hoveredPoint?.point.date === pt.data.date ? 5 : 3}
              fill={color}
              stroke="#ffffff"
              strokeWidth="2"
              style={{ cursor: "pointer", transition: "r 0.15s ease" }}
              onMouseEnter={() => setHoveredPoint({ x: pt.x, y: pt.y, point: pt.data })}
              onMouseLeave={() => setHoveredPoint(null)}
            />
          ))}
        </svg>

        {/* Floating Tooltip */}
        {hoveredPoint && (
          <div
            style={{
              position: "absolute",
              left: `${(hoveredPoint.x / svgWidth) * 100}%`,
              top: `${(hoveredPoint.y / svgHeight) * 100}%`,
              transform: "translate(-50%, -120%)",
              background: "#0f172a",
              color: "#ffffff",
              padding: "0.25rem 0.6rem",
              borderRadius: "6px",
              fontSize: "0.75rem",
              fontWeight: 600,
              pointerEvents: "none",
              whiteSpace: "nowrap",
              zIndex: 10,
            }}
          >
            <div>{hoveredPoint.point.count.toLocaleString()}</div>
            <div style={{ fontSize: "0.6875rem", color: "#94a3b8" }}>{hoveredPoint.point.date}</div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.6875rem", color: "var(--color-text-muted)" }}>
        <span>{data[0]?.date}</span>
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
}
