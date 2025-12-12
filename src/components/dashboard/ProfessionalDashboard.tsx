import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Briefcase, Search, User as UserIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import JobCard from "./JobCard";
import { Input } from "@/components/ui/input";
import ComplianceStatusCard from "./ComplianceStatusCard";
import EarningsSummaryCard from "./EarningsSummaryCard";
import AvailabilityCalendarWidget from "./AvailabilityCalendarWidget";
import ApplicationsTracking from "./ApplicationsTracking";
import ProfileCompletionCard from "./ProfileCompletionCard";
import Navigation from "@/components/Navigation";

interface ProfessionalDashboardProps {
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
  hospital_profiles: {
    hospital_name: string;
    city: string;
    address: string;
    latitude: number | null;
    longitude: number | null;
  };
}

export default function ProfessionalDashboard({ user }: ProfessionalDashboardProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [professionalProfile, setProfessionalProfile] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  useEffect(() => {
    fetchProfessionalProfile();
    fetchJobs();
    detectUserLocation();
  }, [user]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = jobs.filter(
        (job) =>
          job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.required_specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.hospital_profiles.hospital_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredJobs(filtered);
    } else {
      setFilteredJobs(jobs);
    }
  }, [searchTerm, jobs]);

  const fetchProfessionalProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("professional_profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      setProfessionalProfile(data);
    } catch (error) {
      console.error("Error fetching professional profile:", error);
    }
  };

  const handleProfileRefresh = () => {
    fetchProfessionalProfile();
  };

  const fetchJobs = async () => {
    try {
      const { data, error } = await supabase
        .from("job_posts")
        .select(`
          *,
          hospital_profiles (
            hospital_name,
            city,
            address,
            latitude,
            longitude
          )
        `)
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setJobs(data || []);
      setFilteredJobs(data || []);
    } catch (error) {
      console.error("Error fetching jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  const detectUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.log("Location access denied or unavailable:", error);
        }
      );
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

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      {/* Header */}
      <header className="border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Your Schedule. Your Terms.</h1>
            <p className="text-sm text-muted-foreground">{user.email} • Find flexible, high-paying shifts that fit your life</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/profile")}>
              <UserIcon className="mr-2 h-4 w-4" />
              My Profile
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
        {/* Profile Completion - Prominent if incomplete */}
        {user.id && (
          <div className="mb-6">
            <ProfileCompletionCard 
              userId={user.id} 
              professionalProfileId={professionalProfile?.id}
              onRefresh={handleProfileRefresh}
            />
          </div>
        )}

        {/* Top Cards Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Compliance Status */}
          <ComplianceStatusCard status="current" expiryDate="Dec 31, 2025" />
          
          {/* Earnings Summary */}
          <EarningsSummaryCard upcomingPayouts={45000} totalEarnedYTD={325000} />
        </div>

        {/* Availability Calendar Widget */}
        <div className="mb-8">
          <AvailabilityCalendarWidget />
        </div>

        {/* Applications Tracking Section */}
        {professionalProfile?.id && (
          <div className="mb-8">
            <ApplicationsTracking professionalId={professionalProfile.id} />
          </div>
        )}

        {/* Search & Browse Jobs Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Access the Largest Network of Flexible Medical Jobs</h2>
            <Button className="bg-primary hover:bg-primary-hover" onClick={() => navigate("/jobs")}>
              <Briefcase className="mr-2 h-4 w-4" />
              Find Your Next Shift
            </Button>
          </div>
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search jobs by title, department, or hospital..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Job Listings */}
        <div className="mb-6">
          <h3 className="text-lg font-medium mb-4 text-muted-foreground">
            Showing {filteredJobs.length} available positions
          </h3>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading jobs...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <Briefcase className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {searchTerm ? "No jobs match your search" : "No job postings available"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isHospital={false}
                professionalId={professionalProfile?.id}
                onUpdate={fetchJobs}
                userLocation={userLocation}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
