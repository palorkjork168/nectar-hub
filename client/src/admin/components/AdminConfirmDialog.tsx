import { useEffect, useState } from "react";
import { AlertTriangle, AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock";

interface AdminConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
  title: string;
  message: string;
  entityName?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "primary" | "success";
  requireReason?: boolean;
  reasonPlaceholder?: string;
  isLoading?: boolean;
}

export default function AdminConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  entityName,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  requireReason = false,
  reasonPlaceholder = "Enter reason...",
  isLoading = false,
}: AdminConfirmDialogProps) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setReason("");
      setReasonError(false);
    }
  }, [isOpen]);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isLoading) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const handleConfirmClick = () => {
    if (requireReason && !reason.trim()) {
      setReasonError(true);
      return;
    }
    onConfirm(reason.trim());
  };

  const getIcon = () => {
    switch (variant) {
      case "danger":
        return <AlertTriangle size={24} style={{ color: "var(--nectar-danger, #ef4444)" }} />;
      case "warning":
        return <AlertCircle size={24} style={{ color: "var(--nectar-amber, #f59e0b)" }} />;
      case "success":
        return <CheckCircle2 size={24} style={{ color: "var(--nectar-success, #10b981)" }} />;
      case "primary":
      default:
        return <AlertCircle size={24} style={{ color: "var(--nectar-brand, #ffe17c)" }} />;
    }
  };

  const getConfirmBtnClass = () => {
    switch (variant) {
      case "danger":
        return "admin-btn admin-btn-danger";
      case "success":
      case "warning":
      case "primary":
      default:
        return "admin-btn admin-btn-primary";
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      {/* Backdrop */}
      <div
        onClick={() => !isLoading && onClose()}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(15, 23, 42, 0.55)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          animation: "adminFadeIn 0.15s ease-out",
        }}
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: "relative",
          zIndex: 61,
          width: "100%",
          maxWidth: "480px",
          backgroundColor: "var(--admin-surface)",
          border: "1px solid var(--admin-border-subtle)",
          borderRadius: "14px",
          boxShadow: "var(--admin-modal-shadow)",
          padding: "1.5rem",
          animation: "adminZoomIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
          <div
            style={{
              flexShrink: 0,
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              backgroundColor:
                variant === "danger"
                  ? "rgba(239, 68, 68, 0.12)"
                  : variant === "warning"
                  ? "rgba(245, 158, 11, 0.12)"
                  : "var(--nectar-brand-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {getIcon()}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <h3
              style={{
                fontSize: "1.125rem",
                fontWeight: 800,
                margin: 0,
                color: "var(--admin-text-heading)",
                fontFamily: "var(--font-display)",
              }}
            >
              {title}
            </h3>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--admin-text-muted)",
                margin: "0.5rem 0 0 0",
                lineHeight: 1.5,
              }}
            >
              {message}
            </p>

            {entityName && (
              <div
                style={{
                  marginTop: "0.75rem",
                  padding: "0.5rem 0.75rem",
                  backgroundColor: "var(--admin-surface-subtle)",
                  border: "1px solid var(--admin-border-subtle)",
                  borderRadius: "6px",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.8125rem",
                  color: "var(--admin-text-heading)",
                  wordBreak: "break-all",
                }}
              >
                {entityName}
              </div>
            )}

            {requireReason && (
              <div style={{ marginTop: "1rem" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: "var(--admin-text-heading)",
                    marginBottom: "0.35rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  Reason <span style={{ color: "var(--nectar-danger)" }}>*</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (e.target.value.trim()) setReasonError(false);
                  }}
                  placeholder={reasonPlaceholder}
                  rows={3}
                  className="admin-input"
                  style={{
                    width: "100%",
                    border: `1px solid ${reasonError ? "var(--nectar-danger)" : "var(--admin-border-default)"}`,
                    resize: "vertical",
                  }}
                />
                {reasonError && (
                  <span style={{ fontSize: "0.75rem", color: "var(--nectar-danger)", marginTop: "0.25rem", display: "block" }}>
                    Reason is required.
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--admin-text-muted)",
              cursor: isLoading ? "not-allowed" : "pointer",
              padding: "0.25rem",
              borderRadius: "4px",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Action Buttons */}
        <div
          style={{
            marginTop: "1.5rem",
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.75rem",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="admin-btn admin-btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirmClick}
            disabled={isLoading}
            className={getConfirmBtnClass()}
          >
            {isLoading && <Loader2 size={15} className="admin-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

