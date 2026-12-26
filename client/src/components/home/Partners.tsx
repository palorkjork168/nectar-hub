import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Pause, Play } from "lucide-react";
import type { CompanyOption } from "../../hooks/usePublicData";
import CompanyMark from "./CompanyMark";

/** Rows of three and two in turn, repeating the companies until the wall is taller than its window. */
function buildRows(companies: CompanyOption[]) {
  const pairs = Math.max(3, Math.ceil(companies.length / 5));
  let next = 0;
  const take = (size: number) => Array.from({ length: size }, () => {
    const index = next++;
    return { company: companies[index % companies.length], repeat: index >= companies.length };
  });
  return Array.from({ length: pairs * 2 }, (_, row) => take(row % 2 ? 2 : 3));
}

/** Companies with open jobs, climbing without end. The second copy only makes the loop seamless. */
export default function Partners({ companies }: { companies: CompanyOption[] }) {
  const [paused, setPaused] = useState(false);
  if (companies.length === 0) return null;
  const moves = companies.length >= 5;
  const rows = moves ? buildRows(companies.slice(0, 30)) : [companies.map((company) => ({ company, repeat: false }))];

  return (
    <section className="home-section partners" aria-labelledby="partners-title">
      <div className="home-wrap partners-grid">
        <div className="partners-window" data-moves={moves || undefined} data-paused={paused || undefined}>
          <div className="partners-wall">
            {(moves ? [false, true] : [false]).map((copy) => (
              <div key={String(copy)} className="partners-half" aria-hidden={copy || undefined}>
                {rows.map((row, index) => (
                  <ul key={index} aria-hidden={row.every(({ repeat }) => repeat) || undefined}>
                    {row.map(({ company, repeat }) => {
                      const hidden = copy || repeat;
                      return (
                        <li key={company.value} aria-hidden={hidden || undefined}>
                          <Link to={`/jobs?company=${encodeURIComponent(company.value)}`} tabIndex={hidden ? -1 : undefined} aria-label={`${company.label}, ${company.count} open ${company.count === 1 ? "job" : "jobs"}`} title={company.label}>
                            <CompanyMark name={company.label} logo={company.logo_url} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="partners-copy">
          <h2 id="partners-title">Companies hiring with us</h2>
          <p>We review each company before its first job goes live. Choose one to see its open jobs.</p>
          <div className="home-actions">
            <Link to="/jobs" className="home-button home-button--honey">See all jobs <ArrowRight size={16} aria-hidden="true" /></Link>
            {moves && (
              <button type="button" className="partners-pause" onClick={() => setPaused(!paused)} aria-label={paused ? "Move the companies" : "Stop the companies moving"}>
                {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
