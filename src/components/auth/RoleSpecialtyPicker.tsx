import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  HEALTHCARE_ROLE_CATEGORIES,
  SPECIALTIES_BY_ROLE,
  type HealthcareRoleCategory,
} from "@/lib/healthcare-roles";

/** A professional's role, then the specialties that belong to it. */
export function RoleSpecialtyPicker({
  role,
  specialty,
  onChange,
}: {
  role: HealthcareRoleCategory | "";
  specialty: string;
  onChange: (role: HealthcareRoleCategory, specialty: string) => void;
}) {
  const options = role ? SPECIALTIES_BY_ROLE[role] : [];

  // Radix Select reports "" when its options change after its value; ignore it.
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="professional-role">I am a</Label>
        <Select
          value={role}
          onValueChange={(next) => {
            if (!next) return;
            const list = SPECIALTIES_BY_ROLE[next as HealthcareRoleCategory];
            onChange(next as HealthcareRoleCategory, list.length === 1 ? list[0] : "");
          }}
        >
          <SelectTrigger id="professional-role" className="h-11">
            <SelectValue placeholder="Select your role" />
          </SelectTrigger>
          <SelectContent>
            {HEALTHCARE_ROLE_CATEGORIES.map((r) => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="professional-specialty">Specialty</Label>
        <Select
          key={role}
          value={specialty}
          onValueChange={(next) => next && role && onChange(role, next)}
          disabled={!role}
        >
          <SelectTrigger id="professional-specialty" className="h-11">
            <SelectValue placeholder={role ? "Select your specialty" : "Pick your role first"} />
          </SelectTrigger>
          <SelectContent>
            {options.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
