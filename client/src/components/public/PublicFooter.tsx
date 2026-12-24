import { usePublicSettings } from "../../hooks/usePublicData";
import { Link } from "react-router-dom";
import { NectarIcon } from "../brand/NectarLogo";

export default function PublicFooter() {
  const { supportEmail } = usePublicSettings();
  return (
    <footer className="public-footer">
      <div className="footer-panel">
        <div className="footer-container">
          <div className="footer-brand">
            <Link to="/" className="footer-brand-link">
              <span aria-hidden="true"><NectarIcon size={26} /></span>
              Nectar Hub
            </Link>
            <p>Connecting job seekers with employers who are hiring.</p>
          </div>

          <nav className="footer-navigation" aria-label="Footer">
            <div className="footer-column">
              <h2>Job Seekers</h2>
              <ul>
                <li><Link to="/jobs">Browse All Jobs</Link></li>
                <li><Link to="/jobs?is_remote=true">Remote Jobs</Link></li>
                <li><Link to="/jobs?employment_type=FULL_TIME">Full-Time Careers</Link></li>
                <li><Link to="/jobs?employment_type=INTERNSHIP">Internships</Link></li>
              </ul>
            </div>

            <div className="footer-column">
              <h2>Categories</h2>
              <ul>
                <li><Link to="/jobs?industry=Technology">Technology & IT</Link></li>
                <li><Link to="/jobs?industry=Finance">Finance & Banking</Link></li>
                <li><Link to="/jobs?industry=Engineering">Engineering</Link></li>
                <li><Link to="/jobs?industry=Marketing">Marketing & Sales</Link></li>
              </ul>
            </div>

            <div className="footer-column">
              <h2>Platform</h2>
              <ul>
                <li><Link to="/login">Sign In</Link></li>
                <li><Link to="/register">Create Account</Link></li>
                <li><Link to="/contact">Contact Support</Link></li>
                <li><a href={`mailto:${supportEmail}?subject=Nectar%20Hub%20feedback`}>Share Feedback</a></li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} Nectar Hub. All rights reserved.</p>
          <div className="footer-legal">
            <Link to="/coming-soon?feature=Privacy%20Policy%20%26%20Data%20Protection&category=Legal%20%26%20Governance&eta=v1.1%20Release">
              Privacy Policy
            </Link>
            <Link to="/coming-soon?feature=Terms%20of%20Service%20%26%20User%20Agreement&category=Legal%20%26%20Governance&eta=v1.1%20Release">
              Terms of Service
            </Link>
          </div>
        </div>

        <div className="footer-wordmark" data-rev aria-hidden="true"><span>NECTAR HUB</span></div>
      </div>
    </footer>
  );
}
