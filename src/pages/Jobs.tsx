import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, Search, ArrowLeft, Navigation, Filter, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import JobCard from "@/components/dashboard/JobCard";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  };
}

export default function Jobs() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState<string>("all");
  const [cities, setCities] = useState<string[]>([]);
  const [userCity, setUserCity] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationDetected, setLocationDetected] = useState(false);
  const [distanceFilter, setDistanceFilter] = useState<number[]>([10]); // km - Default to 10km for GPS-first search
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchJobs();
    detectUserLocation();
  }, []);

  // Auto-select user's city once jobs are loaded and location is detected
  useEffect(() => {
    if (userCity && cities.length > 0 && !locationDetected) {
      // Check if user's city exists in available cities
      const matchingCity = cities.find(
        city => city.toLowerCase() === userCity.toLowerCase()
      );
      if (matchingCity) {
        setSelectedCity(matchingCity);
      }
      setLocationDetected(true);
    }
  }, [userCity, cities, locationDetected]);

  const detectUserLocation = async () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not available",
        description: "Your browser doesn't support location services.",
        variant: "destructive",
      });
      return;
    }

    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Store GPS coordinates for distance calculation
        setUserLocation({ latitude, longitude });
        
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await response.json();
          
          const city = data.address?.city || 
                      data.address?.town || 
                      data.address?.village || 
                      data.address?.state_district;
          
          if (city) {
            setUserCity(city);
            setLocationDetected(true);
            toast({
              title: "Location detected",
              description: `Showing jobs within ${distanceFilter[0]} km of ${city}`,
            });
          }
        } catch (error) {
          console.error("Error reverse geocoding:", error);
          toast({
            title: "Location error",
            description: "Unable to detect your location. Please select manually.",
            variant: "destructive",
          });
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (error) => {
        console.log("Location access denied:", error);
        toast({
          title: "Location access denied",
          description: "Please enable location access or select a city manually.",
          variant: "destructive",
        });
        setIsDetectingLocation(false);
      }
    );
  };

  const handleUseMyLocation = () => {
    detectUserLocation();
  };

  useEffect(() => {
    let filtered = jobs;

    // Filter by search term (including city search)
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

    // Filter by detected city location
    if (userCity && locationDetected) {
      filtered = filtered.filter(
        (job) => job.hospital_profiles.city?.toLowerCase() === userCity.toLowerCase()
      );
    }

    setFilteredJobs(filtered);
  }, [searchTerm, jobs, userCity, locationDetected]);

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

      // Extract unique cities
      const uniqueCities = Array.from(
        new Set(
          (data || [])
            .map((job) => job.hospital_profiles.city)
            .filter(Boolean)
        )
      ).sort();
      setCities(uniqueCities);
    } catch (error) {
      console.error("Error fetching jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 md:px-6 py-4 md:py-6">
          <div className="flex items-center gap-3 md:gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="rounded-full flex-shrink-0">
              <ArrowLeft className="h-5 w-5" strokeWidth={2} />
            </Button>
            <div className="space-y-0.5">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">Find Your Next Shift</h1>
              <p className="text-sm text-muted-foreground hidden md:block">Browse available locum opportunities</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 md:px-6 py-6 md:py-10">
        {/* Simplified Search Bar */}
        <div className="mb-8 md:mb-10">
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Primary Search Row */}
            <div className="flex gap-2 md:gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" strokeWidth={2} />
                <Input
                  type="text"
                  placeholder="Search specialty, facility, or city..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 pr-12 h-12 md:h-14 text-base rounded-xl border-2 focus-visible:ring-2 focus-visible:ring-primary shadow-sm"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowFilters(true)}
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-10 w-10 rounded-lg"
                >
                  <Filter className="h-5 w-5" strokeWidth={2} />
                </Button>
              </div>
              
              <Button
                variant={locationDetected && userCity ? "default" : "outline"}
                onClick={handleUseMyLocation}
                disabled={isDetectingLocation}
                className="h-12 md:h-14 rounded-xl border-2 font-semibold px-4 md:px-6 whitespace-nowrap flex-shrink-0"
              >
                <Navigation className={`h-4 w-4 mr-2 ${isDetectingLocation ? 'animate-spin' : ''}`} strokeWidth={2} />
                <span className="hidden sm:inline">{isDetectingLocation ? "Detecting..." : locationDetected && userCity ? userCity : "Near Me"}</span>
                <span className="sm:hidden">{isDetectingLocation ? "..." : "Near Me"}</span>
              </Button>
            </div>

            {/* Active Location Filter Display - GPS-First Prominence */}
            {locationDetected && userCity && (
              <div className="bg-primary/5 rounded-xl p-4 border-2 border-primary/20 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Navigation className="h-5 w-5 text-primary" strokeWidth={2} />
                    <span className="text-sm font-bold text-primary">{userCity}, {distanceFilter[0]} km Radius</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                  onClick={() => {
                    setUserCity(null);
                    setUserLocation(null);
                    setLocationDetected(false);
                  }}
                    className="h-8 px-2 hover:bg-destructive/10"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">Adjust Search Radius</label>
                    <span className="text-xs text-foreground font-bold">{distanceFilter[0]} km</span>
                  </div>
                  <Slider
                    value={distanceFilter}
                    onValueChange={setDistanceFilter}
                    min={5}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>
              </div>
            )}
          </div>
          
          <div className="text-center mt-6">
            <p className="text-sm text-muted-foreground">
              Ready to apply? <Button variant="link" onClick={() => navigate("/auth")} className="p-0 text-sm font-semibold h-auto">Sign up now</Button>
            </p>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-6 md:mb-8">
          <h2 className="text-xl md:text-2xl font-bold text-center md:text-left">
            {filteredJobs.length} {filteredJobs.length === 1 ? "Shift" : "Shifts"} Available
          </h2>
        </div>

        {/* Job Listings */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-14 w-14 border-b-4 border-primary"></div>
            <p className="text-base text-muted-foreground mt-6 font-medium">Loading opportunities...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <Card className="shadow-lg">
            <CardContent className="pt-6 text-center py-20">
              <Briefcase className="mx-auto h-20 w-20 text-muted-foreground mb-6" strokeWidth={1.5} />
              <h3 className="text-2xl font-bold mb-3">
                {searchTerm || selectedCity !== "all" ? "No jobs match your filters" : "No job postings available"}
              </h3>
              <p className="text-base text-muted-foreground mb-8 max-w-md mx-auto">
                {searchTerm || selectedCity !== "all" ? "Try adjusting your search terms or location" : "Check back soon for new opportunities"}
              </p>
              {(searchTerm || selectedCity !== "all") && (
              <Button 
                  variant="outline" 
                onClick={() => {
                  setSearchTerm("");
                  setUserCity(null);
                  setUserLocation(null);
                  setLocationDetected(false);
                }}
                  size="lg"
                >
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {filteredJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isHospital={false}
                onUpdate={fetchJobs}
                showLoginPrompt={true}
                userLocation={userLocation}
              />
            ))}
          </div>
        )}
      </main>

      {/* Advanced Filters Modal */}
      <Dialog open={showFilters} onOpenChange={setShowFilters}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Advanced Filters</DialogTitle>
            <DialogDescription>
              More filtering options coming soon
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground text-center">
              Advanced filters for date range, shift time, specialization, and pay rate will be available in a future update.
            </p>
            <Button onClick={() => setShowFilters(false)} className="w-full">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* CTA Footer */}
      <section className="bg-gradient-to-br from-accent to-muted border-t mt-16 md:mt-20">
        <div className="container mx-auto px-4 md:px-6 py-12 md:py-16 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Ready to Apply?</h2>
          <p className="text-sm md:text-base text-foreground/80 mb-6 md:mb-8 max-w-xl mx-auto">
            Create your free account to apply for shifts and manage your applications.
          </p>
          <Button size="lg" onClick={() => navigate("/auth")} className="shadow-lg w-full sm:w-auto">
            Sign Up Now
          </Button>
        </div>
      </section>
    </div>
  );
}
