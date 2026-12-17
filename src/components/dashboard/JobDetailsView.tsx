import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { saveJobApplyRedirect, consumePendingApply, shouldResumeApply, clearJobApplyContext } from "@/lib/auth-redirect";
import {
  canApply,
  describeMissingApplyFields,
  getMissingApplyFields,
  markApplyOnboardingReady,
} from "@/lib/apply-readiness";
import { track } from "@/lib/product-analytics";
import { useTaskAuthFlow } from "@/hooks/useTaskAuthFlow";
import { TaskAuthSheet } from "@/components/auth/TaskAuthSheet";
import { MinimalOnboardingSheet } from "@/components/auth/MinimalOnboardingSheet";
import { fetchOnboardingStatus } from "@/lib/onboarding-status";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  MapPin,
  Loader2,
  Navigation,
  ShieldCheck,
} from "lucide-react";
import ShareJobButton from "@/components/ShareJobButton";
import SaveJobButton from "@/components/SaveJobButton";
import { format } from "date-fns";
import { calculateDistance, formatDistance, extractLocality } from "@/lib/distance";
import { hospitalProfilePath } from "@/lib/hospital-types";
import { cn } from "@/lib/utils";
import { notifyNewApplication } from "@/lib/bookings";
import { isPastShift } from "@/lib/shift-date";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface JobDetailsViewProps {
  job: any;
  professionalId?: string;
  onUpdate: () => void;
  showLoginPrompt?: boolean;
  isHospitalAccount?: boolean;
  userLocation?: {
    latitude: number;
    longitude: number;
  } | null;
}

