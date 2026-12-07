import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight, BriefcaseBusiness, CalendarDays, ChevronLeft, ChevronRight, Clock, List, MapPin, Presentation, Users,
} from "lucide-react";
import eventPhoto from "../../assets/events-gathering.webp";
import Modal from "../../components/common/Modal";
import "../../styles/events.css";

const events = [
  {
    id: "career-expo",
    title: "Cambodia Tech & HR Career Expo 2026",
    date: "2026-11-15",
    time: "9:00 AM – 5:00 PM",
    location: "Diamond Island, Phnom Penh",
    category: "Job Fair",
    attendees: "3,500+ Registered",
    description: "Connect with hiring leaders from 80+ companies across technology, banking, and logistics.",
    icon: BriefcaseBusiness,
  },
  {
    id: "resume-masterclass",
    title: "Resume & Interview Masterclass",
    date: "2026-11-22",
    time: "2:00 PM – 4:30 PM",
    location: "Live Webinar",
    category: "Workshop",
    attendees: "1,200+ Attending",
    description: "Learn how to write a résumé for applicant tracking systems, communicate in interviews, and negotiate a salary.",
    icon: Presentation,
  },
  {
    id: "talent-summit",
    title: "HR & Talent Acquisition Summit",
    date: "2026-12-05",
    time: "8:30 AM – 4:00 PM",
    location: "Rosewood Phnom Penh",
    category: "Conference",
    attendees: "300+ Executives",
    description: "Explore workforce operations, employee retention, and regional hiring trends.",
    icon: Users,
  },
];

type CareerEvent = (typeof events)[number];

const dateLocale = "en-GB";
const timeZone = "UTC";
const monthShort = new Intl.DateTimeFormat(dateLocale, { month: "short", timeZone });
const monthLong = new Intl.DateTimeFormat(dateLocale, { month: "long", year: "numeric", timeZone });
const dateLong = new Intl.DateTimeFormat(dateLocale, { dateStyle: "long", timeZone });
const weekdays = [
  ["Mon", "Monday"], ["Tue", "Tuesday"], ["Wed", "Wednesday"], ["Thu", "Thursday"],
  ["Fri", "Friday"], ["Sat", "Saturday"], ["Sun", "Sunday"],
];

