import { useState, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";
import type { UserSkillItem, SkillLevel } from "../../types/profile";
import { Plus, Trash2, Award, X, Sparkles, Loader2, Check } from "lucide-react";
import { useToast } from "../../contexts/ToastContext";
import Modal from "../common/Modal";

interface SkillsSectionProps {
  skills: UserSkillItem[];
}

interface StagedSkill {
  id?: string;
  skill_name: string;
  level: SkillLevel;
}

const SKILL_LEVELS: { value: SkillLevel; label: string; color: string }[] = [
  { value: "BEGINNER", label: "Beginner", color: "#6f6861" },
  { value: "INTERMEDIATE", label: "Intermediate", color: "#b4481c" },
  { value: "ADVANCED", label: "Advanced", color: "#3a342f" },
  { value: "EXPERT", label: "Expert", color: "#059669" },
];

export const POPULAR_RECOMMENDED_SKILLS = [
  "React",
  "TypeScript",
  "Node.js",
  "Python",
  "Next.js",
  "PostgreSQL",
  "Docker",
  "AWS",
  "Tailwind CSS",
  "GraphQL",
  "MongoDB",
  "Git & GitHub",
  "Express.js",
  "Java",
  "Go (Golang)",
  "Kubernetes",
  "UI/UX Design",
  "Figma",
  "REST APIs",
  "CI/CD",
  "Linux",
  "Vue.js",
  "Flutter",
];

export default function SkillsSection({ skills = [] }: SkillsSectionProps) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Staging list for batch skills editing
  const [stagedSkills, setStagedSkills] = useState<StagedSkill[]>([]);
  const [inputSkillName, setInputSkillName] = useState("");
  const [inputSkillLevel, setInputSkillLevel] = useState<SkillLevel>("INTERMEDIATE");
  const [formError, setFormError] = useState("");

  // Open Manage Modal & populate staged skills
  const openManageModal = () => {
    setStagedSkills(
      skills.map((s) => ({
        id: s.id,
        skill_name: s.skill_name,
        level: s.level || "INTERMEDIATE",
      }))
    );
    setInputSkillName("");
    setInputSkillLevel("INTERMEDIATE");
    setFormError("");
    setManageModalOpen(true);
  };

  // Staged skills names set for quick uniqueness check
  const stagedNamesSet = useMemo(
    () => new Set(stagedSkills.map((s) => s.skill_name.trim().toLowerCase())),
    [stagedSkills]
  );

  // Unadded popular skills to show as quick-add chips
  const popularChips = useMemo(() => {
    return POPULAR_RECOMMENDED_SKILLS.filter(
      (s) => !stagedNamesSet.has(s.toLowerCase())
    ).slice(0, 10);
  }, [stagedNamesSet]);

  // Stage a new skill locally
  const handleStageSkill = (nameToAdd?: string) => {
    const rawName = nameToAdd || inputSkillName;
    const cleanName = rawName.trim();
    if (!cleanName) {
      setFormError("Skill name is required");
      return;
    }

    if (stagedNamesSet.has(cleanName.toLowerCase())) {
      setFormError(`"${cleanName}" is already in your list`);
      return;
    }

    setStagedSkills((prev) => [
      ...prev,
      {
        skill_name: cleanName,
        level: inputSkillLevel,
      },
    ]);

    setInputSkillName("");
    setFormError("");
  };

  // Remove a skill from staging
  const handleRemoveStagedSkill = (index: number) => {
    setStagedSkills((prev) => prev.filter((_, i) => i !== index));
  };

  // Change level of a staged skill
  const handleLevelChange = (index: number, newLevel: SkillLevel) => {
    setStagedSkills((prev) =>
      prev.map((s, i) => (i === index ? { ...s, level: newLevel } : s))
    );
  };

  // Batch Save Mutation
  const batchSaveMutation = useMutation({
    mutationFn: async (payload: { skills: StagedSkill[] }) => {
      const res = await api.put("/profile/skills/batch", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Skills saved successfully!");
      setManageModalOpen(false);
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.message || "Failed to save skills");
    },
  });

  // Single Delete Mutation from main card view
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/profile/skills/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Skill removed");
      setDeleteConfirmId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to delete skill");
    },
  });

  const getLevelBadge = (level?: SkillLevel) => {
    const config = SKILL_LEVELS.find((l) => l.value === level) || SKILL_LEVELS[1];
    return (
      <span
        style={{
          fontSize: "0.6875rem",
          fontWeight: 600,
          padding: "0.15rem 0.5rem",
          borderRadius: "9999px",
          backgroundColor: `${config.color}15`,
          color: config.color,
          border: `1px solid ${config.color}30`,
          letterSpacing: "0.02em",
        }}
      >
        {config.label}
      </span>
    );
  };

  return (
    <div className="card" style={{ marginBottom: "1.5rem" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.25rem",
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>
            Skills & Competencies
          </h2>
          <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.875rem", color: "var(--color-text-secondary)" }}>
            Your technical proficiencies and domain expertise
          </p>
        </div>
        <button
          type="button"
          onClick={openManageModal}
          className="btn btn-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.5rem 1rem" }}
        >
          <Plus size={16} />
          <span>Manage Skills</span>
        </button>
      </div>

      {/* Main Skills List */}
      {skills.length === 0 ? (
        <div
          style={{
            padding: "2.5rem 1.5rem",
            textAlign: "center",
            border: "1px dashed var(--color-border)",
            borderRadius: "14px",
            background: "var(--color-surface)",
          }}
        >
          <Award size={36} style={{ color: "var(--color-text-secondary)", margin: "0 auto 0.75rem" }} />
          <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.35rem" }}>No skills listed yet</h3>
          <p style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", maxWidth: "380px", margin: "0 auto 1.25rem" }}>
            Add your proficiencies and technologies to help employers match relevant roles.
          </p>
          <button type="button" onClick={openManageModal} className="btn btn-outline btn-sm">
            <Plus size={14} style={{ marginRight: "0.35rem" }} />
            Add Skills
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "0.75rem" }}>
          {skills.map((skill) => (
            <div
              key={skill.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.75rem 1rem",
                borderRadius: "12px",
                border: "1px solid var(--color-border)",
                backgroundColor: "var(--color-surface)",
                transition: "all 0.2s ease",
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.92rem", marginBottom: "0.25rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {skill.skill_name}
                </div>
                <div>{getLevelBadge(skill.level)}</div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirmId(skill.id)}
                className="btn-icon"
                style={{ color: "var(--color-text-secondary)", padding: "0.35rem", marginLeft: "0.5rem" }}
                title="Remove skill"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Single Delete Confirmation Modal */}
      {deleteConfirmId && (
        <Modal
          isOpen={true}
          onClose={() => setDeleteConfirmId(null)}
          title="Remove Skill"
        >
          <p style={{ margin: "0 0 1.5rem 0", color: "var(--color-text-secondary)" }}>
            Are you sure you want to remove this skill from your profile?
          </p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={() => setDeleteConfirmId(null)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => deleteMutation.mutate(deleteConfirmId)}
              disabled={deleteMutation.isPending}
              className="btn btn-danger"
            >
              {deleteMutation.isPending ? "Removing..." : "Remove"}
            </button>
          </div>
        </Modal>
      )}

      {/* Streamlined "Manage Skills" Modal with Multi-Skill Staging */}
      {manageModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setManageModalOpen(false)}
          title="Manage Skills"
        >
          {formError && (
            <div
              style={{
                padding: "0.75rem 1rem",
                backgroundColor: "var(--color-danger-soft, #fee2e2)",
                color: "var(--color-danger, #ef4444)",
                borderRadius: "8px",
                fontSize: "0.85rem",
                marginBottom: "1rem",
              }}
            >
              {formError}
            </div>
          )}

          {/* Quick Add Bar */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label className="form-label" style={{ fontWeight: 600, marginBottom: "0.4rem", display: "block" }}>
              Add a Skill
            </label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input
                type="text"
                value={inputSkillName}
                onChange={(e) => {
                  setInputSkillName(e.target.value);
                  if (formError) setFormError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleStageSkill();
                  }
                }}
                placeholder="Skill name"
                className="input-field"
                style={{ flex: "1 1 200px" }}
                autoFocus
              />
              <select
                value={inputSkillLevel}
                onChange={(e) => setInputSkillLevel(e.target.value as SkillLevel)}
                className="input-field"
                style={{ width: "140px" }}
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleStageSkill()}
                className="btn btn-primary"
                style={{ padding: "0.55rem 1rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
              >
                <Plus size={16} />
                <span>Add</span>
              </button>
            </div>

            {/* Popular quick-add chips */}
            {popularChips.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.6rem" }}>
                {popularChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleStageSkill(chip)}
                    style={{
                      padding: "0.25rem 0.6rem",
                      fontSize: "0.75rem",
                      borderRadius: "9999px",
                      background: "var(--color-surface-muted, #f5f2ef)",
                      color: "var(--color-text)",
                      border: "1px solid var(--color-border)",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.25rem",
                    }}
                  >
                    <Plus size={11} />
                    <span>{chip}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Staged Skills List */}
          <div style={{ marginBottom: "1.5rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.5rem",
                paddingBottom: "0.35rem",
                borderBottom: "1px solid var(--color-border)",
              }}
            >
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--color-text)" }}>
                Selected Skills ({stagedSkills.length})
              </span>
              {stagedSkills.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStagedSkills([])}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--color-danger, #ef4444)",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Clear All
                </button>
              )}
            </div>

            {stagedSkills.length === 0 ? (
              <div
                style={{
                  padding: "1.75rem 1rem",
                  textAlign: "center",
                  color: "var(--color-text-secondary)",
                  fontSize: "0.875rem",
                  background: "var(--color-surface-muted, #faf8f6)",
                  borderRadius: "10px",
                  border: "1px dashed var(--color-border)",
                }}
              >
                No skills added yet. Type a skill name above or click the popular suggestions.
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  maxHeight: "260px",
                  overflowY: "auto",
                  paddingRight: "0.25rem",
                }}
              >
                {stagedSkills.map((s, index) => (
                  <div
                    key={`${s.skill_name}-${index}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "8px",
                      border: "1px solid var(--color-border)",
                      backgroundColor: "var(--color-surface)",
                      gap: "0.5rem",
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--color-text)", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                      {s.skill_name}
                    </span>

                    <select
                      value={s.level}
                      onChange={(e) => handleLevelChange(index, e.target.value as SkillLevel)}
                      style={{
                        padding: "0.25rem 0.5rem",
                        fontSize: "0.75rem",
                        borderRadius: "6px",
                        border: "1px solid var(--color-border)",
                        backgroundColor: "var(--color-surface-muted, #faf8f6)",
                        color: "var(--color-text)",
                        cursor: "pointer",
                      }}
                    >
                      {SKILL_LEVELS.map((lvl) => (
                        <option key={lvl.value} value={lvl.value}>
                          {lvl.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleRemoveStagedSkill(index)}
                      className="btn-icon"
                      style={{ color: "var(--color-text-secondary)", padding: "0.25rem" }}
                      title="Remove"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Modal Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", borderTop: "1px solid var(--color-border)", paddingTop: "1rem" }}>
            <button
              type="button"
              onClick={() => setManageModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => batchSaveMutation.mutate({ skills: stagedSkills })}
              disabled={batchSaveMutation.isPending}
              className="btn btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            >
              {batchSaveMutation.isPending ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check size={16} />
                  <span>Save Skills ({stagedSkills.length})</span>
                </>
              )}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
