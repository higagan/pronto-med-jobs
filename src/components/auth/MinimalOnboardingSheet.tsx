import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { track } from "@/lib/product-analytics";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { OnboardingFields } from "@/components/auth/OnboardingFields";
import { markApplyOnboardingReady } from "@/lib/apply-readiness";
import { clearTaskIntent } from "@/lib/auth-redirect";
import { loadOnboardingDefaults, saveOnboarding, type OnboardingInput } from "@/lib/onboarding";
import type { TaskAuthIntent } from "@/hooks/useTaskAuthFlow";

type MinimalOnboardingSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  intent: TaskAuthIntent;
  onComplete: () => void;
};

const emptyForm = (intent: TaskAuthIntent): OnboardingInput => ({
  accountType: intent === "post_shift" ? "hospital" : "professional",
  name: "",
  role: "",
  specialty: "",
  city: "",
});

export function MinimalOnboardingSheet({
  open,
  onOpenChange,
  intent,
  onComplete,
}: MinimalOnboardingSheetProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(false);
  const [form, setForm] = useState<OnboardingInput>(() => emptyForm(intent));

  // The button they pressed is only a guess at who they are, so it preselects
  // the account type and they can change it.
  const intendedType = intent === "post_shift" ? "hospital" : "professional";
  const continuesTask = form.accountType === intendedType;

  useEffect(() => {
    if (!open) return;
    setForm(emptyForm(intent));
    let cancelled = false;
    loadOnboardingDefaults()
      .then(({ name, role }) => {
        if (cancelled) return;
        setLocked(!!role);
        setForm((f) => {
          const accountType = role ?? f.accountType;
          // A person's name is never a facility's name.
          return { ...f, accountType, name: f.name || (accountType === "professional" ? name : "") };
        });
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [open, intent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await saveOnboarding(form);
      track("profile_completed", { role: form.accountType, source: "minimal_onboarding_sheet", intent });

      if (!continuesTask) {
        // They opened this to apply but run a facility, or the reverse.
        clearTaskIntent();
        onOpenChange(false);
        navigate(form.accountType === "hospital" ? "/dashboard" : "/jobs");
        return;
      }
      if (form.accountType === "professional") markApplyOnboardingReady();
      onComplete();
      onOpenChange(false);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Something went wrong";
      toast({ title: "Couldn't save", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl px-6 pb-8 max-h-[92vh] overflow-y-auto">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="text-xl font-heading">Almost there</SheetTitle>
          <SheetDescription>
            {continuesTask
              ? form.accountType === "hospital"
                ? "A few details, then you can publish your shift."
                : "A few details, then we'll finish your application."
              : "A few details to set up your account."}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <OnboardingFields value={form} onChange={setForm} lockAccountType={locked} />
          <Button type="submit" className="w-full h-11" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {!continuesTask
              ? "Create account"
              : form.accountType === "hospital"
                ? "Continue posting"
                : "Continue & apply"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
