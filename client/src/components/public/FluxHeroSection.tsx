import { ArrowRight, Briefcase, CalendarDays, ClipboardCheck, FileText, Search, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import type { Job } from "../../types/job";
import { getPublicJobLabels } from "../../utils/publicJobLabels";
import JobSearchField from "./JobSearchField";

const careerIcons = [FileText, CalendarDays, Search, Briefcase, Users, ClipboardCheck];

export default function FluxHeroSection({ jobs }: { jobs?: Job[] }) {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const recentTitles = new Map<string, string>();

  for (const job of jobs ?? []) {
    const { title, isTestFixture } = getPublicJobLabels(job);
    if (title && !isTestFixture && !recentTitles.has(title.toLowerCase())) recentTitles.set(title.toLowerCase(), title);
  }

  const navigate = useNavigate();
  const { isEmployer } = useAuth();
  const employerPath = isEmployer ? "/employer/jobs/new" : "/register";

  function searchJobs(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    for (const field of ["search", "location"]) {
      const value = String(fields.get(field) ?? "").trim();
      if (value) params.set(field, value);
    }

    navigate({ pathname: "/jobs", search: params.toString() });
  }

  return (
    <>
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="home-hero-art" aria-hidden="true">
          {careerIcons.map((Icon, index) => (
            <div className={`home-hero-tile home-hero-tile-${index + 1}`} key={index}>
              <Icon size={32} strokeWidth={1.65} />
            </div>
          ))}
        </div>
        <div className="home-hero-copy" data-rev>
          <h1 id="home-hero-title">Workforce without <span>chaos.</span></h1>
          <p>Find your next role or build your team with Nectar Hub.</p>
          <div className="home-hero-links">
            <Link to="/jobs">Browse jobs <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link to={employerPath}>Post a job <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
      <form className="home-job-search" aria-label="Find jobs" role="search" onSubmit={searchJobs}>
        <JobSearchField field="search" value={keyword} onChange={setKeyword} recentTitles={[...recentTitles.values()]} variant="home" />
        <JobSearchField field="location" value={location} onChange={setLocation} variant="home" />
        <button className="home-job-submit" type="submit">Search jobs <ArrowRight size={18} aria-hidden="true" /></button>
      </form>
    </>
  );
}
