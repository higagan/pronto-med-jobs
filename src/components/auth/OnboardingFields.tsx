import { Building2, UserCircle } from "lucide-react";
import { RoleSpecialtyPicker } from "@/components/auth/RoleSpecialtyPicker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OnboardingInput } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const ACCOUNT_TYPES = [
  { value: "professional", label: "Healthcare professional", hint: "Find and apply for shifts", icon: UserCircle },
  { value: "hospital", label: "Hospital or clinic", hint: "Post shifts and find staff", icon: Building2 },
] as const;

/** Account type, then only the details that type needs. Shared by the page and the sheet. */
export function OnboardingFields({
  value,
  onChange,
  lockAccountType = false,
}: {
  value: OnboardingInput;
  onChange: (next: OnboardingInput) => void;
  lockAccountType?: boolean;
}) {
  const set = (patch: Partial<OnboardingInput>) => onChange({ ...value, ...patch });
  const isHospital = value.accountType === "hospital";

  return (
    <>
      {!lockAccountType && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium leading-none mb-2">This account is for a</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {ACCOUNT_TYPES.map(({ value: type, label, hint, icon: Icon }) => {
              const selected = value.accountType === type;
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => !selected && set({ accountType: type, name: "" })}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors",
                    selected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
                  )}
                >
                  <Icon className="h-5 w-5 text-primary mb-1.5" />
                  <span className="block text-sm font-medium text-foreground">{label}</span>
                  <span className="block text-xs text-muted-foreground mt-0.5">{hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="space-y-2">
        <Label htmlFor="onboarding-name">{isHospital ? "Hospital or clinic name" : "Your full name"}</Label>
        <Input
          id="onboarding-name"
          value={value.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder={isHospital ? "e.g. City Care Hospital" : "As it appears on your license"}
          className="h-11"
          required
        />
      </div>

      {isHospital ? (
        <div className="space-y-2">
          <Label htmlFor="onboarding-city">City</Label>
          <Input
            id="onboarding-city"
            value={value.city}
            onChange={(e) => set({ city: e.target.value })}
            placeholder="e.g. Indore"
            className="h-11"
            required
          />
        </div>
      ) : (
        <RoleSpecialtyPicker
          role={value.role}
          specialty={value.specialty}
          onChange={(role, specialty) => set({ role, specialty })}
        />
      )}
    </>
  );
}
