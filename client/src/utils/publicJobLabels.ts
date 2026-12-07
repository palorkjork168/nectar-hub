import type { Job } from "../types/job";

const testTimestampSuffix = /\s+(1[6-9]\d{11})$/;

export function getPublicJobLabels(job: Pick<Job, "title" | "Company">) {
  const title = job.title.trim();
  const company = job.Company?.name?.trim() ?? "";
  // Test fixtures append the same Date.now() value to the title and employer.
  const titleTimestamp = title.match(testTimestampSuffix);
  const companyTimestamp = company.match(testTimestampSuffix);

  if (titleTimestamp && companyTimestamp && titleTimestamp[1] === companyTimestamp[1]) {
    return {
      title: title.slice(0, titleTimestamp.index),
      company: company.slice(0, companyTimestamp.index),
      isTestFixture: true,
    };
  }

  return { title, company, isTestFixture: false };
}
