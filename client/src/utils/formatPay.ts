import type { Job } from "../types/job";

const units = { HOURLY: "hour", MONTHLY: "month", YEARLY: "year" } as const;

export function formatPay(job: Job): string {
  if (job.is_salary_visible === false) return "Salary not shown";
  const min = job.salary_min == null ? null : Number(job.salary_min);
  const max = job.salary_max == null ? null : Number(job.salary_max);
  if (job.salary_type === "NEGOTIABLE" || (min == null && max == null)) return "Salary negotiable";
  const number = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 0 });
  const range = min != null && max != null ? `${number(min)}–${number(max)}` : min != null ? `from ${number(min)}` : `up to ${number(max!)}`;
  return `${job.salary_currency || "USD"} ${range} a ${units[job.pay_period ?? "MONTHLY"]}`;
}
