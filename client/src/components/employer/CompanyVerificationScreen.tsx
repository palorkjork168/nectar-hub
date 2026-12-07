import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import type { Company } from "../../types/job";
import {
  ShieldAlert,
  Clock,
  AlertTriangle,
  Building2,
  FileText,
  Send,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from "lucide-react";

interface CompanyVerificationScreenProps {
  company: Company | null;
}

export default function CompanyVerificationScreen({ company }: CompanyVerificationScreenProps) {
  const queryClient = useQueryClient();
  const [resubmitOpen, setResubmitOpen] = useState(false);
  const [name, setName] = useState(company?.name || "");
  const [regNumber, setRegNumber] = useState(company?.business_registration_number || "");
  const [docUrl, setDocUrl] = useState(company?.business_registration_doc_url || "");
  const [contactName, setContactName] = useState(company?.contact_person_name || "");
  const [contactPosition, setContactPosition] = useState(company?.contact_person_position || "");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const resubmitMutation = useMutation({
    mutationFn: async () => {
      if (!company?.id) throw new Error("Company ID missing");
      const res = await api.post(`/companies/${company.id}/resubmit`, {
        name,
        business_registration_number: regNumber,
        business_registration_doc_url: docUrl || undefined,
        contact_person_name: contactName || undefined,
        contact_person_position: contactPosition || undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myCompanies"] });
      queryClient.invalidateQueries({ queryKey: ["currentEmployerCompany"] });
      setSuccessMsg("Registration resubmitted successfully. Super Admin will review your update.");
      setResubmitOpen(false);
      setErrorMsg("");
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || err.message || "Failed to resubmit company details");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Company name is required");
      return;
    }
    if (!regNumber.trim()) {
      setErrorMsg("Business registration number is required");
      return;
    }
    resubmitMutation.mutate();
  };

  if (!company) {
    return (
      <div style={{ padding: "3rem 1.5rem", maxWidth: "680px", margin: "0 auto", textAlign: "center" }}>
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            background: "rgba(255, 225, 124, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 1.5rem",
            color: "var(--color-primary-text)",
          }}
        >
          <Building2 size={32} />
        </div>
        <h2 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>
          Company Registration Required
        </h2>
        <p style={{ color: "var(--color-text-secondary)", marginBottom: "1.75rem", fontSize: "0.9375rem" }}>
          You have not registered a company yet. Register your company profile and business verification details to access the recruitment portal.
        </p>
        <Link
          to="/employer/company"
          className="btn btn-primary"
          style={{ padding: "0.75rem 1.5rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
        >
          <Building2 size={18} />
          <span>Register Company</span>
        </Link>
      </div>
    );
  }

  const isPending = company.status === "PENDING";
  const isRejected = company.status === "REJECTED";
  const isSuspended = company.status === "SUSPENDED";

  return (
    <div style={{ padding: "2.5rem 1.5rem", maxWidth: "760px", margin: "0 auto" }}>
      {/* Status Hero Card */}
      <div
        style={{
          border: `1px solid ${isRejected ? "rgba(239, 68, 68, 0.3)" : isSuspended ? "rgba(245, 158, 11, 0.3)" : "rgba(255, 225, 124, 0.4)"}`,
          borderRadius: "16px",
          background: "var(--color-surface)",
          padding: "2rem",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
          marginBottom: "1.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "1.25rem", marginBottom: "1.5rem" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              background: isRejected
                ? "rgba(239, 68, 68, 0.12)"
                : isSuspended
                ? "rgba(245, 158, 11, 0.12)"
                : "rgba(255, 225, 124, 0.25)",
              color: isRejected ? "#ef4444" : isSuspended ? "#f59e0b" : "#b45309",
            }}
          >
            {isRejected ? <ShieldAlert size={28} /> : isSuspended ? <AlertTriangle size={28} /> : <Clock size={28} />}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.375rem" }}>
              <h2 style={{ fontSize: "1.375rem", fontWeight: 700, margin: 0 }}>
                {isPending && "Verification In Progress"}
                {isRejected && "Verification Needs Attention"}
                {isSuspended && "Company Account Suspended"}
              </h2>
              <span
                style={{
                  fontSize: "0.6875rem",
                  padding: "0.25rem 0.625rem",
                  borderRadius: "999px",
                  fontWeight: 700,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  background: isRejected
                    ? "rgba(239, 68, 68, 0.15)"
                    : isSuspended
                    ? "rgba(245, 158, 11, 0.15)"
                    : "rgba(255, 225, 124, 0.35)",
                  color: isRejected ? "#dc2626" : isSuspended ? "#d97706" : "#92400e",
                }}
              >
                {company.status}
              </span>
            </div>

            <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9375rem", lineHeight: 1.5, margin: 0 }}>
              {isPending &&
                "Your company registration was submitted and is currently being verified by the Nectar Hub Super Admin team. Once approved, recruitment features (job posting, applicant pipeline, and messaging) will activate automatically."}
              {isRejected &&
                "Your company registration was reviewed and could not be approved with the current information. Please review the reason below and submit updated details."}
              {isSuspended &&
                "Your company account has been temporarily suspended by the platform administrator. Recruitment actions are paused."}
            </p>
          </div>
        </div>

        {/* Rejection Reason Notice */}
        {isRejected && company.rejection_reason && (
          <div
            style={{
              padding: "1rem 1.25rem",
              borderRadius: "10px",
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.2)",
              marginBottom: "1.5rem",
            }}
          >
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#dc2626", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
              Administrator Feedback
            </div>
            <p style={{ margin: 0, fontSize: "0.9375rem", color: "var(--color-text-primary)" }}>
              {company.rejection_reason}
            </p>
          </div>
        )}

        {/* Resubmit Success Banner */}
        {successMsg && (
          <div
            style={{
              padding: "0.875rem 1.25rem",
              borderRadius: "10px",
              background: "rgba(34, 197, 94, 0.1)",
              border: "1px solid rgba(34, 197, 94, 0.25)",
              color: "#16a34a",
              display: "flex",
              alignItems: "center",
              gap: "0.625rem",
              marginBottom: "1.25rem",
              fontSize: "0.875rem",
            }}
          >
            <CheckCircle2 size={18} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Action Button Strip */}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", borderTop: "1px solid var(--color-border)", paddingTop: "1.25rem" }}>
          {isRejected && (
            <button
              type="button"
              onClick={() => setResubmitOpen(!resubmitOpen)}
              className="btn btn-primary"
              style={{ padding: "0.625rem 1.25rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
            >
              <Send size={16} />
              <span>{resubmitOpen ? "Hide Resubmission Form" : "Resubmit Verification"}</span>
            </button>
          )}

          <Link
            to="/employer/company"
            className="btn btn-secondary"
            style={{ padding: "0.625rem 1.25rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
          >
            <Building2 size={16} />
            <span>View Company Profile</span>
          </Link>
        </div>
      </div>

      {/* Resubmission Form (Expandable) */}
      {isRejected && resubmitOpen && (
        <div
          style={{
            border: "1px solid var(--color-border)",
            borderRadius: "16px",
            background: "var(--color-surface)",
            padding: "2rem",
            boxShadow: "0 4px 18px rgba(0, 0, 0, 0.04)",
            marginBottom: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.125rem", fontWeight: 700, marginBottom: "0.5rem" }}>
            Resubmit Company for Verification
          </h3>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
            Update your legal business name and official registration details. Your updated profile will be re-queued for Super Admin review.
          </p>

          {errorMsg && (
            <div
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "8px",
                background: "rgba(239, 68, 68, 0.1)",
                color: "#ef4444",
                marginBottom: "1.25rem",
                fontSize: "0.875rem",
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                Legal Company Name *
              </label>
              <input
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                Business Registration / Tax Number (NSSF / MOC) *
              </label>
              <input
                type="text"
                className="input"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                placeholder="e.g. B-012345678"
                required
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                Certificate / Verification Document Link
              </label>
              <input
                type="url"
                className="input"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                style={{ width: "100%" }}
              />
              <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.25rem", display: "block" }}>
                Provide a publicly accessible cloud link to your business patent, certificate, or license.
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  Contact Person Name
                </label>
                <input
                  type="text"
                  className="input"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  Contact Person Position
                </label>
                <input
                  type="text"
                  className="input"
                  value={contactPosition}
                  onChange={(e) => setContactPosition(e.target.value)}
                  placeholder="e.g. HR Director, Owner"
                  style={{ width: "100%" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                onClick={() => setResubmitOpen(false)}
                className="btn btn-secondary"
                disabled={resubmitMutation.isPending}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={resubmitMutation.isPending}
                style={{ fontWeight: 700 }}
              >
                {resubmitMutation.isPending ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem" }}>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Submitting...</span>
                  </span>
                ) : (
                  <span>Submit for Review</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submitted Information Summary */}
      <div
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: "16px",
          background: "var(--color-surface)",
          padding: "1.75rem",
        }}
      >
        <h4 style={{ fontSize: "0.875rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--color-text-secondary)", marginBottom: "1.25rem" }}>
          Submitted Registration Summary
        </h4>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>Company Name</div>
            <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{company.name}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>Registration Number</div>
            <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{company.business_registration_number || "Not provided"}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>Contact Person</div>
            <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>
              {company.contact_person_name ? `${company.contact_person_name} (${company.contact_person_position || "Contact"})` : "Not provided"}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>Industry & Location</div>
            <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>
              {company.industry || "General"} — {company.city ? `${company.city}, ` : ""}{company.country || "Cambodia"}
            </div>
          </div>
          {company.business_registration_doc_url && (
            <div>
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>Verification Document</div>
              <a
                href={company.business_registration_doc_url}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: "0.875rem", color: "var(--color-primary-text)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
              >
                <span>View Document</span>
                <ExternalLink size={13} />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

