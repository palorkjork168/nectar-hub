const { Op } = require("sequelize");

// Company fields anyone may see. Registration, contact and review details stay private.
const PUBLIC_COMPANY_ATTRIBUTES = [
  "id",
  "name",
  "logo_url",
  "description",
  "website",
  "city",
  "country",
  "industry",
  "company_size",
  "status",
];

const DAY_MS = 24 * 60 * 60 * 1000;

// Deadlines are stored as midnight at the start of the closing day, and jobs stay open through that day.
const isPastDeadline = (deadline) => Boolean(deadline) && new Date(deadline).getTime() <= Date.now() - DAY_MS;

// A job without a deadline expires a set number of days after it was published.
const isExpired = (job, expireDays) =>
  job.application_deadline
    ? isPastDeadline(job.application_deadline)
    : Boolean(job.published_at) && new Date(job.published_at).getTime() <= Date.now() - expireDays * DAY_MS;

// Query version of "published and not expired". Keep it in step with isExpired.
const openJobWhere = (expireDays) => ({
  status: "PUBLISHED",
  deleted_at: null,
  [Op.and]: [
    {
      [Op.or]: [
        { application_deadline: { [Op.gt]: new Date(Date.now() - DAY_MS) } },
        {
          application_deadline: null,
          published_at: { [Op.or]: [{ [Op.is]: null }, { [Op.gt]: new Date(Date.now() - expireDays * DAY_MS) }] },
        },
      ],
    },
  ],
});

const isPubliclyVisible = (job, expireDays) =>
  job.status === "PUBLISHED" &&
  !job.deleted_at &&
  job.Company?.status === "ACTIVE" &&
  !isExpired(job, expireDays);

const markExpired = (job, expireDays) => {
  job.setDataValue("is_expired", job.status === "PUBLISHED" && isExpired(job, expireDays));
  return job;
};

// Clears the salary on a loaded job when the employer chose to hide it. Never save the job afterwards.
const redactHiddenSalary = (job) => {
  if (job && job.is_salary_visible === false) {
    job.salary_min = null;
    job.salary_max = null;
  }
  return job;
};

module.exports = {
  PUBLIC_COMPANY_ATTRIBUTES,
  isPastDeadline,
  isPubliclyVisible,
  markExpired,
  openJobWhere,
  redactHiddenSalary,
};
