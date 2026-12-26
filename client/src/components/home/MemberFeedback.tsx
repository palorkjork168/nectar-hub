import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useFeedback } from "../../hooks/usePublicData";
import CompanyMark from "./CompanyMark";

/** Words from real members. Until some are approved, it invites people to write the first. */
export default function MemberFeedback() {
  const { data: feedback, isSuccess } = useFeedback();
  const [selected, setSelected] = useState(0);
  if (!isSuccess) return null;
  const count = feedback.length;
  const current = count ? selected % count : 0;

  /** Where a card sits: 0 in the middle, 1 on its right, -1 on its left, 2 out of view. */
  function place(index: number) {
    const steps = (index - current + count) % count;
    if (steps <= 1) return steps;
    return steps === count - 1 ? -1 : 2;
  }

  return (
    <section className="home-section member-feedback" aria-labelledby="member-feedback-title">
      <div className="home-wrap home-head">
        <div>
          <h2 id="member-feedback-title">{count ? "Members, in their own words" : "Used Nectar Hub? Tell us how it went"}</h2>
          <p>{count ? "Written by people who found work or hired here." : "This space is for real members, so it stays empty until one of you writes something."}{" "}
            <Link to="/feedback">{count ? "Add your own" : "Write the first one"}</Link></p>
        </div>
        {count > 1 && (
          <div className="home-arrows">
            <button type="button" aria-label="Previous feedback" onClick={() => setSelected((current - 1 + count) % count)}><ChevronLeft size={20} aria-hidden="true" /></button>
            <button type="button" aria-label="Next feedback" onClick={() => setSelected((current + 1) % count)}><ChevronRight size={20} aria-hidden="true" /></button>
          </div>
        )}
      </div>
      {count > 0 && (
        <div className="member-feedback-stage" aria-live="polite">
          {feedback.map((item, index) => (
            <figure key={item.id} data-place={place(index)} aria-hidden={index !== current || undefined}>
              <blockquote>{item.message}</blockquote>
              <figcaption><CompanyMark name={item.name} /><span><strong>{item.name}</strong>{item.headline}</span></figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
