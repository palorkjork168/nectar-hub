import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import api from "../services/api";
import type { GetSavedJobsResponse } from "../types/profile";
import { getApiError } from "../utils/apiError";

/** Saves a job to the member's list or removes it. Guests go to the login page first. */
export function useSaveJob(jobId: string) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // One shared request, however many job cards are on the page
  const { data: savedJobs } = useQuery({
    queryKey: ["savedJobs", user?.id],
    queryFn: async () => (await api.get<GetSavedJobsResponse>("/jobs/saved")).data.data.savedJobs,
    enabled: Boolean(user),
  });
  const isSaved = Boolean(user) && Boolean(savedJobs?.some((saved) => saved.job_id === jobId));
  const [isSaving, setIsSaving] = useState(false);

  async function toggleSave() {
    if (!user) {
      toast.info("Please sign in to save this job");
      navigate("/login?redirect=" + encodeURIComponent(`/jobs/${jobId}`));
      return;
    }
    setIsSaving(true);
    try {
      if (isSaved) {
        await api.delete(`/jobs/${jobId}/save`);
        toast.info("Job removed from saved list");
      } else {
        await api.post(`/jobs/${jobId}/save`);
        toast.success("Job saved successfully");
      }
    } catch (error) {
      toast.error(getApiError(error, "Could not update your saved jobs. Please try again."));
    } finally {
      void queryClient.invalidateQueries({ queryKey: ["job-saved", jobId] });
      await queryClient.invalidateQueries({ queryKey: ["savedJobs"] });
      setIsSaving(false);
    }
  }

  return { isSaved, isSaving, toggleSave };
}
