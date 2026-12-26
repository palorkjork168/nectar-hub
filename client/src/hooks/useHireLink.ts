import { useAuth } from "../contexts/AuthContext";

/** Where "Post a job" leads: the job form, the company form, or employer sign-up. */
export function useHireLink() {
  const { user, isEmployer } = useAuth();
  if (isEmployer) return "/employer/jobs/new";
  return user ? "/employer/company" : "/register?type=employer";
}
