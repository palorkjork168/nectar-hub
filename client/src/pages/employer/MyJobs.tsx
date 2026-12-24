import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useEmployerCompany } from "../../contexts/EmployerCompanyContext";
import type { Job, GetMyJobsResponse } from "../../types/job";
import JobSkillsManager from "../../components/employer/JobSkillsManager";
import Pagination from "../../components/common/Pagination";
import {
  Briefcase,
  PlusCircle,
  Users,
  Edit,
  ExternalLink,
  AlertCircle,
  Search,
  PauseCircle,
  PlayCircle,
  Archive,
  CheckCircle2,
  XCircle,
  Eye,
  Tag,
  Loader2,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import { SkeletonTableRow } from "../../components/common/Skeleton";
import { useToast } from "../../contexts/ToastContext";

export default function MyJobs() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { isApproved } = useEmployerCompany();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [skillsModalJobId, setSkillsModalJobId] = useState<{ id: string; title: string } | null>(null);

  const { data: jobs, isLoading, error } = useQuery<Job[]>({
    queryKey: ["myJobs", statusFilter],
    queryFn: async () => {
      const includeArchived = statusFilter === "ARCHIVED" || statusFilter === "ALL";
      const res = await api.get<GetMyJobsResponse>(`/jobs/my?include_archived=${includeArchived}`);
      return res.data?.data?.jobs || [];
    },
    staleTime: 60 * 1000,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ jobId, status }: { jobId: string; status: string }) => {
      const res = await api.patch(`/jobs/${jobId}/status`, { status });
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["myJobs"] });
      queryClient.invalidateQueries({ queryKey: ["employerDashboard"] });
      toast.success(`Job status changed to ${variables.status}`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to update job status");
    },
  });

  const filteredJobs = useMemo(() => {
    return (jobs || []).filter((job) => {
      const matchesStatus = statusFilter === "ALL" || job.status === statusFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        job.title.toLowerCase().includes(q) ||
        (job.department && job.department.toLowerCase().includes(q)) ||
        (job.location && job.location.toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [jobs, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedJobs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredJobs.slice(start, start + pageSize);
  }, [filteredJobs, safePage, pageSize]);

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
      case "ARCHIVED":
        return (
          <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(156, 163, 175, 0.2)", color: "#4b5563" }}>
            Archived
          </span>
        );
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
  };

  const statusCounts = useMemo(() => {
    const counts = { ALL: (jobs || []).length, PUBLISHED: 0, DRAFT: 0, PAUSED: 0, CLOSED: 0, ARCHIVED: 0 };
    (jobs || []).forEach((j) => {
      if (counts[j.status] !== undefined) counts[j.status]++;
    });
    return counts;
  }, [jobs]);

  return (
    <div className="dashboard-content-wrap fade-in" style={{ padding: "1.75rem" }}>
      {/* Header */}
      <div className="dashboard-header-block" style={{ marginBottom: "1.5rem" }}>
        <div>
          <BackButton />
          <h1 className="dashboard-title" style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0.5rem 0 0.25rem" }}>
            Job Postings
          </h1>
          <p className="dashboard-subtitle" style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
            Manage openings, vacancies, and candidate pipelines.
          </p>
        </div>

        {isApproved && (
          <Link
            to="/employer/jobs/new"
            className="btn btn-primary"
            style={{
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: "0.375rem",
              backgroundColor: "var(--color-primary, #ffe17c)",
              color: "#111827",
            }}
          >
            <PlusCircle size={16} />
            <span>Post New Job</span>
          </Link>
        )}
      </div>

      {/* Filter Tabs & Search */}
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
        {/* Status Tabs */}
        <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
          {(["ALL", "PUBLISHED", "DRAFT", "PAUSED", "CLOSED", "ARCHIVED"] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                style={{
                  padding: "0.4rem 0.75rem",
                  borderRadius: "8px",
                  fontSize: "0.8125rem",
                  fontWeight: active ? 700 : 500,
                  border: active ? "1px solid var(--color-primary, #ffe17c)" : "1px solid var(--color-border)",
                  background: active ? "var(--color-primary, #ffe17c)" : "var(--color-surface)",
                  color: active ? "#111827" : "var(--color-text-secondary)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.375rem",
                }}
              >
                <span>{st === "ALL" ? "All Jobs" : st.charAt(0) + st.slice(1).toLowerCase()}</span>
                <span
                  style={{
                    fontSize: "0.6875rem",
                    padding: "0.1rem 0.35rem",
                    borderRadius: "999px",
                    background: active ? "rgba(17, 24, 39, 0.12)" : "var(--color-bg-secondary, rgba(0,0,0,0.06))",
                    fontWeight: 700,
                  }}
                >
                  {statusCounts[st] || 0}
                </span>
              </button>
            );
          })}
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
            placeholder="Search jobs..."
            style={{ paddingLeft: "2.25rem", fontSize: "0.8125rem", height: "36px" }}
          />
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div
          style={{
            padding: "1rem 1.25rem",
            borderRadius: "10px",
            background: "rgba(239, 68, 68, 0.1)",
            color: "#dc2626",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            marginBottom: "1rem",
            fontSize: "0.875rem",
          }}
        >
          <AlertCircle size={18} />
          <span>Failed to load job postings.</span>
        </div>
      )}

      {/* Table */}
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
                Job Title & Scope
              </th>
              <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                Status
              </th>
              <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                Workplace / Type
              </th>
              <th style={{ padding: "0.75rem 1rem", textAlign: "center", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                Applicants
              </th>
              <th style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                Posted
              </th>
              <th style={{ padding: "0.75rem 1rem", textAlign: "right", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <>
                <SkeletonTableRow cols={6} />
                <SkeletonTableRow cols={6} />
                <SkeletonTableRow cols={6} />
              </>
            ) : paginatedJobs.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--color-text-secondary)" }}>
                  <Briefcase size={36} style={{ margin: "0 auto 0.75rem", opacity: 0.3 }} />
                  <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>No job listings found</div>
                  <div style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
                    {search ? "No jobs match your search query." : "Post a new vacancy to start hiring candidates."}
                  </div>
                </td>
              </tr>
            ) : (
              paginatedJobs.map((job) => {
                const applicantCount = job.Applications?.length || 0;
                const datePosted = job.created_at ? new Date(job.created_at).toLocaleDateString() : "-";
                const isPendingMutation = statusMutation.isPending && statusMutation.variables?.jobId === job.id;

                return (
                  <tr key={job.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                    <td style={{ padding: "0.875rem 1rem" }}>
                      <div>
                        <Link
                          to={`/employer/jobs/${job.id}/edit`}
                          style={{
                            fontWeight: 700,
                            color: "var(--color-text-primary)",
                            textDecoration: "none",
                            fontSize: "0.875rem",
                          }}
                        >
                          {job.title}
                        </Link>
                        <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.15rem" }}>
                          {job.department ? `${job.department} • ` : ""}{job.location}
                          {job.vacancy_count ? ` • ${job.vacancy_count} opening${job.vacancy_count > 1 ? "s" : ""}` : ""}
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: "0.875rem 1rem" }}>
                      {job.is_expired ? (
                        <span
                          title="Hidden from job seekers. Set a later deadline, or pause it and publish it again."
                          style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(239, 68, 68, 0.12)", color: "#dc2626" }}
                        >
                          Expired
                        </span>
                      ) : (
                        getStatusBadge(job.status)
                      )}
                    </td>

                    <td style={{ padding: "0.875rem 1rem", fontSize: "0.8125rem" }}>
                      <div>{job.workplace_type || (job.is_remote ? "REMOTE" : "ONSITE")}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                        {job.employment_type?.replace("_", " ")}
                      </div>
                    </td>

                    <td style={{ padding: "0.875rem 1rem", textAlign: "center" }}>
                      <Link
                        to={`/employer/jobs/${job.id}/applicants`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.3rem",
                          padding: "0.25rem 0.6rem",
                          borderRadius: "6px",
                          background: applicantCount > 0 ? "rgba(124, 58, 237, 0.08)" : "var(--color-bg-secondary, rgba(0,0,0,0.03))",
                          color: applicantCount > 0 ? "#7c3aed" : "var(--color-text-muted)",
                          fontSize: "0.8125rem",
                          fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        <Users size={13} />
                        <span>{applicantCount}</span>
                      </Link>
                    </td>

                    <td style={{ padding: "0.875rem 1rem", fontSize: "0.8125rem", color: "var(--color-text-secondary)" }}>
                      {datePosted}
                    </td>

                    <td style={{ padding: "0.875rem 1rem", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem" }}>
                        {/* Status Mutation Quick Buttons */}
                        {job.status === "PUBLISHED" && (
                          <button
                            type="button"
                            title="Pause Applications"
                            disabled={isPendingMutation}
                            onClick={() => statusMutation.mutate({ jobId: job.id, status: "PAUSED" })}
                            style={{
                              background: "none",
                              border: "1px solid var(--color-border)",
                              borderRadius: "6px",
                              padding: "0.3rem",
                              cursor: "pointer",
                              color: "#d97706",
                            }}
                          >
                            <PauseCircle size={15} />
                          </button>
                        )}

                        {job.status === "PAUSED" && (
                          <button
                            type="button"
                            title="Resume / Publish"
                            disabled={isPendingMutation}
                            onClick={() => statusMutation.mutate({ jobId: job.id, status: "PUBLISHED" })}
                            style={{
                              background: "none",
                              border: "1px solid var(--color-border)",
                              borderRadius: "6px",
                              padding: "0.3rem",
                              cursor: "pointer",
                              color: "#16a34a",
                            }}
                          >
                            <PlayCircle size={15} />
                          </button>
                        )}

                        {job.status === "DRAFT" && (
                          <button
                            type="button"
                            title="Publish Job"
                            disabled={isPendingMutation}
                            onClick={() => statusMutation.mutate({ jobId: job.id, status: "PUBLISHED" })}
                            style={{
                              background: "none",
                              border: "1px solid var(--color-border)",
                              borderRadius: "6px",
                              padding: "0.3rem",
                              cursor: "pointer",
                              color: "#16a34a",
                            }}
                          >
                            <CheckCircle2 size={15} />
                          </button>
                        )}

                        {job.status !== "CLOSED" && job.status !== "ARCHIVED" && (
                          <button
                            type="button"
                            title="Close Job"
                            disabled={isPendingMutation}
                            onClick={() => statusMutation.mutate({ jobId: job.id, status: "CLOSED" })}
                            style={{
                              background: "none",
                              border: "1px solid var(--color-border)",
                              borderRadius: "6px",
                              padding: "0.3rem",
                              cursor: "pointer",
                              color: "#dc2626",
                            }}
                          >
                            <XCircle size={15} />
                          </button>
                        )}

                        {job.status !== "ARCHIVED" ? (
                          <button
                            type="button"
                            title="Archive Job"
                            disabled={isPendingMutation}
                            onClick={() => {
                              if (confirm(`Archive "${job.title}"?`)) {
                                statusMutation.mutate({ jobId: job.id, status: "ARCHIVED" });
                              }
                            }}
                            style={{
                              background: "none",
                              border: "1px solid var(--color-border)",
                              borderRadius: "6px",
                              padding: "0.3rem",
                              cursor: "pointer",
                              color: "var(--color-text-muted)",
                            }}
                          >
                            <Archive size={15} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Restore / Unarchive"
                            disabled={isPendingMutation}
                            onClick={() => statusMutation.mutate({ jobId: job.id, status: "DRAFT" })}
                            style={{
                              background: "none",
                              border: "1px solid var(--color-border)",
                              borderRadius: "6px",
                              padding: "0.3rem",
                              cursor: "pointer",
                              color: "#2563eb",
                            }}
                          >
                            <PlayCircle size={15} />
                          </button>
                        )}

                        {/* Skills Manager Modal */}
                        <button
                          type="button"
                          title="Manage Skill Tags"
                          onClick={() => setSkillsModalJobId({ id: job.id, title: job.title })}
                          style={{
                            background: "none",
                            border: "1px solid var(--color-border)",
                            borderRadius: "6px",
                            padding: "0.3rem",
                            cursor: "pointer",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          <Tag size={15} />
                        </button>

                        {/* Edit Link */}
                        <Link
                          to={`/employer/jobs/${job.id}/edit`}
                          title="Edit Details"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            border: "1px solid var(--color-border)",
                            borderRadius: "6px",
                            padding: "0.3rem",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          <Edit size={15} />
                        </Link>

                        {/* Preview Public Job Link */}
                        <a
                          href={`/jobs/${job.id}`}
                          target="_blank"
                          rel="noreferrer"
                          title="Preview Public Listing"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            border: "1px solid var(--color-border)",
                            borderRadius: "6px",
                            padding: "0.3rem",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          <ExternalLink size={15} />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {filteredJobs.length > 0 && (
          <div style={{ padding: "0.75rem 1rem", borderTop: "1px solid var(--color-border)" }}>
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredJobs.length}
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

      {/* Skills Manager Modal */}
      {skillsModalJobId && (
        <JobSkillsManager
          jobId={skillsModalJobId.id}
          jobTitle={skillsModalJobId.title}
          onClose={() => setSkillsModalJobId(null)}
        />
      )}
    </div>
  );
}
