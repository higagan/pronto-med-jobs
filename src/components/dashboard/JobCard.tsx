import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, DollarSign, MapPin, Briefcase, Loader2, Users } from "lucide-react";
import ApplicationsList from "./ApplicationsList";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface JobCardProps {
  job: any;
  isHospital: boolean;
  professionalId?: string;
  onUpdate: () => void;
  showLoginPrompt?: boolean;
}

export default function JobCard({ job, isHospital, professionalId, onUpdate, showLoginPrompt = false }: JobCardProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [showApplicationsList, setShowApplicationsList] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [hasApplied, setHasApplied] = useState(false);
  const [applicationCount, setApplicationCount] = useState(0);
  const [profileCompletion, setProfileCompletion] = useState(100);

  // Check if user has already applied and profile completion
  useEffect(() => {
    const checkProfileAndApplication = async () => {
      if (professionalId && job.id) {
        // Check application status
        const { data: appData } = await supabase
          .from("applications")
          .select("id")
          .eq("job_id", job.id)
          .eq("professional_id", professionalId)
          .maybeSingle();
        
        setHasApplied(!!appData);

        // Check profile completion
        const { data: profData } = await supabase
          .from("professional_profiles")
          .select("*")
          .eq("id", professionalId)
          .single();

        if (profData) {
          // Get user profile data
          const { data: userData } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", profData.user_id)
            .single();

          const fields = [
            userData?.full_name,
            userData?.phone,
            profData?.specialization,
            profData?.experience_years,
            profData?.qualifications,
            profData?.bio,
          ];
          const filledFields = fields.filter(field => field && field.toString().trim() !== "").length;
          const completion = Math.round((filledFields / fields.length) * 100);
          setProfileCompletion(completion);
        }
      }
    };

    checkProfileAndApplication();
  }, [professionalId, job.id]);

  // Fetch application count for hospitals
  useEffect(() => {
    if (isHospital && job.id) {
      supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("job_id", job.id)
        .then(({ count }) => {
          setApplicationCount(count || 0);
        });
    }
  }, [isHospital, job.id]);

  const handleApplyClick = () => {
    if (showLoginPrompt) {
      toast({
        title: "Sign in required",
        description: "Please sign in to apply for this position",
      });
      navigate("/auth");
    } else if (profileCompletion < 70) {
      toast({
        title: "Complete your profile",
        description: "You need at least 70% profile completion to apply. Click here to complete your profile.",
        action: (
          <Button variant="outline" size="sm" onClick={() => navigate("/profile")}>
            Complete Profile
          </Button>
        ),
        duration: 5000,
      });
    } else {
      setShowApplyDialog(true);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-success text-success-foreground";
      case "filled":
        return "bg-muted text-muted-foreground";
      case "closed":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-muted";
    }
  };

  const handleApply = async () => {
    if (!professionalId) return;
    setLoading(true);

    try {
      const { error } = await supabase.from("applications").insert({
        job_id: job.id,
        professional_id: professionalId,
        cover_letter: coverLetter,
      });

      if (error) throw error;

      toast({
        title: "Application submitted!",
        description: "The hospital will review your application.",
      });
      setShowApplyDialog(false);
      setCoverLetter("");
      setHasApplied(true);
      onUpdate();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit application",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: "open" | "filled" | "closed") => {
    setLoading(true);

    try {
      const { error } = await supabase
        .from("job_posts")
        .update({ status: newStatus })
        .eq("id", job.id);

      if (error) throw error;

      toast({
        title: "Status updated",
        description: `Job marked as ${newStatus}`,
      });
      onUpdate();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Card className="hover:shadow-lg transition-all duration-200 hover:-translate-y-1">
        <CardHeader className="pb-4">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1 space-y-2">
              <CardTitle className="text-xl font-bold">{job.title}</CardTitle>
              {!isHospital && job.hospital_profiles && (
                <CardDescription className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  {job.hospital_profiles.hospital_name}
                  {job.hospital_profiles.city && (
                    <>
                      <MapPin className="h-4 w-4 ml-2" />
                      {job.hospital_profiles.city}
                    </>
                  )}
                </CardDescription>
              )}
            </div>
            <Badge className={getStatusColor(job.status)}>{job.status}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-base text-muted-foreground leading-relaxed">{job.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Briefcase className="h-5 w-5 text-muted-foreground flex-shrink-0" strokeWidth={1.5} />
              <span className="text-base">{job.department}</span>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground flex-shrink-0" strokeWidth={1.5} />
              <span className="text-base">{format(new Date(job.shift_date), "MMM dd, yyyy")}</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-muted-foreground flex-shrink-0" strokeWidth={1.5} />
              <span className="text-base">
                {job.shift_start_time} - {job.shift_end_time}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <DollarSign className="h-5 w-5 text-success flex-shrink-0" strokeWidth={2} />
              <span className="text-lg font-bold text-success">₹{job.compensation}</span>
            </div>
            </div>

          <div className="pt-2">
            <Badge variant="outline" className="text-sm px-3 py-1 rounded-lg border-2">{job.required_specialization}</Badge>
          </div>

          {isHospital && (
            <div className="flex flex-col gap-3 pt-4">
              <Button
                size="sm"
                variant="default"
                onClick={() => setShowApplicationsList(true)}
                className="w-full"
              >
                <Users className="mr-2 h-4 w-4" />
                View Applications ({applicationCount})
              </Button>
              {job.status === "open" && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange("filled")}
                    disabled={loading}
                    className="flex-1"
                  >
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Mark as Filled
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange("closed")}
                    disabled={loading}
                    className="flex-1"
                  >
                    Close Position
                  </Button>
                </div>
              )}
            </div>
          )}

          {!isHospital && job.status === "open" && (
            <div className="space-y-3 pt-4">
              {!showLoginPrompt && profileCompletion < 70 && (
                <p className="text-sm text-destructive text-center font-medium">
                  Complete {70 - profileCompletion}% more of your profile to apply
                </p>
              )}
              <Button
                className="w-full"
                onClick={handleApplyClick}
                disabled={loading || hasApplied}
              >
                {hasApplied ? "Application Submitted" : showLoginPrompt ? "Sign in to Apply" : "Apply Now"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showApplyDialog} onOpenChange={setShowApplyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply for {job.title}</DialogTitle>
            <DialogDescription>
              Submit your application with a cover letter
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cover-letter">Cover Letter (Optional)</Label>
              <Textarea
                id="cover-letter"
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Tell the hospital why you're a great fit for this position..."
                rows={6}
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowApplyDialog(false)}>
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

      {isHospital && (
        <ApplicationsList
          open={showApplicationsList}
          onOpenChange={setShowApplicationsList}
          jobId={job.id}
          jobTitle={job.title}
          onUpdate={onUpdate}
        />
      )}
    </>
  );
}
