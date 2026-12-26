import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../services/api";
import type { GetJobsResponse, Job } from "../../types/job";
import { retryWhileFailing } from "../../utils/lastCopy";
import JobFilterGroup from "../../components/public/JobFilterGroup";
import { useJobFilters } from "../../hooks/usePublicData";
import JobCard from "../../components/public/JobCard";
import JobSearchField from "../../components/public/JobSearchField";
import {
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  AlertCircle,
} from "lucide-react";

export default function JobList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  // URL state
  const search = searchParams.get("search") || searchParams.get("keyword") || "";
  const location = searchParams.get("location") || "";
  const employmentType = searchParams.get("employment_type") || "";
  const industry = searchParams.get("industry") || "";
  const company = searchParams.get("company") || "";
  const categoryId = searchParams.get("category_id") || "";
  const minSalary = searchParams.get("salary_min") || "";
  const maxSalary = searchParams.get("salary_max") || "";
  const sortBy = searchParams.get("sort_by") || "created_at";
  const sortOrder = searchParams.get("sort_order") || "desc";
  const page = parseInt(searchParams.get("page") || "1", 10) || 1;
  const limit = 10;

  const { data: filters } = useJobFilters();
  const categoryName = filters?.categories.find((option) => option.value === categoryId)?.label;

  // Build params object for API call
  const queryParams = useMemo(() => {
    const p: Record<string, string> = {
      page: page.toString(),
      limit: limit.toString(),
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (search) p.search = search;
    if (location.trim().toLowerCase() === "remote") p.is_remote = "true";
    else if (location) p.location = location;
    if (employmentType) p.employment_type = employmentType;
    if (industry) p.industry = industry;
    if (company) p.company = company;
    if (categoryId) p.category_id = categoryId;
    if (minSalary) p.salary_min = minSalary;
    if (maxSalary) p.salary_max = maxSalary;
    return p;
  }, [search, location, employmentType, industry, company, categoryId, minSalary, maxSalary, sortBy, sortOrder, page]);

  // Fetch jobs
  const { data, isLoading: isFetchingFirst, errorUpdateCount, refetch } = useQuery({
    refetchInterval: retryWhileFailing,
    queryKey: ["jobs", queryParams],
    queryFn: async () => {
      const response = await api.get<GetJobsResponse>("/jobs", {
        params: queryParams,
      });
      return response.data.data;
    },
  });
  // Stays true during the automatic retries, so the page doesn't flicker
  const isFailing = !data && errorUpdateCount > 0;
  const isLoading = isFetchingFirst && !isFailing;

  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    if (key !== "page") {
      newParams.delete("page");
    }
    newParams.delete("keyword");
    setSearchParams(newParams);
  };

  const handleClearAll = () => {
    setSearchParams(new URLSearchParams());
  };

  const hasActiveFilters = Boolean(
    search || location || employmentType || industry || company || categoryId || minSalary || maxSalary
  );

  const pagination = data?.pagination;
  const totalJobsCount = pagination?.total ?? (data?.jobs?.length ?? 0);

  return (
    <div className="public-container">
      <div className="jobs-top-search-banner">
        <div className="jobs-search-row">
          <JobSearchField field="search" value={search} onChange={(value) => updateFilter("search", value)} />
          <JobSearchField field="location" value={location} onChange={(value) => updateFilter("location", value)} />
        </div>
      </div>

      {/* Main 2-Column Layout matching Image 2 reference */}
      <div className="browse-jobs-grid-layout">
        {/* Left Column: Sidebar Filters */}
        <button
          type="button"
          className="btn btn-secondary filters-mobile-toggle"
          aria-expanded={filtersOpen}
          aria-controls="job-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <Filter size={16} aria-hidden="true" />
          {filtersOpen ? "Hide filters" : "Show filters"}
        </button>
        <aside id="job-filters" className={`card filters-sidebar-card ${filtersOpen ? "is-open" : ""}`}>
          <div className="filters-sidebar-header">
            <h3 className="filters-title">
              <Filter size={18} />
              <span>Filters</span>
            </h3>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                className="filters-reset-link"
              >
                Reset
              </button>
            )}
          </div>

          {/* 1. Employment Type Checkboxes */}
          <div className="filter-section">
            <div className="filter-section-title">Employment Type</div>
            <div className="filter-checkbox-list">
              {[
                { label: "Full-time", value: "FULL_TIME" },
                { label: "Internship", value: "INTERNSHIP" },
                { label: "Part-time", value: "PART_TIME" },
                { label: "Contract", value: "CONTRACT" },
                { label: "Freelance", value: "FREELANCE" },
              ].map((item) => (
                <label key={item.value} className="filter-checkbox-item">
                  <input
                    type="checkbox"
                    className="custom-checkbox"
                    checked={employmentType === item.value}
                    onChange={(e) => updateFilter("employment_type", e.target.checked ? item.value : "")}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <JobFilterGroup title="Category" options={filters?.categories ?? []} selected={categoryId} onChange={(value) => updateFilter("category_id", value)} />

          <JobFilterGroup title="Industry" options={filters?.industries ?? []} selected={industry} onChange={(value) => updateFilter("industry", value)} />

          {/* 3. Salary Range Inputs & Slider */}
          <div className="filter-section">
            <div className="filter-section-header-row">
              <span className="filter-section-title">Salary Range</span>
              <span className="filter-any-tag">Any</span>
            </div>

            <div className="salary-inputs-row">
              <div className="salary-input-wrap">
                <span className="salary-prefix">$</span>
                <input
                  type="number"
                  className="salary-number-input"
                  placeholder="0"
                  value={minSalary}
                  onChange={(e) => updateFilter("salary_min", e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <span style={{ color: "var(--color-text-muted)" }}>to</span>
              <div className="salary-input-wrap">
                <span className="salary-prefix">$</span>
                <input
                  type="number"
                  className="salary-number-input"
                  placeholder="5000"
                  value={maxSalary}
                  onChange={(e) => updateFilter("salary_max", e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </div>
          </div>

          <JobFilterGroup title="Company" options={filters?.companies ?? []} selected={company} onChange={(value) => updateFilter("company", value)} />

          {/* Clear All Filters Action */}
          <button
            type="button"
            onClick={handleClearAll}
            className="btn-clear-all-filters"
          >
            Clear All Filters
          </button>
        </aside>

        {/* Right Column: Results & List */}
        <section className="browse-jobs-results-column">
          {/* Header count matching Image 2 ("Showing 20/1430 jobs") */}
          <div className="browse-jobs-results-header">
            <h2 className="browse-jobs-count-text">
              Showing <strong>{data?.jobs?.length ?? 0}</strong>/{totalJobsCount} jobs
            </h2>

            {/* Sort selector */}
            <div className="browse-jobs-sort-wrap">
              <span className="sort-label">Sort:</span>
              <select
                className="sort-select-input"
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [sb, so] = e.target.value.split("-");
                  const newParams = new URLSearchParams(searchParams);
                  newParams.set("sort_by", sb);
                  newParams.set("sort_order", so);
                  newParams.delete("page");
                  setSearchParams(newParams);
                }}
              >
                <option value="created_at-desc">Newest First</option>
                <option value="created_at-asc">Oldest First</option>
                <option value="salary_max-desc">Highest Salary</option>
                <option value="salary_min-asc">Lowest Salary</option>
              </select>
            </div>
          </div>

          {/* Active Chips */}
          {hasActiveFilters && (
            <div className="active-filters-chips-row">
              {search && (
                <span className="filter-chip">
                  Search: "{search}"
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("search", "")} />
                </span>
              )}
              {location && (
                <span className="filter-chip">
                  Location: {location}
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("location", "")} />
                </span>
              )}
              {employmentType && (
                <span className="filter-chip">
                  Type: {employmentType}
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("employment_type", "")} />
                </span>
              )}
              {categoryId && (
                <span className="filter-chip">
                  Category: {categoryName ?? "Selected"}
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("category_id", "")} />
                </span>
              )}
              {industry && (
                <span className="filter-chip">
                  Industry: {industry}
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("industry", "")} />
                </span>
              )}
              {company && (
                <span className="filter-chip">
                  Company: {company}
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("company", "")} />
                </span>
              )}
              {minSalary && (
                <span className="filter-chip">
                  Min: ${minSalary}
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("salary_min", "")} />
                </span>
              )}
              {maxSalary && (
                <span className="filter-chip">
                  Max: ${maxSalary}
                  <X size={12} className="chip-remove-icon" onClick={() => updateFilter("salary_max", "")} />
                </span>
              )}
            </div>
          )}

          {/* Loading Skeleton */}
          {isLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {[...Array(5)].map((_, i) => (
                <div key={i} className="card skeleton" style={{ height: "180px", borderRadius: "1rem" }} />
              ))}
            </div>
          ) : isFailing ? (
            <div className="card" style={{ padding: "3rem", textAlign: "center" }}>
              <AlertCircle size={36} style={{ color: "#ef4444", margin: "0 auto 1rem" }} />
              <h3 style={{ margin: "0 0 0.5rem" }}>We can't load the jobs right now</h3>
              <p style={{ color: "var(--color-text-muted)", marginBottom: "1.5rem" }}>
                We keep trying, and they'll appear here by themselves once the connection is back.
              </p>
              <button onClick={() => refetch()} className="btn btn-secondary">
                Try Again
              </button>
            </div>
          ) : !data || data.jobs.length === 0 ? (
            <div className="card" style={{ padding: "3.5rem 2rem", textAlign: "center" }}>
              <Briefcase size={36} style={{ color: "var(--color-primary-text)", margin: "0 auto 1rem" }} />
              <h3 style={{ margin: "0 0 0.5rem" }}>No matching jobs found</h3>
              <p style={{ color: "var(--color-text-muted)", maxWidth: "440px", margin: "0 auto 1.5rem", lineHeight: 1.5 }}>
                No jobs match your current filters. Try adjusting keywords or clearing filters.
              </p>
              {hasActiveFilters && (
                <button onClick={handleClearAll} className="btn btn-primary">
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {data.jobs.map((job: Job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}

          {/* Modern Capsule Numbered Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="modern-pagination-container">
              <div className="modern-pagination-bar" role="navigation" aria-label="Pagination">
                <button
                  type="button"
                  className="modern-page-nav-btn"
                  disabled={page <= 1}
                  onClick={() => {
                    updateFilter("page", (page - 1).toString());
                    window.scrollTo({ top: 320, behavior: "smooth" });
                  }}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                  <span>Prev</span>
                </button>

                {(() => {
                  const total = pagination.totalPages;
                  let pages: (number | string)[] = [];
                  if (total <= 7) {
                    pages = Array.from({ length: total }, (_, i) => i + 1);
                  } else if (page <= 3) {
                    pages = [1, 2, 3, 4, "...", total];
                  } else if (page >= total - 2) {
                    pages = [1, "...", total - 3, total - 2, total - 1, total];
                  } else {
                    pages = [1, "...", page - 1, page, page + 1, "...", total];
                  }

                  return pages.map((p, idx) => {
                    if (p === "...") {
                      return (
                        <span key={`dots-${idx}`} className="modern-page-ellipsis">
                          •••
                        </span>
                      );
                    }
                    const pageNum = Number(p);
                    const isActive = pageNum === page;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        className={`modern-page-pill ${isActive ? "active" : ""}`}
                        onClick={() => {
                          if (!isActive) {
                            updateFilter("page", pageNum.toString());
                            window.scrollTo({ top: 320, behavior: "smooth" });
                          }
                        }}
                        aria-current={isActive ? "page" : undefined}
                      >
                        {pageNum}
                      </button>
                    );
                  });
                })()}

                <button
                  type="button"
                  className="modern-page-nav-btn"
                  disabled={page >= pagination.totalPages}
                  onClick={() => {
                    updateFilter("page", (page + 1).toString());
                    window.scrollTo({ top: 320, behavior: "smooth" });
                  }}
                  aria-label="Next page"
                >
                  <span>Next</span>
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="modern-pagination-info">
                Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
                {totalJobsCount > 0 && <span> · {totalJobsCount.toLocaleString()} total opportunities</span>}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
