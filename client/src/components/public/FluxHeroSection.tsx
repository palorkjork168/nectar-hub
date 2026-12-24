import { ArrowUpRight, Code2, Palette, Megaphone, Calculator, Handshake, Users, Truck, GraduationCap, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import type { Job } from "../../types/job";
import { getPublicJobLabels } from "../../utils/publicJobLabels";
import JobSearchField from "./JobSearchField";
import teamworkCover from "../../assets/images/teamWork-cover.jpg";

const careerShortcuts = [
  { label: "Technology", search: "Engineer", icon: Code2 },
  { label: "Design", search: "Designer", icon: Palette },
  { label: "Marketing", search: "Marketing", icon: Megaphone },
  { label: "Finance", search: "Accountant", icon: Calculator },
  { label: "Sales", search: "Sales", icon: Handshake },
  { label: "People & HR", search: "Talent", icon: Users },
  { label: "Operations", search: "Coordinator", icon: Truck },
  { label: "Education", search: "Instructor", icon: GraduationCap },
];

export default function FluxHeroSection({ jobs }: { jobs?: Job[] }) {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const navigate = useNavigate();
  const { user, isEmployer } = useAuth();
  const recentTitles = [...new Set((jobs ?? []).filter(job => !getPublicJobLabels(job).isTestFixture).map(job => job.title))];

  function searchJobs(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("search", keyword.trim());
    if (location.trim()) params.set("location", location.trim());
    navigate({ pathname: "/jobs", search: params.toString() });
  }

  return (
    <section className="career-cover career-cover--discovery" aria-labelledby="home-hero-title">
      <img className="career-cover-photo" src={teamworkCover} alt="" fetchPriority="high" />
      <div className="career-cover-shade" aria-hidden="true" />
      <div className="career-cover-content">
        <div className="career-cover-copy">
          <span className="discovery-eyebrow"><span /> YOUR NEXT CHAPTER STARTS HERE</span>
          <h1 id="home-hero-title">Good work.<br />Great possibilities<span className="discovery-title-dot">.</span></h1>
          <p>Find a role that feels right. Meet the team you’ll grow with. Your next opportunity is closer than you think.</p>
          <form className="home-job-search discovery-search" aria-label="Find jobs" role="search" onSubmit={searchJobs}>
            <JobSearchField field="search" value={keyword} onChange={setKeyword} recentTitles={recentTitles} variant="home" />
            <JobSearchField field="location" value={location} onChange={setLocation} variant="home" />
            <button className="home-job-submit" type="submit" aria-label="Search jobs"><Search size={20} aria-hidden="true" /></button>
          </form>
          <div className="discovery-actions">
            <Link to="/jobs" className="btn btn-primary">Explore jobs <ArrowUpRight size={16} aria-hidden="true" /></Link>
            <Link to={isEmployer ? "/employer/jobs/new" : user ? "/employer/company" : "/register?type=employer"}>Looking to hire? <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
      <nav className="discovery-categories" aria-label="Explore career areas">
        {careerShortcuts.map(({ label, search, icon: Icon }) => (
          <Link key={label} to={`/jobs?${new URLSearchParams({ search })}`} aria-label={`Browse ${label} jobs`}>
            <Icon size={27} strokeWidth={1.35} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
