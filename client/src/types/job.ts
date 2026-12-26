export type EmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "INTERNSHIP"
  | "CONTRACT"
  | "FREELANCE";

export type ExperienceLevel =
  | "ENTRY"
  | "JUNIOR"
  | "MID"
  | "SENIOR"
  | "LEAD";

export type WorkplaceType = "ONSITE" | "HYBRID" | "REMOTE";
export type SalaryType = "FIXED" | "RANGE" | "NEGOTIABLE";
export type PayPeriod = "MONTHLY" | "HOURLY" | "YEARLY";

export type CompanySize = "1-10" | "11-50" | "51-200" | "201-500" | "500+";
export type CompanyStatus = "PENDING" | "ACTIVE" | "REJECTED" | "SUSPENDED";

export interface Company {
  id: string;
  owner_id?: string;
  name: string;
  logo_url?: string | null;
  description?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  industry?: string | null;
  company_size?: CompanySize | null;
  status?: CompanyStatus;
  business_registration_number?: string | null;
  business_registration_doc_url?: string | null;
  contact_person_name?: string | null;
  contact_person_position?: string | null;
  rejection_reason?: string | null;
  resubmitted_at?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type JobStatus = "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED" | "ARCHIVED";

export interface ApplicationRequirementsConfig {
  require_cv?: boolean;
  require_cover_letter?: boolean;
  require_portfolio?: boolean;
  require_expected_salary?: boolean;
  custom_questions?: Array<{
    id: string;
    question: string;
    type: "text" | "choice";
    options?: string[];
    required: boolean;
  }>;
}

export interface Job {
  id: string;
  company_id: string;
  title: string;
  description: string;
  requirements?: string | null;
  responsibilities?: string | null;
  employment_type: EmploymentType;
  experience_level?: ExperienceLevel | null;
  workplace_type?: WorkplaceType;
  salary_type?: SalaryType;
  pay_period?: PayPeriod;
  is_salary_visible?: boolean;
  vacancy_count?: number;
  department?: string | null;
  benefits?: string[];
  application_requirements?: ApplicationRequirementsConfig;
  category_id?: string | null;
  category?: { id: string; name: string } | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  location: string;
  is_remote: boolean;
  application_deadline?: string | null;
  status: JobStatus;
  deleted_at?: string | null;
  /** Published, but past its deadline or expiry period */
  is_expired?: boolean;
  createdAt: string;
  updatedAt: string;
  Company?: Company | null;
  Applications?: { id: string; status: string }[];
}

export type ApplicationStatus =
  | "APPLIED"
  | "PENDING"
  | "REVIEWING"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "OFFERED"
  | "HIRED"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN";

export interface ApplicationTimelineEvent {
  stage: ApplicationStatus | string;
  changed_at: string;
  changed_by?: string;
  notes?: string | null;
}

export interface CandidateSnapshot {
  name: string;
  email: string;
  phone?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  location?: string | null;
  website?: string | null;
  skills?: string[];
  education?: Array<{
    institution: string;
    degree?: string;
    field_of_study?: string;
    start_date?: string;
    end_date?: string;
  }>;
  experience?: Array<{
    company: string;
    position: string;
    start_date?: string;
    end_date?: string;
    description?: string;
  }>;
}

export interface ApplicationItem {
  id: string;
  job_id: string;
  user_id: string;
  status: ApplicationStatus;
  cover_letter?: string | null;
  cv_url?: string | null;
  timeline?: ApplicationTimelineEvent[];
  candidate_snapshot?: CandidateSnapshot;
  custom_data?: Record<string, any>;
  rejection_reason?: string | null;
  createdAt: string;
  updatedAt: string;
  Job?: Job;
  applicant?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    avatar_url?: string;
    UserProfile?: {
      bio?: string;
      location?: string;
      website?: string;
      headline?: string;
    };
    UserSkills?: Array<{ id: string; skill_name: string }>;
    Education?: any[];
    Experiences?: any[];
  };
  interviews?: any[];
  messages?: any[];
}

export interface JobSkill {
  id: string;
  job_id: string;
  skill_name: string;
  is_required: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetJobsResponse {
  success: boolean;
  data: {
    jobs: Job[];
    pagination: PaginationMeta;
  };
}

export interface GetJobResponse {
  success: boolean;
  data: {
    job: Job;
  };
}

export interface GetMyJobsResponse {
  success: boolean;
  data: {
    jobs: Job[];
  };
}

export interface GetMyCompaniesResponse {
  success: boolean;
  data: {
    companies: Company[];
  };
}

export interface GetCompanyResponse {
  success: boolean;
  data: {
    company: Company;
  };
}

export interface GetJobSkillsResponse {
  success: boolean;
  data: {
    skills: JobSkill[];
  };
}

export interface JobFilters {
  search?: string;
  location?: string;
  employment_type?: EmploymentType | "";
  experience_level?: ExperienceLevel | "";
  is_remote?: "true" | "false" | "";
  industry?: string;
  salary_min?: string;
  salary_max?: string;
  date_posted?: "today" | "week" | "month" | "";
  sort_by?: "created_at" | "salary_min" | "salary_max";
  sort_order?: "asc" | "desc";
  page?: number;
  limit?: number;
}
