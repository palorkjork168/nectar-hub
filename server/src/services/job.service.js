const { Op, col, fn, literal } = require("sequelize");
const { Job, Company, Application, CompanyUserRole, Category } = require("../models");
const authorizationService = require("./authorization.service");
const settingsService = require("./settings.service");
const {
  PUBLIC_COMPANY_ATTRIBUTES,
  isPastDeadline,
  isPubliclyVisible,
  markExpired,
  openJobWhere,
  redactHiddenSalary,
} = require("../utils/jobVisibility");

// Escapes the wildcards of a LIKE pattern
const escapeLike = (value) => value.replace(/[\\%_]/g, "\\$&");

const assertCanPublish = (status, deadline) => {
  if (status === "PUBLISHED" && isPastDeadline(deadline)) {
    const error = new Error("The application deadline has passed. Choose a later deadline to publish this job.");
    error.statusCode = 400;
    throw error;
  }
};

const createJob = async (user, jobData) => {
  const company = await Company.findByPk(jobData.company_id);

  if (!company) {
    const error = new Error("Company not found");
    error.statusCode = 404;
    throw error;
  }

  // Company status check: Only approved (ACTIVE) companies can create/publish jobs
  if (company.status !== "ACTIVE") {
    const error = new Error(
      `Cannot post jobs while company status is ${company.status}. Your company account must be approved by Super Admin first.`
    );
    error.statusCode = 403;
    throw error;
  }

  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    company.id,
    "jobs.create"
  );

  if (!hasPerm) {
    const error = new Error(
      "You do not have permission to create jobs for this company"
    );
    error.statusCode = 403;
    throw error;
  }

  assertCanPublish(jobData.status, jobData.application_deadline);

  const job = await Job.create(jobData);

  return job;
};

const getJobs = async (query = {}) => {
  const {
    search,
    location,
    employment_type,
    experience_level,
    is_remote,
    industry,
    company,
    category_id,
    salary_min,
    salary_max,
    date_posted,
    sort_by = "created_at",
    sort_order = "desc",
    page = 1,
    limit = 10,
  } = query;

  const { jobAutoExpireDays } = await settingsService.getSettings();
  const where = openJobWhere(jobAutoExpireDays);

  if (category_id) {
    where.category_id = category_id;
  }

  if (search) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
    ];
  }

  if (location) {
    where.location = {
      [Op.iLike]: `%${location}%`,
    };
  }

  if (employment_type) {
    where.employment_type = employment_type;
  }

  if (experience_level) {
    where.experience_level = experience_level;
  }

  if (is_remote !== undefined) {
    where.is_remote = is_remote === "true" || is_remote === true;
  }

  // Keep jobs whose range overlaps the requested one, and jobs that do not show a salary
  if (salary_min) {
    where[Op.and].push({
      [Op.or]: [
        { is_salary_visible: false },
        { salary_max: { [Op.is]: null } },
        { salary_max: { [Op.gte]: parseInt(salary_min, 10) } },
      ],
    });
  }

  if (salary_max) {
    where[Op.and].push({
      [Op.or]: [
        { is_salary_visible: false },
        { salary_min: { [Op.is]: null } },
        { salary_min: { [Op.lte]: parseInt(salary_max, 10) } },
      ],
    });
  }

  if (date_posted) {
    const date = new Date();
    if (date_posted === "today") {
      date.setHours(0, 0, 0, 0);
    } else if (date_posted === "week") {
      date.setDate(date.getDate() - 7);
    } else if (date_posted === "month") {
      date.setMonth(date.getMonth() - 1);
    }
    where.created_at = {
      [Op.gte]: date,
    };
  }

  const companyWhere = {
    status: "ACTIVE", // only jobs from approved companies are visible publicly
  };
  if (industry) {
    companyWhere.industry = {
      [Op.iLike]: `%${escapeLike(industry)}%`,
    };
  }
  if (company) {
    companyWhere.name = {
      [Op.iLike]: escapeLike(company),
    };
  }

  const currentPage = Math.max(parseInt(page, 10) || 1, 1);
  const pageLimit = Math.min(
    Math.max(parseInt(limit, 10) || 10, 1),
    100
  );

  const offset = (currentPage - 1) * pageLimit;


  let orderDirection = "DESC";
  if (sort_order && sort_order.toUpperCase() === "ASC") {
    orderDirection = "ASC";
  }

  // Jobs without a visible salary always come last when sorting by salary
  const salaryOrder = ["salary_min", "salary_max"].includes(sort_by)
    ? [[literal(`CASE WHEN "Job"."is_salary_visible" = false THEN NULL ELSE "Job"."${sort_by}" END`), `${orderDirection} NULLS LAST`]]
    : [];

  const { count, rows } = await Job.findAndCountAll({
    where,
    include: [
      {
        model: Company,
        attributes: [
          "id",
          "name",
          "logo_url",
          "city",
          "country",
          "industry",
          "status",
        ],
        where: companyWhere,
      },
      { model: Category, as: "category", attributes: ["id", "name"] },
    ],
    order: [...salaryOrder, ["created_at", orderDirection], ["id", "ASC"]],
    limit: pageLimit,
    offset,
    distinct: true,
  });

  return {
    jobs: rows.map(redactHiddenSalary),
    pagination: {
      total: count,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(count / pageLimit),
    },
  };
};

