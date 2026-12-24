import { useState, type FormEvent } from "react";
import api from "../../services/api";
import AuthCard from "../../components/auth/AuthCard";
import { getApiError } from "../../utils/apiError";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(getApiError(err, "Could not send the reset link. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthCard title="Check your email" subtitle={`If an account exists for ${email.trim()}, we have sent a link to reset the password.`}>
        <p style={{ textAlign: "center", fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
          The link expires in 1 hour. If nothing arrives, check your spam folder.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="Enter your email and we'll send you a reset link." error={error}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div className="form-group" style={{ margin: 0 }}>
          <label className="form-label" htmlFor="forgot_email">Email Address</label>
          <input
            id="forgot_email"
            type="email"
            className="form-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
        <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg" style={{ width: "100%" }}>
          {isLoading ? "Sending..." : "Send Reset Link"}
        </button>
      </form>
    </AuthCard>
  );
}
