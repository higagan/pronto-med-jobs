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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import GoogleLocationAutocomplete from "@/components/ui/google-location-autocomplete";

const DEPARTMENTS = [
  "Emergency",
  "Intensive Care Unit (ICU)",
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Obstetrics & Gynecology",
  "Orthopedics",
  "Surgery",
  "Anesthesiology",
  "Radiology",
  "Pathology",
  "General Medicine",
  "Psychiatry",
  "Dermatology",
  "Oncology",
  "Other"
];

const SPECIALIZATIONS = [
  "Registered Nurse (RN)",
  "Licensed Practical Nurse (LPN)",
  "Nurse Practitioner (NP)",
  "Physician Assistant (PA)",
  "Medical Doctor (MD)",
  "Emergency Medicine Physician",
  "Anesthesiologist",
  "Cardiologist",
  "Neurologist",
  "Pediatrician",
  "Surgeon",
  "Radiologist",
  "Medical Technologist",
  "Respiratory Therapist",
  "Physical Therapist",
  "Occupational Therapist",
  "Pharmacist",
  "Ayurvedic Practitioner",
  "Other"
];

interface PostJobDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  hospitalId: string;
}

export default function PostJobDialog({
  open,
  onOpenChange,
  onSuccess,
  hospitalId,
}: PostJobDialogProps) {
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
    title: "",
    department: "",
    description: "",
    shift_date: "",
    shift_start_time: "",
    shift_end_time: "",
    required_specialization: "",
    compensation: "",
  });

  // Fetch hospital's current location when dialog opens
  useEffect(() => {
    if (open && hospitalId) {
      fetchHospitalLocation();
    }
  }, [open, hospitalId]);

  const fetchHospitalLocation = async () => {
    try {
      const { data, error } = await supabase
        .from("hospital_profiles")
        .select("address, city, state, latitude, longitude")
        .eq("id", hospitalId)
        .single();

      if (error) throw error;

      if (data) {
        const addressParts = [data.address, data.city, data.state]
          .filter(Boolean)
          .join(", ");
        
        setLocation({
          address: addressParts || "",
          latitude: data.latitude,
          longitude: data.longitude,
        });
      }
    } catch (error) {
      console.error("Error fetching hospital location:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate location
    if (!location.latitude || !location.longitude) {
      toast({
        title: "Location Required",
        description: "Please select a valid location with GPS coordinates for proximity search to work.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // First, update hospital profile with location coordinates
      const { error: profileError } = await supabase
        .from("hospital_profiles")
        .update({
          address: location.address,
          latitude: location.latitude,
          longitude: location.longitude,
        })
        .eq("id", hospitalId);

      if (profileError) throw profileError;

      // Then create the job post
      const { error } = await supabase.from("job_posts").insert({
        hospital_id: hospitalId,
        title: formData.title,
        department: formData.department,
        description: formData.description,
        shift_date: formData.shift_date,
        shift_start_time: formData.shift_start_time,
        shift_end_time: formData.shift_end_time,
        required_specialization: formData.required_specialization,
        compensation: parseFloat(formData.compensation),
      });

      if (error) throw error;

      // Reset form
      setFormData({
        title: "",
        department: "",
        description: "",
        shift_date: "",
        shift_start_time: "",
        shift_end_time: "",
        required_specialization: "",
        compensation: "",
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to post job",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Fill Your Shifts in Under 60 Minutes</DialogTitle>
          <DialogDescription>
            Post your open shift and connect with pre-vetted healthcare professionals instantly. Get immediate responses from qualified candidates.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Job Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Emergency Room Nurse"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department *</Label>
              <Select
                value={formData.department}
                onValueChange={(value) => setFormData({ ...formData, department: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Job Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the role, responsibilities, and requirements"
              rows={4}
              required
            />
          </div>

          {/* Google Maps Location Autocomplete with GPS capture */}
          <GoogleLocationAutocomplete
            value={location}
            onChange={setLocation}
            label="Hospital Location (for proximity search)"
            required
            placeholder="Search for hospital address..."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="shift_date">Shift Date *</Label>
              <Input
                id="shift_date"
                type="date"
                value={formData.shift_date}
                onChange={(e) => setFormData({ ...formData, shift_date: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="shift_start_time">Start Time *</Label>
              <Input
                id="shift_start_time"
                type="time"
                value={formData.shift_start_time}
                onChange={(e) =>
                  setFormData({ ...formData, shift_start_time: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="shift_end_time">End Time *</Label>
              <Input
                id="shift_end_time"
                type="time"
                value={formData.shift_end_time}
                onChange={(e) => setFormData({ ...formData, shift_end_time: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="required_specialization">Required Specialization *</Label>
              <Select
                value={formData.required_specialization}
                onValueChange={(value) =>
                  setFormData({ ...formData, required_specialization: value })
                }
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select specialization" />
                </SelectTrigger>
                <SelectContent>
                  {SPECIALIZATIONS.map((spec) => (
                    <SelectItem key={spec} value={spec}>
                      {spec}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="compensation">Compensation (₹) *</Label>
              <Input
                id="compensation"
                type="number"
                step="0.01"
                value={formData.compensation}
                onChange={(e) => setFormData({ ...formData, compensation: e.target.value })}
                placeholder="e.g. 5000.00"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Fill Your Shifts in Under 60 Minutes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
