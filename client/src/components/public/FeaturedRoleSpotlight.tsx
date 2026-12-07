import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import type { Job } from "../../types/job";
import letterMark from "../../assets/logo/letterMark.png";
import { getPublicJobLabels } from "../../utils/publicJobLabels";

const employmentLabels: Record<Job["employment_type"], string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
};

export default function FeaturedRoleSpotlight({ jobs }: { jobs: Job[] }) {
  if (!jobs.length) return null;

  return (
    <div className="clean-jobs-grid">
      {jobs.slice(0, 6).map((job) => {
        const { title, company } = getPublicJobLabels(job);
        const employer = company || "Employer";
        const location = job.workplace_type === "REMOTE" || job.is_remote ? "Remote" : job.location;
        const employment = employmentLabels[job.employment_type] ?? job.employment_type?.replace(/_/g, " ").toLowerCase();
        const metadata = [location, employment].filter(Boolean).join(" · ");

        return (
          <Link key={job.id} to={`/jobs/${job.id}`} className="clean-job-card">
            <span className="clean-job-logo-box">
              <img
                src={job.Company?.logo_url || letterMark}
                alt=""
                loading="lazy"
                className={job.Company?.logo_url ? undefined : "clean-job-logo-fallback"}
                onError={(event) => {
                  const logo = event.currentTarget;
                  if (logo.getAttribute("src") === letterMark) return;
                  logo.classList.add("clean-job-logo-fallback");
                  logo.src = letterMark;
                }}
              />
            </span>
            <div className="clean-job-summary">
              <h3 className="clean-job-title" title={title}>{title}</h3>
              <span className="clean-job-company-name" title={employer}>{employer}</span>
              {metadata && <span className="clean-job-meta" title={metadata}>{metadata}</span>}
            </div>
            <ArrowUpRight size={17} className="clean-job-arrow" aria-hidden="true" />
          </Link>
        );
      })}
    </div>
  );
}
