import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Plus, Briefcase, CheckCircle2, Clock, Settings, ExternalLink } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import PostJobDialog from "./PostJobDialog";
import JobCard from "./JobCard";
import EditHospitalProfileDialog from "./EditHospitalProfileDialog";
import Navigation from "@/components/Navigation";

interface HospitalDashboardProps {
  user: User;
}

interface JobPost {
  id: string;
  title: string;
  department: string;
  description: string;
  shift_date: string;
  shift_start_time: string;
  shift_end_time: string;
  required_specialization: string;
  compensation: number;
  status: string;
  created_at: string;
}

export default function HospitalDashboard({ user }: HospitalDashboardProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get("tab");
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPostDialog, setShowPostDialog] = useState(false);
  const [showEditProfileDialog, setShowEditProfileDialog] = useState(false);
  const [hospitalProfile, setHospitalProfile] = useState<any>(null);

  useEffect(() => {
    fetchHospitalProfile();
    fetchJobs();
  }, [user]);

  useEffect(() => {
    const action = searchParams.get("action");
    if (action === "post-shift") {
      setShowPostDialog(true);
    }
    if (action === "settings") {
      setShowEditProfileDialog(true);
    }
    const tab = searchParams.get("tab");
    if (tab === "shifts" || tab === "candidates") {
      document.getElementById("hospital-shifts")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [searchParams]);

  const fetchHospitalProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("hospital_profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      setHospitalProfile(data);
    } catch (error) {
      console.error("Error fetching hospital profile:", error);
    }
  };

  const fetchJobs = async () => {
    try {
      const { data: hospitalData } = await supabase
        .from("hospital_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!hospitalData) return;

      const { data, error } = await supabase
        .from("job_posts")
        .select("*")
        .eq("hospital_id", hospitalData.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setJobs(data || []);
    } catch (error) {
      console.error("Error fetching jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Logged out",
      description: "You've been successfully logged out.",
    });
    navigate("/");
  };

  const handleJobPosted = () => {
    setShowPostDialog(false);
    fetchJobs();
    toast({
      title: "Job posted!",
      description: "Your job posting is now live.",
    });
  };

  const handleProfileUpdated = () => {
    setShowEditProfileDialog(false);
    fetchHospitalProfile();
    toast({
      title: "Profile Updated",
      description: "Your hospital profile has been successfully updated.",
    });
  };

  const isProfileComplete = () => {
    return (
      hospitalProfile?.hospital_name &&
      hospitalProfile?.latitude &&
      hospitalProfile?.longitude &&
      hospitalProfile?.address
    );
  };

  const openJobs = jobs.filter((j) => j.status === "open").length;
  const filledJobs = jobs.filter((j) => j.status === "filled").length;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Header */}
      <header className="border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-foreground truncate">
              {hospitalProfile?.hospital_name || "Hospital Dashboard"}
            </h1>
            {hospitalProfile?.address && (
              <p className="text-sm text-muted-foreground truncate">{hospitalProfile.address}</p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => hospitalProfile?.slug && navigate(`/hospitals/${hospitalProfile.slug}`)}
              className="hidden sm:flex items-center gap-1.5 text-xs"
              title="See how your profile looks to professionals"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Public view
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => hospitalProfile?.slug && navigate(`/hospitals/${hospitalProfile.slug}`)}
              className="sm:hidden"
              title="Public view"
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setShowEditProfileDialog(true)} title="Edit Profile">
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">

        {/* Profile Completion Banner */}
        {!isProfileComplete() && (
          <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4 flex items-start gap-3">
            <Settings className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground text-sm">Complete your profile to start posting shifts</p>
              <p className="text-sm text-muted-foreground mt-0.5">Add your hospital name and verified address so professionals can find you.</p>
            </div>
            <Button size="sm" onClick={() => setShowEditProfileDialog(true)} className="flex-shrink-0">
              Complete now
            </Button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{jobs.length}</div>
              <p className="text-xs text-muted-foreground mt-1">shifts posted</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Open</CardTitle>
              <Clock className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-warning">{openJobs}</div>
              <p className="text-xs text-muted-foreground mt-1">seeking staff</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Filled</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-success">{filledJobs}</div>
              <p className="text-xs text-muted-foreground mt-1">shifts covered</p>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div id="hospital-shifts" className="flex justify-between items-center mb-5 scroll-mt-24">
          <div>
            <h2 className="text-lg font-semibold">
              {activeTab === "candidates" ? "Review Candidates" : "Active Shifts"}
            </h2>
            {activeTab === "candidates" && (
              <p className="text-sm text-muted-foreground mt-0.5">
                Open each shift below to review and manage applicants.
              </p>
            )}
          </div>
          <Button
            onClick={() => {
              if (!isProfileComplete()) {
                toast({
                  title: "Complete Your Profile",
                  description: "Please add your hospital address before posting shifts.",
                  variant: "destructive",
                });
                setShowEditProfileDialog(true);
                return;
              }
              setShowPostDialog(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Post a Shift
          </Button>
        </div>

        {/* Job Listings */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading shifts...</p>
          </div>
        ) : jobs.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="pt-6 text-center py-16">
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Briefcase className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="font-medium text-foreground mb-1">No shifts posted yet</p>
              <p className="text-sm text-muted-foreground mb-6">Post your first shift and get matched with verified professionals.</p>
              <Button onClick={() => setShowPostDialog(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Post your first shift
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} isHospital={true} onUpdate={fetchJobs} />
            ))}
          </div>
        )}
      </main>

      <PostJobDialog
        open={showPostDialog}
        onOpenChange={setShowPostDialog}
        onSuccess={handleJobPosted}
        hospitalId={hospitalProfile?.id}
      />

      <EditHospitalProfileDialog
        open={showEditProfileDialog}
        onOpenChange={setShowEditProfileDialog}
        onSuccess={handleProfileUpdated}
        hospitalProfile={hospitalProfile}
      />
    </div>
  );
}
