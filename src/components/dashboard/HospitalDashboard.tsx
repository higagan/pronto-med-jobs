import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Plus, Briefcase, Users, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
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
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPostDialog, setShowPostDialog] = useState(false);
  const [showEditProfileDialog, setShowEditProfileDialog] = useState(false);
  const [hospitalProfile, setHospitalProfile] = useState<any>(null);

  useEffect(() => {
    fetchHospitalProfile();
    fetchJobs();
  }, [user]);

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

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      {/* Header */}
      <header className="border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {hospitalProfile?.hospital_name || "Hospital Dashboard"}
            </h1>
            <p className="text-sm text-muted-foreground">{user.email} • Staff Smarter. Not Harder.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowEditProfileDialog(true)}>
              <Settings className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Jobs Posted</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{jobs.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open Positions</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {jobs.filter((j) => j.status === "open").length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Filled Positions</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {jobs.filter((j) => j.status === "filled").length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Profile Completion Warning */}
        {!isProfileComplete() && (
          <Card className="mb-6 border-warning bg-warning/10">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <Settings className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground mb-1">
                    Complete Your Hospital Profile
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Please complete your profile with hospital name and GPS-based address before posting jobs. 
                    This information is required for the "Near Me" search functionality.
                  </p>
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => setShowEditProfileDialog(true)}
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    Complete Profile Now
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">Your Job Postings</h2>
            <Button
            onClick={() => {
              if (!isProfileComplete()) {
                toast({
                  title: "Complete Your Profile",
                  description:
                    "Please complete your hospital profile before posting jobs.",
                  variant: "destructive",
                });
                setShowEditProfileDialog(true);
                return;
              }
              setShowPostDialog(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Fill Your Shifts in Under 60 Minutes
          </Button>
        </div>

        {/* Job Listings */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading jobs...</p>
          </div>
        ) : jobs.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <Briefcase className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No job postings yet</p>
              <Button onClick={() => setShowPostDialog(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Fill Your First Shift in Under 60 Minutes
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