/** Filter choices that currently lead to at least one open job, with job counts. */
const getJobFilters = async () => {
  const { jobAutoExpireDays } = await settingsService.getSettings();
  const rows = await Job.findAll({
    where: openJobWhere(jobAutoExpireDays),
    attributes: [[fn("COUNT", col("Job.id")), "count"]],
    include: [
      { model: Company, attributes: ["name", "industry", "city", "logo_url"], where: { status: "ACTIVE" } },
      { model: Category, as: "category", attributes: ["id", "name"], required: false },
    ],
    group: ["Company.id", "category.id"],
    raw: true,
  });

  const tally = (valueKey, labelKey = valueKey) => {
    const options = new Map();
    for (const row of rows) {
      if (!row[valueKey]) continue;
      const option = options.get(row[valueKey]) || { value: row[valueKey], label: row[labelKey], count: 0 };
      option.count += Number(row.count);
      options.set(option.value, option);
    }
    return [...options.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  };

  const companyDetails = new Map(rows.map((row) => [
    row["Company.name"],
    { industry: row["Company.industry"], city: row["Company.city"], logo_url: row["Company.logo_url"] },
  ]));

  return {
    industries: tally("Company.industry"),
    companies: tally("Company.name").map((option) => ({ ...option, ...companyDetails.get(option.value) })),
    categories: tally("category.id", "category.name"),
  };
};

/**
 * Published jobs are public. Unpublished ones are only for the company's team, admins
 * and people who already applied; everyone else gets the same 404 as for a missing job.
 */
const getJobById = async (jobId, user = null) => {
  const job = await Job.findByPk(jobId, {
    include: [
      {
        model: Company,
        attributes: PUBLIC_COMPANY_ATTRIBUTES,
      },
      {
        model: Category,
        as: "category",
        attributes: ["id", "name", "slug"],
        required: false,
      },
    ],
  });

  if (!job) {
    const error = new Error("Job not found");
    error.statusCode = 404;
    throw error;
  }

  const { jobAutoExpireDays } = await settingsService.getSettings();
  markExpired(job, jobAutoExpireDays);

  if (user && (await authorizationService.hasCompanyPermission(user, job.company_id, "jobs.view"))) {
    return job;
  }

  const canView =
    isPubliclyVisible(job, jobAutoExpireDays) ||
    (user && (await Application.count({ where: { job_id: job.id, user_id: user.id } })) > 0);

  if (!canView) {
    const error = new Error("Job not found");
    error.statusCode = 404;
    throw error;
  }

  return redactHiddenSalary(job);
};

const updateJob = async (jobId, user, jobData) => {
  const job = await Job.findByPk(jobId, {
    include: [
      {
        model: Company,
        attributes: ["id", "owner_id", "status"],
      },
    ],
  });

  if (!job) {
    const error = new Error("Job not found");
    error.statusCode = 404;
    throw error;
  }

  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    job.Company.id,
    "jobs.update"
  );

  if (!hasPerm) {
    const error = new Error(
      "You do not have permission to manage this job"
    );
    error.statusCode = 403;
    throw error;
  }

  if (jobData.status === "PUBLISHED" && job.Company.status !== "ACTIVE") {
    const error = new Error(
      `Cannot publish jobs while company status is ${job.Company.status}. Your company account must be approved by Super Admin first.`
    );
    error.statusCode = 403;
    throw error;
  }

  assertCanPublish(
    jobData.status,
    jobData.application_deadline === undefined ? job.application_deadline : jobData.application_deadline
  );

  await job.update(jobData);

  return job;
};

