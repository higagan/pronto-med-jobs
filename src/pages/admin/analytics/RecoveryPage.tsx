import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { JourneysPayload } from "@/lib/founder-analytics-types";
import { formatRelativeTime, PeriodSelect, StatusBadge, useAnalyticsFetch } from "./AnalyticsShell";
import { Panel, TabPageHeader } from "./TabChrome";

const RECOVERY_ACTIONS: Record<string, string> = {
  "Dropped at Auth": "Check OTP delivery / simplify sign-in",
  "Dropped at Profile": "Nudge to complete profile — high intent",
  "Dropped at Application": "Follow up — opened apply dialog",
  "Dropped after Apply": "Retarget with job link via WhatsApp",
};

function isRecoverable(status: string) {
  return status.startsWith("Dropped");
}

export default function RecoveryPage() {
  const { data, loading, error, refresh } = useAnalyticsFetch<JourneysPayload>("journeys", 7, { limit: "100" });

  const queue = useMemo(() => {
    if (!data?.journeys) return [];
    const cutoff = Date.now() - 48 * 60 * 60 * 1000;
    return data.journeys
      .filter((j) => isRecoverable(j.journey_status) && new Date(j.last_activity).getTime() >= cutoff)
      .sort((a, b) => new Date(b.last_activity).getTime() - new Date(a.last_activity).getTime());
  }, [data]);

  return (
    <div className="space-y-6">
      <TabPageHeader title="Recovery Queue" question="Who should I contact today?">
        <Button variant="outline" size="icon" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
        </Button>
      </TabPageHeader>

      <p className="text-sm text-muted-foreground">
        Users who showed apply intent in the last 48 hours but didn&apos;t finish.{" "}
        <Link to="/admin/analytics/journeys" className="text-primary hover:underline">
          Inspect full journeys →
        </Link>
      </p>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <Panel title={`${queue.length} recoverable session${queue.length === 1 ? "" : "s"}`}>
          {queue.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No high-intent drop-offs in the last 48 hours.
            </p>
          ) : (
            <div className="overflow-x-auto -mx-4 px-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">User</th>
                    <th className="pb-3 pr-4 font-medium">Source</th>
                    <th className="pb-3 pr-4 font-medium">Dropped at</th>
                    <th className="pb-3 pr-4 font-medium">When</th>
                    <th className="pb-3 font-medium">Suggested action</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((j) => (
                    <tr key={j.session_id} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-medium">{j.display_name}</td>
                      <td className="py-3 pr-4 capitalize text-muted-foreground">{j.source}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={j.journey_status} />
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">{formatRelativeTime(j.last_activity)}</td>
                      <td className="py-3 text-muted-foreground">
                        {RECOVERY_ACTIONS[j.journey_status] ?? "Review session timeline"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
