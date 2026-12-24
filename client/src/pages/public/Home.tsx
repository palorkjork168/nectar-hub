import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowUpRight, Briefcase, RotateCcw, Search } from "lucide-react";
import api from "../../services/api";
import type { GetJobsResponse } from "../../types/job";
import EmptyState from "../../components/common/EmptyState";
import FluxHeroSection from "../../components/public/FluxHeroSection";
import FluxServices from "../../components/public/FluxServices";
import FluxFinalCta from "../../components/public/FluxFinalCta";
import FluxPartnerRibbon from "../../components/public/FluxPartnerRibbon";
import FluxTestimonials from "../../components/public/FluxTestimonials";
import JobCard from "../../components/public/JobCard";
import { getPublicJobLabels } from "../../utils/publicJobLabels";
import "../../styles/home-sections.css";

const filters = [
  { value: "all", label: "All roles" },
  { value: "full-time", label: "Full-time" },
  { value: "remote", label: "Remote" },
] as const;

export default function Home() {
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["featured-jobs"],
    queryFn: async () => {
      const response = await api.get<GetJobsResponse>("/jobs", {
        params: { limit: 24, sort_by: "created_at", sort_order: "desc" },
      });
      return response.data.data.jobs;
    },
  });
  const jobs = (data ?? []).filter(job => !getPublicJobLabels(job).isTestFixture);
  const visibleJobs = jobs.filter(job => filter === "all" || (filter === "full-time" ? job.employment_type === "FULL_TIME" : job.is_remote || job.workplace_type === "REMOTE")).slice(0, 8);

  return (
    <div className="flux-page-root home-page home-page--discovery">
      <FluxHeroSection jobs={jobs} />
      <section className="discovery-listings" aria-labelledby="discovery-listings-heading">
        <div className="home-section-container">
          <div className="discovery-listings-heading">
            <div>
              <span className="discovery-section-eyebrow">FIND YOUR NEXT CHAPTER</span>
              <h2 id="discovery-listings-heading">Opportunities worth exploring<span>.</span></h2>
            </div>
            <Link to="/jobs" className="discovery-view-all">View all jobs <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
          <div className="discovery-listings-toolbar">
            <div role="group" aria-label="Filter recent opportunities" className="discovery-filters">
              {filters.map(item => <button type="button" key={item.value} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>{item.label}</button>)}
            </div>
            <span>Latest openings</span>
          </div>
          {isLoading && <div className="discovery-jobs-grid" role="status" aria-label="Loading opportunities">{Array.from({ length: 8 }, (_, index) => <div className="skeleton discovery-job-skeleton" key={index} />)}</div>}
          {isError && <div className="card flux-error-card" role="alert">
            <AlertCircle size={36} aria-hidden="true" />
            <h3>Unable to load opportunities</h3>
            <p>Please check your connection and try again.</p>
            <button type="button" onClick={() => refetch()} className="btn btn-primary"><RotateCcw size={15} aria-hidden="true" />Try again</button>
          </div>}
          {!isLoading && !isError && visibleJobs.length === 0 && <EmptyState icon={Briefcase} title={filter === "all" ? "New opportunities are on the way" : "No matching roles in the latest openings"} description={filter === "all" ? "Check back soon or explore the job board." : "Try another filter or explore all available jobs."} action={{ label: "Browse all jobs", to: "/jobs", icon: Search }} />}
          {!isLoading && !isError && visibleJobs.length > 0 && <div className="discovery-jobs-grid">{visibleJobs.map(job => <JobCard key={job.id} job={job} variant="compact" />)}</div>}
          <div className="discovery-listings-footer"><span>Good people. The right place. Your next move.</span><Link to="/jobs">Discover more opportunities <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
        </div>
      </section>
      <FluxPartnerRibbon />
      <FluxServices />
      <FluxTestimonials />
      <FluxFinalCta />
    </div>
  );
}
