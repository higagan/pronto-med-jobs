import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { MapPin, Loader2, LocateFixed } from "lucide-react";

interface GoogleLocationAutocompleteProps {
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

/**
 * NOTE: Kept the component name for backwards compatibility.
 * This no longer uses Google Maps (avoids BillingNotEnabledMapError).
 * It geocodes the typed address via Supabase Edge Function `geocode-address`.
 */
export default function GoogleLocationAutocomplete({
  value,
  onChange,
  label = "Hospital Location",
  required = false,
  placeholder = "Enter hospital address...",
}: GoogleLocationAutocompleteProps) {
  const [address, setAddress] = useState(value?.address || "");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [error, setError] = useState<string>("");

  const hasCoords = useMemo(
    () => typeof value?.latitude === "number" && typeof value?.longitude === "number",
    [value?.latitude, value?.longitude]
  );

  // Sync external value changes
  useEffect(() => {
    if (value?.address !== undefined && value.address !== address) {
      setAddress(value.address || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.address]);

  const geocode = async (rawAddress?: string) => {
    const target = (rawAddress ?? address).trim();
    if (!target) return;

    setIsGeocoding(true);
    setError("");

    try {
      const { data, error: fnError } = await supabase.functions.invoke("geocode-address", {
        body: { address: target },
      });

      if (fnError) throw fnError;

      if (data?.error) {
        setError(data.error);
        onChange({ address: target, latitude: null, longitude: null });
        return;
      }

      const nextAddress = data?.display_name || target;
      const lat = typeof data?.lat === "number" ? data.lat : Number(data?.lat);
      const lng = typeof data?.lng === "number" ? data.lng : Number(data?.lng);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setError('Could not find location, try "Apollo Hospital Bannerghatta, Bangalore"');
        onChange({ address: nextAddress, latitude: null, longitude: null });
        return;
      }

      setAddress(nextAddress);
      onChange({ address: nextAddress, latitude: lat, longitude: lng });
    } catch (e) {
      console.error("Geocoding failed:", e);
      setError('Could not find location, try "Apollo Hospital Bannerghatta, Bangalore"');
      onChange({ address: target, latitude: null, longitude: null });
    } finally {
      setIsGeocoding(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="location">
        {label} {required && "*"}
      </Label>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="location"
            value={address}
            onChange={(e) => {
              const next = e.target.value;
              setAddress(next);
              setError("");
              onChange({ address: next, latitude: null, longitude: null });
            }}
            onBlur={() => {
              // Only auto-geocode if we don't already have coords
              if (!hasCoords) void geocode();
            }}
            placeholder={placeholder}
            required={required}
            className="pl-10"
          />
          {isGeocoding && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => geocode()}
          disabled={isGeocoding || !address.trim()}
          className="shrink-0"
        >
          {isGeocoding ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
          <span className="sr-only">Get GPS coordinates</span>
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {hasCoords && value?.latitude != null && value?.longitude != null && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          GPS coordinates captured: {value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}
        </p>
      )}

      {!hasCoords && !error && (
        <p className="text-xs text-muted-foreground">Type an address and we’ll fetch GPS coordinates.</p>
      )}
    </div>
  );
}
