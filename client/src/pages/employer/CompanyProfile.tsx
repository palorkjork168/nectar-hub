import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useEmployerCompany } from "../../contexts/EmployerCompanyContext";
import type { Company, GetMyCompaniesResponse, CompanySize } from "../../types/job";
import {
  Building2,
  Globe,
  Mail,
  Phone,
  MapPin,
  Users,
  Edit3,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Send,
  FileText,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import Modal from "../../components/common/Modal";
import { useToast } from "../../contexts/ToastContext";

const COMPANY_SIZES: CompanySize[] = ["1-10", "11-50", "51-200", "201-500", "500+"];

export default function CompanyProfile() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { company, isApproved, isLoading } = useEmployerCompany();
  const { refreshUser } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [resubmitModalOpen, setResubmitModalOpen] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Cambodia");
  const [industry, setIndustry] = useState("");
  const [companySize, setCompanySize] = useState<CompanySize | "">("11-50");
  const [regNumber, setRegNumber] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPosition, setContactPosition] = useState("");
  const [formError, setFormError] = useState("");

  const resetForm = () => {
    setName("");
    setDescription("");
    setWebsite("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setCountry("Cambodia");
    setIndustry("");
    setCompanySize("11-50");
    setRegNumber("");
    setDocUrl("");
    setContactName("");
    setContactPosition("");
    setFormError("");
    setModalOpen(false);
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (comp: Company) => {
    setName(comp.name);
    setDescription(comp.description || "");
    setWebsite(comp.website || "");
    setEmail(comp.email || "");
    setPhone(comp.phone || "");
    setAddress(comp.address || "");
    setCity(comp.city || "");
    setCountry(comp.country || "Cambodia");
    setIndustry(comp.industry || "");
    setCompanySize(comp.company_size || "11-50");
    setRegNumber(comp.business_registration_number || "");
    setDocUrl(comp.business_registration_doc_url || "");
    setContactName(comp.contact_person_name || "");
    setContactPosition(comp.contact_person_position || "");
    setFormError("");
    setModalOpen(true);
  };

  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post("/companies", payload);
      return res.data;
    },
    onSuccess: async () => {
      // The server has just made this account an employer
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ["currentEmployerCompany"] });
      queryClient.invalidateQueries({ queryKey: ["myCompanies"] });
      toast.success("Company registered. Submitted for verification.");
      resetForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || "Failed to register company");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: any) => {
      if (!company?.id) throw new Error("No company");
      const res = await api.put(`/companies/${company.id}`, payload);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["currentEmployerCompany"] });
      queryClient.invalidateQueries({ queryKey: ["myCompanies"] });
      if (data.data?.requiresReVerification) {
        toast.info("Sensitive fields modified. Company status set to PENDING for re-verification.");
      } else {
        toast.success("Company profile updated successfully!");
      }
      resetForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || "Failed to update company");
    },
  });

  const resubmitMutation = useMutation({
    mutationFn: async (payload: any) => {
      if (!company?.id) throw new Error("No company");
      const res = await api.post(`/companies/${company.id}/resubmit`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentEmployerCompany"] });
      queryClient.invalidateQueries({ queryKey: ["myCompanies"] });
      toast.success("Company resubmitted for verification!");
      setResubmitModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to resubmit");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setFormError("Company name must be at least 2 characters");
      return;
    }

    const payload: any = {
      name: name.trim(),
      description: description.trim() || undefined,
      website: website.trim() || undefined,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      city: city.trim() || undefined,
      country: country.trim() || "Cambodia",
      industry: industry.trim() || undefined,
      company_size: companySize || undefined,
      business_registration_number: regNumber.trim() || undefined,
      business_registration_doc_url: docUrl.trim() || undefined,
      contact_person_name: contactName.trim() || undefined,
      contact_person_position: contactPosition.trim() || undefined,
    };

    if (company) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const isNameOrRegChanged =
    company &&
    (name.trim() !== company.name ||
      regNumber.trim() !== (company.business_registration_number || ""));

  return (
    <div className="dashboard-content-wrap fade-in" style={{ padding: "1.75rem", maxWidth: "980px", margin: "0 auto" }}>
      {/* Header */}
      <div className="dashboard-header-block" style={{ marginBottom: "1.5rem" }}>
        <div>
          <BackButton />
          <h1 className="dashboard-title" style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0.5rem 0 0.25rem" }}>
            Company Profile
          </h1>
          <p className="dashboard-subtitle" style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
            Manage organization credentials, business verification, and brand presentation.
          </p>
        </div>

        {company && (
          <button
            type="button"
            onClick={() => openEditModal(company)}
            className="btn btn-primary"
            style={{
              fontWeight: 700,
              fontSize: "0.8125rem",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              backgroundColor: "var(--color-primary, #ffe17c)",
              color: "#111827",
            }}
          >
            <Edit3 size={15} />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <div style={{ textAlign: "center", padding: "4rem 1.5rem" }}>
          <Loader2 className="animate-spin" size={24} style={{ color: "var(--color-primary-text)", margin: "0 auto" }} />
          <div style={{ marginTop: "0.5rem", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
            Loading company profile...
          </div>
        </div>
      ) : !company ? (
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "16px",
            padding: "3.5rem 1.5rem",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "14px",
              background: "rgba(255, 225, 124, 0.2)",
              color: "#111827",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 1.25rem",
            }}
          >
            <Building2 size={30} />
          </div>
          <h3 style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 0.5rem" }}>
            Register Your Company
          </h3>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.875rem", maxWidth: "420px", margin: "0 auto 1.5rem" }}>
            Register your company details and business registration number to initiate verification and unlock recruitment tools.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn btn-primary"
            style={{ fontWeight: 700 }}
          >
            <Plus size={16} /> Register Company
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Status Alert Banner */}
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderRadius: "14px",
              background:
                company.status === "ACTIVE"
                  ? "rgba(34, 197, 94, 0.08)"
                  : company.status === "REJECTED"
                  ? "rgba(239, 68, 68, 0.08)"
                  : "rgba(245, 158, 11, 0.08)",
              border: `1px solid ${
                company.status === "ACTIVE"
                  ? "rgba(34, 197, 94, 0.25)"
                  : company.status === "REJECTED"
                  ? "rgba(239, 68, 68, 0.25)"
                  : "rgba(245, 158, 11, 0.25)"
              }`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
              {company.status === "ACTIVE" ? (
                <ShieldCheck size={24} style={{ color: "#16a34a" }} />
              ) : company.status === "REJECTED" ? (
                <AlertCircle size={24} style={{ color: "#dc2626" }} />
              ) : (
                <AlertTriangle size={24} style={{ color: "#d97706" }} />
              )}
              <div>
                <strong style={{ fontSize: "0.9375rem" }}>
                  Verification Status: {company.status}
                </strong>
                <div style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", marginTop: "0.15rem" }}>
                  {company.status === "ACTIVE" && "Your company is verified and in good standing across the Nectar Hub marketplace."}
                  {company.status === "PENDING" && "Your profile was submitted for review. Recruitment tools will activate once approved."}
                  {company.status === "REJECTED" && `Verification feedback: ${company.rejection_reason || "Details required update"}.`}
                  {company.status === "SUSPENDED" && "Account suspended. Please contact platform administration."}
                </div>
              </div>
            </div>

            {company.status === "REJECTED" && (
              <button
                type="button"
                onClick={() => setResubmitModalOpen(true)}
                className="btn btn-primary"
                style={{ fontSize: "0.8125rem", padding: "0.4rem 0.85rem", fontWeight: 700 }}
              >
                <Send size={14} />
                <span>Resubmit Now</span>
              </button>
            )}
          </div>

          {/* Profile Overview Card */}
          <div
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "14px",
              padding: "1.75rem",
            }}
          >
            <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start", marginBottom: "1.5rem" }}>
              <div
                style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "12px",
                  background: "var(--color-bg-secondary, rgba(0,0,0,0.04))",
                  border: "1px solid var(--color-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {company.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <h2 style={{ fontSize: "1.375rem", fontWeight: 800, margin: "0 0 0.35rem" }}>
                  {company.name}
                </h2>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", fontSize: "0.8125rem", color: "var(--color-text-secondary)", flexWrap: "wrap" }}>
                  <span>{company.industry || "General Industry"}</span>
                  <span>•</span>
                  <span>{company.city ? `${company.city}, ` : ""}{company.country || "Cambodia"}</span>
                  <span>•</span>
                  <span>{company.company_size || "11-50"} Employees</span>
                </div>
              </div>
            </div>

            {company.description && (
              <p style={{ fontSize: "0.9375rem", lineHeight: 1.6, color: "var(--color-text-primary)", margin: "0 0 1.5rem" }}>
                {company.description}
              </p>
            )}

            {/* Business Registration Details Grid */}
            <div
              style={{
                borderTop: "1px solid var(--color-border)",
                paddingTop: "1.25rem",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "1.25rem",
                fontSize: "0.875rem",
              }}
            >
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>
                  Registration / Tax ID
                </div>
                <div style={{ fontWeight: 700 }}>
                  {company.business_registration_number || "Not specified"}
                </div>
              </div>

              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>
                  Primary Contact Person
                </div>
                <div style={{ fontWeight: 700 }}>
                  {company.contact_person_name
                    ? `${company.contact_person_name} (${company.contact_person_position || "Contact"})`
                    : "Not specified"}
                </div>
              </div>

              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>
                  Official Email & Phone
                </div>
                <div style={{ fontWeight: 600 }}>
                  {company.email || "No email"} • {company.phone || "No phone"}
                </div>
              </div>

              {company.website && (
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>
                    Company Website
                  </div>
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "var(--color-primary-text)", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                  >
                    <span>{company.website.replace(/^https?:\/\//, "")}</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}

              {company.business_registration_doc_url && (
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>
                    Registration Document
                  </div>
                  <a
                    href={company.business_registration_doc_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "var(--color-primary-text)", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                  >
                    <span>View Official Document</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit / Create Company Modal */}
      {modalOpen && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={company ? "Edit Company Profile" : "Register Company Profile"}
        >
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem", padding: "0.5rem 0" }}>
            {/* Warning if name or reg number being edited on existing company */}
            {company && (
              <div
                style={{
                  padding: "0.75rem 1rem",
                  borderRadius: "8px",
                  background: "rgba(245, 158, 11, 0.1)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  color: "#d97706",
                  fontSize: "0.8125rem",
                  lineHeight: 1.4,
                }}
              >
                <strong>Important:</strong> Changing legal company name or business registration number will reset company status to <strong>PENDING</strong> and require Super Admin re-verification.
              </div>
            )}

            {formError && (
              <div style={{ padding: "0.6rem 0.8rem", borderRadius: "6px", background: "rgba(239, 68, 68, 0.1)", color: "#dc2626", fontSize: "0.8125rem" }}>
                {formError}
              </div>
            )}

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                Company Name *
              </label>
              <input
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{ width: "100%", height: "38px" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Business Registration ID *
                </label>
                <input
                  type="text"
                  className="input"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  placeholder="e.g. B-012345678"
                  required={!company}
                  minLength={2}
                  style={{ width: "100%", height: "38px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Industry *
                </label>
                <input
                  type="text"
                  className="input"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  required={!company}
                  minLength={2}
                  placeholder="e.g. Technology, Finance"
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  City
                </label>
                <input
                  type="text"
                  className="input"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Phnom Penh"
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Country
                </label>
                <input
                  type="text"
                  className="input"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Contact Person Name
                </label>
                <input
                  type="text"
                  className="input"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Contact Person Position
                </label>
                <input
                  type="text"
                  className="input"
                  value={contactPosition}
                  onChange={(e) => setContactPosition(e.target.value)}
                  placeholder="e.g. Head of Talent"
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                Company Website
              </label>
              <input
                type="url"
                className="input"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                style={{ width: "100%", height: "38px" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                Company Description
              </label>
              <textarea
                className="input"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ width: "100%", padding: "0.5rem", fontSize: "0.8125rem" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={updateMutation.isPending || createMutation.isPending}
                style={{ fontWeight: 700 }}
              >
                {updateMutation.isPending || createMutation.isPending ? "Saving..." : "Save Company"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Resubmit Verification Modal */}
      {resubmitModalOpen && (
        <Modal
          isOpen={resubmitModalOpen}
          onClose={() => setResubmitModalOpen(false)}
          title="Resubmit Verification"
        >
          <div style={{ padding: "0.5rem 0" }}>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", marginBottom: "1rem" }}>
              Update your legal registration number or attach proof documents to request re-evaluation from Super Admin.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.25rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Registration Number *
                </label>
                <input
                  type="text"
                  className="input"
                  defaultValue={company?.business_registration_number || ""}
                  id="resubmitRegNumber"
                  style={{ width: "100%", height: "38px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Document URL
                </label>
                <input
                  type="url"
                  className="input"
                  defaultValue={company?.business_registration_doc_url || ""}
                  id="resubmitDocUrl"
                  placeholder="https://..."
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => setResubmitModalOpen(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const regEl = document.getElementById("resubmitRegNumber") as HTMLInputElement;
                  const docEl = document.getElementById("resubmitDocUrl") as HTMLInputElement;
                  resubmitMutation.mutate({
                    business_registration_number: regEl.value,
                    business_registration_doc_url: docEl.value || undefined,
                  });
                }}
                className="btn btn-primary"
                disabled={resubmitMutation.isPending}
                style={{ fontWeight: 700 }}
              >
                {resubmitMutation.isPending ? "Submitting..." : "Resubmit for Review"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
