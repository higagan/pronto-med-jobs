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
import { Clock, DollarSign, Loader2, MapPin, ShieldCheck } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import GoogleLocationAutocomplete from "@/components/ui/google-location-autocomplete";
import { Badge } from "@/components/ui/badge";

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
  const [isUsingDefaultLocation, setIsUsingDefaultLocation] = useState(false);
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

        const hasDefaultCoordinates = !!data.latitude && !!data.longitude;

        setLocation({
          address: addressParts || "",
          latitude: data.latitude,
          longitude: data.longitude,
        });

        setIsUsingDefaultLocation(!!addressParts && hasDefaultCoordinates);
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
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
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
          <div className="flex items-center justify-between gap-3">
            <DialogTitle>Post a shift</DialogTitle>
            <Badge variant="verified" className="hidden sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secure platform
            </Badge>
          </div>
          <DialogDescription>
            Add the essentials (role, time, pay). You can always edit later.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pr-1">
          <div className="space-y-6">
            {/* Core details */}
            <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Core details</h3>
                  <p className="text-sm text-muted-foreground">What role, where, and when?</p>
                </div>
                <Badge variant="neutral" className="hidden md:inline-flex">
                  <Clock className="h-3.5 w-3.5" />
                  ~2 min
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Job title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. ER Nurse (RN)"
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

              <div className="mt-4">
                {/* Google Maps Location Autocomplete with GPS capture */}
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="text-sm font-medium text-foreground flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    Hospital location *
                  </div>
                  {isUsingDefaultLocation && (
                    <Badge variant="info" className="hidden sm:inline-flex">
                      Using profile location
                    </Badge>
                  )}
                </div>
                <GoogleLocationAutocomplete
                  value={location}
                  onChange={(next) => {
                    setLocation(next);
                    setIsUsingDefaultLocation(false);
                  }}
                  label="Hospital Location (for proximity search)"
                  required
                  placeholder="Search for hospital address..."
                />
                <p className="text-xs text-muted-foreground mt-2">
                  We use GPS coordinates to show this shift to nearby professionals.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="shift_date">Shift date *</Label>
                  <Input
                    id="shift_date"
                    type="date"
                    value={formData.shift_date}
                    onChange={(e) => setFormData({ ...formData, shift_date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="shift_start_time">Start time *</Label>
                  <Input
                    id="shift_start_time"
                    type="time"
                    value={formData.shift_start_time}
                    onChange={(e) => setFormData({ ...formData, shift_start_time: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="shift_end_time">End time *</Label>
                  <Input
                    id="shift_end_time"
                    type="time"
                    value={formData.shift_end_time}
                    onChange={(e) => setFormData({ ...formData, shift_end_time: e.target.value })}
                    required
                  />
                </div>
              </div>
            </section>

            {/* Requirements + pay */}
            <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-foreground">Requirements & pay</h3>
                <p className="text-sm text-muted-foreground">Help the right candidates self-select.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="required_specialization">Required specialization *</Label>
                  <Select
                    value={formData.required_specialization}
                    onValueChange={(value) => setFormData({ ...formData, required_specialization: value })}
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
                  <Label htmlFor="compensation">Pay rate (₹/hour) *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="compensation"
                      type="number"
                      step="0.01"
                      value={formData.compensation}
                      onChange={(e) => setFormData({ ...formData, compensation: e.target.value })}
                      placeholder="e.g. 5000"
                      required
                      className="pl-9"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Clear pay rates increase qualified applications.
                  </p>
                </div>
              </div>
            </section>

            {/* Notes */}
            <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-foreground">Shift notes</h3>
                <p className="text-sm text-muted-foreground">Optional, but helps reduce back-and-forth.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Unit details, required certifications, dress code, reporting instructions…"
                  rows={4}
                />
              </div>
            </section>
          </div>
        </form>

        {/* Sticky footer actions */}
        <div className="pt-4 mt-4 border-t border-border flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground hidden sm:block">
            <span className="font-medium text-foreground">Tip:</span> The essentials are role, date/time, and pay.
          </p>
          <div className="flex justify-end gap-3 w-full sm:w-auto">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1 sm:flex-none">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1 sm:flex-none">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Post shift
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
