import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminDrawer from "../../components/AdminDrawer";
import AdminConfirmDialog from "../../components/AdminConfirmDialog";
import Pagination from "../../../components/common/Pagination";
import { useToast } from "../../../contexts/ToastContext";
import {
  Building2,
  ShieldCheck,
  ShieldAlert,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Loader2,
  Mail,
  Phone,
  Briefcase,
  Eye,
  Globe,
  MapPin,
  Edit,
  Clock,
} from "lucide-react";

interface CompanyRecord {
  id: string;
  name: string;
  description?: string;
  logo_url?: string | null;
  website?: string | null;
  location?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  industry?: string | null;
  company_size?: string | null;
  email?: string | null;
  phone?: string | null;
  status: "ACTIVE" | "PENDING" | "SUSPENDED" | "REJECTED";
  total_jobs?: number;
  published_jobs?: number;
  owner?: {
    id?: string;
    name?: string;
    first_name?: string;
    last_name?: string;
    email: string;
    phone?: string | null;
  } | null;
  created_at?: string;
}

export default function CompaniesPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  // Inspection Drawer & Edit Drawer State
  const [inspectCompany, setInspectCompany] = useState<CompanyRecord | null>(null);
  const [editCompany, setEditCompany] = useState<CompanyRecord | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<CompanyRecord>>({});

  // Confirmation Modal State (Approve / Reject / Suspend)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    company: CompanyRecord | null;
    targetStatus: "ACTIVE" | "PENDING" | "SUSPENDED" | "REJECTED";
    title: string;
    message: string;
    variant: "primary" | "danger" | "warning";
    requireReason: boolean;
  }>({
    isOpen: false,
    company: null,
    targetStatus: "ACTIVE",
    title: "",
    message: "",
    variant: "primary",
    requireReason: false,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["superAdminCompaniesList", statusFilter, search, currentPage, pageSize],
    queryFn: async () => {
      const params: Record<string, any> = {
        page: currentPage,
        limit: pageSize,
      };
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/admin/companies", { params });
      return {
        companies: (res.data?.data?.companies || []) as CompanyRecord[],
        pagination: res.data?.data?.pagination || { total: 0, totalPages: 1 },
      };
    },
  });

  const companies = data?.companies || [];
  const pagination = data?.pagination || { total: 0, totalPages: 1 };

  const handleUpdateStatus = async (
    companyId: string,
    targetStatus: "ACTIVE" | "PENDING" | "SUSPENDED" | "REJECTED",
    reason?: string
  ) => {
    setActionInProgress(companyId);
    try {
      await api.put(`/admin/companies/${companyId}/status`, {
        status: targetStatus,
        reason: reason || undefined,
      });

      if (targetStatus === "ACTIVE") {
        toast.success("Company registration approved and Company Admin role granted.");
      } else if (targetStatus === "SUSPENDED") {
        toast.success("Company suspended and all active vacancies delisted.");
      } else {
        toast.success(`Company status updated to ${targetStatus}.`);
      }

      setConfirmModal((prev) => ({ ...prev, isOpen: false, company: null }));
      setInspectCompany(null);
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update company status.");
    } finally {
      setActionInProgress(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!editCompany) return;
    setActionInProgress(editCompany.id);
    try {
      await api.put(`/admin/companies/${editCompany.id}`, editFormData);
      toast.success("Company details updated successfully.");
      setEditCompany(null);
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update company details.");
    } finally {
      setActionInProgress(null);
    }
  };

  const openApproveModal = (comp: CompanyRecord) => {
    setConfirmModal({
      isOpen: true,
      company: comp,
      targetStatus: "ACTIVE",
      title: "Approve Company",
      message: `Approve ${comp.name}? Profile will be activated and employer access granted.`,
      variant: "primary",
      requireReason: false,
    });
  };

  const openRejectModal = (comp: CompanyRecord) => {
    setConfirmModal({
      isOpen: true,
      company: comp,
      targetStatus: "REJECTED",
      title: "Reject Company",
      message: `Reject ${comp.name}? Reason will be sent to the applicant.`,
      variant: "danger",
      requireReason: true,
    });
  };

  const openSuspendModal = (comp: CompanyRecord) => {
    setConfirmModal({
      isOpen: true,
      company: comp,
      targetStatus: "SUSPENDED",
      title: "Suspend Company",
      message: `Suspend ${comp.name}? Active jobs will be delisted.`,
      variant: "danger",
      requireReason: true,
    });
  };

  const openEditDrawer = (comp: CompanyRecord) => {
    setEditCompany(comp);
    setEditFormData({
      name: comp.name,
      description: comp.description || "",
      website: comp.website || "",
      email: comp.email || "",
      phone: comp.phone || "",
      city: comp.city || "",
      country: comp.country || "Cambodia",
      industry: comp.industry || "",
      company_size: comp.company_size || "11-50",
    });
  };

  return (
    <div>
      <AdminPageHeader
        title="Companies"
        subtitle="Manage companies."
        badge={`${pagination.total || companies.length}`}
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Companies" },
        ]}
      />

      {/* Table Shell with Toolbar */}
      <div className="admin-table-shell" style={{ marginBottom: "1.5rem" }}>
        <div className="admin-table-toolbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", flex: 1, minWidth: "260px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.45rem 0.75rem",
                borderRadius: "8px",
                border: "1px solid var(--admin-border-default)",
                backgroundColor: "var(--admin-surface)",
                width: "100%",
                maxWidth: "300px",
              }}
            >
              <Search size={16} style={{ color: "var(--admin-text-muted)" }} />
              <input
                type="text"
                placeholder="Search companies..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  border: "none",
                  outline: "none",
                  backgroundColor: "transparent",
                  color: "var(--admin-text-heading)",
                  fontSize: "0.8125rem",
                  width: "100%",
                }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Filter size={15} style={{ color: "var(--admin-text-muted)" }} />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="admin-input"
                style={{ padding: "0.45rem 0.75rem" }}
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          <div style={{ fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
            Showing <strong>{companies.length}</strong> of {pagination.total || companies.length}
          </div>
        </div>

        {/* Data Table */}
        {isLoading ? (
          <div style={{ textAlign: "center", padding: "4rem 0" }}>
            <Loader2 size={32} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
            <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
              Loading...
            </p>
          </div>
        ) : isError ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
            <AlertTriangle size={32} style={{ color: "var(--nectar-danger)", margin: "0 auto 0.5rem auto" }} />
            <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load companies.</p>
            <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ marginTop: "0.5rem" }}>
              Retry
            </button>
          </div>
        ) : companies.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--admin-text-muted)" }}>
            <Building2 size={36} style={{ margin: "0 auto 0.75rem auto", opacity: 0.5 }} />
            <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9375rem" }}>No companies found</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Contact</th>
                <th>Location</th>
                <th>Status</th>
                <th>Jobs</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => {
                const ownerName = c.owner
                  ? c.owner.name || `${c.owner.first_name || ""} ${c.owner.last_name || ""}`.trim() || c.owner.email
                  : null;
                return (
                  <tr key={c.id}>
                    <td>
                      <div
                        onClick={() => setInspectCompany(c)}
                        style={{ display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer" }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "8px",
                            backgroundColor: "var(--admin-surface-hover)",
                            border: "1px solid var(--admin-border-subtle)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            overflow: "hidden",
                            flexShrink: 0,
                          }}
                        >
                          {c.logo_url ? (
                            <img src={c.logo_url} alt={c.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                          ) : (
                            <Building2 size={18} style={{ color: "var(--admin-text-muted)" }} />
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--admin-text-heading)" }}>
                            {c.name}
                          </div>
                          {c.website && (
                            <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                              {c.website.replace(/^https?:\/\//, "")}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>
                      {ownerName ? (
                        <div>
                          <div style={{ fontWeight: 600, color: "var(--admin-text-heading)" }}>
                            {ownerName}
                          </div>
                          <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                            {c.owner?.email || c.email}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: "var(--admin-text-muted)", fontSize: "0.75rem" }}>
                          {c.email || "Unassigned"}
                        </span>
                      )}
                    </td>

                    <td>
                      <div>
                        <div style={{ fontWeight: 600 }}>{c.industry || "General"}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                          {c.city || "Not specified"}
                        </div>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`admin-badge ${
                          c.status === "ACTIVE"
                            ? "admin-badge-success"
                            : c.status === "SUSPENDED"
                            ? "admin-badge-danger"
                            : "admin-badge-warning"
                        }`}
                      >
                        {c.status === "ACTIVE" ? "ACTIVE" : c.status}
                      </span>
                    </td>

                    <td>
                      <span style={{ fontWeight: 700, color: "var(--admin-text-heading)" }}>
                        {c.published_jobs || 0}
                      </span>{" "}
                      <span style={{ color: "var(--admin-text-muted)", fontSize: "0.75rem" }}>
                        / {c.total_jobs || 0}
                      </span>
                    </td>

                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                        <button
                          type="button"
                          onClick={() => setInspectCompany(c)}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          title="Inspect company application dossier"
                        >
                          <Eye size={13} />
                          <span>Inspect</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditDrawer(c)}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          title="Edit company profile"
                        >
                          <Edit size={13} />
                          <span>Edit</span>
                        </button>

                        {c.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              onClick={() => openApproveModal(c)}
                              className="admin-btn admin-btn-primary admin-btn-sm"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => openRejectModal(c)}
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              style={{ color: "var(--nectar-danger)" }}
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {c.status === "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => openSuspendModal(c)}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            style={{ color: "var(--nectar-danger)" }}
                          >
                            Suspend
                          </button>
                        )}

                        {c.status === "SUSPENDED" && (
                          <button
                            type="button"
                            onClick={() => openApproveModal(c)}
                            className="admin-btn admin-btn-primary admin-btn-sm"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages || 1}
          totalItems={pagination.total || companies.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 20, 50]}
        />
      </div>

      {/* Inspect Company Drawer */}
      <AdminDrawer
        isOpen={Boolean(inspectCompany)}
        onClose={() => setInspectCompany(null)}
        title="Company Details"
        subtitle={inspectCompany?.name}
        badge={inspectCompany?.status}
        badgeVariant={
          inspectCompany?.status === "ACTIVE"
            ? "success"
            : inspectCompany?.status === "SUSPENDED"
            ? "danger"
            : "warning"
        }
        footer={
          inspectCompany && (
            <>
              <button
                type="button"
                onClick={() => setInspectCompany(null)}
                className="admin-btn admin-btn-secondary"
              >
                Close
              </button>

              {inspectCompany.status === "PENDING" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const c = inspectCompany;
                      setInspectCompany(null);
                      openRejectModal(c);
                    }}
                    className="admin-btn admin-btn-secondary"
                    style={{ color: "var(--nectar-danger)" }}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const c = inspectCompany;
                      setInspectCompany(null);
                      openApproveModal(c);
                    }}
                    className="admin-btn admin-btn-primary"
                  >
                    Approve
                  </button>
                </>
              )}

              {inspectCompany.status === "ACTIVE" && (
                <button
                  type="button"
                  onClick={() => {
                    const c = inspectCompany;
                    setInspectCompany(null);
                    openSuspendModal(c);
                  }}
                  className="admin-btn admin-btn-secondary"
                  style={{ color: "var(--nectar-danger)" }}
                >
                  Suspend
                </button>
              )}
            </>
          )
        }
      >
        {inspectCompany && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {/* Header Lockup */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1rem",
                padding: "1rem",
                borderRadius: "10px",
                backgroundColor: "var(--admin-surface-subtle)",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "10px",
                  backgroundColor: "var(--admin-surface)",
                  border: "1px solid var(--admin-border-default)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  flexShrink: 0,
                }}
              >
                {inspectCompany.logo_url ? (
                  <img
                    src={inspectCompany.logo_url}
                    alt={inspectCompany.name}
                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                  />
                ) : (
                  <Building2 size={24} style={{ color: "var(--admin-text-muted)" }} />
                )}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 800 }}>
                  {inspectCompany.name}
                </h3>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.25rem" }}>
                  {inspectCompany.website && (
                    <a
                      href={inspectCompany.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.25rem",
                        fontSize: "0.75rem",
                        color: "var(--nectar-sky)",
                        textDecoration: "none",
                      }}
                    >
                      <Globe size={12} />
                      <span>{inspectCompany.website.replace(/^https?:\/\//, "")}</span>
                    </a>
                  )}
                  {inspectCompany.industry && (
                    <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                      • {inspectCompany.industry}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--admin-text-muted)", display: "block", marginBottom: "0.35rem" }}>
                Overview
              </span>
              <div
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--admin-surface-subtle)",
                  border: "1px solid var(--admin-border-subtle)",
                  fontSize: "0.875rem",
                  lineHeight: 1.5,
                  color: "var(--admin-text-heading)",
                }}
              >
                {inspectCompany.description || "No overview provided."}
              </div>
            </div>

            {/* Information Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div
                style={{
                  padding: "0.85rem",
                  borderRadius: "8px",
                  border: "1px solid var(--admin-border-subtle)",
                  backgroundColor: "var(--admin-surface-subtle)",
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Size
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {inspectCompany.company_size || "11-50"}
                </span>
              </div>

              <div
                style={{
                  padding: "0.85rem",
                  borderRadius: "8px",
                  border: "1px solid var(--admin-border-subtle)",
                  backgroundColor: "var(--admin-surface-subtle)",
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Jobs
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {inspectCompany.published_jobs || 0} / {inspectCompany.total_jobs || 0}
                </span>
              </div>

              <div
                style={{
                  padding: "0.85rem",
                  borderRadius: "8px",
                  border: "1px solid var(--admin-border-subtle)",
                  backgroundColor: "var(--admin-surface-subtle)",
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Location
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>
                  {inspectCompany.city ? `${inspectCompany.city}, ${inspectCompany.country || ""}` : "Not specified"}
                </span>
              </div>

              <div
                style={{
                  padding: "0.85rem",
                  borderRadius: "8px",
                  border: "1px solid var(--admin-border-subtle)",
                  backgroundColor: "var(--admin-surface-subtle)",
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Email
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.8125rem", color: "var(--admin-text-heading)" }}>
                  {inspectCompany.email || "—"}
                </span>
              </div>
            </div>

            {/* Primary Registered Owner */}
            {inspectCompany.owner && (
              <div
                style={{
                  padding: "1rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--admin-surface-subtle)",
                  border: "1px solid var(--admin-border-subtle)",
                }}
              >
                <span style={{ fontSize: "0.6875rem", fontWeight: 800, color: "var(--admin-text-muted)", display: "block", marginBottom: "0.4rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Owner / Admin
                </span>
                <div style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--admin-text-heading)" }}>
                  {inspectCompany.owner.name || `${inspectCompany.owner.first_name || ""} ${inspectCompany.owner.last_name || ""}`.trim() || inspectCompany.owner.email}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.25rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
                  <Mail size={13} />
                  <span>{inspectCompany.owner.email}</span>
                </div>
                {inspectCompany.owner.phone && (
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.25rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
                    <Phone size={13} />
                    <span>{inspectCompany.owner.phone}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </AdminDrawer>

      {/* Edit Company Drawer */}
      <AdminDrawer
        isOpen={Boolean(editCompany)}
        onClose={() => setEditCompany(null)}
        title="Edit Company"
        subtitle={editCompany?.name}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditCompany(null)}
              className="admin-btn admin-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={Boolean(actionInProgress)}
              className="admin-btn admin-btn-primary"
            >
              {actionInProgress ? <Loader2 size={14} className="admin-spin" /> : null}
              <span>Save</span>
            </button>
          </>
        }
      >
        {editCompany && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                Company Name *
              </label>
              <input
                type="text"
                value={editFormData.name || ""}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                className="admin-input"
                style={{ width: "100%" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Industry
                </label>
                <input
                  type="text"
                  value={editFormData.industry || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, industry: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Size
                </label>
                <select
                  value={editFormData.company_size || "11-50"}
                  onChange={(e) => setEditFormData({ ...editFormData, company_size: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                >
                  <option value="1-10">1-10 Employees</option>
                  <option value="11-50">11-50 Employees</option>
                  <option value="51-200">51-200 Employees</option>
                  <option value="201-500">201-500 Employees</option>
                  <option value="500+">500+ Employees</option>
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  City
                </label>
                <input
                  type="text"
                  value={editFormData.city || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Email
                </label>
                <input
                  type="email"
                  value={editFormData.email || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                Website URL
              </label>
              <input
                type="url"
                value={editFormData.website || ""}
                onChange={(e) => setEditFormData({ ...editFormData, website: e.target.value })}
                className="admin-input"
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                Company Description
              </label>
              <textarea
                value={editFormData.description || ""}
                onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                rows={4}
                className="admin-input"
                style={{ width: "100%", resize: "vertical" }}
              />
            </div>
          </div>
        )}
      </AdminDrawer>

      {/* Confirmation Dialog */}
      <AdminConfirmDialog
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false, company: null }))}
        onConfirm={(reason) => {
          if (confirmModal.company) {
            handleUpdateStatus(confirmModal.company.id, confirmModal.targetStatus, reason);
          }
        }}
        title={confirmModal.title}
        message={confirmModal.message}
        entityName={confirmModal.company?.name}
        variant={confirmModal.variant}
        requireReason={confirmModal.requireReason}
        reasonPlaceholder="Reason..."
        confirmLabel={
          confirmModal.targetStatus === "ACTIVE"
            ? "Approve"
            : confirmModal.targetStatus === "SUSPENDED"
            ? "Suspend"
            : "Reject"
        }
        isLoading={Boolean(actionInProgress)}
      />
    </div>
  );
}

