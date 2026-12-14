export interface UsageResource {
  key: string;
  label: string;
  group: string;
  kind: string;
  used: number;
  archived: number;
  limit: number;
  included: boolean;
  remaining: number | null;
  resetAt: string | null;
  status:
    | "not_included"
    | "unlimited"
    | "over_limit"
    | "reached"
    | "approaching"
    | "available";
  upgradePlan: string;
}
export interface ChurchUsage {
  plan: string;
  active: boolean;
  readOnly: boolean;
  periodStart: string;
  periodEnd: string;
  storageReserved: number;
  resources: UsageResource[];
  capabilities: { key: string; included: boolean }[];
}
