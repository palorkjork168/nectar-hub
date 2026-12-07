import { ChevronDown, MapPin, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

const popularTitles = [
  "Graphic Designer", "UI/UX Designer", "Product Designer", "Game Developer",
  "Growth Marketing Specialist", "General Manager", "Frontend Developer",
  "Full Stack Engineer", "Backend Developer", "Mobile Developer", "DevOps Engineer",
  "Data Analyst", "Human Resources (HR)", "Content Creator", "Sales Executive",
  "Project Manager", "QA Engineer",
];

const popularLocations = [
  "Phnom Penh", "Siem Reap", "Battambang", "Sihanoukville",
  "Remote", "Singapore", "Kuala Lumpur", "Ho Chi Minh City",
];

type JobSearchFieldProps = {
  field: "search" | "location";
  value: string;
  onChange: (value: string) => void;
  variant?: "jobs" | "home";
  recentTitles?: string[];
};

export default function JobSearchField({
  field, value, onChange, variant = "jobs", recentTitles = [],
}: JobSearchFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const activeOption = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const isLocation = field === "location";
  const isHome = variant === "home";
  const Icon = isLocation ? MapPin : Search;
  const label = isLocation ? "Location" : "Keyword";
  const query = value.trim().toLowerCase();
  const hasRecent = !isLocation && recentTitles.length > 0;
  const pool = isLocation ? popularLocations : [...recentTitles, ...popularTitles];
  const options = [...new Map(pool.map((entry) => [entry.toLowerCase(), entry])).values()];
  const matches = query
    ? [
        ...options.filter((entry) => entry.toLowerCase().startsWith(query)),
        ...options.filter((entry) => {
          const text = entry.toLowerCase();
          return text.includes(query) && !text.startsWith(query);
        }),
      ].slice(0, 8)
    : (hasRecent ? recentTitles : options).slice(0, isLocation ? 8 : 6);
  const expanded = open && matches.length > 0;
  const heading = isLocation ? "Suggested locations" : query ? "Suggested roles" : hasRecent ? "Recent openings" : "Popular searches";

  useEffect(() => {
    if (expanded && active >= 0) activeOption.current?.scrollIntoView({ block: "nearest" });
  }, [active, expanded]);

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function choose(option: string) {
    onChange(option);
    close();
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && matches.length) {
      event.preventDefault();
      setOpen(true);
      const last = matches.length - 1;
      setActive(event.key === "ArrowDown" ? (active < last ? active + 1 : 0) : (active > 0 ? active - 1 : last));
    } else if (event.key === "Enter" && expanded) {
      const choice = matches[active] ?? (isHome ? undefined : matches[0]);
      if (choice) {
        event.preventDefault();
        choose(choice);
      }
    }
  }

  return (
    <div
      className={isHome ? "home-job-field" : "jobs-search-input-box"}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <span className={isHome ? undefined : "jobs-search-icon-wrap"}><Icon size={19} aria-hidden="true" /></span>
      <div className="job-search-field-copy">
        <label className={isHome ? "home-job-field-label" : "job-search-field-label-hidden"} htmlFor={id}>{label}</label>
        <input
          ref={input}
          id={id}
          name={field}
          type="text"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? `${id}-options` : undefined}
          aria-activedescendant={expanded && matches[active] ? `${id}-option-${active}` : undefined}
          className={isHome ? undefined : "jobs-search-input-field"}
          placeholder={isLocation ? "City, province or remote" : "Job title or keyword"}
          value={value}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => { onChange(event.target.value); setActive(-1); setOpen(true); }}
          onKeyDown={handleKey}
        />
      </div>
      {value && (
        <button
          type="button"
          className="job-search-field-button"
          aria-label={`Clear ${label.toLowerCase()}`}
          onClick={() => { onChange(""); setActive(-1); input.current?.focus(); setOpen(true); }}
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
      {isLocation && (
        <button
          type="button"
          className="job-search-field-button"
          aria-label="Toggle location suggestions"
          aria-expanded={expanded}
          onClick={() => {
            if (!open) input.current?.focus();
            setOpen(!open);
            setActive(-1);
          }}
        >
          <ChevronDown size={17} aria-hidden="true" />
        </button>
      )}

      {expanded && (
        <div className="search-suggestions-dropdown">
          <div className="search-suggestions-header" aria-hidden="true">{heading}</div>
          <ul className="job-search-options" id={`${id}-options`} role="listbox" aria-label={heading}>
            {matches.map((option, index) => (
              <li
                key={option}
                id={`${id}-option-${index}`}
                ref={index === active ? activeOption : undefined}
                className="search-suggestion-item"
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                <span className="search-suggestion-content"><Icon size={14} aria-hidden="true" />{option}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
