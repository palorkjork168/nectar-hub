import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";
import AuthCard from "../../components/auth/AuthCard";
import { getApiError } from "../../utils/apiError";

export default function ResetPassword() {
  const navigate = useNavigate();
  const token = new URLSearchParams(useLocation().hash.slice(1)).get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      navigate("/login?reset=true", { replace: true });
    } catch (err) {
      setError(getApiError(err, "Could not change the password. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthCard title="Reset link incomplete" subtitle="Open the link from your email again, or request a new one.">
        <Link to="/forgot-password" className="btn btn-primary btn-lg" style={{ width: "100%" }}>Request a New Link</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" subtitle="You'll be signed out on all devices." error={error}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div className="form-group" style={{ margin: 0 }}>
          <label className="form-label" htmlFor="new_password">New Password</label>
          <input
            id="new_password"
            type="password"
            className="form-input"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>
        <div className="form-group" style={{ margin: 0 }}>
          <label className="form-label" htmlFor="confirm_password">Repeat New Password</label>
          <input
            id="confirm_password"
            type="password"
            className="form-input"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>
        <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg" style={{ width: "100%" }}>
          {isLoading ? "Saving..." : "Change Password"}
        </button>
      </form>
    </AuthCard>
  );
}
