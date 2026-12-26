import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import skyline from "../../assets/images/phnom-penh-dusk.webp";
import { useAuth } from "../../contexts/AuthContext";
import { useHireLink } from "../../hooks/useHireLink";
import { employmentTypes } from "../../utils/employmentTypes";
import JobSearchField from "../public/JobSearchField";
import PhotoCredit from "./PhotoCredit";

export default function HomeHero({ recentTitles }: { recentTitles: string[] }) {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const { user } = useAuth();
  const hireLink = useHireLink();
  const navigate = useNavigate();

  function searchJobs(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("search", keyword.trim());
    if (location.trim()) params.set("location", location.trim());
    if (type) params.set("employment_type", type);
    navigate({ pathname: "/jobs", search: params.toString() });
  }

  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <img className="home-hero-photo" src={skyline} alt="" width={1920} height={1280} fetchPriority="high" />
      <div className="home-wrap home-hero-grid">
        <div className="home-hero-copy">
          <h1 id="home-hero-title">Find work in Cambodia</h1>
          <p>See which companies are hiring, apply with your profile, and follow your application until you get an answer.</p>
          <div className="home-actions">
            <Link to="/jobs" className="home-button home-button--honey">Browse jobs</Link>
            {user
              ? <Link to={hireLink} className="home-button home-button--white">Post a job</Link>
              : <Link to="/register" className="home-button home-button--white">Create an account</Link>}
          </div>
        </div>
        <form className="home-search" role="search" aria-labelledby="home-search-title" onSubmit={searchJobs}>
          <h2 id="home-search-title">Search jobs</h2>
          <JobSearchField field="search" value={keyword} onChange={setKeyword} recentTitles={recentTitles} variant="home" />
          <JobSearchField field="location" value={location} onChange={setLocation} variant="home" />
          <label className="home-search-type">
            <span>Type of work</span>
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="">Any type</option>
              {Object.entries(employmentTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </label>
          <button type="submit" className="home-button home-button--honey">Search jobs</button>
        </form>
      </div>
      <PhotoCredit author="Dmitry A. Mottl" source="https://commons.wikimedia.org/wiki/File:Phnom_Penh_sunset.jpg" license="CC BY-SA 4.0" licenseUrl="https://creativecommons.org/licenses/by-sa/4.0/" />
    </section>
  );
}
