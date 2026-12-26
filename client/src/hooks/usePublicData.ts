import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import type { GetJobsResponse, Job } from "../types/job";
import { getPublicJobLabels } from "../utils/publicJobLabels";
import { readCopy, retryWhileFailing, saveCopy } from "../utils/lastCopy";

export interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export interface CompanyOption extends FilterOption {
  industry: string | null;
  city: string | null;
  logo_url: string | null;
}

export interface MemberFeedback {
  id: string;
  name: string;
  headline: string;
  message: string;
}

const FIVE_MINUTES = 5 * 60 * 1000;

export function usePublicSettings() {
  const { data } = useQuery({
    queryKey: ["publicSettings"],
    queryFn: async () =>
      (await api.get<{ data: { support_email: string; registration_open: boolean } }>("/settings/public")).data.data,
    staleTime: FIVE_MINUTES,
  });
  return {
    supportEmail: data?.support_email ?? "support@nectarhub.asia",
    registrationOpen: data?.registration_open ?? true,
  };
}

type JobFilters = Record<"industries" | "categories", FilterOption[]> & { companies: CompanyOption[] };

/** The newest jobs. While the server can't be reached, the jobs from the last visit. */
export function useLatestJobs() {
  const { data, errorUpdateCount, refetch } = useQuery({
    queryKey: ["featured-jobs"],
    queryFn: async () => {
      const response = await api.get<GetJobsResponse>("/jobs", { params: { limit: 24, sort_by: "created_at", sort_order: "desc" } });
      return saveCopy("jobs", response.data.data.jobs.filter((job) => !getPublicJobLabels(job).isTestFixture));
    },
    refetchInterval: retryWhileFailing,
  });
  // Stays true during the automatic retries, so the page doesn't flicker
  const isFailing = !data && errorUpdateCount > 0;
  const copy = isFailing ? readCopy<Job[]>("jobs") : null;
  return { jobs: data ?? copy?.data ?? [], savedAt: copy?.data.length ? copy.savedAt : null, isFailing, isLoading: !data && !isFailing, refetch };
}

export function useJobFilters() {
  return useQuery({
    queryKey: ["jobFilters"],
    queryFn: async () =>
      saveCopy("filters", (await api.get<{ data: JobFilters }>("/jobs/filters")).data.data),
    staleTime: 60 * 1000,
    refetchInterval: retryWhileFailing,
  });
}

/** Companies with open jobs, from the last visit while the server can't be reached. */
export function useHiringCompanies(): CompanyOption[] {
  const { data, errorUpdateCount } = useJobFilters();
  return data?.companies ?? (errorUpdateCount > 0 ? readCopy<JobFilters>("filters")?.data.companies : undefined) ?? [];
}

/** What members said about Nectar Hub, approved by an admin. */
export function useFeedback() {
  return useQuery({
    queryKey: ["feedback"],
    queryFn: async () => (await api.get<{ data: { feedback: MemberFeedback[] } }>("/feedback")).data.data.feedback,
    staleTime: FIVE_MINUTES,
    refetchInterval: retryWhileFailing,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () =>
      (await api.get<{ data: { categories: { id: string; name: string }[] } }>("/categories")).data.data.categories,
    staleTime: FIVE_MINUTES,
  });
}
