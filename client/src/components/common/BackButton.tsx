import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
  label?: string;
  fallback?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const BackButton: React.FC<BackButtonProps> = ({
  label = "Back",
  fallback = "/",
  className = "",
  style,
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    // If user has in-app history, navigate(-1). Otherwise go to fallback.
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`back-btn ${className}`}
      style={{
        marginBottom: "0.75rem",
        ...style,
      }}
      aria-label={`Go back to ${label}`}
    >
      <ArrowLeft size={16} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
};

export default BackButton;
