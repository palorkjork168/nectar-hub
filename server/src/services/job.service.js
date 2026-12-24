const { Op } = require("sequelize");
const { Job, Company, Application, CompanyUserRole, Category } = require("../models");
const authorizationService = require("./authorization.service");
const {
  PUBLIC_COMPANY_ATTRIBUTES,
  isPubliclyVisible,
  redactHiddenSalary,
} = require("../utils/jobVisibility");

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
    category_id,
    salary_min,
    salary_max,
    date_posted,
    sort_by = "created_at",
    sort_order = "desc",
    page = 1,
    limit = 10,
  } = query;

  const where = {
    status: "PUBLISHED",
    deleted_at: { [Op.is]: null },
  };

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

  if (salary_min) {
    where.salary_min = {
      [Op.or]: [
        { [Op.gte]: parseInt(salary_min, 10) },
        { [Op.is]: null },
      ],
    };
  }

  if (salary_max) {
    where.salary_max = {
      [Op.or]: [
        { [Op.lte]: parseInt(salary_max, 10) },
        { [Op.is]: null },
      ],
    };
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
      [Op.iLike]: `%${industry}%`,
    };
  }

  const currentPage = Math.max(parseInt(page, 10) || 1, 1);
  const pageLimit = Math.min(
    Math.max(parseInt(limit, 10) || 10, 1),
    100
  );

  const offset = (currentPage - 1) * pageLimit;

  let orderColumn = "created_at";
  if (["created_at", "salary_min", "salary_max"].includes(sort_by)) {
    orderColumn = sort_by;
  }

  let orderDirection = "DESC";
  if (sort_order && sort_order.toUpperCase() === "ASC") {
    orderDirection = "ASC";
  }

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
    ],
    order: [[orderColumn, orderDirection]],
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

  if (user && (await authorizationService.hasCompanyPermission(user, job.company_id, "jobs.view"))) {
    return job;
  }

  const canView =
    isPubliclyVisible(job) ||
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

  return jobs;
};

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  updateJobStatus,
  deleteJob,
  getMyJobs,
};
