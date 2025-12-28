import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, Clock, IndianRupee, Loader2, LocateFixed, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";

interface NearbyPosting {
  id: string;
  title: string;
  department: string;
  description: string;
  shift_date: string;
  shift_start_time: string;
  shift_end_time: string;
  compensation: number | null;
  required_specialization: string;
  hospital: {
    id: string;
    hospital_name: string;
    address: string;
    city: string;
    state: string;
    latitude: number;
    longitude: number;
  };
  distance_km: number;
}

export function DoctorDiscoveryList() {
  const [postings, setPostings] = useState<NearbyPosting[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState("");

  // Default to Bangalore center
  const defaultLocation = { lat: 12.9716, lng: 77.5946 };

  const fetchNearbyPostings = async (lat: number, lng: number) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('staff-nearby-postings', {
        body: { lat, lng, radius_km: 50 }
      });

      if (error) throw error;

      if (data.error) {
        toast.error(data.error);
        return;
      }

      setPostings(data.postings || []);
    } catch (err) {
      console.error("Fetch error:", err);
      toast.error("Failed to load nearby postings");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      return;
    }

    setIsLoading(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setUserLocation(loc);
        toast.success("Location detected!");
        fetchNearbyPostings(loc.lat, loc.lng);
      },
      (error) => {
        setIsLoading(false);
        console.error("Geolocation error:", error);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("Location permission denied. Using Bangalore as default.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("Location unavailable. Using Bangalore as default.");
            break;
          case error.TIMEOUT:
            setLocationError("Location request timed out. Using Bangalore as default.");
            break;
          default:
            setLocationError("Could not get location. Using Bangalore as default.");
        }
        // Fall back to default location
        setUserLocation(defaultLocation);
        fetchNearbyPostings(defaultLocation.lat, defaultLocation.lng);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  };

  const openNavigate = (hospital: NearbyPosting['hospital']) => {
    const url = `https://maps.google.com/?q=${hospital.latitude},${hospital.longitude} (${encodeURIComponent(hospital.hospital_name)})`;
    window.open(url, '_blank');
  };

  // Real-time subscription for new hospitals
  useEffect(() => {
    const channel = supabase
      .channel('hospital-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'hospital_profiles'
        },
        (payload) => {
          console.log('New hospital added:', payload);
          toast.info("New hospital just joined the network!");
          // Refresh postings if we have a location
          if (userLocation) {
            fetchNearbyPostings(userLocation.lat, userLocation.lng);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userLocation]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Find Nearby Shifts</CardTitle>
          <CardDescription>
            Discover healthcare opportunities near you
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button 
            onClick={handleUseMyLocation} 
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed className="mr-2 h-4 w-4" />
            )}
            Use My Location
          </Button>

          {locationError && (
            <p className="text-sm text-muted-foreground text-center">{locationError}</p>
          )}

          {userLocation && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fetchNearbyPostings(userLocation.lat, userLocation.lng)}
                disabled={isLoading}
              >
                <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading && !postings.length && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {!isLoading && userLocation && postings.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center">
            <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No shifts found within 50km</p>
            <p className="text-sm text-muted-foreground mt-1">
              Check back later for new opportunities
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {postings.map((posting) => (
          <Card key={posting.id} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-semibold text-base">{posting.title}</h3>
                  <p className="text-sm text-muted-foreground">{posting.hospital.hospital_name}</p>
                </div>
                <Badge variant="secondary" className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {posting.distance_km}km away
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {format(new Date(posting.shift_date), 'MMM d')} • {posting.shift_start_time.slice(0, 5)} - {posting.shift_end_time.slice(0, 5)}
                  </span>
                </div>
                {posting.compensation && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <IndianRupee className="h-3.5 w-3.5" />
                    <span>₹{posting.compensation.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                <MapPin className="h-3 w-3 flex-shrink-0" />
                <span className="truncate">
                  {posting.hospital.address || `${posting.hospital.city}, ${posting.hospital.state}`}
                </span>
              </div>

              <div className="flex gap-2">
                <Badge variant="outline" className="text-xs">
                  {posting.required_specialization}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {posting.department}
                </Badge>
              </div>

              <Button 
                className="w-full mt-3" 
                variant="outline"
                onClick={() => openNavigate(posting.hospital)}
              >
                <Navigation className="mr-2 h-4 w-4" />
                Navigate
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
