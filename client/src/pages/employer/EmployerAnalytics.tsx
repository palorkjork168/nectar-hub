import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../services/api";
import { useEmployerCompany } from "../../contexts/EmployerCompanyContext";
import { useToast } from "../../contexts/ToastContext";
import {
  Users,
  Briefcase,
  UserCheck,
  Calendar,
  Clock,
  AlertCircle,
  Download,
  TrendingUp,
  Percent,
  CheckCircle2,
  Filter,
  Loader2,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import { SkeletonCard } from "../../components/common/Skeleton";
import { TrendChart } from "../../components/analytics/TrendChart";
import { BarChart } from "../../components/analytics/BarChart";

const formatRate = (rate?: number | null) => (rate == null ? "–" : `${rate}%`);

export default function EmployerAnalytics() {
  const toast = useToast();
  const { company, isApproved } = useEmployerCompany();

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 86400000).toISOString().split("T")[0];

  const [from, setFrom] = useState<string>(thirtyDaysAgo);
  const [to, setTo] = useState<string>(todayStr);
  const [isExporting, setIsExporting] = useState(false);

  // Fetch company analytics overview
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["companyAnalytics", company?.id, from, to],
    queryFn: async () => {
      if (!company?.id) return null;
      const res = await api.get(`/analytics/company/${company.id}/overview?from=${from}&to=${to}`);
      return res.data?.data;
    },
    enabled: Boolean(company?.id) && isApproved,
    staleTime: 60 * 1000,
  });

  const handleExportCsv = async () => {
    if (!company?.id) return;
    try {
      setIsExporting(true);
      const res = await api.get(`/analytics/company/${company.id}/recruitment/export?from=${from}&to=${to}`, {
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `recruitment-report-${company.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success("Recruitment report exported successfully");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to export report");
    } finally {
      setIsExporting(false);
    }
  };

  const funnel = data?.funnel || {
    applications: 0,
    reviewing: 0,
    interview: 0,
    accepted: 0,
    hired: 0,
    conversionRates: {},
  };

  const overview = data?.overview || {
    jobsTotal: 0,
    jobsPublished: 0,
    applicationsTotal: 0,
    interviewsTotal: 0,
    hiresTotal: 0,
  };

  const jobsPerformance = data?.topJobs || [];
  const recruitmentTrends = data?.recruitmentTrends || [];

  return (
    <div className="dashboard-content-wrap fade-in" style={{ padding: "1.75rem" }}>
      {/* Header */}
      <div className="dashboard-header-block" style={{ marginBottom: "1.5rem" }}>
        <div>
          <BackButton />
          <h1 className="dashboard-title" style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0.5rem 0 0.25rem" }}>
            Recruitment Analytics
          </h1>
          <p className="dashboard-subtitle" style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
            Inbound candidate funnels, stage conversion metrics, and job performance.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
          {/* Aggregated CSV Export */}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting || !isApproved}
            className="btn btn-secondary"
            style={{
              fontSize: "0.8125rem",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              padding: "0.45rem 0.95rem",
            }}
          >
            {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            <span>Export Report (CSV)</span>
          </button>
        </div>
      </div>

      {/* Date Range Selector */}
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "12px",
          padding: "0.875rem 1.25rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => {
              const d = new Date();
              d.setDate(d.getDate() - 7);
              setFrom(d.toISOString().split("T")[0]);
              setTo(todayStr);
            }}
            className="btn btn-secondary"
            style={{ fontSize: "0.75rem", padding: "0.3rem 0.75rem" }}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => {
              const d = new Date();
              d.setDate(d.getDate() - 30);
              setFrom(d.toISOString().split("T")[0]);
              setTo(todayStr);
            }}
            className="btn btn-secondary"
            style={{ fontSize: "0.75rem", padding: "0.3rem 0.75rem" }}
          >
            Last 30 Days
          </button>
          <button
            type="button"
            onClick={() => {
              const d = new Date();
              d.setDate(d.getDate() - 90);
              setFrom(d.toISOString().split("T")[0]);
              setTo(todayStr);
            }}
            className="btn btn-secondary"
            style={{ fontSize: "0.75rem", padding: "0.3rem 0.75rem" }}
          >
            Last 90 Days
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem", fontSize: "0.8125rem" }}>
          <span>From:</span>
          <input
            type="date"
            className="input"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            style={{ height: "32px", fontSize: "0.75rem" }}
          />
          <span>To:</span>
          <input
            type="date"
            className="input"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            style={{ height: "32px", fontSize: "0.75rem" }}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="nectar-stat-grid" style={{ marginBottom: "1.75rem" }}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <>
          {/* Key KPI Cards */}
          <div className="nectar-stat-grid" style={{ marginBottom: "1.75rem" }}>
            <div className="nectar-stat-card">
              <div className="nectar-stat-top">
                <span className="nectar-stat-label">Active Jobs</span>
                <div className="nectar-stat-icon-wrap" style={{ background: "rgba(255, 225, 124, 0.2)", color: "#111827" }}>
                  <Briefcase size={20} />
                </div>
              </div>
              <div className="nectar-stat-val">{overview.jobsPublished || 0}</div>
              <div className="nectar-stat-meta" style={{ color: "var(--color-text-secondary)" }}>
                <span>{overview.jobsTotal || 0} total listings</span>
              </div>
            </div>

            <div className="nectar-stat-card">
              <div className="nectar-stat-top">
                <span className="nectar-stat-label">Total Applications</span>
                <div className="nectar-stat-icon-wrap" style={{ background: "rgba(124, 58, 237, 0.1)", color: "#7c3aed" }}>
                  <Users size={20} />
                </div>
              </div>
              <div className="nectar-stat-val">{funnel.applications || overview.applicationsTotal || 0}</div>
              <div className="nectar-stat-meta" style={{ color: "#7c3aed" }}>
                <span>In selected date period</span>
              </div>
            </div>

            <div className="nectar-stat-card">
              <div className="nectar-stat-top">
                <span className="nectar-stat-label">Interviews Conducted</span>
                <div className="nectar-stat-icon-wrap" style={{ background: "rgba(37, 99, 235, 0.1)", color: "#2563eb" }}>
                  <Calendar size={20} />
                </div>
              </div>
              <div className="nectar-stat-val">{funnel.interview || overview.interviewsTotal || 0}</div>
              <div className="nectar-stat-meta" style={{ color: "#2563eb" }}>
                <span>
                  {formatRate(funnel.conversionRates?.reviewToInterviewRate)} review-to-interview
                </span>
              </div>
            </div>

            <div className="nectar-stat-card">
              <div className="nectar-stat-top">
                <span className="nectar-stat-label">Hires & Offers</span>
                <div className="nectar-stat-icon-wrap" style={{ background: "rgba(34, 197, 94, 0.1)", color: "#16a34a" }}>
                  <UserCheck size={20} />
                </div>
              </div>
              <div className="nectar-stat-val">{funnel.hired || overview.hiresTotal || 0}</div>
              <div className="nectar-stat-meta" style={{ color: "#16a34a" }}>
                <span>
                  {formatRate(funnel.conversionRates?.overallConversionRate)} overall conversion
                </span>
              </div>
            </div>
          </div>

          {/* Recruitment Funnel Visual */}
          <div
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "14px",
              padding: "1.75rem",
              marginBottom: "1.75rem",
            }}
          >
            <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 0.35rem" }}>
              Recruitment Conversion Funnel
            </h3>
            <p style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", margin: "0 0 1.5rem" }}>
              Progression from initial application through screening, interview, and offer stages.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem" }}>
              <div style={{ padding: "1rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>1. Applied</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0.35rem 0" }}>{funnel.applications || 0}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>Base (100%)</div>
              </div>

              <div style={{ padding: "1rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>2. Reviewing</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0.35rem 0", color: "#d97706" }}>{funnel.reviewing || 0}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                  {formatRate(funnel.conversionRates?.applicationToReviewRate)}
                </div>
              </div>

              <div style={{ padding: "1rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#2563eb", textTransform: "uppercase" }}>3. Interview</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0.35rem 0", color: "#2563eb" }}>{funnel.interview || 0}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                  {formatRate(funnel.conversionRates?.reviewToInterviewRate)}
                </div>
              </div>

              <div style={{ padding: "1rem", borderRadius: "10px", background: "rgba(34, 197, 94, 0.06)", border: "1px solid rgba(34, 197, 94, 0.25)" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#16a34a", textTransform: "uppercase" }}>4. Hired / Offered</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0.35rem 0", color: "#16a34a" }}>{funnel.hired || 0}</div>
                <div style={{ fontSize: "0.75rem", color: "#16a34a", fontWeight: 600 }}>
                  {formatRate(funnel.conversionRates?.overallConversionRate)} overall
                </div>
              </div>
            </div>
          </div>

          {/* Job Performance Breakdown Table */}
          <div
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "14px",
              padding: "1.5rem",
              overflow: "hidden",
            }}
          >
            <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 0.25rem" }}>
              Job Performance Breakdown
            </h3>
            <p style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", margin: "0 0 1.25rem" }}>
              Aggregated applicant volumes and conversion rates per job posting.
            </p>

            <div className="table-container" style={{ margin: 0 }}>
              <table className="table" style={{ width: "100%" }}>
                <thead>
                  <tr style={{ background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", borderBottom: "1px solid var(--color-border)" }}>
                    <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>Job Title</th>
                    <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>Status</th>
                    <th style={{ padding: "0.75rem 1rem", textAlign: "center", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>Applications</th>
                    <th style={{ padding: "0.75rem 1rem", textAlign: "center", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>Interviews</th>
                    <th style={{ padding: "0.75rem 1rem", textAlign: "center", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>Hired</th>
                    <th style={{ padding: "0.75rem 1rem", textAlign: "right", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>Conversion</th>
                  </tr>
                </thead>
                <tbody>
                  {jobsPerformance.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--color-text-muted)" }}>
                        No job performance records found for this period.
                      </td>
                    </tr>
                  ) : (
                    jobsPerformance.map((job: any) => (
                      <tr key={job.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                        <td style={{ padding: "0.875rem 1rem", fontWeight: 700 }}>
                          {job.title}
                        </td>
                        <td style={{ padding: "0.875rem 1rem" }}>
                          <span
                            style={{
                              fontSize: "0.6875rem",
                              fontWeight: 700,
                              padding: "0.2rem 0.5rem",
                              borderRadius: "4px",
                              background: job.status === "PUBLISHED" ? "rgba(34, 197, 94, 0.1)" : "rgba(107, 114, 128, 0.1)",
                              color: job.status === "PUBLISHED" ? "#16a34a" : "#4b5563",
                            }}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td style={{ padding: "0.875rem 1rem", textAlign: "center", fontWeight: 600 }}>
                          {job.applicationCount || 0}
                        </td>
                        <td style={{ padding: "0.875rem 1rem", textAlign: "center", fontWeight: 600 }}>
                          {job.interviewCount || 0}
                        </td>
                        <td style={{ padding: "0.875rem 1rem", textAlign: "center", fontWeight: 600, color: "#16a34a" }}>
                          {job.hireCount || 0}
                        </td>
                        <td style={{ padding: "0.875rem 1rem", textAlign: "right", fontWeight: 700 }}>
                          {job.conversionRate !== null && job.conversionRate !== undefined ? `${job.conversionRate}%` : "0.0%"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
