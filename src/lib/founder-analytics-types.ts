export type FunnelStep = {
  event: string;
  label: string;
  count: number;
  conversionPct: number;
  dropOffPct: number | null;
  changeVsPreviousPct: number | null;
};

export type FunnelPayload = {
  periodDays: number;
  steps: FunnelStep[];
  biggestLeak: { from: string; to: string; dropOffPct: number } | null;
};

export type DropoffStage = {
  stage: string;
  count: number;
  pct: number;
  trendPct: number | null;
};

export type DropoffPayload = {
  periodDays: number;
  stages: DropoffStage[];
  totalDropoffs: number;
};

export type AcquisitionRow = {
  source: string;
  visitors: number;
  job_views: number;
  apply_clicks: number;
  applications: number;
  conversion_pct: number;
};

export type AcquisitionPayload = {
  periodDays: number;
  sources: AcquisitionRow[];
};

export type UserJourney = {
  session_id: string;
  user_id: string | null;
  display_name: string;
  source: string;
  last_activity: string;
  journey_status: string;
  event_count: number;
};

export type JourneysPayload = {
  periodDays: number;
  journeys: UserJourney[];
};

export type TimelineEvent = {
  event: string;
  label: string;
  at: string;
  page: string | null;
  jobId: string | null;
  hospitalId: string | null;
  source: string | null;
  properties: Record<string, unknown>;
};

export type TimelinePayload = {
  sessionId: string;
  events: TimelineEvent[];
};

export type FounderAnalyticsSection =
  | "funnels"
  | "hospital"
  | "dropoffs"
  | "acquisition"
  | "journeys"
  | "timeline";
