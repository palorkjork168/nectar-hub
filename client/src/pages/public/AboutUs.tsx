import { useRef } from "react";
import { Link } from "react-router-dom";
import { BellRing, Check, ChevronLeft, ChevronRight, ClipboardCheck, Clock, Compass, LockKeyhole, Megaphone, MessageSquareQuote, Search, ShieldCheck, Target, UsersRound } from "lucide-react";
import visionPhoto from "../../assets/images/phnom-penh-dusk.webp";
import missionPhoto from "../../assets/images/ikat-weaving.webp";
import architectPortrait from "../../assets/team/architect.webp";
import designerPortrait from "../../assets/team/designer.webp";
import operationsPortrait from "../../assets/team/operations.webp";
import AboutSlides from "../../components/about/AboutSlides";
import { NectarIcon } from "../../components/brand/NectarLogo";
import PhotoCredit from "../../components/home/PhotoCredit";
import { useHireLink } from "../../hooks/useHireLink";
import { useJobFilters } from "../../hooks/usePublicData";
import "../../styles/home.css";
import "../../styles/about.css";

const mission = [
  "Tell every applicant where they stand",
  "Give hiring teams one place to work",
  "Review companies before their jobs go live",
  "Keep profiles private until someone applies",
];

const strengths = [
  { icon: ShieldCheck, title: "Companies are reviewed", detail: "An admin approves each company before its jobs can go live." },
  { icon: LockKeyhole, title: "Profiles stay private", detail: "A company sees yours only when you apply to one of its jobs." },
  { icon: Clock, title: "Old jobs drop off", detail: "A job leaves the list once its deadline has passed." },
  { icon: BellRing, title: "Changes reach you", detail: "You get a notification when the status of your application changes." },
  { icon: MessageSquareQuote, title: "Feedback is unedited", detail: "We choose what to show, and never change what a member wrote." },
];

const team = [
  { title: "Lead Architect", focus: "Builds the platform and looks after its data", image: architectPortrait },
  { title: "Product Designer", focus: "Designs what job seekers and employers use", image: designerPortrait },
  { title: "Head of Operations", focus: "Helps employers get started", image: operationsPortrait },
];

/** Live numbers from the platform; left out while there is nothing to count. */
function Numbers() {
  const { data } = useJobFilters();
  if (!data || data.companies.length === 0) return null;
  const jobs = data.companies.reduce((sum, { count }) => sum + count, 0);
  const cities = new Set(data.companies.map(({ city }) => city).filter(Boolean)).size;
  const numbers = [
    [jobs, jobs === 1 ? "open job" : "open jobs"],
    [data.companies.length, data.companies.length === 1 ? "company hiring" : "companies hiring"],
    [data.categories.length, data.categories.length === 1 ? "field of work" : "fields of work"],
    [cities, cities === 1 ? "city or province" : "cities and provinces"],
  ] as const;
  return (
    <section className="about-numbers" aria-label="Nectar Hub today">
      <dl className="home-wrap">
        {numbers.filter(([value]) => value > 0).map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value.toLocaleString()}</dd></div>)}
      </dl>
    </section>
  );
}

