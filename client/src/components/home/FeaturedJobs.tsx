import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, BookmarkCheck, Briefcase, RotateCcw } from "lucide-react";
import type { Job } from "../../types/job";
import { useSaveJob } from "../../hooks/useSaveJob";
import { employmentTypes } from "../../utils/employmentTypes";
import { formatPay } from "../../utils/formatPay";
import EmptyState from "../common/EmptyState";
import CompanyMark from "./CompanyMark";

const workplaces = { ONSITE: "On-site", HYBRID: "Hybrid", REMOTE: "Remote" };

function FeaturedJob({ job }: { job: Job }) {
  const { isSaved, isSaving, toggleSave } = useSaveJob(job.id);
  const company = job.Company?.name ?? "";
  const tags = [employmentTypes[job.employment_type], job.workplace_type && workplaces[job.workplace_type], job.category?.name].filter(Boolean);
  return (
    <li className="featured-job">
      <div className="featured-job-company">
        <CompanyMark name={company} logo={job.Company?.logo_url} />
        <p><strong>{company}</strong>{job.location}</p>
        <button type="button" onClick={toggleSave} disabled={isSaving} aria-pressed={isSaved} aria-label={`Save ${job.title}`}>
          {isSaved ? <BookmarkCheck size={19} aria-hidden="true" /> : <Bookmark size={19} aria-hidden="true" />}
        </button>
      </div>
      <h3><Link to={`/jobs/${job.id}`}>{job.title}</Link></h3>
      <p>{formatPay(job)}</p>
      <ul>{tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
      <div className="featured-job-foot">
        <Link to={`/jobs/${job.id}`} className="home-button home-button--honey" aria-label={`See the job: ${job.title}`}>See the job <ArrowRight size={16} aria-hidden="true" /></Link>
        <small>{job.application_deadline ? `Apply by ${new Date(job.application_deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : "Open until filled"}</small>
      </div>
    </li>
  );
}

interface FeaturedJobsProps { jobs: Job[]; isLoading: boolean; isFailing: boolean; savedAt: number | null; onRetry: () => void }

export default function FeaturedJobs({ jobs, isLoading, isFailing, savedAt, onRetry }: FeaturedJobsProps) {
  return (
    <section className="home-section" aria-labelledby="featured-title">
      <div className="home-wrap">
        <div className="home-head">
          <div>
            <h2 id="featured-title">Newest jobs</h2>
            <p>Posted by companies we have reviewed.</p>
          </div>
          <Link to="/jobs" className="home-button home-button--line">See all jobs <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {isFailing && (
          <div className="home-notice" role="status">
            <p>
              {savedAt
                ? `We can't update the list right now. These jobs are from ${new Date(savedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}, so some may have closed.`
                : "We can't load the jobs right now. They'll appear here by themselves once the connection is back."}
            </p>
            <button type="button" className="home-button home-button--line" onClick={onRetry}><RotateCcw size={15} aria-hidden="true" />Try again</button>
          </div>
        )}
        {isLoading && <div className="featured-jobs" role="status" aria-label="Loading jobs">{Array.from({ length: 6 }, (_, index) => <div className="skeleton featured-job-loading" key={index} />)}</div>}
        {!isLoading && !isFailing && jobs.length === 0 && <EmptyState icon={Briefcase} title="No open jobs yet" description="New jobs appear here as soon as a company posts them." />}
        {jobs.length > 0 && <ul className="featured-jobs">{jobs.slice(0, 6).map((job) => <FeaturedJob key={job.id} job={job} />)}</ul>}
      </div>
    </section>
  );
}
