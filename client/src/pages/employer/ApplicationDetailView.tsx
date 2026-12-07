import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import type { ApplicationItem, ApplicationStatus } from "../../types/job";
import {
  Users,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  FileText,
  MessageSquare,
  History,
  Send,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Video,
  UserCheck,
  ChevronRight,
  Shield,
  Download,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import Modal from "../../components/common/Modal";
import { useToast } from "../../contexts/ToastContext";

export default function ApplicationDetailView() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"profile" | "documents" | "timeline" | "messages" | "interviews">("profile");

  // Rejection modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // Interview scheduling modal
  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [interviewType, setInterviewType] = useState<"VIDEO" | "IN_PERSON" | "PHONE">("VIDEO");
  const [scheduledAt, setScheduledAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [meetingLink, setMeetingLink] = useState("");
  const [interviewNotes, setInterviewNotes] = useState("");

  // Message composer
  const [messageBody, setMessageBody] = useState("");

  // Fetch application detail
  const { data: application, isLoading, error, refetch } = useQuery<ApplicationItem>({
    queryKey: ["applicationDetail", id],
    queryFn: async () => {
      const res = await api.get(`/applications/${id}`);
      return res.data?.data?.application;
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });

  // Status mutation
  const statusMutation = useMutation({
    mutationFn: async ({ status, rejection_reason, notes }: { status: ApplicationStatus; rejection_reason?: string; notes?: string }) => {
      const res = await api.patch(`/applications/${id}/status`, {
        status,
        rejection_reason,
        notes,
      });
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["applicationDetail", id] });
      queryClient.invalidateQueries({ queryKey: ["allApplications"] });
      queryClient.invalidateQueries({ queryKey: ["employerDashboard"] });
      toast.success(`Application updated to ${variables.status}`);
      setRejectModalOpen(false);
      setRejectionReason("");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to update status");
    },
  });

  // Schedule interview mutation
  const interviewMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post("/interviews", {
        application_id: id,
        interview_type: interviewType,
        scheduled_at: new Date(scheduledAt).toISOString(),
        duration_minutes: Number(durationMinutes),
        meeting_link: interviewType === "VIDEO" ? meetingLink : undefined,
        notes: interviewNotes || undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applicationDetail", id] });
      queryClient.invalidateQueries({ queryKey: ["employerInterviews"] });
      toast.success("Interview scheduled and invite sent to candidate");
      setInterviewModalOpen(false);
      setMeetingLink("");
      setInterviewNotes("");
      setScheduledAt("");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to schedule interview");
    },
  });

  // Send message mutation
  const messageMutation = useMutation({
    mutationFn: async () => {
      if (!messageBody.trim()) throw new Error("Message cannot be empty");
      const res = await api.post("/messages", {
        application_id: id,
        message: messageBody.trim(),
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applicationDetail", id] });
      queryClient.invalidateQueries({ queryKey: ["employerConversations"] });
      setMessageBody("");
      toast.success("Message delivered to candidate");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to send message");
    },
  });

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "4rem 1.5rem" }}>
        <Loader2 className="animate-spin" size={28} style={{ color: "var(--color-primary-text)", margin: "0 auto" }} />
        <div style={{ marginTop: "0.75rem", color: "var(--color-text-secondary)", fontSize: "0.875rem" }}>
          Loading candidate application...
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div style={{ padding: "3rem 1.5rem", maxWidth: "600px", margin: "0 auto", textAlign: "center" }}>
        <AlertCircle size={36} style={{ color: "#ef4444", margin: "0 auto 1rem" }} />
        <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Application Not Found</h3>
        <p style={{ color: "var(--color-text-secondary)", fontSize: "0.875rem" }}>
          The requested application could not be found or you do not have permission to view it.
        </p>
        <Link to="/employer/applicants" className="btn btn-secondary" style={{ marginTop: "1rem" }}>
          Back to Applicants
        </Link>
      </div>
    );
  }

  const candidate = application.applicant;
  const snapshot = application.candidate_snapshot;
  const job = application.Job;
  const timeline = application.timeline || [];
  const interviews = application.interviews || [];
  const messages = application.messages || [];

  const candidateName = snapshot?.name || `${candidate?.first_name || ""} ${candidate?.last_name || ""}`.trim() || candidate?.email || "Candidate";
  const candidateEmail = snapshot?.email || candidate?.email;
  const candidatePhone = snapshot?.phone || candidate?.phone;
  const candidateBio = snapshot?.bio || candidate?.UserProfile?.bio;
  const candidateLocation = snapshot?.location || candidate?.UserProfile?.location;
  const candidateSkills = snapshot?.skills?.length ? snapshot.skills : candidate?.UserSkills?.map((s) => s.skill_name) || [];
  const candidateEducation = snapshot?.education?.length ? snapshot.education : candidate?.Education || [];
  const candidateExperience = snapshot?.experience?.length ? snapshot.experience : candidate?.Experiences || [];

  const stageOptions: ApplicationStatus[] = [
    "APPLIED",
    "REVIEWING",
    "SHORTLISTED",
    "INTERVIEW",
    "OFFERED",
    "HIRED",
  ];

  const getStatusBadge = (st: string) => {
    switch (st) {
      case "HIRED":
      case "ACCEPTED":
        return <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "rgba(34, 197, 94, 0.15)", color: "#16a34a", fontWeight: 700, fontSize: "0.75rem" }}>Hired</span>;
      case "OFFERED":
        return <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "rgba(16, 185, 129, 0.15)", color: "#10b981", fontWeight: 700, fontSize: "0.75rem" }}>Offer Extended</span>;
      case "INTERVIEW":
        return <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "rgba(37, 99, 235, 0.15)", color: "#2563eb", fontWeight: 700, fontSize: "0.75rem" }}>Interview Stage</span>;
      case "SHORTLISTED":
        return <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "rgba(124, 58, 237, 0.15)", color: "#7c3aed", fontWeight: 700, fontSize: "0.75rem" }}>Shortlisted</span>;
      case "REVIEWING":
        return <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "rgba(245, 158, 11, 0.15)", color: "#d97706", fontWeight: 700, fontSize: "0.75rem" }}>Reviewing</span>;
      case "REJECTED":
        return <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "rgba(239, 68, 68, 0.15)", color: "#dc2626", fontWeight: 700, fontSize: "0.75rem" }}>Rejected</span>;
      default:
        return <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "var(--color-bg-secondary, rgba(0,0,0,0.06))", color: "var(--color-text-secondary)", fontWeight: 700, fontSize: "0.75rem" }}>{st}</span>;
    }
  };

  return (
    <div style={{ padding: "1.75rem", maxWidth: "1080px", margin: "0 auto" }}>
      {/* Top Header Card */}
      <div style={{ marginBottom: "1.5rem" }}>
        <BackButton label="Back to Applicants" fallback="/employer/applicants" />

        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            marginTop: "0.75rem",
            boxShadow: "0 2px 12px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.25rem" }}>
            <div style={{ display: "flex", gap: "1.25rem", alignItems: "center" }}>
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  background: "var(--color-primary, #ffe17c)",
                  color: "#111827",
                  fontWeight: 800,
                  fontSize: "1.25rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {candidateName.charAt(0).toUpperCase()}
              </div>

              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", flexWrap: "wrap" }}>
                  <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>
                    {candidateName}
                  </h1>
                  {getStatusBadge(application.status)}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.35rem", fontSize: "0.875rem", color: "var(--color-text-secondary)", flexWrap: "wrap" }}>
                  <span>
                    Applied for <strong>{job?.title || "Position"}</strong>
                  </span>
                  <span>•</span>
                  <span>{new Date(application.created_at).toLocaleDateString()}</span>
                  {candidateLocation && (
                    <>
                      <span>•</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                        <MapPin size={13} />
                        {candidateLocation}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions Cluster */}
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
              {/* Advance Stage Selector */}
              <select
                className="input"
                value={application.status}
                disabled={statusMutation.isPending}
                onChange={(e) => {
                  const val = e.target.value as ApplicationStatus;
                  if (val === "REJECTED") {
                    setRejectModalOpen(true);
                  } else {
                    statusMutation.mutate({ status: val });
                  }
                }}
                style={{
                  fontSize: "0.8125rem",
                  padding: "0.45rem 0.75rem",
                  fontWeight: 700,
                  height: "36px",
                  borderColor: "var(--color-border)",
                }}
              >
                <option value="APPLIED">Stage: Applied</option>
                <option value="REVIEWING">Stage: Reviewing</option>
                <option value="SHORTLISTED">Stage: Shortlisted</option>
                <option value="INTERVIEW">Stage: Interview</option>
                <option value="OFFERED">Stage: Offered</option>
                <option value="HIRED">Stage: Hired</option>
                <option value="REJECTED">Stage: Rejected</option>
              </select>

              {/* Schedule Interview Button */}
              <button
                type="button"
                onClick={() => setInterviewModalOpen(true)}
                className="btn btn-secondary"
                style={{ fontSize: "0.8125rem", padding: "0.45rem 0.85rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.35rem", height: "36px" }}
              >
                <Calendar size={15} />
                <span>Schedule Interview</span>
              </button>

              {/* Reject Action */}
              {application.status !== "REJECTED" && (
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(true)}
                  className="btn btn-secondary"
                  style={{ fontSize: "0.8125rem", padding: "0.45rem 0.75rem", color: "#dc2626", borderColor: "rgba(239, 68, 68, 0.3)", height: "36px" }}
                >
                  <XCircle size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Contact Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1.5rem",
              marginTop: "1.25rem",
              paddingTop: "1.25rem",
              borderTop: "1px solid var(--color-border)",
              flexWrap: "wrap",
              fontSize: "0.8125rem",
            }}
          >
            {candidateEmail && (
              <a
                href={`mailto:${candidateEmail}`}
                style={{ color: "var(--color-text-secondary)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.375rem" }}
              >
                <Mail size={14} />
                <span>{candidateEmail}</span>
              </a>
            )}

            {candidatePhone && (
              <a
                href={`tel:${candidatePhone}`}
                style={{ color: "var(--color-text-secondary)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.375rem" }}
              >
                <Phone size={14} />
                <span>{candidatePhone}</span>
              </a>
            )}

            {application.cv_url && (
              <a
                href={application.cv_url}
                target="_blank"
                rel="noreferrer"
                style={{ color: "var(--color-primary-text)", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.375rem" }}
              >
                <FileText size={14} />
                <span>View CV / Resume</span>
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          borderBottom: "1px solid var(--color-border)",
          marginBottom: "1.5rem",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          style={{
            padding: "0.625rem 1rem",
            fontSize: "0.875rem",
            fontWeight: activeTab === "profile" ? 700 : 500,
            border: "none",
            background: "none",
            borderBottom: activeTab === "profile" ? "2px solid var(--color-primary-text)" : "2px solid transparent",
            color: activeTab === "profile" ? "var(--color-primary-text)" : "var(--color-text-secondary)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          <Users size={16} />
          <span>Profile & Snapshot</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("documents")}
          style={{
            padding: "0.625rem 1rem",
            fontSize: "0.875rem",
            fontWeight: activeTab === "documents" ? 700 : 500,
            border: "none",
            background: "none",
            borderBottom: activeTab === "documents" ? "2px solid var(--color-primary-text)" : "2px solid transparent",
            color: activeTab === "documents" ? "var(--color-primary-text)" : "var(--color-text-secondary)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          <FileText size={16} />
          <span>Cover Letter & Docs</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("timeline")}
          style={{
            padding: "0.625rem 1rem",
            fontSize: "0.875rem",
            fontWeight: activeTab === "timeline" ? 700 : 500,
            border: "none",
            background: "none",
            borderBottom: activeTab === "timeline" ? "2px solid var(--color-primary-text)" : "2px solid transparent",
            color: activeTab === "timeline" ? "var(--color-primary-text)" : "var(--color-text-secondary)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          <History size={16} />
          <span>Timeline ({timeline.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("messages")}
          style={{
            padding: "0.625rem 1rem",
            fontSize: "0.875rem",
            fontWeight: activeTab === "messages" ? 700 : 500,
            border: "none",
            background: "none",
            borderBottom: activeTab === "messages" ? "2px solid var(--color-primary-text)" : "2px solid transparent",
            color: activeTab === "messages" ? "var(--color-primary-text)" : "var(--color-text-secondary)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          <MessageSquare size={16} />
          <span>Messages ({messages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("interviews")}
          style={{
            padding: "0.625rem 1rem",
            fontSize: "0.875rem",
            fontWeight: activeTab === "interviews" ? 700 : 500,
            border: "none",
            background: "none",
            borderBottom: activeTab === "interviews" ? "2px solid var(--color-primary-text)" : "2px solid transparent",
            color: activeTab === "interviews" ? "var(--color-primary-text)" : "var(--color-text-secondary)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          <Calendar size={16} />
          <span>Interviews ({interviews.length})</span>
        </button>
      </div>

      {/* Tab 1: Profile & Snapshot */}
      {activeTab === "profile" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Bio */}
          {candidateBio && (
            <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 0.75rem" }}>About Candidate</h3>
              <p style={{ fontSize: "0.9375rem", color: "var(--color-text-primary)", lineHeight: 1.6, margin: 0 }}>
                {candidateBio}
              </p>
            </div>
          )}

          {/* Skills */}
          {candidateSkills.length > 0 && (
            <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 0.75rem" }}>Skills & Competencies</h3>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {candidateSkills.map((sk: string, idx: number) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: "0.8125rem",
                      padding: "0.3rem 0.75rem",
                      borderRadius: "8px",
                      background: "rgba(255, 225, 124, 0.2)",
                      color: "#111827",
                      fontWeight: 600,
                    }}
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Experience */}
          <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 1rem" }}>Work Experience</h3>
            {candidateExperience.length === 0 ? (
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", margin: 0 }}>No experience entries recorded.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {candidateExperience.map((exp: any, idx: number) => (
                  <div key={idx} style={{ paddingBottom: "1rem", borderBottom: idx < candidateExperience.length - 1 ? "1px solid var(--color-border)" : "none" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{exp.position}</div>
                    <div style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", marginTop: "0.15rem" }}>
                      {exp.company} • {exp.start_date || "-"} to {exp.end_date || "Present"}
                    </div>
                    {exp.description && (
                      <p style={{ fontSize: "0.875rem", color: "var(--color-text-primary)", marginTop: "0.5rem", margin: "0.5rem 0 0" }}>
                        {exp.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Education */}
          <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 1rem" }}>Education Background</h3>
            {candidateEducation.length === 0 ? (
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", margin: 0 }}>No education entries recorded.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {candidateEducation.map((edu: any, idx: number) => (
                  <div key={idx} style={{ paddingBottom: "1rem", borderBottom: idx < candidateEducation.length - 1 ? "1px solid var(--color-border)" : "none" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>
                      {edu.degree || edu.field_of_study || "Degree"}
                    </div>
                    <div style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", marginTop: "0.15rem" }}>
                      {edu.institution} • {edu.start_date || "-"} to {edu.end_date || "Present"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Documents */}
      {activeTab === "documents" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Cover Letter */}
          <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 1rem" }}>Cover Letter</h3>
            {application.cover_letter ? (
              <div
                style={{
                  padding: "1rem 1.25rem",
                  borderRadius: "10px",
                  background: "var(--color-bg-secondary, rgba(0,0,0,0.02))",
                  fontSize: "0.9375rem",
                  lineHeight: 1.6,
                  whiteSpace: "pre-wrap",
                }}
              >
                {application.cover_letter}
              </div>
            ) : (
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", margin: 0 }}>
                No cover letter submitted by candidate.
              </p>
            )}
          </div>

          {/* CV / Resume */}
          <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 1rem" }}>CV / Resume Document</h3>
            {application.cv_url ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem", borderRadius: "10px", background: "var(--color-bg-secondary, rgba(0,0,0,0.02))", border: "1px solid var(--color-border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <FileText size={22} style={{ color: "var(--color-primary-text)" }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>Candidate Resume Document</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>Stored on secure storage</div>
                  </div>
                </div>
                <a
                  href={application.cv_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                  style={{ fontSize: "0.8125rem", padding: "0.4rem 0.85rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <Download size={14} />
                  <span>Download / Open CV</span>
                </a>
              </div>
            ) : (
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", margin: 0 }}>
                No external CV file linked. Candidate profile details are preserved in snapshot.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Timeline */}
      {activeTab === "timeline" && (
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.75rem" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 1.25rem" }}>Stage Progression History</h3>
          {timeline.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", margin: 0 }}>No timeline entries recorded yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", position: "relative", paddingLeft: "1.5rem" }}>
              <div
                style={{
                  position: "absolute",
                  left: "7px",
                  top: "10px",
                  bottom: "10px",
                  width: "2px",
                  background: "var(--color-border)",
                }}
              />
              {timeline.map((evt: any, idx: number) => (
                <div key={idx} style={{ position: "relative" }}>
                  <div
                    style={{
                      position: "absolute",
                      left: "-1.5rem",
                      top: "4px",
                      width: "12px",
                      height: "12px",
                      borderRadius: "50%",
                      background: "var(--color-primary, #ffe17c)",
                      border: "2px solid #111827",
                    }}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{evt.stage}</span>
                    <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                      {new Date(evt.changed_at).toLocaleString()}
                    </span>
                  </div>
                  {evt.notes && (
                    <p style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", margin: "0.25rem 0 0" }}>
                      {evt.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Messages */}
      {activeTab === "messages" && (
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 0.5rem" }}>Direct Application Conversation</h3>
          <p style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", margin: "0 0 1.25rem" }}>
            Messages sent here are tied to this application. The candidate will receive email notifications.
          </p>

          {/* Message Thread */}
          <div
            style={{
              maxHeight: "360px",
              overflowY: "auto",
              padding: "1rem",
              borderRadius: "10px",
              background: "var(--color-bg-secondary, rgba(0,0,0,0.02))",
              border: "1px solid var(--color-border)",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              marginBottom: "1rem",
            }}
          >
            {messages.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
                No messages exchanged yet. Send the first message to reach out to {candidateName}.
              </div>
            ) : (
              messages.map((m: any) => {
                const isCandidateSender = m.sender_id === application.user_id;
                return (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: isCandidateSender ? "flex-start" : "flex-end",
                      maxWidth: "75%",
                      padding: "0.75rem 1rem",
                      borderRadius: "12px",
                      background: isCandidateSender ? "var(--color-surface)" : "var(--color-primary, #ffe17c)",
                      color: isCandidateSender ? "var(--color-text-primary)" : "#111827",
                      border: "1px solid var(--color-border)",
                      fontSize: "0.875rem",
                    }}
                  >
                    <div style={{ fontSize: "0.6875rem", fontWeight: 700, opacity: 0.8, marginBottom: "0.25rem" }}>
                      {isCandidateSender ? candidateName : "You (Employer)"} • {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                    <div style={{ lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{m.content || m.body}</div>
                  </div>
                );
              })
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              messageMutation.mutate();
            }}
            style={{ display: "flex", gap: "0.75rem" }}
          >
            <input
              type="text"
              className="input"
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder={`Message ${candidateName}...`}
              style={{ flex: 1, height: "42px" }}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={messageMutation.isPending || !messageBody.trim()}
              style={{ padding: "0 1.25rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.375rem" }}
            >
              {messageMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 5: Interviews */}
      {activeTab === "interviews" && (
        <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: 0 }}>Scheduled Interviews</h3>
            <button
              type="button"
              onClick={() => setInterviewModalOpen(true)}
              className="btn btn-primary"
              style={{ fontSize: "0.8125rem", padding: "0.45rem 1rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
            >
              <Calendar size={15} />
              <span>Schedule New</span>
            </button>
          </div>

          {interviews.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", margin: 0 }}>
              No interviews scheduled with this candidate yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {interviews.map((iv: any) => {
                const date = new Date(iv.scheduled_at);
                return (
                  <div
                    key={iv.id}
                    style={{
                      padding: "1rem",
                      borderRadius: "10px",
                      border: "1px solid var(--color-border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>
                        {iv.interview_type} Interview
                      </div>
                      <div style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)", marginTop: "0.25rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                        <Clock size={13} />
                        <span>
                          {date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} at{" "}
                          {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span>({iv.duration_minutes} mins)</span>
                      </div>
                      {iv.notes && (
                        <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.35rem" }}>
                          Notes: {iv.notes}
                        </div>
                      )}
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          fontSize: "0.6875rem",
                          fontWeight: 700,
                          padding: "0.2rem 0.5rem",
                          borderRadius: "4px",
                          background: "var(--color-bg-secondary, rgba(0,0,0,0.06))",
                          display: "inline-block",
                          marginBottom: "0.35rem",
                        }}
                      >
                        {iv.status}
                      </span>
                      {iv.meeting_link && (
                        <div>
                          <a
                            href={iv.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              fontSize: "0.8125rem",
                              fontWeight: 600,
                              color: "#2563eb",
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.25rem",
                            }}
                          >
                            <Video size={13} />
                            <span>Join Video Call</span>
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
      )}

      {/* Reject Modal */}
      {rejectModalOpen && (
        <Modal
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          title="Reject Application"
        >
          <div style={{ padding: "0.5rem 0" }}>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", marginBottom: "1rem" }}>
              Please provide feedback or the reason for rejection. This note will be recorded in the candidate's application history and sent via email notification.
            </p>
            <textarea
              className="input"
              rows={4}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Qualifications do not match requirements at this time..."
              style={{ width: "100%", padding: "0.75rem", fontSize: "0.875rem", marginBottom: "1.25rem" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  statusMutation.mutate({
                    status: "REJECTED",
                    rejection_reason: rejectionReason,
                  })
                }
                className="btn btn-danger"
                disabled={statusMutation.isPending}
              >
                {statusMutation.isPending ? "Updating..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Schedule Interview Modal */}
      {interviewModalOpen && (
        <Modal
          isOpen={interviewModalOpen}
          onClose={() => setInterviewModalOpen(false)}
          title={`Schedule Interview: ${candidateName}`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              interviewMutation.mutate();
            }}
            style={{ display: "flex", flexDirection: "column", gap: "1rem", padding: "0.5rem 0" }}
          >
            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Interview Format *
              </label>
              <select
                className="input"
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value as any)}
                style={{ width: "100%", height: "38px" }}
              >
                <option value="VIDEO">Video Call (Google Meet / Zoom)</option>
                <option value="IN_PERSON">In-Person at Office</option>
                <option value="PHONE">Phone Screening</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Date & Time *
              </label>
              <input
                type="datetime-local"
                className="input"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
                style={{ width: "100%", height: "38px" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Duration (Minutes)
              </label>
              <select
                className="input"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                style={{ width: "100%", height: "38px" }}
              >
                <option value={30}>30 Minutes</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>60 Minutes</option>
                <option value={90}>90 Minutes</option>
              </select>
            </div>

            {interviewType === "VIDEO" && (
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Meeting Link (e.g. Google Meet URL) *
                </label>
                <input
                  type="url"
                  className="input"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  required
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Instructions / Notes for Candidate
              </label>
              <textarea
                className="input"
                rows={3}
                value={interviewNotes}
                onChange={(e) => setInterviewNotes(e.target.value)}
                placeholder="Bring portfolio, prepare questions..."
                style={{ width: "100%", padding: "0.5rem", fontSize: "0.8125rem" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                onClick={() => setInterviewModalOpen(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={interviewMutation.isPending}
                style={{ fontWeight: 700 }}
              >
                {interviewMutation.isPending ? "Scheduling..." : "Send Interview Invite"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
