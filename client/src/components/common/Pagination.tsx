import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}: PaginationProps) {
  if (totalItems === 0) return null;

  const start = Math.min((currentPage - 1) * pageSize + 1, totalItems);
  const end = Math.min(currentPage * pageSize, totalItems);

  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0.85rem 1rem",
        borderTop: "1px solid var(--color-border-subtle, #f1f5f9)",
        gap: "1rem",
        flexWrap: "wrap",
        fontSize: "0.8125rem",
        color: "var(--color-text-muted, #64748b)",
      }}
    >
      {/* Range text */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <span>
          Showing <strong style={{ color: "var(--color-text)" }}>{start}</strong> to{" "}
          <strong style={{ color: "var(--color-text)" }}>{end}</strong> of{" "}
          <strong style={{ color: "var(--color-text)" }}>{totalItems}</strong> entries
        </span>

        {onPageSizeChange && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <span style={{ fontSize: "0.75rem" }}>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              style={{
                padding: "0.15rem 0.45rem",
                borderRadius: "5px",
                border: "1px solid var(--color-border)",
                background: "var(--color-surface)",
                color: "var(--color-text)",
                fontSize: "0.75rem",
                cursor: "pointer",
              }}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Page controls */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "30px",
            height: "30px",
            borderRadius: "6px",
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            color: currentPage <= 1 ? "var(--color-text-muted)" : "var(--color-text)",
            cursor: currentPage <= 1 ? "not-allowed" : "pointer",
            opacity: currentPage <= 1 ? 0.5 : 1,
            transition: "all 0.15s ease",
          }}
          aria-label="Previous Page"
        >
          <ChevronLeft size={14} />
        </button>

        {getPageNumbers().map((p, idx) => {
          if (p === "...") {
            return (
              <span key={`ellipsis-${idx}`} style={{ padding: "0 0.35rem", color: "var(--color-text-muted)" }}>
                ...
              </span>
            );
          }
          const isCurrent = p === currentPage;
          return (
            <button
              key={`page-${p}`}
              type="button"
              onClick={() => onPageChange(Number(p))}
              style={{
                width: "30px",
                height: "30px",
                borderRadius: "6px",
                border: isCurrent ? "1px solid var(--color-primary-border, #fde68a)" : "1px solid var(--color-border)",
                background: isCurrent ? "var(--color-primary-soft, #fffbeb)" : "var(--color-surface)",
                color: isCurrent ? "var(--color-primary-text, #b45309)" : "var(--color-text)",
                fontWeight: isCurrent ? 700 : 500,
                fontSize: "0.8125rem",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "30px",
            height: "30px",
            borderRadius: "6px",
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            color: currentPage >= totalPages ? "var(--color-text-muted)" : "var(--color-text)",
            cursor: currentPage >= totalPages ? "not-allowed" : "pointer",
            opacity: currentPage >= totalPages ? 0.5 : 1,
            transition: "all 0.15s ease",
          }}
          aria-label="Next Page"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

