import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";

export default function ComingSoon() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const featureName = searchParams.get("feature") || "This feature";

  return (
    <div className="public-container" style={{ maxWidth: "760px" }}>
      <div className="card" style={{ padding: "clamp(2rem, 5vw, 4rem)", textAlign: "center" }}>
        <h1 style={{ fontSize: "clamp(1.75rem, 4.5vw, 2.75rem)", lineHeight: 1.15, margin: "0 0 1rem" }}>{featureName}</h1>
        <p style={{ color: "var(--color-text-secondary)", lineHeight: 1.65, margin: "0 0 2rem" }}>This page is not available yet.</p>
        <div style={{ display: "flex", gap: "0.85rem", justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}><ArrowLeft size={16} aria-hidden="true" />Go back</button>
          <Link to="/jobs" className="btn btn-primary"><Search size={16} aria-hidden="true" />Browse jobs</Link>
        </div>
      </div>
    </div>
  );
}
