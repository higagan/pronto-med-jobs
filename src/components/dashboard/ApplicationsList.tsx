import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/product-analytics";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { canBeReconsidered, getBookingState, transitionApplication } from "@/lib/bookings";
import { User, Mail, Clock, FileText, Loader2, CheckCircle, XCircle, ShieldCheck } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ApplicationsListProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: string;
  jobTitle: string;
  /** Shift is open and still ahead, so an applicant can be accepted */
  canOffer: boolean;
  isPast: boolean;
  onUpdate: () => void;
}

interface Application {
  id: string;
  status: string;
  status_reason: string | null;
  confirmed_at: string | null;
  cover_letter: string;
  created_at: string;
  professional_profiles: {
    id: string;
    specialization: string;
    experience_years: number;
    qualifications: string;
    bio: string;
    user_id: string;
    verification_status?: string | null;
  };
  profiles: {
    full_name: string;
    email: string;
    phone: string;
  };
}

export default function ApplicationsList({
  open,
  onOpenChange,
  jobId,
  jobTitle,
  canOffer,
  isPast,
  onUpdate,
}: ApplicationsListProps) {
  const { toast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Application | null>(null);

  useEffect(() => {
    if (open && jobId) {
      fetchApplications();
    }
  }, [open, jobId]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("applications")
        .select(`
          *,
          professional_profiles (
            id,
            specialization,
            experience_years,
            qualifications,
            bio,
            user_id,
            verification_status
          )
        `)
        .eq("job_id", jobId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch profiles separately for each application
      const applicationsWithProfiles = await Promise.all(
        (data || []).map(async (app) => {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("full_name, email, phone")
            .eq("id", app.professional_profiles.user_id)
            .single();

          return {
            ...app,
            profiles: profileData || { full_name: "Unknown", email: "", phone: "" },
          };
        })
      );

      setApplications(applicationsWithProfiles);
    } catch (error) {
      // Application fetch error occurred
      toast({
        title: "Error",
        description: "Failed to load applications",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (application: Application, action: "accept" | "reject") => {
    const state = getBookingState(application);
    setActionLoading(application.id);
    try {
      await transitionApplication(application.id, action);

      track(action === "accept" ? "professional_accepted" : "professional_rejected", {
        jobTitle,
        applicationId: application.id,
      });

      toast(
        action === "accept"
          ? {
              title: "Offer sent",
              description: `${application.profiles.full_name} needs to confirm before the shift is filled.`,
            }
          : state === "booked"
            ? { title: "Booking cancelled", description: "The shift is open for applications again." }
            : state === "offered"
              ? { title: "Offer withdrawn", description: "You can now accept someone else." }
              : { title: "Application rejected" },
      );
    } catch (error) {
      toast({
        title: "Couldn't update application",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
      setCancelTarget(null);
      fetchApplications();
      onUpdate();
    }
  };

  const getStatusBadge = (application: Application) => {
    switch (getBookingState(application)) {
      case "booked":
        return <Badge className="bg-success text-success-foreground">Booked</Badge>;
      case "offered":
        return <Badge variant="warning">Awaiting their reply</Badge>;
      case "rejected":
        if (canBeReconsidered(application)) {
          return <Badge variant="outline" className="text-muted-foreground">Not selected</Badge>;
        }
        return application.status_reason === "cancelled_by_hospital" ? (
          <Badge variant="outline" className="text-muted-foreground">Booking cancelled</Badge>
        ) : (
          <Badge variant="destructive">Rejected</Badge>
        );
      case "withdrawn":
        return (
          <Badge variant="outline" className="text-muted-foreground">
            {application.status_reason === "offer_declined"
              ? "Declined your offer"
              : application.status_reason === "cancelled_by_professional"
                ? "Cancelled booking"
                : "Withdrawn by applicant"}
          </Badge>
        );
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  const hasActiveOffer = applications.some((a) => a.status === "accepted");

  const renderActions = (application: Application) => {
    const state = getBookingState(application);
    const busy = actionLoading !== null;
    const spinner = actionLoading === application.id && (
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
    );

    if (state === "offered" || (state === "booked" && !isPast)) {
      return (
        <>
          <Separator />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {state === "offered"
                ? "Offer sent. The shift is filled once they confirm."
                : "Confirmed for this shift. Contact them to share reporting details."}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() =>
                state === "booked" ? setCancelTarget(application) : handleAction(application, "reject")
              }
            >
              {spinner}
              {state === "offered" ? "Withdraw offer" : "Cancel booking"}
            </Button>
          </div>
        </>
      );
    }

    const canAccept = canOffer && (state === "pending" || canBeReconsidered(application));
    if (!canAccept && state !== "pending") return null;

    return (
      <>
        <Separator />
        {canAccept && hasActiveOffer && (
          <p className="text-sm text-muted-foreground">
            You already have an offer out. Withdraw it to accept someone else.
          </p>
        )}
        <div className="flex gap-3">
          {canAccept && (
            <Button
              className="flex-1"
              onClick={() => handleAction(application, "accept")}
              disabled={busy || hasActiveOffer}
            >
              {spinner || <CheckCircle className="mr-2 h-4 w-4" />}
              Accept
            </Button>
          )}
          {state === "pending" && (
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => handleAction(application, "reject")}
              disabled={busy}
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reject
            </Button>
          )}
        </div>
      </>
    );
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Applications for {jobTitle}</DialogTitle>
          <DialogDescription>
            Review and manage applications from healthcare professionals
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[600px] pr-4">
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              <p className="text-muted-foreground mt-4">Loading applications...</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="text-center py-12">
              <User className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No applications yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map((application) => (
                <Card key={application.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">
                          <Button
                            variant="link"
                            className="p-0 h-auto font-bold text-lg"
                            onClick={() => window.open(`/profile/${application.professional_profiles.user_id}`, '_blank')}
                          >
                            {application.profiles.full_name}
                          </Button>
                          {application.professional_profiles.verification_status === "verified" ? (
                            <Badge variant="success" className="ml-2 gap-1 align-middle">
                              <ShieldCheck className="h-3 w-3" />
                              Verified
                            </Badge>
                          ) : (
                            <span className="ml-2 text-xs font-normal text-muted-foreground align-middle">
                              Unverified
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription>
                          {application.professional_profiles.specialization}
                          {application.professional_profiles.experience_years && (
                            <> • {application.professional_profiles.experience_years} years experience</>
                          )}
                        </CardDescription>
                      </div>
                      {getStatusBadge(application)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span>{application.profiles.email}</span>
                      </div>
                      {application.profiles.phone && (
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{application.profiles.phone}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>
                          Applied {new Date(application.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {application.professional_profiles.qualifications && (
                      <div>
                        <h4 className="font-semibold text-sm mb-1">Qualifications</h4>
                        <p className="text-sm text-muted-foreground">
                          {application.professional_profiles.qualifications}
                        </p>
                      </div>
                    )}

                    {application.professional_profiles.bio && (
                      <div>
                        <h4 className="font-semibold text-sm mb-1">Bio</h4>
                        <p className="text-sm text-muted-foreground">
                          {application.professional_profiles.bio}
                        </p>
                      </div>
                    )}

                    {application.cover_letter && (
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <h4 className="font-semibold text-sm">Cover Letter</h4>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {application.cover_letter}
                        </p>
                      </div>
                    )}

                    {renderActions(application)}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>

    <AlertDialog open={!!cancelTarget} onOpenChange={(next) => !next && setCancelTarget(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
          <AlertDialogDescription>
            We'll tell {cancelTarget?.profiles.full_name} the booking is cancelled, and reopen the
            shift for applications.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={actionLoading !== null}>Keep booking</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={actionLoading !== null}
            onClick={() => cancelTarget && handleAction(cancelTarget, "reject")}
          >
            Cancel booking
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
