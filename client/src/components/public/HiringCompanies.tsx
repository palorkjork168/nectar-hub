import { Link } from "react-router-dom";
import { useJobFilters } from "../../hooks/usePublicData";

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

/** Companies that have open jobs right now, busiest first. Hidden while there are none. */
export default function HiringCompanies() {
  const { data } = useJobFilters();
  const companies = (data?.companies ?? []).slice(0, 8);
  if (companies.length === 0) return null;

  return (
    <section className="home-company-section" aria-labelledby="home-company-heading">
      <div className="home-section-container">
        <header className="home-company-header" data-rev>
          <h2 className="home-section-heading" id="home-company-heading">Hiring now<span>.</span></h2>
          <p>Companies with open roles on Nectar Hub.</p>
        </header>
        <ul className="home-company-list" role="list">
          {companies.map(({ value, label, count }) => (
            <li key={value}>
              <Link className="home-company-link" to={`/jobs?company=${encodeURIComponent(value)}`}>
                <span aria-hidden="true">{initials(label)}</span>
                <span>
                  <strong>{label}</strong>
                  <small>{count} open {count === 1 ? "role" : "roles"}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
