import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2, CalendarClock, Check, FileUser, ListChecks, MapPin, Megaphone, Search } from "lucide-react";
import { useHireLink } from "../../hooks/useHireLink";

/* Small pictures of each service, shown when its card is open */
const searchPicture = <><p className="pic-field"><Search size={15} />Accountant</p><p className="pic-field pic-shift"><MapPin size={15} />Siem Reap</p></>;
const profilePicture = <div className="pic-card"><b /><i /><i /><p><span>Khmer</span><span>English</span><span>Excel</span></p></div>;
const trackingPicture = <ol className="pic-steps"><li data-done><Check size={13} />Applied</li><li data-done><Check size={13} />Shortlisted</li><li>Interview</li></ol>;
const postingPicture = <div className="pic-card"><strong>Sales Executive</strong><i /><i /><p><span>USD 550–950</span><span>Full-time</span></p></div>;
const boardPicture = <div className="pic-board"><div><i /><i /><i /></div><div><i data-lit /><i /></div><div><i /></div></div>;
const interviewPicture = <><div className="pic-date"><strong>14</strong>Wed, 10:00</div><p className="pic-bubble">See you at the office</p></>;

export default function Services() {
  const hireLink = useHireLink();
  const row = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(0);
  const services: { icon: typeof Search; title: string; detail: string; action: string; to: string; picture: ReactNode }[] = [
    { icon: Search, title: "Job search", detail: "Filter open jobs by place, field, type of work and salary.", action: "Browse jobs", to: "/jobs", picture: searchPicture },
    { icon: FileUser, title: "One profile for every job", detail: "Fill it in once. Companies see it only when you apply to them.", action: "Set up your profile", to: "/job-seeker/profile", picture: profilePicture },
    { icon: ListChecks, title: "Application tracking", detail: "See each status change, interview time and message in your account.", action: "See your applications", to: "/job-seeker/applications", picture: trackingPicture },
    { icon: Megaphone, title: "Job posting", detail: "Set the pay, the deadline, and whether you need a CV or cover letter.", action: "Post a job", to: hireLink, picture: postingPicture },
    { icon: Building2, title: "Applicant review", detail: "Read, shortlist and decide together with your team on one board.", action: "Register your company", to: hireLink, picture: boardPicture },
    { icon: CalendarClock, title: "Interviews and messages", detail: "Send the time and place, and write to applicants from the same page.", action: "Ask us how it works", to: "/contact", picture: interviewPicture },
  ];
  const last = services.length - 1;

  function goTo(index: number) {
    setOpen(index);
    const list = row.current;
    if (list) list.scrollTo({ left: (index / last) * (list.scrollWidth - list.clientWidth) });
  }

  /** While the row scrolls, the card it has reached opens. */
  function followScroll() {
    const list = row.current;
    const distance = list ? list.scrollWidth - list.clientWidth : 0;
    if (list && distance > 0) setOpen(Math.round((list.scrollLeft / distance) * last));
  }

  return (
    <section className="home-section service-deck" aria-labelledby="services-title">
      <div className="service-deck-side">
        <h2 id="services-title">What we do</h2>
        <Link to="/about" className="home-button home-button--line">About us <ArrowRight size={16} aria-hidden="true" /></Link>
        <p>People find work here, and companies run their hiring here.</p>
      </div>
      <div className="service-deck-main">
        <ul ref={row} onScroll={followScroll}>
          {services.map(({ icon: Icon, title, detail, action, to, picture }, index) => (
            <li key={title} data-open={index === open || undefined} onPointerEnter={(event) => { if (event.pointerType === "mouse") setOpen(index); }} onFocus={() => setOpen(index)}>
              <span className="service-notch"><Icon size={20} aria-hidden="true" /></span>
              <div className="service-picture" aria-hidden="true"><div>{picture}</div></div>
              <h3>{title}</h3>
              <p>{detail}</p>
              <Link to={to}>{action} <ArrowRight size={16} aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
        <div className="service-deck-controls">
          <button type="button" aria-label="Previous service" disabled={open === 0} onClick={() => goTo(open - 1)}><ArrowLeft size={22} aria-hidden="true" /></button>
          <button type="button" aria-label="Next service" disabled={open === last} onClick={() => goTo(open + 1)}><ArrowRight size={22} aria-hidden="true" /></button>
          <div aria-hidden="true">{services.map(({ title }, index) => <i key={title} data-on={index === open || undefined} />)}</div>
        </div>
      </div>
    </section>
  );
}
