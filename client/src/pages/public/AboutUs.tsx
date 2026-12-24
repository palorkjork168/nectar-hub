import { ArrowUpRight, BriefcaseBusiness, ClipboardCheck, Compass, Minus, Plus, Search, Target, UsersRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import architectPortrait from "../../assets/team/image-Photoroom (1).png";
import designerPortrait from "../../assets/team/image-Photoroom (2).png";
import operationsPortrait from "../../assets/team/image-Photoroom (3).png";
import { useAuth } from "../../contexts/AuthContext";
import "../../styles/about.css";

const teamMembers = [
  {
    title: "Lead Architect",
    focus: "System & Infrastructure",
    bio: "Builds the systems behind Nectar Hub, from the platform architecture to the data that moves through it.",
    image: architectPortrait,
  },
  {
    title: "Product Designer",
    focus: "UI / UX & Experience",
    bio: "Designs the interfaces and everyday workflows job seekers and employers use.",
    image: designerPortrait,
  },
  {
    title: "Head of Operations",
    focus: "Talent & Partnerships",
    bio: "Supports employer onboarding and coordinates operations and partnerships.",
    image: operationsPortrait,
  },
];

const capabilities = [
  {
    id: "find",
    audience: "Job seekers",
    title: "Find open roles",
    detail: "Search by keyword and location to find opportunities that fit what you’re looking for.",
    icon: Search,
  },
  {
    id: "track",
    audience: "Job seekers",
    title: "Track applications",
    detail: "Apply with your profile and see where each application stands, including upcoming interviews.",
    icon: ClipboardCheck,
  },
  {
    id: "publish",
    audience: "Employers",
    title: "Post a job",
    detail: "Share the role, its requirements, and what candidates should submit when they apply.",
    icon: BriefcaseBusiness,
  },
  {
    id: "review",
    audience: "Employers",
    title: "Review candidates",
    detail: "Review applications, build a shortlist, and schedule interviews in one place.",
    icon: UsersRound,
  },
] as const;

type Capability = (typeof capabilities)[number]["id"];

export default function AboutUs() {
  const { user, isEmployer, isJobSeeker } = useAuth();
  const startHiring = user ? "/employer/company" : "/register?type=employer";
  const [selectedCapability, setSelectedCapability] = useState<Capability | null>();
  const activeCapability = selectedCapability === undefined ? (isEmployer ? "publish" : "find") : selectedCapability;
  const capabilityLinks = {
    find: { to: "/jobs", label: "Browse jobs" },
    track: isJobSeeker
      ? { to: "/job-seeker/applications", label: "My applications" }
      : { to: "/register", label: "Create an account" },
    publish: isEmployer
      ? { to: "/employer/jobs/new", label: "Create a job post" }
      : { to: startHiring, label: "Get started" },
    review: isEmployer
      ? { to: "/employer/applicants", label: "View applicants" }
      : { to: startHiring, label: "Get started" },
  };

  return (
    <div className="about-editorial">
      <section className="about-opening" aria-labelledby="about-title">
        <div className="about-opening-inner">
          <div className="about-intro" data-rev>
            <h1 id="about-title">About <span>Nectar Hub.</span></h1>
            <p>Nectar Hub brings job seekers and employers together. We help people find their next role and give teams one place to manage hiring.</p>
          </div>
        </div>
      </section>

      <div className="about-shell">
        <section className="about-focus" id="about-story" aria-labelledby="about-focus-title">
          <div className="about-focus-copy" data-rev>
            <p className="about-kicker">Our story</p>
            <h2 id="about-focus-title">Hiring should be easier to follow.</h2>
            <p>We started with a question. Why is it so hard to know what happens after someone applies?</p>
          </div>
          <div className="about-story-map" data-rev>
            <svg className="about-story-route" viewBox="0 0 1200 208" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M0 107 C31 107 46 139 72 139 C156 139 175 51 272 51 C349 51 375 95 472 95 C566 95 614 120 679 96 C756 69 785 36 872 36 C969 36 1007 18 1080 22 S1167 42 1200 12"
                pathLength="1"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <ol className="about-story-stops" role="list">
              <li>
                <h3>Looking for work</h3>
                <p>Finding a role is just the start. Once the application goes out, it can be hard to tell where you stand.</p>
              </li>
              <li>
                <h3>Hiring a team</h3>
                <p>Employers have to keep track of each opening, who applied, and which interviews come next.</p>
              </li>
              <li>
                <h3>Why we built Nectar</h3>
                <p>We brought those steps into one place so applicants can follow their progress and hiring teams can pick up where they left off.</p>
              </li>
            </ol>
          </div>
        </section>
      </div>

      <section className="about-platform" id="about-platform" aria-labelledby="about-platform-title">
        <div className="about-shell">
          <h2 id="about-platform-title" data-rev>What we do<span>.</span></h2>
          <div className="about-capabilities" data-rev>
            {capabilities.map(({ id, audience, title, detail, icon: Icon }) => {
              const active = id === activeCapability;
              const action = capabilityLinks[id];
              const detailId = `about-capability-${id}`;
              return (
                <article className="about-capability" data-active={active} key={id}>
                  <h3>
                    <button type="button" aria-expanded={active} aria-controls={detailId} onClick={() => setSelectedCapability(active ? null : id)}>
                      <span className="about-capability-header" aria-hidden="true">
                        <span>{audience}</span>
                        <span className="about-capability-indicator">{active ? <Minus size={17} /> : <Plus size={17} />}</span>
                      </span>
                      <span className="about-capability-art" aria-hidden="true">
                        <span className="about-capability-sheet">
                          <Icon size={38} strokeWidth={1.45} />
                        </span>
                      </span>
                      <span className="about-capability-title">{title}</span>
                    </button>
                  </h3>
                  <div className="about-capability-detail" id={detailId} hidden={!active}>
                    <p>{detail}</p>
                    <Link to={action.to}>{action.label} <ArrowUpRight size={16} aria-hidden="true" /></Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <div className="about-shell">
        <section className="about-purpose" id="about-purpose" aria-labelledby="about-purpose-title">
          <h2 id="about-purpose-title" data-rev>Mission &amp; vision<span>.</span></h2>
          <div className="about-purpose-grid">
            <article className="about-purpose-card about-purpose-mission" data-rev>
              <Target className="about-purpose-art" aria-hidden="true" strokeWidth={.55} />
              <h3>Our mission</h3>
              <p>Make hiring easier to follow for applicants and employers.</p>
            </article>
            <article className="about-purpose-card about-purpose-vision" data-rev style={{ "--d": "90ms" } as React.CSSProperties}>
              <Compass className="about-purpose-art" aria-hidden="true" strokeWidth={.55} />
              <h3>Our vision</h3>
              <p>A hiring process where everyone knows where they stand and what comes next.</p>
            </article>
          </div>
        </section>

        <section className="about-team" id="about-team" aria-labelledby="about-team-title">
          <header className="about-team-header" data-rev>
            <h2 id="about-team-title">The people behind Nectar<span>.</span></h2>
            <p>Engineering, design, and operations work together to build and support the platform.</p>
          </header>
          <ul className="about-team-gallery" role="list">
            {teamMembers.map((member, index) => (
              <li key={member.title} data-rev style={{ "--d": `${index * 65}ms` } as React.CSSProperties}>
                <div className="about-team-portrait">
                  <img src={member.image} alt="" loading="lazy" decoding="async" />
                </div>
                <h3>{member.title}</h3>
                <p className="about-team-focus">{member.focus}</p>
                <p>{member.bio}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="about-contact" aria-labelledby="about-contact-title" data-rev>
          <h2 id="about-contact-title">Have a question about Nectar?</h2>
          <Link to="/contact">Contact Nectar Hub <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </section>
      </div>
    </div>
  );
}
