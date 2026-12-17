import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { track } from "@/lib/product-analytics";
import { supabase } from "@/integrations/supabase/client";
import {
  buildPostAuthReturnUrl,
  clearAuthRedirect,
  clearPostShiftIntent,
  clearTaskIntent,
  getRoleDefaultPath,
  hasPendingApply,
  hasPendingPostShift,
  resolveReturnPath,
} from "@/lib/auth-redirect";
import { markApplyOnboardingReady } from "@/lib/apply-readiness";
import { loadOnboardingDefaults, saveOnboarding, type OnboardingInput } from "@/lib/onboarding";
import type { UserRole } from "@/lib/onboarding-status";
import { OnboardingFields } from "@/components/auth/OnboardingFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import Navigation from "@/components/Navigation";
import { AuthLegalNotice } from "@/components/auth/AuthLegalNotice";

/** Where to go once the account is set up: back to the task, or the role's home. */
function destinationFor(role: UserRole): string {
  const returnPath = resolveReturnPath();
  return returnPath
    ? buildPostAuthReturnUrl(returnPath)
    : getRoleDefaultPath(role, hasPendingPostShift());
}

export default function MinimalProfileDetails() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(false);

  // Coming from Apply or Post a shift is a hint, not proof, of who this is:
  // it preselects the account type and they can change it.
  const [intendedType] = useState<UserRole | null>(() =>
    hasPendingPostShift() ? "hospital" : hasPendingApply() ? "professional" : null,
  );
  const requestedType = searchParams.get("type") === "hospital" ? "hospital" : "professional";
  const [form, setForm] = useState<OnboardingInput>({
    accountType: intendedType ?? requestedType,
    name: "",
    role: "",
    specialty: "",
    city: "",
  });
  const continuesTask = intendedType !== null && form.accountType === intendedType;

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      const { name, role } = await loadOnboardingDefaults();
      if (name && role) {
        navigate(destinationFor(role), { replace: true });
        return;
      }
      setLocked(!!role);
      setForm((f) => {
        const accountType = role ?? f.accountType;
        // A person's name is never a facility's name.
        return { ...f, accountType, name: f.name || (accountType === "professional" ? name : "") };
      });
      track("profile_started", { path: "/complete-profile", taskFlow: intendedType !== null });
    };
    load().catch(console.error);
  }, [navigate, intendedType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await saveOnboarding(form);
      track("profile_completed", {
        role: form.accountType,
        source: continuesTask ? "task_flow_complete_profile" : "complete_profile",
      });

      // Picked the other account type, so the original task no longer applies.
      if (intendedType && !continuesTask) clearTaskIntent();
      if (continuesTask && form.accountType === "professional") markApplyOnboardingReady();

      const destination = destinationFor(form.accountType);
      clearPostShiftIntent();
      clearAuthRedirect();

      toast({
        title: "You're all set",
        description: continuesTask
          ? form.accountType === "hospital"
            ? "Continuing to post your shift…"
            : "Finishing your application…"
          : "Your account is ready.",
      });
      navigate(destination);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to complete profile";
      toast({ title: "Couldn't save", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="flex flex-col items-center justify-center p-4 min-h-[calc(100vh-73px)]">
        <Card className="w-full max-w-md shadow-lg border border-border">
          <CardHeader className="space-y-1">
            <h1 className="text-2xl font-bold text-center font-heading">
              {continuesTask ? "Almost there" : "Set up your account"}
            </h1>
            <CardDescription className="text-center">
              {continuesTask
                ? form.accountType === "hospital"
                  ? "A few details, then you can publish your shift."
                  : "A few details, then we'll finish your application."
                : "Tell us who you are to get started."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <OnboardingFields value={form} onChange={setForm} lockAccountType={locked} />
              <Button type="submit" className="w-full h-11" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {continuesTask
                  ? form.accountType === "hospital"
                    ? "Continue posting"
                    : "Continue & apply"
                  : "Create account"}
              </Button>
            </form>
          </CardContent>
        </Card>
        <AuthLegalNotice className="mt-6 max-w-md" />
      </div>
    </div>
  );
}
