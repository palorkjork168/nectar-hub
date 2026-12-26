import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { getApiError } from "../../utils/apiError";
import "../../styles/share-feedback.css";

interface MyFeedback { headline: string; message: string; status: "PENDING" | "APPROVED" | "DECLINED" }

const statusText = {
  PENDING: "Sent. We'll read it before it can appear on the homepage.",
  APPROVED: "Your feedback can appear on the homepage. If you change it, we'll read it again first.",
  DECLINED: "We read your feedback and kept it off the homepage. You can change it and send it again.",
};

function FeedbackForm({ saved, name }: { saved: MyFeedback | null; name: string }) {
  const [headline, setHeadline] = useState(saved?.headline ?? "");
  const [message, setMessage] = useState(saved?.message ?? "");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const queryClient = useQueryClient();
  const toast = useToast();

  async function run(action: () => Promise<unknown>, done: string, fallback: string) {
    setError("");
    setIsBusy(true);
    try {
      await action();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["myFeedback"] }),
        queryClient.invalidateQueries({ queryKey: ["feedback"] }),
      ]);
      toast.success(done);
      return true;
    } catch (err) {
      setError(getApiError(err, fallback));
      return false;
    } finally {
      setIsBusy(false);
      setIsConfirming(false);
    }
  }

  function send(event: FormEvent) {
    event.preventDefault();
    void run(() => api.put("/feedback/mine", { headline, message }), "Feedback sent", "Your feedback wasn't sent. Please try again.");
  }

  async function remove() {
    if (!(await run(() => api.delete("/feedback/mine"), "Feedback deleted", "Your feedback wasn't deleted. Please try again."))) return;
    setHeadline("");
    setMessage("");
  }

  return (
    <form onSubmit={send}>
      {saved && <p className="share-feedback-status" role="status">{statusText[saved.status]}</p>}
      <label htmlFor="feedback-message">What happened when you used Nectar Hub?</label>
      <textarea id="feedback-message" className="input-field" rows={6} required minLength={20} maxLength={400} value={message} onChange={(event) => setMessage(event.target.value)} aria-describedby="feedback-count" />
      <small id="feedback-count">{message.length} of 400 characters, at least 20</small>
      <label htmlFor="feedback-headline">Your role</label>
      <input id="feedback-headline" className="input-field" type="text" required minLength={2} maxLength={80} placeholder="Accountant, or HR manager at a hotel" value={headline} onChange={(event) => setHeadline(event.target.value)} />
      <p>If we show it on the homepage, everyone can see your words, your role and your name, {name}. We never change what you wrote, and you can delete it here at any time.</p>
      {error && <p className="share-feedback-error" role="alert">{error}</p>}
      <div className="share-feedback-actions">
        <button type="submit" className="btn btn-primary" disabled={isBusy}>{saved ? "Send changes" : "Send feedback"}</button>
        {saved && !isConfirming && <button type="button" className="btn btn-secondary" disabled={isBusy} onClick={() => setIsConfirming(true)}>Delete</button>}
        {isConfirming && (
          <>
            <button type="button" className="btn btn-danger" disabled={isBusy} onClick={remove}>Delete my feedback</button>
            <button type="button" className="btn btn-secondary" disabled={isBusy} onClick={() => setIsConfirming(false)}>Keep it</button>
          </>
        )}
      </div>
    </form>
  );
}

export default function ShareFeedback() {
  const { user, isAdmin, isLoading: isAuthLoading } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["myFeedback", user?.id],
    queryFn: async () => (await api.get<{ data: { feedback: MyFeedback | null } }>("/feedback/mine")).data.data.feedback,
    enabled: Boolean(user) && !isAdmin,
  });

  return (
    <div className="public-container share-feedback">
      <h1>Tell us how it went</h1>
      <p>Did you find a job, fill one, or get stuck halfway? Write it the way you'd tell a friend.</p>
      {isAuthLoading || isLoading ? (
        <div className="skeleton share-feedback-loading" role="status" aria-label="Loading" />
      ) : !user ? (
        <div className="share-feedback-actions">
          <Link to="/login?redirect=/feedback" className="btn btn-primary">Log in to write</Link>
          <Link to="/register?redirect=/feedback" className="btn btn-secondary">Create an account</Link>
        </div>
      ) : isAdmin ? (
        <p>Feedback comes from job seekers and hiring teams. As an admin you can <Link to="/admin/feedback">review what they sent</Link>.</p>
      ) : isError ? (
        <div className="share-feedback-actions" role="alert">
          <p>This page didn't load. Check your connection and try again.</p>
          <button type="button" className="btn btn-primary" onClick={() => refetch()}>Try again</button>
        </div>
      ) : (
        <FeedbackForm saved={data ?? null} name={`${user.first_name} ${user.last_name}`.trim()} />
      )}
    </div>
  );
}