function dateAtMidnight(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`);
}

function cambodiaToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Phnom_Penh", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"].map((part) => parts.find((entry) => entry.type === part)?.value).join("-");
}

function EventList({ items, onSelect }: { items: CareerEvent[]; onSelect: (event: CareerEvent) => void }) {
  return (
    <div className="events-list">
      {items.map((event) => {
        const Icon = event.icon;
        return (
          <article className="events-row" key={event.id} data-rev>
            <time className="events-date" dateTime={event.date} aria-label={dateLong.format(dateAtMidnight(event.date))}>
              <span>{monthShort.format(dateAtMidnight(event.date))}</span>
              <strong>{event.date.slice(8)}</strong>
              <span>{event.date.slice(0, 4)}</span>
            </time>
            <div className="events-art" data-kind={event.id} aria-hidden="true">
              <span><Icon size={65} strokeWidth={1.15} /></span>
            </div>
            <div className="events-row-copy">
              <p className="events-category">{event.category}</p>
              <h4>{event.title}</h4>
              <dl className="events-meta">
                <div><dt><MapPin size={16} aria-hidden="true" /><span className="events-visually-hidden">Location</span></dt><dd>{event.location}</dd></div>
                <div><dt><Clock size={16} aria-hidden="true" /><span className="events-visually-hidden">Time</span></dt><dd>{event.time}</dd></div>
              </dl>
              <p className="events-description">{event.description}</p>
              <button className="events-detail-button" type="button" aria-label={`View event details for ${event.title}`} onClick={() => onSelect(event)}>
                View event details <ArrowUpRight size={17} aria-hidden="true" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function Events() {
  const [view, setView] = useState<"list" | "month">("list");
  const [selected, setSelected] = useState<CareerEvent | null>(null);
  const today = cambodiaToday();
  const [month, setMonth] = useState(() => dateAtMidnight(`${today.slice(0, 7)}-01`));
  const upcoming = events.filter((event) => event.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((event) => event.date < today).sort((a, b) => b.date.localeCompare(a.date));
  const monthKey = month.toISOString().slice(0, 7);
  const firstDay = (month.getUTCDay() + 6) % 7;
  const lastDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const weekCount = Math.ceil((firstDay + lastDay) / 7);

  function shiftMonth(direction: number) {
    setMonth((current) => new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + direction, 1)));
  }

  return (
    <div className="events-page">
      <header className="events-hero">
        <img src={eventPhoto} alt="" fetchPriority="high" decoding="async" width={1600} height={660} />
        <div className="events-hero-copy" data-rev>
          <h1>Events<span>.</span></h1>
          <p>Career expos, workshops, and conversations for people looking for work or building a team.</p>
        </div>
      </header>

      <section className="events-shell events-schedule" aria-labelledby="events-schedule-title">
        <div className="events-schedule-header">
          <h2 id="events-schedule-title">Event schedule</h2>
          <div className="events-view" role="group" aria-label="Event schedule view">
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={18} aria-hidden="true" /> List</button>
            <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")}><CalendarDays size={18} aria-hidden="true" /> Month</button>
          </div>
        </div>

        {view === "list" ? (
          <>
            <section className="events-upcoming" aria-labelledby="events-upcoming-title">
              <h3 className="events-list-heading" id="events-upcoming-title">Upcoming events</h3>
              {upcoming.length ? <EventList items={upcoming} onSelect={setSelected} /> : <p className="events-empty">There are no upcoming events scheduled.</p>}
            </section>
            {past.length > 0 && (
              <section className="events-past" aria-labelledby="events-past-title">
                <h3 className="events-list-heading" id="events-past-title">Past events</h3>
                <EventList items={past} onSelect={setSelected} />
              </section>
            )}
          </>
        ) : (
          <div className="events-calendar">
            <div className="events-calendar-header">
              <h3 aria-live="polite">{monthLong.format(month)}</h3>
              <div className="events-month-nav">
                <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
                <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)}><ChevronRight size={20} aria-hidden="true" /></button>
              </div>
            </div>
            <table aria-label={monthLong.format(month)}>
              <thead><tr>{weekdays.map(([short, long]) => <th key={short} scope="col" aria-label={long}>{short}</th>)}</tr></thead>
              <tbody>
                {Array.from({ length: weekCount }, (_, week) => (
                  <tr key={week}>
                    {weekdays.map(([weekday], column) => {
                      const day = week * 7 + column - firstDay + 1;
                      if (day < 1 || day > lastDay) return <td key={weekday} className="events-calendar-blank" />;
                      const date = `${monthKey}-${String(day).padStart(2, "0")}`;
                      return (
                        <td key={weekday} className={date === today ? "events-calendar-today" : undefined}>
                          <time dateTime={date} aria-current={date === today ? "date" : undefined}>{day}</time>
                          {events.filter((event) => event.date === date).map((event) => (
                            <button key={event.id} type="button" className="events-calendar-item" aria-label={`${event.title}, ${dateLong.format(dateAtMidnight(date))}`} onClick={() => setSelected(event)}>
                              <span>{event.title}</span>
                            </button>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {!events.some((event) => event.date.startsWith(monthKey)) && <p className="events-empty">No events scheduled this month.</p>}
          </div>
        )}
      </section>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title}
        description={selected?.category}
        icon={CalendarDays}
        size="sm"
      >
        {selected && (
          <div className="events-dialog">
            <p>{selected.description}</p>
            <dl>
              <div><dt>Date</dt><dd>{dateLong.format(dateAtMidnight(selected.date))}</dd></div>
              <div><dt>Time</dt><dd>{selected.time} ICT</dd></div>
              <div><dt>Location</dt><dd>{selected.location}</dd></div>
              <div><dt>Attendance</dt><dd>{selected.attendees}</dd></div>
            </dl>
            {selected.date < today ? <p>This event has ended.</p> : (
              <Link className="btn btn-primary" to={`/coming-soon?feature=${encodeURIComponent(selected.title + " Registration")}&category=Career%20Events&eta=Registration%20Opens%20Soon`}>
                Registration details <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
