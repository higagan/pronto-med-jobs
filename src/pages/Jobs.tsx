import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, Search, ArrowLeft, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import JobCard from "@/components/dashboard/JobCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
  const [locationDetected, setLocationDetected] = useState(false);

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
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Reverse geocode using OpenStreetMap Nominatim API (free, no API key needed)
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await response.json();
          
          // Extract city from response
          const city = data.address?.city || 
                      data.address?.town || 
                      data.address?.village || 
                      data.address?.state_district;
          
          if (city) {
            setUserCity(city);
          }
        } catch (error) {
          console.error("Error reverse geocoding:", error);
        }
      },
      (error) => {
        console.log("Location access denied or unavailable:", error);
      }
    );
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
          job.hospital_profiles.hospital_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by city
    if (selectedCity !== "all") {
      filtered = filtered.filter(
        (job) => job.hospital_profiles.city === selectedCity
      );
    }

    setFilteredJobs(filtered);
  }, [searchTerm, selectedCity, jobs]);

  const fetchJobs = async () => {
    try {
      const { data, error } = await supabase
        .from("job_posts")
        .select(`
          *,
          hospital_profiles (
            hospital_name,
            city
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
      <header className="bg-card shadow-sm border-b">
        <div className="container mx-auto px-6 py-6 md:py-8">
          <div className="flex items-center gap-4 md:gap-6">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="rounded-full">
              <ArrowLeft className="h-5 w-5" strokeWidth={2} />
            </Button>
            <div className="space-y-1">
              <h1 className="text-3xl md:text-4xl font-bold text-foreground">Browse Healthcare Jobs</h1>
              <p className="text-base text-muted-foreground">Find your next temporary shift opportunity</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-10 md:py-12">
        {/* Search and Filter Bar */}
        <div className="mb-10 md:mb-12">
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="relative">
              <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" strokeWidth={2} />
              <Input
                type="text"
                placeholder="Search by job title, department, specialization, or hospital..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-14 h-14 text-base rounded-2xl border-2 focus-visible:ring-2 focus-visible:ring-primary shadow-sm"
              />
            </div>
            
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground flex-shrink-0" strokeWidth={2} />
              <Select value={selectedCity} onValueChange={setSelectedCity}>
                <SelectTrigger className="h-12 text-base rounded-xl border-2">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                      {userCity && city.toLowerCase() === userCity.toLowerCase() && " (Near you)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {userCity && selectedCity !== "all" && (
              <p className="text-sm text-muted-foreground text-center">
                Showing jobs near {userCity}
              </p>
            )}
          </div>
          
          <div className="text-center mt-5">
            <p className="text-base text-muted-foreground">
              Want to apply? <Button variant="link" onClick={() => navigate("/auth")} className="p-0 text-base font-semibold">Sign up now</Button>
            </p>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-8">
          <h2 className="text-2xl md:text-3xl font-bold">
            {filteredJobs.length} {filteredJobs.length === 1 ? "Position" : "Positions"} Available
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
                    setSelectedCity("all");
                  }} 
                  size="lg"
                >
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {filteredJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isHospital={false}
                onUpdate={fetchJobs}
                showLoginPrompt={true}
              />
            ))}
          </div>
        )}
      </main>

      {/* CTA Footer */}
      <section className="bg-gradient-to-br from-accent to-muted border-t mt-20">
        <div className="container mx-auto px-6 py-16 md:py-20 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-5">Ready to Apply?</h2>
          <p className="text-base md:text-lg text-foreground/80 mb-8 max-w-2xl mx-auto leading-relaxed">
            Create your free account to apply for positions and manage your applications all in one place.
          </p>
          <Button size="lg" onClick={() => navigate("/auth")} className="shadow-lg">
            Sign Up Now
          </Button>
        </div>
      </section>
    </div>
  );
}
