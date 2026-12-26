import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function StartPanel() {
  const { user } = useAuth();
  return (
    <section className="home-section home-wrap" aria-labelledby="start-title">
      <div className="start-panel">
        <h2 id="start-title">Ready to start?</h2>
        <p>An account is free. Use it to apply for jobs, or to hire for your company.</p>
        <div className="home-actions">
          {user
            ? <Link to="/jobs" className="home-button home-button--white">Browse jobs</Link>
            : <Link to="/register" className="home-button home-button--white">Create an account</Link>}
          <Link to="/contact" className="home-button home-button--line">Contact us</Link>
        </div>
      </div>
    </section>
  );
}
