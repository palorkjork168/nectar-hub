import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminDrawer from "../../components/AdminDrawer";
import { useToast } from "../../../contexts/ToastContext";
import {
  Flag,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Eye,
  Building2,
  Briefcase,
  User,
  ShieldAlert,
} from "lucide-react";

interface ReportRecord {
  id: string;
  reporter_id: string | null;
  entity_type: "JOB" | "COMPANY" | "USER";
  entity_id: string;
  reason: string;
  status: "PENDING" | "INVESTIGATING" | "RESOLVED" | "DISMISSED";
  investigation_notes: string | null;
  action_taken: string | null;
  resolved_by: string | null;
  createdAt: string;
}

export default function ReportsPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [inspectReport, setInspectReport] = useState<ReportRecord | null>(null);
  const [investigationNotes, setInvestigationNotes] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const { data: reports = [], isLoading, isError, refetch } = useQuery<ReportRecord[]>({
    queryKey: ["superAdminReports", statusFilter, typeFilter],
    queryFn: async () => {
      const params: Record<string, any> = {};
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (typeFilter !== "ALL") params.entity_type = typeFilter;
      const res = await api.get("/admin/reports", { params });
      return res.data.data || [];
    },
  });

  const handleUpdateReport = async (
    status: "INVESTIGATING" | "RESOLVED" | "DISMISSED",
    actionTaken?: string
  ) => {
    if (!inspectReport) return;
    setIsUpdating(true);
    try {
      await api.patch(`/admin/reports/${inspectReport.id}`, {
        status,
        investigation_notes: investigationNotes || undefined,
        action_taken: actionTaken || undefined,
      });
      toast.success(`Report status updated to ${status}.`);
      setInspectReport(null);
      setInvestigationNotes("");
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update report.");
    } finally {
      setIsUpdating(false);
    }
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case "COMPANY":
        return <Building2 size={15} />;
      case "JOB":
        return <Briefcase size={15} />;
      case "USER":
      default:
        return <User size={15} />;
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Reports"
        subtitle="Review reported listings and accounts."
        badge={`${reports.length}`}
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Reports" },
        ]}
      />

      <div className="admin-table-shell" style={{ marginBottom: "1.5rem" }}>
        {/* Toolbar */}
        <div className="admin-table-toolbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Filter size={15} style={{ color: "var(--admin-text-muted)" }} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="admin-input"
                style={{ padding: "0.45rem 0.75rem" }}
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="INVESTIGATING">Investigating</option>
                <option value="RESOLVED">Resolved</option>
                <option value="DISMISSED">Dismissed</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="admin-input"
                style={{ padding: "0.45rem 0.75rem" }}
              >
                <option value="ALL">All Entities</option>
                <option value="JOB">Job</option>
                <option value="COMPANY">Company</option>
                <option value="USER">User</option>
              </select>
            </div>
          </div>

          <div style={{ fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
            Showing <strong>{reports.length}</strong> reports
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div style={{ textAlign: "center", padding: "4rem 0" }}>
            <Loader2 size={32} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
            <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
              Loading moderation reports...
            </p>
          </div>
        ) : isError ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
            <AlertTriangle size={32} style={{ color: "var(--nectar-danger)", margin: "0 auto 0.5rem auto" }} />
            <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load reports.</p>
            <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">
              Retry
            </button>
          </div>
        ) : reports.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--admin-text-muted)" }}>
            <CheckCircle2 size={36} style={{ margin: "0 auto 0.75rem auto", color: "var(--nectar-success)" }} />
            <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9375rem" }}>No reports found</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Target</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Date</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontWeight: 700 }}>
                      {getEntityIcon(r.entity_type)}
                      <span>{r.entity_type}</span>
                    </div>
                  </td>

                  <td>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                      #{r.entity_id.substring(0, 8)}
                    </span>
                  </td>

                  <td style={{ maxWidth: "260px" }}>
                    <div
                      style={{
                        fontSize: "0.8125rem",
                        color: "var(--admin-text-heading)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={r.reason}
                    >
                      {r.reason}
                    </div>
                  </td>

                  <td>
                    <span
                      className={`admin-badge ${
                        r.status === "PENDING"
                          ? "admin-badge-warning"
                          : r.status === "RESOLVED"
                          ? "admin-badge-success"
                          : r.status === "INVESTIGATING"
                          ? "admin-badge-primary"
                          : "admin-badge-neutral"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>

                  <td style={{ color: "var(--admin-text-muted)", fontSize: "0.8125rem", fontFamily: "var(--font-mono)" }}>
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>

                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setInspectReport(r);
                        setInvestigationNotes(r.investigation_notes || "");
                      }}
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                    >
                      <Eye size={13} />
                      <span>Investigate</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Investigation Drawer */}
      <AdminDrawer
        isOpen={Boolean(inspectReport)}
        onClose={() => setInspectReport(null)}
        title="Report Details"
        subtitle={`Report #${inspectReport?.id?.substring(0, 8).toUpperCase()}`}
        badge={inspectReport?.status}
        badgeVariant={
          inspectReport?.status === "PENDING"
            ? "warning"
            : inspectReport?.status === "RESOLVED"
            ? "success"
            : "neutral"
        }
        footer={
          inspectReport && (
            <>
              <button
                type="button"
                onClick={() => setInspectReport(null)}
                className="admin-btn admin-btn-secondary"
              >
                Close
              </button>
              {inspectReport.status !== "DISMISSED" && (
                <button
                  type="button"
                  onClick={() => handleUpdateReport("DISMISSED", "Dismissed")}
                  disabled={isUpdating}
                  className="admin-btn admin-btn-secondary"
                >
                  Dismiss
                </button>
              )}
              {inspectReport.status !== "RESOLVED" && (
                <button
                  type="button"
                  onClick={() => handleUpdateReport("RESOLVED", "Sanction applied")}
                  disabled={isUpdating}
                  className="admin-btn admin-btn-primary"
                >
                  Resolve
                </button>
              )}
            </>
          )
        }
      >
        {inspectReport && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div
              style={{
                padding: "1rem",
                borderRadius: "10px",
                backgroundColor: "var(--admin-surface-subtle)",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                <ShieldAlert size={18} style={{ color: "var(--nectar-danger)" }} />
                <span style={{ fontWeight: 800, fontSize: "0.9375rem" }}>
                  Violation Claim: {inspectReport.entity_type} Flagged
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "0.875rem", lineHeight: 1.5, color: "var(--admin-text-heading)" }}>
                {inspectReport.reason}
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Entity Type
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>{inspectReport.entity_type}</span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Target ID
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.8125rem", fontFamily: "var(--font-mono)" }}>
                  {inspectReport.entity_id}
                </span>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                Super Admin Investigation Notes
              </label>
              <textarea
                value={investigationNotes}
                onChange={(e) => setInvestigationNotes(e.target.value)}
                placeholder="Record factual investigation findings, review actions, and moderation decisions..."
                rows={4}
                className="admin-input"
                style={{ width: "100%", resize: "vertical" }}
              />
            </div>

            {inspectReport.action_taken && (
              <div style={{ padding: "0.85rem", borderRadius: "8px", backgroundColor: "var(--admin-surface-subtle)", border: "1px solid var(--admin-border-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Previous Action Taken
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{inspectReport.action_taken}</span>
              </div>
            )}
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}

