"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useState, type ReactNode, type RefObject } from "react";

type RegisterPage = { title: string; description?: string };
export const REGISTER_PAGES: Record<string, RegisterPage> = {
  "/people/members": { title: "Member Directory & Register", description: "Active congregation members, households, pastoral engagement, and custom intake attributes." },
  "/people/families": { title: "Family & Household Register" },
  "/people/visitors": { title: "Visitor Directory & Register" },
  "/people/visitors/follow-up": { title: "Visitor Follow-up Register" },
  "/people/pastoral/engagement": { title: "Member Engagement Register" },
  "/people/pastoral/risk": { title: "Pastoral Care & Risk Register" },
  "/people/pastoral/life-events": { title: "Life Events Register" },
  "/admin/team": { title: "Team & Staff Register" },
  "/admin/locations": { title: "Locations & Branches Register" },
  "/admin/permissions": { title: "Roles & Permissions Register" },
  "/gatherings/attendance/records": { title: "Attendance Records Register" },
  "/gatherings/attendance/services": { title: "Service Register" },
  "/gatherings/events/list": { title: "Events Register" },
  "/gatherings/events/registrations": { title: "Event Registrations Register" },
  "/gatherings/events/tickets": { title: "Event Tickets Register" },
  "/gatherings/events/tiers": { title: "Event Ticket Tiers & Issued Tickets" },
  "/gatherings/groups": { title: "Departments Register" },
  "/gatherings/groups/cell": { title: "Cell Groups Register" },
  "/giving/donations": { title: "Giving Transactions & Donations" },
  "/giving/schedules": { title: "Recurring Giving Schedules" },
  "/giving/funds": { title: "Giving Funds Register" },
  "/operations/assets": { title: "Asset Register" },
  "/operations/assets/categories": { title: "Asset Categories Register" },
  "/operations/assets/loans": { title: "Asset Loans Worklist" },
  "/operations/assets/maintenance": { title: "Asset Maintenance Worklist" },
  "/library/forms": { title: "Forms Register" },
  "/library/forms/submissions": { title: "Form Submissions Register" },
  "/library/media": { title: "Media Library Register" },
  "/library/media/folders": { title: "Media Folders Register" },
  "/library/sermons/series": { title: "Sermon Series Register" },
  "/library/sermons/speakers": { title: "Sermon Speakers Register" },
  "/library/sermons": { title: "Sermons Register" },
  "/connect/appointments": { title: "Appointments Register" },
  "/connect/messages": { title: "Messages Register" },
  "/connect/templates": { title: "Message Templates Register" },
  "/connect/broadcasts": { title: "Broadcasts Register" },
};

type CountEntry = { count: number; priority: number };
type SurfaceContext = RegisterPage & {
  count: number;
  headerHost: HTMLDivElement | null;
  setHeaderHost: (node: HTMLDivElement | null) => void;
  registerCount: (id: string, entry: CountEntry) => () => void;
};
const Context = createContext<SurfaceContext | null>(null);
export const useRegisterSurface = () => useContext(Context);

/** One reference-design card around a page register; workspaces and detail pages keep their own surface. */
export function RegisterPageSurface({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const page = REGISTER_PAGES[pathname];
  return page ? <Surface key={pathname} page={page}>{children}</Surface> : children;
}
function Surface({ page, children }: { page: RegisterPage; children: ReactNode }) {
  const [counts, setCounts] = useState<Record<string, CountEntry>>({});
  const [headerHost, setHeaderHost] = useState<HTMLDivElement | null>(null);
  const registerCount = useCallback((id: string, entry: CountEntry) => {
    setCounts(previous => previous[id]?.count === entry.count && previous[id]?.priority === entry.priority ? previous : { ...previous, [id]: entry });
    return () => setCounts(previous => { if (!previous[id]) return previous; const next = { ...previous }; delete next[id]; return next; });
  }, []);
  const entries = Object.values(counts);
  const priority = Math.max(0, ...entries.map(entry => entry.priority));
  const count = entries.filter(entry => entry.priority === priority).reduce((total, entry) => total + entry.count, 0);
  const value = useMemo(() => ({ ...page, count, headerHost, setHeaderHost, registerCount }), [page, count, headerHost, registerCount]);
  return <Context.Provider value={value}><section data-register-page>{children}</section></Context.Provider>;
}
export function useRegisterCount(count: number, priority: number, root: RefObject<HTMLElement | null>) {
  const id = useId();
  const register = useRegisterSurface()?.registerCount;
  useEffect(() => {
    if (!register || !root.current?.closest("[data-register-page]")) return;
    return register(id, { count: Math.max(0, count), priority });
  }, [id, count, priority, register, root]);
}
