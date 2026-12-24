import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminStatCard from "../../components/AdminStatCard";
import {
  Building2,
  Users,
  Briefcase,
  FileCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Loader2,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";

interface DashboardData {
  metrics: {
    companies: {
      total: number;
      pending: number;
      active: number;
      suspended: number;
    };
    users: {
      total: number;
      job_seekers: number;
      company_admins: number;
    };
    jobs: {
      total: number;
      active: number;
      draft: number;
      closed: number;
    };
    applications: {
      total: number;
      pending: number;
    };
    reports: {
      pending: number;
    };
  };
  pending_companies: Array<{
    id: string;
    name: string;
    industry: string | null;
    city: string | null;
    createdAt: string;
    owner: {
      first_name: string;
      last_name: string;
      email: string;
      phone: string | null;
    } | null;
  }>;
  recent_companies: Array<{
    id: string;
    name: string;
    logo_url: string | null;
    industry: string | null;
    city: string | null;
    status: string;
    createdAt: string;
  }>;
  recent_jobs: Array<{
    id: string;
    title: string;
    employment_type: string;
    location: string;
    status: string;
    createdAt: string;
    Company?: {
      id: string;
      name: string;
      logo_url: string | null;
    } | null;
  }>;
  recent_audit_logs: Array<{
    id: string;
    action: string;
    description: string;
    createdAt: string;
    actor?: {
      first_name: string;
      last_name: string;
      email: string;
    } | null;
  }>;
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch } = useQuery<DashboardData>({
    queryKey: ["superAdminDashboardOverview"],
    queryFn: async () => {
      const res = await api.get("/admin/dashboard");
      return res.data.data;
    },
  });

  const metrics = data?.metrics || {
    companies: { total: 0, pending: 0, active: 0, suspended: 0 },
    users: { total: 0, job_seekers: 0, company_admins: 0 },
    jobs: { total: 0, active: 0, draft: 0, closed: 0 },
    applications: { total: 0, pending: 0 },
    reports: { pending: 0 },
  };

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        actions={
          <button
            type="button"
            onClick={() => refetch()}
            className="admin-btn admin-btn-secondary admin-btn-sm"
          >
            Refresh
          </button>
        }
      />

      {/* Moderation Alert Banner if pending reports or pending companies */}
      {(metrics.companies.pending > 0 || metrics.reports.pending > 0) && (
        <div
          style={{
            marginBottom: "1.5rem",
            padding: "0.85rem 1.25rem",
            borderRadius: "10px",
            backgroundColor: "rgba(245, 158, 11, 0.12)",
            border: "1px solid rgba(245, 158, 11, 0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <AlertTriangle size={18} style={{ color: "var(--nectar-amber)", flexShrink: 0 }} />
            <div>
              <span style={{ fontWeight: 800, fontSize: "0.875rem", color: "var(--admin-text-heading)" }}>
                Action Required
              </span>
              <p style={{ margin: "0.1rem 0 0 0", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
                {metrics.companies.pending > 0 && `${metrics.companies.pending} pending approval${metrics.companies.pending > 1 ? "s" : ""}. `}
                {metrics.reports.pending > 0 && `${metrics.reports.pending} open report${metrics.reports.pending > 1 ? "s" : ""}.`}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem" }}>
            {metrics.companies.pending > 0 && (
              <Link to="/admin/companies" className="admin-btn admin-btn-primary admin-btn-sm">
                Review
              </Link>
            )}
            {metrics.reports.pending > 0 && (
              <Link to="/admin/reports" className="admin-btn admin-btn-secondary admin-btn-sm">
                Reports
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Core Platform Metrics Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <AdminStatCard
          label="Companies"
          value={metrics.companies.total}
          subtext={`${metrics.companies.active} active • ${metrics.companies.pending} pending`}
          icon={Building2}
          accent="primary"
          onClick={() => navigate("/admin/companies")}
        />

        <AdminStatCard
          label="Active Jobs"
          value={metrics.jobs.active}
          subtext={`${metrics.jobs.total} total`}
          icon={Briefcase}
          accent="info"
          onClick={() => navigate("/admin/jobs")}
        />

        <AdminStatCard
          label="Job Seekers"
          value={metrics.users.job_seekers}
          subtext="Candidates"
          icon={Users}
          accent="success"
          onClick={() => navigate("/admin/users/job-seekers")}
        />

        <AdminStatCard
          label="Applications"
          value={metrics.applications.total}
          subtext="Total submitted"
          icon={FileCheck}
          accent="indigo"
        />
      </div>

      {/* Main Grid: Pending Approvals & Recent Marketplace Activity */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))",
          gap: "1.5rem",
          marginBottom: "1.75rem",
        }}
      >
        {/* Pending Company Approval Queue */}
        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 800, color: "var(--admin-text-heading)" }}>
              Pending Approvals
            </h3>
            <Link
              to="/admin/companies"
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "var(--nectar-sky)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.2rem",
              }}
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {isLoading ? (
            <div style={{ textAlign: "center", padding: "2rem 0" }}>
              <Loader2 size={24} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
            </div>
          ) : !data?.pending_companies || data.pending_companies.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem 1rem", color: "var(--admin-text-muted)" }}>
              <CheckCircle2 size={28} style={{ margin: "0 auto 0.4rem auto", color: "var(--nectar-success)" }} />
              <p style={{ margin: 0, fontWeight: 700, fontSize: "0.875rem" }}>No pending approvals</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {data.pending_companies.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.65rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--admin-surface-subtle)",
                    border: "1px solid var(--admin-border-subtle)",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--admin-text-heading)" }}>
                      {c.name}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", marginTop: "0.1rem" }}>
                      {c.industry || "General"} • {c.owner?.email || "No email"}
                    </div>
                  </div>
                  <Link
                    to="/admin/companies"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Published Jobs */}
        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 800, color: "var(--admin-text-heading)" }}>
              Recent Jobs
            </h3>
            <Link
              to="/admin/jobs"
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "var(--nectar-sky)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.2rem",
              }}
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {isLoading ? (
            <div style={{ textAlign: "center", padding: "2rem 0" }}>
              <Loader2 size={24} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
            </div>
          ) : !data?.recent_jobs || data.recent_jobs.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem 1rem", color: "var(--admin-text-muted)" }}>
              <Briefcase size={28} style={{ margin: "0 auto 0.4rem auto", opacity: 0.5 }} />
              <p style={{ margin: 0, fontWeight: 700, fontSize: "0.875rem" }}>No recent jobs</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {data.recent_jobs.map((job) => (
                <div
                  key={job.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.65rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--admin-surface-subtle)",
                    border: "1px solid var(--admin-border-subtle)",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--admin-text-heading)" }}>
                      {job.title}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", marginTop: "0.1rem" }}>
                      {job.Company?.name || "Independent"} • {job.location || "Remote"}
                    </div>
                  </div>
                  <span className="admin-badge admin-badge-success">
                    {job.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Administrative Activity Trail */}
      <div className="admin-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h3 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 800, color: "var(--admin-text-heading)" }}>
            Recent Activity
          </h3>
          <Link
            to="/admin/audit-logs"
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--nectar-sky)",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.2rem",
            }}
          >
            <span>View all</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {isLoading ? (
          <div style={{ textAlign: "center", padding: "2rem 0" }}>
            <Loader2 size={24} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
          </div>
        ) : !data?.recent_audit_logs || data.recent_audit_logs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "2rem 1rem", color: "var(--admin-text-muted)" }}>
            <p style={{ margin: 0, fontSize: "0.8125rem" }}>No recent activity</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {data.recent_audit_logs.map((log) => (
              <div
                key={log.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.6rem 0.85rem",
                  borderRadius: "6px",
                  backgroundColor: "var(--admin-surface-subtle)",
                  fontSize: "0.8125rem",
                  gap: "1rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
                  <span className="admin-badge admin-badge-neutral">
                    {log.action}
                  </span>
                  <span style={{ color: "var(--admin-text-body)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {log.description}
                  </span>
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--admin-text-muted)", flexShrink: 0 }}>
                  {new Date(log.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

