import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import { useToast } from "../../../contexts/ToastContext";
import {
  Settings,
  Shield,
  Save,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Clock,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

interface SettingItem {
  key: string;
  value: string;
  description?: string;
}

export default function SettingsPage() {
  const toast = useToast();
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const { data: settings = [], isLoading, isError, refetch } = useQuery<SettingItem[]>({
    queryKey: ["superAdminSettings"],
    queryFn: async () => {
      const res = await api.get("/admin/settings");
      return res.data.data || [];
    },
  });

  useEffect(() => {
    if (settings.length > 0) {
      const map: Record<string, string> = {};
      settings.forEach((s) => {
        map[s.key] = s.value;
      });
      setFormValues(map);
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = Object.entries(formValues).map(([key, value]) => ({
        key,
        value,
      }));
      await api.put("/admin/settings", { settings: payload });
      toast.success("Platform settings saved successfully.");
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save settings.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Settings"
        subtitle="Platform configuration."
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Settings" },
        ]}
      />

      {isLoading ? (
        <div style={{ textAlign: "center", padding: "4rem 0" }}>
          <Loader2 size={32} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
          <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
            Loading...
          </p>
        </div>
      ) : isError ? (
        <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
          <AlertTriangle size={32} style={{ color: "var(--nectar-danger)", margin: "0 auto 0.5rem auto" }} />
          <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load settings.</p>
          <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">
            Retry
          </button>
        </div>
      ) : (
        <form onSubmit={handleSave} style={{ maxWidth: "680px" }}>
          {/* Marketplace Governance Section */}
          <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
            <h3 style={{ margin: "0 0 1rem 0", fontSize: "1rem", fontWeight: 800 }}>
              Verification Policies
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Company Verification
                </label>
                <select
                  value={formValues.company_approval_required || "true"}
                  onChange={(e) => setFormValues({ ...formValues, company_approval_required: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                >
                  <option value="true">Strict (Manual Review)</option>
                  <option value="false">Automatic Approval</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Job Expiration (Days)
                </label>
                <input
                  type="number"
                  min={7}
                  max={365}
                  value={formValues.job_auto_expire_days || "60"}
                  onChange={(e) => setFormValues({ ...formValues, job_auto_expire_days: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Public Registration
                </label>
                <select
                  value={formValues.allow_public_registration || "true"}
                  onChange={(e) => setFormValues({ ...formValues, allow_public_registration: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                >
                  <option value="true">Open</option>
                  <option value="false">Closed (Invite Only)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Operational Support Section */}
          <div className="admin-card" style={{ marginBottom: "1.75rem" }}>
            <h3 style={{ margin: "0 0 1rem 0", fontSize: "1rem", fontWeight: 800 }}>
              Platform Info
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Platform Name
                </label>
                <input
                  type="text"
                  value={formValues.platform_name || "Nectar Hub"}
                  onChange={(e) => setFormValues({ ...formValues, platform_name: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "0.35rem" }}>
                  Support Email
                </label>
                <input
                  type="email"
                  value={formValues.support_email || "governance@nectar.local"}
                  onChange={(e) => setFormValues({ ...formValues, support_email: e.target.value })}
                  className="admin-input"
                  style={{ width: "100%" }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="submit"
              disabled={isSaving}
              className="admin-btn admin-btn-primary"
              style={{ padding: "0.6rem 1.5rem" }}
            >
              {isSaving ? <Loader2 size={16} className="admin-spin" /> : <Save size={16} />}
              <span>Save</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