const updateJobStatus = async (jobId, user, status) => {
  const validStatuses = ["DRAFT", "PUBLISHED", "PAUSED", "CLOSED", "ARCHIVED"];
  if (!validStatuses.includes(status)) {
    const error = new Error(`Invalid status: ${status}. Must be one of ${validStatuses.join(", ")}`);
    error.statusCode = 400;
    throw error;
  }

  const job = await Job.findByPk(jobId, {
    include: [
      {
        model: Company,
        attributes: ["id", "owner_id", "status"],
      },
    ],
  });

  if (!job) {
    const error = new Error("Job not found");
    error.statusCode = 404;
    throw error;
  }

  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    job.Company.id,
    "jobs.update"
  );

  if (!hasPerm) {
    const error = new Error("You do not have permission to modify this job");
    error.statusCode = 403;
    throw error;
  }

  if (status === "PUBLISHED" && job.Company.status !== "ACTIVE") {
    const error = new Error(
      `Cannot publish jobs while company status is ${job.Company.status}. Your company account must be approved first.`
    );
    error.statusCode = 403;
    throw error;
  }

  assertCanPublish(status, job.application_deadline);

  const updateFields = { status };
  if (status === "ARCHIVED") {
    updateFields.deleted_at = new Date();
  } else if (job.deleted_at) {
    updateFields.deleted_at = null;
  }

  await job.update(updateFields);
  return job;
};

const deleteJob = async (jobId, user) => {
  const job = await Job.findByPk(jobId, {
    include: [
      {
        model: Company,
        attributes: ["id", "owner_id"],
      },
    ],
  });

  if (!job) {
    const error = new Error("Job not found");
    error.statusCode = 404;
    throw error;
  }

  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    job.Company.id,
    "jobs.close"
  );

  if (!hasPerm) {
    const error = new Error(
      "You do not have permission to manage this job"
    );
    error.statusCode = 403;
    throw error;
  }

  // Soft-delete to preserve applicant history and audit logs
  await job.update({
    status: "ARCHIVED",
    deleted_at: new Date(),
  });

  return true;
};

const getMyJobs = async (user, query = {}) => {
  const isAdmin = authorizationService.isAdmin(user);

  let companyWhere;
  if (isAdmin) {
    companyWhere = undefined;
  } else {
    const assignedCompanyRoles = await CompanyUserRole.findAll({
      where: { user_id: user.id },
      attributes: ["company_id"],
    });
    const companyIds = assignedCompanyRoles.map((cr) => cr.company_id);

    if (companyIds.length > 0) {
      companyWhere = {
        [Op.or]: [
          { owner_id: user.id },
          { id: companyIds },
        ],
      };
    } else {
      companyWhere = { owner_id: user.id };
    }
  }

  const jobWhere = {};
  if (query.status && query.status !== "ALL") {
    jobWhere.status = query.status;
  } else if (!query.include_archived) {
    // By default exclude ARCHIVED unless explicitly requested
    jobWhere.status = { [Op.ne]: "ARCHIVED" };
  }

  if (query.search) {
    jobWhere[Op.or] = [
      { title: { [Op.iLike]: `%${query.search}%` } },
      { location: { [Op.iLike]: `%${query.search}%` } },
    ];
  }

  const jobs = await Job.findAll({
    where: jobWhere,
    include: [
      {
        model: Company,
        where: companyWhere,
        attributes: [
          "id",
          "name",
          "logo_url",
          "city",
          "country",
          "industry",
          "owner_id",
          "status",
        ],
      },
      {
        model: Application,
        attributes: ["id", "status"],
      },
    ],
    order: [["created_at", "DESC"]],
  });

  const { jobAutoExpireDays } = await settingsService.getSettings();
  return jobs.map((job) => markExpired(job, jobAutoExpireDays));
};

module.exports = {
  createJob,
  getJobs,
  getJobFilters,
  getJobById,
  updateJob,
  updateJobStatus,
  deleteJob,
  getMyJobs,
};
