import { supabase } from "@/integrations/supabase/client";
import { clearTaskIntent } from "@/lib/auth-redirect";
import {
  formatProfessionalSpecialization,
  type HealthcareRoleCategory,
} from "@/lib/healthcare-roles";
import { fetchOnboardingStatus, type UserRole } from "@/lib/onboarding-status";

export type OnboardingInput = {
  accountType: UserRole;
  /** Person's name, or the facility's name for a hospital account */
  name: string;
  role: HealthcareRoleCategory | "";
  specialty: string;
  city: string;
};

/** Returns what to ask for, or null when the form is complete. */
export function validateOnboarding(input: OnboardingInput): string | null {
  if (!input.name.trim()) {
    return input.accountType === "hospital" ? "Enter your facility's name" : "Enter your name";
  }
  if (input.accountType === "hospital") return input.city.trim() ? null : "Enter your city";
  if (!input.role) return "Select what you do";
  if (!input.specialty) return "Select your specialty";
  return null;
}

/** What we already know, so a Google sign-up doesn't retype their name. */
export async function loadOnboardingDefaults(): Promise<{ name: string; role: UserRole | null }> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { name: "", role: null };
  const [{ data: profile }, status] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", session.user.id).maybeSingle(),
    fetchOnboardingStatus(session.user.id),
  ]);
  const name = profile?.full_name?.trim() || session.user.user_metadata?.full_name || "";
  return { name, role: status.role };
}

export async function saveOnboarding(input: OnboardingInput): Promise<void> {
  const problem = validateOnboarding(input);
  if (problem) throw new Error(problem);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in to continue");
  const name = input.name.trim();

  const { role: existingRole } = await fetchOnboardingStatus(user.id);
  if (existingRole && existingRole !== input.accountType) {
    throw new Error(
      `This account is already set up as a ${existingRole === "hospital" ? "facility" : "professional"}.`,
    );
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: name,
    email: user.email || null,
    ...(user.phone ? { phone: user.phone } : {}),
  });
  if (profileError) throw new Error(profileError.message);

  // The profile row goes in before the role, so a failure here can be retried.
  const { error: detailError } =
    input.accountType === "hospital"
      ? await supabase
          .from("hospital_profiles")
          .upsert({ user_id: user.id, hospital_name: name, city: input.city.trim() }, { onConflict: "user_id" })
      : await supabase.from("professional_profiles").upsert(
          {
            user_id: user.id,
            specialization: formatProfessionalSpecialization(
              input.role as HealthcareRoleCategory,
              input.specialty,
            ),
          },
          { onConflict: "user_id" },
        );
  if (detailError) throw new Error(detailError.message);

  if (!existingRole) {
    const { error: roleError } = await supabase
      .from("user_roles")
      .insert({ user_id: user.id, role: input.accountType });
    if (roleError) throw new Error(roleError.message);
  }
}

/** Clears an unused account's type and restarts onboarding as the other one. */
export async function switchAccountType(to: UserRole): Promise<void> {
  const { error } = await supabase.rpc("reset_account_type");
  if (error) throw new Error(error.message);
  clearTaskIntent();
  // Full reload: the header and dashboard cache the old role.
  window.location.assign(`/complete-profile?type=${to}`);
}
