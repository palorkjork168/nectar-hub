import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL;
const apiBaseUrl = configuredApiUrl || (import.meta.env.DEV ? "http://localhost:5001/api" : "/api");

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

// Always attach the latest token from localStorage to every outgoing request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Obtain a short-lived, single-use download ticket and securely open the candidate CV in a new tab.
 * Never leaks the user's primary session JWT into URLs, browser history, or logs.
 */
export const openSecureCV = async (applicationId: string, moderationReason?: string) => {
  const headers: Record<string, string> = {};
  if (moderationReason) {
    headers["x-moderation-reason"] = moderationReason;
  }
  const res = await api.post(`/applications/${applicationId}/cv-ticket`, {}, { headers });
  const ticket = res.data.data?.ticket || res.data.ticket;
  const url = `${apiBaseUrl}/applications/${applicationId}/cv?ticket=${encodeURIComponent(ticket)}`;
  window.open(url, "_blank", "noopener,noreferrer");
};

/**
 * Obtain a short-lived, single-use download ticket and securely open the candidate profile resume in a new tab.
 */
export const openSecureResume = async () => {
  const res = await api.post("/profile/resume-ticket");
  const ticket = res.data.data?.ticket || res.data.ticket;
  const url = `${apiBaseUrl}/profile/resume?ticket=${encodeURIComponent(ticket)}`;
  window.open(url, "_blank", "noopener,noreferrer");
};

export default api;
