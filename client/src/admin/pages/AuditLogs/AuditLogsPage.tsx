import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminStatCard from "../../components/AdminStatCard";
import AdminDrawer from "../../components/AdminDrawer";
import Pagination from "../../../components/common/Pagination";
import {
  ScrollText,
  Search,
  Filter,
  Eye,
  Building2,
  Activity,
  Terminal,
  Loader2,
  AlertTriangle,
  Clock,
  Layers,
  Shield,
} from "lucide-react";

interface AuditLogItem {
  id: string;
  company_id: string | null;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  description: string;
  metadata: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  actor?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    avatar_url?: string | null;
  } | null;
  company?: {
    id: string;
    name: string;
    logo_url?: string | null;
  } | null;
}

export default function AuditLogsPage() {
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [inspectLog, setInspectLog] = useState<AuditLogItem | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      "superAdminAuditLogsV1",
      entityFilter,
      search,
      startDate,
      endDate,
      currentPage,
      pageSize,
    ],
    queryFn: async () => {
      const params: Record<string, any> = {
        page: currentPage,
        limit: pageSize,
      };
      if (entityFilter !== "ALL") params.entity_type = entityFilter;
      if (search.trim()) params.search = search.trim();
      if (startDate) params.from = startDate;
      if (endDate) params.to = endDate;

      const res = await api.get("/admin/audit-logs", { params });
      return {
        logs: (res.data?.data || []) as AuditLogItem[],
        pagination: res.data?.pagination || { total: 0, totalPages: 1 },
      };
    },
  });

  const logs = data?.logs || [];
  const pagination = data?.pagination || { total: 0, totalPages: 1 };

  const getActionBadge = (action: string) => {
    const isDestructive =
      action.includes("DELETE") ||
      action.includes("SUSPEND") ||
      action.includes("REJECT") ||
      action.includes("DELIST") ||
      action.includes("CANCEL");
    const isSuccess =
      action.includes("CREATE") ||
      action.includes("APPROVE") ||
      action.includes("ACTIVE") ||
      action.includes("RESOLV");

    if (isDestructive) {
      return <span className="admin-badge admin-badge-danger">{action}</span>;
    }
    if (isSuccess) {
      return <span className="admin-badge admin-badge-success">{action}</span>;
    }
    return <span className="admin-badge admin-badge-neutral">{action}</span>;
  };

  return (
    <div>
      <AdminPageHeader
        title="Audit Logs"
        subtitle="Platform activity history."
        badge={`${pagination.total || logs.length}`}
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Audit Logs" },
        ]}
      />

      <div className="admin-table-shell" style={{ marginBottom: "1.5rem" }}>
        {/* Toolbar */}
        <div className="admin-table-toolbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", flex: 1 }}>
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
                maxWidth: "280px",
              }}
            >
              <Search size={16} style={{ color: "var(--admin-text-muted)" }} />
              <input
                type="text"
                placeholder="Search logs..."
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
              <Layers size={15} style={{ color: "var(--admin-text-muted)" }} />
              <select
                value={entityFilter}
                onChange={(e) => {
                  setEntityFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="admin-input"
                style={{ padding: "0.45rem 0.75rem" }}
              >
                <option value="ALL">All Entity Types</option>
                <option value="COMPANY">Company</option>
                <option value="USER">User Account</option>
                <option value="JOB">Job Vacancy</option>
                <option value="CATEGORY">Category</option>
                <option value="MODERATIONREPORT">Moderation Report</option>
                <option value="PLATFORMSETTING">Platform Setting</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="admin-input"
                style={{ padding: "0.4rem 0.6rem", fontSize: "0.75rem" }}
              />
              <span style={{ color: "var(--admin-text-muted)", fontSize: "0.75rem" }}>—</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="admin-input"
                style={{ padding: "0.4rem 0.6rem", fontSize: "0.75rem" }}
              />
            </div>
          </div>

          <div style={{ fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
            Showing <strong>{logs.length}</strong> events
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div style={{ textAlign: "center", padding: "4rem 0" }}>
            <Loader2 size={32} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
            <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
              Loading audit trail...
            </p>
          </div>
        ) : isError ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
            <AlertTriangle size={32} style={{ color: "var(--nectar-danger)", margin: "0 auto 0.5rem auto" }} />
            <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load audit trail.</p>
            <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">
              Retry
            </button>
          </div>
        ) : logs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--admin-text-muted)" }}>
            <ScrollText size={36} style={{ margin: "0 auto 0.75rem auto", opacity: 0.5 }} />
            <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9375rem" }}>No audit events found</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Company</th>
                <th>Action</th>
                <th>Target</th>
                <th>Summary</th>
                <th>IP</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const actorName = log.actor
                  ? `${log.actor.first_name || ""} ${log.actor.last_name || ""}`.trim() || log.actor.email
                  : "Platform Automator";
                const createdDate = new Date(log.created_at);

                return (
                  <tr key={log.id}>
                    <td>
                      <div>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.8125rem", fontWeight: 700 }}>
                          {createdDate.toLocaleDateString()}
                        </div>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                          {createdDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                        </div>
                      </div>
                    </td>

                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "50%",
                            backgroundColor: "var(--admin-surface-hover)",
                            border: "1px solid var(--admin-border-subtle)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {log.actor?.first_name?.[0] || "A"}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "0.8125rem", color: "var(--admin-text-heading)" }}>
                            {actorName}
                          </div>
                          <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                            {log.actor?.email || "System"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      {log.company ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                          <Building2 size={13} style={{ color: "var(--admin-text-muted)", flexShrink: 0 }} />
                          <span style={{ fontSize: "0.8125rem" }}>{log.company.name}</span>
                        </div>
                      ) : (
                        <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>Global</span>
                      )}
                    </td>

                    <td>{getActionBadge(log.action)}</td>

                    <td>
                      <div>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>{log.entity_type}</span>
                        {log.entity_id && (
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.6875rem", color: "var(--admin-text-muted)" }}>
                            #{log.entity_id.substring(0, 8)}
                          </div>
                        )}
                      </div>
                    </td>

                    <td style={{ maxWidth: "240px" }}>
                      <div
                        style={{
                          fontSize: "0.8125rem",
                          color: "var(--admin-text-body)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                        title={log.description}
                      >
                        {log.description || "—"}
                      </div>
                    </td>

                    <td>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--admin-text-muted)" }}>
                        {log.ip_address || "127.0.0.1"}
                      </span>
                    </td>

                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => setInspectLog(log)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                      >
                        <Eye size={13} />
                        <span>Inspect</span>
                      </button>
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
          totalItems={pagination.total || logs.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          pageSizeOptions={[15, 25, 50, 100]}
        />
      </div>

      {/* Metadata Telemetry Drawer */}
      <AdminDrawer
        isOpen={Boolean(inspectLog)}
        onClose={() => setInspectLog(null)}
        title="Audit Log Details"
        subtitle={`ID: ${inspectLog?.id}`}
        badge={inspectLog?.action}
        badgeVariant="neutral"
        footer={
          <button
            type="button"
            onClick={() => setInspectLog(null)}
            className="admin-btn admin-btn-secondary"
          >
            Close
          </button>
        }
      >
        {inspectLog && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div
              style={{
                padding: "1rem",
                borderRadius: "10px",
                backgroundColor: "var(--admin-surface-subtle)",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", marginBottom: "0.25rem" }}>
                Event Description
              </div>
              <div style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--admin-text-heading)" }}>
                {inspectLog.description}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Actor Identity
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {inspectLog.actor ? `${inspectLog.actor.first_name} ${inspectLog.actor.last_name}` : "System"}
                </span>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  {inspectLog.actor?.email || "internal@nectar.local"}
                </span>
              </div>

              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                  Client IP
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.8125rem", fontFamily: "var(--font-mono)" }}>
                  {inspectLog.ip_address || "127.0.0.1"}
                </span>
              </div>
            </div>

            {inspectLog.user_agent && (
              <div style={{ padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--admin-border-subtle)", backgroundColor: "var(--admin-surface-subtle)" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block", marginBottom: "0.2rem" }}>
                  Client User-Agent
                </span>
                <span style={{ fontSize: "0.75rem", fontFamily: "var(--font-mono)", color: "var(--admin-text-body)", wordBreak: "break-all" }}>
                  {inspectLog.user_agent}
                </span>
              </div>
            )}

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                <Terminal size={15} style={{ color: "var(--admin-text-muted)" }} />
                <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Sanitized Metadata Payload
                </span>
              </div>
              <pre
                style={{
                  padding: "1rem",
                  borderRadius: "8px",
                  backgroundColor: "var(--admin-surface-subtle)",
                  border: "1px solid var(--admin-border-subtle)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.75rem",
                  color: "var(--admin-text-heading)",
                  overflowX: "auto",
                  lineHeight: 1.45,
                  margin: 0,
                }}
              >
                {JSON.stringify(inspectLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}

