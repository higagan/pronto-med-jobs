import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Briefcase, Search, Filter, LocateFixed, MapPin, Loader2, Zap, X } from "lucide-react";
import Navigation from "@/components/Navigation";
import { useNavigate } from "react-router-dom";
import JobListItem from "@/components/dashboard/JobListItem";
import JobDetailsView from "@/components/dashboard/JobDetailsView";
import JobFiltersComponent, { JobFilters } from "@/components/dashboard/JobFilters";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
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

type LocationState = "idle" | "detecting" | "granted" | "denied";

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
  const [locationState, setLocationState] = useState<LocationState>("idle");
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
    if (filteredJobs.length > 0 && !selectedJob) {
      setSelectedJob(filteredJobs[0]);
    } else if (filteredJobs.length === 0) {
      setSelectedJob(null);
    } else if (selectedJob && !filteredJobs.find(j => j.id === selectedJob.id)) {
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
        if (profData) setProfessionalId(profData.id);
      }
    } catch (error) {
      console.error("Error fetching professional profile:", error);
    }
  };

  const detectUserLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocationState("detecting");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationState("granted");
      },
      () => {
        setLocationState("denied");
      },
      { timeout: 8000 }
    );
  }, []);

  // Sort + filter jobs whenever deps change
  useEffect(() => {
    let filtered = [...jobs];

    // Search
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (job) =>
          job.title.toLowerCase().includes(q) ||
          job.department.toLowerCase().includes(q) ||
          job.required_specialization.toLowerCase().includes(q) ||
          job.hospital_profiles.hospital_name.toLowerCase().includes(q) ||
          (job.hospital_profiles.city && job.hospital_profiles.city.toLowerCase().includes(q))
      );
    }

    // Date range
    if (filters.dateRange !== "all") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      filtered = filtered.filter((job) => {
        const jobDate = new Date(job.shift_date);
        jobDate.setHours(0, 0, 0, 0);
        switch (filters.dateRange) {
          case "today": return jobDate.getTime() === today.getTime();
          case "week": {
            const w = new Date(today); w.setDate(w.getDate() + 7);
            return jobDate >= today && jobDate <= w;
          }
          case "month": {
            const m = new Date(today); m.setMonth(m.getMonth() + 1);
            return jobDate >= today && jobDate <= m;
          }
          default: return true;
        }
      });
    }

    // Shift time
    if (filters.shiftTime !== "all") {
      filtered = filtered.filter((job) => {
        const h = parseInt(job.shift_start_time.split(":")[0]);
        switch (filters.shiftTime) {
          case "morning": return h >= 6 && h < 12;
          case "day": return h >= 12 && h < 18;
          case "evening": return h >= 18 && h < 24;
          case "night": return h >= 0 && h < 6;
          default: return true;
        }
      });
    }

    // Departments
    if (filters.departments.length > 0) {
      filtered = filtered.filter((job) => filters.departments.includes(job.department));
    }

    // Specializations
    if (filters.specializations.length > 0) {
      filtered = filtered.filter((job) => filters.specializations.includes(job.required_specialization));
    }

    // Compensation
    if (filters.minCompensation) {
      filtered = filtered.filter((job) => job.compensation >= parseFloat(filters.minCompensation));
    }
    if (filters.maxCompensation) {
      filtered = filtered.filter((job) => job.compensation <= parseFloat(filters.maxCompensation));
    }

    // Distance filter
    if (filters.maxDistance && userLocation) {
      const maxDist = parseFloat(filters.maxDistance);
      filtered = filtered.filter((job) => {
        if (!job.hospital_profiles.latitude || !job.hospital_profiles.longitude) return false;
        const d = calculateDistance(
          userLocation.latitude, userLocation.longitude,
          job.hospital_profiles.latitude, job.hospital_profiles.longitude
        );
        return d <= maxDist;
      });
    }

    // ✅ Sort by distance if location available, else by date
    if (userLocation) {
      filtered.sort((a, b) => {
        const getDistance = (job: JobPost) => {
          if (!job.hospital_profiles.latitude || !job.hospital_profiles.longitude) return Infinity;
          return calculateDistance(
            userLocation.latitude, userLocation.longitude,
            job.hospital_profiles.latitude, job.hospital_profiles.longitude
          );
        };
        return getDistance(a) - getDistance(b);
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

  const handleFiltersChange = (newFilters: JobFilters) => setFilters(newFilters);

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

      {/* ── Hero Header ── */}
      <div className="relative overflow-hidden border-b border-border bg-background">
        {/* Subtle gradient backdrop */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{ background: "var(--gradient-hero)" }}
        />
        <div className="relative container mx-auto px-6 md:px-8 py-8 md:py-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              {/* Live indicator */}
              <div className="flex items-center gap-2 mb-3">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
                </span>
                <span className="text-xs font-semibold text-secondary uppercase tracking-widest">
                  Live shifts
                </span>
              </div>

              <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">
                Healthcare Shifts Near You
              </h1>
              <p className="text-sm md:text-base text-muted-foreground mt-1.5 max-w-xl">
                Flexible. High-paying. On your terms. Join thousands of doctors & nurses earning more with MediBricks.
              </p>
            </div>

            {/* Stats + location pill */}
            <div className="flex items-center gap-3 flex-wrap">
              {!loading && jobs.length > 0 && (
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-muted/60 border border-border">
                  <Zap className="h-4 w-4 text-accent-foreground" />
                  <span className="text-sm font-semibold text-foreground">
                    {jobs.length} open {jobs.length === 1 ? "shift" : "shifts"}
                  </span>
                </div>
              )}

              {/* Location pill */}
              {locationState === "idle" || locationState === "detecting" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={detectUserLocation}
                  disabled={locationState === "detecting"}
                  className="h-10 gap-2"
                >
                  {locationState === "detecting" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LocateFixed className="h-3.5 w-3.5" />
                  )}
                  {locationState === "detecting" ? "Detecting…" : "Use my location"}
                </Button>
              ) : locationState === "granted" ? (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary/10 border border-secondary/30 text-secondary">
                  <MapPin className="h-3.5 w-3.5" />
                  <span className="text-xs font-semibold">Sorted by distance</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted border border-border text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  <span className="text-xs">Location unavailable</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <main className="w-full">
        {/* ── Search + Quick Chips (sticky) ── */}
        <div className="sticky top-[64px] md:top-[72px] z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 border-b border-border shadow-sm">
          <div className="px-4 md:px-6 py-3">
            {/* Search row */}
            <div className="flex items-center gap-2 max-w-5xl mx-auto lg:mx-0">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  type="text"
                  placeholder="Specialty, facility name, or city…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-9 h-10 text-sm bg-background border-input rounded-lg"
                  aria-label="Search healthcare shifts"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Button
                variant={getActiveFilterCount() > 0 ? "default" : "outline"}
                size="sm"
                onClick={() => setShowFilters(true)}
                className="h-10 px-3 gap-1.5 flex-shrink-0"
              >
                <Filter className="h-3.5 w-3.5" />
                <span className="hidden sm:inline text-sm">Filters</span>
                {getActiveFilterCount() > 0 && (
                  <span className="h-5 w-5 flex items-center justify-center text-xs rounded-full bg-primary-foreground/20 font-bold">
                    {getActiveFilterCount()}
                  </span>
                )}
              </Button>
            </div>

            {/* Quick filter chips */}
            <div className="flex items-center gap-2 mt-2.5 overflow-x-auto pb-0.5 max-w-5xl mx-auto lg:mx-0">
              {(["Today", "This Week"] as const).map((label) => {
                const val = label === "Today" ? "today" : "week";
                const active = filters.dateRange === val;
                return (
                  <button
                    key={label}
                    onClick={() => handleFiltersChange({ ...filters, dateRange: active ? "all" : val as "today" | "week" })}
                    className={cn(
                      "flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-all whitespace-nowrap",
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
              {(["Morning", "Night"] as const).map((label) => {
                const val = label.toLowerCase() as "morning" | "night";
                const active = filters.shiftTime === val;
                return (
                  <button
                    key={label}
                    onClick={() => handleFiltersChange({ ...filters, shiftTime: active ? "all" : val })}
                    className={cn(
                      "flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-all whitespace-nowrap",
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    {label === "Morning" ? "🌅 " : "🌙 "}{label}
                  </button>
                );
              })}
              {["Emergency", "ICU", "Surgery", "Pediatrics"].map((dept) => {
                const deptKey = dept === "ICU" ? "Intensive Care Unit (ICU)" : dept;
                const active = filters.departments.includes(deptKey);
                return (
                  <button
                    key={dept}
                    onClick={() => {
                      const updated = active
                        ? filters.departments.filter(d => d !== deptKey)
                        : [...filters.departments, deptKey];
                      handleFiltersChange({ ...filters, departments: updated });
                    }}
                    className={cn(
                      "flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-all whitespace-nowrap",
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    {dept}
                  </button>
                );
              })}
              {getActiveFilterCount() > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="flex-shrink-0 flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full border border-destructive/40 text-destructive hover:bg-destructive/5 transition-all whitespace-nowrap"
                >
                  <X className="h-3 w-3" />
                  Clear all
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── Content ── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <div className="relative">
              <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
            </div>
            <p className="text-sm text-muted-foreground animate-pulse">Finding shifts near you…</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <EmptyState
            hasFilters={!!(searchTerm || getActiveFilterCount() > 0)}
            onClearSearch={() => setSearchTerm("")}
            onClearFilters={handleResetFilters}
            searchTerm={searchTerm}
            activeFilterCount={getActiveFilterCount()}
            onNavigate={() => navigate("/auth")}
          />
        ) : (
          <div className="flex flex-col lg:flex-row" style={{ height: "calc(100vh - 210px)" }}>
            {/* Left — Job List */}
            <div className="w-full lg:w-[420px] xl:w-[460px] flex-shrink-0 border-r border-border bg-card overflow-hidden flex flex-col">
              {/* List header */}
              <div className="px-4 py-3 border-b border-border flex-shrink-0 flex items-center justify-between bg-card">
                <h2 className="text-sm font-semibold text-foreground">
                  {filteredJobs.length} {filteredJobs.length === 1 ? "shift" : "shifts"} found
                </h2>
                {locationState === "granted" && (
                  <span className="flex items-center gap-1 text-xs text-secondary font-medium">
                    <MapPin className="h-3 w-3" />
                    Nearest first
                  </span>
                )}
              </div>

              {/* Scrollable list */}
              <div className="flex-1 overflow-y-auto">
                {filteredJobs.map((job, idx) => (
                  <div key={job.id}>
                    {/* Section divider: first nearby vs. farther */}
                    {locationState === "granted" && idx === 0 && (
                      <div className="px-4 py-2 bg-secondary/5 border-b border-secondary/20">
                        <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> Closest to you
                        </span>
                      </div>
                    )}
                    <JobListItem
                      job={job}
                      isSelected={selectedJob?.id === job.id}
                      onClick={() => setSelectedJob(job)}
                      userLocation={userLocation}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Right — Job Details (desktop) */}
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
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <Briefcase className="mx-auto h-16 w-16 text-muted-foreground/30 mb-4" />
                    <p className="text-base text-foreground">Select a shift to view details</p>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile details */}
            {selectedJob && (
              <div className="lg:hidden border-t border-border bg-background overflow-y-auto max-h-[60vh]">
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

      {/* ── Filters Modal ── */}
      <Dialog open={showFilters} onOpenChange={setShowFilters}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Filter Shifts</DialogTitle>
            <DialogDescription>Refine your search to find the perfect healthcare shift</DialogDescription>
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
            {getActiveFilterCount() > 0 && (
              <Button variant="outline" onClick={handleResetFilters}>Reset</Button>
            )}
            <Button onClick={() => setShowFilters(false)}>Apply</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Empty State Component ──
function EmptyState({
  hasFilters,
  onClearSearch,
  onClearFilters,
  searchTerm,
  activeFilterCount,
  onNavigate,
}: {
  hasFilters: boolean;
  onClearSearch: () => void;
  onClearFilters: () => void;
  searchTerm: string;
  activeFilterCount: number;
  onNavigate: () => void;
}) {
  return (
    <div className="container mx-auto px-4 md:px-6">
      <div className="max-w-lg mx-auto text-center py-24">
        <div className="relative inline-flex mb-6">
          <div className="h-20 w-20 rounded-2xl bg-muted flex items-center justify-center">
            <Briefcase className="h-10 w-10 text-muted-foreground/50" strokeWidth={1.5} />
          </div>
        </div>

        {hasFilters ? (
          <>
            <h3 className="text-xl font-bold text-foreground mb-2">No shifts match your search</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Try broadening your search or adjusting your filters.
            </p>
            <div className="flex gap-2 justify-center flex-wrap">
              {searchTerm && (
                <Button variant="outline" onClick={onClearSearch}>Clear search</Button>
              )}
              {activeFilterCount > 0 && (
                <Button variant="outline" onClick={onClearFilters}>Clear filters</Button>
              )}
            </div>
          </>
        ) : (
          <>
            <h3 className="text-xl font-bold text-foreground mb-2">Shifts are filling up fast</h3>
            <p className="text-sm text-muted-foreground mb-8 max-w-sm mx-auto">
              New high-paying, flexible shifts are posted daily. Sign up free to get notified the moment one opens near you.
            </p>

            {/* Trust signals */}
            <div className="flex justify-center gap-6 mb-8 text-xs text-muted-foreground">
              {["Free to join", "No commission", "Instant apply"].map((t) => (
                <div key={t} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-secondary inline-block" />
                  {t}
                </div>
              ))}
            </div>

            <Button size="lg" onClick={onNavigate} className="w-full sm:w-auto shadow-md">
              Get notified — it's free
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
