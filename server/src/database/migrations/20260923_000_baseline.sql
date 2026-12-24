-- Schema for a brand-new database. Applied once by 20260923_000_baseline.js.
-- Frozen: put later schema changes in new migrations, not here.
-- audit_logs and messages are created by later migrations.

CREATE TYPE enum_applications_status AS ENUM (
    'PENDING',
    'REVIEWING',
    'SHORTLISTED',
    'INTERVIEW',
    'OFFERED',
    'HIRED',
    'ACCEPTED',
    'REJECTED',
    'WITHDRAWN'
);

CREATE TYPE enum_companies_company_size AS ENUM (
    '1-10',
    '11-50',
    '51-200',
    '201-500',
    '500+'
);

CREATE TYPE enum_companies_status AS ENUM (
    'PENDING',
    'ACTIVE',
    'SUSPENDED',
    'REJECTED'
);

CREATE TYPE enum_experiences_employment_type AS ENUM (
    'FULL_TIME',
    'PART_TIME',
    'INTERNSHIP',
    'CONTRACT',
    'FREELANCE'
);

CREATE TYPE enum_interviews_interview_type AS ENUM (
    'IN_PERSON',
    'VIDEO',
    'PHONE'
);

CREATE TYPE enum_interviews_status AS ENUM (
    'SCHEDULED',
    'ACCEPTED',
    'DECLINED',
    'RESCHEDULED',
    'COMPLETED',
    'CANCELLED'
);

CREATE TYPE enum_jobs_employment_type AS ENUM (
    'FULL_TIME',
    'PART_TIME',
    'INTERNSHIP',
    'CONTRACT',
    'FREELANCE'
);

CREATE TYPE enum_jobs_experience_level AS ENUM (
    'ENTRY',
    'JUNIOR',
    'MID',
    'SENIOR',
    'LEAD'
);

CREATE TYPE enum_jobs_status AS ENUM (
    'DRAFT',
    'PUBLISHED',
    'PAUSED',
    'CLOSED',
    'ARCHIVED'
);

CREATE TYPE enum_moderation_reports_entity_type AS ENUM (
    'JOB',
    'COMPANY',
    'USER'
);

CREATE TYPE enum_moderation_reports_status AS ENUM (
    'PENDING',
    'INVESTIGATING',
    'RESOLVED',
    'DISMISSED'
);

CREATE TYPE enum_user_skills_level AS ENUM (
    'BEGINNER',
    'INTERMEDIATE',
    'ADVANCED',
    'EXPERT'
);

CREATE TYPE enum_users_status AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'SUSPENDED'
);

