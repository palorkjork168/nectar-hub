import { useQuery } from "@tanstack/react-query";
import api from "../services/api";

export interface FilterOption {
  value: string;
  label: string;
  count: number;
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

export function useJobFilters() {
  return useQuery({
    queryKey: ["jobFilters"],
    queryFn: async () =>
      (await api.get<{ data: Record<"industries" | "companies" | "categories", FilterOption[]> }>("/jobs/filters")).data.data,
    staleTime: 60 * 1000,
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
