import { ArrowRight, Search, Briefcase } from "lucide-react";
import { Link } from "react-router-dom";
import productPreview from "../../assets/product-preview.webp";
import { useAuth } from "../../contexts/AuthContext";
import { splitWords } from "../../hooks/useScrollReveal";

export default function FluxFinalCta() {
  const { user, isEmployer } = useAuth();
  return (
    <section className="flux-final-cta-section">
      {/* Massive Background Decorative Watermark */}
      <div className="flux-watermark-text" aria-hidden="true">
        NECTAR
      </div>

      <div className="flux-final-cta-container">
        {/* Left Side: Typography & Conversion Actions */}
        <div className="flux-final-cta-left">
          <h2
            className="flux-final-headline rev-word-container"
            data-rev
            style={{ "--d": "80ms" } as React.CSSProperties}
          >
            {splitWords("READY TO GET STARTED?", 80)}
          </h2>

          <p
            className="flux-final-subtext rev-word-container"
            data-rev
            style={{ "--d": "160ms" } as React.CSSProperties}
          >
            {splitWords(
              "Hire top talent or take the next step in your career.",
              140
            )}
          </p>

          {/* Action Buttons */}
          <div
            className="flux-final-actions"
            data-rev
            style={{ "--d": "240ms" } as React.CSSProperties}
          >
            <Link to="/jobs" className="flux-final-primary-btn">
              <Search size={20} />
              <span>FIND JOBS</span>
              <ArrowRight size={18} />
            </Link>
            <Link to={isEmployer ? "/employer/jobs/new" : user ? "/employer/company" : "/register?type=employer"} className="flux-final-secondary-btn">
              <Briefcase size={20} />
              <span>POST A JOB</span>
              <ArrowRight size={18} />
            </Link>
          </div>

          <div
            className="flux-final-footer-note"
            data-rev
            style={{ "--d": "300ms" } as React.CSSProperties}
          >
            <span>Free for job seekers</span>
            <span className="dot">•</span>
            <span>No credit card required</span>
          </div>
        </div>

        {/* Right Side: Mockup Showcase Beside the Text */}
        <div
          className="flux-final-laptop-showcase"
          data-rev
          style={{ "--d": "340ms" } as React.CSSProperties}
        >
          <div className="flux-final-laptop-frame">
            <img
              src={productPreview}
              alt="The Nectar Hub homepage with its job search"
              width={1280}
              height={800}
              className="flux-final-laptop-img"
              loading="lazy"
            />
            {/* Soft Ambient Levitation Shadow */}
            <div className="flux-final-laptop-shadow" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
