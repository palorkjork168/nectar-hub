import { ArrowUpRight, CalendarDays, ClipboardCheck, FileText, Plus, Search, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const journeys = {
  seeker: {
    label: "Find a job",
    action: "Browse open roles",
    steps: [
      { icon: Search, title: "Find the right role", detail: "Search by keyword and location to find work that fits." },
      { icon: FileText, title: "Send your application", detail: "Apply with your profile and the documents the job asks for." },
      { icon: ClipboardCheck, title: "Follow your progress", detail: "Check application status and see upcoming interviews." },
    ],
  },
  employer: {
    label: "Hire talent",
    action: "Post a job",
    steps: [
      { icon: Plus, title: "Publish an opening", detail: "Share the role, its requirements, and what candidates should submit." },
      { icon: Users, title: "Review applications", detail: "See candidate profiles and shortlist people for the next step." },
      { icon: CalendarDays, title: "Set up interviews", detail: "Schedule interviews with shortlisted candidates." },
    ],
  },
};

const audiences = ["seeker", "employer"] as const;
type Audience = (typeof audiences)[number];

export default function FluxServices() {
  const { user, isEmployer } = useAuth();
  const [selected, setSelected] = useState<Audience | null>(null);
  const audience = selected ?? (isEmployer ? "employer" : "seeker");
  const journey = journeys[audience];

  return (
    <section className="home-journeys-section" aria-labelledby="home-journeys-heading">
      <div className="home-section-container">
        <div className="home-journeys-header" data-rev>
          <h2 className="home-section-heading" id="home-journeys-heading">How Nectar works<span>.</span></h2>
          <div className="home-journey-options" role="group" aria-label="Choose a workflow">
            {audiences.map((option) => (
              <button key={option} type="button" aria-pressed={audience === option} aria-controls="home-journey-panel" onClick={() => setSelected(option)}>
                {journeys[option].label}
              </button>
            ))}
          </div>
        </div>
        <div id="home-journey-panel" className="home-journey-panel" data-audience={audience} data-rev>
          <div className="home-journey-map" key={audience}>
            <svg className="home-journey-route" viewBox="0 0 1200 146" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M 0 126 C 80 125 102 80 190 78 S 306 113 375 101 C 461 86 508 51 597 50 S 723 83 791 71 C 875 55 919 25 1016 24 S 1141 48 1200 9"
                pathLength="1"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <ol className="home-journey-steps" role="list">
              {journey.steps.map(({ icon: Icon, title, detail }, index) => (
                <li key={title}>
                  <div className="home-journey-note">
                    <div className="home-journey-step-top">
                      <span aria-hidden="true">0{index + 1}</span>
                      <Icon size={25} strokeWidth={1.65} aria-hidden="true" />
                    </div>
                    <h3>{title}</h3>
                    <p>{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <Link className="home-journey-action" to={audience === "seeker" ? "/jobs" : isEmployer ? "/employer/jobs/new" : user ? "/employer/company" : "/register?type=employer"}>
            {journey.action} <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
