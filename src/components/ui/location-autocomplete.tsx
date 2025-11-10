import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LocationAutocompleteProps {
  value?: {
    address: string;
    latitude: number | null;
    longitude: number | null;
  };
  onChange: (location: {
    address: string;
    latitude: number | null;
    longitude: number | null;
  }) => void;
  label?: string;
  required?: boolean;
  placeholder?: string;
}

export default function LocationAutocomplete({
  value,
  onChange,
  label = "Hospital Location",
  required = false,
  placeholder = "Enter hospital address...",
}: LocationAutocompleteProps) {
  const [address, setAddress] = useState(value?.address || "");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{
    latitude: number | null;
    longitude: number | null;
  }>({
    latitude: value?.latitude || null,
    longitude: value?.longitude || null,
  });

  // Replace with your Mapbox public token
  const MAPBOX_TOKEN = "YOUR_MAPBOX_PUBLIC_TOKEN_HERE";

  useEffect(() => {
    if (address.length < 3) {
      setSuggestions([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      if (MAPBOX_TOKEN === "YOUR_MAPBOX_PUBLIC_TOKEN_HERE") {
        return; // Don't make API calls without a valid token
      }

      setLoading(true);
      try {
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            address
          )}.json?access_token=${MAPBOX_TOKEN}&country=IN&limit=5`
        );
        const data = await response.json();
        setSuggestions(data.features || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error("Error fetching location suggestions:", error);
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [address]);

  const handleSelectLocation = (suggestion: any) => {
    const [longitude, latitude] = suggestion.center;
    const selectedAddress = suggestion.place_name;

    setAddress(selectedAddress);
    setSelectedLocation({ latitude, longitude });
    setShowSuggestions(false);

    onChange({
      address: selectedAddress,
      latitude,
      longitude,
    });
  };

  const handleManualAddressChange = (newAddress: string) => {
    setAddress(newAddress);
    onChange({
      address: newAddress,
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
    });
  };

  if (MAPBOX_TOKEN === "YOUR_MAPBOX_PUBLIC_TOKEN_HERE") {
    return (
      <div className="space-y-2">
        <Label>{label} {required && "*"}</Label>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Mapbox token not configured. Please add your Mapbox public token to enable location autocomplete.
            Get your free token at{" "}
            <a
              href="https://www.mapbox.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold"
            >
              mapbox.com
            </a>
          </AlertDescription>
        </Alert>
        <Input
          value={address}
          onChange={(e) => handleManualAddressChange(e.target.value)}
          placeholder={placeholder}
          required={required}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="location">{label} {required && "*"}</Label>
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id="location"
          value={address}
          onChange={(e) => handleManualAddressChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="pl-10"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Location suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-card border rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              type="button"
              onClick={() => handleSelectLocation(suggestion)}
              className="w-full px-4 py-3 text-left hover:bg-accent transition-colors flex items-start gap-3 border-b last:border-b-0"
            >
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{suggestion.text}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {suggestion.place_name}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Show coordinates if location is selected */}
      {selectedLocation.latitude && selectedLocation.longitude && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          Location captured: {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
        </p>
      )}
    </div>
  );
}
