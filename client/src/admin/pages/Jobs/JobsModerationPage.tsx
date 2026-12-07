import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminDrawer from "../../components/AdminDrawer";
import AdminConfirmDialog from "../../components/AdminConfirmDialog";
import Pagination from "../../../components/common/Pagination";
import { useToast } from "../../../contexts/ToastContext";
import {
  Briefcase,
  Search,
  Filter,
  Eye,
  Building2,
  MapPin,
  DollarSign,
  Loader2,
  AlertTriangle,
  Users,
} from "lucide-react";

interface JobRecord {
  id: string;
  title: string;
  description?: string;
  requirements?: string;
  responsibilities?: string;
  department?: string;
  location?: string;
  employment_type: string;
  experience_level?: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  is_remote?: boolean;
  status: "PUBLISHED" | "DRAFT" | "CLOSED";
  created_at: string;
  createdAt?: string;
  Company?: {
    id: string;
    name: string;
    logo_url?: string | null;
    city?: string | null;
    country?: string | null;
    industry?: string | null;
  } | null;
  applicant_count?: number;
}

export default function JobsModerationPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Drawer and confirmation dialog state
  const [inspectJob, setInspectJob] = useState<JobRecord | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    job: JobRecord | null;
    targetStatus: "PUBLISHED" | "CLOSED";
  }>({
    isOpen: false,
    job: null,
    targetStatus: "CLOSED",
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["superAdminJobsList", statusFilter, typeFilter, search, currentPage, pageSize],
    queryFn: async () => {
      const params: Record<string, any> = {
        page: currentPage,
        limit: pageSize,
      };
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (typeFilter !== "ALL") params.employment_type = typeFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/admin/jobs", { params });
      return {
        jobs: (res.data?.data?.jobs || []) as JobRecord[],
        pagination: res.data?.data?.pagination || { total: 0, totalPages: 1 },
      };
    },
  });

  const jobs = data?.jobs || [];
  const pagination = data?.pagination || { total: 0, totalPages: 1 };

  const handleUpdateJobStatus = async (jobId: string, status: "PUBLISHED" | "CLOSED", reason?: string) => {
    setUpdatingId(jobId);
    try {
      await api.put(`/admin/jobs/${jobId}/status`, { status, reason });
      toast.success(
        status === "CLOSED"
          ? "Job listing delisted and closed from public marketplace."
          : "Job listing restored and published to marketplace."
      );
      setConfirmModal({ isOpen: false, job: null, targetStatus: "CLOSED" });
      setInspectJob(null);
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update job status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Jobs"
        subtitle="Moderate jobs."
        badge={`${pagination.total || jobs.length}`}
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Jobs" },
        ]}
      />

      <div className="admin-table-shell" style={{ marginBottom: "1.5rem" }}>
        {/* Toolbar */}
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
                placeholder="Search jobs..."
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
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="CLOSED">Closed / Delisted</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="admin-input"
                style={{ padding: "0.45rem 0.75rem" }}
              >
                <option value="ALL">All Types</option>
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="FREELANCE">Freelance</option>
              </select>
            </div>
          </div>

          <div style={{ fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
            Showing <strong>{jobs.length}</strong> of {pagination.total || jobs.length} listings
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div style={{ textAlign: "center", padding: "4rem 0" }}>
            <Loader2 size={32} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
            <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
              Loading job postings...
            </p>
          </div>
        ) : isError ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
            <AlertTriangle size={32} style={{ color: "var(--nectar-danger)", margin: "0 auto 0.5rem auto" }} />
            <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load jobs.</p>
            <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">
              Retry
            </button>
          </div>
        ) : jobs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--admin-text-muted)" }}>
            <Briefcase size={36} style={{ margin: "0 auto 0.75rem auto", opacity: 0.5 }} />
            <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9375rem" }}>No job postings found</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Job</th>
                <th>Type</th>
                <th>Location</th>
                <th>Status</th>
                <th>Applicants</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td>
                    <div
                      onClick={() => setInspectJob(job)}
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
                          flexShrink: 0,
                        }}
                      >
                        <Briefcase size={18} style={{ color: "var(--admin-text-muted)" }} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--admin-text-heading)" }}>
                          {job.title}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                          <Building2 size={12} />
                          <span>{job.Company?.name || "Independent"}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        padding: "0.2rem 0.55rem",
                        borderRadius: "6px",
                        backgroundColor: "var(--admin-surface-hover)",
                        color: "var(--admin-text-body)",
                        border: "1px solid var(--admin-border-subtle)",
                      }}
                    >
                      {job.employment_type?.replace("_", " ") || "FULL TIME"}
                    </span>
                  </td>

                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.8125rem", color: "var(--admin-text-body)" }}>
                      <MapPin size={13} style={{ color: "var(--admin-text-muted)" }} />
                      <span>{job.location || "Remote"}</span>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`admin-badge ${
                        job.status === "PUBLISHED"
                          ? "admin-badge-success"
                          : job.status === "CLOSED"
                          ? "admin-badge-danger"
                          : "admin-badge-neutral"
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>

                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <Users size={14} style={{ color: "var(--admin-text-muted)" }} />
                      <span style={{ fontWeight: 700, fontSize: "0.8125rem" }}>
                        {job.applicant_count || 0}
                      </span>
                    </div>
                  </td>

                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: "0.35rem" }}>
                      <button
                        type="button"
                        onClick={() => setInspectJob(job)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="Inspect listing details"
                      >
                        <Eye size={13} />
                        <span>Inspect</span>
                      </button>

                      {job.status === "PUBLISHED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmModal({
                              isOpen: true,
                              job,
                              targetStatus: "CLOSED",
                            })
                          }
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          style={{ color: "var(--nectar-danger)" }}
                        >
                          Delist
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmModal({
                              isOpen: true,
                              job,
                              targetStatus: "PUBLISHED",
                            })
                          }
                          className="admin-btn admin-btn-primary admin-btn-sm"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages || 1}
          totalItems={pagination.total || jobs.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 15, 25, 50]}
        />
      </div>

      {/* Inspect Job Drawer */}
      <AdminDrawer
        isOpen={Boolean(inspectJob)}
        onClose={() => setInspectJob(null)}
        title="Job Details"
        subtitle={inspectJob?.title}
        badge={inspectJob?.status}
        badgeVariant={
          inspectJob?.status === "PUBLISHED"
            ? "success"
            : inspectJob?.status === "CLOSED"
            ? "danger"
            : "neutral"
        }
        footer={
          inspectJob && (
            <>
              <button
                type="button"
                onClick={() => setInspectJob(null)}
                className="admin-btn admin-btn-secondary"
              >
                Close
              </button>
              {inspectJob.status === "PUBLISHED" ? (
                <button
                  type="button"
                  onClick={() => {
                    const j = inspectJob;
                    setInspectJob(null);
                    setConfirmModal({ isOpen: true, job: j, targetStatus: "CLOSED" });
                  }}
                  className="admin-btn admin-btn-secondary"
                  style={{ color: "var(--nectar-danger)" }}
                >
                  Delist
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const j = inspectJob;
                    setInspectJob(null);
                    setConfirmModal({ isOpen: true, job: j, targetStatus: "PUBLISHED" });
                  }}
                  className="admin-btn admin-btn-primary"
                >
                  Publish
                </button>
              )}
            </>
          )
        }
      >
        {inspectJob && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div
              style={{
                padding: "1rem",
                borderRadius: "10px",
                backgroundColor: "var(--admin-surface-subtle)",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 800 }}>
                {inspectJob.title}
              </h3>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.35rem" }}>
                <Building2 size={13} style={{ color: "var(--admin-text-muted)" }} />
                <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>
                  {inspectJob.Company?.name || "Independent Organization"}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Employment Type
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {inspectJob.employment_type?.replace("_", " ") || "FULL TIME"}
                </span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Workplace Location
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {inspectJob.location || "Remote"}
                </span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Salary Range
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {inspectJob.salary_min
                    ? `$${Number(inspectJob.salary_min).toLocaleString()} - $${Number(inspectJob.salary_max || inspectJob.salary_min).toLocaleString()}`
                    : "Negotiable / Competitive"}
                </span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Submissions
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {inspectJob.applicant_count || 0} Candidates
                </span>
              </div>
            </div>

            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--admin-text-muted)", display: "block", marginBottom: "0.35rem" }}>
                Job Description
              </span>
              <div
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--admin-surface-subtle)",
                  border: "1px solid var(--admin-border-subtle)",
                  fontSize: "0.875rem",
                  lineHeight: 1.5,
                  whiteSpace: "pre-line",
                }}
              >
                {inspectJob.description || "No description provided."}
              </div>
            </div>

            {inspectJob.requirements && (
              <div>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--admin-text-muted)", display: "block", marginBottom: "0.35rem" }}>
                  Requirements
                </span>
                <div
                  style={{
                    padding: "0.85rem 1rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--admin-surface-subtle)",
                    border: "1px solid var(--admin-border-subtle)",
                    fontSize: "0.875rem",
                    lineHeight: 1.5,
                    whiteSpace: "pre-line",
                  }}
                >
                  {inspectJob.requirements}
                </div>
              </div>
            )}
          </div>
        )}
      </AdminDrawer>

      {/* Confirmation Dialog */}
      <AdminConfirmDialog
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false, job: null }))}
        onConfirm={(reason) => {
          if (confirmModal.job) {
            handleUpdateJobStatus(confirmModal.job.id, confirmModal.targetStatus, reason);
          }
        }}
        title={confirmModal.targetStatus === "CLOSED" ? "Delist Job" : "Publish Job"}
        message={
          confirmModal.targetStatus === "CLOSED"
            ? `Delist "${confirmModal.job?.title}" from the marketplace?`
            : `Publish "${confirmModal.job?.title}" to the marketplace?`
        }
        entityName={confirmModal.job?.title}
        variant={confirmModal.targetStatus === "CLOSED" ? "danger" : "primary"}
        requireReason={confirmModal.targetStatus === "CLOSED"}
        reasonPlaceholder="Reason for delisting..."
        confirmLabel={confirmModal.targetStatus === "CLOSED" ? "Delist" : "Publish"}
        isLoading={Boolean(updatingId)}
      />
    </div>
  );
}

