import { usePublicSettings } from "../../hooks/usePublicData";
import { ArrowUpRight, MessageSquareText } from "lucide-react";

export default function FluxTestimonials() {
  const { supportEmail } = usePublicSettings();
  return (
    <section className="home-feedback-section" aria-labelledby="home-feedback-heading">
      <div className="home-section-container">
        <div className="home-feedback-panel" data-rev>
          <span className="home-feedback-icon"><MessageSquareText size={27} aria-hidden="true" /></span>
          <div>
            <h2 id="home-feedback-heading">How was your experience?</h2>
            <p>Tell us what worked well or what would make finding work and hiring easier.</p>
          </div>
          <a className="home-feedback-action" href={`mailto:${supportEmail}?subject=Nectar%20Hub%20feedback`}>
            Email feedback <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
