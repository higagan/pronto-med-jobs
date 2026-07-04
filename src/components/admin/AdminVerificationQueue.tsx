import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileText, Check, X, ShieldCheck, AlertTriangle, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import {
  listPendingVerifications,
  reviewVerification,
  signedDocumentUrl,
  type PendingVerification,
} from "@/lib/verification";

const MIN_REJECT_REASON = 10;

/** Email the professional about the decision — fire-and-forget. */
function notifyDecision(profileId: string) {
  supabase.functions
    .invoke("send-notification", {
      body: { type: "verification_decision", profileId },
    })
    .catch(console.error);
}

export default function AdminVerificationQueue() {
  const { toast } = useToast();
  const [rows, setRows] = useState<PendingVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingVerification | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [docFallbackUrl, setDocFallbackUrl] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRows(await listPendingVerifications());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load the queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openDoc = async (path: string | null) => {
    if (!path) {
      toast({ title: "No document attached", variant: "destructive" });
      return;
    }
    const url = await signedDocumentUrl(path);
    if (!url) {
      toast({ title: "Couldn't open document", description: "Try again.", variant: "destructive" });
      return;
    }
    // Popup blockers return null from window.open — fall back to a visible link.
    const win = window.open(url, "_blank", "noopener");
    if (!win) setDocFallbackUrl(url);
  };

  const approve = async (row: PendingVerification) => {
    setActingId(row.profile_id);
    try {
      await reviewVerification(row.profile_id, true);
      notifyDecision(row.profile_id);
      toast({ title: "Verified", description: row.full_name || "Professional verified." });
      setRows((prev) => prev.filter((r) => r.profile_id !== row.profile_id));
    } catch (e) {
      toast({
        title: "Couldn't verify",
        description: e instanceof Error ? e.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setActingId(null);
    }
  };

  const submitRejection = async () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (reason.length < MIN_REJECT_REASON) return;

    setActingId(rejectTarget.profile_id);
    try {
      await reviewVerification(rejectTarget.profile_id, false, reason);
      notifyDecision(rejectTarget.profile_id);
      toast({ title: "Rejected", description: rejectTarget.full_name || "" });
      setRows((prev) => prev.filter((r) => r.profile_id !== rejectTarget.profile_id));
      setRejectTarget(null);
      setRejectReason("");
    } catch (e) {
      toast({
        title: "Couldn't reject",
        description: e instanceof Error ? e.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setActingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (loadError) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="py-12 text-center">
          <AlertTriangle className="h-10 w-10 text-destructive/60 mx-auto mb-3" />
          <p className="font-medium text-foreground">Couldn't load the verification queue</p>
          <p className="text-sm text-muted-foreground mt-1 mb-5">{loadError}</p>
          <Button variant="outline" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (rows.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-16 text-center">
          <ShieldCheck className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="font-medium text-foreground">Queue is clear</p>
          <p className="text-sm text-muted-foreground mt-1">
            No professionals are waiting for verification.
          </p>
          <Button variant="ghost" size="sm" className="mt-4" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Refresh
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{rows.length} awaiting review</p>
        <Button variant="ghost" size="sm" onClick={() => void load()}>
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {rows.map((row) => (
        <Card key={row.profile_id}>
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground truncate">
                {row.full_name || "Unnamed professional"}
              </p>
              <p className="text-sm text-muted-foreground">
                {row.specialization || "—"}
                {row.experience_years != null && ` · ${row.experience_years} yrs`}
                {row.license_number && ` · Reg. ${row.license_number}`}
              </p>
              {row.verification_submitted_at && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Submitted {formatDistanceToNow(new Date(row.verification_submitted_at), { addSuffix: true })}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <Button variant="outline" size="sm" className="h-10" onClick={() => openDoc(row.verification_document_url)}>
                <FileText className="h-4 w-4 mr-1.5" />
                Document
              </Button>
              <Button
                size="sm"
                className="h-10"
                onClick={() => approve(row)}
                disabled={actingId === row.profile_id}
              >
                {actingId === row.profile_id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 mr-1.5" />
                )}
                Verify
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="h-10"
                onClick={() => {
                  setRejectReason("");
                  setRejectTarget(row);
                }}
                disabled={actingId === row.profile_id}
              >
                <X className="h-4 w-4 mr-1.5" />
                Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Rejection dialog — a compliance decision deserves better than window.prompt */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => { if (!open) setRejectTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject verification</DialogTitle>
            <DialogDescription>
              {rejectTarget?.full_name || "This professional"} will see this reason and can
              fix the issue and resubmit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-reason">Reason (required)</Label>
            <Textarea
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. License number doesn't match the uploaded document."
              rows={3}
              maxLength={500}
              autoFocus
            />
            {rejectReason.trim().length > 0 && rejectReason.trim().length < MIN_REJECT_REASON && (
              <p className="text-xs text-destructive">
                Give a specific reason ({MIN_REJECT_REASON}+ characters) so they know what to fix.
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void submitRejection()}
              disabled={rejectReason.trim().length < MIN_REJECT_REASON || actingId === rejectTarget?.profile_id}
            >
              {actingId === rejectTarget?.profile_id && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Reject with reason
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Popup-blocker fallback for the signed document URL */}
      <Dialog open={!!docFallbackUrl} onOpenChange={(open) => { if (!open) setDocFallbackUrl(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Open document</DialogTitle>
            <DialogDescription>
              Your browser blocked the popup. Use the link below (valid for 5 minutes).
            </DialogDescription>
          </DialogHeader>
          <Button asChild className="w-full">
            <a href={docFallbackUrl ?? "#"} target="_blank" rel="noopener noreferrer">
              <FileText className="h-4 w-4 mr-2" />
              Open credential document
            </a>
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
