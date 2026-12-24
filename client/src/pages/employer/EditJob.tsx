import { useState, useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import type {
  Job,
  GetJobResponse,
  EmploymentType,
  ExperienceLevel,
  WorkplaceType,
  SalaryType,
  PayPeriod,
  JobStatus,
} from "../../types/job";
import JobSkillsManager from "../../components/employer/JobSkillsManager";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Users,
  ExternalLink,
  Briefcase,
  DollarSign,
  ListChecks,
} from "lucide-react";
import { useCategories } from "../../hooks/usePublicData";
import { getApiError } from "../../utils/apiError";
import BackButton from "../../components/common/BackButton";

export default function EditJob() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const isJustCreated = searchParams.get("created") === "true";

  // Basic Info
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const { data: categories = [] } = useCategories();
  const [vacancyCount, setVacancyCount] = useState<number>(1);
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType>("ONSITE");
  const [employmentType, setEmploymentType] = useState<EmploymentType>("FULL_TIME");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | "">("MID");
  const [location, setLocation] = useState("");

  // Description & Requirements
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [responsibilities, setResponsibilities] = useState("");
  const [benefitsInput, setBenefitsInput] = useState("");

  // Compensation
  const [salaryType, setSalaryType] = useState<SalaryType>("RANGE");
  const [salaryMin, setSalaryMin] = useState<string>("");
  const [salaryMax, setSalaryMax] = useState<string>("");
  const [salaryCurrency, setSalaryCurrency] = useState("USD");
  const [payPeriod, setPayPeriod] = useState<PayPeriod>("MONTHLY");
  const [isSalaryVisible, setIsSalaryVisible] = useState(true);

  // Application Settings
  const [applicationDeadline, setApplicationDeadline] = useState("");
  const [status, setStatus] = useState<JobStatus>("PUBLISHED");
  const [requireCv, setRequireCv] = useState(true);
  const [requireCoverLetter, setRequireCoverLetter] = useState(false);
  const [requirePortfolio, setRequirePortfolio] = useState(false);
  const [requireExpectedSalary, setRequireExpectedSalary] = useState(false);

  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    isJustCreated ? "Job created successfully! Add skill tags below to improve matching." : ""
  );

  const { data: job, isLoading, error } = useQuery<Job>({
    queryKey: ["job", id],
    queryFn: async () => {
      const res = await api.get<GetJobResponse>(`/jobs/${id}`);
      return res.data.data.job;
    },
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (job) {
      setTitle(job.title || "");
      setDepartment(job.department || "");
      setCategoryId(job.category_id || "");
      setVacancyCount(job.vacancy_count || 1);
      setWorkplaceType(job.workplace_type || (job.is_remote ? "REMOTE" : "ONSITE"));
      setEmploymentType(job.employment_type || "FULL_TIME");
      setExperienceLevel(job.experience_level || "");
      setLocation(job.location || "");

      setDescription(job.description || "");
      setRequirements(job.requirements || "");
      setResponsibilities(job.responsibilities || "");
      setBenefitsInput((job.benefits || []).join(", "));

      setSalaryType(job.salary_type || "RANGE");
      setSalaryMin(job.salary_min !== null && job.salary_min !== undefined ? String(job.salary_min) : "");
      setSalaryMax(job.salary_max !== null && job.salary_max !== undefined ? String(job.salary_max) : "");
      setSalaryCurrency(job.salary_currency || "USD");
      setPayPeriod(job.pay_period || "MONTHLY");
      setIsSalaryVisible(job.is_salary_visible !== false);

      setApplicationDeadline(job.application_deadline ? job.application_deadline.substring(0, 10) : "");
      setStatus(job.status || "DRAFT");

      const reqs = job.application_requirements;
      if (reqs) {
        setRequireCv(reqs.require_cv !== false);
        setRequireCoverLetter(Boolean(reqs.require_cover_letter));
        setRequirePortfolio(Boolean(reqs.require_portfolio));
        setRequireExpectedSalary(Boolean(reqs.require_expected_salary));
      }
    }
  }, [job]);

  const updateMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.put(`/jobs/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job", id] });
      queryClient.invalidateQueries({ queryKey: ["myJobs"] });
      queryClient.invalidateQueries({ queryKey: ["employerDashboard"] });
      setSuccessMessage("Job details updated successfully!");
      setFormError("");
      setTimeout(() => setSuccessMessage(""), 3500);
    },
    onError: (err: any) => {
      setFormError(getApiError(err, "Failed to update job posting"));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (title.trim().length < 3) {
      setFormError("Job title must be at least 3 characters.");
      return;
    }

    if (description.trim().length < 20) {
      setFormError("Description must be at least 20 characters.");
      return;
    }

    if (location.trim().length < 2) {
      setFormError("Location is required.");
      return;
    }

    const benefitsArray = benefitsInput
      .split(",")
      .map((b) => b.trim())
      .filter(Boolean);

    const payload: any = {
      title: title.trim(),
      department: department.trim() || undefined,
      category_id: categoryId || null,
      vacancy_count: vacancyCount > 0 ? vacancyCount : 1,
      workplace_type: workplaceType,
      is_remote: workplaceType === "REMOTE",
      employment_type: employmentType,
      experience_level: experienceLevel || undefined,
      location: location.trim(),
      description: description.trim(),
      requirements: requirements.trim() || undefined,
      responsibilities: responsibilities.trim() || undefined,
      benefits: benefitsArray,
      salary_type: salaryType,
      salary_min: salaryType === "RANGE" && salaryMin ? parseFloat(salaryMin) : salaryType === "FIXED" && salaryMin ? parseFloat(salaryMin) : null,
      salary_max: salaryType === "RANGE" && salaryMax ? parseFloat(salaryMax) : salaryType === "FIXED" && salaryMin ? parseFloat(salaryMin) : null,
      salary_currency: salaryCurrency,
      pay_period: payPeriod,
      is_salary_visible: isSalaryVisible,
      application_deadline: applicationDeadline ? new Date(applicationDeadline).toISOString() : null,
      application_requirements: {
        require_cv: requireCv,
        require_cover_letter: requireCoverLetter,
        require_portfolio: requirePortfolio,
        require_expected_salary: requireExpectedSalary,
      },
      status,
    };

    updateMutation.mutate(payload);
  };

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "4rem 1.5rem" }}>
        <Loader2 className="animate-spin" size={28} style={{ color: "var(--color-primary-text)", margin: "0 auto" }} />
        <div style={{ marginTop: "0.75rem", color: "var(--color-text-secondary)", fontSize: "0.875rem" }}>
          Loading vacancy details...
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto", textAlign: "center" }}>
        <AlertCircle size={36} style={{ color: "#ef4444", margin: "0 auto 1rem" }} />
        <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Job Not Found</h3>
        <p style={{ color: "var(--color-text-secondary)", fontSize: "0.875rem" }}>
          The requested job posting does not exist or you do not have permission to manage it.
        </p>
        <Link to="/employer/jobs" className="btn btn-secondary" style={{ marginTop: "1rem" }}>
          Return to Jobs
        </Link>
      </div>
    );
  }

  return (
    <div style={{ padding: "1.75rem", maxWidth: "920px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.5rem" }}>
        <BackButton label="Back to Jobs" fallback="/employer/jobs" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginTop: "0.5rem" }}>
          <div>
            <h1 style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0 0 0.25rem" }}>
              Edit Vacancy: {job.title}
            </h1>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
              Update role criteria, compensation, and application settings.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <Link
              to={`/employer/jobs/${job.id}/applicants`}
              className="btn btn-secondary"
              style={{ fontSize: "0.8125rem", padding: "0.45rem 0.85rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
            >
              <Users size={14} />
              <span>Applicants ({job.Applications?.length || 0})</span>
            </Link>
            <a
              href={`/jobs/${job.id}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
              style={{ fontSize: "0.8125rem", padding: "0.45rem 0.85rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
            >
              <ExternalLink size={14} />
              <span>Preview Public</span>
            </a>
          </div>
        </div>
      </div>

      {successMessage && (
        <div
          style={{
            padding: "0.875rem 1.25rem",
            borderRadius: "10px",
            background: "rgba(34, 197, 94, 0.1)",
            border: "1px solid rgba(34, 197, 94, 0.25)",
            color: "#16a34a",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            marginBottom: "1.5rem",
            fontSize: "0.875rem",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {formError && (
        <div
          style={{
            padding: "0.875rem 1.25rem",
            borderRadius: "10px",
            background: "rgba(239, 68, 68, 0.1)",
            color: "#dc2626",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            marginBottom: "1.5rem",
            fontSize: "0.875rem",
          }}
        >
          <AlertCircle size={18} />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        {/* Section 1: Role Specifications */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Briefcase size={18} style={{ color: "var(--color-primary-text)" }} />
            <span>Role Specifications</span>
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div>
              <label htmlFor="title" style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Job Title *
              </label>
              <input
                id="title"
                name="title"
                type="text"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                style={{ width: "100%", height: "40px" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Department / Team
                </label>
                <input
                  type="text"
                  className="input"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Product Engineering"
                  style={{ width: "100%", height: "40px" }}
                />
              </div>

              <div>
                <label htmlFor="category" style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Category
                </label>
                <select
                  id="category"
                  className="input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="">No category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Number of Openings
                </label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={vacancyCount}
                  onChange={(e) => setVacancyCount(parseInt(e.target.value, 10) || 1)}
                  style={{ width: "100%", height: "40px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Workplace Type *
                </label>
                <select
                  className="input"
                  value={workplaceType}
                  onChange={(e) => setWorkplaceType(e.target.value as WorkplaceType)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="ONSITE">On-site</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="REMOTE">Fully Remote</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Employment Type *
                </label>
                <select
                  className="input"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="FULL_TIME">Full-time</option>
                  <option value="PART_TIME">Part-time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="FREELANCE">Freelance</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Experience Level
                </label>
                <select
                  className="input"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="ENTRY">Entry Level (0-1 yrs)</option>
                  <option value="JUNIOR">Junior (1-2 yrs)</option>
                  <option value="MID">Mid Level (2-4 yrs)</option>
                  <option value="SENIOR">Senior (5+ yrs)</option>
                  <option value="LEAD">Lead / Manager</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Job Location *
              </label>
              <input
                type="text"
                className="input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                style={{ width: "100%", height: "40px" }}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Compensation */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <DollarSign size={18} style={{ color: "var(--color-primary-text)" }} />
            <span>Salary & Compensation</span>
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Salary Structure
                </label>
                <select
                  className="input"
                  value={salaryType}
                  onChange={(e) => setSalaryType(e.target.value as SalaryType)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="RANGE">Salary Range (Min - Max)</option>
                  <option value="FIXED">Fixed Amount</option>
                  <option value="NEGOTIABLE">Negotiable</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Currency
                </label>
                <select
                  className="input"
                  value={salaryCurrency}
                  onChange={(e) => setSalaryCurrency(e.target.value)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="USD">USD ($)</option>
                  <option value="KHR">KHR (៛)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Payment Period
                </label>
                <select
                  className="input"
                  value={payPeriod}
                  onChange={(e) => setPayPeriod(e.target.value as PayPeriod)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="MONTHLY">Per Month</option>
                  <option value="HOURLY">Per Hour</option>
                  <option value="YEARLY">Per Year</option>
                </select>
              </div>
            </div>

            {salaryType === "RANGE" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                    Minimum ({salaryCurrency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="input"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    style={{ width: "100%", height: "40px" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                    Maximum ({salaryCurrency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="input"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    style={{ width: "100%", height: "40px" }}
                  />
                </div>
              </div>
            )}

            {salaryType === "FIXED" && (
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Exact Amount ({salaryCurrency})
                </label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  style={{ width: "100%", height: "40px" }}
                />
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginTop: "0.25rem" }}>
              <input
                type="checkbox"
                id="isSalaryVisibleEdit"
                checked={isSalaryVisible}
                onChange={(e) => setIsSalaryVisible(e.target.checked)}
                style={{ width: "16px", height: "16px", cursor: "pointer" }}
              />
              <label htmlFor="isSalaryVisibleEdit" style={{ fontSize: "0.875rem", cursor: "pointer", fontWeight: 500 }}>
                Display salary information publicly on job card
              </label>
            </div>
          </div>
        </div>

        {/* Section 3: Job Description & Details */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 1.25rem" }}>
            Job Description & Scope
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Job Overview & Summary *
              </label>
              <textarea
                className="input"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                style={{ width: "100%", padding: "0.75rem", fontSize: "0.875rem" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Responsibilities
              </label>
              <textarea
                className="input"
                rows={4}
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.target.value)}
                style={{ width: "100%", padding: "0.75rem", fontSize: "0.875rem" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Qualifications & Skills Requirements
              </label>
              <textarea
                className="input"
                rows={4}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                style={{ width: "100%", padding: "0.75rem", fontSize: "0.875rem" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Company Benefits (Comma-separated)
              </label>
              <input
                type="text"
                className="input"
                value={benefitsInput}
                onChange={(e) => setBenefitsInput(e.target.value)}
                style={{ width: "100%", height: "40px" }}
              />
            </div>
          </div>
        </div>

        {/* Section 4: Application Requirements & Status */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ListChecks size={18} style={{ color: "var(--color-primary-text)" }} />
            <span>Requirements & Publishing Status</span>
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={requireCv}
                  onChange={(e) => setRequireCv(e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
                <span>Require CV / Resume</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={requireCoverLetter}
                  onChange={(e) => setRequireCoverLetter(e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
                <span>Require Cover Letter</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={requirePortfolio}
                  onChange={(e) => setRequirePortfolio(e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
                <span>Require Portfolio Link</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={requireExpectedSalary}
                  onChange={(e) => setRequireExpectedSalary(e.target.checked)}
                  style={{ width: "16px", height: "16px" }}
                />
                <span>Require Expected Salary</span>
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "0.5rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Application Deadline
                </label>
                <input
                  type="date"
                  className="input"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  style={{ width: "100%", height: "40px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Status
                </label>
                <select
                  className="input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as JobStatus)}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="PUBLISHED">Published (Active)</option>
                  <option value="PAUSED">Paused (Applications paused)</option>
                  <option value="DRAFT">Draft</option>
                  <option value="CLOSED">Closed</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
          <Link to="/employer/jobs" className="btn btn-secondary">
            Cancel
          </Link>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={updateMutation.isPending}
            style={{
              padding: "0.65rem 1.75rem",
              fontWeight: 700,
              backgroundColor: "var(--color-primary, #ffe17c)",
              color: "#111827",
            }}
          >
            {updateMutation.isPending ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem" }}>
                <Loader2 size={16} className="animate-spin" />
                <span>Saving Changes...</span>
              </span>
            ) : (
              <span>Update Vacancy</span>
            )}
          </button>
        </div>
      </form>

      {/* Embedded Job Skills Manager */}
      <div style={{ marginTop: "2.5rem" }}>
        <JobSkillsManager jobId={job.id} jobTitle={job.title} />
      </div>
    </div>
  );
}
