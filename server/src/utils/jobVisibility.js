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

const isPubliclyVisible = (job) =>
  job.status === "PUBLISHED" && !job.deleted_at && job.Company?.status === "ACTIVE";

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
  isPubliclyVisible,
  redactHiddenSalary,
};
