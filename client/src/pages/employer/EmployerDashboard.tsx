import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useEmployerCompany } from "../../contexts/EmployerCompanyContext";
import type { Job, GetMyJobsResponse } from "../../types/job";
import {
  Briefcase,
  Users,
  CheckCircle2,
  Clock,
  PlusCircle,
  Building2,
  ArrowRight,
  AlertTriangle,
  Calendar,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  Video,
} from "lucide-react";
import { SkeletonStatCard } from "../../components/common/Skeleton";

export default function EmployerDashboard() {
  const { user } = useAuth();
  const { company, isApproved, isLoading: companyLoading } = useEmployerCompany();

  const jobsQuery = useQuery<Job[]>({
    queryKey: ["myJobs"],
    queryFn: async () => {
      const res = await api.get<GetMyJobsResponse>("/jobs/my");
      return res.data?.data?.jobs || [];
    },
    staleTime: 60 * 1000,
    enabled: isApproved,
  });

  const interviewsQuery = useQuery<any[]>({
    queryKey: ["employerInterviews", "upcoming"],
    queryFn: async () => {
      const res = await api.get("/interviews/employer/my?upcoming=true");
      return res.data?.data?.interviews || [];
    },
    staleTime: 60 * 1000,
    enabled: isApproved,
  });

  const messagesQuery = useQuery<any[]>({
    queryKey: ["employerConversations"],
    queryFn: async () => {
      const res = await api.get("/messages/conversations");
      return res.data?.data?.conversations || [];
    },
    staleTime: 60 * 1000,
    enabled: isApproved,
  });

  const jobs = jobsQuery.data || [];
  const upcomingInterviews = interviewsQuery.data || [];
  const conversations = messagesQuery.data || [];

  const totalJobs = jobs.length;
  const publishedJobs = jobs.filter((j) => j.status === "PUBLISHED" && !j.is_expired).length;
  const pausedJobs = jobs.filter((j) => j.status === "PAUSED").length;

  const allApplications = jobs.flatMap((j) => j.Applications || []);
  const totalApplicants = allApplications.length;
  const reviewingApplicants = allApplications.filter((a) => a.status === "REVIEWING" || a.status === "PENDING" || a.status === "APPLIED").length;
  const shortlistedApplicants = allApplications.filter((a) => a.status === "SHORTLISTED").length;
  const interviewApplicants = allApplications.filter((a) => a.status === "INTERVIEW").length;
  const hiredApplicants = allApplications.filter((a) => a.status === "HIRED" || a.status === "ACCEPTED" || a.status === "OFFERED").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PUBLISHED":
        return (
          <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(34, 197, 94, 0.12)", color: "#16a34a" }}>
            Published
          </span>
        );
      case "PAUSED":
        return (
          <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(245, 158, 11, 0.12)", color: "#d97706" }}>
            Paused
          </span>
        );
      case "DRAFT":
        return (
          <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(107, 114, 128, 0.12)", color: "#6b7280" }}>
            Draft
          </span>
        );
      case "CLOSED":
        return (
          <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(239, 68, 68, 0.12)", color: "#dc2626" }}>
            Closed
          </span>
        );
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
  };

  return (
    <div className="dashboard-content-wrap fade-in" style={{ padding: "1.75rem" }}>
      {/* Header Block */}
      <div className="dashboard-header-block" style={{ marginBottom: "1.75rem" }}>
        <div>
          <div className="dashboard-pill-badge" style={{ marginBottom: "0.5rem" }}>
            <span className="dashboard-yellow-dot" />
            <span>RECRUITMENT OVERVIEW</span>
          </div>
          <h1 className="dashboard-title" style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0 0 0.375rem" }}>
            {company?.name ? `${company.name}` : `Welcome back, ${user?.first_name || "Admin"}`}
          </h1>
          <p className="dashboard-subtitle" style={{ fontSize: "0.9375rem", color: "var(--color-text-secondary)", margin: 0 }}>
            {isApproved
              ? "Track active openings, candidate progression, and upcoming interviews."
              : "Company account status and recruitment management."}
          </p>
        </div>

        <div className="dashboard-actions-cluster" style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          {isApproved ? (
            <Link
              to="/employer/jobs/new"
              className="btn btn-primary"
              style={{
                padding: "0.55rem 1.15rem",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                backgroundColor: "var(--color-primary, #ffe17c)",
                color: "#111827",
              }}
            >
              <PlusCircle size={16} />
              <span>Post a Job</span>
            </Link>
          ) : (
            <Link to="/employer/company" className="btn btn-secondary">
              <Building2 size={16} />
              <span>Verification Status</span>
            </Link>
          )}
        </div>
      </div>

      {/* Unapproved Company Notice Banner */}
      {!companyLoading && !isApproved && (
        <div
          style={{
            padding: "1.25rem 1.5rem",
            backgroundColor: company?.status === "REJECTED" ? "rgba(239, 68, 68, 0.08)" : "rgba(245, 158, 11, 0.08)",
            border: `1px solid ${company?.status === "REJECTED" ? "rgba(239, 68, 68, 0.3)" : "rgba(245, 158, 11, 0.3)"}`,
            borderRadius: "14px",
            marginBottom: "1.75rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
            <AlertTriangle
              size={24}
              style={{ color: company?.status === "REJECTED" ? "#ef4444" : "#d97706", flexShrink: 0 }}
            />
            <div>
              <strong style={{ color: "var(--color-text-primary)", fontSize: "0.9375rem" }}>
                {company?.status === "PENDING" && "Company Verification Pending"}
                {company?.status === "REJECTED" && "Company Verification Needs Resubmission"}
                {company?.status === "SUSPENDED" && "Company Account Suspended"}
                {!company && "Company Registration Required"}
              </strong>
              <div style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", marginTop: "0.2rem" }}>
                {company?.status === "PENDING" && "Super Admin is currently verifying your business registration. Recruitment features unlock upon approval."}
                {company?.status === "REJECTED" && `Reason: ${company.rejection_reason || "Details required update"}. Click to resubmit.`}
                {company?.status === "SUSPENDED" && "Account suspended. Please contact platform support."}
                {!company && "Register your company details to begin posting jobs and hiring."}
              </div>
            </div>
          </div>
          <Link
            to="/employer/company"
            className="btn btn-secondary"
            style={{ fontWeight: 600, fontSize: "0.8125rem" }}
          >
            <span>{company?.status === "REJECTED" ? "Resubmit Details" : "View Profile"}</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="nectar-stat-grid" style={{ marginBottom: "1.75rem" }}>
        {/* Active Jobs */}
        <Link to="/employer/jobs" className="nectar-stat-card" style={{ textDecoration: "none" }}>
          <div className="nectar-stat-top">
            <span className="nectar-stat-label">Active Jobs</span>
            <div
              className="nectar-stat-icon-wrap"
              style={{ backgroundColor: "rgba(255, 225, 124, 0.2)", color: "#111827" }}
            >
              <Briefcase size={20} />
            </div>
          </div>
          <div className="nectar-stat-val">{publishedJobs}</div>
          <div className="nectar-stat-meta" style={{ color: "var(--color-text-secondary)" }}>
            <span>{totalJobs} total postings</span>
            <ArrowRight size={13} />
          </div>
        </Link>

        {/* Total Candidates */}
        <Link to="/employer/applicants" className="nectar-stat-card" style={{ textDecoration: "none" }}>
          <div className="nectar-stat-top">
            <span className="nectar-stat-label">Candidates</span>
            <div
              className="nectar-stat-icon-wrap"
              style={{ backgroundColor: "rgba(124, 58, 237, 0.1)", color: "#7c3aed" }}
            >
              <Users size={20} />
            </div>
          </div>
          <div className="nectar-stat-val">{totalApplicants}</div>
          <div className="nectar-stat-meta" style={{ color: "#7c3aed" }}>
            <span>{reviewingApplicants} awaiting review</span>
            <ArrowRight size={13} />
          </div>
        </Link>

        {/* Scheduled Interviews */}
        <Link to="/employer/interviews" className="nectar-stat-card" style={{ textDecoration: "none" }}>
          <div className="nectar-stat-top">
            <span className="nectar-stat-label">Interviews</span>
            <div
              className="nectar-stat-icon-wrap"
              style={{ backgroundColor: "rgba(37, 99, 235, 0.1)", color: "#2563eb" }}
            >
              <Calendar size={20} />
            </div>
          </div>
          <div className="nectar-stat-val">{upcomingInterviews.length}</div>
          <div className="nectar-stat-meta" style={{ color: "#2563eb" }}>
            <span>Upcoming sessions</span>
            <ArrowRight size={13} />
          </div>
        </Link>

        {/* Conversations */}
        <Link to="/employer/messages" className="nectar-stat-card" style={{ textDecoration: "none" }}>
          <div className="nectar-stat-top">
            <span className="nectar-stat-label">Messages</span>
            <div
              className="nectar-stat-icon-wrap"
              style={{ backgroundColor: "rgba(16, 185, 129, 0.1)", color: "#10b981" }}
            >
              <MessageSquare size={20} />
            </div>
          </div>
          <div className="nectar-stat-val">{conversations.length}</div>
          <div className="nectar-stat-meta" style={{ color: "#10b981" }}>
            <span>Candidate threads</span>
            <ArrowRight size={13} />
          </div>
        </Link>
      </div>

      {/* Recruitment Pipeline Funnel Summary */}
      <div
        className="nectar-card"
        style={{
          padding: "1.5rem",
          borderRadius: "14px",
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          marginBottom: "1.75rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <div>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 0.25rem" }}>
              Recruitment Funnel
            </h3>
            <p style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", margin: 0 }}>
              Active candidates across hiring pipeline stages
            </p>
          </div>
          <Link
            to="/employer/applicants"
            style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--color-primary-text)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
          >
            <span>View Board</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.75rem" }}>
          <div style={{ padding: "0.875rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
            <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>Applied</div>
            <div style={{ fontSize: "1.375rem", fontWeight: 800, margin: "0.25rem 0" }}>{totalApplicants}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>100% of pipeline</div>
          </div>

          <div style={{ padding: "0.875rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
            <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>Reviewing</div>
            <div style={{ fontSize: "1.375rem", fontWeight: 800, margin: "0.25rem 0", color: "#d97706" }}>{reviewingApplicants}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
              {totalApplicants > 0 ? `${Math.round((reviewingApplicants / totalApplicants) * 100)}%` : "0%"}
            </div>
          </div>

          <div style={{ padding: "0.875rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
            <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#7c3aed", textTransform: "uppercase" }}>Shortlisted</div>
            <div style={{ fontSize: "1.375rem", fontWeight: 800, margin: "0.25rem 0", color: "#7c3aed" }}>{shortlistedApplicants}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
              {totalApplicants > 0 ? `${Math.round((shortlistedApplicants / totalApplicants) * 100)}%` : "0%"}
            </div>
          </div>

          <div style={{ padding: "0.875rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
            <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#2563eb", textTransform: "uppercase" }}>Interview</div>
            <div style={{ fontSize: "1.375rem", fontWeight: 800, margin: "0.25rem 0", color: "#2563eb" }}>{interviewApplicants}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
              {totalApplicants > 0 ? `${Math.round((interviewApplicants / totalApplicants) * 100)}%` : "0%"}
            </div>
          </div>

          <div style={{ padding: "0.875rem", borderRadius: "10px", background: "rgba(34, 197, 94, 0.06)", border: "1px solid rgba(34, 197, 94, 0.2)" }}>
            <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#16a34a", textTransform: "uppercase" }}>Hired / Offered</div>
            <div style={{ fontSize: "1.375rem", fontWeight: 800, margin: "0.25rem 0", color: "#16a34a" }}>{hiredApplicants}</div>
            <div style={{ fontSize: "0.75rem", color: "#16a34a", fontWeight: 600 }}>
              {totalApplicants > 0 ? `${Math.round((hiredApplicants / totalApplicants) * 100)}% conversion` : "0%"}
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Active Jobs & Upcoming Interviews */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(360px, 100%), 1fr))", gap: "1.5rem" }}>
        {/* Active Jobs */}
        <div
          className="nectar-card"
          style={{
            padding: "1.5rem",
            borderRadius: "14px",
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: 0 }}>Recent Job Postings</h3>
            <Link
              to="/employer/jobs"
              style={{ fontSize: "0.8125rem", color: "var(--color-primary-text)", textDecoration: "none", fontWeight: 600 }}
            >
              View all
            </Link>
          </div>

          {jobs.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--color-text-secondary)" }}>
              <Briefcase size={32} style={{ margin: "0 auto 0.75rem", opacity: 0.4 }} />
              <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>No job postings yet</div>
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
                Create your first job listing to attract candidates.
              </div>
              {isApproved && (
                <Link
                  to="/employer/jobs/new"
                  className="btn btn-primary"
                  style={{ marginTop: "1rem", fontSize: "0.8125rem", padding: "0.45rem 1rem", fontWeight: 700 }}
                >
                  Create Job
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {jobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  style={{
                    padding: "0.875rem",
                    borderRadius: "10px",
                    border: "1px solid var(--color-border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <Link
                        to={`/employer/jobs/${job.id}/applicants`}
                        style={{
                          fontSize: "0.875rem",
                          fontWeight: 700,
                          color: "var(--color-text-primary)",
                          textDecoration: "none",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {job.title}
                      </Link>
                      {getStatusBadge(job.status)}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
                      {job.department || "General"} • {job.location} • {job.employment_type?.replace("_", " ")}
                    </div>
                  </div>

                  <Link
                    to={`/employer/jobs/${job.id}/applicants`}
                    style={{
                      padding: "0.35rem 0.65rem",
                      borderRadius: "6px",
                      background: "var(--color-bg-secondary, rgba(0,0,0,0.03))",
                      border: "1px solid var(--color-border)",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: "var(--color-text-primary)",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.3rem",
                      flexShrink: 0,
                    }}
                  >
                    <span>{job.Applications?.length || 0}</span>
                    <Users size={12} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Interviews */}
        <div
          className="nectar-card"
          style={{
            padding: "1.5rem",
            borderRadius: "14px",
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: 0 }}>Upcoming Interviews</h3>
            <Link
              to="/employer/interviews"
              style={{ fontSize: "0.8125rem", color: "var(--color-primary-text)", textDecoration: "none", fontWeight: 600 }}
            >
              Schedule
            </Link>
          </div>

          {upcomingInterviews.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--color-text-secondary)" }}>
              <Calendar size={32} style={{ margin: "0 auto 0.75rem", opacity: 0.4 }} />
              <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>No upcoming interviews</div>
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
                Interviews scheduled with candidates appear here.
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {upcomingInterviews.slice(0, 5).map((iv: any) => {
                const app = iv.application;
                const candidate = app?.applicant;
                const date = new Date(iv.scheduled_at);

                return (
                  <div
                    key={iv.id}
                    style={{
                      padding: "0.875rem",
                      borderRadius: "10px",
                      border: "1px solid var(--color-border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--color-text-primary)" }}>
                        {candidate?.first_name} {candidate?.last_name}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.15rem" }}>
                        {app?.Job?.title}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-primary-text)", fontWeight: 600, marginTop: "0.3rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <Clock size={12} />
                        <span>
                          {date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} at{" "}
                          {date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>

                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <span
                        style={{
                          fontSize: "0.6875rem",
                          fontWeight: 700,
                          padding: "0.2rem 0.5rem",
                          borderRadius: "4px",
                          background: "var(--color-bg-secondary, rgba(0,0,0,0.03))",
                          border: "1px solid var(--color-border)",
                          display: "inline-block",
                          marginBottom: "0.25rem",
                        }}
                      >
                        {iv.interview_type}
                      </span>
                      {iv.meeting_link && (
                        <div>
                          <a
                            href={iv.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              color: "#2563eb",
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.25rem",
                            }}
                          >
                            <Video size={12} />
                            <span>Join</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
