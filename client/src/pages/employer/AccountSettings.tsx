import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import {
  User,
  KeyRound,
  Bell,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
} from "lucide-react";
import BackButton from "../../components/common/BackButton";
import { useToast } from "../../contexts/ToastContext";

export default function AccountSettings() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  // Profile fields
  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [phone, setPhone] = useState((user as any)?.phone || "");

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Notification preferences
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [messageAlerts, setMessageAlerts] = useState(true);

  // Profile update mutation
  const profileMutation = useMutation({
    mutationFn: async () => {
      const res = await api.put("/profile/me", {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim() || undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Profile details updated successfully");
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to update profile");
    },
  });

  // Password update mutation
  const passwordMutation = useMutation({
    mutationFn: async () => {
      if (newPassword.length < 8) {
        throw new Error("New password must be at least 8 characters");
      }
      if (newPassword !== confirmPassword) {
        throw new Error("New password and confirm password do not match");
      }
      const res = await api.post("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to change password");
    },
  });

  return (
    <div className="dashboard-content-wrap fade-in" style={{ padding: "1.75rem", maxWidth: "800px", margin: "0 auto" }}>
      {/* Header */}
      <div className="dashboard-header-block" style={{ marginBottom: "1.5rem" }}>
        <div>
          <BackButton />
          <h1 className="dashboard-title" style={{ fontSize: "1.625rem", fontWeight: 800, margin: "0.5rem 0 0.25rem" }}>
            Account Settings
          </h1>
          <p className="dashboard-subtitle" style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", margin: 0 }}>
            Manage your personal profile, security credentials, and alert notifications.
          </p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Section 1: Profile Information */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <User size={18} style={{ color: "var(--color-primary-text)" }} />
            <span>Administrator Identity</span>
          </h3>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMutation.mutate();
            }}
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  First Name *
                </label>
                <input
                  type="text"
                  className="input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  style={{ width: "100%", height: "38px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Last Name *
                </label>
                <input
                  type="text"
                  className="input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Email Address
                </label>
                <input
                  type="email"
                  className="input"
                  value={user?.email || ""}
                  disabled
                  style={{ width: "100%", height: "38px", opacity: 0.7, cursor: "not-allowed" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+855 12 345 678"
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.5rem" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={profileMutation.isPending}
                style={{ fontWeight: 700, fontSize: "0.8125rem", padding: "0.5rem 1.25rem" }}
              >
                {profileMutation.isPending ? "Saving..." : "Save Profile Details"}
              </button>
            </div>
          </form>
        </div>

        {/* Section 2: Security & Password */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <KeyRound size={18} style={{ color: "var(--color-primary-text)" }} />
            <span>Change Password</span>
          </h3>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              passwordMutation.mutate();
            }}
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                Current Password *
              </label>
              <input
                type="password"
                className="input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                style={{ width: "100%", height: "38px" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  New Password *
                </label>
                <input
                  type="password"
                  className="input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  required
                  style={{ width: "100%", height: "38px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  className="input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  style={{ width: "100%", height: "38px" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.5rem" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={passwordMutation.isPending}
                style={{ fontWeight: 700, fontSize: "0.8125rem", padding: "0.5rem 1.25rem" }}
              >
                {passwordMutation.isPending ? "Updating Password..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>

        {/* Section 3: Notification Alerts */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.75rem",
          }}
        >
          <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Bell size={18} style={{ color: "var(--color-primary-text)" }} />
            <span>Notification Preferences</span>
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer", fontSize: "0.875rem" }}>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => {
                  setEmailAlerts(e.target.checked);
                  toast.success("Notification preferences saved");
                }}
                style={{ width: "16px", height: "16px" }}
              />
              <div>
                <div style={{ fontWeight: 600 }}>New Applicant Email Alerts</div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                  Receive an email notification when a new candidate submits an application.
                </div>
              </div>
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer", fontSize: "0.875rem" }}>
              <input
                type="checkbox"
                checked={messageAlerts}
                onChange={(e) => {
                  setMessageAlerts(e.target.checked);
                  toast.success("Notification preferences saved");
                }}
                style={{ width: "16px", height: "16px" }}
              />
              <div>
                <div style={{ fontWeight: 600 }}>Candidate Message Notifications</div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                  Receive notifications whenever an applicant sends a direct message.
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Section 4: Sign Out */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "14px",
            padding: "1.5rem 1.75rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>Active Session</div>
            <div style={{ fontSize: "0.8125rem", color: "var(--color-text-secondary)" }}>
              Signed in as <strong>{user?.email}</strong>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="btn btn-secondary"
            style={{ color: "#dc2626", borderColor: "rgba(239, 68, 68, 0.3)", display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.8125rem" }}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
