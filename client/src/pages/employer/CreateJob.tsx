import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import { useEmployerCompany } from "../../contexts/EmployerCompanyContext";
import type {
  EmploymentType,
  ExperienceLevel,
  WorkplaceType,
  SalaryType,
  PayPeriod,
} from "../../types/job";
import {
  Briefcase,
  AlertCircle,
  Loader2,
  CheckCircle2,
  DollarSign,
  MapPin,
  ListChecks,
} from "lucide-react";
import { useCategories } from "../../hooks/usePublicData";
import { getApiError } from "../../utils/apiError";
import BackButton from "../../components/common/BackButton";

export default function CreateJob() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { company, isApproved, isLoading: loadingCompany } = useEmployerCompany();

  // Basic Information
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
  const [benefitsInput, setBenefitsInput] = useState("Health Insurance, Annual Bonus, Flexible Hours");

  // Compensation
  const [salaryType, setSalaryType] = useState<SalaryType>("RANGE");
  const [salaryMin, setSalaryMin] = useState<string>("");
  const [salaryMax, setSalaryMax] = useState<string>("");
  const [salaryCurrency, setSalaryCurrency] = useState("USD");
  const [payPeriod, setPayPeriod] = useState<PayPeriod>("MONTHLY");
  const [isSalaryVisible, setIsSalaryVisible] = useState(true);

  // Application Settings
  const [applicationDeadline, setApplicationDeadline] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [requireCv, setRequireCv] = useState(true);
  const [requireCoverLetter, setRequireCoverLetter] = useState(false);
  const [requirePortfolio, setRequirePortfolio] = useState(false);
  const [requireExpectedSalary, setRequireExpectedSalary] = useState(false);

  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (company?.city && !location) {
      setLocation(`${company.city}, ${company.country || "Cambodia"}`);
    }
  }, [company, location]);

  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post("/jobs", payload);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["myJobs"] });
      queryClient.invalidateQueries({ queryKey: ["employerDashboard"] });
      const createdJobId = data.data?.job?.id;
      if (createdJobId) {
        navigate(`/employer/jobs/${createdJobId}/edit?created=true`);
      } else {
        navigate("/employer/jobs");
      }
    },
    onError: (err: any) => {
      setFormError(getApiError(err, "Failed to create job posting"));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!company?.id) {
      setFormError("Company profile is required to post jobs.");
      return;
    }

    if (!isApproved) {
      setFormError("Your company account must be approved by Super Admin before posting jobs.");
      return;
    }

    if (title.trim().length < 3) {
      setFormError("Job title must be at least 3 characters.");
      return;
    }

    if (description.trim().length < 20) {
      setFormError("Job description must be at least 20 characters.");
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
      company_id: company.id,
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
      salary_min: salaryType === "RANGE" && salaryMin ? parseFloat(salaryMin) : salaryType === "FIXED" && salaryMin ? parseFloat(salaryMin) : undefined,
      salary_max: salaryType === "RANGE" && salaryMax ? parseFloat(salaryMax) : salaryType === "FIXED" && salaryMin ? parseFloat(salaryMin) : undefined,
      salary_currency: salaryCurrency,
      pay_period: payPeriod,
      is_salary_visible: isSalaryVisible,
      application_deadline: applicationDeadline ? new Date(applicationDeadline).toISOString() : undefined,
      application_requirements: {
        require_cv: requireCv,
        require_cover_letter: requireCoverLetter,
        require_portfolio: requirePortfolio,
        require_expected_salary: requireExpectedSalary,
      },
      status,
    };

    createMutation.mutate(payload);
  };

  if (loadingCompany) {
    return (
      <div style={{ textAlign: "center", padding: "4rem 1.5rem" }}>
        <Loader2 className="animate-spin" size={28} style={{ color: "var(--color-primary-text)", margin: "0 auto" }} />
        <div style={{ marginTop: "0.75rem", color: "var(--color-text-secondary)", fontSize: "0.875rem" }}>
          Loading company profile...
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "1.75rem", maxWidth: "920px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.5rem" }}>
        <BackButton label="Back to My Jobs" fallback="/employer/jobs" />
        <h1 style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0.5rem 0 0.25rem" }}>
          Post a New Vacancy
        </h1>
        <p style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
          Create an official job posting under {company?.name || "your company"}.
        </p>
      </div>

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
        {/* Section 1: Basic Role Details */}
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
                placeholder="e.g. Senior Frontend Engineer"
                required
                style={{ width: "100%", height: "40px" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
              <div>
                <label htmlFor="department" style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                  Department / Team
                </label>
                <input
                  id="department"
                  name="department"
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
              <label htmlFor="location" style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Job Location *
              </label>
              <input
                id="location"
                name="location"
                type="text"
                className="input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Phnom Penh, Cambodia"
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
                    placeholder="e.g. 1000"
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
                    placeholder="e.g. 2000"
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
                  placeholder="e.g. 1500"
                  style={{ width: "100%", height: "40px" }}
                />
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginTop: "0.25rem" }}>
              <input
                type="checkbox"
                id="isSalaryVisible"
                checked={isSalaryVisible}
                onChange={(e) => setIsSalaryVisible(e.target.checked)}
                style={{ width: "16px", height: "16px", cursor: "pointer" }}
              />
              <label htmlFor="isSalaryVisible" style={{ fontSize: "0.875rem", cursor: "pointer", fontWeight: 500 }}>
                Display salary information publicly on job card (Increases applicant response rate)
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
              <label htmlFor="description" style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Job Overview & Summary *
              </label>
              <textarea
                id="description"
                name="description"
                className="input"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide a detailed summary of the position, team mission, and impact..."
                required
                style={{ width: "100%", padding: "0.75rem", fontSize: "0.875rem" }}
              />
            </div>

            <div>
              <label htmlFor="responsibilities" style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Responsibilities
              </label>
              <textarea
                id="responsibilities"
                name="responsibilities"
                className="input"
                rows={4}
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.target.value)}
                placeholder="List key daily responsibilities and deliverables..."
                style={{ width: "100%", padding: "0.75rem", fontSize: "0.875rem" }}
              />
            </div>

            <div>
              <label htmlFor="requirements" style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                Qualifications & Skills Requirements
              </label>
              <textarea
                id="requirements"
                name="requirements"
                className="input"
                rows={4}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="List required skills, qualifications, and domain background..."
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
                placeholder="Health Insurance, Annual Bonus, Flexible Hours, Gym"
                style={{ width: "100%", height: "40px" }}
              />
            </div>
          </div>
        </div>

        {/* Section 4: Application Requirements & Deadline */}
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
            <span>Application Requirements & Visibility</span>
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
                  Publishing Status
                </label>
                <select
                  className="input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                  style={{ width: "100%", height: "40px" }}
                >
                  <option value="PUBLISHED">Publish immediately</option>
                  <option value="DRAFT">Save as Draft</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
          <button
            type="button"
            onClick={() => navigate("/employer/jobs")}
            className="btn btn-secondary"
            disabled={createMutation.isPending}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={createMutation.isPending}
            style={{
              padding: "0.65rem 1.75rem",
              fontWeight: 700,
              backgroundColor: "var(--color-primary, #ffe17c)",
              color: "#111827",
            }}
          >
            {createMutation.isPending ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem" }}>
                <Loader2 size={16} className="animate-spin" />
                <span>Saving Vacancy...</span>
              </span>
            ) : (
              <span>{status === "PUBLISHED" ? "Publish Vacancy" : "Save as Draft"}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