export default function AboutUs() {
  const hireLink = useHireLink();
  const row = useRef<HTMLUListElement>(null);
  const services = [
    { icon: Search, title: "Find open jobs", detail: "Search by keyword, place, type of work and salary.", to: "/jobs", action: "Browse jobs" },
    { icon: ClipboardCheck, title: "Follow applications", detail: "See your status, interviews and messages in one account.", to: "/job-seeker/applications", action: "Your applications" },
    { icon: Megaphone, title: "Post a job", detail: "Describe the role and what people should send you.", to: hireLink, action: "Post a job" },
    { icon: UsersRound, title: "Review applicants", detail: "Shortlist, interview and decide together with your team.", to: hireLink, action: "Start hiring" },
  ];

  function slideRow(direction: number) {
    const card = row.current?.firstElementChild as HTMLElement | null;
    if (card) row.current?.scrollBy({ left: direction * (card.offsetWidth + 20) });
  }

  return (
    <div className="home about">
      <section className="about-top" aria-labelledby="about-title">
        <div className="home-wrap">
          <h1 id="about-title">Hiring should be easier to follow</h1>
          <p>Nectar Hub helps people in Cambodia find work, and gives companies one place to run their hiring.</p>
        </div>
      </section>

      <Numbers />
      <AboutSlides />

      <section className="home-section" aria-labelledby="about-purpose-title">
        <div className="home-wrap">
          <div className="home-head home-head--center"><h2 id="about-purpose-title">Vision and mission</h2></div>
          <div className="about-purpose">
            <article>
              <img src={visionPhoto} alt="" loading="lazy" />
              <Compass size={24} aria-hidden="true" />
              <div>
                <h3>Our vision</h3>
                <p>Hiring in Cambodia where everyone knows where they stand and what comes next.</p>
              </div>
              <PhotoCredit author="Dmitry A. Mottl" source="https://commons.wikimedia.org/wiki/File:Phnom_Penh_sunset.jpg" license="CC BY-SA 4.0" licenseUrl="https://creativecommons.org/licenses/by-sa/4.0/" />
            </article>
            <article className="about-mission">
              <img src={missionPhoto} alt="" loading="lazy" />
              <Target size={24} aria-hidden="true" />
              <div>
                <h3>Our mission</h3>
                <ul>{mission.map((item) => <li key={item}><Check size={18} aria-hidden="true" />{item}</li>)}</ul>
              </div>
              <PhotoCredit author="IM7100" source="https://commons.wikimedia.org/wiki/File:Cambodian_weaving_with_ikat_technique.jpg" license="CC BY 4.0" licenseUrl="https://creativecommons.org/licenses/by/4.0/" />
            </article>
          </div>
        </div>
      </section>

      <section className="home-section about-band" aria-labelledby="about-why-title">
        <div className="home-wrap about-why">
          <div className="about-why-mark" aria-hidden="true"><NectarIcon size={180} /></div>
          <div className="about-why-words">
            <h2 id="about-why-title">The question we started with</h2>
            <p className="about-why-question">Why is it so hard to know what happens after someone applies?</p>
            <p>Applicants wait without news. Hiring teams search through messages and files. We put both in one place, so nobody has to guess.</p>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="about-services-title">
        <div className="home-wrap">
          <div className="home-head home-head--center"><h2 id="about-services-title">What we do</h2><p>Two services for people looking for work, and two for companies.</p></div>
          <ul className="services about-services">
            {services.map(({ icon: Icon, title, detail, to, action }) => (
              <li key={title}><span><Icon size={24} aria-hidden="true" /></span><h3>{title}</h3><p>{detail}</p><Link to={to}>{action}</Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-section about-band" aria-labelledby="about-strengths-title">
        <div className="home-wrap">
          <div className="home-head">
            <div><h2 id="about-strengths-title">How we work</h2><p>What you can count on, whichever side you are on.</p></div>
            <div className="home-arrows">
              <button type="button" aria-label="Scroll back" onClick={() => slideRow(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
              <button type="button" aria-label="Scroll forward" onClick={() => slideRow(1)}><ChevronRight size={20} aria-hidden="true" /></button>
            </div>
          </div>
          <ul className="about-strengths" ref={row} tabIndex={0} aria-label="How we work">
            {strengths.map(({ icon: Icon, title, detail }) => <li key={title}><Icon size={26} aria-hidden="true" /><h3>{title}</h3><p>{detail}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="home-section" aria-labelledby="about-team-title">
        <div className="home-wrap">
          <div className="home-head home-head--center"><h2 id="about-team-title">Meet our team</h2><p>The people who build and support Nectar Hub.</p></div>
          <ul className="about-team">
            {team.map(({ title, focus, image }) => <li key={title}><img src={image} alt="" loading="lazy" /><h3>{title}</h3><p>{focus}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="home-section home-wrap" aria-labelledby="about-contact-title">
        <div className="start-panel">
          <h2 id="about-contact-title">Have a question?</h2>
          <p>Write to us about a job, an application, or hiring for your company.</p>
          <div className="home-actions"><Link to="/contact" className="home-button home-button--white">Contact us</Link></div>
        </div>
      </section>
    </div>
  );
}
