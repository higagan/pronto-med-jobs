import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import GoogleLocationAutocomplete from "@/components/ui/google-location-autocomplete";

interface EditHospitalProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  hospitalProfile: any;
}

export default function EditHospitalProfileDialog({
  open,
  onOpenChange,
  onSuccess,
  hospitalProfile,
}: EditHospitalProfileDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{
    address: string;
    latitude: number | null;
    longitude: number | null;
  }>({
    address: "",
    latitude: null,
    longitude: null,
  });

  const [formData, setFormData] = useState({
    hospital_name: "",
    city: "",
    state: "",
    description: "",
  });

  // Load hospital profile data when dialog opens
  useEffect(() => {
    if (open && hospitalProfile) {
      setFormData({
        hospital_name: hospitalProfile.hospital_name || "",
        city: hospitalProfile.city || "",
        state: hospitalProfile.state || "",
        description: hospitalProfile.description || "",
      });

      const addressParts = [
        hospitalProfile.address,
        hospitalProfile.city,
        hospitalProfile.state,
      ]
        .filter(Boolean)
        .join(", ");

      setLocation({
        address: addressParts || hospitalProfile.address || "",
        latitude: hospitalProfile.latitude,
        longitude: hospitalProfile.longitude,
      });
    }
  }, [open, hospitalProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.hospital_name.trim()) {
      toast({
        title: "Hospital Name Required",
        description: "Please enter your hospital name.",
        variant: "destructive",
      });
      return;
    }

    if (!location.latitude || !location.longitude) {
      toast({
        title: "Location Required",
        description: "Please select a valid location with GPS coordinates.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from("hospital_profiles")
        .update({
          hospital_name: formData.hospital_name,
          address: location.address,
          city: formData.city,
          state: formData.state,
          description: formData.description,
          latitude: location.latitude,
          longitude: location.longitude,
        })
        .eq("id", hospitalProfile.id);

      if (error) throw error;

      toast({
        title: "Profile Updated",
        description: "Your hospital profile has been successfully updated.",
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        onPointerDownOutside={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest(".pac-container")) e.preventDefault();
        }}
        onInteractOutside={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest(".pac-container")) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Edit Hospital Profile</DialogTitle>
          <DialogDescription>
            Update your hospital information. All fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="hospital_name">Hospital Name *</Label>
            <Input
              id="hospital_name"
              value={formData.hospital_name}
              onChange={(e) =>
                setFormData({ ...formData, hospital_name: e.target.value })
              }
              placeholder="Enter hospital name"
              required
            />
          </div>

          <GoogleLocationAutocomplete
            value={location}
            onChange={(next) => {
              setLocation(next);
              if (next.city) setFormData((prev) => ({ ...prev, city: next.city! }));
              if (next.state) setFormData((prev) => ({ ...prev, state: next.state! }));
            }}
            label="Hospital Address *"
            required
            placeholder="Search for hospital address..."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="e.g. Bengaluru"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="e.g. Karnataka"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Brief description of your hospital"
              rows={4}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
