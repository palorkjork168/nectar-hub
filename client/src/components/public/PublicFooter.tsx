import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { useHireLink } from "../../hooks/useHireLink";
import { usePublicSettings } from "../../hooks/usePublicData";
import { NectarIcon } from "../brand/NectarLogo";
import FooterSkyline from "./FooterSkyline";

export default function PublicFooter() {
  const { supportEmail } = usePublicSettings();
  const hireLink = useHireLink();
  const columns = [
    { title: "Job seekers", links: [["Browse jobs", "/jobs"], ["Remote jobs", "/jobs?is_remote=true"], ["Internships", "/jobs?employment_type=INTERNSHIP"], ["Your applications", "/job-seeker/applications"]] },
    { title: "Employers", links: [["Post a job", hireLink], ["Talk to our team", "/contact"]] },
    { title: "Company", links: [["About us", "/about"], ["Contact", "/contact"], ["Share feedback", "/feedback"]] },
  ];
  return (
    <footer className="public-footer">
      <div className="footer-panel">
        <div className="footer-container">
          <div className="footer-brand">
            <Link to="/" className="footer-brand-link">
              <span aria-hidden="true"><NectarIcon size={26} /></span>
              Nectar Hub
            </Link>
            <p>A job site for Cambodia, for people looking for work and companies looking for people.</p>
            <a href={`mailto:${supportEmail}`} className="footer-email"><Mail size={16} aria-hidden="true" />{supportEmail}</a>
          </div>
          <nav className="footer-navigation" aria-label="Footer">
            {columns.map(({ title, links }) => (
              <div className="footer-column" key={title}>
                <h2>{title}</h2>
                <ul>{links.map(([label, to]) => <li key={label}><Link to={to}>{label}</Link></li>)}</ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} Nectar Hub. All rights reserved.</p>
          <div className="footer-legal">
            <Link to="/coming-soon?feature=Privacy%20Policy%20%26%20Data%20Protection&category=Legal%20%26%20Governance&eta=v1.1%20Release">Privacy Policy</Link>
            <Link to="/coming-soon?feature=Terms%20of%20Service%20%26%20User%20Agreement&category=Legal%20%26%20Governance&eta=v1.1%20Release">Terms of Service</Link>
          </div>
        </div>
      </div>
      <FooterSkyline />
    </footer>
  );
}
