import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminDrawer from "../../components/AdminDrawer";
import AdminConfirmDialog from "../../components/AdminConfirmDialog";
import Pagination from "../../../components/common/Pagination";
import { useToast } from "../../../contexts/ToastContext";
import {
  Users,
  Search,
  Filter,
  Eye,
  KeyRound,
  Shield,
  Loader2,
  AlertTriangle,
  Mail,
  Phone,
  User,
  Calendar,
} from "lucide-react";

interface UserRecord {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  createdAt: string;
  Roles?: Array<{ id: string; name: string }>;
}

export default function JobSeekersPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Inspection Drawer & Confirm Dialog
  const [inspectUser, setInspectUser] = useState<UserRecord | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    user: UserRecord | null;
    targetStatus: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  }>({
    isOpen: false,
    user: null,
    targetStatus: "SUSPENDED",
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["superAdminJobSeekers", statusFilter, search, currentPage, pageSize],
    queryFn: async () => {
      const params: Record<string, any> = {
        type: "JOB_SEEKER",
        page: currentPage,
        limit: pageSize,
      };
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/admin/users", { params });
      return {
        users: (res.data?.data?.users || []) as UserRecord[],
        pagination: res.data?.data?.pagination || { total: 0, totalPages: 1 },
      };
    },
  });

  const users = data?.users || [];
  const pagination = data?.pagination || { total: 0, totalPages: 1 };

  const handleUpdateStatus = async (userId: string, status: "ACTIVE" | "INACTIVE" | "SUSPENDED", reason?: string) => {
    setUpdatingId(userId);
    try {
      await api.put(`/admin/users/${userId}/status`, { status, reason });
      toast.success(`Account status updated to ${status}.`);
      setConfirmModal({ isOpen: false, user: null, targetStatus: "SUSPENDED" });
      setInspectUser(null);
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update account status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResetPassword = async (userRecord: UserRecord) => {
    try {
      await api.post(`/admin/users/${userRecord.id}/reset-password`);
      toast.success(`Password reset link sent to ${userRecord.email}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to send the password reset link.");
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Job Seekers"
        subtitle="Manage job seekers."
        badge={`${pagination.total || users.length}`}
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Job Seekers" },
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
                placeholder="Search candidates..."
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
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          <div style={{ fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
            Showing <strong>{users.length}</strong> of {pagination.total || users.length} accounts
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div style={{ textAlign: "center", padding: "4rem 0" }}>
            <Loader2 size={32} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
            <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
              Loading job seekers...
            </p>
          </div>
        ) : isError ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
            <AlertTriangle size={32} style={{ color: "var(--nectar-danger)", margin: "0 auto 0.5rem auto" }} />
            <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load users.</p>
            <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--admin-text-muted)" }}>
            <Users size={36} style={{ margin: "0 auto 0.75rem auto", opacity: 0.5 }} />
            <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9375rem" }}>No candidates found</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Joined</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email;
                return (
                  <tr key={u.id}>
                    <td>
                      <div
                        onClick={() => setInspectUser(u)}
                        style={{ display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer" }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "50%",
                            backgroundColor: "var(--admin-surface-hover)",
                            border: "1px solid var(--admin-border-subtle)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: "0.8125rem",
                            flexShrink: 0,
                          }}
                        >
                          {u.avatar_url ? (
                            <img src={u.avatar_url} alt={fullName} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                          ) : (
                            u.first_name?.[0] || "C"
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--admin-text-heading)" }}>
                            {fullName}
                          </div>
                          <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span style={{ fontSize: "0.8125rem", color: "var(--admin-text-body)" }}>
                        {u.phone || "—"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`admin-badge ${
                          u.status === "ACTIVE"
                            ? "admin-badge-success"
                            : u.status === "SUSPENDED"
                            ? "admin-badge-danger"
                            : "admin-badge-neutral"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>

                    <td style={{ color: "var(--admin-text-muted)", fontSize: "0.8125rem", fontFamily: "var(--font-mono)" }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>

                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                        <button
                          type="button"
                          onClick={() => setInspectUser(u)}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          title="Inspect account"
                        >
                          <Eye size={13} />
                          <span>Inspect</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleResetPassword(u)}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          title="Send secure password reset"
                        >
                          <KeyRound size={13} />
                          <span>Reset</span>
                        </button>

                        {u.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                isOpen: true,
                                user: u,
                                targetStatus: "SUSPENDED",
                              })
                            }
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            style={{ color: "var(--nectar-danger)" }}
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                isOpen: true,
                                user: u,
                                targetStatus: "ACTIVE",
                              })
                            }
                            className="admin-btn admin-btn-primary admin-btn-sm"
                          >
                            Activate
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

        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages || 1}
          totalItems={pagination.total || users.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 15, 25, 50]}
        />
      </div>

      {/* Inspect User Drawer */}
      <AdminDrawer
        isOpen={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        title="Job Seeker Details"
        subtitle={inspectUser ? `${inspectUser.first_name} ${inspectUser.last_name}` : undefined}
        badge={inspectUser?.status}
        badgeVariant={
          inspectUser?.status === "ACTIVE"
            ? "success"
            : inspectUser?.status === "SUSPENDED"
            ? "danger"
            : "neutral"
        }
        footer={
          inspectUser && (
            <>
              <button
                type="button"
                onClick={() => setInspectUser(null)}
                className="admin-btn admin-btn-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleResetPassword(inspectUser)}
                className="admin-btn admin-btn-secondary"
              >
                <KeyRound size={14} />
                <span>Reset Password</span>
              </button>
              {inspectUser.status === "ACTIVE" ? (
                <button
                  type="button"
                  onClick={() => {
                    const u = inspectUser;
                    setInspectUser(null);
                    setConfirmModal({ isOpen: true, user: u, targetStatus: "SUSPENDED" });
                  }}
                  className="admin-btn admin-btn-secondary"
                  style={{ color: "var(--nectar-danger)" }}
                >
                  Suspend Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const u = inspectUser;
                    setInspectUser(null);
                    setConfirmModal({ isOpen: true, user: u, targetStatus: "ACTIVE" });
                  }}
                  className="admin-btn admin-btn-primary"
                >
                  Activate Account
                </button>
              )}
            </>
          )
        }
      >
        {inspectUser && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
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
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  backgroundColor: "var(--nectar-brand-soft)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "1.125rem",
                  color: "var(--admin-text-heading)",
                }}
              >
                {inspectUser.first_name?.[0] || "C"}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 800 }}>
                  {inspectUser.first_name} {inspectUser.last_name}
                </h3>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginTop: "0.2rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
                  <Mail size={13} />
                  <span>{inspectUser.email}</span>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Role Classification
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>JOB_SEEKER</span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Account Status
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>{inspectUser.status}</span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Phone Contact
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{inspectUser.phone || "Not recorded"}</span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Member Since
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.8125rem", fontFamily: "var(--font-mono)" }}>
                  {new Date(inspectUser.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        )}
      </AdminDrawer>

      {/* Confirmation Dialog */}
      <AdminConfirmDialog
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false, user: null }))}
        onConfirm={(reason) => {
          if (confirmModal.user) {
            handleUpdateStatus(confirmModal.user.id, confirmModal.targetStatus, reason);
          }
        }}
        title={confirmModal.targetStatus === "ACTIVE" ? "Activate Account" : "Suspend Account"}
        message={
          confirmModal.targetStatus === "ACTIVE"
            ? `Activate account for ${confirmModal.user?.email}?`
            : `Suspend account for ${confirmModal.user?.email}?`
        }
        entityName={confirmModal.user?.email}
        variant={confirmModal.targetStatus === "ACTIVE" ? "primary" : "danger"}
        requireReason={confirmModal.targetStatus === "SUSPENDED"}
        reasonPlaceholder="Reason for suspension..."
        confirmLabel={confirmModal.targetStatus === "ACTIVE" ? "Activate" : "Suspend"}
        isLoading={Boolean(updatingId)}
      />
    </div>
  );
}

