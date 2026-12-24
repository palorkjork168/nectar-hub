import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminStatCard from "../../components/AdminStatCard";
import {
  BarChart3,
  TrendingUp,
  Building2,
  Users,
  Briefcase,
  FileCheck,
  Loader2,
  AlertTriangle,
  PieChart,
} from "lucide-react";

export default function AnalyticsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["superAdminAnalyticsV1"],
    queryFn: async () => {
      const res = await api.get("/admin/dashboard");
      return res.data?.data;
    },
  });

  const metrics = data?.metrics || {
    companies: { total: 0, pending: 0, active: 0, suspended: 0 },
    users: { total: 0, job_seekers: 0, company_admins: 0 },
    jobs: { total: 0, active: 0, draft: 0, closed: 0 },
    applications: { total: 0, pending: 0 },
    reports: { pending: 0 },
  };

  const totalJobs = metrics.jobs.total || 1;
  const activePercent = Math.round((metrics.jobs.active / totalJobs) * 100);
  const draftPercent = Math.round((metrics.jobs.draft / totalJobs) * 100);
  const closedPercent = Math.round((metrics.jobs.closed / totalJobs) * 100);

  const totalUsers = metrics.users.total || 1;
  const seekerPercent = Math.round((metrics.users.job_seekers / totalUsers) * 100);
  const employerPercent = Math.round((metrics.users.company_admins / totalUsers) * 100);

  return (
    <div>
      <AdminPageHeader
        title="Analytics"
        subtitle="Platform metrics."
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Analytics" },
        ]}
      />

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
          <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load analytics.</p>
          <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">
            Retry
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Top Metrics */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "1rem",
            }}
          >
            <AdminStatCard
              label="Job Seekers"
              value={metrics.users.job_seekers}
              subtext={`${seekerPercent}% of users`}
              icon={Users}
              accent="primary"
            />
            <AdminStatCard
              label="Companies"
              value={metrics.companies.total}
              subtext={`${metrics.companies.active} active`}
              icon={Building2}
              accent="info"
            />
            <AdminStatCard
              label="Active Jobs"
              value={metrics.jobs.active}
              subtext={`${activePercent}% of total`}
              icon={Briefcase}
              accent="success"
            />
            <AdminStatCard
              label="Applications"
              value={metrics.applications.total}
              subtext="Total submitted"
              icon={FileCheck}
              accent="indigo"
            />
          </div>

          {/* Breakdown Distributions */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(360px, 100%), 1fr))",
              gap: "1.5rem",
            }}
          >
            {/* Vacancy Lifecycle Distribution */}
            <div className="admin-card">
              <h3 style={{ margin: "0 0 1rem 0", fontSize: "0.9375rem", fontWeight: 800 }}>
                Job Statuses
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", marginBottom: "0.35rem" }}>
                    <span style={{ fontWeight: 600 }}>Published</span>
                    <span style={{ fontWeight: 700 }}>{metrics.jobs.active} ({activePercent}%)</span>
                  </div>
                  <div style={{ width: "100%", height: "8px", borderRadius: "999px", backgroundColor: "var(--admin-surface-hover)", overflow: "hidden" }}>
                    <div style={{ width: `${activePercent}%`, height: "100%", backgroundColor: "var(--nectar-success)" }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", marginBottom: "0.35rem" }}>
                    <span style={{ fontWeight: 600 }}>Draft</span>
                    <span style={{ fontWeight: 700 }}>{metrics.jobs.draft} ({draftPercent}%)</span>
                  </div>
                  <div style={{ width: "100%", height: "8px", borderRadius: "999px", backgroundColor: "var(--admin-surface-hover)", overflow: "hidden" }}>
                    <div style={{ width: `${draftPercent}%`, height: "100%", backgroundColor: "var(--nectar-amber)" }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", marginBottom: "0.35rem" }}>
                    <span style={{ fontWeight: 600 }}>Closed</span>
                    <span style={{ fontWeight: 700 }}>{metrics.jobs.closed} ({closedPercent}%)</span>
                  </div>
                  <div style={{ width: "100%", height: "8px", borderRadius: "999px", backgroundColor: "var(--admin-surface-hover)", overflow: "hidden" }}>
                    <div style={{ width: `${closedPercent}%`, height: "100%", backgroundColor: "var(--admin-border-strong)" }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Account Role Distribution */}
            <div className="admin-card">
              <h3 style={{ margin: "0 0 1rem 0", fontSize: "0.9375rem", fontWeight: 800 }}>
                Users
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", marginBottom: "0.35rem" }}>
                    <span style={{ fontWeight: 600 }}>Job Seekers</span>
                    <span style={{ fontWeight: 700 }}>{metrics.users.job_seekers} ({seekerPercent}%)</span>
                  </div>
                  <div style={{ width: "100%", height: "8px", borderRadius: "999px", backgroundColor: "var(--admin-surface-hover)", overflow: "hidden" }}>
                    <div style={{ width: `${seekerPercent}%`, height: "100%", backgroundColor: "var(--nectar-brand)" }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", marginBottom: "0.35rem" }}>
                    <span style={{ fontWeight: 600 }}>Company Admins</span>
                    <span style={{ fontWeight: 700 }}>{metrics.users.company_admins} ({employerPercent}%)</span>
                  </div>
                  <div style={{ width: "100%", height: "8px", borderRadius: "999px", backgroundColor: "var(--admin-surface-hover)", overflow: "hidden" }}>
                    <div style={{ width: `${employerPercent}%`, height: "100%", backgroundColor: "var(--nectar-sky)" }} />
                  </div>
                </div>

                <div
                  style={{
                    padding: "0.75rem 0.85rem",
                    borderRadius: "8px",
                    backgroundColor: "var(--admin-surface-subtle)",
                    border: "1px solid var(--admin-border-subtle)",
                    marginTop: "0.25rem",
                  }}
                >
                  <span style={{ fontSize: "0.75rem", color: "var(--admin-text-muted)", display: "block" }}>
                    Applications / Active Job
                  </span>
                  <span style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--admin-text-heading)" }}>
                    {metrics.jobs.active > 0
                      ? `${(metrics.applications.total / metrics.jobs.active).toFixed(1)}`
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

