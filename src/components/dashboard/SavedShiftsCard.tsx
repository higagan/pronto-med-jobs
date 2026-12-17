import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Heart, Calendar, Clock, X } from "lucide-react";
import { format } from "date-fns";
import { isPastShift } from "@/lib/shift-date";
import { fetchSavedJobs, unsaveJob, type SavedJobRow } from "@/lib/saved-jobs";

interface SavedShiftsCardProps {
  userId: string;
}

export default function SavedShiftsCard({ userId }: SavedShiftsCardProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [rows, setRows] = useState<SavedJobRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSavedJobs(userId)
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const remove = async (jobId: string) => {
    const prev = rows;
    setRows((r) => (r ?? []).filter((row) => row.job_id !== jobId));
    try {
      await unsaveJob(userId, jobId);
    } catch {
      setRows(prev);
      toast({ title: "Couldn't remove", description: "Try again.", variant: "destructive" });
    }
  };

  // Loading or nothing saved → stay out of the way entirely.
  if (!rows || rows.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Heart className="h-5 w-5 text-red-500 fill-red-500" />
          Saved shifts
        </CardTitle>
        <CardDescription>Shifts you bookmarked while browsing.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.map((row) => {
          const job = row.job_posts;
          if (!job) return null;
          const closed = job.status !== "open" || isPastShift(job.shift_date);
          return (
            <div
              key={row.job_id}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/jobs/${job.slug || job.id}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter") navigate(`/jobs/${job.slug || job.id}`);
              }}
              className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 hover:bg-muted/50 transition-colors cursor-pointer"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="font-medium text-foreground truncate">{job.title}</p>
                  {closed && (
                    <Badge variant="outline" className="text-muted-foreground flex-shrink-0">
                      No longer open
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground mt-0.5">
                  <span className="truncate">
                    {job.hospital_profiles?.hospital_name || "Hospital"}
                    {job.hospital_profiles?.city ? ` · ${job.hospital_profiles.city}` : ""}
                  </span>
                  <span className="flex items-center gap-1 flex-shrink-0">
                    <Calendar className="h-3.5 w-3.5" />
                    {format(new Date(job.shift_date), "EEE, MMM d")}
                  </span>
                  <span className="flex items-center gap-1 flex-shrink-0">
                    <Clock className="h-3.5 w-3.5" />
                    {job.shift_start_time.slice(0, 5)}–{job.shift_end_time.slice(0, 5)}
                  </span>
                </div>
              </div>
              {job.compensation != null && (
                <div className="text-sm font-semibold text-foreground whitespace-nowrap flex-shrink-0">
                  ₹{job.compensation}/hr
                </div>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 flex-shrink-0 text-muted-foreground hover:text-destructive"
                aria-label="Remove from saved"
                onClick={(e) => {
                  e.stopPropagation();
                  void remove(row.job_id);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
