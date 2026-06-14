export type Trend = "up" | "down" | "flat" | null;

export interface MetricWithTrend {
  value: number;
  previous: number;
  trend: Trend;
}

export interface FounderMetricsPayload {
  fetchedAt: string;
  growth: {
    jobViewsToday: MetricWithTrend;
    applyClicksToday: MetricWithTrend;
    applicationsSubmittedToday: MetricWithTrend;
    conversionRate: { value: number | null; label: string };
  };
  marketplace: {
    openJobs: number;
    activeHospitals: number;
    activeProfessionals: number;
    applicationsLast7d: number;
    jobsCreatedLast7d: number;
  };
  funnel: Array<{
    event: string;
    today: number;
    yesterday: number;
    trend: Trend;
  }>;
  operations: {
    pendingHospitalVerifications: number;
    pendingProfessionalVerifications: number;
    failedNotifications24h: number;
    expiredJobsPending: number;
    jobsExpiredLast24h: number;
  };
  systemHealth: {
    sentry: {
      unresolved24h: number | null;
      status: "ok" | "warning" | "unconfigured" | "error";
      message: string;
    };
    cron: {
      status: string;
      active: boolean | null;
      lastRun: string | null;
      failures24h: number | null;
    };
    edgeFunctionFailures24h: number;
    slowQueryCount: number | null;
  };
  quickLinks: {
    vercelAnalytics: string;
    vercelSpeedInsights: string;
    sentry: string;
    supabaseLogs: string;
    supabaseSql: string;
  };
}
