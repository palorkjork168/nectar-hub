import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { X, Loader2 } from "lucide-react";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock";

export interface ModalProps {
  /** Whether the modal is visible */
  isOpen: boolean;
  /** Called when the modal should close (ESC, outside click, or X button) */
  onClose: () => void;
  /** Modal title shown in the header */
  title: ReactNode;
  /** Optional subtitle / description under the title */
  description?: ReactNode;
  /** Optional contextual Lucide icon in the header */
  icon?: ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
  /** Content of the modal body */
  children: ReactNode;
  /** Custom footer content or buttons */
  footer?: ReactNode;
  /** Quick built-in confirm button action */
  onConfirm?: () => void;
  /** Label for built-in confirm button (default: "Confirm") */
  confirmLabel?: string;
  /** Label for built-in cancel button (default: "Cancel") */
  cancelLabel?: string;
  /** Disables buttons and shows spinner on confirm button */
  isSubmitting?: boolean;
  /** Color variant for the confirm button ("primary" amber or "danger" red) */
  variant?: "primary" | "danger";
  /** Standard size presets: sm (440px), md (560px), lg (720px), xl (900px) */
  size?: "sm" | "md" | "lg" | "xl";
  /** Max width of the dialog panel (overrides size preset if provided) */
  maxWidth?: string;
  /**
   * When true, clicking the overlay and pressing ESC will NOT close the modal.
   * Use for critical actions where accidental dismiss is prevented.
   */
  dangerous?: boolean;
  /** Additional class for the modal content panel */
  className?: string;
  /** aria-describedby id for additional accessibility context */
  ariaDescribedBy?: string;
}

const SIZE_MAP = {
  sm: "440px",
  md: "560px",
  lg: "720px",
  xl: "900px",
};

let activeModalCount = 0;

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  icon: Icon,
  children,
  footer,
  onConfirm,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  isSubmitting = false,
  variant = "primary",
  size = "md",
  maxWidth,
  dangerous = false,
  className = "",
  ariaDescribedBy,
}: ModalProps) {
  useBodyScrollLock(isOpen);

  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<Element | null>(null);
  const [modalIndex, setModalIndex] = useState(0);

  const effectiveMaxWidth = maxWidth || SIZE_MAP[size];

  useEffect(() => {
    if (isOpen) {
      activeModalCount++;
      setModalIndex(activeModalCount);
      return () => {
        activeModalCount = Math.max(0, activeModalCount - 1);
      };
    }
  }, [isOpen]);

  // Save the element that opened the modal to restore focus on close
  useEffect(() => {
    if (isOpen) {
      triggerRef.current = document.activeElement;
      const frame = requestAnimationFrame(() => {
        if (!dialogRef.current) return;
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          dialogRef.current.focus();
        }
      });
      return () => cancelAnimationFrame(frame);
    } else {
      requestAnimationFrame(() => {
        if (triggerRef.current instanceof HTMLElement) {
          triggerRef.current.focus();
        }
      });
    }
  }, [isOpen]);

  // Keyboard handler: ESC closes modal, Tab traps focus inside dialog
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && !dangerous && !isSubmitting) {
      e.preventDefault();
      onClose();
    }

    // Focus trap
    if (e.key === "Tab" && dialogRef.current) {
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      }
    }
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dangerous && !isSubmitting && e.target === overlayRef.current) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="modal-overlay"
      role="presentation"
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
      style={{ zIndex: 10000 + modalIndex * 10 }}
      aria-hidden={!isOpen}
    >
      <div
        ref={dialogRef}
        className={`modal-content ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby={ariaDescribedBy}
        tabIndex={-1}
        style={{ maxWidth: effectiveMaxWidth, outline: "none" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1, minWidth: 0 }}>
            {Icon && (
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  backgroundColor: variant === "danger" ? "rgba(239, 68, 68, 0.1)" : "var(--color-primary-soft, #fef3c7)",
                  color: variant === "danger" ? "#dc2626" : "var(--color-primary-text, #b45309)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  border: variant === "danger" ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid var(--color-primary-border, #fde68a)",
                }}
              >
                <Icon size={18} />
              </div>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <h2
                id="modal-title"
                className="modal-title"
                style={{ margin: 0, fontSize: "1.0625rem", fontWeight: 700, color: "var(--color-text)", letterSpacing: "-0.01em" }}
              >
                {title}
              </h2>
              {description && (
                <p
                  style={{
                    margin: "0.2rem 0 0 0",
                    fontSize: "0.8125rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {description}
                </p>
              )}
            </div>
          </div>

          {!dangerous && (
            <button
              type="button"
              onClick={onClose}
              className="modal-close"
              aria-label="Close dialog"
              disabled={isSubmitting}
              style={{
                marginLeft: "0.75rem",
                flexShrink: 0,
                width: "28px",
                height: "28px",
                borderRadius: "6px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "transparent",
                border: "none",
                color: "var(--color-text-muted)",
                cursor: "pointer",
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="modal-body" id={ariaDescribedBy}>
          {children}
        </div>

        {/* Footer */}
        {(footer || onConfirm) && (
          <div className="modal-footer">
            {footer ? (
              footer
            ) : (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem", width: "100%" }}>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn btn-secondary"
                  disabled={isSubmitting}
                  style={{ padding: "0.45rem 1rem", fontSize: "0.8125rem" }}
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  className={variant === "danger" ? "btn btn-danger" : "btn btn-primary"}
                  disabled={isSubmitting}
                  style={{ padding: "0.45rem 1.15rem", fontSize: "0.8125rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  <span>{confirmLabel}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
