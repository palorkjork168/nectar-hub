import React from "react";
import combinationVertical from "../../assets/logo/combinationVertical.png";
import combinationHorizontal from "../../assets/logo/combinationHorizontal.png";
import letterMark from "../../assets/logo/letterMark.png";

export { combinationVertical, combinationHorizontal, letterMark };

interface NectarLogoProps {
  size?: number;
  variant?: "mark" | "vertical" | "horizontal";
  showText?: boolean;
  subtitle?: string;
  tagline?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Clean stylized "N" LetterMark icon for circular / square badges,
 * cards, avatars, and tight spaces.
 */
export function NectarIcon({
  size = 24,
  className = "",
  style,
}: {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <img
      src={letterMark}
      alt="Nectar Hub"
      width={size}
      height={size}
      className={`nectar-lettermark-icon ${className}`}
      style={{
        display: "block",
        width: `${size}px`,
        height: `${size}px`,
        objectFit: "contain",
        flexShrink: 0,
        ...style,
      }}
      loading="eager"
    />
  );
}

/**
 * Standard Nectar Hub brand component supporting lockup variants:
 * - "vertical" (default): Combination mark with horizontal typography
 * - "horizontal": Vertically stacked mark + typography
 * - "mark": Standalone letter mark with optional text label
 */
export default function NectarLogo({
  size = 28,
  variant = "vertical",
  showText = true,
  subtitle,
  tagline,
  className = "",
  style,
}: NectarLogoProps) {
  if (variant === "vertical") {
    return (
      <div
        className={`nectar-brand-lockup nectar-brand-vertical ${className}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          textDecoration: "none",
          ...style,
        }}
      >
        <img
          src={combinationVertical}
          alt="Nectar Hub"
          style={{
            height: `${size + 10}px`,
            width: "auto",
            objectFit: "contain",
            display: "block",
          }}
          loading="eager"
        />
      </div>
    );
  }

  if (variant === "horizontal") {
    return (
      <div
        className={`nectar-brand-lockup nectar-brand-horizontal ${className}`}
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          textDecoration: "none",
          ...style,
        }}
      >
        <img
          src={combinationHorizontal}
          alt="Nectar Hub"
          style={{
            height: `${size * 2}px`,
            width: "auto",
            objectFit: "contain",
            display: "block",
          }}
          loading="eager"
        />
      </div>
    );
  }

  return (
    <div
      className={`nectar-brand ${className}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.625rem",
        textDecoration: "none",
        ...style,
      }}
    >
      <div
        className="brand-icon"
        style={{
          width: `${size + 10}px`,
          height: `${size + 10}px`,
          borderRadius: "10px",
          backgroundColor: "rgba(255, 225, 124, 0.16)",
          border: "1px solid rgba(255, 225, 124, 0.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 2px 8px rgba(245, 158, 11, 0.12)",
          flexShrink: 0,
        }}
      >
        <NectarIcon size={size} />
      </div>

      {showText && (
        <div className="brand-text" style={{ display: "flex", flexDirection: "column" }}>
          <span
            className="brand-title"
            style={{
              fontSize: "1.125rem",
              fontWeight: 800,
              letterSpacing: "-0.02em",
              color: "var(--color-text, #ffffff)",
              lineHeight: 1.15,
            }}
          >
            Nectar Hub
          </span>
          {subtitle && (
            <span
              className="brand-subtitle"
              style={{
                fontSize: "0.6875rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "var(--color-primary-text)",
                marginTop: "1px",
              }}
            >
              {subtitle}
            </span>
          )}
          {tagline && (
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--color-text-muted, #94a3b8)",
                marginTop: "2px",
              }}
            >
              {tagline}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
