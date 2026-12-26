import FeaturedJobs from "../../components/home/FeaturedJobs";
import HomeHero from "../../components/home/HomeHero";
import MemberFeedback from "../../components/home/MemberFeedback";
import Partners from "../../components/home/Partners";
import Services from "../../components/home/Services";
import StartPanel from "../../components/home/StartPanel";
import { useHiringCompanies, useLatestJobs } from "../../hooks/usePublicData";
import "../../styles/home.css";

export default function Home() {
  const { jobs, savedAt, isLoading, isFailing, refetch } = useLatestJobs();
  const companies = useHiringCompanies();

  return (
    <div className="home">
      <HomeHero recentTitles={[...new Set(jobs.map((job) => job.title))]} />
      <FeaturedJobs jobs={jobs} isLoading={isLoading} isFailing={isFailing} savedAt={savedAt} onRetry={refetch} />
      <Services />
      <MemberFeedback />
      <Partners companies={companies} />
      <StartPanel />
    </div>
  );
}
