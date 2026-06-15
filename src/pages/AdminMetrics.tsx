import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  Shield,
} from "lucide-react";
import MetricCard from "@/components/admin/MetricCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAdminGate } from "@/hooks/useAdminGate";
import { getFounderGateToken } from "@/lib/founder-gate";
import type { FounderMetricsPayload } from "@/lib/founder-metrics-types";
import { cn } from "@/lib/utils";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
        {title}
      </h2>
      {children}
    </section>
  );
}

function StatusBadge({
  status,
  label,
}: {
  status: "ok" | "warning" | "error" | "unconfigured" | string;
  label: string;
}) {
  const variant =
    status === "ok" || status === "healthy"
      ? "secondary"
      : status === "warning" || status === "error"
        ? "destructive"
        : "outline";
  return (
    <Badge variant={variant} className="font-normal">
      {label}
    </Badge>
  );
}

function formatEventName(name: string) {
  return name.replace(/_/g, " ");
}

export default function AdminMetrics() {
  const { loading: authLoading, isAuthed, logout } = useAdminGate();
  const [metrics, setMetrics] = useState<FounderMetricsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getFounderGateToken();
      if (!token) {
        setError("Not authenticated");
        return;
      }
      const res = await fetch("/api/founder-metrics", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      setMetrics(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load metrics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthed) fetchMetrics();
  }, [isAuthed, fetchMetrics]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthed) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                <BarChart3 className="h-6 w-6 text-primary" />
                Founder Metrics
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Marketplace health at a glance · IST day boundaries
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMetrics}
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={logout} className="gap-2">
              <LogOut className="h-4 w-4" />
              Lock
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 sm:py-8 space-y-8 max-w-6xl">
        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
            <p className="mt-2 text-xs text-muted-foreground">
              Server needs <code>SUPABASE_SERVICE_ROLE_KEY</code> and{" "}
              <code>SUPABASE_URL</code> in Vercel → Production (exact names). Redeploy after saving.
              Also ensure migration{" "}
              <code>20260616120000_add_founder_metrics.sql</code> is applied in Supabase.
            </p>
          </div>
        )}

        {loading && !metrics ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : metrics ? (
          <>
            <p className="text-xs text-muted-foreground">
              Updated {formatDistanceToNow(new Date(metrics.fetchedAt), { addSuffix: true })}
            </p>

            <Section title="Growth (today)">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <MetricCard
                  label="Job Views"
                  value={metrics.growth.jobViewsToday.value}
                  trend={metrics.growth.jobViewsToday.trend}
                  previous={metrics.growth.jobViewsToday.previous}
                />
                <MetricCard
                  label="Apply Clicks"
                  value={metrics.growth.applyClicksToday.value}
                  trend={metrics.growth.applyClicksToday.trend}
                  previous={metrics.growth.applyClicksToday.previous}
                />
                <MetricCard
                  label="Applications"
                  value={metrics.growth.applicationsSubmittedToday.value}
                  trend={metrics.growth.applicationsSubmittedToday.trend}
                  previous={metrics.growth.applicationsSubmittedToday.previous}
                />
                <MetricCard
                  label="Conversion Rate"
                  value={metrics.growth.conversionRate.label}
                  sublabel="applications ÷ job views"
                  highlight={
                    metrics.growth.conversionRate.value !== null &&
                    metrics.growth.conversionRate.value >= 5
                      ? "success"
                      : "default"
                  }
                />
              </div>
            </Section>

            <Section title="Marketplace">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <MetricCard label="Open Jobs" value={metrics.marketplace.openJobs} />
                <MetricCard
                  label="Active Hospitals"
                  value={metrics.marketplace.activeHospitals}
                  sublabel="posted in last 7d"
                />
                <MetricCard
                  label="Active Professionals"
                  value={metrics.marketplace.activeProfessionals}
                  sublabel="applied in last 7d"
                />
                <MetricCard
                  label="Applications (7d)"
                  value={metrics.marketplace.applicationsLast7d}
                />
                <MetricCard
                  label="Jobs Created (7d)"
                  value={metrics.marketplace.jobsCreatedLast7d}
                />
              </div>
            </Section>

            <Section title="Funnel (today vs yesterday)">
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                {metrics.funnel.map((step, i) => (
                  <div
                    key={step.event}
                    className={cn(
                      "flex items-center justify-between px-4 py-3 sm:px-5 sm:py-4",
                      i > 0 && "border-t border-border"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground capitalize">
                        {formatEventName(step.event)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        yesterday: {step.yesterday}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-xl font-bold tabular-nums">{step.today}</span>
                      {step.trend === "up" && (
                        <Badge variant="secondary" className="text-xs">↑</Badge>
                      )}
                      {step.trend === "down" && (
                        <Badge variant="destructive" className="text-xs">↓</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Operations">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <MetricCard
                  label="Pending Hospital Verifications"
                  value={metrics.operations.pendingHospitalVerifications}
                  highlight={
                    metrics.operations.pendingHospitalVerifications > 0 ? "warning" : "default"
                  }
                />
                <MetricCard
                  label="Pending Pro Verifications"
                  value={metrics.operations.pendingProfessionalVerifications}
                  highlight={
                    metrics.operations.pendingProfessionalVerifications > 0 ? "warning" : "default"
                  }
                />
                <MetricCard
                  label="Failed Notifications"
                  value={metrics.operations.failedNotifications24h}
                  sublabel="last 24h"
                  highlight={
                    metrics.operations.failedNotifications24h > 0 ? "warning" : "default"
                  }
                />
                <MetricCard
                  label="Expired Jobs (stuck open)"
                  value={metrics.operations.expiredJobsPending}
                  highlight={metrics.operations.expiredJobsPending > 0 ? "warning" : "default"}
                />
                <MetricCard
                  label="Jobs Closed (24h)"
                  value={metrics.operations.jobsExpiredLast24h}
                  sublabel="by cron"
                />
              </div>
            </Section>

            <Section title="System Health">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    <Shield className="h-3.5 w-3.5" />
                    Sentry
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums">
                    {metrics.systemHealth.sentry.unresolved24h ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {metrics.systemHealth.sentry.message}
                  </p>
                  <div className="mt-2">
                    <StatusBadge
                      status={metrics.systemHealth.sentry.status}
                      label={metrics.systemHealth.sentry.status}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    <Activity className="h-3.5 w-3.5" />
                    Cron (expire jobs)
                  </div>
                  <p className="mt-2 text-lg font-bold capitalize">
                    {metrics.systemHealth.cron.status}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {metrics.systemHealth.cron.lastRun
                      ? `Last run ${formatDistanceToNow(new Date(metrics.systemHealth.cron.lastRun), { addSuffix: true })}`
                      : "No runs recorded"}
                  </p>
                  {metrics.systemHealth.cron.failures24h != null &&
                    metrics.systemHealth.cron.failures24h > 0 && (
                      <p className="text-xs text-destructive mt-1">
                        {metrics.systemHealth.cron.failures24h} failure(s) in 24h
                      </p>
                    )}
                </div>

                <MetricCard
                  label="Edge Function Failures"
                  value={metrics.systemHealth.edgeFunctionFailures24h}
                  sublabel="notification emails · 24h"
                  highlight={
                    metrics.systemHealth.edgeFunctionFailures24h > 0 ? "warning" : "default"
                  }
                />

                <MetricCard
                  label="Slow Queries"
                  value={metrics.systemHealth.slowQueryCount ?? "—"}
                  sublabel="mean &gt; 1000ms"
                />
              </div>
            </Section>

            <Section title="Quick Links">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {[
                  { label: "Vercel Analytics", href: metrics.quickLinks.vercelAnalytics },
                  { label: "Vercel Speed Insights", href: metrics.quickLinks.vercelSpeedInsights },
                  { label: "Sentry", href: metrics.quickLinks.sentry },
                  { label: "Supabase Logs", href: metrics.quickLinks.supabaseLogs },
                  { label: "Supabase SQL Editor", href: metrics.quickLinks.supabaseSql },
                  { label: "Admin Panel", href: "/admin", internal: true },
                ].map((link) =>
                  link.internal ? (
                    <Link
                      key={link.label}
                      to={link.href}
                      className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium hover:bg-muted/50 transition-colors"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium hover:bg-muted/50 transition-colors"
                    >
                      {link.label}
                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    </a>
                  )
                )}
              </div>
            </Section>
          </>
        ) : null}
      </main>
    </div>
  );
}
