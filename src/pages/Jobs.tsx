import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Briefcase, Search, Filter } from "lucide-react";
import Navigation from "@/components/Navigation";
import { useNavigate } from "react-router-dom";
import JobListItem from "@/components/dashboard/JobListItem";
import JobDetailsView from "@/components/dashboard/JobDetailsView";
import JobFiltersComponent, { JobFilters } from "@/components/dashboard/JobFilters";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { calculateDistance } from "@/lib/distance";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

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

export default function Jobs() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobPost | null>(null);
  const [professionalId, setProfessionalId] = useState<string | undefined>(undefined);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [filters, setFilters] = useState<JobFilters>({
    dateRange: "all",
    shiftTime: "all",
    departments: [],
    specializations: [],
    minCompensation: "",
    maxCompensation: "",
    maxDistance: "",
  });

  useEffect(() => {
    fetchJobs();
    checkAuthAndFetchProfile();
    detectUserLocation();
  }, []);

  useEffect(() => {
    // Auto-select first job if available and none selected
    if (filteredJobs.length > 0 && !selectedJob) {
      setSelectedJob(filteredJobs[0]);
    } else if (filteredJobs.length === 0) {
      setSelectedJob(null);
    } else if (selectedJob && !filteredJobs.find(j => j.id === selectedJob.id)) {
      // If selected job is no longer in filtered list, select first one
      setSelectedJob(filteredJobs[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredJobs]);

  const checkAuthAndFetchProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: profData } = await supabase
          .from("professional_profiles")
          .select("id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        
        if (profData) {
          setProfessionalId(profData.id);
        }
      }
    } catch (error) {
      console.error("Error fetching professional profile:", error);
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

  useEffect(() => {
    let filtered = jobs;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (job) =>
          job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.required_specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.hospital_profiles.hospital_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (job.hospital_profiles.city && job.hospital_profiles.city.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Filter by date range
    if (filters.dateRange !== "all") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter((job) => {
        const jobDate = new Date(job.shift_date);
        jobDate.setHours(0, 0, 0, 0);
        
        switch (filters.dateRange) {
          case "today":
            return jobDate.getTime() === today.getTime();
          case "week":
            const weekFromNow = new Date(today);
            weekFromNow.setDate(weekFromNow.getDate() + 7);
            return jobDate >= today && jobDate <= weekFromNow;
          case "month":
            const monthFromNow = new Date(today);
            monthFromNow.setMonth(monthFromNow.getMonth() + 1);
            return jobDate >= today && jobDate <= monthFromNow;
          default:
            return true;
        }
      });
    }

    // Filter by shift time
    if (filters.shiftTime !== "all") {
      filtered = filtered.filter((job) => {
        const startHour = parseInt(job.shift_start_time.split(":")[0]);
        
        switch (filters.shiftTime) {
          case "morning":
            return startHour >= 6 && startHour < 12;
          case "day":
            return startHour >= 12 && startHour < 18;
          case "evening":
            return startHour >= 18 && startHour < 24;
          case "night":
            return startHour >= 0 && startHour < 6;
          default:
            return true;
        }
      });
    }

    // Filter by departments
    if (filters.departments.length > 0) {
      filtered = filtered.filter((job) =>
        filters.departments.includes(job.department)
      );
    }

    // Filter by specializations
    if (filters.specializations.length > 0) {
      filtered = filtered.filter((job) =>
        filters.specializations.includes(job.required_specialization)
      );
    }

    // Filter by compensation range
    if (filters.minCompensation) {
      const min = parseFloat(filters.minCompensation);
      filtered = filtered.filter((job) => job.compensation >= min);
    }
    if (filters.maxCompensation) {
      const max = parseFloat(filters.maxCompensation);
      filtered = filtered.filter((job) => job.compensation <= max);
    }

    // Filter by distance
    if (filters.maxDistance && userLocation) {
      const maxDist = parseFloat(filters.maxDistance);
      filtered = filtered.filter((job) => {
        if (!job.hospital_profiles.latitude || !job.hospital_profiles.longitude) {
          return false; // Exclude jobs without location data
        }
        const distance = calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          job.hospital_profiles.latitude,
          job.hospital_profiles.longitude
        );
        return distance <= maxDist;
      });
    }

    setFilteredJobs(filtered);
  }, [searchTerm, jobs, filters, userLocation]);

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.dateRange !== "all") count++;
    if (filters.shiftTime !== "all") count++;
    if (filters.departments.length > 0) count++;
    if (filters.specializations.length > 0) count++;
    if (filters.minCompensation) count++;
    if (filters.maxCompensation) count++;
    if (filters.maxDistance) count++;
    return count;
  };

  const handleFiltersChange = (newFilters: JobFilters) => {
    setFilters(newFilters);
  };

  const handleResetFilters = () => {
    setFilters({
      dateRange: "all",
      shiftTime: "all",
      departments: [],
      specializations: [],
      minCompensation: "",
      maxCompensation: "",
      maxDistance: "",
    });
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

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      {/* Page Header */}
      <div className="bg-background border-b border-border">
        <div className="container mx-auto px-6 md:px-8 py-6 md:py-8">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Find High-Paying, Flexible Healthcare Shifts Near You</h1>
          <p className="text-sm md:text-base text-muted-foreground hidden md:block mt-2">Access the largest network of flexible medical jobs. Your schedule. Your terms.</p>
        </div>
      </div>

      {/* Main Content - Full Width Indeed Style */}
      <main className="w-full">
        {/* Search Bar - Sticky */}
        <div className="sticky top-[130px] md:top-[145px] z-40 bg-background border-b border-border shadow-sm">
          <div className="container mx-auto px-6 md:px-8 py-5">
            <div className="max-w-3xl mx-auto">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" strokeWidth={2} />
                <Input
                  type="text"
                  placeholder="Search specialty, facility, or city..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 pr-11 h-12 text-base rounded-md border-input bg-background focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Search for flexible healthcare shifts"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowFilters(true)}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 rounded-md relative"
                >
                  <Filter className="h-4 w-4" strokeWidth={2} />
                  {getActiveFilterCount() > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
                      {getActiveFilterCount()}
                    </Badge>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Job Listings - Indeed Style Two Column Layout */}
        {loading ? (
          <div className="container mx-auto px-4 md:px-6 py-20">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground mt-4">Loading opportunities...</p>
            </div>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="container mx-auto px-4 md:px-6 py-20">
            <div className="max-w-2xl mx-auto text-center py-20">
              <Briefcase className="mx-auto h-16 w-16 text-muted-foreground mb-4" strokeWidth={1.5} />
              <h3 className="text-xl font-semibold text-foreground mb-2">
                {searchTerm || getActiveFilterCount() > 0 
                  ? "No jobs match your filters" 
                  : "No job postings available"}
              </h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                {searchTerm || getActiveFilterCount() > 0
                  ? "Try adjusting your search terms or filters to find your perfect shift"
                  : "New high-paying, flexible shifts are posted daily. Check back soon for opportunities that fit your schedule."}
              </p>
              {(searchTerm || getActiveFilterCount() > 0) && (
                <div className="flex gap-2 justify-center">
                  {searchTerm && (
                    <Button 
                      variant="outline" 
                      onClick={() => setSearchTerm("")}
                    >
                      Clear Search
                    </Button>
                  )}
                  {getActiveFilterCount() > 0 && (
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        handleResetFilters();
                        setShowFilters(false);
                      }}
                    >
                      Clear Filters
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row h-[calc(100vh-130px)] sm:h-[calc(100vh-140px)] md:h-[calc(100vh-160px)] lg:h-[calc(100vh-180px)]">
            {/* Left Column - Job List (Indeed Style) */}
            <div className="w-full lg:w-[400px] xl:w-[450px] 2xl:w-[500px] flex-shrink-0 border-r border-border bg-card overflow-hidden flex flex-col">
              {/* Results Count */}
              <div className="sticky top-0 z-10 bg-card border-b border-border px-4 py-3 flex-shrink-0">
                <h2 className="text-sm font-semibold text-foreground">
                  {filteredJobs.length} {filteredJobs.length === 1 ? "job" : "jobs"} found
                </h2>
              </div>
              
              {/* Job List Items - Scrollable */}
              <div className="flex-1 overflow-y-auto">
                {filteredJobs.map((job) => (
                  <JobListItem
                    key={job.id}
                    job={job}
                    isSelected={selectedJob?.id === job.id}
                    onClick={() => setSelectedJob(job)}
                    userLocation={userLocation}
                  />
                ))}
              </div>
            </div>

            {/* Right Column - Job Details (Desktop - Indeed Style) */}
            <div className="flex-1 bg-background overflow-y-auto hidden lg:block">
              {selectedJob ? (
                <JobDetailsView
                  job={selectedJob}
                  professionalId={professionalId}
                  onUpdate={fetchJobs}
                  showLoginPrompt={!professionalId}
                  userLocation={userLocation}
                />
              ) : (
                <div className="flex items-center justify-center h-full min-h-[400px] text-muted-foreground">
                  <div className="text-center">
                    <Briefcase className="mx-auto h-16 w-16 text-muted-foreground/50 mb-4" />
                    <p className="text-base text-foreground">Select a job to view details</p>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile/Tablet: Show details below list when job is selected */}
            {selectedJob && (
              <div className="lg:hidden border-t border-border bg-background overflow-y-auto max-h-[60vh] sm:max-h-[70vh]">
                <JobDetailsView
                  job={selectedJob}
                  professionalId={professionalId}
                  onUpdate={fetchJobs}
                  showLoginPrompt={!professionalId}
                  userLocation={userLocation}
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* Advanced Filters Modal */}
      <Dialog open={showFilters} onOpenChange={setShowFilters}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Filter Jobs</DialogTitle>
            <DialogDescription>
              Refine your search to find the perfect healthcare shifts
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 pr-4">
            <JobFiltersComponent
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onReset={handleResetFilters}
              userLocation={userLocation}
              activeFilterCount={getActiveFilterCount()}
            />
          </ScrollArea>
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setShowFilters(false)}>
              Close
            </Button>
            {getActiveFilterCount() > 0 && (
              <Button variant="outline" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* CTA Footer - Hidden on desktop when jobs are shown */}
      {filteredJobs.length === 0 && (
        <section className="bg-gradient-to-br from-accent to-muted border-t mt-16 md:mt-20">
          <div className="container mx-auto px-4 md:px-6 py-12 md:py-16 text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">Your Schedule. Your Terms.</h2>
            <p className="text-sm md:text-base text-foreground/80 mb-6 md:mb-8 max-w-xl mx-auto">
              Create your free account to access the largest network of flexible medical jobs. Take back control of your schedule and career.
            </p>
            <Button size="lg" onClick={() => navigate("/auth")} className="shadow-lg w-full sm:w-auto">
              Find Your Next Shift. Instantly.
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
