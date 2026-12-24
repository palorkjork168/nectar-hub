import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { FilterOption } from "../../hooks/usePublicData";

const VISIBLE_COUNT = 4;

export default function JobFilterGroup({ title, options, selected, onChange }: {
  title: string;
  options: FilterOption[];
  selected: string;
  onChange: (value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (options.length === 0) return null;

  // Keep the active choice visible while the list is collapsed
  const shown = expanded ? options : options.filter((option, index) => index < VISIBLE_COUNT || option.value === selected);
  const hiddenCount = options.length - shown.length;

  return (
    <div className="filter-section">
      <div className="filter-section-title">{title}</div>
      <div className="filter-checkbox-list">
        {shown.map(({ value, label, count }) => (
          <label key={value} className="filter-checkbox-item">
            <input
              type="checkbox"
              className="custom-checkbox"
              checked={selected === value}
              onChange={(e) => onChange(e.target.checked ? value : "")}
            />
            <span>{label} ({count})</span>
          </label>
        ))}
      </div>
      {(expanded || hiddenCount > 0) && (
        <button type="button" className="filter-show-more-btn" onClick={() => setExpanded(!expanded)}>
          {expanded ? <>Show less <ChevronUp size={14} /></> : <>Show {hiddenCount} more <ChevronDown size={14} /></>}
        </button>
      )}
    </div>
  );
}