export default function JobDetailsView({
  job,
  professionalId,
  onUpdate,
  showLoginPrompt = false,
  isHospitalAccount = false,
  userLocation,
}: JobDetailsViewProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const referralSource = searchParams.get("via");
  const resumeApplyParam = searchParams.get("apply");
  const [loading, setLoading] = useState(false);

  // Analytics: fire job_viewed once per job change
  useEffect(() => {
    if (!job?.id) return;
    track("job_viewed", {
      jobSlug: job.slug || job.id,
      jobTitle: job.title,
      hospital: job.hospital_profiles?.hospital_name || "",
      city: job.hospital_profiles?.city || "",
      via: referralSource || "direct",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [hasApplied, setHasApplied] = useState(false);
  // null = still loading the profile check; [] = ready to apply
  const [missingFields, setMissingFields] = useState<string[] | null>(null);

  // Gate checks are pending only for logged-in professionals
  const checksPending = !showLoginPrompt && !isHospitalAccount && !!professionalId && missingFields === null;

  const openApplyDialog = useCallback(() => {
    track("application_dialog_opened", {
      jobSlug: job.slug || job.id,
      source: "task_auth_flow",
    });
    setShowApplyDialog(true);
  }, [job.id, job.slug]);

  const taskAuth = useTaskAuthFlow();

  const finishApplyTask = useCallback(() => {
    markApplyOnboardingReady();
    onUpdate();
    window.setTimeout(() => openApplyDialog(), 400);
  }, [onUpdate, openApplyDialog]);

  const clearResumeParam = () => {
    if (resumeApplyParam !== "resume") return;
    const next = new URLSearchParams(searchParams);
    next.delete("apply");
    setSearchParams(next, { replace: true });
  };

  const tryResumeApplyFlow = async (missing: string[], alreadyApplied: boolean) => {
    if (!professionalId || !job?.id || alreadyApplied) return;
    if (!shouldResumeApply(job.id, resumeApplyParam)) return;

    const consumed = consumePendingApply(job.id);
    if (resumeApplyParam === "resume" || consumed) {
      track("apply_resumed_after_auth", {
        jobSlug: job.slug || job.id,
        jobTitle: job.title,
        missingApplyFields: missing.length,
        via: referralSource || "direct",
      });
    }

    if (missing.length > 0) {
      saveJobApplyRedirect(job);
      taskAuth.startOnboardingOnly("apply", finishApplyTask, job);
      clearResumeParam();
      return;
    }

    track("application_dialog_opened", {
      jobSlug: job.slug || job.id,
      source: "auth_resume",
    });
    setShowApplyDialog(true);
    clearResumeParam();
  };

  // Check if user has already applied and profile completion
  useEffect(() => {
    const checkProfileAndApplication = async () => {
      if (professionalId && job.id) {
        const { data: appData } = await supabase
          .from("applications")
          .select("id")
          .eq("job_id", job.id)
          .eq("professional_id", professionalId)
          .maybeSingle();

        setHasApplied(!!appData);

        const { data: profData } = await supabase
          .from("professional_profiles")
          .select("*")
          .eq("id", professionalId)
          .single();

        if (profData) {
          const { data: userData } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", profData.user_id)
            .single();

          const missing = getMissingApplyFields(userData, profData);
          setMissingFields(missing);

          await tryResumeApplyFlow(missing, !!appData);
        }
      }
    };

    checkProfileAndApplication().catch((error) => {
      console.error("Error checking apply readiness:", error);
      // Fail closed on the gate but tell the user, instead of guessing.
      setMissingFields(null);
    });
  }, [professionalId, job.id, resumeApplyParam]);

  const handleApplyClick = async () => {
    if (isHospitalAccount) {
      navigate("/dashboard");
      return;
    }

    track("apply_clicked", {
      jobSlug: job.slug || job.id,
      jobTitle: job.title,
      loggedIn: !showLoginPrompt,
      profileComplete: canApply(missingFields),
      via: referralSource || "direct",
    });

    if (showLoginPrompt) {
      saveJobApplyRedirect(job);
      track("apply_requires_auth", {
        jobSlug: job.slug || job.id,
        jobTitle: job.title,
        via: referralSource || "direct",
      });

      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const status = await fetchOnboardingStatus(session.user.id);
        if (!status.isComplete) {
          taskAuth.startOnboardingOnly("apply", finishApplyTask, job);
          return;
        }
        onUpdate();
        openApplyDialog();
        return;
      }

      taskAuth.startApplyFlow(job, finishApplyTask);
    } else if (missingFields === null) {
      // Profile check still loading — button should be disabled; ignore stray clicks.
      return;
    } else if (missingFields.length > 0) {
      // Missing name/specialization — the onboarding sheet collects exactly these.
      taskAuth.startOnboardingOnly("apply", finishApplyTask, job);
    } else {
      track("application_dialog_opened", {
        jobSlug: job.slug || job.id,
      });
      openApplyDialog();
    }
  };

  const handleApply = async () => {
    if (!professionalId) {
      toast({
        title: isHospitalAccount ? "This is a hospital account" : "Still loading your profile",
        description: isHospitalAccount
          ? "Sign in with a professional account to apply for shifts."
          : "Give it a moment and submit again.",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);

    try {
      const { data: inserted, error } = await supabase
        .from("applications")
        .insert({
          job_id: job.id,
          professional_id: professionalId,
          cover_letter: coverLetter,
          ...(referralSource ? { referral_source: referralSource } : {}),
        })
        .select("id")
        .single();

      if (error) throw error;

      // application_submitted is recorded by DB trigger (trg_application_submitted_analytics)

      // Notify the hospital (fire-and-forget) — this is the promise the
      // post-shift success dialog makes ("You'll be notified when someone
      // applies"); the previous apply surface never actually sent it.
      if (inserted?.id) {
        notifyNewApplication(inserted.id);
      }

      clearJobApplyContext();

      setShowApplyDialog(false);
      setCoverLetter("");
      setHasApplied(true);
      setShowSuccessDialog(true);
      onUpdate();

      if (job.slug) {
        const target = `/jobs/${job.slug}${window.location.search}`;
        if (window.location.pathname !== `/jobs/${job.slug}`) {
          navigate(target, { replace: true });
        }
      }
    } catch (error: any) {
      const isDuplicate = error.message?.includes("duplicate") || error.code === "23505";
      const isStale = /no longer open|already passed|no longer exists/i.test(error.message || "");
      toast({
        title: isDuplicate ? "Already applied" : isStale ? "Shift unavailable" : "Error",
        description: isDuplicate
          ? "You've already applied to this shift."
          : error.message || "Failed to submit application",
        variant: "destructive",
      });
      if (isDuplicate) setHasApplied(true);
      if (isStale) {
        setShowApplyDialog(false);
        onUpdate(); // refresh the listing so the closed shift disappears
      }
    } finally {
      setLoading(false);
    }
  };

  // Calculate distance if user location is available
  const distance =
    userLocation &&
    job.hospital_profiles?.latitude &&
    job.hospital_profiles?.longitude
      ? calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          job.hospital_profiles.latitude,
          job.hospital_profiles.longitude
        )
      : null;

  // Determine location display text
  const getLocationDisplay = () => {
    if (distance !== null) {
      return formatDistance(distance);
    }
    if (job.hospital_profiles?.address) {
      return extractLocality(job.hospital_profiles.address);
    }
    return job.hospital_profiles?.city || "Location not set";
  };

  const acceptingApplications = job.status === "open" && !isPastShift(job.shift_date);

  const showSpecialization =
    job.required_specialization &&
    job.required_specialization.toLowerCase() !== job.department.toLowerCase();

  if (!job) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p>Select a job to view details</p>
      </div>
    );
  }

  return (
    <>
      <div className="h-full overflow-y-auto bg-background">
        <div className="max-w-3xl mx-auto px-6 md:px-10 py-8 md:py-10 lg:px-12 lg:py-12 space-y-8 lg:space-y-10 pb-28 lg:pb-10">
          {/* Header Section with Apply Button */}
          <div className="flex items-start justify-between gap-6 lg:gap-8 pb-6 lg:pb-8 border-b border-border">
            <div className="flex-1">
              {/* Job Title */}
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground leading-tight mb-3 lg:mb-4">
                {job.title}
              </h1>

              {/* Facility */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {job.hospital_profiles ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        hospitalProfilePath({
                          slug: job.hospital_profiles?.slug,
                          id: job.hospital_profiles?.id || job.hospital_id || job.id,
                        })
                      )
                    }
                    className="text-lg lg:text-xl font-semibold text-primary hover:text-primary/80 transition-colors text-left underline-offset-2 hover:underline"
                  >
                    {job.hospital_profiles.hospital_name || "Hospital"}
                  </button>
                ) : (
                  <span className="text-lg lg:text-xl font-semibold text-foreground">Hospital</span>
                )}
                {job.hospital_profiles?.is_verified && (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600">
                    <ShieldCheck className="h-4 w-4" />
                    Verified
                  </span>
                )}
              </div>

              {/* Location — one line: distance + address when we know it, else just the address */}
              <div className="flex items-start gap-2 text-sm lg:text-base">
                <MapPin className="h-4 w-4 lg:h-5 lg:w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                {distance !== null ? (
                  <span className="min-w-0">
                    <span className="text-primary font-semibold">{getLocationDisplay()}</span>
                    {job.hospital_profiles?.address && (
                      <span className="text-muted-foreground"> · {job.hospital_profiles.address}</span>
                    )}
                  </span>
                ) : (
                  <span className="text-muted-foreground min-w-0">
                    {job.hospital_profiles?.address || getLocationDisplay()}
                  </span>
                )}
              </div>
            </div>

            {/* Actions - Top Right */}
            <div className="flex-shrink-0 hidden lg:flex items-center gap-2 lg:gap-3">
              {!isHospitalAccount && <SaveJobButton jobId={job.id} jobSlug={job.slug} />}
              <ShareJobButton job={job} buttonSize="default" className="h-11 px-4 text-base" />
              {acceptingApplications && (
                !isHospitalAccount && hasApplied ? (
                  <Button
                    variant="outline"
                    onClick={() => navigate("/dashboard")}
                    className="font-semibold px-6 py-2.5 lg:px-8 lg:py-3 h-auto lg:h-12 min-w-[120px] lg:min-w-[140px] text-base"
                  >
                    Applied · View status
                  </Button>
                ) : (
                  <Button
                    onClick={handleApplyClick}
                    disabled={!isHospitalAccount && (loading || checksPending)}
                    variant={isHospitalAccount ? "outline" : "default"}
                    className="font-semibold px-6 py-2.5 lg:px-8 lg:py-3 h-auto lg:h-12 min-w-[120px] lg:min-w-[140px] text-base"
                  >
                    {!isHospitalAccount && loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Applying...
                      </>
                    ) : isHospitalAccount ? (
                      "Your dashboard"
                    ) : (
                      "Apply now"
                    )}
                  </Button>
                )
              )}
            </div>
          </div>

          {!acceptingApplications && (
            <p className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
              This shift is no longer taking applications.
            </p>
          )}

          {/* Compensation - Clean Display */}
          <div className="pb-6 lg:pb-8 border-b border-border">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
                ₹{job.compensation}
              </span>
              <span className="text-lg lg:text-xl text-muted-foreground">per hour</span>
            </div>
          </div>

          {/* Job Details - Clean List Format */}
          <div className="space-y-4 lg:space-y-5 pb-6 lg:pb-8 border-b border-border">
            <div className="flex items-start gap-4 lg:gap-6">
              <div className="w-24 lg:w-32 flex-shrink-0">
                <p className="text-sm lg:text-base text-muted-foreground">Shift Date</p>
              </div>
              <div className="flex-1">
                <p className="text-sm lg:text-base font-medium text-foreground">
                  {format(new Date(job.shift_date), "EEEE, MMMM d, yyyy")}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 lg:gap-6">
              <div className="w-24 lg:w-32 flex-shrink-0">
                <p className="text-sm lg:text-base text-muted-foreground">Shift Time</p>
              </div>
              <div className="flex-1">
                <p className="text-sm lg:text-base font-medium text-foreground">
                  {job.shift_start_time.slice(0, 5)} - {job.shift_end_time.slice(0, 5)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 lg:gap-6">
              <div className="w-24 lg:w-32 flex-shrink-0">
                <p className="text-sm lg:text-base text-muted-foreground">Department</p>
              </div>
              <div className="flex-1">
                <p className="text-sm lg:text-base font-medium text-foreground">{job.department}</p>
              </div>
            </div>

            {showSpecialization && (
              <div className="flex items-start gap-4 lg:gap-6">
                <div className="w-24 lg:w-32 flex-shrink-0">
                  <p className="text-sm lg:text-base text-muted-foreground">Specialization</p>
                </div>
                <div className="flex-1">
                  <p className="text-sm lg:text-base font-medium text-foreground">
                    {job.required_specialization}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Job Description */}
          {job.description &&
            job.description.length > 15 &&
            !job.description.match(/^[a-z\s]{1,10}$/i) && (
              <div className="space-y-3 pt-4">
                <h2 className="text-lg lg:text-xl font-semibold text-foreground mb-3">
                  Job Description
                </h2>
                <div className="prose prose-sm lg:prose-base max-w-none">
                  <p className="text-foreground whitespace-pre-wrap leading-relaxed text-sm lg:text-base">
                    {job.description}
                  </p>
                </div>
              </div>
            )}

          {/* Navigate CTA */}
          {job.hospital_profiles?.latitude && job.hospital_profiles?.longitude && (
            <div className="pb-4">
              <Button
                variant="outline"
                className="w-full gap-2"
                onClick={() => {
                  const url = `https://maps.google.com/?q=${job.hospital_profiles.latitude},${job.hospital_profiles.longitude}`;
                  track("maps_opened", {
                    jobSlug: job.slug || job.id,
                    hospital: job.hospital_profiles?.hospital_name || "",
                  });
                  window.open(url, "_blank");
                }}
              >
                <Navigation className="h-4 w-4" />
                Navigate to {job.hospital_profiles.hospital_name || "hospital"}
              </Button>
            </div>
          )}

          {/* What happens next (trust + clarity) */}
          {acceptingApplications && (
            <div className="pt-6 lg:pt-8 border-t border-border space-y-3 lg:space-y-4">
              <h2 className="text-base lg:text-lg font-semibold text-foreground">What happens next</h2>
              <ul className="text-sm lg:text-base text-muted-foreground space-y-1.5 lg:space-y-2">
                <li>1) You submit your application (optional note).</li>
                <li>2) The facility reviews it and sends you an offer if selected.</li>
                <li>3) You confirm, the shift is yours, and you get their contact details.</li>
              </ul>
              <p className="text-xs text-muted-foreground">
                We never share sensitive details publicly. Applications are submitted through our secure platform.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Sticky mobile apply bar (thumb-friendly) */}
      {acceptingApplications && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="max-w-3xl mx-auto px-4 py-3">
            {isHospitalAccount ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">
                    Hospital account
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Post and manage shifts from your dashboard.
                  </div>
                </div>
                <Button onClick={() => navigate("/dashboard")} className="h-11 px-5 font-semibold">
                  Dashboard
                </Button>
              </div>
            ) : !showLoginPrompt && missingFields !== null && missingFields.length > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">
                    Complete your profile to apply
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Add {describeMissingApplyFields(missingFields)}.
                  </div>
                </div>
                <Button variant="outline" onClick={() => navigate("/profile")} className="h-11">
                  Complete
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">
                    ₹{job.compensation}/hour
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {format(new Date(job.shift_date), "EEE, MMM d")} • {job.shift_start_time.slice(0, 5)} – {job.shift_end_time.slice(0, 5)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SaveJobButton jobId={job.id} jobSlug={job.slug} variant="icon" className="h-12 w-11" />
                  <ShareJobButton job={job} buttonSize="icon" iconOnly className="[&>button]:h-12 [&>button]:w-11" />
                  {hasApplied ? (
                    <Button
                      variant="outline"
                      onClick={() => navigate("/dashboard")}
                      className="h-12 px-5 font-semibold"
                    >
                      Applied · Status
                    </Button>
                  ) : (
                    <Button
                      onClick={handleApplyClick}
                      disabled={loading || checksPending}
                      className={cn("h-12 px-6 font-semibold", showLoginPrompt ? "" : "")}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Applying...
                        </>
                      ) : (
                        "Apply"
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Apply Dialog */}
      <Dialog open={showApplyDialog} onOpenChange={setShowApplyDialog}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Apply for {job.title}</DialogTitle>
            <DialogDescription>
              Quick apply — add an optional cover note for context.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm font-semibold text-foreground truncate">
                    {job.hospital_profiles?.hospital_name || "Hospital"}
                  </span>
                  {job.hospital_profiles?.is_verified && (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 flex-shrink-0">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span>{format(new Date(job.shift_date), "EEE, MMM d")}</span>
                  <span>•</span>
                  <span>{job.shift_start_time.slice(0, 5)} – {job.shift_end_time.slice(0, 5)}</span>
                </div>
              </div>
              <Badge variant="info" className="flex-shrink-0">
                ₹{job.compensation}/hour
              </Badge>
            </div>
          </div>
          <div className="space-y-5">
            <div className="space-y-2.5">
              <Label htmlFor="cover-letter">Cover Letter (Optional)</Label>
              <Textarea
                id="cover-letter"
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Optional: availability, relevant unit experience, certifications…"
                rows={5}
                maxLength={500}
              />
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  Keep it short. Facilities respond faster to clear availability and relevant experience.
                </p>
                <span className={`text-xs flex-shrink-0 ${coverLetter.length >= 450 ? "text-warning font-medium" : "text-muted-foreground/60"}`}>
                  {coverLetter.length}/500
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  track("application_dialog_cancelled", { jobSlug: job.slug || job.id });
                  setShowApplyDialog(false);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleApply} disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Application
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Post-apply success — clear next steps instead of a dead end */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto h-12 w-12 rounded-full bg-success/10 flex items-center justify-center mb-2">
              <ShieldCheck className="h-6 w-6 text-success" />
            </div>
            <DialogTitle className="text-center">Application submitted</DialogTitle>
            <DialogDescription className="text-center">
              {job.hospital_profiles?.hospital_name || "The facility"} will review it. If
              they pick you, confirm the offer from your dashboard to book the shift.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm">
            <div className="font-medium text-foreground truncate">{job.title}</div>
            <div className="text-muted-foreground mt-0.5">
              {format(new Date(job.shift_date), "EEE, MMM d")} • {job.shift_start_time.slice(0, 5)} – {job.shift_end_time.slice(0, 5)} • ₹{job.compensation}/hr
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <Button
              className="flex-1"
              onClick={() => {
                setShowSuccessDialog(false);
                navigate("/dashboard");
              }}
            >
              Track application
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowSuccessDialog(false)}
            >
              Browse more shifts
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <TaskAuthSheet
        open={taskAuth.authOpen}
        onOpenChange={taskAuth.handleSheetOpenChange}
        intent={taskAuth.intent}
        job={taskAuth.activeJob}
        onGoogleAuth={taskAuth.handleGoogleAuth}
        onSendOtp={taskAuth.handleSendOtp}
        onVerifyOtp={taskAuth.handleVerifyOtp}
        onEmailContinue={taskAuth.handleEmailContinue}
      />

      <MinimalOnboardingSheet
        open={taskAuth.onboardingOpen}
        onOpenChange={taskAuth.handleSheetOpenChange}
        intent={taskAuth.intent}
        onComplete={taskAuth.handleOnboardingComplete}
      />
    </>
  );
}

