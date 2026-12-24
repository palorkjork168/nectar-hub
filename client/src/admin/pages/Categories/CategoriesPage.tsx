import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";
import AdminPageHeader from "../../components/AdminPageHeader";
import AdminDrawer from "../../components/AdminDrawer";
import { useToast } from "../../../contexts/ToastContext";
import {
  Layers,
  Plus,
  Edit,
  CheckCircle2,
  XCircle,
  Briefcase,
  Loader2,
  AlertTriangle,
} from "lucide-react";

interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  is_active: boolean;
  jobs_count?: number;
  createdAt?: string;
}

export default function CategoriesPage() {
  const toast = useToast();
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryRecord | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "", icon: "Briefcase" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: categories = [], isLoading, isError, refetch } = useQuery<CategoryRecord[]>({
    queryKey: ["superAdminCategories"],
    queryFn: async () => {
      const res = await api.get("/admin/categories");
      return res.data.data || [];
    },
  });

  const handleOpenCreate = () => {
    setFormData({ name: "", description: "", icon: "Briefcase" });
    setModalMode("create");
  };

  const handleOpenEdit = (cat: CategoryRecord) => {
    setSelectedCategory(cat);
    setFormData({
      name: cat.name,
      description: cat.description || "",
      icon: cat.icon || "Briefcase",
    });
    setModalMode("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    setIsSubmitting(true);
    try {
      if (modalMode === "create") {
        await api.post("/admin/categories", formData);
        toast.success(`Category "${formData.name}" created successfully.`);
      } else if (modalMode === "edit" && selectedCategory) {
        await api.put(`/admin/categories/${selectedCategory.id}`, formData);
        toast.success(`Category "${formData.name}" updated successfully.`);
      }
      setModalMode(null);
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save category.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (cat: CategoryRecord) => {
    try {
      await api.put(`/admin/categories/${cat.id}`, { is_active: !cat.is_active });
      toast.success(`Category "${cat.name}" is now ${!cat.is_active ? "active" : "inactive"}.`);
      refetch();
    } catch (err: any) {
      toast.error("Failed to update status.");
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        subtitle="Manage job categories."
        badge={`${categories.length}`}
        breadcrumbs={[
          { label: "Admin", to: "/admin/dashboard" },
          { label: "Categories" },
        ]}
        actions={
          <button
            type="button"
            onClick={handleOpenCreate}
            className="admin-btn admin-btn-primary"
          >
            <Plus size={15} />
            <span>Add Category</span>
          </button>
        }
      />

      {/* Grid of Categories */}
      {isLoading ? (
        <div style={{ textAlign: "center", padding: "4rem 0" }}>
          <Loader2 size={32} className="admin-spin" style={{ margin: "0 auto", color: "var(--nectar-brand)" }} />
          <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--admin-text-muted)" }}>
            Loading categories...
          </p>
        </div>
      ) : isError ? (
        <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
          <AlertTriangle size={32} style={{ color: "var(--nectar-danger)", margin: "0 auto 0.5rem auto" }} />
          <p style={{ color: "var(--admin-text-muted)", fontSize: "0.875rem" }}>Failed to load categories.</p>
          <button type="button" onClick={() => refetch()} className="admin-btn admin-btn-secondary admin-btn-sm">
            Retry
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--admin-text-muted)" }}>
          <Layers size={36} style={{ margin: "0 auto 0.75rem auto", opacity: 0.5 }} />
          <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9375rem" }}>No categories configured</p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(320px, 100%), 1fr))",
            gap: "1rem",
          }}
        >
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="admin-card"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: cat.is_active ? 1 : 0.65,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        backgroundColor: "var(--nectar-brand-soft)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--nectar-dark-amber)",
                        flexShrink: 0,
                      }}
                    >
                      <Briefcase size={16} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 700, color: "var(--admin-text-heading)" }}>
                        {cat.name}
                      </h4>
                      <span style={{ fontSize: "0.75rem", fontFamily: "var(--font-mono)", color: "var(--admin-text-muted)" }}>
                        /{cat.slug}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`admin-badge ${cat.is_active ? "admin-badge-success" : "admin-badge-neutral"}`}
                  >
                    {cat.is_active ? "Active" : "Disabled"}
                  </span>
                </div>

                <p
                  style={{
                    fontSize: "0.8125rem",
                    color: "var(--admin-text-muted)",
                    lineHeight: 1.45,
                    margin: "0.5rem 0 1rem 0",
                  }}
                >
                  {cat.description || "Official platform recruitment category."}
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "0.75rem",
                  borderTop: "1px solid var(--admin-border-subtle)",
                }}
              >
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--admin-text-body)" }}>
                  {cat.jobs_count || 0} associated vacancies
                </span>

                <div style={{ display: "flex", gap: "0.35rem" }}>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    title={cat.is_active ? "Disable category" : "Activate category"}
                  >
                    {cat.is_active ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(cat)}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                  >
                    <Edit size={13} />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Drawer */}
      <AdminDrawer
        isOpen={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={modalMode === "create" ? "Add Category" : "Edit Category"}
        subtitle={modalMode === "edit" ? selectedCategory?.name : undefined}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalMode(null)}
              className="admin-btn admin-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="admin-btn admin-btn-primary"
            >
              {isSubmitting && <Loader2 size={14} className="admin-spin" />}
              <span>{modalMode === "create" ? "Add" : "Save"}</span>
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.35rem" }}>
              Category Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Category name"
              className="admin-input"
              style={{ width: "100%" }}
              required
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.35rem" }}>
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Optional description..."
              rows={4}
              className="admin-input"
              style={{ width: "100%", resize: "vertical" }}
            />
          </div>
        </form>
      </AdminDrawer>
    </div>
  );
}

