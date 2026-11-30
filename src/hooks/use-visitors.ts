"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type FollowUpStatus =
  | "new"
  | "contacted"
  | "follow_up_scheduled"
  | "interested"
  | "converted"
  | "dropped_off";

export const FOLLOW_UP_STATUSES: { value: FollowUpStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "follow_up_scheduled", label: "Scheduled" },
  { value: "interested", label: "Interested" },
  { value: "converted", label: "Converted" },
  { value: "dropped_off", label: "Dropped off" },
];

/** Shape returned by GET /visitors/:id (VisitorResponseDto). */
export interface Visitor {
  id: string;
  churchId: string;
  branchId?: string;
  branchName?: string;
  firstName: string;
  lastName?: string;
  gender?: string;
  phone?: string;
  whatsappNumber?: string;
  email?: string;
  firstVisitDate: string;
  followUpStatus: FollowUpStatus;
  assignedToId?: string;
  assignedToName?: string;
  notes?: string;
  customFields?: Record<string, unknown>;
  convertedMemberId?: string;
  convertedAt?: string;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** Shape returned by GET /visitors (`{ data, meta }`). */
export interface VisitorListResponse {
  data: Visitor[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ListVisitorsParams {
  page?: number;
  limit?: number;
  search?: string;
  followUpStatus?: string;
  assignedToId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  archived?: boolean;
}

export interface CreateVisitorInput {
  branchId?: string;
  firstName: string;
  lastName?: string;
  gender?: string;
  phone?: string;
  whatsappNumber?: string;
  email?: string;
  firstVisitDate?: string;
  followUpStatus?: FollowUpStatus;
  assignedToId?: string;
  notes?: string;
  customFields?: Record<string, unknown>;
}

export type UpdateVisitorInput = Partial<CreateVisitorInput>;

export interface ConvertVisitorInput {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  branchId?: string;
}

/** Shape returned by GET /visitors/stats (VisitorSummaryResponseDto). */
export interface VisitorSummary {
  total: number;
  newThisMonth: number;
  inFollowUp: number;
  converted: number;
}

function buildListPath(params: ListVisitorsParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.followUpStatus) searchParams.set("followUpStatus", params.followUpStatus);
  if (params.assignedToId) searchParams.set("assignedToId", params.assignedToId);
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);
  if (params.archived) searchParams.set("archived", "true");
  const queryString = searchParams.toString();
  return `/visitors${queryString ? `?${queryString}` : ""}`;
}

function invalidateVisitorCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  visitorId?: string
) {
  queryClient.invalidateQueries({ queryKey: ["visitors-list"] });
  queryClient.invalidateQueries({ queryKey: ["visitors-stats"] });
  queryClient.invalidateQueries({ queryKey: ["visitor"] });
  if (visitorId) queryClient.removeQueries({ queryKey: ["visitor", visitorId] });
}

export function useVisitorsList(params: ListVisitorsParams = {}, options?: { enabled?: boolean }) {
  return useQuery({
    enabled: options?.enabled ?? true,
    queryKey: ["visitors-list", params],
    queryFn: ({ signal }) => api.get<VisitorListResponse>(buildListPath(params), { signal }),
  });
}

export function useSearchVisitors(searchTerm: string, limit = 20) {
  return useQuery({
    queryKey: ["visitors-search", searchTerm, limit],
    queryFn: ({ signal }) =>
      api.get<VisitorListResponse>(
        `/visitors?search=${encodeURIComponent(searchTerm)}&limit=${limit}`, { signal }
      ),
    enabled: searchTerm.trim().length >= 2,
  });
}

export function useVisitor(visitorId: string) {
  return useQuery({
    queryKey: ["visitor", visitorId],
    queryFn: ({ signal }) => api.get<Visitor>(`/visitors/${visitorId}`, { signal }),
    enabled: !!visitorId,
  });
}

export function useVisitorsStats() {
  return useQuery({
    queryKey: ["visitors-stats"],
    queryFn: ({ signal }) => api.get<VisitorSummary>("/visitors/stats", { signal }),
    staleTime: 60 * 1000,
  });
}

export function useCreateVisitor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateVisitorInput) => api.post<Visitor>("/visitors", input),
    onSuccess: () => invalidateVisitorCaches(queryClient),
  });
}

export function useUpdateVisitor(visitorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateVisitorInput) =>
      api.patch<Visitor>(`/visitors/${visitorId}`, input),
    onSuccess: () => invalidateVisitorCaches(queryClient, visitorId),
  });
}

export interface UpdateVisitorByIdArgs {
  visitorId: string;
  input: UpdateVisitorInput;
}

/** Mutates a single visitor whose ID is supplied per call (keeps PATCH URLs well-formed). */
export function useUpdateVisitorById() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ visitorId, input }: UpdateVisitorByIdArgs) =>
      api.patch<Visitor>(`/visitors/${visitorId}`, input),
    onSuccess: (_data, { visitorId }) => invalidateVisitorCaches(queryClient, visitorId),
  });
}

export function useDeleteVisitor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (visitorId: string) =>
      api.delete<{ success: boolean }>(`/visitors/${visitorId}`),
    onSuccess: (_data, visitorId) => invalidateVisitorCaches(queryClient, visitorId),
  });
}

export function useArchiveVisitor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (visitorId: string) =>
      api.post<Visitor>(`/visitors/${visitorId}/archive`, {}),
    onSuccess: () => invalidateVisitorCaches(queryClient),
  });
}

export function useRestoreArchiveVisitor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (visitorId: string) =>
      api.post<Visitor>(`/visitors/${visitorId}/restore`, {}),
    onSuccess: () => invalidateVisitorCaches(queryClient),
  });
}

export function useConvertVisitor(visitorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ConvertVisitorInput) =>
      api.post<{ visitor: Visitor; memberId: string }>(
        `/visitors/${visitorId}/convert`,
        input
      ),
    onSuccess: () => invalidateVisitorCaches(queryClient, visitorId),
  });
}
