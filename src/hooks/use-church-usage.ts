"use client";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useBillingStatus } from "./use-billing";
import type { ChurchUsage } from "@/types/usage";
export function useChurchUsage() {
  const billing = useBillingStatus();
  const client = useQueryClient();
  useEffect(() => {
    if (!billing.allowed) return;
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ["church-usage"] });
    };
    window.addEventListener("belivrhq:usage-changed", refresh);
    return () => window.removeEventListener("belivrhq:usage-changed", refresh);
  }, [billing.allowed, client]);
  const query = useQuery({
    queryKey: ["church-usage", billing.churchId],
    queryFn: ({ signal }) => api.get<ChurchUsage>("/billing/usage", { signal }),
    enabled: billing.allowed,
    staleTime: 10000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  return {
    ...query,
    allowed: billing.allowed,
    accessReady: billing.accessReady,
  };
}
