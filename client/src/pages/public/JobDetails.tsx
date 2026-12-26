import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock";
import type { GetJobResponse, GetJobSkillsResponse, JobSkill, Job } from "../../types/job";
import {
  Building2,
  MapPin,
  Clock,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  FileText,
  Link2,
  Share2,
  DollarSign,
  Copy,
  Check,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import letterMark from "../../assets/logo/letterMark.png";
import { getPublicJobLabels } from "../../utils/publicJobLabels";

function formatDisplayDate(dateStr?: string | Date | null, fallback = "Recently"): string {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d.toLocaleDateString();
}

export default function JobDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isJobSeeker } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isShareDropdownOpen, setIsShareDropdownOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [applySuccess, setApplySuccess] = useState(false);
  const [applyError, setApplyError] = useState("");

  const shareDropdownRef = useRef<HTMLDivElement>(null);

  // Close share dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (shareDropdownRef.current && !shareDropdownRef.current.contains(event.target as Node)) {
        setIsShareDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsShareDropdownOpen(false);
      }
    }
    if (isShareDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isShareDropdownOpen]);

  // Lock body scroll only when apply modal is open (dropdown does not need scroll lock)
  useBodyScrollLock(isApplyModalOpen);

  // 1. Fetch Job Details
  const {
    data: jobData,
    isLoading: isJobLoading,
    isError: isJobError,
  } = useQuery({
    queryKey: ["job", id],
    queryFn: async () => {
      const response = await api.get<GetJobResponse>(`/jobs/${id}`);
      return response.data.data.job;
    },
    enabled: !!id,
  });

  const { title: jobTitle, company: companyName } = jobData ? getPublicJobLabels(jobData) : { title: "", company: "" };
  useDocumentTitle(jobData ? `Nectar Hub | ${jobTitle}` : "Nectar Hub | Job Details");

  // 2. Fetch Job Skills
  const { data: skillsData } = useQuery({
    queryKey: ["job-skills", id],
    queryFn: async () => {
      const response = await api.get<GetJobSkillsResponse>(`/jobs/${id}/skills`);
      return response.data.data.skills;
    },
    enabled: !!id,
  });

  // 3. Fetch Saved Status (Only if logged in)
  const { data: savedData, isLoading: isSavedLoading } = useQuery({
    queryKey: ["job-saved", id],
    queryFn: async () => {
      const response = await api.get(`/jobs/${id}/saved`);
      return response.data.data.saved as boolean;
    },
    enabled: !!id && !!user,
  });

  const isSaved = !!savedData;

  // 4. Save / Unsave Mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (isSaved) {
        await api.delete(`/jobs/${id}/save`);
      } else {
        await api.post(`/jobs/${id}/save`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-saved", id] });
      queryClient.invalidateQueries({ queryKey: ["savedJobs"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to update saved job.");
    },
  });

  // 5. Apply Mutation
  const applyMutation = useMutation({
    mutationFn: async (data: { cover_letter?: string; cv_url?: string }) => {
      const response = await api.post(`/applications/jobs/${id}/apply`, data);
      return response.data;
    },
    onSuccess: () => {
      setApplySuccess(true);
      setApplyError("");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Failed to submit application";
      setApplyError(msg);
      if (msg.toLowerCase().includes("already applied")) {
        setApplySuccess(true);
      }
    },
  });

  // 6. Fetch Similar Jobs (Must be declared before any early return)
  const { data: similarJobsData } = useQuery({
    queryKey: ["similar-jobs", jobData?.Company?.industry, jobData?.id],
    queryFn: async () => {
      const params: Record<string, string> = { limit: "6" };
      if (jobData?.Company?.industry) {
        params.industry = jobData.Company.industry;
      }
      const response = await api.get<{ data: { jobs: Job[] } }>("/jobs", { params });
      return response.data?.data?.jobs || [];
    },
    enabled: !!jobData?.id,
  });

  const similarJobs = (similarJobsData || [])
    .filter((j: Job) => j.id !== jobData?.id)
    .slice(0, 3);

  const handleSaveClick = () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    saveMutation.mutate();
  };

  const handleApplyClick = () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    if (!isJobSeeker) {
      toast.info("Only Job Seeker accounts can apply for jobs. Please log in with a Job Seeker account.");
      return;
    }
    setIsApplyModalOpen(true);
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setApplyError("");
    applyMutation.mutate({
      cover_letter: coverLetter.trim() || undefined,
      cv_url: cvUrl.trim() || undefined,
    });
  };

  const formatEmploymentType = (type?: string) => {
    switch (type) {
      case "FULL_TIME": return "Full-Time";
      case "PART_TIME": return "Part-Time";
      case "CONTRACT": return "Contract";
      case "INTERNSHIP": return "Internship";
      case "FREELANCE": return "Freelance";
      default: return type || "";
    }
  };

  const formatSalaryNumber = (val?: number | string | null): string => {
    if (val === null || val === undefined || val === "") return "";
    const num = typeof val === "string" ? parseFloat(val) : Number(val);
    if (isNaN(num)) return "";
    return Math.round(num).toLocaleString();
  };

  const formatSalary = () => {
    if (!jobData) return null;
    const currency = jobData.salary_currency || "$";
    const minFormatted = formatSalaryNumber(jobData.salary_min);
    const maxFormatted = formatSalaryNumber(jobData.salary_max);

    if (minFormatted && maxFormatted) {
      return `${currency}${minFormatted} - ${currency}${maxFormatted} / month`;
    }
    if (minFormatted) {
      return `From ${currency}${minFormatted} / month`;
    }
    if (maxFormatted) {
      return `Up to ${currency}${maxFormatted} / month`;
    }
    return "Competitive Salary";
  };

  if (isJobLoading) {
    return (
      <div className="job-details-container">
        <div className="skeleton" style={{ height: "24px", width: "120px", marginBottom: "1.5rem" }} />
        <div className="card" style={{ padding: "2.5rem", marginBottom: "2rem" }}>
          <div style={{ display: "flex", gap: "1.5rem", marginBottom: "1.5rem" }}>
            <div className="skeleton" style={{ width: "64px", height: "64px", borderRadius: "var(--radius-md)" }} />
            <div style={{ flex: 1 }}>
              <div className="skeleton" style={{ height: "28px", width: "60%", marginBottom: "0.5rem" }} />
              <div className="skeleton" style={{ height: "16px", width: "30%" }} />
            </div>
          </div>
          <div className="skeleton" style={{ height: "40px", width: "100%" }} />
        </div>
        <div className="skeleton" style={{ height: "300px", width: "100%", borderRadius: "var(--radius-lg)" }} />
      </div>
    );
  }

  if (isJobError || !jobData) {
    return (
      <div className="job-details-container">
        <div className="card empty-state" style={{ padding: "4rem 2rem" }}>
          <div className="empty-state-icon" style={{ backgroundColor: "var(--danger-bg)", color: "var(--danger)" }}>
            <AlertCircle size={32} />
          </div>
          <h2>Job Opening Not Found</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
            This job listing may have been closed or removed by the employer.
          </p>
          <Link to="/jobs" className="btn btn-primary">
            <ChevronLeft size={16} /> Return to Job Listings
          </Link>
        </div>
      </div>
    );
  }

  const getInitials = (name?: string) => {
    if (!name) return "NH";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const formatSimilarSalary = (j: Job) => {
    const currency = j.salary_currency || "$";
    const minFormatted = formatSalaryNumber(j.salary_min);
    const maxFormatted = formatSalaryNumber(j.salary_max);

    if (minFormatted && maxFormatted) {
      return `${currency}${minFormatted} - ${currency}${maxFormatted}`;
    }
    if (minFormatted) {
      return `From ${currency}${minFormatted}`;
    }
    if (maxFormatted) {
      return `Up to ${currency}${maxFormatted}`;
    }
    return "Competitive";
  };

  const currentUrl = typeof window !== "undefined" ? window.location.href : "";

  const handleCopyLink = async () => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(currentUrl);
      setIsCopied(true);
      toast.success("Job link copied to clipboard!");
      setTimeout(() => setIsCopied(false), 2500);
    } else {
      toast.info("Link ready to copy");
    }
  };

  const handleShareTo = (platform: "telegram" | "linkedin" | "facebook") => {
    const title = jobData ? `${jobTitle} at ${companyName || "Nectar Hub"}` : "Job Opportunity";
    let shareUrl = "";

    switch (platform) {
      case "telegram":
        shareUrl = `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(`Check out this role: ${title}`)}`;
        break;
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl)}`;
        break;
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`;
        break;
    }

    if (shareUrl) {
      window.open(shareUrl, "_blank", "noopener,noreferrer,width=600,height=520");
    }
  };

  return (
    <div className="job-details-container">
      {/* Back Navigation & Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        <BackButton label="Back to Jobs" fallback="/jobs" style={{ marginBottom: 0 }} />
        <div className="breadcrumb" style={{ margin: 0 }}>
          <Link to="/jobs" style={{ textDecoration: "none", color: "inherit" }}>
            All Jobs
          </Link>
          <span>/</span>
          <span style={{ color: "var(--color-text)", fontWeight: 600, maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={jobTitle}>
            {jobTitle}
          </span>
        </div>
      </div>

      {/* Two Column Layout matching Unified Specification */}
      <div className="job-details-reference-layout">
        {/* Left Column (Main Details Cards) */}
        <div className="job-details-main-column">
          {/* Card 1: Job Header Card */}
          <div className="card job-details-header-card">
            <div className="job-details-header-brand-row" style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.875rem" }}>
              <div className="job-card-logo-box" style={{ width: "54px", height: "54px", borderRadius: "12px" }}>
                {jobData.Company?.logo_url ? (
                  <img
                    src={jobData.Company.logo_url}
                    alt={companyName}
                    className="job-card-logo-img"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = letterMark;
                      e.currentTarget.className = "job-card-logo-fallback";
                    }}
                  />
                ) : (
                  <img
                    src={letterMark}
                    alt={companyName || "Nectar Partner"}
                    className="job-card-logo-fallback"
                  />
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="job-details-header-top" style={{ marginBottom: "0.25rem" }}>
                  <h1 className="job-details-title" style={{ margin: 0 }}>
                    {jobTitle}
                  </h1>
                  <span className={`job-card-type-pill ${jobData.employment_type?.toLowerCase().replace(/_/g, "-") || ""}`}>
                    {formatEmploymentType(jobData.employment_type)}
                  </span>
                </div>
                <div className="job-details-company-sub" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Building2 size={15} style={{ color: "var(--color-text-muted)" }} />
                  <span>{companyName || "Nectar Hub Partner"}</span>
                </div>
              </div>
            </div>

            {/* Meta Row: Location, Salary, Deadline */}
            <div className="job-details-meta-row">
              <div className="job-details-meta-item">
                <MapPin size={16} style={{ color: "#6f6861" }} />
                <span>{jobData.location || "Location not specified"}</span>
              </div>

              <div className="job-details-meta-item">
                <DollarSign size={16} style={{ color: "#6f6861" }} />
                <span>{formatSalary()}</span>
              </div>

              <div className="job-details-meta-item">
                <Clock size={16} style={{ color: "#6f6861" }} />
                <span>{jobData.application_deadline ? formatDisplayDate(jobData.application_deadline) : "No closing date"}</span>
              </div>
            </div>
          </div>

          {/* Card 2: About Company Card */}
          <div className="card job-details-about-company-card">
            <div className="about-company-header" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div className="job-card-logo-box" style={{ width: "36px", height: "36px", borderRadius: "8px" }}>
                <img
                  src={jobData.Company?.logo_url || letterMark}
                  alt={companyName || "Company"}
                  style={{
                    width: jobData.Company?.logo_url ? "100%" : "20px",
                    height: jobData.Company?.logo_url ? "100%" : "20px",
                    objectFit: jobData.Company?.logo_url ? "cover" : "contain",
                  }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = letterMark;
                    e.currentTarget.style.width = "20px";
                    e.currentTarget.style.height = "20px";
                    e.currentTarget.style.objectFit = "contain";
                  }}
                />
              </div>
              <h3 style={{ margin: 0 }}>About {companyName || "the Employer"}</h3>
            </div>
            <p className="about-company-text">
              {jobData.Company?.description || "HR Outsourcing, Training and Development, Project Staff Outsourcing, Job Posting & Corporate Talent Matchmaking in Cambodia."}
            </p>
            <Link to={`/jobs?company=${encodeURIComponent(jobData.Company?.name || "")}`} className="about-company-link">
              View company profile →
            </Link>
          </div>

          {/* Card 3: Job Description & Details Card */}
          <div className="card job-details-body-card">
            <h3 className="job-section-title">Job Description</h3>
            <p className="job-description-paragraph">
              {jobData.description}
            </p>

            {/* Responsibilities */}
            <h3 className="job-section-title" style={{ marginTop: "2rem" }}>Responsibilities</h3>
            {jobData.responsibilities ? (
              <div className="job-bullets-content">
                {jobData.responsibilities.split("\n").filter(Boolean).map((resp, i) => (
                  <div key={i} className="job-bullet-item">
                    <span className="bullet-dot">•</span>
                    <span>{resp.replace(/^[-•*]\s*/, "")}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="job-bullets-content">
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Execute core daily operational tasks according to organizational standards and deadlines.</span></div>
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Collaborate with cross-functional teams to identify and resolve workflow bottlenecks.</span></div>
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Conduct regular audits, reporting, and continuous improvement initiatives.</span></div>
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Maintain comprehensive documentation, compliance standards, and risk protocols.</span></div>
              </div>
            )}

            {/* Requirements */}
            <h3 className="job-section-title" style={{ marginTop: "2rem" }}>Requirements</h3>
            {jobData.requirements ? (
              <div className="job-bullets-content">
                {jobData.requirements.split("\n").filter(Boolean).map((req, i) => (
                  <div key={i} className="job-bullet-item">
                    <span className="bullet-dot">•</span>
                    <span>{req.replace(/^[-•*]\s*/, "")}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="job-bullets-content">
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Bachelor's degree or vocational diploma in a related discipline or equivalent experience.</span></div>
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Proven experience and strong domain knowledge in operational management or industry standards.</span></div>
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Excellent communication, organizational, and problem-solving abilities.</span></div>
                <div className="job-bullet-item"><span className="bullet-dot">•</span><span>Fluency in Khmer and professional proficiency in English.</span></div>
              </div>
            )}

            {/* Technical Skills */}
            {skillsData && skillsData.length > 0 && (
              <>
                <h3 className="job-section-title" style={{ marginTop: "2rem" }}>Required Skills</h3>
                <div className="skills-container" style={{ marginTop: "0.75rem" }}>
                  {skillsData.map((s: JobSkill) => (
                    <span
                      key={s.id}
                      className={`skill-tag ${s.is_required ? "" : "preferred"}`}
                    >
                      {s.skill_name}
                      {s.is_required && <span style={{ fontSize: "0.6875rem", opacity: 0.8 }}>(Required)</span>}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Sticky Sidebar Column matching Reference Image 3 */}
        <aside className="job-details-sidebar-column">
          <div className="card job-details-sidebar-card">
            <h3 className="sidebar-apply-title">Apply for Position</h3>

            {/* Main Apply Button */}
            {applySuccess ? (
              <div className="badge badge-success" style={{ width: "100%", justifyContent: "center", padding: "0.85rem", fontSize: "0.9375rem", marginBottom: "1rem" }}>
                <CheckCircle2 size={18} /> Application Submitted
              </div>
            ) : jobData.status !== "PUBLISHED" || jobData.is_expired ? (
              <div className="badge" style={{ width: "100%", justifyContent: "center", padding: "0.85rem", fontSize: "0.9375rem", marginBottom: "1rem" }}>
                Not accepting applications
              </div>
            ) : (
              <button
                type="button"
                onClick={handleApplyClick}
                className="btn-apply-full-blue"
              >
                Apply Now
              </button>
            )}

            {/* Save Job & Share Job Action Buttons */}
            <div className="sidebar-actions-pair">
              <button
                type="button"
                onClick={handleSaveClick}
                disabled={saveMutation.isPending || isSavedLoading}
                className={`sidebar-action-btn ${isSaved ? "saved" : ""}`}
              >
                {isSaved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                <span>{isSaved ? "Saved" : "Save"}</span>
              </button>

              <div className="share-dropdown-anchor" ref={shareDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsShareDropdownOpen((prev) => !prev)}
                  className={`sidebar-action-btn ${isShareDropdownOpen ? "active" : ""}`}
                  aria-expanded={isShareDropdownOpen}
                >
                  <Share2 size={16} />
                  <span>Share</span>
                </button>

                {isShareDropdownOpen && (
                  <div className="share-dropdown-menu" role="menu">
                    <button
                      type="button"
                      className="share-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        handleShareTo("telegram");
                        setIsShareDropdownOpen(false);
                      }}
                    >
                      <span className="share-item-icon telegram">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.52 2.77-1.17 3.35-1.37 3.73-1.37.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
                        </svg>
                      </span>
                      <span>Telegram</span>
                    </button>

                    <button
                      type="button"
                      className="share-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        handleShareTo("linkedin");
                        setIsShareDropdownOpen(false);
                      }}
                    >
                      <span className="share-item-icon linkedin">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.79v8.37H6.46v-8.37M7.86 6.3a1.63 1.63 0 1 0 0 3.26 1.63 1.63 0 0 0 0-3.26z" />
                        </svg>
                      </span>
                      <span>LinkedIn</span>
                    </button>

                    <button
                      type="button"
                      className="share-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        handleShareTo("facebook");
                        setIsShareDropdownOpen(false);
                      }}
                    >
                      <span className="share-item-icon facebook">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                      </span>
                      <span>Facebook</span>
                    </button>

                    <div className="share-dropdown-divider" />

                    <button
                      type="button"
                      className="share-dropdown-item"
                      role="menuitem"
                      onClick={handleCopyLink}
                    >
                      <span className="share-item-icon copy">
                        {isCopied ? <Check size={13} style={{ color: "#059669" }} /> : <Copy size={13} />}
                      </span>
                      <span style={{ color: isCopied ? "#059669" : undefined, fontWeight: isCopied ? 700 : undefined }}>
                        {isCopied ? "Link Copied!" : "Copy Link"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Specifications Specs Table */}
            <div className="job-specs-table">
              <div className="job-spec-row">
                <span className="job-spec-label">Employment Type</span>
                <span className="job-spec-value">{formatEmploymentType(jobData.employment_type)}</span>
              </div>

              <div className="job-spec-row">
                <span className="job-spec-label">Industry</span>
                <span className="job-spec-value">{jobData.Company?.industry || "Corporate Group"}</span>
              </div>

              <div className="job-spec-row">
                <span className="job-spec-label">Salary Range</span>
                <span className="job-spec-value" style={{ fontWeight: 700, color: "var(--color-primary-text)" }}>{formatSalary()}</span>
              </div>

              <div className="job-spec-row">
                <span className="job-spec-label">Location</span>
                <span className="job-spec-value">{jobData.location || "Location not specified"}</span>
              </div>

              <div className="job-spec-row">
                <span className="job-spec-label">Deadline</span>
                <span className="job-spec-value">{jobData.application_deadline ? formatDisplayDate(jobData.application_deadline) : "To be decided"}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Similar Jobs Section */}
      {similarJobs && similarJobs.length > 0 && (
        <section className="similar-jobs-section">
          <div className="similar-jobs-header">
            <div>
              <h2 className="similar-jobs-title">Similar Opportunities</h2>
              <p className="similar-jobs-sub">
                Explore handpicked roles in {jobData.Company?.industry || "this category"}
              </p>
            </div>
            <Link
              to={`/jobs${jobData.Company?.industry ? `?industry=${encodeURIComponent(jobData.Company.industry)}` : ""}`}
              className="similar-jobs-link"
            >
              <span>View all matching roles</span>
              <ChevronRight size={16} />
            </Link>
          </div>

          <div className="similar-jobs-grid">
            {similarJobs.map((simJob: Job) => {
              const { title, company } = getPublicJobLabels(simJob);
              return (
                <Link
                  key={simJob.id}
                  to={`/jobs/${simJob.id}`}
                  className="similar-job-card"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                >
                  <div>
                    <div className="similar-job-top">
                      <div className="similar-job-logo">
                        {simJob.Company?.logo_url ? (
                          <img
                            src={simJob.Company.logo_url}
                            alt={company}
                            style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "10px" }}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = letterMark;
                              e.currentTarget.style.width = "24px";
                              e.currentTarget.style.height = "24px";
                              e.currentTarget.style.objectFit = "contain";
                            }}
                          />
                        ) : (
                          <img
                            src={letterMark}
                            alt={company || "Nectar"}
                            style={{ width: "24px", height: "24px", objectFit: "contain" }}
                          />
                        )}
                      </div>
                      <span className="similar-job-salary">{formatSimilarSalary(simJob)}</span>
                    </div>

                    <h3 className="similar-job-title" title={title}>
                      {title}
                    </h3>
                    <div className="similar-job-company">
                      {company || "Nectar Partner"}
                    </div>
                  </div>

                  <div className="similar-job-meta">
                    <span className="similar-job-tag">
                      <Clock size={12} />
                      {formatEmploymentType(simJob.employment_type)}
                    </span>
                    {simJob.location && (
                      <span className="similar-job-tag">
                        <MapPin size={12} />
                        {simJob.location}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Apply Modal */}
      {isApplyModalOpen && createPortal(
        <div
          className="modal-overlay"
          role="presentation"
          onClick={(e) => { if (e.target === e.currentTarget) setIsApplyModalOpen(false); }}
          onKeyDown={(e) => { if (e.key === "Escape") setIsApplyModalOpen(false); }}
        >
          <div
            className="modal-content"
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-modal-title"
            style={{ maxWidth: "560px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 style={{ margin: "0 0 0.25rem 0", fontSize: "1.25rem" }}>Apply for {jobTitle}</h2>
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  {companyName}
                </p>
              </div>
              <button onClick={() => setIsApplyModalOpen(false)} className="btn-icon">
                <X size={20} />
              </button>
            </div>

            {applySuccess ? (
              <div className="modal-body" style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    backgroundColor: "var(--success-bg)",
                    color: "var(--success)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 1.25rem",
                  }}
                >
                  <CheckCircle2 size={32} />
                </div>
                <h3 style={{ margin: "0 0 0.5rem 0" }}>Application Submitted</h3>
                <p style={{ color: "var(--text-muted)", margin: "0 0 1.5rem 0", lineHeight: 1.5 }}>
                  The hiring team has received your application.
                </p>
                <button onClick={() => setIsApplyModalOpen(false)} className="btn btn-primary">
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit}>
                <div className="modal-body">
                  {applyError && (
                    <div
                      style={{
                        padding: "0.75rem",
                        marginBottom: "1rem",
                        backgroundColor: "var(--danger-bg)",
                        color: "var(--danger)",
                        borderRadius: "var(--radius-md)",
                        fontSize: "0.875rem",
                      }}
                    >
                      {applyError}
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label" style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                      <FileText size={15} /> Cover Letter <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span>
                    </label>
                    <textarea
                      className="input-field"
                      rows={5}
                      placeholder="Why are you a good fit for this role?"
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      maxLength={5000}
                    />
                    <div style={{ fontSize: "0.75rem", color: "var(--text-light)", textAlign: "right", marginTop: "0.25rem" }}>
                      {coverLetter.length} / 5000 characters
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                      <Link2 size={15} /> CV / Portfolio URL <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span>
                    </label>
                    <input
                      type="url"
                      className="input-field"
                      placeholder="https://example.com/my-resume.pdf"
                      value={cvUrl}
                      onChange={(e) => setCvUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    onClick={() => setIsApplyModalOpen(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={applyMutation.isPending}
                    className="btn btn-primary"
                  >
                    {applyMutation.isPending ? (
                      <>
                        <Loader2 size={16} className="spinner" /> Submitting...
                      </>
                    ) : (
                      "Submit Application"
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