CREATE TABLE applications (
    id uuid NOT NULL,
    job_id uuid NOT NULL,
    user_id uuid NOT NULL,
    cover_letter text,
    cv_url character varying(255),
    status enum_applications_status DEFAULT 'PENDING'::enum_applications_status NOT NULL,
    candidate_snapshot jsonb,
    custom_data jsonb,
    rejection_reason text,
    timeline jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE categories (
    id uuid NOT NULL,
    name character varying(255) NOT NULL,
    slug character varying(255) NOT NULL,
    description text,
    icon character varying(255) DEFAULT 'Briefcase'::character varying,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE companies (
    id uuid NOT NULL,
    owner_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    logo_url character varying(255),
    website character varying(255),
    email character varying(255),
    phone character varying(255),
    address character varying(255),
    city character varying(255),
    country character varying(255) DEFAULT 'Cambodia'::character varying,
    industry character varying(255),
    company_size enum_companies_company_size,
    status enum_companies_status DEFAULT 'PENDING'::enum_companies_status,
    business_registration_number character varying(255),
    business_registration_doc_url character varying(255),
    contact_person_name character varying(255),
    contact_person_position character varying(255),
    rejection_reason text,
    resubmitted_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE company_user_roles (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    company_id uuid NOT NULL,
    role_id uuid NOT NULL,
    created_by uuid,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE educations (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    institution character varying(255) NOT NULL,
    degree character varying(255),
    field_of_study character varying(255),
    start_date date,
    end_date date,
    is_current boolean DEFAULT false,
    description text,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE experiences (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    company_name character varying(255) NOT NULL,
    "position" character varying(255) NOT NULL,
    employment_type enum_experiences_employment_type,
    location character varying(255),
    start_date date,
    end_date date,
    is_current boolean DEFAULT false,
    description text,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE interviews (
    id uuid NOT NULL,
    application_id uuid NOT NULL,
    scheduled_at timestamp with time zone NOT NULL,
    duration_minutes integer DEFAULT 30 NOT NULL,
    interview_type enum_interviews_interview_type DEFAULT 'VIDEO'::enum_interviews_interview_type NOT NULL,
    location character varying(255),
    meeting_link character varying(255),
    notes text,
    status enum_interviews_status DEFAULT 'SCHEDULED'::enum_interviews_status NOT NULL,
    decline_reason text,
    created_by uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE job_skills (
    id uuid NOT NULL,
    job_id uuid NOT NULL,
    skill_name character varying(255) NOT NULL,
    is_required boolean DEFAULT true,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE jobs (
    id uuid NOT NULL,
    company_id uuid NOT NULL,
    category_id uuid,
    title character varying(255) NOT NULL,
    department character varying(255),
    description text NOT NULL,
    requirements text,
    responsibilities text,
    employment_type enum_jobs_employment_type NOT NULL,
    workplace_type character varying(255) DEFAULT 'ON_SITE'::character varying NOT NULL,
    experience_level enum_jobs_experience_level,
    salary_type character varying(255) DEFAULT 'RANGE'::character varying,
    salary_min numeric(12,2),
    salary_max numeric(12,2),
    salary_currency character varying(255) DEFAULT 'USD'::character varying,
    pay_period character varying(255) DEFAULT 'MONTHLY'::character varying,
    is_salary_visible boolean DEFAULT true,
    vacancy_count integer DEFAULT 1,
    location character varying(255) NOT NULL,
    is_remote boolean DEFAULT false,
    benefits jsonb DEFAULT '[]'::jsonb,
    application_requirements jsonb DEFAULT '{"req_cv": true, "req_education": false, "req_portfolio": false, "req_cover_letter": false, "req_expected_salary": false, "req_experience_years": false}'::jsonb,
    application_deadline timestamp with time zone,
    status enum_jobs_status DEFAULT 'DRAFT'::enum_jobs_status,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE moderation_reports (
    id uuid NOT NULL,
    reporter_id uuid,
    entity_type enum_moderation_reports_entity_type NOT NULL,
    entity_id uuid NOT NULL,
    reason text NOT NULL,
    status enum_moderation_reports_status DEFAULT 'PENDING'::enum_moderation_reports_status NOT NULL,
    investigation_notes text,
    action_taken character varying(255),
    resolved_by uuid,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE notifications (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    type character varying(255) NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    link character varying(255),
    is_read boolean DEFAULT false NOT NULL,
    read_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE permissions (
    id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description character varying(255),
    category character varying(255) DEFAULT 'general'::character varying NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE platform_settings (
    key character varying(255) NOT NULL,
    value text NOT NULL,
    description character varying(255),
    updated_by uuid,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE role_permissions (
    role_id uuid NOT NULL,
    permission_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE roles (
    id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description character varying(255),
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE saved_jobs (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    job_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE user_profiles (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    professional_title character varying(255),
    bio text,
    phone character varying(255),
    address character varying(255),
    city character varying(255),
    country character varying(255),
    avatar_url character varying(255),
    avatar_public_id character varying(255),
    resume_url character varying(255),
    resume_public_id character varying(255),
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE user_roles (
    user_id uuid NOT NULL,
    role_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE user_skills (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    skill_name character varying(255) NOT NULL,
    level enum_user_skills_level DEFAULT 'BEGINNER'::enum_user_skills_level,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

CREATE TABLE users (
    id uuid NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(255) NOT NULL,
    last_name character varying(255) NOT NULL,
    phone character varying(255),
    avatar_url character varying(255),
    status enum_users_status DEFAULT 'ACTIVE'::enum_users_status,
    email_notifications_enabled boolean DEFAULT true NOT NULL,
    token_version integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

ALTER TABLE applications
    ADD CONSTRAINT applications_pkey PRIMARY KEY (id);

ALTER TABLE categories
    ADD CONSTRAINT categories_name_key UNIQUE (name);

ALTER TABLE categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);

ALTER TABLE categories
    ADD CONSTRAINT categories_slug_key UNIQUE (slug);

ALTER TABLE companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);

ALTER TABLE company_user_roles
    ADD CONSTRAINT company_user_roles_pkey PRIMARY KEY (id);

ALTER TABLE educations
    ADD CONSTRAINT educations_pkey PRIMARY KEY (id);

ALTER TABLE experiences
    ADD CONSTRAINT experiences_pkey PRIMARY KEY (id);

ALTER TABLE interviews
    ADD CONSTRAINT interviews_pkey PRIMARY KEY (id);

ALTER TABLE job_skills
    ADD CONSTRAINT job_skills_pkey PRIMARY KEY (id);

ALTER TABLE jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);

ALTER TABLE moderation_reports
    ADD CONSTRAINT moderation_reports_pkey PRIMARY KEY (id);

ALTER TABLE notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);

ALTER TABLE permissions
    ADD CONSTRAINT permissions_name_key UNIQUE (name);

ALTER TABLE permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);

ALTER TABLE platform_settings
    ADD CONSTRAINT platform_settings_pkey PRIMARY KEY (key);

ALTER TABLE role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_id);

ALTER TABLE roles
    ADD CONSTRAINT roles_name_key UNIQUE (name);

ALTER TABLE roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);

ALTER TABLE saved_jobs
    ADD CONSTRAINT saved_jobs_pkey PRIMARY KEY (id);

ALTER TABLE user_profiles
    ADD CONSTRAINT user_profiles_pkey PRIMARY KEY (id);

ALTER TABLE user_profiles
    ADD CONSTRAINT user_profiles_user_id_key UNIQUE (user_id);

ALTER TABLE user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (user_id, role_id);

ALTER TABLE user_skills
    ADD CONSTRAINT user_skills_pkey PRIMARY KEY (id);

ALTER TABLE users
    ADD CONSTRAINT users_email_key UNIQUE (email);

ALTER TABLE users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);

CREATE UNIQUE INDEX applications_job_id_user_id ON applications USING btree (job_id, user_id);

CREATE UNIQUE INDEX company_user_roles_user_id_company_id_role_id ON company_user_roles USING btree (user_id, company_id, role_id);

CREATE INDEX interviews_application_id ON interviews USING btree (application_id);

CREATE INDEX interviews_scheduled_at ON interviews USING btree (scheduled_at);

CREATE INDEX interviews_status ON interviews USING btree (status);

CREATE INDEX notifications_created_at ON notifications USING btree (created_at);

CREATE INDEX notifications_user_id_is_read ON notifications USING btree (user_id, is_read);

CREATE UNIQUE INDEX saved_jobs_user_id_job_id ON saved_jobs USING btree (user_id, job_id);

ALTER TABLE applications
    ADD CONSTRAINT applications_job_id_fkey FOREIGN KEY (job_id) REFERENCES jobs(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE applications
    ADD CONSTRAINT applications_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE companies
    ADD CONSTRAINT companies_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE company_user_roles
    ADD CONSTRAINT company_user_roles_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE company_user_roles
    ADD CONSTRAINT company_user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES roles(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE company_user_roles
    ADD CONSTRAINT company_user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE educations
    ADD CONSTRAINT educations_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE experiences
    ADD CONSTRAINT experiences_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE interviews
    ADD CONSTRAINT interviews_application_id_fkey FOREIGN KEY (application_id) REFERENCES applications(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE interviews
    ADD CONSTRAINT interviews_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON UPDATE CASCADE;

ALTER TABLE job_skills
    ADD CONSTRAINT job_skills_job_id_fkey FOREIGN KEY (job_id) REFERENCES jobs(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE jobs
    ADD CONSTRAINT jobs_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE jobs
    ADD CONSTRAINT jobs_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE role_permissions
    ADD CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES permissions(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE role_permissions
    ADD CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES roles(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE saved_jobs
    ADD CONSTRAINT saved_jobs_job_id_fkey FOREIGN KEY (job_id) REFERENCES jobs(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE saved_jobs
    ADD CONSTRAINT saved_jobs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE user_profiles
    ADD CONSTRAINT user_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE user_roles
    ADD CONSTRAINT user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES roles(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE user_skills
    ADD CONSTRAINT user_skills_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE;

