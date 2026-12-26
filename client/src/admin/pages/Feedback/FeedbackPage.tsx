import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Filter, Loader2, X } from "lucide-react";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import { useToast } from "../../../contexts/ToastContext";
import { getApiError } from "../../../utils/apiError";

interface FeedbackRecord {
  id: string;
  headline: string;
  message: string;
  status: "PENDING" | "APPROVED" | "DECLINED";
  updatedAt: string;
  author: { first_name: string; last_name: string; email: string };
}

const badges = {
  PENDING: { label: "Waiting", tone: "warning" },
  APPROVED: { label: "On homepage", tone: "success" },
  DECLINED: { label: "Declined", tone: "neutral" },
};

const messageStyle = { padding: "3rem 1rem", textAlign: "center", color: "var(--admin-text-muted)" } as const;

export default function FeedbackPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("ALL");
  const [busyId, setBusyId] = useState("");
  const { data: feedback = [], isLoading, isError, refetch } = useQuery<FeedbackRecord[]>({
    queryKey: ["adminFeedback", status],
    queryFn: async () => (await api.get("/admin/feedback", { params: { status } })).data.data,
  });

  async function review(item: FeedbackRecord, next: "APPROVED" | "DECLINED") {
    setBusyId(item.id);
    try {
      await api.patch(`/admin/feedback/${item.id}`, { status: next, updated_at: item.updatedAt });
      toast.success(next === "APPROVED" ? "Feedback approved." : "Feedback declined.");
    } catch (error) {
      toast.error(getApiError(error, "The feedback wasn't updated. Please try again."));
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["adminFeedback"] });
      void queryClient.invalidateQueries({ queryKey: ["feedback"] });
      setBusyId("");
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Feedback"
        subtitle="Choose which member feedback appears on the homepage. The six newest approvals are shown."
        badge={`${feedback.length}`}
        breadcrumbs={[{ label: "Admin", to: "/admin/dashboard" }, { label: "Feedback" }]}
      />
      <div className="admin-table-shell">
        <div className="admin-table-toolbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Filter size={15} aria-hidden="true" style={{ color: "var(--admin-text-muted)" }} />
            <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)} className="admin-input" style={{ padding: "0.45rem 0.75rem" }}>
              <option value="ALL">All feedback</option>
              {Object.entries(badges).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div style={messageStyle}><Loader2 size={28} className="admin-spin" aria-label="Loading feedback" /></div>
        ) : isError ? (
          <div style={messageStyle}>
            <p>The feedback didn't load.</p>
            <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">Try again</button>
          </div>
        ) : feedback.length === 0 ? (
          <div style={messageStyle}>No feedback here yet. Members write it on the Share Feedback page.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr><th>Member</th><th>Feedback</th><th>Status</th><th>Updated</th><th style={{ textAlign: "right" }}>Actions</th></tr>
              </thead>
              <tbody>
                {feedback.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.author.first_name} {item.author.last_name}</strong>
                      <div style={{ fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>{item.headline}<br />{item.author.email}</div>
                    </td>
                    <td style={{ minWidth: "18rem", maxWidth: "34rem", whiteSpace: "normal", lineHeight: 1.5, overflowWrap: "anywhere" }}>{item.message}</td>
                    <td><span className={`admin-badge admin-badge-${badges[item.status].tone}`}>{badges[item.status].label}</span></td>
                    <td style={{ whiteSpace: "nowrap" }}>{new Date(item.updatedAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.4rem" }}>
                        {item.status !== "DECLINED" && (
                          <button type="button" disabled={busyId === item.id} onClick={() => review(item, "DECLINED")} className="admin-btn admin-btn-secondary admin-btn-sm"><X size={13} aria-hidden="true" /><span>Decline</span></button>
                        )}
                        {item.status !== "APPROVED" && (
                          <button type="button" disabled={busyId === item.id} onClick={() => review(item, "APPROVED")} className="admin-btn admin-btn-primary admin-btn-sm"><Check size={13} aria-hidden="true" /><span>Approve</span></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
