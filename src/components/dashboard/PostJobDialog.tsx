import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/product-analytics";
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
import { Loader2, MapPin } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { isHospitalProfileReadyForPosting } from "@/lib/hospital-profile-readiness";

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
  "Other",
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
  "Other",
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
    hospital_name: string;
  }>({ address: "", latitude: null, longitude: null, hospital_name: "" });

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

  useEffect(() => {
    if (open && hospitalId) fetchHospitalLocation();
  }, [open, hospitalId]);

  const fetchHospitalLocation = async () => {
    try {
      const { data, error } = await supabase
        .from("hospital_profiles")
        .select("hospital_name, address, city, state, latitude, longitude")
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
          hospital_name: data.hospital_name || "",
        });
      }
    } catch (error) {
      console.error("Error fetching hospital location:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate shift date is not in the past
    if (formData.shift_date && new Date(formData.shift_date) < new Date(new Date().toDateString())) {
      toast({
        title: "Invalid shift date",
        description: "Shift date cannot be in the past. Please select a future date.",
        variant: "destructive",
      });
      return;
    }

    if (!isHospitalProfileReadyForPosting(location)) {
      toast({
        title: "Location required",
        description: "Add your hospital address in Settings and pick a location from the dropdown.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { error: profileError } = await supabase
        .from("hospital_profiles")
        .update({
          address: location.address,
          latitude: location.latitude,
          longitude: location.longitude,
        })
        .eq("id", hospitalId);

      if (profileError) throw profileError;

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

      track("job_created", {
        department: formData.department,
        specialization: formData.required_specialization,
        compensation: formData.compensation,
        shiftDate: formData.shift_date,
      });
      track("job_published", {
        department: formData.department,
      });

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
        description: error.message || "Failed to post shift",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-xl max-h-[92vh] overflow-hidden flex flex-col"
        onPointerDownOutside={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest(".pac-container")) e.preventDefault();
        }}
        onInteractOutside={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest(".pac-container")) e.preventDefault();
        }}
      >
        <DialogHeader className="pb-2">
          <DialogTitle className="text-xl">Post a shift</DialogTitle>
          <DialogDescription>
            Fill in the details below — professionals will apply based on this info.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="space-y-5 pb-2">

            {/* Job title — full width, prominent */}
            <div className="space-y-2">
              <Label htmlFor="title" className="text-sm font-medium">Job title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Emergency Room Nurse (RN)"
                required
                className="h-11 text-base"
              />
            </div>

            {/* Department + Specialization */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department" className="text-sm font-medium">Department *</Label>
                <Select
                  value={formData.department}
                  onValueChange={(value) => setFormData({ ...formData, department: value })}
                  required
                >
                  <SelectTrigger className="h-11">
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

              <div className="space-y-2">
                <Label htmlFor="required_specialization" className="text-sm font-medium">Specialization *</Label>
                <Select
                  value={formData.required_specialization}
                  onValueChange={(value) =>
                    setFormData({ ...formData, required_specialization: value })
                  }
                  required
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select role" />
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
            </div>

            {/* Date + Times */}
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="shift_date" className="text-sm font-medium">Shift date *</Label>
                <Input
                  id="shift_date"
                  type="date"
                  value={formData.shift_date}
                  onChange={(e) => setFormData({ ...formData, shift_date: e.target.value })}
                  min={new Date().toISOString().split("T")[0]}
                  required
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="shift_start_time" className="text-sm font-medium">Start time *</Label>
                <Input
                  id="shift_start_time"
                  type="time"
                  value={formData.shift_start_time}
                  onChange={(e) =>
                    setFormData({ ...formData, shift_start_time: e.target.value })
                  }
                  required
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="shift_end_time" className="text-sm font-medium">End time *</Label>
                <Input
                  id="shift_end_time"
                  type="time"
                  value={formData.shift_end_time}
                  onChange={(e) =>
                    setFormData({ ...formData, shift_end_time: e.target.value })
                  }
                  required
                  className="h-11"
                />
              </div>
            </div>

            {/* Pay rate — full width for emphasis */}
            <div className="space-y-2">
              <Label htmlFor="compensation" className="text-sm font-medium">Pay rate *</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                  ₹/hr
                </span>
                <Input
                  id="compensation"
                  type="number"
                  step="0.01"
                  value={formData.compensation}
                  onChange={(e) =>
                    setFormData({ ...formData, compensation: e.target.value })
                  }
                  placeholder="5000"
                  required
                  className="h-11 pl-12 text-base font-semibold"
                />
              </div>
              <p className="text-xs text-muted-foreground">Shifts with clear pay rates get significantly more applications.</p>
            </div>

            {/* Location — auto from profile */}
            {location.address && (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
                <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground mb-0.5">Location (auto from your profile)</p>
                  <p className="text-sm font-medium text-foreground truncate">{location.address}</p>
                </div>
                <Badge variant="info" className="flex-shrink-0 hidden sm:inline-flex">
                  Auto-filled
                </Badge>
              </div>
            )}

            {/* Notes — optional, compact */}
            <div className="space-y-2">
              <Label htmlFor="description" className="text-sm font-medium">
                Shift notes{" "}
                <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Certifications needed, dress code, unit details, reporting instructions…"
                rows={3}
                className="resize-none"
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="pt-4 border-t border-border flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading} onClick={handleSubmit}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Post shift
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
