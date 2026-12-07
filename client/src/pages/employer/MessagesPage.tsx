import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import {
  MessageSquare,
  Send,
  Search,
  User,
  Briefcase,
  ExternalLink,
  Clock,
  Loader2,
  AlertCircle,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import { useToast } from "../../contexts/ToastContext";

interface ConversationItem {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_avatar?: string | null;
  job_id: string;
  job_title: string;
  company_id: string;
  last_message: string;
  last_message_at: string;
  last_sender_id: string;
  total_messages: number;
}

interface MessageDetail {
  id: string;
  application_id: string;
  sender_id: string;
  recipient_id: string;
  content?: string;
  body?: string;
  is_read: boolean;
  created_at: string;
  sender?: {
    id: string;
    first_name: string;
    last_name: string;
    avatar_url?: string;
  };
}

export default function MessagesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeAppId = searchParams.get("appId");
  const [search, setSearch] = useState("");
  const [inputBody, setInputBody] = useState("");

  // 1. Fetch conversations
  const { data: conversations = [], isLoading: loadingConversations } = useQuery<ConversationItem[]>({
    queryKey: ["employerConversations"],
    queryFn: async () => {
      const res = await api.get("/messages/conversations");
      const list = res.data?.data?.conversations || (Array.isArray(res.data?.data) ? res.data?.data : []);
      return list.map((c: any) => ({
        application_id: c.application_id || c.applicationId,
        candidate_id: c.candidate_id || c.candidateId,
        candidate_name: c.candidate_name || c.candidateName || "Candidate",
        candidate_email: c.candidate_email || c.candidateEmail,
        candidate_avatar: c.candidate_avatar || c.candidateAvatar,
        job_id: c.job_id || c.jobId,
        job_title: c.job_title || c.jobTitle || "Job",
        company_id: c.company_id || c.companyId,
        last_message: c.last_message || c.latestMessage?.content || "",
        last_message_at: c.last_message_at || c.latestMessage?.createdAt,
        last_sender_id: c.last_sender_id,
        total_messages: c.total_messages || 0,
      }));
    },
    refetchInterval: 15 * 1000,
  });

  // Select first conversation if none selected
  useEffect(() => {
    if (!activeAppId && conversations.length > 0) {
      setSearchParams({ appId: conversations[0].application_id });
    }
  }, [activeAppId, conversations, setSearchParams]);

  // 2. Fetch messages for active conversation
  const { data: messages = [], isLoading: loadingMessages } = useQuery<MessageDetail[]>({
    queryKey: ["applicationMessages", activeAppId],
    queryFn: async () => {
      if (!activeAppId) return [];
      const res = await api.get(`/messages?application_id=${activeAppId}`);
      return res.data?.data?.messages || [];
    },
    enabled: Boolean(activeAppId),
    refetchInterval: 10 * 1000,
  });

  // 3. Send message mutation
  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!activeAppId || !inputBody.trim()) return;
      const res = await api.post("/messages", {
        application_id: activeAppId,
        message: inputBody.trim(),
      });
      return res.data;
    },
    onSuccess: () => {
      setInputBody("");
      queryClient.invalidateQueries({ queryKey: ["applicationMessages", activeAppId] });
      queryClient.invalidateQueries({ queryKey: ["employerConversations"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to send message");
    },
  });

  const activeConversation = conversations.find((c) => c.application_id === activeAppId);

  const filteredConversations = conversations.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.candidate_name.toLowerCase().includes(q) ||
      c.job_title.toLowerCase().includes(q) ||
      c.last_message.toLowerCase().includes(q)
    );
  });

  return (
    <div className="dashboard-content-wrap fade-in" style={{ padding: "1.75rem" }}>
      {/* Header */}
      <div className="dashboard-header-block" style={{ marginBottom: "1.5rem" }}>
        <div>
          <BackButton />
          <h1 className="dashboard-title" style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0.5rem 0 0.25rem" }}>
            Candidate Messages
          </h1>
          <p className="dashboard-subtitle" style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
            Direct, application-linked conversations with job applicants.
          </p>
        </div>
      </div>

      {/* Main Split Layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "320px 1fr",
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "14px",
          minHeight: "560px",
          overflow: "hidden",
        }}
      >
        {/* Left Pane: Conversations List */}
        <div style={{ borderRight: "1px solid var(--color-border)", display: "flex", flexDirection: "column" }}>
          {/* Search Bar */}
          <div style={{ padding: "0.875rem 1rem", borderBottom: "1px solid var(--color-border)" }}>
            <div style={{ position: "relative" }}>
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: "0.75rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--color-text-muted)",
                }}
              />
              <input
                type="text"
                className="input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search messages..."
                style={{ width: "100%", paddingLeft: "2.25rem", fontSize: "0.8125rem", height: "34px" }}
              />
            </div>
          </div>

          {/* Conversations Scrollable Area */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            {loadingConversations ? (
              <div style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--color-text-muted)" }}>
                <Loader2 size={22} className="animate-spin" style={{ margin: "0 auto 0.5rem" }} />
                <div style={{ fontSize: "0.8125rem" }}>Loading conversations...</div>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--color-text-muted)" }}>
                <MessageSquare size={32} style={{ margin: "0 auto 0.5rem", opacity: 0.3 }} />
                <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>No conversations</div>
                <div style={{ fontSize: "0.75rem", marginTop: "0.25rem" }}>
                  Conversations appear when you message candidates.
                </div>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isSelected = c.application_id === activeAppId;
                const date = new Date(c.last_message_at);

                return (
                  <button
                    key={c.application_id}
                    type="button"
                    onClick={() => setSearchParams({ appId: c.application_id })}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "0.875rem 1rem",
                      border: "none",
                      borderBottom: "1px solid var(--color-border)",
                      background: isSelected ? "var(--color-primary, #ffe17c)" : "transparent",
                      color: isSelected ? "#111827" : "inherit",
                      cursor: "pointer",
                      transition: "background 0.1s ease",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                    }}
                  >
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "50%",
                        background: isSelected ? "#111827" : "var(--color-bg-secondary, rgba(0,0,0,0.06))",
                        color: isSelected ? "#ffe17c" : "var(--color-text-primary)",
                        fontWeight: 700,
                        fontSize: "0.875rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {c.candidate_name.charAt(0).toUpperCase()}
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.875rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {c.candidate_name}
                        </span>
                        <span style={{ fontSize: "0.6875rem", opacity: 0.75 }}>
                          {date.toLocaleDateString([], { month: "short", day: "numeric" })}
                        </span>
                      </div>

                      <div style={{ fontSize: "0.75rem", opacity: 0.85, marginTop: "0.15rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {c.job_title}
                      </div>

                      <div style={{ fontSize: "0.75rem", opacity: 0.7, marginTop: "0.25rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {c.last_message}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Active Thread */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          {activeConversation ? (
            <>
              {/* Thread Header */}
              <div
                style={{
                  padding: "0.875rem 1.25rem",
                  borderBottom: "1px solid var(--color-border)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "var(--color-bg-secondary, rgba(0,0,0,0.02))",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>
                    {activeConversation.candidate_name}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                    Applied for: <strong>{activeConversation.job_title}</strong>
                  </div>
                </div>

                <Link
                  to={`/employer/applicants/${activeConversation.application_id}`}
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: "var(--color-primary-text)",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                  }}
                >
                  <span>View Application</span>
                  <ExternalLink size={12} />
                </Link>
              </div>

              {/* Message History */}
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "1.25rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.875rem",
                  maxHeight: "440px",
                }}
              >
                {loadingMessages ? (
                  <div style={{ textAlign: "center", padding: "2rem", color: "var(--color-text-muted)" }}>
                    <Loader2 size={20} className="animate-spin" style={{ margin: "0 auto" }} />
                  </div>
                ) : messages.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
                    No messages in this conversation yet. Send the first message below.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isCandidate = m.sender_id === activeConversation.candidate_id;
                    return (
                      <div
                        key={m.id}
                        style={{
                          alignSelf: isCandidate ? "flex-start" : "flex-end",
                          maxWidth: "70%",
                          padding: "0.75rem 1rem",
                          borderRadius: "12px",
                          background: isCandidate ? "var(--color-surface)" : "var(--color-primary, #ffe17c)",
                          color: isCandidate ? "var(--color-text-primary)" : "#111827",
                          border: "1px solid var(--color-border)",
                          fontSize: "0.875rem",
                        }}
                      >
                        <div style={{ fontSize: "0.6875rem", fontWeight: 700, opacity: 0.8, marginBottom: "0.25rem" }}>
                          {isCandidate ? activeConversation.candidate_name : "You (Employer)"} •{" "}
                          {new Date(m.created_at || (m as any).createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                        <div style={{ lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{m.content || m.body}</div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMutation.mutate();
                }}
                style={{
                  padding: "0.875rem 1.25rem",
                  borderTop: "1px solid var(--color-border)",
                  display: "flex",
                  gap: "0.75rem",
                }}
              >
                <input
                  type="text"
                  className="input"
                  value={inputBody}
                  onChange={(e) => setInputBody(e.target.value)}
                  placeholder={`Write a message to ${activeConversation.candidate_name}...`}
                  style={{ flex: 1, height: "42px" }}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={sendMutation.isPending || !inputBody.trim()}
                  style={{
                    padding: "0 1.25rem",
                    fontWeight: 700,
                    backgroundColor: "var(--color-primary, #ffe17c)",
                    color: "#111827",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  {sendMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "6rem 2rem", color: "var(--color-text-muted)" }}>
              <MessageSquare size={44} style={{ margin: "0 auto 1rem", opacity: 0.3 }} />
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "var(--color-text-primary)", margin: "0 0 0.25rem" }}>
                Select a Candidate
              </h3>
              <p style={{ fontSize: "0.875rem", margin: 0 }}>
                Choose a conversation from the left to view messages and respond.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
