import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import type { Company, GetMyCompaniesResponse } from "../types/job";

interface EmployerCompanyContextType {
  company: Company | null;
  isLoading: boolean;
  isApproved: boolean;
  refetchCompany: () => void;
}

const EmployerCompanyContext = createContext<EmployerCompanyContextType | undefined>(undefined);

export function EmployerCompanyProvider({ children }: { children: ReactNode }) {
  const { data: companies, isLoading, refetch } = useQuery<Company[]>({
    queryKey: ["currentEmployerCompany"],
    queryFn: async () => {
      const res = await api.get<GetMyCompaniesResponse>("/companies/my");
      return res.data?.data?.companies || [];
    },
    staleTime: 60 * 1000,
  });

  const company = companies && companies.length > 0 ? companies[0] : null;
  const isApproved = company?.status === "ACTIVE";

  return (
    <EmployerCompanyContext.Provider
      value={{
        company,
        isLoading,
        isApproved,
        refetchCompany: () => refetch(),
      }}
    >
      {children}
    </EmployerCompanyContext.Provider>
  );
}

export function useEmployerCompany() {
  const context = useContext(EmployerCompanyContext);
  if (!context) {
    throw new Error("useEmployerCompany must be used within an EmployerCompanyProvider");
  }
  return context;
}
