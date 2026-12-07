import { useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import type { Job, GetMyJobsResponse, ApplicationStatus } from "../../types/job";
import {
  Users,
  Search,
  Eye,
  Clock,
  Briefcase,
  Loader2,
  AlertCircle,
  LayoutGrid,
  List,
  ChevronRight,
  MapPin,
  FileText,
  Calendar,
  Filter,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import Pagination from "../../components/common/Pagination";
import { SkeletonTableRow } from "../../components/common/Skeleton";
import { useToast } from "../../contexts/ToastContext";

interface ApplicationListItem {
  id: string;
  status: ApplicationStatus;
  created_at?: string;
  createdAt?: string;
  cover_letter?: string;
  cv_url?: string;
  applicant?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    avatar_url?: string;
  };
  candidate_snapshot?: {
    name?: string;
    email?: string;
    skills?: string[];
  };
  Job?: {
    id: string;
    title: string;
    location: string;
    employment_type: string;
    company_id?: string;
  };
  interviews?: any[];
}

export default function Applicants() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const selectedJobId = searchParams.get("jobId") || "ALL";
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 1. Fetch available jobs for filtering
  const { data: myJobs = [] } = useQuery<Job[]>({
    queryKey: ["myJobs"],
    queryFn: async () => {
      const res = await api.get<GetMyJobsResponse>("/jobs/my");
      return res.data?.data?.jobs || [];
    },
    staleTime: 60 * 1000,
  });

  // 2. Fetch all applications
  const {
    data: allApplications = [],
    isLoading,
    isError,
  } = useQuery<ApplicationListItem[]>({
    queryKey: ["allApplications", selectedJobId],
    queryFn: async () => {
      const url = selectedJobId !== "ALL" ? `/applications/all?job_id=${selectedJobId}` : "/applications/all";
      const res = await api.get(url);
      return res.data?.data?.applications || [];
    },
    staleTime: 30 * 1000,
  });

  // Status mutation
  const statusMutation = useMutation({
    mutationFn: async ({ appId, newStatus }: { appId: string; newStatus: ApplicationStatus }) => {
      const res = await api.patch(`/applications/${appId}/status`, { status: newStatus });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allApplications"] });
      queryClient.invalidateQueries({ queryKey: ["employerDashboard"] });
      toast.success("Application status updated");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to update status");
    },
  });

  // Filtered applications
  const filteredApplications = useMemo(() => {
    return allApplications.filter((app) => {
      const matchesJob = selectedJobId === "ALL" || app.Job?.id === selectedJobId;
      const matchesStatus = statusFilter === "ALL" || app.status === statusFilter;
      const q = search.toLowerCase();
      const applicantName =
        app.candidate_snapshot?.name ||
        `${app.applicant?.first_name || ""} ${app.applicant?.last_name || ""}`.trim();
      const applicantEmail = app.candidate_snapshot?.email || app.applicant?.email || "";
      const jobTitle = app.Job?.title || "";

      const matchesSearch =
        applicantName.toLowerCase().includes(q) ||
        applicantEmail.toLowerCase().includes(q) ||
        jobTitle.toLowerCase().includes(q);

      return matchesJob && matchesStatus && matchesSearch;
    });
  }, [allApplications, selectedJobId, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredApplications.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedApplications = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredApplications.slice(start, start + pageSize);
  }, [filteredApplications, safePage, pageSize]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "HIRED":
      case "ACCEPTED":
        return <span style={{ padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(34, 197, 94, 0.12)", color: "#16a34a", fontWeight: 700, fontSize: "0.75rem" }}>Hired</span>;
      case "OFFERED":
        return <span style={{ padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(16, 185, 129, 0.12)", color: "#10b981", fontWeight: 700, fontSize: "0.75rem" }}>Offered</span>;
      case "INTERVIEW":
        return <span style={{ padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(37, 99, 235, 0.12)", color: "#2563eb", fontWeight: 700, fontSize: "0.75rem" }}>Interview</span>;
      case "SHORTLISTED":
        return <span style={{ padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(124, 58, 237, 0.12)", color: "#7c3aed", fontWeight: 700, fontSize: "0.75rem" }}>Shortlisted</span>;
      case "REVIEWING":
        return <span style={{ padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(245, 158, 11, 0.12)", color: "#d97706", fontWeight: 700, fontSize: "0.75rem" }}>Reviewing</span>;
      case "REJECTED":
        return <span style={{ padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(239, 68, 68, 0.12)", color: "#dc2626", fontWeight: 700, fontSize: "0.75rem" }}>Rejected</span>;
      default:
        return <span style={{ padding: "0.2rem 0.6rem", borderRadius: "999px", background: "var(--color-bg-secondary, rgba(0,0,0,0.06))", color: "var(--color-text-secondary)", fontWeight: 700, fontSize: "0.75rem" }}>{status}</span>;
    }
  };

  const kanbanColumns: Array<{ id: ApplicationStatus; title: string; color: string }> = [
    { id: "APPLIED", title: "Applied / New", color: "#6b7280" },
    { id: "REVIEWING", title: "Reviewing", color: "#d97706" },
    { id: "SHORTLISTED", title: "Shortlisted", color: "#7c3aed" },
    { id: "INTERVIEW", title: "Interview", color: "#2563eb" },
    { id: "OFFERED", title: "Offered", color: "#10b981" },
    { id: "HIRED", title: "Hired", color: "#16a34a" },
  ];

  return (
    <div className="dashboard-content-wrap fade-in" style={{ padding: "1.75rem" }}>
      {/* Header */}
      <div className="dashboard-header-block" style={{ marginBottom: "1.5rem" }}>
        <div>
          <BackButton />
          <h1 className="dashboard-title" style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0.5rem 0 0.25rem" }}>
            Candidate Pipeline
          </h1>
          <p className="dashboard-subtitle" style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
            Screen talent, review credentials, schedule interviews, and extend offers.
          </p>
        </div>

        {/* View Switcher */}
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <div
            style={{
              display: "inline-flex",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "var(--color-surface)",
              padding: "0.2rem",
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode("table")}
              title="Table View"
              aria-label="Switch to Table view"
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "6px",
                border: "none",
                background: viewMode === "table" ? "var(--color-primary, #ffe17c)" : "transparent",
                color: viewMode === "table" ? "#111827" : "var(--color-text-secondary)",
                fontWeight: 700,
                fontSize: "0.8125rem",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <List size={15} />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              title="Kanban Board View"
              aria-label="Switch to Kanban Board view"
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "6px",
                border: "none",
                background: viewMode === "kanban" ? "var(--color-primary, #ffe17c)" : "transparent",
                color: viewMode === "kanban" ? "#111827" : "var(--color-text-secondary)",
                fontWeight: 700,
                fontSize: "0.8125rem",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <LayoutGrid size={15} />
              <span>Pipeline</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.25rem",
        }}
      >
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          {/* Job Filter */}
          <select
            className="input"
            value={selectedJobId}
            onChange={(e) => {
              const val = e.target.value;
              setSearchParams(val === "ALL" ? {} : { jobId: val });
              setCurrentPage(1);
            }}
            style={{ fontSize: "0.8125rem", height: "36px", minWidth: "180px" }}
          >
            <option value="ALL">All Jobs ({myJobs.length})</option>
            {myJobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>

          {/* Stage Filter (for table view) */}
          {viewMode === "table" && (
            <select
              className="input"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              style={{ fontSize: "0.8125rem", height: "36px" }}
            >
              <option value="ALL">All Stages</option>
              <option value="APPLIED">Applied</option>
              <option value="REVIEWING">Reviewing</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEW">Interview</option>
              <option value="OFFERED">Offered</option>
              <option value="HIRED">Hired</option>
              <option value="REJECTED">Rejected</option>
            </select>
          )}
        </div>

        {/* Search */}
        <div style={{ position: "relative", minWidth: "220px" }}>
          <Search
            size={15}
            style={{
              position: "absolute",
              left: "0.75rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--color-text-muted)",
            }}
          />
          <input
            type="text"
            className="input"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search candidate or job..."
            style={{ paddingLeft: "2.25rem", fontSize: "0.8125rem", height: "36px" }}
          />
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === "kanban" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1rem",
            alignItems: "flex-start",
            overflowX: "auto",
            paddingBottom: "1.5rem",
          }}
        >
          {kanbanColumns.map((col) => {
            const colApps = filteredApplications.filter((a) => {
              if (col.id === "APPLIED") return a.status === "APPLIED" || a.status === ("PENDING" as any);
              if (col.id === "HIRED") return a.status === "HIRED" || a.status === ("ACCEPTED" as any);
              return a.status === col.id;
            });

            return (
              <div
                key={col.id}
                style={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "12px",
                  padding: "1rem",
                  minHeight: "400px",
                }}
              >
                {/* Column Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.875rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: col.color }} />
                    <span style={{ fontSize: "0.8125rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                      {col.title}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "0.6875rem",
                      fontWeight: 700,
                      padding: "0.15rem 0.45rem",
                      borderRadius: "999px",
                      background: "var(--color-bg-secondary, rgba(0,0,0,0.06))",
                    }}
                  >
                    {colApps.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {colApps.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "2rem 0.5rem", color: "var(--color-text-muted)", fontSize: "0.75rem" }}>
                      No candidates in {col.title.toLowerCase()}
                    </div>
                  ) : (
                    colApps.map((app) => {
                      const name =
                        app.candidate_snapshot?.name ||
                        `${app.applicant?.first_name || ""} ${app.applicant?.last_name || ""}`.trim() ||
                        "Candidate";
                      const dateStr = app.created_at || app.createdAt;
                      const date = dateStr ? new Date(dateStr).toLocaleDateString() : "";

                      return (
                        <div
                          key={app.id}
                          style={{
                            padding: "0.875rem",
                            borderRadius: "10px",
                            border: "1px solid var(--color-border)",
                            background: "var(--color-surface)",
                            boxShadow: "0 1px 4px rgba(0,0,0,0.02)",
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <Link
                              to={`/employer/applicants/${app.id}`}
                              style={{
                                fontWeight: 700,
                                fontSize: "0.875rem",
                                color: "var(--color-text-primary)",
                                textDecoration: "none",
                              }}
                            >
                              {name}
                            </Link>
                            <span style={{ fontSize: "0.6875rem", color: "var(--color-text-muted)" }}>{date}</span>
                          </div>

                          <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                            {app.Job?.title}
                          </div>

                          {/* Action footer */}
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.25rem", paddingTop: "0.5rem", borderTop: "1px solid var(--color-border)" }}>
                            <Link
                              to={`/employer/applicants/${app.id}`}
                              style={{
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                color: "var(--color-primary-text)",
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.2rem",
                              }}
                            >
                              <span>Review</span>
                              <ChevronRight size={12} />
                            </Link>

                            <select
                              value={app.status}
                              onChange={(e) => statusMutation.mutate({ appId: app.id, newStatus: e.target.value as ApplicationStatus })}
                              style={{
                                fontSize: "0.6875rem",
                                padding: "0.15rem 0.35rem",
                                borderRadius: "4px",
                                border: "1px solid var(--color-border)",
                                background: "none",
                              }}
                            >
                              <option value="APPLIED">Applied</option>
                              <option value="REVIEWING">Reviewing</option>
                              <option value="SHORTLISTED">Shortlisted</option>
                              <option value="INTERVIEW">Interview</option>
                              <option value="OFFERED">Offered</option>
                              <option value="HIRED">Hired</option>
                              <option value="REJECTED">Reject</option>
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Table View */}
      {viewMode === "table" && (
        <div
          className="table-container"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "12px",
            overflow: "hidden",
          }}
        >
          <table className="table" style={{ width: "100%", margin: 0 }}>
            <thead>
              <tr style={{ background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", borderBottom: "1px solid var(--color-border)" }}>
                <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                  Candidate
                </th>
                <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                  Target Role
                </th>
                <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                  Stage
                </th>
                <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                  Applied Date
                </th>
                <th style={{ padding: "0.75rem 1rem", textAlign: "right", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <>
                  <SkeletonTableRow cols={5} />
                  <SkeletonTableRow cols={5} />
                  <SkeletonTableRow cols={5} />
                </>
              ) : paginatedApplications.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--color-text-secondary)" }}>
                    <Users size={36} style={{ margin: "0 auto 0.75rem", opacity: 0.3 }} />
                    <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>No applications found</div>
                    <div style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
                      {search ? "No candidates match your search filter." : "Applicants who apply to your published jobs will appear here."}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedApplications.map((app) => {
                  const candidateName =
                    app.candidate_snapshot?.name ||
                    `${app.applicant?.first_name || ""} ${app.applicant?.last_name || ""}`.trim() ||
                    "Candidate";
                  const candidateEmail = app.candidate_snapshot?.email || app.applicant?.email || "";
                  const dateStr = app.created_at || app.createdAt;
                  const date = dateStr ? new Date(dateStr).toLocaleDateString() : "-";

                  return (
                    <tr key={app.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                      <td style={{ padding: "0.875rem 1rem" }}>
                        <div>
                          <Link
                            to={`/employer/applicants/${app.id}`}
                            style={{
                              fontWeight: 700,
                              color: "var(--color-text-primary)",
                              textDecoration: "none",
                              fontSize: "0.875rem",
                            }}
                          >
                            {candidateName}
                          </Link>
                          {candidateEmail && (
                            <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.15rem" }}>
                              {candidateEmail}
                            </div>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: "0.875rem 1rem" }}>
                        <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{app.Job?.title}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                          {app.Job?.location}
                        </div>
                      </td>

                      <td style={{ padding: "0.875rem 1rem" }}>
                        {getStatusBadge(app.status)}
                      </td>

                      <td style={{ padding: "0.875rem 1rem", fontSize: "0.8125rem", color: "var(--color-text-secondary)" }}>
                        {date}
                      </td>

                      <td style={{ padding: "0.875rem 1rem", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                          <Link
                            to={`/employer/applicants/${app.id}`}
                            className="btn btn-secondary"
                            style={{
                              fontSize: "0.75rem",
                              padding: "0.35rem 0.65rem",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.25rem",
                            }}
                          >
                            <Eye size={13} />
                            <span>View</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {filteredApplications.length > 0 && (
            <div style={{ padding: "0.75rem 1rem", borderTop: "1px solid var(--color-border)" }}>
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredApplications.length}
                pageSize={pageSize}
                onPageChange={(p) => setCurrentPage(p)}
                onPageSizeChange={(s) => {
                  setPageSize(s);
                  setCurrentPage(1);
                }}
                pageSizeOptions={[10, 20, 50]}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
