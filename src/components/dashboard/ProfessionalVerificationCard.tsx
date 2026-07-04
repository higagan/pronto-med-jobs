import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ShieldCheck, ShieldAlert, Clock, Upload, FileCheck2 } from "lucide-react";
import {
  VERIFICATION_META,
  type VerificationStatus,
  uploadVerificationDocument,
  submitVerification,
  validateVerificationDocument,
  withdrawVerificationSubmission,
} from "@/lib/verification";

interface Props {
  userId: string;
  status: VerificationStatus;
  licenseNumber?: string | null;
  notes?: string | null;
  onSubmitted?: () => void;
}

const TONE_BADGE: Record<string, "secondary" | "warning" | "success" | "destructive"> = {
  muted: "secondary",
  warning: "warning",
  success: "success",
  destructive: "destructive",
};

type Phase = "idle" | "uploading" | "saving" | "withdrawing";

export default function ProfessionalVerificationCard({
  userId,
  status,
  licenseNumber,
  notes,
  onSubmitted,
}: Props) {
  const { toast } = useToast();
  const meta = VERIFICATION_META[status];
  const fileRef = useRef<HTMLInputElement>(null);
  const [license, setLicense] = useState(licenseNumber || "");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const busy = phase !== "idle";

  const canSubmit = status === "unverified" || status === "rejected";
  const Icon =
    status === "verified" ? ShieldCheck : status === "pending" ? Clock : ShieldAlert;

  const handleFilePick = (picked: File | null) => {
    if (!picked) {
      setFile(null);
      setFileError(null);
      return;
    }
    const problem = validateVerificationDocument(picked);
    setFileError(problem);
    setFile(problem ? null : picked);
  };

  const handleSubmit = async () => {
    if (!license.trim()) {
      toast({ title: "License number required", variant: "destructive" });
      return;
    }
    if (!file) {
      toast({
        title: "Attach a credential document",
        description: fileError ?? "PDF or image, up to 10 MB.",
        variant: "destructive",
      });
      return;
    }
    try {
      setPhase("uploading");
      const path = await uploadVerificationDocument(userId, file);
      setPhase("saving");
      await submitVerification(userId, license.trim(), path);
      toast({ title: "Submitted for review", description: VERIFICATION_META.pending.description });
      onSubmitted?.();
    } catch (e) {
      toast({
        title: "Couldn't submit",
        description: e instanceof Error ? e.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPhase("idle");
    }
  };

  const handleWithdraw = async () => {
    try {
      setPhase("withdrawing");
      await withdrawVerificationSubmission(userId);
      toast({
        title: "Submission withdrawn",
        description: "Update your details and resubmit whenever you're ready.",
      });
      onSubmitted?.();
    } catch (e) {
      toast({
        title: "Couldn't withdraw",
        description: e instanceof Error ? e.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPhase("idle");
    }
  };

  return (
    <Card className={status === "verified" ? "border-success/30 bg-success/5" : undefined}>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Icon
            className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
              status === "verified"
                ? "text-success"
                : status === "pending"
                ? "text-warning"
                : "text-muted-foreground"
            }`}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-foreground">Credential verification</h3>
              <Badge variant={TONE_BADGE[meta.tone]}>{meta.label}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{meta.description}</p>
            {status === "rejected" && notes && (
              <p className="text-sm text-destructive mt-2">Reviewer note: {notes}</p>
            )}
          </div>
        </div>

        {status === "pending" && (
          <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 space-y-2">
            <div className="text-sm">
              <span className="text-muted-foreground">Submitted license: </span>
              <span className="font-medium text-foreground">{licenseNumber || "—"}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Spotted a mistake? Withdraw, fix it, and resubmit — no need to wait for review.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10"
              onClick={handleWithdraw}
              disabled={busy}
            >
              {phase === "withdrawing" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Withdraw & edit
            </Button>
          </div>
        )}

        {canSubmit && (
          <div className="space-y-3 pt-1">
            <div className="space-y-2">
              <Label htmlFor="ver-license" className="text-sm font-medium">
                Registration / License number
              </Label>
              <Input
                id="ver-license"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                placeholder="e.g. State Medical Council reg. no."
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Credential document</Label>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                className="w-full h-11 justify-start gap-2 font-normal"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
              >
                {file ? (
                  <>
                    <FileCheck2 className="h-4 w-4 text-success" />
                    <span className="truncate">{file.name}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    Upload license / degree (PDF or image, max 10 MB)
                  </>
                )}
              </Button>
              {fileError ? (
                <p className="text-xs text-destructive">{fileError}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Stored privately. Only our verification team can see it.
                </p>
              )}
            </div>
            <Button onClick={handleSubmit} disabled={busy} className="w-full h-11">
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {phase === "uploading"
                ? "Uploading document…"
                : phase === "saving"
                ? "Submitting…"
                : status === "rejected"
                ? "Resubmit for review"
                : "Submit for verification"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
